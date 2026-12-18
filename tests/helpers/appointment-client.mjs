import assert from 'node:assert/strict';

export function createFakeAppointmentClient(rows) {
  const limitsObserved = [];

  return {
    limitsObserved,
    from(table) {
      assert.equal(table, 'service_appointments');
      return {
        select(columns) {
          assert.equal(columns, 'id,model,service_date,service_slot,status,created_at');
          const filters = [];
          const orders = [];
          let limitCount = Infinity;

          const chain = {
            eq(col, val) {
              filters.push((row) => row[col] === val);
              return chain;
            },
            in(col, vals) {
              filters.push((row) => vals.includes(row[col]));
              return chain;
            },
            gte(col, val) {
              filters.push((row) => row[col] >= val);
              return chain;
            },
            lt(col, val) {
              filters.push((row) => row[col] < val);
              return chain;
            },
            order(col, opts = {}) {
              orders.push({ col, ascending: opts.ascending !== false });
              return chain;
            },
            limit(count) {
              limitsObserved.push(count);
              limitCount = count;
              return chain;
            },
            then(resolve, reject) {
              const filtered = rows.filter((row) => filters.every((fn) => fn(row)));
              const sorted = [...filtered].sort((a, b) => {
                for (const { col, ascending } of orders) {
                  if (a[col] === b[col]) continue;
                  const cmp = String(a[col]).localeCompare(String(b[col]));
                  return ascending ? cmp : -cmp;
                }
                return 0;
              });
              const data = sorted.slice(0, limitCount).map(row =>
                Object.fromEntries(columns.split(',').map(key => [key, row[key]]))
              );
              const result = { data, error: null };
              return Promise.resolve(result).then(resolve, reject);
            },
          };

          return chain;
        },
      };
    },
  };
}
