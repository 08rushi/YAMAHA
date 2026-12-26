'use server';
import { revalidatePath } from 'next/cache';
import { requireOwnerAdminClient } from '@/lib/owner/admin';
import { recordAuditEvent } from '@/lib/audit/auditLogger';
import { isStaffServiceSlot, isValidServiceDate, isAppointmentStatus, isValidStatusTransition, type AppointmentStatus } from '@/utils/appointmentSlots';
import { failureResult, createReferenceId, type ActionResult } from '@/lib/actions/action-result';
import { classifyOptimisticUpdate } from '@/lib/actions/optimistic-update';
export interface OwnerActionState extends ActionResult {}
function val(d:FormData,k:string,n=500){return String(d.get(k)??'').trim().slice(0,n);}
function err(error:unknown,action:string):OwnerActionState{return failureResult({action,error});}
async function audit(db:any,actor:string,action:string,type:string,id?:string,details:Record<string,unknown>={}){return recordAuditEvent(db,{actorId:actor,action,entityType:type,entityId:id,details});}
export async function updateLeadStatusAction(_s: OwnerActionState, d: FormData): Promise<OwnerActionState> {
  try {
    const { admin, profile } = await requireOwnerAdminClient();
    const id = val(d, 'id', 80);
    const status = val(d, 'status', 30);
    if (!id || !['new', 'contacted', 'qualified', 'converted', 'closed'].includes(status)) {
      return { error: 'Choose a valid lead status.' };
    }
    const expectedUpdatedAt = d.get('expected_updated_at');
    if (typeof expectedUpdatedAt !== 'string' || !expectedUpdatedAt.trim() || expectedUpdatedAt.length > 80) {
      return { error: 'Refresh the leads and try again.', code: 'validation' };
    }
    const { data: updated, error } = await admin.from('sales_leads')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', id).eq('updated_at', expectedUpdatedAt).select('id').maybeSingle();
    let currentRow: { id: string } | null = null;
    let lookupError: unknown = null;
    if (!error && !updated) {
      const lookup = await admin.from('sales_leads').select('id').eq('id', id).maybeSingle();
      currentRow = lookup.data;
      lookupError = lookup.error;
    }
    const failure = classifyOptimisticUpdate({ updateError: error, updatedRow: updated, lookupError, currentRow });
    if (failure) {
      if (failure.error === 'unavailable') return err(error || lookupError, 'owner.lead.status_update');
      if (failure.error === 'not_found') return { error: 'This lead no longer exists. Refresh the page.', code: 'not_found' };
      return { error: failure.message, code: failure.error };
    }

    await audit(admin, profile.id, 'lead.status_updated', 'sales_lead', id, { status });
    revalidatePath('/dashboard/owner');
    return { message: 'Lead status updated.' };
  } catch (e) {
    return err(e, 'owner.lead.status_update');
  }
}
export async function createInventoryAction(_s:OwnerActionState,d:FormData):Promise<OwnerActionState>{try{const {admin,profile}=await requireOwnerAdminClient();const model=val(d,'model',100),stock_code=val(d,'stock_code',50),quantity=Number(val(d,'quantity',8)),priceText=val(d,'indicative_price',20),indicative_price=priceText?Number(priceText):null;if(!model||!stock_code||!Number.isInteger(quantity)||quantity<0||(indicative_price!==null&&(!Number.isFinite(indicative_price)||indicative_price<0)))return{error:'Enter a model, unique stock code, non-negative quantity and valid optional price.'};const {data,error}=await admin.from('vehicle_inventory').insert({model,variant:val(d,'variant',100),color:val(d,'color',80),stock_code,quantity,indicative_price,updated_by:profile.id}).select('id').single();if(error)throw error;await audit(admin,profile.id,'inventory.created','vehicle_inventory',data.id,{model,stock_code});revalidatePath('/dashboard/owner');return{message:'Inventory item added.'};}catch(e){return err(e,'owner.inventory.create');}}
export async function updateInventoryAction(_s: OwnerActionState, d: FormData): Promise<OwnerActionState> {
  try {
    const { admin, profile } = await requireOwnerAdminClient();
    const id = val(d, 'id', 80);
    const status = val(d, 'status', 30);
    const quantity = Number(val(d, 'quantity', 8));
    if (!id || !['available', 'reserved', 'sold', 'inactive'].includes(status) || !Number.isInteger(quantity) || quantity < 0) {
      return { error: 'Choose a valid status and non-negative quantity.' };
    }
    const expectedUpdatedAt = d.get('expected_updated_at');
    if (typeof expectedUpdatedAt !== 'string' || !expectedUpdatedAt.trim() || expectedUpdatedAt.length > 80) {
      return { error: 'Refresh the inventory and try again.', code: 'validation' };
    }
    const { data: updated, error } = await admin.from('vehicle_inventory')
      .update({ status, quantity, updated_by: profile.id, updated_at: new Date().toISOString() })
      .eq('id', id).eq('updated_at', expectedUpdatedAt).select('id').maybeSingle();
    let currentRow: { id: string } | null = null;
    let lookupError: unknown = null;
    if (!error && !updated) {
      const lookup = await admin.from('vehicle_inventory').select('id').eq('id', id).maybeSingle();
      currentRow = lookup.data;
      lookupError = lookup.error;
    }
    const failure = classifyOptimisticUpdate({ updateError: error, updatedRow: updated, lookupError, currentRow });
    if (failure) {
      if (failure.error === 'unavailable') return err(error || lookupError, 'owner.inventory.update');
      return { error: failure.message, code: failure.error };
    }

    await audit(admin, profile.id, 'inventory.updated', 'vehicle_inventory', id, { status, quantity });
    revalidatePath('/dashboard/owner');
    return { message: 'Inventory updated.' };
  } catch (e) {
    return err(e, 'owner.inventory.update');
  }
}
export async function createAppointmentAction(_s:OwnerActionState,d:FormData):Promise<OwnerActionState>{try{const {admin,profile}=await requireOwnerAdminClient();const customer_name=val(d,'customer_name',120),phone=val(d,'phone',30),model=val(d,'model',100),service_date=val(d,'service_date',10),service_slot=val(d,'service_slot',30);if(!customer_name||!/^([6-9][0-9]{9})$/.test(phone)||!model||!isValidServiceDate(service_date)||!isStaffServiceSlot(service_slot))return{error:'Complete the required fields and choose a valid showroom service slot.'};const {data,error}=await admin.from('service_appointments').insert({customer_name,phone,model,service_date,service_slot,notes:val(d,'notes',1000)}).select('id').single();if(error?.code==='P0812') return { error: 'This workshop slot is full. Choose another date or time.' }; if(error)throw error;await audit(admin,profile.id,'appointment.created','service_appointment',data.id);revalidatePath('/dashboard/owner');return{message:'Appointment created.'};}catch(e){return err(e,'owner.appointment.create');}}
export async function updateAppointmentAction(_s: OwnerActionState, d: FormData): Promise<OwnerActionState> {
  try {
    const { admin, profile } = await requireOwnerAdminClient();
    const id = val(d, 'id', 80);
    const status = val(d, 'status', 30);
    if (!id || !isAppointmentStatus(status)) return { error: 'Choose a valid appointment status.' };
    const expectedUpdatedAt = d.get('expected_updated_at');
    if (typeof expectedUpdatedAt !== 'string' || !expectedUpdatedAt.trim() || expectedUpdatedAt.length > 80) {
      return { error: 'Refresh the appointment and try again.', code: 'validation' };
    }
    const conflict: OwnerActionState = { error: 'Appointment details changed elsewhere. Refresh and try again.', code: 'conflict' };
    const { data: appointment, error: fetchError } = await admin.from('service_appointments').select('id, status, updated_at').eq('id', id).maybeSingle();
    if (fetchError) throw fetchError;
    if (!appointment) return { error: 'Service appointment not found.' };
    if (appointment.updated_at !== expectedUpdatedAt) return conflict;
    const currentStatus = appointment.status as AppointmentStatus;
    if (!isValidStatusTransition(currentStatus, status)) return { error: 'This appointment status transition is not permitted.' };
    const { data: updated, error } = await admin.from('service_appointments').update({ status, updated_at: new Date().toISOString() }).eq('id', id).eq('status', currentStatus).eq('updated_at', expectedUpdatedAt).select('id').maybeSingle();
    if (error?.code === 'P1702') return { error: 'Ask the assigned mechanic to complete the job card first.' };
    if (error?.code === 'P0812') return { error: 'This workshop slot is full. Choose another date or time.' };
    if (error) throw error;
    if (!updated) return conflict;
    await audit(admin, profile.id, 'appointment.status_updated', 'service_appointment', id, { previous_status: currentStatus, status });
    revalidatePath('/dashboard/owner');
    return { message: 'Appointment status updated.' };
  } catch (e) { return err(e, 'owner.appointment.update'); }
}
export async function createArticleAction(_s:OwnerActionState,d:FormData):Promise<OwnerActionState>{try{const {admin,profile}=await requireOwnerAdminClient();const title=val(d,'title',180),content=val(d,'content',20000),category=val(d,'category',50),status=val(d,'status',20),excerpt=val(d,'excerpt',500),slug=title.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,170);if(!title||!content||!slug||!['Showroom News','Maintenance Guide','Official Release'].includes(category)||!['draft','published'].includes(status))return{error:'Enter title, body, category and publication status.'};const {data,error}=await admin.from('content_articles').insert({title,slug,excerpt,content,category,status,published_at:status==='published'?new Date().toISOString():null,author_name:profile.full_name?.trim()||'Showroom team',created_by:profile.id}).select('id').single();if(error){if(error.code==='23505')return{error:'An article with a similar title already exists. Choose a unique title.'};throw error;}await audit(admin,profile.id,status==='published'?'article.published':'article.drafted','content_article',data.id);revalidatePath('/dashboard/owner');if(status==='published')revalidatePath('/blogs');return{message:status==='published'?'Article published.':'Draft saved.'};}catch(e){return err(e,'owner.article.create');}}
export async function updateArticleStatusAction(_s: OwnerActionState, d: FormData): Promise<OwnerActionState> {
  try {
    const { admin, profile } = await requireOwnerAdminClient();
    const id = val(d, 'id', 80);
    const status = val(d, 'status', 20);
    if (!id || !['draft', 'published', 'archived'].includes(status)) {
      return { error: 'Choose a valid article status.' };
    }
    const expectedUpdatedAt = d.get('expected_updated_at');
    if (typeof expectedUpdatedAt !== 'string' || !expectedUpdatedAt.trim() || expectedUpdatedAt.length > 80) {
      return { error: 'Refresh the articles and try again.', code: 'validation' };
    }
    const { data: updated, error } = await admin.from('content_articles')
      .update({ status, published_at: status === 'published' ? new Date().toISOString() : null, updated_at: new Date().toISOString() })
      .eq('id', id).eq('updated_at', expectedUpdatedAt).select('id').maybeSingle();
    let currentRow: { id: string } | null = null;
    let lookupError: unknown = null;
    if (!error && !updated) {
      const lookup = await admin.from('content_articles').select('id').eq('id', id).maybeSingle();
      currentRow = lookup.data;
      lookupError = lookup.error;
    }
    const failure = classifyOptimisticUpdate({ updateError: error, updatedRow: updated, lookupError, currentRow });
    if (failure) {
      if (failure.error === 'unavailable') return err(error || lookupError, 'owner.article.status_update');
      if (failure.error === 'not_found') return { error: 'This article no longer exists. Refresh the page.', code: 'not_found' };
      return { error: failure.message, code: failure.error };
    }

    await audit(admin, profile.id, 'article.status_updated', 'content_article', id, { status });
    revalidatePath('/dashboard/owner');
    revalidatePath('/blogs');
    return { message: 'Article status updated.' };
  } catch (e) {
    return err(e, 'owner.article.status_update');
  }
}
export async function saveShowroomSettingsAction(_s:OwnerActionState,d:FormData):Promise<OwnerActionState>{try{const {admin,profile}=await requireOwnerAdminClient();const display_name=val(d,'display_name',150);if(!display_name)return{error:'Showroom display name is required.'};const {error}=await admin.from('showroom_settings').upsert({id:1,display_name,contact_email:val(d,'contact_email',254)||null,contact_phone:val(d,'contact_phone',30)||null,address:val(d,'address',500)||null,opening_hours:val(d,'opening_hours',300)||null,updated_by:profile.id,updated_at:new Date().toISOString()},{onConflict:'id'});if(error)throw error;await audit(admin,profile.id,'showroom.settings_updated','showroom_settings','1');revalidatePath('/dashboard/owner');return{message:'Showroom settings saved. Verify owner-supplied details before publishing.'};}catch(e){return err(e,'owner.settings.save');}}
export async function updateStaffAccessAction(_s: OwnerActionState, d: FormData): Promise<OwnerActionState> {
  try {
    const { admin, profile } = await requireOwnerAdminClient();
    const id = val(d, 'id', 80);
    const status = val(d, 'status', 20);
    if (!id || id === profile.id || !['active', 'inactive'].includes(status)) {
      return { error: 'Choose another staff account and valid access state.' };
    }

    const requestedRole = val(d, 'role', 80);
    if (!requestedRole || requestedRole === 'owner' || requestedRole === 'customer') {
      return { error: 'Staff can only be assigned a non-owner, non-customer role.' };
    }
    const expectedUpdatedAt = d.get('expected_updated_at');
    if (typeof expectedUpdatedAt !== 'string' || !expectedUpdatedAt.trim() || expectedUpdatedAt.length > 80) {
      return { error: 'Refresh the page and try again.', code: 'validation' };
    }

    const { data: target, error: lookupError } = await admin.from('user_profiles')
      .select('id,role,updated_at').eq('id', id).maybeSingle();
    if (lookupError) throw lookupError;
    const conflict: OwnerActionState = {
      error: 'This staff account changed or is no longer available. Refresh the page and try again.',
      code: 'conflict',
    };
    if (!target) return conflict;
    if (target.role === 'owner' || target.role === 'customer') {
      return { error: 'Only non-owner staff accounts can be managed here.' };
    }
    if (target.updated_at !== expectedUpdatedAt) return conflict;

    const { data: roleDefinition, error: roleLookupError } = await admin.from('app_roles')
      .select('role_key').eq('role_key', requestedRole).maybeSingle();
    if (roleLookupError || !roleDefinition || roleDefinition.role_key === 'owner' || roleDefinition.role_key === 'customer') {
      return { error: 'Choose a non-owner staff role that exists in the role catalogue.' };
    }

    const active = status === 'active';
    const { data: updated, error } = await admin.from('user_profiles')
      .update({ is_active: active, role: requestedRole, updated_at: new Date().toISOString() })
      .eq('id', id)
      .eq('role', target.role)
      .eq('updated_at', target.updated_at)
      .select('id').maybeSingle();
    if (error) throw error;
    if (!updated) return conflict;

    const auditResult = await audit(admin, profile.id, 'staff.access_updated', 'user_profile', updated.id, {
      active, role: requestedRole,
    });
    revalidatePath('/dashboard/owner');
    const message = 'Staff access updated. Existing sessions may remain valid until token/session expiry.';
    return { message: auditResult.recorded ? message : message + ' The audit record could not be saved.' };
  } catch (e) {
    return err(e, 'owner.staff_access.update');
  }
}
class ReportExportLimitError extends Error {}

