import { reportFor, metrics, labels } from '../report';

export async function GET(request: Request) {
  const result = await reportFor(Object.fromEntries(new URL(request.url).searchParams));
  const headers = { 'Cache-Control': 'private, no-store' };
  if (!result.data) return new Response(result.error,{status:400,headers});
  const {data,range} = result;
  const rows = [['Date (IST)',...metrics.map(k=>labels[k])],
    ...data.days.map(row=>[row.day,...metrics.map(k=>Number(row.amounts[k] ?? 0))])];
  return new Response(rows.map(row=>row.join(',')).join('\r\n')+'\r\n',{headers:{
    ...headers,'Content-Type':'text/csv; charset=utf-8',
    'Content-Disposition':'attachment; filename="operations-'+range.begin+'-'+range.end+'.csv"',
  }});
}
