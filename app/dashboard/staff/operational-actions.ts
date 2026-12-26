'use server';

import { revalidatePath } from 'next/cache';
import { requireStaffAdminClient } from '@/lib/staff/admin';
import { failureResult, type ActionResult } from '@/lib/actions/action-result';
import { classifyOptimisticUpdate } from '@/lib/actions/optimistic-update';

export interface OperationalActionState extends ActionResult {}

function isUuid(value: unknown): value is string {
  return typeof value === 'string' && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value);
}

function value(form: FormData, key: string, max = 500): string {
  return String(form.get(key) ?? '').trim().slice(0, max);
}
function numberValue(form: FormData, key: string): number {
  const raw = value(form, key, 40);
  return raw === '' ? NaN : Number(raw);
}
function decimalValue(form: FormData, key: string): number {
  const input = form.get(key);
  const raw = typeof input === 'string' ? input.trim() : '';
  if (raw.length > 40 || !/^(?:[0-9]+(?:\.[0-9]{0,2}0*)?|\.[0-9]{1,2}0*)$/.test(raw)) return NaN;
  const amount = Number(raw);
  return amount <= 9_999_999_999.99 ? amount : NaN;
}
function isCalendarDate(date: string): boolean {
  if (!/^(?!0000)\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const parsed = new Date(`${date}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date;
}
function fail(error: unknown, action: string): OperationalActionState {
  return failureResult({ action, error });
}
function done(message: string): OperationalActionState {
  revalidatePath('/dashboard/staff');
  return { message };
}

export async function createWorkshopJobCardAction(
  _previous: OperationalActionState, form: FormData
): Promise<OperationalActionState> {
  try {
    const { admin, profile } = await requireStaffAdminClient(['service_advisor']);
    const customer_name = value(form, 'customer_name', 120);
    const phone = value(form, 'phone', 20);
    const vehicle_model = value(form, 'vehicle_model', 100);
    const complaint = value(form, 'complaint', 1200);
    const assigned_mechanic = value(form, 'assigned_mechanic', 60) || null;
    const priority = value(form, 'priority', 20) || 'normal';
    const scheduled_for = value(form, 'scheduled_for', 10) || null;
    if (!customer_name || !/^[6-9][0-9]{9}$/.test(phone) || !vehicle_model || !complaint ||
        !['low','normal','high','urgent'].includes(priority)) return { error: 'Enter valid customer, phone, vehicle and complaint details.' };
    if (assigned_mechanic) {
      const { data: mechanic } = await admin.from('user_profiles').select('id').eq('id', assigned_mechanic).eq('role', 'mechanic').eq('is_active', true).maybeSingle();
      if (!mechanic) return { error: 'Select an active mechanic account.' };
    }
    const { error } = await admin.from('workshop_job_cards').insert({
      customer_name, phone, vehicle_model, complaint, assigned_mechanic, priority, scheduled_for, created_by: profile.id,
    });
    if (error) return fail(error, 'staff.job_card.create');
    return done('Workshop job card created.');
  } catch (error) { return fail(error, 'staff.job_card.create'); }
}

export async function updateMechanicJobCardAction(
  _previous: OperationalActionState, form: FormData
): Promise<OperationalActionState> {
  try {
    const { admin, profile } = await requireStaffAdminClient(['mechanic']);
    const id = value(form, 'id', 60);
    const status = value(form, 'status', 30);
    const allowed = ['diagnosing','waiting_for_parts','in_progress','quality_check','completed'];
    if (!id || !allowed.includes(status)) return { error: 'Choose a valid job status.' };
    const expectedUpdatedAt = form.get('expected_updated_at');
    if (typeof expectedUpdatedAt !== 'string' || !expectedUpdatedAt.trim() || expectedUpdatedAt.length > 80) {
      return { error: 'Refresh the job card and try again.', code: 'validation' };
    }
    const diagnosis = form.get('diagnosis');
    const mechanicNotes = form.get('mechanic_notes');
    const now = new Date().toISOString();
    const { data, error } = await admin.from('workshop_job_cards').update({
      status,
      ...(typeof diagnosis === 'string' ? { diagnosis: diagnosis.trim().slice(0, 1500) || null } : {}),
      ...(typeof mechanicNotes === 'string' ? { mechanic_notes: mechanicNotes.trim().slice(0, 2000) || null } : {}),
      started_at: status === 'in_progress' ? now : undefined,
      completed_at: status === 'completed' ? now : null,
      updated_at: now,
    }).eq('id', id)
      .eq('assigned_mechanic', profile.id)
      .eq('updated_at', expectedUpdatedAt)
      .not('status', 'in', '("completed","cancelled")')
      .select('id').maybeSingle();
    if (error?.code === 'P1610') {
      return { error: 'The linked appointment must be in progress. Ask the service advisor to check its status.', code: 'conflict' };
    }
    if (error) return fail(error, 'staff.job_card.update');
    if (!data) return { error: 'This job card changed or is no longer available to you. Refresh and try again.', code: 'conflict' };
    return done('Job card progress saved.');
  } catch (error) { return fail(error, 'staff.job_card.update'); }
}

export async function consumeJobCardPartAction(
  _previous: OperationalActionState, form: FormData
): Promise<OperationalActionState> {
  try {
    const { admin, profile } = await requireStaffAdminClient(['mechanic']);
    const jobId = value(form, 'job_card_id', 60);
    const partId = value(form, 'spare_part_id', 60).split('::')[0];
    const quantity = numberValue(form, 'quantity');
    if (!jobId || !partId || !Number.isInteger(quantity) || quantity <= 0 || quantity > 100) return { error: 'Enter a valid part and quantity.' };
    const { data: job } = await admin.from('workshop_job_cards').select('id').eq('id', jobId).eq('assigned_mechanic', profile.id).not('status', 'in', '("completed","cancelled")').maybeSingle();
    if (!job) return { error: 'Job card is not assigned to your account or is closed.' };
    const key = value(form, 'operation_key');
    const operation = value(form, 'operation') || 'issue';
    if (!isUuid(key) || !['reserve','release','issue'].includes(operation)) return { error: 'Refresh the job and try again.' };
    const { data, error } = await admin.rpc('record_job_work', {
      p_key: key, p_actor: profile.id, p_job: jobId, p_action: operation,
      p_part: partId, p_units: quantity, p_description: null, p_rate: null,
    });
    if (error?.code === 'P1701') return { error: 'Check the available stock and quantity reserved for this job.' };
    if (error || !data) return { error: error?.message.includes('Insufficient') ? 'Not enough stock is available for this part.' : 'Part could not be issued to this job card.' };
    return done(operation === 'reserve' ? 'Parts reserved.' : operation === 'release' ? 'Reservation released.' : 'Part issued and stock updated.');
  } catch (error) { return fail(error, 'staff.job_card.part.issue'); }
}

export async function createSparePartAction(
  _previous: OperationalActionState, form: FormData
): Promise<OperationalActionState> {
  try {
    const { admin, profile } = await requireStaffAdminClient(['store_inventory_manager']);
    const part_code = value(form, 'part_code', 40).toUpperCase();
    const name = value(form, 'name', 120);
    const category = value(form, 'category', 60) || 'General';
    const unit_price = numberValue(form, 'unit_price');
    const stock_quantity = numberValue(form, 'stock_quantity');
    const reorder_level = numberValue(form, 'reorder_level');
    if (!part_code || !name || !Number.isFinite(unit_price) || unit_price < 0 ||
        !Number.isInteger(stock_quantity) || stock_quantity < 0 ||
        !Number.isInteger(reorder_level) || reorder_level < 0) return { error: 'Enter valid part details, price and stock quantities.' };
    const { error } = await admin.from('spare_parts').insert({
      part_code, name, category, unit_price, stock_quantity, reorder_level, created_by: profile.id,
    });
    if (error) return { error: 'Part code may already exist, or the part details are invalid.' };
    return done('Spare part added to inventory.');
  } catch (error) { return fail(error, 'staff.spare_part.create'); }
}

export async function updateSparePartStockAction(
  _previous: OperationalActionState, form: FormData
): Promise<OperationalActionState> {
  try {
    const { admin, profile } = await requireStaffAdminClient(['store_inventory_manager']);
    const [id, encodedUpdatedAt] = value(form, 'id', 200).split('::');
    const expectedUpdatedAt = value(form, 'expected_updated_at', 80) || encodedUpdatedAt;
    const stock_quantity = numberValue(form, 'stock_quantity');
    const reorder_level = numberValue(form, 'reorder_level');
    if (!id || !expectedUpdatedAt || !Number.isInteger(stock_quantity) || stock_quantity < 0 ||
        !Number.isInteger(reorder_level) || reorder_level < 0) return { error: 'Refresh the inventory and enter valid stock quantities.' };
    const { data, error } = await admin.from('spare_parts').update({
      stock_quantity, reorder_level, stock_actor: profile.id, updated_at: new Date().toISOString(),
    }).eq('id', id).eq('updated_at', expectedUpdatedAt).select('id').maybeSingle();
    if (error?.code === '23514') return { error: 'Stock cannot be reduced below the units reserved for open jobs.' };
    let current: { id: string } | null = null;
    let lookupError: unknown = null;
    if (!error && !data) {
      const lookup = await admin.from('spare_parts').select('id').eq('id', id).maybeSingle();
      current = lookup.data;
      lookupError = lookup.error;
    }
    const failure = classifyOptimisticUpdate({ updateError: error, updatedRow: data, lookupError, currentRow: current });
    if (failure) {
      if (failure.error === 'unavailable') return fail(error || lookupError, 'staff.spare_part.stock.update');
      return { error: failure.message, code: failure.error };
    }
    return done('Spare-part stock updated.');
  } catch (error) { return fail(error, 'staff.spare_part.stock.update'); }
}

export async function createFinanceApplicationAction(
  _previous: OperationalActionState, form: FormData
): Promise<OperationalActionState> {
  try {
    const { admin, profile } = await requireStaffAdminClient(['finance_manager']);
    const customer_name = value(form, 'customer_name', 120);
    const phone = value(form, 'phone', 20);
    const email = value(form, 'email', 160);
    const vehicle_model = value(form, 'vehicle_model', 100);
    const lender_name = value(form, 'lender_name', 100);
    const requested_amount = numberValue(form, 'requested_amount');
    const down_payment = numberValue(form, 'down_payment');
    const tenure_months = numberValue(form, 'tenure_months');
    if (!customer_name || !/^[6-9][0-9]{9}$/.test(phone) || !vehicle_model ||
        !Number.isFinite(requested_amount) || requested_amount <= 0 ||
        !Number.isFinite(down_payment) || down_payment < 0 || down_payment >= requested_amount ||
        !Number.isInteger(tenure_months) || tenure_months < 1 || tenure_months > 120) {
      return { error: 'Enter valid customer, vehicle, loan amount, down payment and tenure.' };
    }
    const { error } = await admin.from('finance_applications').insert({
      customer_name, phone, email: email || null, vehicle_model, lender_name: lender_name || null,
      requested_amount, down_payment, tenure_months, assigned_to: profile.id, created_by: profile.id,
    });
    if (error) return fail(error, 'staff.finance_application.create');
    return done('Finance application created.');
  } catch (error) { return fail(error, 'staff.finance_application.create'); }
}

export async function updateFinanceApplicationAction(
  _previous: OperationalActionState, form: FormData
): Promise<OperationalActionState> {
  try {
    const { admin } = await requireStaffAdminClient(['finance_manager']);
    const id = value(form, 'id', 60);
    const status = value(form, 'status', 30);
    if (!id || !['new','documents_pending','submitted','under_review','approved','rejected','disbursed','cancelled'].includes(status)) return { error: 'Choose a valid finance status.' };
    const expectedUpdatedAt = form.get('expected_updated_at');
    if (typeof expectedUpdatedAt !== 'string' || !expectedUpdatedAt.trim() || expectedUpdatedAt.length > 80) {
      return { error: 'Refresh the finance application and try again.', code: 'validation' };
    }
    const notes = form.get('notes');
    const { data, error } = await admin.from('finance_applications').update({
      status,
      ...(typeof notes === 'string' ? { notes: notes.trim().slice(0, 1500) || null } : {}),
      updated_at: new Date().toISOString(),
    }).eq('id', id).eq('updated_at', expectedUpdatedAt).select('id').maybeSingle();
    if (error) return fail(error, 'staff.finance_application.update');
    if (!data) {
      return { error: 'This finance application changed or is no longer available. Refresh and try again.', code: 'conflict' };
    }
    return done('Finance application updated.');
  } catch (error) { return fail(error, 'staff.finance_application.update'); }
}

export async function createInvoiceAction(
  _previous: OperationalActionState, form: FormData
): Promise<OperationalActionState> {
  try {
    const { admin, profile } = await requireStaffAdminClient(['accounting_manager']);
    const customer_name = value(form, 'customer_name', 120);
    const phone = value(form, 'phone', 20);
    const invoice_type = value(form, 'invoice_type', 20);
    const issue_date = String(form.get('issue_date') ?? '').trim();
    const due_date = String(form.get('due_date') ?? '').trim();
    const description = value(form, 'description', 200);
    const quantity = decimalValue(form, 'quantity');
    const unit_price = decimalValue(form, 'unit_price');
    const tax_rate = decimalValue(form, 'tax_rate');
    const notes = value(form, 'notes', 1000);
    if (!isCalendarDate(issue_date)) return { error: 'Enter a valid invoice issue date.', code: 'validation' };
    if (due_date && (!isCalendarDate(due_date) || due_date < issue_date)) {
      return { error: 'Enter a valid due date on or after the issue date.', code: 'validation' };
    }
    if (!customer_name || !['vehicle','service','parts','other'].includes(invoice_type) || !description) {
      return { error: 'Enter valid invoice and line-item details.', code: 'validation' };
    }
    if (!(quantity > 0) || !Number.isFinite(unit_price) || !Number.isFinite(tax_rate) || tax_rate > 100) {
      return { error: 'Enter a positive quantity, a non-negative unit price and a tax rate from 0 to 100, with up to two decimal places.', code: 'validation' };
    }
    const requestKey = value(form, 'invoice_request_key');
    if (!isUuid(requestKey)) return { error: 'Refresh before issuing this invoice.', code: 'validation' };
    const { data: invoiceId, error } = await admin.rpc('issue_numbered_invoice', {
      p_request_key: requestKey, p_customer_name: customer_name, p_phone: phone,
      p_invoice_type: invoice_type, p_issue_date: issue_date,
      p_due_date: due_date || null, p_description: description, p_quantity: quantity,
      p_unit_price: unit_price, p_tax_rate: tax_rate, p_notes: notes, p_created_by: profile.id,
    });
    if (error?.code === '22003') {
      return { error: 'The invoice total is too large. Check the quantity, unit price and tax rate.', code: 'validation' };
    }
    if (error?.code === 'P1010') return { error: 'This submission already issued a different invoice. Check the register before refreshing.', code: 'conflict' };
    if (error) return fail(error, 'staff.invoice.create');
    if (!isUuid(invoiceId)) {
      return { error: 'Invoice creation could not be confirmed. Review the invoice register before submitting again.', code: 'unavailable' };
    }
    return done('Invoice created and issued.');
  } catch (error) { return fail(error, 'staff.invoice.create'); }
}

export async function reviewInvoiceAction(
  _previous: OperationalActionState, form: FormData
): Promise<OperationalActionState> {
  try {
    const { admin, profile } = await requireStaffAdminClient(['accounting_manager']);
    const invoice = value(form, 'invoice_id');
    const action = value(form, 'review_action');
    const revision = numberValue(form, 'revision');
    const account = value(form, 'account');
    const visit = value(form, 'visit');
    const evidence = value(form, 'evidence');
    if (!isUuid(invoice) || !Number.isSafeInteger(revision) || revision < 0 ||
        !['verify', 'release', 'withdraw'].includes(action) || form.get('confirmed') !== 'yes' ||
        (action === 'verify' && (!isUuid(account) || (visit && !isUuid(visit)) || !evidence || evidence.length > 120))) {
      return { error: 'Check the review details and confirm your decision.', code: 'validation' };
    }
    const { data, error } = await admin.rpc('review_invoice', {
      p_invoice: invoice, p_revision: revision, p_action: action, p_actor: profile.id,
      p_account: action === 'verify' ? account : null, p_visit: action === 'verify' && visit ? visit : null,
      p_evidence: action === 'verify' ? evidence : null,
    });
    if (error?.code === 'P1011') return { error: 'Refresh and check the account, completed visit and invoice status.', code: 'conflict' };
    if (error || data !== revision + 1) return fail(error ?? new Error('Review unconfirmed'), 'staff.invoice.review');
    revalidatePath('/dashboard/user');
    return done(action === 'verify' ? 'Account verified. Release separately.' :
      action === 'release' ? 'Invoice released to the customer.' : 'Customer access withdrawn.');
  } catch (error) { return fail(error, 'staff.invoice.review'); }
}

export async function recordInvoicePaymentAction(
  _previous: OperationalActionState, form: FormData
): Promise<OperationalActionState> {
  try {
    const { admin, profile } = await requireStaffAdminClient(['accounting_manager']);
    const invoice_id = value(form, 'invoice_id', 60);
    const amount = decimalValue(form, 'amount');
    const dateInput = form.get('payment_date');
    const payment_date = typeof dateInput === 'string' ? dateInput.trim() : '';
    const method = value(form, 'method', 30);
    const reference = value(form, 'reference', 100);
    const requestKey = form.get('payment_request_key');
    if (!isUuid(requestKey)) {
      return { error: 'Reload the invoice and try again.', code: 'validation' };
    }
    if (!(amount > 0)) {
      return { error: 'Enter a positive payment amount with up to two decimal places and no more than 10 digits before the decimal point.', code: 'validation' };
    }
    if (!isCalendarDate(payment_date)) {
      return { error: 'Enter a valid payment date.', code: 'validation' };
    }
    if (!invoice_id || !['cash','upi','card','bank_transfer','cheque','other'].includes(method)) {
      return { error: 'Choose a valid invoice and payment method.', code: 'validation' };
    }
    const { data: paymentId, error } = await admin.rpc('record_invoice_payment_once', {
      p_invoice_id: invoice_id, p_amount: amount, p_payment_date: payment_date,
      p_method: method, p_reference: reference, p_notes: '', p_recorded_by: profile.id, p_request_key: requestKey,
    });
    if (error?.message === 'Payment request key already used with different details') {
      return {
        error: 'A payment was already recorded for this request with different details. Review the invoice before starting a new payment. Reload the page to start a fresh request.',
        code: 'conflict',
      };
    }
    if (error) return { error: error.message.includes('exceeds') ? 'Payment exceeds the outstanding balance.' : 'Payment could not be recorded. Verify the accounting migration and invoice.' };
    if (!isUuid(paymentId)) {
      return { error: 'Payment could not be confirmed. Retry with the same details to check whether it was recorded.', code: 'unavailable' };
    }
    return done('Payment recorded and invoice balance updated.');
  } catch (error) { return fail(error, 'staff.invoice.payment.record'); }
}

export async function claimWorkshopJobCardAction(
  _previous: OperationalActionState, form: FormData
): Promise<OperationalActionState> {
  try {
    const { admin, profile } = await requireStaffAdminClient(['mechanic']);
    const id = value(form, 'id', 60);
    if (!id) return { error: 'Job card identifier is missing.' };
    const { data, error } = await admin.from('workshop_job_cards')
      .update({ assigned_mechanic: profile.id, updated_at: new Date().toISOString() })
      .eq('id', id).is('assigned_mechanic', null)
      .not('status', 'in', '("completed","cancelled")')
      .select('id').maybeSingle();
    if (error || !data) return { error: 'This job card was already claimed or is no longer available.' };
    return done('Job card assigned to you.');
  } catch (error) { return fail(error, 'staff.job_card.claim'); }
}

export async function createVehicleStockAction(
  _previous: OperationalActionState, form: FormData
): Promise<OperationalActionState> {
  try {
    const { admin, profile } = await requireStaffAdminClient(['store_inventory_manager']);
    const model = value(form, 'model', 100);
    const variant = value(form, 'variant', 100);
    const color = value(form, 'color', 60);
    const stock_code = value(form, 'stock_code', 50).toUpperCase();
    const quantity = numberValue(form, 'quantity');
    const indicative_price = numberValue(form, 'indicative_price');
    if (!model || !stock_code || !Number.isInteger(quantity) || quantity < 0 ||
        !Number.isFinite(indicative_price) || indicative_price < 0) return { error: 'Enter valid model, stock code, quantity and price.' };
    const { error } = await admin.from('vehicle_inventory').insert({
      model, variant, color, stock_code, quantity, indicative_price, status: 'available', updated_by: profile.id,
    });
    if (error) return { error: 'Vehicle stock code may already exist, or the stock details are invalid.' };
    return done('Vehicle stock record created.');
  } catch (error) { return fail(error, 'staff.vehicle_stock.create'); }
}

export async function updateVehicleStockAction(
  _previous: OperationalActionState, form: FormData
): Promise<OperationalActionState> {
  try {
    const { admin, profile } = await requireStaffAdminClient(['store_inventory_manager']);
    const [id, encodedUpdatedAt] = value(form, 'id', 200).split('::');
    const expectedUpdatedAt = value(form, 'expected_updated_at', 80) || encodedUpdatedAt;
    const quantity = numberValue(form, 'quantity');
    const status = value(form, 'status', 20);
    if (!id || !expectedUpdatedAt || !Number.isInteger(quantity) || quantity < 0 ||
        !['available','reserved','sold','inactive'].includes(status)) return { error: 'Refresh the inventory and enter valid vehicle stock details.' };
    const { data, error } = await admin.from('vehicle_inventory').update({
      quantity, status, updated_by: profile.id, updated_at: new Date().toISOString(),
    }).eq('id', id).eq('updated_at', expectedUpdatedAt).select('id').maybeSingle();
    let current: { id: string } | null = null;
    let lookupError: unknown = null;
    if (!error && !data) {
      const lookup = await admin.from('vehicle_inventory').select('id').eq('id', id).maybeSingle();
      current = lookup.data;
      lookupError = lookup.error;
    }
    const failure = classifyOptimisticUpdate({ updateError: error, updatedRow: data, lookupError, currentRow: current });
    if (failure) {
      if (failure.error === 'unavailable') return fail(error || lookupError, 'staff.vehicle_stock.update');
      return { error: failure.message, code: failure.error };
    }
    return done('Vehicle stock updated.');
  } catch (error) { return fail(error, 'staff.vehicle_stock.update'); }
}

export async function recordLabourAction(_previous: OperationalActionState, form: FormData): Promise<OperationalActionState> {
  try {
    const { admin, profile } = await requireStaffAdminClient(['mechanic']);
    const key = value(form, 'operation_key');
    const job = value(form, 'job_card_id');
    const description = value(form, 'description');
    const units = decimalValue(form, 'units');
    const rate = decimalValue(form, 'rate');
    if (!isUuid(key) || !isUuid(job) || !description || description.length > 160 ||
        !(units > 0 && units <= 10000) || !Number.isFinite(rate)) {
      return { error: 'Enter the work performed, positive units and a non-negative rate.' };
    }
    const { data, error } = await admin.rpc('record_job_work', {
      p_key: key, p_actor: profile.id, p_job: job, p_action: 'labour',
      p_part: null, p_units: units, p_description: description, p_rate: rate,
    });
    if (error || !data) return { error: 'Work could not be saved. Check the job assignment and refresh.' };
    return done('Performed work saved.');
  } catch (error) { return fail(error, 'staff.job_card.labour'); }
}

export async function issueItemizedAction(_previous: OperationalActionState, form: FormData): Promise<OperationalActionState> {
  try {
    const { admin, profile } = await requireStaffAdminClient(['accounting_manager']);
    const key = value(form,'operation_key');
    const job = value(form,'job_id');
    const date = value(form,'issue_date');
    const due = value(form,'due_date');
    const name = value(form,'customer_name');
    const kind = value(form,'invoice_type');
    if (!isUuid(key) || !isCalendarDate(date) || (due && (!isCalendarDate(due) || due < date))
        || (job ? !isUuid(job) : (!name || name.length > 120 || !['service','parts','vehicle','other'].includes(kind)))) {
      return { error: 'Check the customer, invoice type and dates.' };
    }
    const list = (field: string) => form.getAll(field).map(v => String(v).trim());
    const ids = list('charge_id'), descriptions = list('line_description'), quantities = list('line_quantity');
    const prices = list('line_price'), taxes = list('line_tax');
    const decimal = (v: string) => /^\d{1,10}(\.\d{1,2})?$/.test(v);
    if (!taxes.length || taxes.length > 250 || taxes.some(t => !decimal(t) || Number(t)>100)
        || (job ? ids.length !== taxes.length || !ids.every(isUuid) :
          [descriptions, quantities, prices].some(items => items.length !== taxes.length) ||
          descriptions.some(d => !d || d.length > 200) || quantities.some(q => !decimal(q) || Number(q)<=0)
          || !prices.every(decimal))) return { error: 'Check item descriptions, units, prices and tax rates.' };
    const lines = taxes.map((tax,i) => job ? { id: ids[i], tax } :
      { description: descriptions[i], quantity: quantities[i], price: prices[i], tax });
    const { data, error } = await admin.rpc('issue_itemized_invoice', {
      p_key: key, p_actor: profile.id, p_job: job || null, p_name: job ? null : name,
      p_phone: job ? null : value(form,'phone',30), p_kind: job ? 'service' : kind,
      p_date: date, p_due: due || null, p_lines: lines,
    });
    if (error?.code === 'P1910') return { error: 'Job already billed or charges changed. Refresh the register.' };
    if (error?.code === 'P1010') return { error: 'The original request is already saved. Check the register.' };
    if (error || !isUuid(data)) return { error: 'Invoice could not be confirmed. Check the lines and retry.' };
    revalidatePath('/dashboard/staff/billing');
    return done('Itemized invoice issued.');
  } catch (error) { return fail(error,'staff.invoice.itemized'); }
}

export async function adjustAccountAction(_previous: OperationalActionState, form: FormData): Promise<OperationalActionState> {
  try {
    const { admin, profile } = await requireStaffAdminClient(['accounting_manager']);
    const operation = value(form,'operation');
    const key = value(form,'operation_key');
    const id = value(form,'target_id');
    const amount = decimalValue(form,'amount');
    const detail = value(form,'detail');
    if (!['credit','match'].includes(operation) || !isUuid(key) || !isUuid(id) || !(amount>0)
        || !detail || detail.length > (operation === 'credit' ? 200 : 120)) {
      return { error: 'Check the selected entry, amount and supporting details.' };
    }
    const { data, error } = operation === 'credit'
      ? await admin.rpc('post_invoice_credit', { p_key:key, p_actor:profile.id, p_invoice:id, p_amount:amount, p_reason:detail })
      : await admin.rpc('match_receipt', { p_payment:id, p_actor:profile.id, p_amount:amount, p_reference:detail });
    if (error?.code === 'P1911') return { error: 'Credit exceeds the unpaid balance or this invoice is closed.' };
    if (error?.code === 'P1912') return { error: 'Check the statement amount and use a unique reference.' };
    if (error || !isUuid(data)) return { error: 'Entry could not be confirmed. Review the register before retrying.' };
    revalidatePath('/dashboard/staff/billing');
    revalidatePath('/dashboard/user');
    return done(operation === 'credit' ? 'Credit note posted.' : 'Payment reconciled.');
  } catch (error) { return fail(error,'staff.invoice.adjust'); }
}
