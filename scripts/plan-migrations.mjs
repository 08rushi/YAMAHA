import { readFileSync, readdirSync } from 'node:fs';

// Reviewed Yamaha production baseline. The left keys are checked-in versions.
// Timestamp aliases on the right are preserved in the hosted ledger.
const baseline = {
  '20261016223741': '20261016223741',
  '20261016225023': '20261016224754',
  '20261017120000': '20261017033834',
  '20261029110125': '20261029110125',
  '20261105082906': '20261216054221',
  '20261206085638': '20261206085638',
  '20261206095114': '20261206095114',
  '20261206095356': '20261206095356',
  '20261206100945': '20261206100945',
  '20261209020727': '20261209020727',
  '20261216120000': '20261216065917',
  '20261216165727': '20261216165727',
  '20261217120557': '20261218104521',
  '20261217124907': '20261218104529',
  '20261218090253': '20261218104538',
  '20261218094035': '20261218104547',
};

const versionPattern = /^\d{14}$/;
const migrationPattern = /^(\d{14})_[^/\\]+\.sql$/;
const baselineEnd = Object.keys(baseline).sort().at(-1);

export function planPendingMigrations(filenames, ledger) {
  if (!Array.isArray(ledger?.migrations)) throw new Error('Expected a migration ledger with a migrations array.');

  const local = new Map();
  for (const filename of filenames) {
    const version = migrationPattern.exec(filename)?.[1];
    if (!version || local.has(version)) throw new Error('Invalid or duplicate migration filename.');
    if (version <= baselineEnd && !Object.hasOwn(baseline, version)) {
      throw new Error('Unmapped historical source migration ' + version);
    }
    local.set(version, filename);
  }

  const applied = new Set();
  for (const row of ledger.migrations) {
    const version = row?.version;
    if (typeof version !== 'string' || !versionPattern.test(version) || applied.has(version)) {
      throw new Error('Invalid or duplicate version in the supplied ledger.');
    }
    applied.add(version);
  }

  for (const [checkedIn, hosted] of Object.entries(baseline)) {
    if (!local.delete(checkedIn)) throw new Error('Missing historical source migration ' + checkedIn);
    if (!applied.delete(hosted)) throw new Error('Missing historical hosted migration ' + hosted);
  }

  const pending = [];
  for (const version of [...local.keys()].sort()) {
    if (!applied.delete(version)) {
      pending.push(local.get(version));
    } else if (pending.length) {
      throw new Error('Hosted ledger skips a source version before ' + version);
    }
  }

  if (applied.size) throw new Error('Unmapped hosted ledger versions: ' + [...applied].sort().join(', '));
  return pending;
}

if (import.meta.main) {
  try {
    if (process.argv.length !== 3) throw new Error('Usage: node scripts/plan-migrations.mjs <ledger.json>');
    const ledger = JSON.parse(readFileSync(process.argv[2], 'utf8'));
    const migrations = readdirSync(new URL('../supabase/migrations/', import.meta.url))
      .filter(filename => filename.endsWith('.sql'));
    const pending = planPendingMigrations(migrations, ledger);
    console.log(JSON.stringify({ pending }, null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
