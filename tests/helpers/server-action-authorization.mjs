// Executes repository Server Actions and guards, replacing infrastructure imports only.
// No environment files, real Supabase SDK, Next runtime or network access are loaded.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import vm from 'node:vm';
import { randomBytes } from 'node:crypto';
import { createFakeAppointmentClient } from './appointment-client.mjs';
import { verifyLeadHandoff } from './lead-handoff.mjs';
import { dashboard } from './dashboard-page.mjs';
import { verifyWorkshopFlow, verifyClosedWorkshopJobs, verifyPartIssue } from './workshop-flow.mjs';

const root = new URL('../../', import.meta.url);
const staffRoles = ['sales_consultant', 'service_advisor', 'store_inventory_manager', 'mechanic', 'finance_manager', 'accounting_manager'];
const roles = ['owner', ...staffRoles, 'customer', 'workshop_custom'];
const groups = {
  staff: ['app/dashboard/staff/actions.ts', {
    updateSalesLeadAction: 'sales_consultant', claimSalesLeadAction: 'sales_consultant',
    updateServiceAppointmentStatusAction: 'service_advisor', createServiceAppointmentStaffAction: 'service_advisor',
  }],
  operations: ['app/dashboard/staff/operational-actions.ts', {
    createWorkshopJobCardAction: 'service_advisor', updateMechanicJobCardAction: 'mechanic',
    consumeJobCardPartAction: 'mechanic', recordLabourAction: 'mechanic', claimWorkshopJobCardAction: 'mechanic',
    createSparePartAction: 'store_inventory_manager', updateSparePartStockAction: 'store_inventory_manager',
    createVehicleStockAction: 'store_inventory_manager', updateVehicleStockAction: 'store_inventory_manager',
    createFinanceApplicationAction: 'finance_manager', updateFinanceApplicationAction: 'finance_manager',
    issueItemizedAction: 'accounting_manager', adjustAccountAction: 'accounting_manager',
    reviewInvoiceAction: 'accounting_manager', createInvoiceAction: 'accounting_manager', recordInvoicePaymentAction: 'accounting_manager',
  }],
  owner: ['app/dashboard/owner/actions.ts', Object.fromEntries([
    'updateLeadStatusAction', 'createInventoryAction', 'updateInventoryAction', 'createAppointmentAction',
    'updateAppointmentAction', 'createArticleAction', 'updateArticleStatusAction', 'saveShowroomSettingsAction',
    'updateStaffAccessAction', 'exportOwnerReportAction',
  ].map(name => [name, 'owner']))],
  role: ['app/dashboard/owner/role-actions.ts', {
    createRoleAction: 'owner', updateRolePermissionsAction: 'owner', deleteRoleAction: 'owner',
  }],
  customer: ['app/dashboard/user/actions.ts', {
    setServiceRemindersAction: 'customer',
    updateCustomerProfileAction: 'customer', submitServiceRequestCustomerAction: 'customer',
  }],
};

function actionForm() {
  const data = new FormData();
  // Valid role-action input is necessary: those actions validate before the guard.
  for (const [key, value] of Object.entries({
    booking_request_key: '10000000-0000-4000-8000-000000000001',
    label: 'Workshop custom', role_key: 'workshop_custom', expected_updated_at: '2026-11-15T10:00:00Z',
    full_name: 'Test Customer', phone: '9000000001', model: 'Test Model',
    service_date: '2099-12-01', service_slot: '10:00-11:00',
  })) data.set(key, value);
  data.append('permissions', 'view_inventory');
  return data;
}

export async function harness({ customerRpc } = {}) {
  const state = {};
  const context = vm.createContext({
    FormData, Error, console: { error(...args) { state.errorLogs.push(args); }, warn() {} },
    process: { env: { NEXT_PUBLIC_SUPABASE_URL: 'https://offline.invalid', NEXT_PUBLIC_SITE_URL: 'https://showroom.invalid/', SUPABASE_SERVICE_ROLE_KEY: 'offline-test-value' } },
    fetch() { throw new Error('Network forbidden in authorization tests'); },
  });
  const cache = new Map();
  function reset(role, options = {}) {
    Object.assign(state, {
      role, active: true, user: role !== null, profileExists: true, roleExists: true,
      userId: 'customer-a', dashboardClient: null, customerReads: [], cookieRpcResult: null,
      signup: null, immediateSession: false, signInError: null, signOuts: 0,
      isSystem: undefined, permissions: undefined,
      privilegedClients: 0, writes: [], rpcs: [], invalidations: [], ownerMutation: undefined, ownerReport: undefined, audits: [], ownerReads: [],
      invitationSteps: undefined, paymentRpcResult: undefined, ownerReportCounts: {}, ownerReportPages: [], errorLogs: [],
      updateResult: { data: { id: 'customer-a' }, error: null },
      ...options,
    });
  }
  const cookieClient = {
    auth: {
      async getUser() { return { data: { user: state.user ? { id: state.userId, email: 'a@example.invalid' } : null }, error: null }; },
      async signUp({ email, options }) {
        state.signup = { email, options };
        state.user = state.immediateSession;
        return { data: { user: { id: 'customer-a' }, session: state.user ? {} : null }, error: null };
      },
      async signInWithPassword({ email, password }) {
        assert.equal(email, 'a@example.invalid');
        assert.equal(password, 'offline test only');
        state.user = !state.signInError;
        return { error: state.signInError };
      },
      async signOut() {
        state.signOuts++;
        state.user = false;
        return { error: null };
      },
    },
    from(table) {
      if (!['user_profiles', 'app_roles'].includes(table)) {
        state.customerReads.push(table);
        if (state.dashboardClient) return state.dashboardClient.from(table);
      }
      const filters = [];
      let payload;
      const query = {
        select() { return query; },
        eq(key, value) { filters.push([key, value]); return query; },
        update(value) { payload = value; return query; },
        async maybeSingle() {
          if (payload) {
            state.writes.push({ table, payload, filters });
            return state.updateResult;
          }
          if (table === 'user_profiles') {
            assert.deepEqual(filters, [['id', state.userId]], 'profile must be read using Auth user identity');
            return { data: state.profileExists ? {
              id: state.userId, email: 'a@example.invalid', full_name: 'Test Customer', phone: '9000000001',
              role: state.role, is_active: state.active,
            } : null, error: null };
          }
          assert.equal(table, 'app_roles', 'unexpected cookie-client table read');
          return { data: state.roleExists ? {
            role_key: state.role, label: 'Test role', permissions: state.permissions ?? ['view_inventory'],
            is_system: state.isSystem ?? staffRoles.includes(state.role),
          } : null, error: null };
        },
      };
      return query;
    },
    async rpc(name, params) {
      state.rpcs.push({ name, params });
      if (customerRpc) return customerRpc(name, params);
      if (!state.cookieRpcResult && ['submit_customer_service_request','submit_garage_service_request'].includes(name)) {
        return { data: { success: true, appointment_id: 'appointment-a', record_id: 'record-a' }, error: null };
      }
      return state.cookieRpcResult ?? { data: { success: true }, error: null };
    },
  };
  const ownerMutationClient = {
    from(table) {
      let payload;
      let projection;
      const filters = [];
      const query = {
        select(value) { projection = value; return query; },
        eq(key, value) { filters.push([key, value]); return query; },
        or(value) { filters.push(['or', value]); return query; },
        not(key, operator, value) { filters.push(['not', key, operator, value]); return query; },
        update(value) { payload = value; return query; },
        async insert(value) {
          assert.equal(table, 'owner_audit_events');
          state.audits.push(value);
          return { error: state.ownerMutation.auditError ?? null };
        },
        async maybeSingle() {
          if (payload) {
            state.writes.push({ table, payload, filters, projection });
            return { data: state.ownerMutation.updatedRow, error: state.ownerMutation.updateError ?? null };
          }
          if (table === 'user_profiles') return { data: state.ownerMutation.target, error: null };
          if (['vehicle_inventory', 'sales_leads', 'content_articles', 'service_appointments'].includes(table)) {
            state.ownerReads.push({ table, filters, projection });
            return { data: state.ownerMutation.currentRow ?? null, error: state.ownerMutation.lookupError ?? null };
          }
          assert.equal(table, 'app_roles');
          return { data: { role_key: 'mechanic' }, error: null };
        },
        then(resolve, reject) { return query.maybeSingle().then(resolve, reject); },
      };
      return query;
    },
  };
  const stubs = {
    'server-only': {},
    'next/headers': { async headers() { return new Headers({ 'x-forwarded-for': '192.0.2.1' }); } },
    'next/navigation': { redirect(location) { throw new Error(`REDIRECT:${location}`); } },
    'next/cache': { revalidatePath(path) { state.invalidations.push(path); } },
    'node:crypto': { randomBytes },
    '@/lib/supabase/server': {
      isSupabaseConfigured: () => true,
      createSupabaseServerClient: async () => cookieClient,
    },
    '@supabase/supabase-js': { createClient() {
      state.privilegedClients++;
      if (state.dashboardClient) return state.dashboardClient;
      if (state.paymentRpcResult) return {
        async rpc(name, params) {
          state.rpcs.push({ name, params });
          return state.paymentRpcResult;
        },
      };
      if (state.ownerMutation) return ownerMutationClient;
      if (state.ownerReport) return {
        from(table) {
          assert.ok(Object.hasOwn(state.ownerReport, table), `unexpected report table: ${table}`);
          const order = [];
          const query = {
            select(_fields, options) { assert.equal(options?.count, 'exact'); return query; },
            order(key) { order.push(key); return query; },
            neq() { return query; },
            async range(from, to) {
              state.ownerReportPages.push({ table, from, to, order });
              const rows = state.ownerReport[table];
              const override = state.ownerReportCounts[table];
              const count = typeof override === 'function' ? override(from) : override === undefined ? rows.length : override;
              return { data: rows.slice(from, to + 1), count, error: null };
            },
          };
          return query;
        },
      };
      if (state.invitationSteps) return {
        auth: { admin: { async inviteUserByEmail(email) {
          state.invitationSteps.push('create invitation');
          return { data: { user: { id: 'invited-staff', email } }, error: null };
        } } },
        from(table) {
          if (table === 'app_roles') return {
            select() { return this; },
            eq() { return this; },
            async maybeSingle() { return { data: { role_key: 'mechanic', label: 'Mechanic' }, error: null }; },
          };
          assert.equal(table, 'user_profiles');
          return { async upsert() {
            state.invitationSteps.push('set up staff profile');
            return { error: { message: 'PRIVATE_PROFILE_DETAIL' } };
          } };
        },
      };
      // Other allowed controls stop at the privileged client boundary.
      throw new Error('OFFLINE_PRIVILEGED_BOUNDARY');
    } },
  };
  function load(specifier) {
    if (cache.has(specifier)) return cache.get(specifier);
    let module;
    if (Object.hasOwn(stubs, specifier)) {
      const values = stubs[specifier];
      module = new vm.SyntheticModule(Object.keys(values), function () {
        for (const [key, value] of Object.entries(values)) this.setExport(key, value);
      }, { context, identifier: specifier });
    } else {
      assert.ok(specifier.startsWith('@/'), `Infrastructure import is not allowlisted: ${specifier}`);
      const file = new URL(`${specifier.slice(2)}.ts`, root);
      const source = stripTypeScriptTypes(readFileSync(file, 'utf8'));
      module = new vm.SourceTextModule(source, { context, identifier: file.href });
    }
    cache.set(specifier, module);
    return module;
  }
  const entries = Object.entries(groups).map(([key, [file]]) => `import * as ${key} from '@/${file.slice(0, -3)}';`);
  entries.push("import * as auth from '@/lib/auth/authorization';");
  entries.push("import * as staffAdmin from '@/lib/staff/admin';");
  entries.push("import {inviteStaffAction} from '@/app/login/actions';");
  entries.push("export * as login from '@/app/login/actions';");
  entries.push("export * as garage from '@/app/dashboard/garageActions';");
  entries.push("export { readCustomerEnquiries } from '@/app/dashboard/user/enquiries';");
  entries.push("export { createPublicRequestAction } from '@/app/request/actions';");
  entries.push("export { queryCustomerAppointments } from '@/app/dashboard/user/appointmentSelection';");
  const entry = new vm.SourceTextModule(`${entries.join('\n')}\nexport {${[...Object.keys(groups), 'auth', 'staffAdmin', 'inviteStaffAction'].join(',')}};`, { context });
  await entry.link(specifier => load(specifier));
  await entry.evaluate();
  return { state, reset, modules: entry.namespace, context, load };
}