async function readOwnerReportRows<Row extends { id: string }>(
  section: string,
  readPage: (from: number, to: number) => PromiseLike<{ data: Row[] | null; count: number | null; error: unknown }>,
): Promise<Row[]> {
  const pageSize = 500;
  const limit = 5000;
  const rows: Row[] = [];
  const seen = new Set<string>();
  let expectedCount: number | undefined;

  for (let offset = 0; expectedCount === undefined || offset < expectedCount; offset += pageSize) {
    const { data, count, error } = await readPage(offset, offset + pageSize - 1);
    if (error) throw error;
    if (count === null || !data) throw new Error('Missing report row count');
    if (count > limit) throw new ReportExportLimitError(`The report exceeds the export limit for ${section}.`);
    expectedCount ??= count;
    if (count !== expectedCount || data.length !== Math.min(pageSize, expectedCount - offset)) {
      throw new Error('Unexpected report page size or row count');
    }
    for (const row of data) {
      if (seen.has(row.id)) throw new Error('Repeated report row');
      seen.add(row.id);
      rows.push(row);
    }
  }
  return rows;
}

export async function exportOwnerReportAction(): Promise<{ error?: string; csv?: string; referenceId?: string; code?: ActionResult['code'] }> {
  try {
    const { admin } = await requireOwnerAdminClient();
    const count = { count: 'exact' } as const;
    const [leads, inventory, appointments, articles, staff] = await Promise.all([
      readOwnerReportRows('sales leads', (from, to) => admin.from('sales_leads')
        .select('id,customer_name,email,phone,interest,source,status,created_at', count)
        .order('created_at', { ascending: false }).order('id').range(from, to)),
      readOwnerReportRows('vehicle inventory', (from, to) => admin.from('vehicle_inventory')
        .select('id,model,variant,color,stock_code,quantity,indicative_price,status,updated_at', count)
        .order('model').order('id').range(from, to)),
      readOwnerReportRows('service appointments', (from, to) => admin.from('service_appointments')
        .select('id,customer_name,phone,model,service_date,service_slot,status,created_at', count)
        .order('service_date').order('id').range(from, to)),
      readOwnerReportRows('articles', (from, to) => admin.from('content_articles')
        .select('id,title,category,status,author_name,created_at,published_at', count)
        .order('created_at', { ascending: false }).order('id').range(from, to)),
      readOwnerReportRows('staff accounts', (from, to) => admin.from('user_profiles')
        .select('id,email,full_name,role,is_active,created_at', count)
        .neq('role', 'customer').order('id').range(from, to)),
    ]);

    const rows: string[][] = [['section', 'field_1', 'field_2', 'field_3', 'field_4', 'field_5', 'field_6']];
    for (const x of leads) rows.push(['lead', x.customer_name, x.email ?? '', x.phone, x.interest, x.status, x.created_at]);
    for (const x of inventory) rows.push(['inventory', x.model, x.variant, x.color, x.stock_code, String(x.quantity), x.status]);
    for (const x of appointments) rows.push(['appointment', x.customer_name, x.phone, x.model, x.service_date, x.service_slot, x.status]);
    for (const x of articles) rows.push(['article', x.title, x.category, x.status, x.author_name, x.created_at, x.published_at ?? '']);
    for (const x of staff) rows.push(['staff', x.full_name ?? '', x.email, x.role, x.is_active ? 'active' : 'inactive', x.created_at, '']);
    const csv = rows.map(row => row.map(value => {
      const cell = String(value ?? '');
      const needsTextPrefix = /^\s*[=+@\-\uFF1D\uFF0B\uFF20\uFF0D]|^[^\S\r\n\t]*[\r\n\t]/u.test(cell);
      return '"' + (needsTextPrefix ? "'" : '') + cell.replace(/"/g, '""') + '"';
    }).join(',')).join('\r\n');
    return { csv };
  } catch (error) {
    if (error instanceof ReportExportLimitError) return { error: error.message, code: 'unavailable' };
    const failure = failureResult({ action: 'owner.report.export', error });
    return { error: failure.error, referenceId: failure.referenceId, code: failure.code };
  }
}
