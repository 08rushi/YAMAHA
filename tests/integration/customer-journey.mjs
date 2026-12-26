// Inject a postgres.js connection to a fresh disposable cluster with the full migration chain.
// Auth and Next navigation are simulated. Queries use the application's actual database roles.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { harness } from '../helpers/server-action-authorization.mjs';
import { dashboard } from '../helpers/dashboard-page.mjs';

function identifier(name) {
  assert.match(name, /^[a-z_]+$/);
  return '"' + name + '"';
}

function client(sql, uid, elevated) {
  const execute = (statement, args) => sql.begin(async tx => {
    if (elevated) await tx`set local role service_role`;
    else {
      await tx`set local role authenticated`;
      await tx`select set_config('request.jwt.claim.sub',${uid},true)`;
    }
    return tx.unsafe(statement, args);
  });
  return {
    async rpc(name, params = {}) {
      const named = Object.keys(params).map((key, i) => identifier(key) + ' => $' + (i + 1));
      const call = 'public.' + identifier(name) + '(' + named.join(',') + ')';
      if (name === 'customer_released_invoices') return { data: await execute('select * from ' + call, []) };
      const [row] = await execute('select ' + call + ' as result', Object.values(params));
      return { data: row.result };
    },
    from(table) {
      const source = 'public.' + identifier(table);
      const filters = [], order = [], args = [];
      let fields, insert, limit = '';
      const bind = value => { args.push(value); return '$' + args.length; };
      const filter = (key, op, value) => {
        filters.push(identifier(key) + op + bind(value));
        return query;
      };
      const query = {
        insert(row) { insert = row; return query; },
        select(names) { fields = names.split(',').map(identifier).join(','); return query; },
        eq: (k, v) => filter(k, '=', v),
        gte: (k, v) => filter(k, '>=', v),
        lte: (k, v) => filter(k, '<=', v),
        lt: (k, v) => filter(k, '<', v),
        in(k, values) {
          filters.push(identifier(k) + ' in (' + values.map(bind).join(',') + ')');
          return query;
        },
        order(k, opts) { order.push(identifier(k) + (opts?.ascending === false ? ' desc' : ' asc')); return query; },
        limit(n) { limit = ' limit ' + bind(n); return query; },
        range(start, end) { limit = ' limit ' + bind(end-start+1) + ' offset ' + bind(start); return query; },
        async single() {
          assert.equal(table, 'sales_leads');
          const columns = Object.keys(insert).map(identifier);
          const values = Object.values(insert).map(bind);
          const [data] = await execute('insert into ' + source + '(' + columns + ') values (' + values + ') returning ' + fields, args);
          return { data };
        },
        then(resolve, reject) {
          const statement = 'select ' + fields + ' from ' + source +
            (filters.length ? ' where ' + filters.join(' and ') : '') +
            (order.length ? ' order by ' + order.join(',') : '') + limit;
          return execute(statement, args).then(rows => resolve({ data: JSON.parse(JSON.stringify(rows)) }), reject);
        },
      };
      return query;
    },
  };
}

