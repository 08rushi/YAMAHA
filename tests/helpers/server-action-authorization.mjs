// Executes repository Server Actions and guards, replacing infrastructure imports only.
// No environment files, real Supabase SDK, Next runtime or network access are loaded.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import vm from 'node:vm';
import { randomBytes } from 'node:crypto';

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
    consumeJobCardPartAction: 'mechanic', claimWorkshopJobCardAction: 'mechanic',
    createSparePartAction: 'store_inventory_manager', updateSparePartStockAction: 'store_inventory_manager',
    createVehicleStockAction: 'store_inventory_manager', updateVehicleStockAction: 'store_inventory_manager',
    createFinanceApplicationAction: 'finance_manager', updateFinanceApplicationAction: 'finance_manager',
    createInvoiceAction: 'accounting_manager', recordInvoicePaymentAction: 'accounting_manager',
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
    updateCustomerProfileAction: 'customer', submitServiceRequestCustomerAction: 'customer',
  }],
};

function actionForm() {
  const data = new FormData();
  // Valid role-action input is necessary: those actions validate before the guard.
  for (const [key, value] of Object.entries({
    label: 'Workshop custom', role_key: 'workshop_custom', expected_updated_at: '2026-11-15T10:00:00Z',
    full_name: 'Test Customer', phone: '9000000001', model: 'Test Model',
    service_date: '2099-12-01', service_slot: '10:00-11:00',
  })) data.set(key, value);
  data.append('permissions', 'view_inventory');
  return data;
}

async function harness() {
  const state = {};
  const context = vm.createContext({
    FormData, Error, console: { error(...args) { state.errorLogs.push(args); }, warn() {} },
    process: { env: { NEXT_PUBLIC_SUPABASE_URL: 'https://offline.invalid', SUPABASE_SERVICE_ROLE_KEY: 'offline-test-value' } },
    fetch() { throw new Error('Network forbidden in authorization tests'); },
  });
  const cache = new Map();
  function reset(role, options = {}) {
    Object.assign(state, {
      role, active: true, user: role !== null, profileExists: true, roleExists: true,
      isSystem: undefined, permissions: undefined,
      privilegedClients: 0, writes: [], rpcs: [], invalidations: [], ownerMutation: undefined, ownerReport: undefined, audits: [], ownerReads: [],
      invitationSteps: undefined, paymentRpcResult: undefined, ownerReportCounts: {}, ownerReportPages: [], errorLogs: [],
      updateResult: { data: { id: 'customer-a' }, error: null },
      ...options,
    });
  }
  const cookieClient = {
    auth: { async getUser() { return { data: { user: state.user ? { id: 'customer-a', email: 'a@example.invalid' } : null }, error: null }; } },
    from(table) {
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
            assert.deepEqual(filters, [['id', 'customer-a']], 'profile must be read using Auth user identity');
            return { data: state.profileExists ? {
              id: 'customer-a', email: 'a@example.invalid', full_name: 'Test Customer', phone: '9000000001',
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
    async rpc(name, params) { state.rpcs.push({ name, params }); return { data: { success: true }, error: null }; },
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
    'next/navigation': { redirect(location) { throw new Error(`REDIRECT:${location}`); } },
    'next/cache': { revalidatePath(path) { state.invalidations.push(path); } },
    'node:crypto': { randomBytes },
    '@/lib/supabase/server': {
      isSupabaseConfigured: () => true,
      createSupabaseServerClient: async () => cookieClient,
    },
    '@supabase/supabase-js': { createClient() {
      state.privilegedClients++;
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
  const entry = new vm.SourceTextModule(`${entries.join('\n')}\nexport {${[...Object.keys(groups), 'auth', 'staffAdmin', 'inviteStaffAction'].join(',')}};`, { context });
  await entry.link(specifier => load(specifier));
  await entry.evaluate();
  return { state, reset, modules: entry.namespace };
}

export async function runAuthorizationCases() {
  const results = [];
  const h = await harness();
  async function check(name, fn) {
    try { await fn(); results.push({ name }); }
    catch (error) { results.push({ name, error: error.stack || String(error) }); }
  }
  const claimForm = actionForm();
  claimForm.set('id', 'lead-a');
  const claimLead = h.modules.staff.claimSalesLeadAction;
  const claimFilters = [['id', 'lead-a'], ['or', 'assigned_to.is.null,assigned_to.eq.customer-a']];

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
  await check('staff invoice: validates calendar dates and preserves an optional due date', async () => {
    h.reset('accounting_manager', {
      paymentRpcResult: { data: '69aa3dfa-432a-45c8-8770-19d57bead700', error: null },
    });
    const create = h.modules.operations.createInvoiceAction;
    const form = new FormData();
    for (const [key, value] of Object.entries({
      customer_name: 'Synthetic customer', invoice_type: 'service',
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
      assert.equal(name, 'create_invoice_with_item');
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
      customer_name: 'Synthetic customer', invoice_type: 'service', issue_date: '2026-12-16',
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
      customer_name: 'Synthetic customer', invoice_type: 'service', issue_date: '2026-12-16',
      description: 'Synthetic item', quantity: '2', unit_price: '9999999999.99', tax_rate: '0',
    })) form.set(key, value);
    const result = await h.modules.operations.createInvoiceAction({}, form);
    assert.equal(result.code, 'validation');
    assert.match(result.error, /invoice total is too large/);
    assert.doesNotMatch(result.error, /Private database detail/);
    assert.equal(h.state.rpcs.length, 1);
    assert.equal(h.state.invalidations.length, 0);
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
  await check('customer service request: caller identity is not supplied to RPC', async () => {
    h.reset('customer');
    const data = actionForm(); data.set('customer_id', 'customer-b');
    const result = await h.modules.customer.submitServiceRequestCustomerAction({}, data);
    assert.ok(result.message);
    assert.equal(h.state.privilegedClients, 0);
    assert.equal(h.state.rpcs.length, 1);
    assert.equal(h.state.rpcs[0].name, 'submit_customer_service_request');
    assert.deepEqual(Object.keys(h.state.rpcs[0].params).sort(), ['p_model', 'p_notes', 'p_phone', 'p_service_date', 'p_service_slot']);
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