export async function runAuthorizationCases() {
  const results = [];
  const h = await harness();
  async function check(name, fn) {
    try { await fn(); results.push({ name }); }
    catch (error) { results.push({ name, error: error.stack || String(error) }); }
  }
  await check('public enquiry reaches both sales queues, one claimant and the Owner dashboard', () => verifyLeadHandoff(h));
  const pages = {};
  for (const route of ['user', 'staff', 'owner']) {
    pages[route] = await dashboard(h, route);
    await check(`${route} dashboard: missing or inactive identity redirects before private reads`, async () => {
      const login = route === 'user' ? '/login?reason=sign-in&portal=customer' : '/login?reason=sign-in';
      for (const role of roles) {
        for (const options of [{ user: false }, { active: false }, { profileExists: false }]) {
          h.reset(role, options);
          await assert.rejects(pages[route](), { message: 'REDIRECT:' + login });
          assert.equal(h.state.privilegedClients, 0);
          assert.deepEqual(h.state.customerReads, []);
        }
      }
    });
    await check(`${route} dashboard: wrong roles return to their own workspace before private reads`, async () => {
      for (const role of roles) {
        const home = role === 'owner' ? 'owner' : role === 'customer' ? 'user' : 'staff';
        if (home === route) continue;
        h.reset(role);
        await assert.rejects(pages[route](), { message: 'REDIRECT:/dashboard/' + home });
        assert.equal(h.state.privilegedClients, 0);
        assert.deepEqual(h.state.customerReads, []);
      }
    });
  }
  await check('customer dashboard: history and appointments stay scoped to the signed-in customer', async () => {
    const rows = ['a', 'b'].map(key => ({
      id: 'visit-' + key, customer_id: 'customer-' + key, status: 'confirmed',
      service_date: '2099-12-01', service_slot: '10:00-11:00', created_at: '2026-12-17T00:00:00Z',
      model: 'Model ' + key, notes: 'Internal note',
    }));
    const appointments = createFakeAppointmentClient(rows);
    const dashboardClient = { from(table) {
      if (table === 'service_appointments') return appointments.from(table);
      assert.equal(table, 'customer_records');
      let records = rows.map(row => ({ id: 'record-' + row.id, customer_id: row.customer_id }));
      return {
        select() { return this; },
        eq(column, value) { records = records.filter(row => row[column] === value); return this; },
        order() { return this; },
        limit(count) { return { data: records.slice(0, count), error: null }; },
      };
    } };
    for (const row of rows) {
      h.reset('customer', { userId: row.customer_id, dashboardClient });
      const props = await pages.user();
      assert.equal(props.loadError, undefined);
      assert.equal(props.appointmentsLoadError, undefined);
      assert.deepEqual(props.records.map(record => record.id), ['record-' + row.id]);
      assert.deepEqual(props.appointments.map(visit => visit.id), [row.id]);
      assert.equal(props.overviewAppointment.id, row.id);
      assert.equal(JSON.stringify(props).includes('Internal note'), false);
      assert.equal(h.state.privilegedClients, 0);
    }
  });
  await check('Account notices: isolate existing notices and distinguish read failures from empty accounts', async () => {
    const visits = createFakeAppointmentClient([]);
    const rows = ['a', 'b'].map(key => ({
      customer_id: 'customer-' + key, id: 'notice-' + key, record_type: 'account_notice',
      title: 'Update ' + key, service_appointment_id: 'private-link-' + key,
    }));
    let failed = false;
    const dashboardClient = { from(table) {
      if (table === 'service_appointments') return visits.from(table);
      if (table === 'customer_vehicles') return {
        select() { return this; }, eq() { return this; }, order() { return { data: [] }; },
      };
      assert.equal(table, 'customer_records');
      let records = rows;
      return {
        select() { return this; },
        eq(column, value) { records = records.filter(record => record[column] === value); return this; },
        order() { return this; },
        limit(count) {
          return failed ? { data: null, error: { message: 'private failure' } } : { data: records.slice(0, count) };
        },
      };
    } };
    for (const key of ['a', 'b', 'c']) {
      h.reset('customer', { userId: 'customer-' + key, dashboardClient });
      const props = await pages.user();
      assert.equal(props.loadError, undefined);
      assert.deepEqual(Array.from(props.records, item => item.title), key === 'c' ? [] : ['Update ' + key]);
      assert.doesNotMatch(JSON.stringify(props.records), /private-link/);
    }
    failed = true;
    h.reset('customer', { dashboardClient });
    const unavailable = await pages.user();
    assert.ok(unavailable.loadError);
    assert.doesNotMatch(JSON.stringify(unavailable), /private failure/);
    failed = false;
    assert.equal((await pages.user()).records[0].title, 'Update a');
  });
  await check('Service reminders: explicit choice, session ownership and confirmed save required', async () => {
    const action = h.modules.customer.setServiceRemindersAction;
    const form = new FormData();
    form.set('customer_id', 'other-person');
    h.reset('customer');
    assert.ok((await action({}, form)).error);
    assert.equal(h.state.rpcs.length, 0);
    for (const enabled of [true, false]) {
      form.set('reminders', enabled ? 'on' : 'off');
      h.reset('customer', { cookieRpcResult: { data: enabled, error: null } });
      assert.ok((await action({}, form)).message);
      assert.equal(h.state.rpcs[0].name, 'set_service_reminders');
      assert.deepEqual({ ...h.state.rpcs[0].params }, { p_enabled: enabled });
      assert.deepEqual(h.state.invalidations, ['/dashboard/user']);
    }
    h.reset('customer', { cookieRpcResult: { data: true, error: null } });
    assert.ok((await action({}, form)).error);
    assert.equal(h.state.invalidations.length, 0);
  });
  const readEnquiries = h.modules.readCustomerEnquiries;
  await check('Enquiries: expired, inactive and non-customer sessions cannot start a privileged read', async () => {
    for (const role of [null, ...roles]) {
      h.reset(role, { active: role !== 'customer' });
      assert.equal(await readEnquiries(), null);
      assert.equal(h.state.privilegedClients, 0);
    }
  });
  function enquiryClient(rows, failAt = -1) {
    const queries = [];
    return { queries, from(table) {
      const query = { table, filters: {}, order: [] };
      queries.push(query);
      return {
        select(fields) { query.fields = fields; return this; },
        eq(key, value) { query.filters[key] = value; return this; },
        gte(key, value) { query.start = [key, value]; return this; },
        lte(key, value) { query.end = [key, value]; return this; },
        order(key, options) { query.order.push([key, options.ascending]); return this; },
        range(start, end) {
          if (start === failAt) return { error: { message: 'private database error' } };
          return { data: rows.filter(row => Object.entries(query.filters).every(([k, v]) => row[k] === v)
            && row.created_at >= query.start[1] && row.created_at <= query.end[1]).slice(start, end + 1) };
        },
      };
    } };
  }
  const lead = {
    customer_id: 'customer-a', customer_link_provenance: 'authenticated_submission', source: 'website_request_form',
    created_at: new Date(Date.now() - 60000).toISOString(), interest: 'Test Ride — private model',
    status: 'new', notes: 'private notes', id: 'abcdef12-1111-4111-8111-111111111111',
  };
  await check('Enquiries: only session-owned website submissions in the last 90 days reach the customer', async () => {
    const dashboardClient = enquiryClient([lead, { ...lead, id: 'other', customer_id: 'customer-b' },
      { ...lead, id: 'guest', customer_link_provenance: null }, { ...lead, id: 'staff', source: 'staff' },
      { ...lead, id: 'old', created_at: '2000-01-01T00:00:00Z' }, { ...lead, id: 'unknown', interest: 'private' }]);
    h.reset('customer', { dashboardClient });
    const result = await readEnquiries({ customer_id: 'customer-b' });
    assert.deepEqual(JSON.parse(JSON.stringify(result)), [{
      category: 'Test Ride', reference: 'YMH-ABCDEF12', submitted: lead.created_at, status: 'Received',
    }]);
    const q = dashboardClient.queries[0];
    assert.equal(q.table, 'sales_leads');
    assert.equal(q.fields, 'id,interest,status,created_at');
    assert.equal(q.start[0], 'created_at');
    assert.equal(q.end[0], 'created_at');
    assert.equal(Date.parse(q.end[1]) - Date.parse(q.start[1]), 90 * 86400000);
    assert.deepEqual(q.order, [['created_at', false], ['id', false]]);
  });
  await check('Enquiries: repeated receipt prefixes stay separate and only public labels are returned', async () => {
    const rows = ['contacted', 'qualified', 'converted', 'closed', 'private', null].map((status, i) => ({
      ...lead, status, id: lead.id.slice(0, -1) + i, interest: 'Service Booking — private',
    }));
    h.reset('customer', { dashboardClient: enquiryClient(rows) });
    const result = await readEnquiries();
    assert.deepEqual(Array.from(result, item => item.status), ['Follow-up in progress', 'Follow-up in progress',
      'Closed', 'Closed', 'Status unavailable', 'Status unavailable']);
    assert.ok(result.every(item => item.category === 'Service enquiry' && item.reference === 'YMH-ABCDEF12'));
  });
  await check('Enquiries: empty results, additional pages and interrupted reads are distinct', async () => {
    h.reset('customer', { dashboardClient: enquiryClient([]) });
    assert.equal((await readEnquiries()).length, 0);
    const rows = Array.from({ length: 101 }, (_, i) => ({ ...lead, id: lead.id + i }));
    h.reset('customer', { dashboardClient: enquiryClient(rows) });
    assert.equal((await readEnquiries()).length, 101);
    h.reset('customer', { dashboardClient: enquiryClient(rows, 100) });
    assert.equal(await readEnquiries(), null);
  });
  const vehicleId = '01234567-1234-4123-8123-123456789abc';
  const sourceId = 'abcd1234-1234-4123-8123-123456789abc';
  await check('Garage: account and advisor operations reject missing, inactive and wrong roles', async () => {
    for (const [action, allowed] of [[h.modules.garage.saveVehicleAction, 'customer'],
      [h.modules.garage.reviewVehicleAction, 'service_advisor']]) {
      for (const role of [null, ...roles]) {
        h.reset(role, { active: role !== allowed });
        await assert.rejects(action({}, actionForm()), /REDIRECT:/);
        assert.equal(h.state.rpcs.length, 0);
        assert.equal(h.state.privilegedClients, 0);
      }
    }
  });
  await check('Garage: add ignores forged ownership and approval, archive requires confirmation', async () => {
    h.reset('customer', { cookieRpcResult: { data: vehicleId, error: null } });
    const form = actionForm();
    form.set('operation', 'add');
    form.set('nickname', ' Commuter ');
    form.set('customer_id', 'customer-b');
    form.set('status', 'approved');
    const save = h.modules.garage.saveVehicleAction;
    assert.ok((await save({}, form)).message);
    assert.equal(h.state.rpcs[0].name, 'save_garage_vehicle');
    assert.deepEqual({ ...h.state.rpcs[0].params }, {
      p_operation: 'add', p_vehicle_id: null, p_revision: null, p_model: 'Test Model', p_nickname: 'Commuter',
    });
    form.set('operation', 'archive');
    form.set('vehicle_id', vehicleId);
    form.set('revision', '2');
    assert.ok((await save({}, form)).error);
    assert.equal(h.state.rpcs.length, 1);
    form.set('archive_checked', 'yes');
    assert.ok((await save({}, form)).message);
    assert.equal(h.state.rpcs[1].params.p_revision, 2);
    assert.equal(h.state.privilegedClients, 0);
  });
  await check('Garage: advisor transfer requires explicit confirmation and both revisions', async () => {
    h.reset('service_advisor', { cookieRpcResult: { data: vehicleId, error: null } });
    const form = new FormData();
    for (const [key, value] of Object.entries({ vehicle_id: vehicleId, revision: '1', operation: 'transfer',
      source_id: sourceId, source_revision: '5', duplicate_checked: 'yes' })) form.set(key, value);
    const review = h.modules.garage.reviewVehicleAction;
    assert.ok((await review({}, form)).error);
    assert.equal(h.state.rpcs.length, 0);
    form.set('transfer_checked', 'yes');
    assert.ok((await review({}, form)).message);
    assert.equal(h.state.rpcs[0].name, 'review_garage_vehicle');
    assert.deepEqual({ ...h.state.rpcs[0].params }, {
      p_operation: 'transfer', p_vehicle_id: vehicleId, p_revision: 1,
      p_source_id: sourceId, p_source_revision: 5, p_duplicate_checked: true,
    });
    assert.equal(h.state.privilegedClients, 0);
  });
  await check('Garage: stale bookings never fall back to the submitted model or expose database details', async () => {
    h.reset('customer', { cookieRpcResult: { data: null, error: { code: 'P0810', message: 'private detail' } } });
    const form = actionForm();
    form.set('vehicle_id', vehicleId);
    const book = h.modules.customer.submitServiceRequestCustomerAction;
    assert.ok((await book({}, form)).error);
    assert.equal(h.state.rpcs.length, 0);
    form.set('vehicle_revision', '3');
    const result = await book({}, form);
    assert.match(result.error, /approved vehicle/);
    assert.doesNotMatch(result.error, /private detail/);
    assert.equal(h.state.rpcs.length, 1);
    assert.equal(h.state.rpcs[0].name, 'submit_garage_service_request');
    assert.equal(h.state.rpcs[0].params.p_vehicle_id, vehicleId);
    assert.equal(h.state.rpcs[0].params.p_revision, 3);
    assert.equal(Object.hasOwn(h.state.rpcs[0].params, 'p_model'), false);
    assert.deepEqual(h.state.invalidations, []);
    h.state.cookieRpcResult = null;
    form.delete('model');
    assert.ok((await book({}, form)).message);
  });
  await check('Garage: vehicle history uses linked visit IDs outside the recent list and preserves manual history', async () => {
    const records = ['older', 'manual', null].map((id, i) => ({
      id: 'record-' + i, record_type: 'service_history', service_appointment_id: id,
    }));
    const recent = createFakeAppointmentClient([]);
    const dashboardClient = { from(table) {
      const chain = {
        select(fields) {
          if (table === 'service_appointments' && fields !== 'id,vehicle_id') return recent.from(table).select(fields);
          return this;
        },
        eq(key, value) {
          assert.equal(key, 'customer_id');
          assert.equal(value, 'customer-a');
          return this;
        },
        order() {
          if (table === 'customer_vehicles') return { data: [{ id: vehicleId, status: 'archived' }] };
          return this;
        },
        limit() { return { data: records }; },
        in(key, ids) {
          assert.equal(key, 'id');
          assert.deepEqual([...ids], ['older', 'manual']);
          return { data: [{ id: 'older', vehicle_id: vehicleId }, { id: 'manual', vehicle_id: null }] };
        },
      };
      return chain;
    } };
    h.reset('customer', { dashboardClient });
    const props = await pages.user();
    assert.equal(props.garageError, undefined);
    assert.equal(props.vehicles[0].status, 'archived');
    assert.deepEqual(Array.from(props.records, r => r.vehicle_id), [vehicleId, null, null]);
    assert.equal(props.appointments.length, 0);
  });
  const staffTables = {
    sales_consultant: ['sales_leads', 'vehicle_inventory'],
    service_advisor: ['service_appointments'],
    store_inventory_manager: ['vehicle_inventory', 'spare_parts'],
    mechanic: ['workshop_job_cards', 'spare_parts'],
    finance_manager: ['finance_applications'],
    accounting_manager: ['invoices'],
    workshop_custom: [],
  };
  for (const [role, expected] of Object.entries(staffTables)) {
    await check(`staff dashboard: ${role} reads only its workspace tables`, async () => {
      const reads = [];
      const dashboardClient = { from(table) {
        reads.push(table);
        return {
          select() { return this; }, eq() { return this; }, gt() { return this; },
          or() { return this; }, order() { return this; }, limit() { return { data: [], error: null }; },
        };
      } };
      h.reset(role, { dashboardClient });
      const props = await pages.staff();
      assert.ok(!props.loadError, props.loadError);
      assert.deepEqual(reads.sort(), [...expected].sort());
      assert.equal(h.state.privilegedClients, expected.length ? 1 : 0);
      assert.deepEqual(h.state.customerReads, []);
      if (role === 'workshop_custom') assert.equal(props.roleLabel, 'Test role');
      else assert.equal(props.profile.role, role);
    });
  }
  for (const failed of ['sales_leads', 'vehicle_inventory']) {
    await check('sales dashboard isolates failure of ' + failed, async () => {
      const filters = [];
      const dashboardClient = { from(table) {
        return {
          select() { return this; },
          or(filter) { filters.push(filter); return this; },
          order() { return this; },
          async limit() {
            if (table !== failed) return { data: [{ id: table }], error: null };
            if (table === 'vehicle_inventory') throw new Error('PRIVATE_DATABASE_DETAIL');
            return { data: [{ id: 'partial' }], error: { message: 'PRIVATE_DATABASE_DETAIL' } };
          },
        };
      } };
      h.reset('sales_consultant', { dashboardClient });
      const props = await pages.staff();
      assert.deepEqual(filters, [`assigned_to.eq.${props.profile.id},assigned_to.is.null`]);
      assert.deepEqual(props.leads, failed === 'sales_leads' ? null : [{ id: 'sales_leads' }]);
      assert.deepEqual(props.inventory, failed === 'vehicle_inventory' ? null : [{ id: 'vehicle_inventory' }]);
      assert.doesNotMatch(JSON.stringify(props), /PRIVATE_DATABASE_DETAIL/);
    });
  }
  for (const failure of ['rejected', 'partial', 'missing', 'garage', 'both', 'none']) {
    await check('advisor dashboard isolates reads: ' + failure, async () => {
      const garageFailed = failure === 'garage' || failure === 'both';
      const appointmentsFailed = failure !== 'garage' && failure !== 'none';
      const error = { message: 'PRIVATE_DATABASE_DETAIL' };
      const dashboardClient = { from(table) {
        assert.equal(table, 'service_appointments');
        return {
          select() { return this; }, order() { return this; },
          async limit() {
            if (failure === 'rejected' || failure === 'both') throw new Error(error.message);
            if (failure === 'missing') return { data: null, error: null };
            if (failure === 'partial') return { data: [{ id: 'partial' }], error };
            return { data: failure === 'none' ? [] : [{ id: 'appointment' }], error: null };
          },
        };
      } };
      h.reset('service_advisor', {
        dashboardClient,
        cookieRpcResult: garageFailed ? { data: null, error }
          : { data: failure === 'none' ? [] : [{ id: 'review', status: 'pending' }], error: null },
      });
      const props = await pages.staff();
      assert.deepEqual(h.state.rpcs.map(call => call.name), ['garage_review_queue']);
      assert.equal(Boolean(props.loadError), appointmentsFailed);
      assert.equal(Boolean(props.garageError), garageFailed);
      assert.equal(Array.isArray(props.appointments) && Array.isArray(props.vehicles), true);
      assert.deepEqual(Array.from(props.appointments, row => row.id), failure === 'garage' ? ['appointment'] : []);
      assert.deepEqual(Array.from(props.vehicles, row => row.id), garageFailed || failure === 'none' ? [] : ['review']);
      assert.doesNotMatch(JSON.stringify(props), /PRIVATE_DATABASE_DETAIL/);
    });
  }
  for (const failure of ['vehicles', 'parts', 'both', 'none']) {
    await check('inventory dashboard isolates reads: ' + failure, async () => {
      const filters = [];
      const dashboardClient = { from(table) {
        return {
          select() { return this; }, order() { return this; },
          eq(key, value) { filters.push([table, key, value]); return this; },
          async limit() {
            if (table === 'vehicle_inventory' && ['vehicles', 'both'].includes(failure)) {
              throw new Error('PRIVATE_DATABASE_DETAIL');
            }
            if (table === 'spare_parts' && ['parts', 'both'].includes(failure)) {
              return { data: [{ id: 'partial' }], error: { message: 'PRIVATE_DATABASE_DETAIL' } };
            }
            return { data: failure === 'none' ? [] : [{ id: table }], error: null };
          },
        };
      } };
      h.reset('store_inventory_manager', { dashboardClient });
      const props = await pages.staff();
      assert.deepEqual(filters, [['spare_parts', 'is_active', true]]);
      assert.deepEqual(props.vehicles, failure === 'none' ? [] : failure === 'parts' ? [{ id: 'vehicle_inventory' }] : null);
      assert.deepEqual(props.parts, failure === 'none' ? [] : failure === 'vehicles' ? [{ id: 'spare_parts' }] : null);
      assert.equal(Boolean(props.loadError), failure !== 'none');
      assert.doesNotMatch(JSON.stringify(props), /PRIVATE_DATABASE_DETAIL|partial/);
    });
  }
  for (const failure of ['jobs', 'parts', 'missing', 'both', 'none']) {
    await check('mechanic dashboard isolates reads: ' + failure, async () => {
      const filters = [];
      const dashboardClient = { from(table) {
        return {
          select() { return this; }, order() { return this; },
          or(condition) { filters.push([table, condition]); return this; },
          eq(key, value) { filters.push([table, key, value]); return this; },
          gt(key, value) { filters.push([table, key, value]); return this; },
          async limit() {
            if (table === 'workshop_job_cards' && ['jobs', 'both'].includes(failure)) {
              return { data: [{ id: 'partial' }], error: { message: 'PRIVATE_DATABASE_DETAIL' } };
            }
            if (table === 'spare_parts') {
              if (failure === 'missing') return { data: null, error: null };
              if (['parts', 'both'].includes(failure)) throw new Error('PRIVATE_DATABASE_DETAIL');
            }
            return { data: failure === 'none' ? [] : [{ id: table }], error: null };
          },
        };
      } };
      h.reset('mechanic', { userId: 'mechanic-a', dashboardClient });
      const props = await pages.staff();
      assert.deepEqual(filters, [
        ['workshop_job_cards', 'assigned_mechanic.eq.mechanic-a,assigned_mechanic.is.null'],
        ['spare_parts', 'is_active', true], ['spare_parts', 'stock_quantity', 0],
      ]);
      assert.deepEqual(props.jobs, failure === 'none' ? [] : ['jobs', 'both'].includes(failure) ? null : [{ id: 'workshop_job_cards' }]);
      assert.deepEqual(props.parts, failure === 'none' ? [] : failure === 'jobs' ? [{ id: 'spare_parts' }] : null);
      assert.equal(Boolean(props.loadError), failure !== 'none');
      assert.doesNotMatch(JSON.stringify(props), /PRIVATE_DATABASE_DETAIL|partial/);
    });
  }
  const claimForm = actionForm();
  claimForm.set('id', 'lead-a');
  const claimLead = h.modules.staff.claimSalesLeadAction;
  const claimFilters = [['id', 'lead-a'], ['or', 'assigned_to.is.null,assigned_to.eq.customer-a']];

  for (const result of ['rejected', 'partial', 'missing', 'empty', 'loaded']) {
    await check('finance dashboard handles ' + result + ' results', async () => {
      const reads = [];
      const dashboardClient = { from(table) {
        return {
          select() { return this; },
          order(field, options) { reads.push([table, field, options.ascending]); return this; },
          async limit(count) {
            reads.push(count);
            if (result === 'rejected') throw new Error('PRIVATE_DATABASE_DETAIL');
            if (result === 'partial') return { data: [{ id: 'partial' }], error: { message: 'PRIVATE_DATABASE_DETAIL' } };
            if (result === 'missing') return { data: null, error: null };
            return { data: result === 'loaded' ? [{ id: 'application' }] : [], error: null };
          },
        };
      } };
      h.reset('finance_manager', { dashboardClient });
      const props = await pages.staff();
      assert.deepEqual(reads, [['finance_applications', 'created_at', false], 500]);
      assert.equal(Boolean(props.loadError), !['empty', 'loaded'].includes(result));
      assert.deepEqual(Array.from(props.applications, row => row.id), result === 'loaded' ? ['application'] : []);
      assert.doesNotMatch(JSON.stringify(props), /PRIVATE_DATABASE_DETAIL|partial/);
    });
  }
  for (const result of ['rejected', 'partial', 'missing', 'noPayments', 'badAmount', 'unknownStatus', 'empty', 'loaded']) {
    await check('accounting dashboard handles ' + result + ' results', async () => {
      const reads = [];
      const dashboardClient = { from(table) {
        return {
          select(fields) { reads.push([table, fields.includes('payments(id,amount,payment_date,method,status)')]); return this; },
          order(field, options) { reads.push([field, options.ascending]); return this; },
          async limit(count) {
            reads.push(count);
            const invoice = { id: 'invoice', status: 'issued', total_amount: '50.25', payments: [] };
            if (result === 'rejected') throw new Error('PRIVATE_DATABASE_DETAIL');
            if (result === 'partial') return { data: [invoice], error: { message: 'PRIVATE_DATABASE_DETAIL' } };
            if (result === 'missing') return { data: null, error: null };
            if (result === 'noPayments') invoice.payments = null;
            if (result === 'badAmount') invoice.total_amount = null;
            if (result === 'unknownStatus') invoice.payments = [{ amount: 10, status: 'unknown' }];
            if (result === 'loaded') invoice.payments = [{ amount: '10.25', status: 'recorded' }];
            return { data: result === 'empty' ? [] : [invoice], error: null };
          },
        };
      } };
      h.reset('accounting_manager', { dashboardClient });
      const props = await pages.staff();
      assert.deepEqual(reads, [['invoices', true], ['issue_date', false], 500]);
      assert.equal(Boolean(props.loadError), !['empty', 'loaded'].includes(result));
      assert.deepEqual(Array.from(props.invoices, row => row.id), result === 'loaded' ? ['invoice'] : []);
      assert.doesNotMatch(JSON.stringify(props), /PRIVATE_DATABASE_DETAIL/);
    });
  }
  const financeForm = actionForm();
  financeForm.set('id', 'finance-a');
  financeForm.set('status', 'submitted');
  const updateFinance = h.modules.operations.updateFinanceApplicationAction;
  const financeFilters = [['id', 'finance-a'], ['updated_at', financeForm.get('expected_updated_at')]];

  await check('finance update: uses the loaded version and preserves notes on a status-only save', async () => {
    h.reset('finance_manager', { ownerMutation: { updatedRow: { id: 'finance-a' } } });
    assert.equal((await updateFinance({}, financeForm)).message, 'Finance application updated.');
    assert.deepEqual(h.state.writes[0].filters, financeFilters);
    assert.equal(h.state.writes[0].payload.status, 'submitted');
    assert.equal(Object.hasOwn(h.state.writes[0].payload, 'notes'), false);
    assert.deepEqual(h.state.invalidations, ['/dashboard/staff']);
  });

  await check('finance update: a stale version returns a conflict and does not invalidate', async () => {
    h.reset('finance_manager', { ownerMutation: { updatedRow: null } });
    assert.equal((await updateFinance({}, financeForm)).code, 'conflict');
    assert.deepEqual(h.state.writes[0].filters, financeFilters);
    assert.equal(h.state.invalidations.length, 0);
  });

  await check('finance update: a missing version is rejected before writing', async () => {
    const incomplete = new FormData();
    incomplete.set('id', 'finance-a');
    incomplete.set('status', 'submitted');
    h.reset('finance_manager', { ownerMutation: {} });
    assert.equal((await updateFinance({}, incomplete)).code, 'validation');
    assert.equal(h.state.writes.length, 0);
  });

  await check('finance update: submitted notes can be replaced or explicitly cleared', async () => {
    const withNotes = actionForm();
    withNotes.set('id', 'finance-a');
    withNotes.set('status', 'submitted');
    for (const [input, expected] of [['  Lender called.  ', 'Lender called.'], ['', null]]) {
      h.reset('finance_manager', { ownerMutation: { updatedRow: { id: 'finance-a' } } });
      withNotes.set('notes', input);
      assert.ok((await updateFinance({}, withNotes)).message);
      assert.equal(h.state.writes[0].payload.notes, expected);
    }
  });

  const jobForm = actionForm();
  await check('workshop: exclusive claim, mechanic progress and repeat completion', () => verifyWorkshopFlow(h, pages.staff));
  await check('workshop: closed jobs cannot be claimed or reopened', () => verifyClosedWorkshopJobs(h));
  await verifyPartIssue(h, check);
  jobForm.set('id', 'job-a');
  jobForm.set('status', 'quality_check');
  const updateJob = h.modules.operations.updateMechanicJobCardAction;
  const jobFilters = [['id', 'job-a'], ['assigned_mechanic', 'customer-a'],
    ['updated_at', jobForm.get('expected_updated_at')], ['not', 'status', 'in', '("completed","cancelled")']];

  await check('job update: filters by version, assignment and open status and preserves omitted notes', async () => {
    h.reset('mechanic', { ownerMutation: { updatedRow: { id: 'job-a' } } });
    assert.equal((await updateJob({}, jobForm)).message, 'Job card progress saved.');
    assert.deepEqual(h.state.writes[0].filters, jobFilters);
    assert.equal(h.state.writes[0].payload.status, 'quality_check');
    assert.equal(Object.hasOwn(h.state.writes[0].payload, 'diagnosis'), false);
    assert.equal(Object.hasOwn(h.state.writes[0].payload, 'mechanic_notes'), false);
    assert.deepEqual(h.state.invalidations, ['/dashboard/staff']);
  });

  await check('job update: a stale or unavailable job returns a conflict without invalidation', async () => {
    h.reset('mechanic', { ownerMutation: { updatedRow: null } });
    assert.equal((await updateJob({}, jobForm)).code, 'conflict');
    assert.deepEqual(h.state.writes[0].filters, jobFilters);
    assert.equal(h.state.invalidations.length, 0);
  });

  await check('job completion: appointment conflict gives safe advisor guidance', async () => {
    h.reset('mechanic', { ownerMutation: { updateError: { code: 'P1610', message: 'private detail' } } });
    const form = actionForm();
    form.set('id', 'job-a');
    form.set('status', 'completed');
    const result = await updateJob({}, form);
    assert.equal(result.code, 'conflict');
    assert.match(result.error, /service advisor/);
    assert.doesNotMatch(result.error, /private detail/);
    assert.deepEqual(h.state.invalidations, []);
  });
  await check('job update: missing version is rejected before writing', async () => {
    const incomplete = new FormData();
    incomplete.set('id', 'job-a');
    incomplete.set('status', 'quality_check');
    h.reset('mechanic', { ownerMutation: {} });
    assert.equal((await updateJob({}, incomplete)).code, 'validation');
    assert.equal(h.state.writes.length, 0);
  });

  await check('job update: submitted diagnosis can change and notes can be cleared explicitly', async () => {
    const withNotes = actionForm();
    withNotes.set('id', 'job-a');
    withNotes.set('status', 'quality_check');
    withNotes.set('diagnosis', '  Inspection complete.  ');
    withNotes.set('mechanic_notes', '');
    h.reset('mechanic', { ownerMutation: { updatedRow: { id: 'job-a' } } });
    assert.ok((await updateJob({}, withNotes)).message);
    assert.equal(h.state.writes[0].payload.diagnosis, 'Inspection complete.');
    assert.equal(h.state.writes[0].payload.mechanic_notes, null);
  });

  await check('sales lead claim: unassigned lead is claimed with an assignment predicate and audit', async () => {
    h.reset('sales_consultant', { ownerMutation: { currentRow: { id: 'lead-a', assigned_to: null }, updatedRow: { id: 'lead-a' } } });
    assert.equal((await claimLead({}, claimForm)).message, 'Lead assigned to you.');
    assert.equal(h.state.writes.length, 1);
    assert.deepEqual(h.state.writes[0].filters, claimFilters);
    assert.equal(h.state.writes[0].payload.assigned_to, 'customer-a');
    assert.equal(h.state.audits.length, 1);
    assert.equal(h.state.audits[0].action, 'sales.lead_claimed');
    assert.deepEqual(h.state.invalidations, ['/dashboard/staff']);
  });

  await check('sales lead claim: an assigned lead cannot be claimed by another consultant', async () => {
    h.reset('sales_consultant', { ownerMutation: { currentRow: { id: 'lead-a', assigned_to: 'consultant-b' } } });
    assert.match((await claimLead({}, claimForm)).error, /already claimed/);
    assert.equal(h.state.writes.length, 0);
    assert.equal(h.state.audits.length, 0);
    assert.equal(h.state.invalidations.length, 0);
  });

  await check('sales lead claim: a concurrent assignment returns a conflict without audit', async () => {
    h.reset('sales_consultant', { ownerMutation: { currentRow: { id: 'lead-a', assigned_to: null }, updatedRow: null } });
    assert.match((await claimLead({}, claimForm)).error, /claimed by another consultant/);
    assert.equal(h.state.writes.length, 1);
    assert.deepEqual(h.state.writes[0].filters, claimFilters);
    assert.equal(h.state.audits.length, 0);
    assert.equal(h.state.invalidations.length, 0);
  });

  for (const [role, action, auditAction, dashboard] of [
    ['owner', h.modules.owner.updateAppointmentAction, 'appointment.status_updated', '/dashboard/owner'],
    ['service_advisor', h.modules.staff.updateServiceAppointmentStatusAction, 'service.appointment_updated', '/dashboard/staff'],
  ]) {
    const form = actionForm();
    form.set('id', 'appointment-a');
    form.set('status', 'confirmed');
    const version = form.get('expected_updated_at');
    const currentRow = { status: 'requested', updated_at: version };
    const expectedFilters = [['id', 'appointment-a'], ['status', 'requested'], ['updated_at', version]];

    await check(`${role}: a full workshop slot prevents confirmation and audit`, async () => {
      h.reset(role, { ownerMutation: { currentRow, updateError: { code: 'P0812', message: 'private' } } });
      const result = await action({}, form);
      assert.match(result.error, /workshop slot is full/);
      assert.doesNotMatch(result.error, /private/);
      assert.deepEqual(h.state.audits, []);
      assert.deepEqual(h.state.invalidations, []);
    });
    await check(`${role}: appointment confirmation uses the prior status and audits the saved row`, async () => {
      h.reset(role, { ownerMutation: { currentRow, updatedRow: { id: 'appointment-a' } } });
      assert.ok((await action({}, form)).message);
      assert.equal(h.state.writes.length, 1);
      assert.deepEqual(h.state.writes[0].filters, expectedFilters);
      assert.equal(h.state.writes[0].payload.status, 'confirmed');
      assert.equal(h.state.audits.length, 1);
      assert.equal(h.state.audits[0].action, auditAction);
      assert.deepEqual(h.state.invalidations, [dashboard]);
    });

    await check(`${role}: a concurrent appointment change returns a conflict without auditing`, async () => {
      h.reset(role, { ownerMutation: { currentRow, updatedRow: null } });
      assert.match((await action({}, form)).error, /changed elsewhere/);
      assert.equal(h.state.writes.length, 1);
      assert.deepEqual(h.state.writes[0].filters, expectedFilters);
      assert.equal(h.state.audits.length, 0);
      assert.equal(h.state.invalidations.length, 0);
    });

    await check(`${role}: a completed appointment cannot be confirmed again`, async () => {
      h.reset(role, { ownerMutation: { currentRow: { ...currentRow, status: 'completed' } } });
      assert.match((await action({}, form)).error, /transition is not permitted/);
      assert.equal(h.state.writes.length, 0);
      assert.equal(h.state.audits.length, 0);
      assert.equal(h.state.invalidations.length, 0);
    });

    await check(`${role}: a stale appointment form cannot overwrite a newer version with the same status`, async () => {
      h.reset(role, { ownerMutation: { currentRow: { ...currentRow, updated_at: '2026-11-15T10:01:00Z' } } });
      assert.equal((await action({}, form)).code, 'conflict');
      assert.equal(h.state.writes.length, 0);
      assert.equal(h.state.audits.length, 0);
      assert.equal(h.state.invalidations.length, 0);
    });

    await check(`${role}: an appointment edit requires a version from the loaded form`, async () => {
      const incomplete = new FormData();
      incomplete.set('id', 'appointment-a');
      incomplete.set('status', 'confirmed');
      h.reset(role, { ownerMutation: { currentRow } });
      assert.equal((await action({}, incomplete)).code, 'validation');
      assert.equal(h.state.ownerReads.length, 0);
      assert.equal(h.state.writes.length, 0);
    });
  }
  for (const [group, [file, matrix]] of Object.entries(groups)) {
    await check(`${group}: every exported action has an explicit role expectation`, () => {
      const actual = Object.keys(h.modules[group]).filter(key => typeof h.modules[group][key] === 'function').sort();
      assert.deepEqual(actual, Object.keys(matrix).sort(), file);
    });
    for (const [name, allowed] of Object.entries(matrix)) {
      const action = h.modules[group][name];
      await check(`${name}: anonymous, inactive and wrong-role callers cannot reach a write`, async () => {
        const callers = [{ role: null }, ...roles.filter(role => role !== allowed).map(role => ({ role })),
          ...roles.map(role => ({ role, active: false })), { role: allowed, profileExists: false }];
        for (const caller of callers) {
          h.reset(caller.role, caller);
          const result = await action({}, actionForm());
          assert.ok(result.error, `${name}: ${JSON.stringify(caller)} must be rejected`);
          assert.equal(h.state.privilegedClients, 0, 'denied user constructed service client');
          assert.equal(h.state.writes.length, 0, 'denied user reached cookie UPDATE');
          assert.equal(h.state.rpcs.length, 0, 'denied user invoked RPC');
          assert.equal(h.state.invalidations.length, 0, 'denied user invalidated workspace');
        }
      });
      if (group !== 'customer') await check(`${name}: allowed active role reaches privileged client boundary`, async () => {
        h.reset(allowed);
        await action({}, actionForm());
        assert.equal(h.state.privilegedClients, 1, 'control failed: authorization was not actually reached');
      });
    }
  }
  await check('invoice review: requires confirmation, ignores forged actor and detects stale releases', async () => {
    h.reset('accounting_manager', { paymentRpcResult: { data: 2, error: null } });
    const form = new FormData();
    for (const [key, value] of Object.entries({
      invoice_id: vehicleId, review_action: 'release', revision: '1', actor: 'spoof', account: sourceId,
    })) form.set(key, value);
    const review = h.modules.operations.reviewInvoiceAction;
    assert.equal((await review({}, form)).code, 'validation');
    assert.equal(h.state.rpcs.length, 0);
    form.set('confirmed', 'yes');
    assert.ok((await review({}, form)).message);
    assert.equal(h.state.rpcs[0].params.p_actor, h.state.userId);
    assert.equal(h.state.rpcs[0].params.p_account, null);
    h.state.paymentRpcResult = { error: { code: 'P1011' } };
    assert.equal((await review({}, form)).code, 'conflict');
  });
  await check('staff invoice: validates calendar dates and preserves an optional due date', async () => {
    h.reset('accounting_manager', {
      paymentRpcResult: { data: '69aa3dfa-432a-45c8-8770-19d57bead700', error: null },
    });
    const create = h.modules.operations.createInvoiceAction;
    const form = new FormData();
    for (const [key, value] of Object.entries({
      invoice_request_key: 'fc839264-4f4b-446d-b872-a5145aadc8ef', customer_name: 'Synthetic customer', invoice_type: 'service',
      description: 'Synthetic item', quantity: '1', unit_price: '40', tax_rate: '0',
    })) form.set(key, value);

    form.set('issue_date', '2026-02-30');
    assert.equal((await create({}, form)).error, 'Enter a valid invoice issue date.');
    form.set('issue_date', '2024-02-29');
    for (const due of ['2024-02-28', '2024-02-30', '2024-02-29-extra']) {
      form.set('due_date', due);
      assert.equal((await create({}, form)).error, 'Enter a valid due date on or after the issue date.');
    }
    assert.equal(h.state.rpcs.length, 0);
    assert.equal(h.state.invalidations.length, 0);

    for (const due of ['', '2024-02-29']) {
      form.set('due_date', due);
      assert.equal((await create({}, form)).message, 'Invoice created and issued.');
      const { name, params } = h.state.rpcs.at(-1);
      assert.equal(name, 'issue_numbered_invoice');
      assert.equal(params.p_issue_date, '2024-02-29');
      assert.equal(params.p_due_date, due || null);
    }
    assert.equal(h.state.rpcs.length, 2);
    h.state.paymentRpcResult = { data: null, error: null };
    const unconfirmed = await create({}, form);
    assert.equal(unconfirmed.code, 'unavailable');
    assert.equal(unconfirmed.message, undefined);
    assert.deepEqual(h.state.invalidations, ['/dashboard/staff', '/dashboard/staff']);
  });
  await check('staff invoice: rejects precision loss and sends valid decimal values to the RPC', async () => {
    h.reset('accounting_manager', {
      paymentRpcResult: { data: '69aa3dfa-432a-45c8-8770-19d57bead700', error: null },
    });
    const create = h.modules.operations.createInvoiceAction;
    const form = new FormData();
    const fields = {
      invoice_request_key: 'fc839264-4f4b-446d-b872-a5145aadc8ef', customer_name: 'Synthetic customer', invoice_type: 'service', issue_date: '2026-12-16',
      description: 'Synthetic item', quantity: '1.25', unit_price: '40.100', tax_rate: '18.50',
    };
    for (const [key, value] of Object.entries(fields)) form.set(key, value);
    for (const [key, value] of [
      ['quantity', '0'], ['quantity', '1.251'], ['unit_price', '40.125'],
      ['unit_price', '1e2'], ['unit_price', '10000000000'], ['tax_rate', '18.501'], ['tax_rate', '100.01'],
    ]) {
      form.set(key, value);
      assert.equal((await create({}, form)).code, 'validation', `${key}: ${value}`);
      form.set(key, fields[key]);
    }
    assert.equal(h.state.rpcs.length, 0);
    assert.equal((await create({}, form)).message, 'Invoice created and issued.');
    const { p_quantity, p_unit_price, p_tax_rate } = h.state.rpcs[0].params;
    assert.deepEqual([p_quantity, p_unit_price, p_tax_rate], [1.25, 40.10, 18.5]);
  });

  await check('staff invoice: database numeric overflow returns a safe validation error', async () => {
    h.reset('accounting_manager', {
      paymentRpcResult: { data: null, error: { code: '22003', message: 'Private database detail' } },
    });
    const form = new FormData();
    for (const [key, value] of Object.entries({
      invoice_request_key: 'fc839264-4f4b-446d-b872-a5145aadc8ef', customer_name: 'Synthetic customer', invoice_type: 'service', issue_date: '2026-12-16',
      description: 'Synthetic item', quantity: '2', unit_price: '9999999999.99', tax_rate: '0',
    })) form.set(key, value);
    const result = await h.modules.operations.createInvoiceAction({}, form);
    assert.equal(result.code, 'validation');
    assert.match(result.error, /invoice total is too large/);
    assert.doesNotMatch(result.error, /Private database detail/);
    assert.equal(h.state.rpcs.length, 1);
    assert.equal(h.state.invalidations.length, 0);
  });

  await check('staff invoice: duplicate number gives a safe failure without reporting issuance', async () => {
    h.reset('accounting_manager', {
      paymentRpcResult: { data: null, error: { code: '23505', message: 'private duplicate invoice detail' } },
    });
    const form = new FormData();
    for (const [key, value] of Object.entries({
      invoice_request_key: 'fc839264-4f4b-446d-b872-a5145aadc8ef', customer_name: 'Synthetic customer', invoice_type: 'service', issue_date: '2026-12-17',
      description: 'Synthetic item', quantity: '2', unit_price: '32', tax_rate: '25',
    })) form.set(key, value);
    const result = await h.modules.operations.createInvoiceAction({}, form);
    assert.equal(h.state.rpcs.length, 1);
    assert.equal(result.code, 'unavailable');
    assert.ok(result.referenceId);
    assert.equal(result.message, undefined);
    assert.doesNotMatch(JSON.stringify([result, h.state.errorLogs]), /private duplicate invoice detail/);
    assert.deepEqual(h.state.invalidations, []);
  });
  await check('staff payment: overpayment is rejected without reporting a balance change', async () => {
    h.reset('accounting_manager', {
      paymentRpcResult: { data: null, error: { message: 'Payment exceeds the outstanding invoice balance' } },
    });
    const form = new FormData();
    for (const [key, value] of Object.entries({
      invoice_id: 'invoice-fixture', amount: '40.01', payment_date: '2026-12-17', method: 'upi',
      payment_request_key: 'fc839264-4f4b-446d-b872-a5145aadc8ef',
    })) form.set(key, value);
    const result = await h.modules.operations.recordInvoicePaymentAction({}, form);
    assert.equal(result.error, 'Payment exceeds the outstanding balance.');
    assert.equal(result.message, undefined);
    assert.deepEqual(h.state.invalidations, []);
  });
  await check('staff payment: validate and forward the exact retry key to the payment RPC', async () => {
    h.reset('accounting_manager', {
      paymentRpcResult: { data: 'fc839264-4f4b-446d-b872-a5145aadc8ef', error: null },
    });
    const pay = h.modules.operations.recordInvoicePaymentAction;
    const form = new FormData();
    form.set('invoice_id', 'invoice-fixture');
    form.set('amount', '40');
    form.set('payment_date', '2026-12-16');
    form.set('method', 'cash');
    form.set('reference', 'Synthetic reference');
    assert.equal((await pay({}, form)).code, 'validation');
    form.set('payment_request_key', 'invalid');
    assert.equal((await pay({}, form)).code, 'validation');
    assert.equal(h.state.rpcs.length, 0);
    assert.equal(h.state.invalidations.length, 0);

    const key = 'b7e99ac3-5c17-4850-a7b5-2574f6ae0b21';
    form.set('payment_request_key', key);
    for (const amount of ['0', '40.001', '10000000000', 'Infinity']) {
      form.set('amount', amount);
      assert.equal((await pay({}, form)).code, 'validation', amount);
    }
    assert.equal(h.state.rpcs.length, 0);
    form.set('amount', '40.010');
    for (const date of ['2026-02-29', '2026-02-30', '2026-12-16-extra', '0000-01-01']) {
      form.set('payment_date', date);
      const result = await pay({}, form);
      assert.equal(result.code, 'validation', date);
      assert.equal(result.error, 'Enter a valid payment date.', date);
    }
    assert.equal(h.state.rpcs.length, 0);
    form.set('payment_date', '2024-02-29');
    for (let attempt = 0; attempt < 2; attempt++) {
      assert.equal((await pay({}, form)).message, 'Payment recorded and invoice balance updated.');
    }
    assert.equal(h.state.rpcs.length, 2);
    for (const { name, params } of h.state.rpcs) {
      assert.equal(name, 'record_invoice_payment_once');
      assert.equal(params.p_request_key, key);
      assert.equal(params.p_amount, 40.01);
      assert.equal(params.p_payment_date, '2024-02-29');
      assert.equal(params.p_reference, 'Synthetic reference');
      assert.equal(params.p_recorded_by, 'customer-a');
    }
    assert.deepEqual(h.state.invalidations, ['/dashboard/staff', '/dashboard/staff']);

    h.state.paymentRpcResult = {
      data: null,
      error: { message: 'Payment request key already used with different details' },
    };
    form.set('amount', '41');
    const conflict = await pay({}, form);
    assert.equal(conflict.code, 'conflict');
    assert.match(conflict.error, /Review the invoice before starting a new payment/);
    assert.equal(conflict.message, undefined);
    assert.equal(h.state.rpcs.at(-1).params.p_request_key, key);
    assert.deepEqual(h.state.invalidations, ['/dashboard/staff', '/dashboard/staff']);

    h.state.paymentRpcResult = { data: {}, error: null };
    const unconfirmed = await pay({}, form);
    assert.equal(unconfirmed.code, 'unavailable');
    assert.equal(unconfirmed.message, undefined);
    assert.equal(h.state.rpcs.at(-1).params.p_request_key, key);
    assert.deepEqual(h.state.invalidations, ['/dashboard/staff', '/dashboard/staff']);
  });
  await check('staff invitation: anonymous, inactive and non-owner callers cannot construct service client', async () => {
    for (const caller of [{ role: null }, ...roles.filter(role => role !== 'owner').map(role => ({ role })),
      ...roles.map(role => ({ role, active: false })), { role: 'owner', profileExists: false }]) {
      h.reset(caller.role, caller);
      const result = await h.modules.inviteStaffAction({}, actionForm());
      assert.ok(result.error);
      assert.equal(h.state.privilegedClients, 0);
    }
  });
  await check('staff invitation: active owner reaches service client boundary', async () => {
    h.reset('owner');
    const data = actionForm(); data.set('email', 'staff@example.invalid'); data.set('role', 'mechanic');
    await assert.rejects(h.modules.inviteStaffAction({}, data), /OFFLINE_PRIVILEGED_BOUNDARY/);
    assert.equal(h.state.privilegedClients, 1);
  });
  await check('staff invitation: setup failure after creation asks the owner to review before retry', async () => {
    h.reset('owner', { invitationSteps: [] });
    const form = actionForm();
    form.set('email', 'staff@example.invalid');
    form.set('role', 'mechanic');
    const result = await h.modules.inviteStaffAction({}, form);
    assert.equal(result.error, 'The invitation was created, but staff access setup did not complete. Ask the system administrator to review this account before sending another invitation.');
    assert.equal(result.message, undefined);
    assert.deepEqual(h.state.invitationSteps, ['create invitation', 'set up staff profile']);
    assert.match(result.referenceId, /^ERR-[A-HJ-NP-Z2-9]{8}$/);
    assert.equal(h.state.errorLogs.length, 1);
    const [event, details] = h.state.errorLogs[0];
    assert.equal(event, 'ACTION_FAILED');
    assert.equal(details.referenceId, result.referenceId);
    assert.equal(details.action, 'auth.staff_invitation.profile_setup');
    assert.deepEqual(Object.keys(details).sort(), ['action', 'referenceId']);
  });
  await check('Owner report: CSV uses CRLF between rows and preserves embedded punctuation', async () => {
    h.reset('owner', { ownerReport: {
      sales_leads: [{ customer_name: 'Sample, "Lead"\nSecond line', email: null, phone: '+9000000001', interest: '=example', status: 'new', created_at: '2026-11-15' }],
      vehicle_inventory: [{ model: 'Example', variant: '  \uFF1Dexample', color: ' Blue', stock_code: ' \tDEMO-1', quantity: 3, status: 'available' }],
      service_appointments: [{ customer_name: 'Sample appointment', phone: '9000000002', model: 'Example', service_date: '2026-11-16', service_slot: '10:00-11:00', status: 'confirmed' }],
      content_articles: [{ title: 'Example article', category: 'Showroom News', status: 'draft', author_name: 'Example Author', created_at: '2026-11-15', published_at: null }],
      user_profiles: [{ full_name: null, email: 'sample@example.invalid', role: 'mechanic', is_active: false, created_at: '2026-11-15' }],
    } });
    const result = await h.modules.owner.exportOwnerReportAction();
    assert.equal(result.error, undefined);
    assert.equal(result.csv, [
      '"section","field_1","field_2","field_3","field_4","field_5","field_6"',
      `"lead","Sample, ""Lead""\nSecond line","","'+9000000001","'=example","new","2026-11-15"`,
      '"inventory","Example","\'  \uFF1Dexample"," Blue","\' \tDEMO-1","3","available"',
      '"appointment","Sample appointment","9000000002","Example","2026-11-16","10:00-11:00","confirmed"',
      '"article","Example article","Showroom News","draft","Example Author","2026-11-15",""',
      '"staff","","sample@example.invalid","mechanic","inactive","2026-11-15",""',
    ].join('\r\n'));
  });
  await check('Owner report: blocks an incomplete CSV when the database returns fewer rows than counted', async () => {
    h.reset('owner', {
      ownerReport: { sales_leads: [], vehicle_inventory: [], service_appointments: [], content_articles: [], user_profiles: [] },
      ownerReportCounts: { service_appointments: 1 },
    });
    const result = await h.modules.owner.exportOwnerReportAction();
    assert.equal(result.code, 'unavailable');
    assert.equal(result.csv, undefined);
    assert.match(result.referenceId, /^ERR-/);
  });
  await check('Owner report: reads all pages in stable order and does not export row IDs', async () => {
    const leads = Array.from({ length: 1001 }, (_, index) => ({
      id: `internal-lead-${index}`, customer_name: `Synthetic lead ${index}`, status: 'new',
    }));
    h.reset('owner', { ownerReport: {
      sales_leads: leads, vehicle_inventory: [], service_appointments: [], content_articles: [], user_profiles: [],
    } });
    const result = await h.modules.owner.exportOwnerReportAction();
    assert.equal(result.error, undefined);
    assert.equal(result.csv.split('\r\n').length, 1002);
    assert.match(result.csv, /Synthetic lead 1000/);
    assert.doesNotMatch(result.csv, /internal-lead/);
    assert.deepEqual(h.state.ownerReportPages.filter(p => p.table === 'sales_leads').map(p => [p.from, p.to, p.order]), [
      [0, 499, ['created_at', 'id']], [500, 999, ['created_at', 'id']], [1000, 1499, ['created_at', 'id']],
    ]);
  });

  await check('Owner report: rejects totals beyond the export limit before fetching another page', async () => {
    h.reset('owner', {
      ownerReport: { sales_leads: [], vehicle_inventory: [], service_appointments: [], content_articles: [], user_profiles: [] },
      ownerReportCounts: { sales_leads: 5001 },
    });
    const result = await h.modules.owner.exportOwnerReportAction();
    assert.match(result.error, /export limit for sales leads/);
    assert.equal(result.csv, undefined);
    assert.equal(h.state.ownerReportPages.filter(p => p.table === 'sales_leads').length, 1);
  });

  await check('Owner report: refuses pages with a changed count or a repeated row', async () => {
    const rows = Array.from({ length: 501 }, (_, index) => ({ id: `synthetic-${index}` }));
    for (const counts of [{ sales_leads: (from) => from === 0 ? 501 : 502 }, {}]) {
      h.reset('owner', { ownerReport: {
        sales_leads: counts.sales_leads ? rows : [...rows.slice(0, 500), rows[0]],
        vehicle_inventory: [], service_appointments: [], content_articles: [], user_profiles: [],
      }, ownerReportCounts: counts });
      const result = await h.modules.owner.exportOwnerReportAction();
      assert.equal(result.csv, undefined);
      assert.match(result.referenceId, /^ERR-/);
    }
  });
  await check('Owner report: blocks an unverified CSV when an exact count is missing', async () => {
    h.reset('owner', {
      ownerReport: { sales_leads: [], vehicle_inventory: [], service_appointments: [], content_articles: [], user_profiles: [] },
      ownerReportCounts: { sales_leads: null },
    });
    const result = await h.modules.owner.exportOwnerReportAction();
    assert.equal(result.code, 'unavailable');
    assert.equal(result.csv, undefined);
    assert.match(result.referenceId, /^ERR-/);
  });
  const staffTarget = { id: 'staff-a', role: 'service_advisor', updated_at: '2026-11-15T10:00:00.123456+00:00' };
  function updateStaffAccess(overrides = {}, expectedUpdatedAt = staffTarget.updated_at) {
    h.reset('owner', { ownerMutation: { target: staffTarget, updatedRow: { id: staffTarget.id }, ...overrides } });
    const form = new FormData();
    for (const [key, value] of Object.entries({ id: staffTarget.id, role: 'mechanic', status: 'inactive' })) form.set(key, value);
    if (expectedUpdatedAt !== null) form.set('expected_updated_at', expectedUpdatedAt);
    return h.modules.owner.updateStaffAccessAction({}, form);
  }
  await check('staff access: confirmed update matches the observed role and exact version before audit', async () => {
    const result = await updateStaffAccess();
    assert.match(result.message, /Staff access updated/);
    assert.equal(h.state.writes.length, 1);
    const write = h.state.writes[0];
    assert.equal(write.table, 'user_profiles');
    assert.equal(write.projection, 'id');
    assert.deepEqual(write.filters, [['id', staffTarget.id], ['role', staffTarget.role], ['updated_at', staffTarget.updated_at]]);
    assert.equal(h.state.audits.length, 1);
    assert.equal(h.state.audits[0].entity_id, staffTarget.id);
    assert.deepEqual(h.state.invalidations, ['/dashboard/owner']);
  });
  await check('staff access: protected targets never reach the write or audit', async () => {
    for (const role of ['owner', 'customer']) {
      const result = await updateStaffAccess({ target: { ...staffTarget, role } });
      assert.ok(result.error);
      assert.equal(h.state.writes.length, 0);
      assert.equal(h.state.audits.length, 0);
    }
  });
  await check('staff access: missing or stale target is a conflict without audit or invalidation', async () => {
    for (const [overrides, writeCount] of [[{ target: null }, 0], [{ updatedRow: null }, 1]]) {
      const result = await updateStaffAccess(overrides);
      assert.equal(result.code, 'conflict');
      assert.equal(result.message, undefined);
      assert.equal(h.state.writes.length, writeCount);
      assert.equal(h.state.audits.length, 0);
      assert.equal(h.state.invalidations.length, 0);
    }
  });
  await check('staff access: a missing or stale form version cannot overwrite newer access', async () => {
    const cases = [
      [null, 'validation'], [' ', 'validation'], ['x'.repeat(81), 'validation'],
      ['2026-11-15T09:00:00+00:00', 'conflict'],
    ];
    for (const [formVersion, code] of cases) {
      const result = await updateStaffAccess({}, formVersion);
      assert.equal(result.code, code);
      assert.equal(result.message, undefined);
      assert.equal(h.state.writes.length, 0);
      assert.equal(h.state.audits.length, 0);
      assert.equal(h.state.invalidations.length, 0);
    }
  });
  await check('staff access: audit failure preserves committed success and shows a safe warning', async () => {
    const result = await updateStaffAccess({ auditError: { message: 'PRIVATE_AUDIT_DETAIL' } });
    assert.equal(result.error, undefined);
    assert.match(result.message, /Staff access updated/);
    assert.match(result.message, /audit record could not be saved/i);
    assert.doesNotMatch(result.message, /PRIVATE_AUDIT_DETAIL/);
    assert.equal(h.state.audits.length, 1);
    assert.deepEqual(h.state.invalidations, ['/dashboard/owner']);
  });
  const articleVersion = '2026-11-15T10:00:00.123456+00:00';
  function updateArticle(ownerMutation, status = 'published', formVersion = articleVersion) {
    h.reset('owner', { ownerMutation });
    const form = new FormData();
    form.set('id', 'article-a');
    form.set('status', status);
    if (formVersion !== null) form.set('expected_updated_at', formVersion);
    return h.modules.owner.updateArticleStatusAction({}, form);
  }
  await check('Owner article status: invalid form version stops before data access', async () => {
    for (const formVersion of [null, ' ', 'x'.repeat(81)]) {
      const result = await updateArticle({ updatedRow: { id: 'article-a' } }, 'published', formVersion);
      assert.equal(result.code, 'validation');
      assert.equal(h.state.writes.length, 0);
      assert.equal(h.state.ownerReads.length, 0);
      assert.equal(h.state.audits.length, 0);
      assert.equal(h.state.invalidations.length, 0);
    }
  });
  await check('Owner article status: exact version and write outcome control audit and refresh', async () => {
    const cases = [
      [{ updatedRow: { id: 'article-a' } }, 'published', 0],
      [{ updatedRow: { id: 'article-a' } }, 'draft', 0],
      [{ updatedRow: { id: 'article-a' } }, 'archived', 0],
      [{ updatedRow: null, currentRow: { id: 'article-a' } }, 'published', 1, 'conflict'],
      [{ updatedRow: null }, 'published', 1, 'not_found'],
      [{ updatedRow: null, updateError: { message: 'PRIVATE_WRITE_DETAIL' } }, 'published', 0, 'unavailable'],
      [{ updatedRow: null, lookupError: { message: 'PRIVATE_WRITE_DETAIL' } }, 'published', 1, 'unavailable'],
    ];
    for (const [ownerMutation, status, expectedReads, failureCode] of cases) {
      const result = await updateArticle(ownerMutation, status);
      assert.equal(h.state.writes.length, 1);
      const write = h.state.writes[0];
      assert.equal(write.table, 'content_articles');
      assert.deepEqual(write.filters, [['id', 'article-a'], ['updated_at', articleVersion]]);
      assert.equal(write.projection, 'id');
      assert.equal(write.payload.status, status);
      assert.ok(write.payload.updated_at);
      if (status === 'published') assert.ok(Number.isFinite(Date.parse(write.payload.published_at)));
      else assert.equal(write.payload.published_at, null);
      assert.equal(h.state.ownerReads.length, expectedReads);
      for (const read of h.state.ownerReads) assert.deepEqual(read, { table: 'content_articles', filters: [['id', 'article-a']], projection: 'id' });
      if (failureCode) {
        assert.equal(result.code, failureCode);
        assert.ok(result.error);
        assert.doesNotMatch(result.error, /PRIVATE_WRITE_DETAIL/);
        if (failureCode === 'not_found') assert.match(result.error, /article no longer exists/i);
        assert.equal(result.message, undefined);
        assert.equal(h.state.audits.length, 0);
        assert.equal(h.state.invalidations.length, 0);
      } else {
        assert.equal(result.message, 'Article status updated.');
        assert.equal(h.state.audits.length, 1);
        assert.equal(h.state.audits[0].action, 'article.status_updated');
        assert.equal(h.state.audits[0].entity_id, 'article-a');
        assert.deepEqual(h.state.invalidations, ['/dashboard/owner', '/blogs']);
      }
    }
  });
  const inventoryVersion = '2026-11-15T10:00:00.123456+00:00';
  function updateInventory(ownerMutation, formVersion = inventoryVersion) {
    h.reset('owner', { ownerMutation });
    const form = new FormData();
    for (const [name, value] of Object.entries({ id: 'stock-a', status: 'available', quantity: '3' })) form.set(name, value);
    if (formVersion !== null) form.set('expected_updated_at', formVersion);
    return h.modules.owner.updateInventoryAction({}, form);
  }
  await check('Owner inventory update: missing or invalid form version stops before data access', async () => {
    for (const formVersion of [null, ' ', 'x'.repeat(81)]) {
      const result = await updateInventory({ updatedRow: { id: 'stock-a' } }, formVersion);
      assert.equal(result.code, 'validation');
      assert.equal(h.state.writes.length, 0);
      assert.equal(h.state.ownerReads.length, 0);
      assert.equal(h.state.audits.length, 0);
      assert.equal(h.state.invalidations.length, 0);
    }
  });
  await check('Owner inventory update: exact version and outcome determine audit and refresh', async () => {
    const cases = [
      [{ updatedRow: { id: 'stock-a' } }, 0],
      [{ updatedRow: null, currentRow: { id: 'stock-a' } }, 1, 'conflict'],
      [{ updatedRow: null }, 1, 'not_found'],
      [{ updatedRow: null, updateError: { message: 'PRIVATE_ERROR' } }, 0, 'unavailable'],
      [{ updatedRow: null, lookupError: { message: 'PRIVATE_ERROR' } }, 1, 'unavailable'],
    ];
    for (const [ownerMutation, expectedReads, failureCode] of cases) {
      const result = await updateInventory(ownerMutation);
      assert.equal(h.state.writes.length, 1);
      const write = h.state.writes[0];
      assert.equal(write.table, 'vehicle_inventory');
      assert.deepEqual(write.filters, [['id', 'stock-a'], ['updated_at', inventoryVersion]]);
      assert.equal(write.projection, 'id');
      assert.equal(h.state.ownerReads.length, expectedReads);
      for (const read of h.state.ownerReads) assert.deepEqual(read.filters, [['id', 'stock-a']]);
      if (failureCode) {
        assert.equal(result.code, failureCode);
        assert.ok(result.error);
        assert.doesNotMatch(result.error, /PRIVATE_ERROR/);
        assert.equal(h.state.audits.length, 0);
        assert.equal(h.state.invalidations.length, 0);
      } else {
        assert.equal(result.message, 'Inventory updated.');
        assert.equal(write.payload.status, 'available');
        assert.equal(write.payload.quantity, 3);
        assert.equal(write.payload.updated_by, 'customer-a');
        assert.equal(h.state.audits.length, 1);
        assert.equal(h.state.audits[0].entity_id, 'stock-a');
        assert.deepEqual(h.state.invalidations, ['/dashboard/owner']);
      }
    }
  });
  const leadVersion = '2026-11-15T10:00:00.123456+00:00';
  function updateLead(ownerMutation, formVersion = leadVersion) {
    h.reset('owner', { ownerMutation });
    const form = new FormData();
    form.set('id', 'lead-a');
    form.set('status', 'contacted');
    if (formVersion !== null) form.set('expected_updated_at', formVersion);
    return h.modules.owner.updateLeadStatusAction({}, form);
  }
  await check('Owner lead status: missing or invalid form version stops before data access', async () => {
    for (const formVersion of [null, ' ', 'x'.repeat(81)]) {
      const result = await updateLead({ updatedRow: { id: 'lead-a' } }, formVersion);
      assert.equal(result.code, 'validation');
      assert.equal(h.state.writes.length, 0);
      assert.equal(h.state.ownerReads.length, 0);
      assert.equal(h.state.audits.length, 0);
      assert.equal(h.state.invalidations.length, 0);
    }
  });
  await check('Owner lead status: exact version and outcome determine audit and refresh', async () => {
    const cases = [
      [{ updatedRow: { id: 'lead-a' } }, 0],
      [{ updatedRow: null, currentRow: { id: 'lead-a' } }, 1, 'conflict'],
      [{ updatedRow: null }, 1, 'not_found'],
      [{ updatedRow: null, updateError: { message: 'PRIVATE_ERROR' } }, 0, 'unavailable'],
      [{ updatedRow: null, lookupError: { message: 'PRIVATE_ERROR' } }, 1, 'unavailable'],
    ];
    for (const [ownerMutation, expectedReads, failureCode] of cases) {
      const result = await updateLead(ownerMutation);
      assert.equal(h.state.writes.length, 1);
      const write = h.state.writes[0];
      assert.equal(write.table, 'sales_leads');
      assert.deepEqual(write.filters, [['id', 'lead-a'], ['updated_at', leadVersion]]);
      assert.equal(write.projection, 'id');
      assert.equal(write.payload.status, 'contacted');
      assert.ok(write.payload.updated_at);
      assert.equal(h.state.ownerReads.length, expectedReads);
      for (const read of h.state.ownerReads) assert.deepEqual(read, { table: 'sales_leads', filters: [['id', 'lead-a']], projection: 'id' });
      if (failureCode) {
        assert.equal(result.code, failureCode);
        assert.ok(result.error);
        assert.doesNotMatch(result.error, /PRIVATE_ERROR/);
        if (failureCode === 'not_found') assert.match(result.error, /lead no longer exists/i);
        assert.equal(h.state.audits.length, 0);
        assert.equal(h.state.invalidations.length, 0);
      } else {
        assert.equal(result.message, 'Lead status updated.');
        assert.equal(h.state.audits.length, 1);
        assert.equal(h.state.audits[0].action, 'lead.status_updated');
        assert.equal(h.state.audits[0].entity_id, 'lead-a');
        assert.deepEqual(h.state.invalidations, ['/dashboard/owner']);
      }
    }
  });
  function accountForm() {
    const data = actionForm();
    data.set('email', ' A@Example.invalid ');
    data.set('password', 'offline test only');
    data.set('role', 'owner');
    return data;
  }
  await check('signup: confirmation uses the configured callback and sends only name metadata', async () => {
    h.reset('customer', { user: false });
    const result = await h.modules.login.signUpCustomerAction({}, accountForm());
    assert.match(result.message, /confirm your email/i);
    assert.equal(h.state.user, false);
    assert.equal(h.state.signup.email, 'a@example.invalid');
    assert.equal(h.state.signup.options.emailRedirectTo, 'https://showroom.invalid/auth/callback');
    assert.deepEqual({ ...h.state.signup.options.data }, { full_name: 'Test Customer' });
    assert.equal(h.state.privilegedClients, 0);
  });
  await check('signup: short passwords are rejected before contacting Auth', async () => {
    h.reset(null);
    const data = accountForm();
    data.set('password', '123456789');
    assert.ok((await h.modules.login.signUpCustomerAction({}, data)).error);
    assert.equal(h.state.signup, null);
  });
  await check('signup: an immediate non-customer session is cleared', async () => {
    h.reset('owner', { user: false, immediateSession: true });
    assert.ok((await h.modules.login.signUpCustomerAction({}, accountForm())).error);
    assert.equal(h.state.signOuts, 1);
    assert.equal(h.state.user, false);
  });
  await check('login: unconfirmed email and inactive profile give the same generic response', async () => {
    h.reset('customer', { user: false, signInError: { status: 400, message: 'Email not confirmed' } });
    const denied = await h.modules.login.signInAction({}, accountForm());
    assert.match(denied.error, /Unable to sign in/);
    assert.doesNotMatch(denied.error, /Email not confirmed/i);
    h.reset('customer', { user: false, active: false });
    assert.equal((await h.modules.login.signInAction({}, accountForm())).error, denied.error);
    assert.equal(h.state.signOuts, 1);
    assert.equal(h.state.user, false);
  });
  await check('customer login permits an own contact edit and logout blocks subsequent writes', async () => {
    h.reset('customer', { user: false });
    await assert.rejects(h.modules.login.signInAction({}, accountForm()), /^Error: REDIRECT:\/dashboard\/user$/);
    const data = actionForm();
    data.set('full_name', ' Updated Customer ');
    data.set('phone', '');
    assert.ok((await h.modules.customer.updateCustomerProfileAction({}, data)).message);
    assert.deepEqual({ ...h.state.writes[0].payload }, { full_name: 'Updated Customer', phone: null });
    assert.deepEqual(h.state.writes[0].filters, [['id', 'customer-a']]);
    await assert.rejects(h.modules.login.signOutAction(), /^Error: REDIRECT:\/$/);
    await assert.rejects(h.modules.auth.requireRole(['customer']), /REDIRECT:\/login\?reason=sign-in&portal=customer$/);
    assert.ok((await h.modules.customer.updateCustomerProfileAction({}, data)).error);
    assert.equal(h.state.writes.length, 1);
    assert.deepEqual(h.state.invalidations, ['/dashboard/user']);
    assert.equal(h.state.privilegedClients, 0);
  });
  await check('profile update: submitted victim ID and protected fields are ignored', async () => {
    h.reset('customer');
    const data = actionForm();
    for (const [key, value] of Object.entries({ id: 'customer-b', role: 'owner', is_active: 'false', email: 'b@example.invalid', updated_at: 'forged' })) data.set(key, value);
    const result = await h.modules.customer.updateCustomerProfileAction({}, data);
    assert.ok(result.message);
    assert.equal(h.state.privilegedClients, 0);
    assert.equal(h.state.writes.length, 1);
    const write = h.state.writes[0];
    assert.equal(write.table, 'user_profiles');
    assert.deepEqual(write.filters, [['id', 'customer-a']]);
    assert.deepEqual(Object.keys(write.payload).sort(), ['full_name', 'phone']);
  });
  await check('profile update: zero affected rows is failure and does not invalidate', async () => {
    h.reset('customer', { updateResult: { data: null, error: null } });
    const result = await h.modules.customer.updateCustomerProfileAction({}, actionForm());
    assert.ok(result.error);
    assert.equal(result.message, undefined);
    assert.equal(h.state.invalidations.length, 0);
  });
  await check('profile update: database message stays private', async () => {
    h.reset('customer', { updateResult: { data: null, error: { message: 'PRIVATE_DATABASE_DETAIL' } } });
    const result = await h.modules.customer.updateCustomerProfileAction({}, actionForm());
    assert.ok(result.error);
    assert.ok(!JSON.stringify(result).includes('PRIVATE_DATABASE_DETAIL'));
  });
  await check('booking: advisor confirmation reaches only the requesting customer on refresh', async () => {
    h.reset('customer');
    const request = actionForm();
    request.set('customer_id', 'customer-b');
    const submitted = await h.modules.customer.submitServiceRequestCustomerAction({}, request);
    assert.match(submitted.message, /verify availability/);
    assert.equal(h.state.rpcs.length, 1);
    assert.equal(h.state.privilegedClients, 0);
    const { name, params } = h.state.rpcs[0];
    assert.equal(name, 'submit_customer_service_request');
    assert.deepEqual({ ...params }, {
      p_request_key: '10000000-0000-4000-8000-000000000001', p_model: 'Test Model', p_phone: '9000000001', p_service_date: '2099-12-01',
      p_service_slot: '10:00-11:00', p_notes: null,
    });

    // Simulate the database row created by the authenticated RPC. SQL coverage is separate.
    const row = {
      id: 'appointment-a', customer_id: 'customer-a', status: 'requested',
      model: params.p_model, service_date: params.p_service_date, service_slot: params.p_service_slot,
      created_at: '2026-11-15T10:00:00Z', updated_at: '2026-11-15T10:00:00Z',
    };
    const client = createFakeAppointmentClient([row]);
    const read = id => h.modules.queryCustomerAppointments(client, id, '2099-12-01');
    const before = await read('customer-a');
    assert.equal(before.overviewAppointment.status, 'requested');

    const confirmation = new FormData();
    confirmation.set('id', row.id);
    confirmation.set('expected_updated_at', row.updated_at);
    confirmation.set('status', 'confirmed');
    confirmation.set('notes', 'Private workshop note');
    h.reset('service_advisor', { ownerMutation: { currentRow: row, updatedRow: { id: row.id } } });
    const confirm = h.modules.staff.updateServiceAppointmentStatusAction;
    assert.ok((await confirm({}, confirmation)).message);
    assert.equal(h.state.writes.length, 1);
    const [write] = h.state.writes;
    assert.equal(write.table, 'service_appointments');
    assert.deepEqual(write.filters, [['id', row.id], ['status', row.status], ['updated_at', row.updated_at]]);
    Object.assign(row, write.payload);
    assert.equal(row.notes, 'Private workshop note');
    assert.equal((await confirm({}, confirmation)).code, 'conflict');
    assert.equal(h.state.writes.length, 1);
    assert.equal(h.state.audits.length, 1);

    const after = await read('customer-a');
    assert.equal(after.errors.length, 0);
    assert.equal(after.appointments.length, 1);
    assert.equal(after.appointments[0].id, before.overviewAppointment.id);
    assert.equal(after.appointments[0].status, 'confirmed');
    assert.equal(after.overviewAppointment.status, 'confirmed');
    assert.equal(JSON.stringify(after).includes(row.notes), false);
    const other = await read('customer-b');
    assert.equal(other.errors.length, 0);
    assert.equal(other.appointments.length, 0);
    assert.equal(other.overviewAppointment, undefined);
  });
  await check('customer service request: invalid details and staff-only slots never reach the RPC', async () => {
    for (const [field, value] of [
      ['service_date', '2000-01-01'], ['service_date', '2099-02-29'],
      ['service_slot', '13:00-14:00'], ['service_slot', '17:00-18:00'],
      ['phone', '1234567890'], ['model', '   '],
    ]) {
      h.reset('customer');
      const form = actionForm();
      form.set(field, value);
      const result = await h.modules.customer.submitServiceRequestCustomerAction({}, form);
      assert.ok(result.error, field);
      assert.equal(result.message, undefined);
      assert.deepEqual(h.state.rpcs, []);
      assert.deepEqual(h.state.invalidations, []);
    }
  });
  await check('customer service request: RPC failure stays private and allows a successful retry', async () => {
    h.reset('customer', { cookieRpcResult: { data: null, error: { message: 'PRIVATE_DATABASE_DETAIL' } } });
    const book = h.modules.customer.submitServiceRequestCustomerAction;
    const form = actionForm();
    const failed = await book({}, form);
    assert.match(failed.error, /Retry the same request/);
    assert.doesNotMatch(failed.error, /PRIVATE_DATABASE_DETAIL/);
    assert.equal(failed.message, undefined);
    assert.equal(h.state.rpcs.length, 1);
    assert.deepEqual(h.state.invalidations, []);
    h.state.cookieRpcResult = null;
    const retry = await book(failed, form);
    assert.ok(retry.message);
    assert.equal(retry.error, undefined);
    assert.equal(h.state.rpcs.length, 2);
    assert.deepEqual(h.state.invalidations, ['/dashboard/user']);
    assert.equal(h.state.privilegedClients, 0);
  });
  await check('booking: require a key, reject a conflicting replay and never claim an incomplete receipt', async () => {
    const book = h.modules.customer.submitServiceRequestCustomerAction;
    for (const garage of [false, true]) {
      h.reset('customer', { cookieRpcResult: { data: { success: true } } });
      const form = actionForm();
      if (garage) {
        form.set('vehicle_id', vehicleId);
        form.set('vehicle_revision', '1');
      }
      const key = form.get('booking_request_key');
      for (const invalid of ['', 'invalid']) {
        form.set('booking_request_key', invalid);
        assert.match((await book({}, form)).error, /Refresh/);
      }
      assert.equal(h.state.rpcs.length, 0);
      form.set('booking_request_key', key);
      assert.match((await book({}, form)).error, /Retry/);
      h.state.cookieRpcResult = { error: { code: 'P0811', message: 'PRIVATE' } };
      assert.match((await book({}, form)).error, /different details/);
      assert.deepEqual(h.state.rpcs.map(r => r.params.p_request_key), [key, key]);
      assert.deepEqual(h.state.invalidations, []);
    }
  });
  for (const role of ['customer', ...staffRoles, 'owner']) {
    await check('session: login, route isolation and logout for ' + role, async () => {
      const home = role === 'customer' ? 'user' : role === 'owner' ? 'owner' : 'staff';
      h.reset(role, { user: false });
      const redirect = { message: 'REDIRECT:/dashboard/' + home };
      await assert.rejects(h.modules.login.signInAction({}, accountForm()), redirect);
      for (const route of Object.keys(pages)) {
        if (route !== home) await assert.rejects(pages[route](), redirect);
      }
      assert.equal(h.state.privilegedClients, 0);
      assert.deepEqual(h.state.customerReads, []);
      const workspace = await pages[home]();
      assert.equal(workspace.profile.id, h.state.userId);
      assert.equal(workspace.profile.role, role);
      await assert.rejects(h.modules.login.signOutAction(), /^Error: REDIRECT:\/$/);
      const before = h.state.privilegedClients;
      for (const page of Object.values(pages)) await assert.rejects(page(), /REDIRECT:\/login/);
      assert.equal(h.state.privilegedClients, before);
    });
  }
  await check('customer service request: caller identity is not supplied to RPC', async () => {
    h.reset('customer');
    const data = actionForm(); data.set('customer_id', 'customer-b');
    const result = await h.modules.customer.submitServiceRequestCustomerAction({}, data);
    assert.ok(result.message);
    assert.equal(h.state.privilegedClients, 0);
    assert.equal(h.state.rpcs.length, 1);
    assert.equal(h.state.rpcs[0].name, 'submit_customer_service_request');
    assert.deepEqual(Object.keys(h.state.rpcs[0].params).sort(), ['p_model', 'p_notes', 'p_phone', 'p_request_key', 'p_service_date', 'p_service_slot']);
  });
  await check('profile resolver: missing or mismatched staff role definition fails closed', async () => {
    for (const options of [{ roleExists: false }, { isSystem: false }]) {
      h.reset('mechanic', options);
      assert.equal(await h.modules.auth.getAuthenticatedProfile(), null);
    }
    h.reset('workshop_custom', { isSystem: true });
    assert.equal(await h.modules.auth.getAuthenticatedProfile(), null);
  });
  await check('custom permission guard: exact grant allows, removal denies before service client', async () => {
    h.reset('workshop_custom', { permissions: ['view_inventory'] });
    assert.equal((await h.modules.auth.requirePermission('view_inventory')).role, 'workshop_custom');
    h.reset('workshop_custom', { permissions: [] });
    await assert.rejects(h.modules.staffAdmin.requireStaffPermissionAdminClient('view_inventory'), /Permission denied/);
    assert.equal(h.state.privilegedClients, 0);
  });
  return results;
}
