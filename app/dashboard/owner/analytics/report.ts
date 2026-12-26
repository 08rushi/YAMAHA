import { requireRole } from '@/lib/auth/authorization';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { todayInIST } from '../../istDate';
import { periodFor } from './period';

export const labels = { billed:'Invoiced', receipts:'Payments received', credits:'Credits posted', leads:'New leads',
  converted:'Converted leads', visits:'Scheduled visits', cancelled:'Cancelled visits', completed:'Jobs completed', issued:'Parts issued' };
export type Metric = keyof typeof labels;
export type Values = Partial<Record<Metric,number>>;
export const metrics = Object.keys(labels) as Metric[];
export type Filters = { period?: string; from?: string; to?: string; page?: string };
type Report = {
  current: Values; prior: Values; days: {day:string; amounts:Values}[];
  team: {name:string; role:string; is_active:boolean; amounts:Values; team_size:number}[];
  sources: {source:string; leads:number; converted:number}[];
  inventory: {vehicles:number; units:number; reserved:number; low:number};
  accounts: {overdue:number; outstanding:number; unmatched:number};
  alerts: {unassigned:number; pending:number; waiting:number; low:{part_code:string; name:string; available:number; reorder_level:number}[]};
};

export async function reportFor(params: Filters) {
  await requireRole(['owner']);
  const range = periodFor(todayInIST(),params.period,params.from,params.to);
  const page = Number(params.page ?? 1);
  if (!range || !Number.isInteger(page) || page<1 || page>1000000) return {error:'Choose a valid range of up to 366 days.'} as const;
  try {
    const db = await createSupabaseServerClient();
    const {data,error} = await db.rpc('owner_operating_report',{p_start:range.begin,p_end:range.end,p_page:page});
    if (error || !data?.current || !data?.accounts || !data?.inventory || !Array.isArray(data.days)) throw new Error();
    return {range,page,data:data as Report} as const;
  } catch { return {error:'The report is unavailable. Refresh to try again.'} as const; }
}
