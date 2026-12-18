import assert from 'node:assert/strict';
import { dashboard } from './dashboard-page.mjs';

// One shared offline lead. Apply the actual query filters and column projections.
function leadStore() {
  const rows = [];
  const audits = [];
  const client = { from(table) {
    if (table === 'owner_audit_events') return { insert(event) { audits.push(event); return { error: null }; } };
    if (table !== 'sales_leads') return {
      data: [], select() { return this; }, order() { return this; }, neq() { return this; },
      eq() { return this; }, limit() { return this; }, maybeSingle() { return { data: null }; },
    };
    let matches = rows;
    let fields;
    let patch;
    function result() {
      return matches.map(row => {
        if (patch) Object.assign(row, patch);
        return Object.fromEntries(fields.map(key => [key, row[key]]));
      });
    }
    return {
      insert(payload) {
        rows.push({ id: 'abcd1234-1111-4111-8111-111111111111', assigned_to: null,
          created_at: '2026-12-17T00:00:00Z', ...payload });
        return this;
      },
      select(columns) { fields = columns.split(',').map(s => s.trim()); return this; },
      update(payload) { patch = payload; return this; },
      eq(key, value) { matches = matches.filter(row => row[key] === value); return this; },
      or(expression) {
        const terms = expression.split(',');
        matches = matches.filter(row => terms.includes(row.assigned_to === null
          ? 'assigned_to.is.null' : 'assigned_to.eq.' + row.assigned_to));
        return this;
      },
      order() { return this; },
      limit(count) { return { data: result().slice(0, count), error: null }; },
      maybeSingle() { return { data: result()[0] ?? null, error: null }; },
      single() { assert.equal(matches.length, 1); return this.maybeSingle(); },
    };
  } };
  return { client, rows, audits };
}

export async function verifyLeadHandoff(h) {
  const staff = await dashboard(h, 'staff');
  const owner = await dashboard(h, 'owner');
  const { client, rows, audits } = leadStore();
  const session = (role, userId) => h.reset(role, { userId, dashboardClient: client });
  session(null, null);
  const receipt = await h.modules.createPublicRequestAction({
    type: 'Test Ride', model: 'Yamaha YZF-R15M', name: 'Test Contact',
    email: 'lead@example.invalid', phone: '9000000001', customer_id: 'ignored',
  });
  assert.equal(receipt.reference, 'YMH-ABCD1234');
  assert.equal(rows.length, 1);
  const [lead] = rows;
  assert.equal(lead.source, 'website_request_form');
  assert.equal(lead.customer_id, undefined);
  assert.equal(lead.status, 'new');
  assert.equal(lead.assigned_to, null);

  async function queue(id) {
    session('sales_consultant', id);
    const props = await staff();
    assert.equal(props.configured, true);
    assert.ok(!props.loadError, props.loadError);
    return props.leads;
  }
  assert.equal((await queue('sales-b'))[0].id, lead.id);
  const [available] = await queue('sales-a');
  assert.equal(available.id, lead.id);
  const form = new FormData();
  form.set('id', available.id);
  const claim = h.modules.staff.claimSalesLeadAction;
  assert.ok((await claim({}, form)).message);
  assert.equal((await queue('sales-a'))[0].assigned_to, 'sales-a');
  assert.equal((await queue('sales-b')).length, 0);
  assert.match((await claim({}, form)).error, /already claimed/);
  assert.equal(lead.assigned_to, 'sales-a');
  assert.equal(audits.length, 1);
  assert.equal(audits[0].action, 'sales.lead_claimed');

  session('owner', 'owner-a');
  const props = await owner();
  assert.ok(!props.loadError, props.loadError);
  assert.equal(props.leads.length, 1);
  assert.equal(props.leads[0].id, lead.id);
  assert.equal(props.leads[0].status, 'new');
  assert.equal(props.leads[0].interest, lead.interest);
}
