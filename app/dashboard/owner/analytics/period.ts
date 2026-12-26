export const periods = ['day','week','month','quarter','year','custom'] as const;

function valid(value: string) {
  return /^\d{4}-\d\d-\d\d$/.test(value) && value >= '1900-01-01' &&
    Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0,10) === value;
}

export function periodFor(today: string, period = 'month', from = '', to = '') {
  const end = period === 'custom' ? to : today;
  const start = new Date(today);
  switch (period) {
    case 'day': break;
    case 'week': start.setUTCDate(start.getUTCDate() - (start.getUTCDay()+6)%7); break;
    case 'month': start.setUTCDate(1); break;
    case 'quarter': start.setUTCMonth(Math.floor(start.getUTCMonth()/3)*3,1); break;
    case 'year': start.setUTCMonth(0,1); break;
    case 'custom': break;
    default: return null;
  }
  const begin = period === 'custom' ? from : start.toISOString().slice(0,10);
  if (!valid(begin) || !valid(end) || begin>end || Date.parse(end)-Date.parse(begin)>365*86400000) return null;
  const previous = 2*Date.parse(begin)-Date.parse(end)-86400000;
  return {begin,end,previous:new Date(previous).toISOString().slice(0,10),
    previousEnd:new Date(Date.parse(begin)-86400000).toISOString().slice(0,10)};
}