export async function verifyCustomerJourney(sql) {
  const [server] = await sql`select host(inet_server_addr()) as host, (select count(*) from auth.users) as users`;
  assert.ok(['127.0.0.1','::1'].includes(server.host) && Number(server.users) === 0, 'Use an empty disposable cluster');
  const [a,b,advisor,mechanic,billing] = Array.from({length:5}, () => randomUUID());
  const actors = new Map([[a,'customer'],[b,'customer'],[advisor,'service_advisor'],[mechanic,'mechanic'],[billing,'accounting_manager']]);
  for (const [id, role] of actors) {
    await sql`insert into auth.users(id,email) values (${id},${id + '@example.invalid'})`;
    await sql`update user_profiles set role=${role},full_name='Local fixture' where id=${id}`;
  }
  const h = await harness({ customerRpc: (name, params) => client(sql,h.state.userId,false).rpc(name,params) });
  const page = await dashboard(h,'user');
  const as = id => h.reset(actors.get(id), { userId:id, dashboardClient: {
    from: table => client(sql,id,table === 'sales_leads').from(table),
    rpc: client(sql,id,true).rpc,
  } });
  const {garage,customer,operations,createPublicRequestAction,readCustomerEnquiries} = h.modules;
  async function submit(action, input) {
    const form = new FormData();
    for (const [k,v] of Object.entries(input)) form.set(k,String(v));
    const result = await action({},form);
    assert.ok(result.message, action.name + ': ' + result.error);
  }
  const phone = '9000000001';
  const enquiry = {type:'Test Ride', name:'Local fixture', phone, email:'fixture@example.invalid', model:'Yamaha MT-15 V2'};
  as(a);
  const receipt = await createPublicRequestAction(enquiry);
  assert.equal(receipt.success,true,receipt.error);
  await submit(customer.setServiceRemindersAction,{reminders:'on'});
  await submit(garage.saveVehicleAction,{operation:'add',model:'Yamaha MT-15 V2',nickname:'Synthetic bike'});
  const [vehicle] = (await page()).vehicles;
  assert.equal(vehicle.status,'pending');
  as(advisor);
  await submit(garage.reviewVehicleAction,{operation:'approve',vehicle_id:vehicle.id,revision:vehicle.revision});
  as(a);
  const [approved] = (await page()).vehicles;
  assert.equal(approved.status,'approved');
  const [{day}] = await sql`select (current_date + 2)::text as day`;
  await submit(customer.submitServiceRequestCustomerAction,{phone,vehicle_id:approved.id,
    booking_request_key:randomUUID(),vehicle_revision:approved.revision,service_date:day,service_slot:'10:00-11:00'});
  const requested = await page();
  assert.equal(requested.serviceNotices.events[0].kind,'requested');
  const visit = requested.appointments[0].id;
  await sql.begin(async tx => {
    await tx`set local role service_role`;
    await tx`update service_appointments set status='confirmed' where id=${visit}`;
    await tx`update service_appointments set status='in_progress' where id=${visit}`;
    await tx`update workshop_job_cards set assigned_mechanic=${mechanic},status='quality_check' where appointment_id=${visit}`;
    await tx`update workshop_job_cards set status='completed',completed_at=now() where appointment_id=${visit}`;
  });
  as(billing);
  const issue = {invoice_request_key:randomUUID(),customer_name:'Local fixture',phone,invoice_type:'service',
    issue_date:day,description:'Local fixture',quantity:2,unit_price:32,tax_rate:25,notes:'Private billing data'};
  await submit(operations.createInvoiceAction,issue);
  await submit(operations.createInvoiceAction,issue);
  const [invoice] = await sql`select id from invoices where issue_request=${issue.invoice_request_key}`;
  const review = {invoice_id:invoice.id,confirmed:'yes'};
  await submit(operations.reviewInvoiceAction,{...review,review_action:'verify',revision:0,account:a,visit,evidence:'Local check'});
  as(a);
  assert.equal((await page()).releasedInvoices.length,0);
  as(billing);
  await submit(operations.reviewInvoiceAction,{...review,review_action:'release',revision:1});
  as(a);
  const result = await page();
  assert.equal(result.releasedInvoices.length,1);
  assert.equal(Number(result.releasedInvoices[0].total_amount),80);
  assert.equal(result.serviceNotices.enabled,true);
  assert.deepEqual(Array.from(result.serviceNotices.events,e=>e.kind),['completed','in_progress','confirmed','requested']);
  assert.equal(result.appointments[0].status,'completed');
  assert.equal(result.records.find(r=>r.record_type==='service_history').vehicle_id,vehicle.id);
  assert.doesNotMatch(JSON.stringify(result),/Private billing data|Local check/);
  const leads = await readCustomerEnquiries();
  assert.equal(leads.length,1);
  assert.equal(leads[0].reference,receipt.reference);
  as(b);
  const other = await page();
  assert.equal(other.garageError,undefined);
  assert.equal(other.loadError,undefined);
  assert.equal(other.serviceNotices.enabled,false);
  for (const list of [other.records,other.vehicles,other.appointments,other.serviceNotices.events,
    other.releasedInvoices,await readCustomerEnquiries()]) assert.equal(list.length,0);
  as(billing);
  await submit(operations.reviewInvoiceAction,{...review,review_action:'withdraw',revision:2});
  as(a);
  assert.equal((await page()).releasedInvoices.length,0);
}
