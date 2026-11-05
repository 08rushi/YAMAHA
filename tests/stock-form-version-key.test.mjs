import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { versionedKey } from '../app/dashboard/versionKey.ts';

const ID = '7f1c2b9e-0a44-4c3e-9b1e-3d6f2a8c5e10';

describe('versionedKey: form identity follows the record version (contract C-2 / C-4)', () => {
  it('changes when the server supplies a new version, so the form remounts with fresh values and token', () => {
    assert.notEqual(
      versionedKey(ID, '2026-11-06T10:15:30.123456+00:00'),
      versionedKey(ID, '2026-11-06T10:16:02.654321+00:00'),
    );
  });

  it('stays identical while the version is unchanged, so typed values survive a conflict or a no-op refresh', () => {
    const version = '2026-11-06T10:15:30.123456+00:00';
    assert.equal(versionedKey(ID, version), versionedKey(ID, version));
  });

  it('distinguishes versions that differ only in the microseconds (the token must not be rounded to milliseconds)', () => {
    assert.notEqual(
      versionedKey(ID, '2026-11-06T10:15:30.123456+00:00'),
      versionedKey(ID, '2026-11-06T10:15:30.123457+00:00'),
    );
    // A millisecond-rounded copy would collide with the first; the key must not treat them as the same version.
    assert.notEqual(
      versionedKey(ID, '2026-11-06T10:15:30.123456+00:00'),
      versionedKey(ID, '2026-11-06T10:15:30.123000+00:00'),
    );
  });

  it('uses the token exactly as given: no parsing, trimming, case-folding or reformatting', () => {
    const raw = '2026-11-06T10:15:30.123456+00:00';
    assert.equal(versionedKey(ID, raw), `${ID}:${raw}`);
    assert.notEqual(versionedKey(ID, raw), versionedKey(ID, ` ${raw}`));
    assert.notEqual(versionedKey(ID, raw), versionedKey(ID, raw.replace('+00:00', 'Z')));
  });

  it('keeps different records apart even when their versions match', () => {
    const version = '2026-11-06T10:15:30.123456+00:00';
    assert.notEqual(versionedKey('a', version), versionedKey('b', version));
  });

  it('falls back to the id alone until the page supplies updated_at', () => {
    for (const missing of [undefined, null, '']) {
      assert.equal(versionedKey(ID, missing), `${ID}:`);
    }
  });
});

describe('StaffOperationalViews wires the key onto every stock form', () => {
  const source = readFileSync(new URL('../app/dashboard/staff/StaffOperationalViews.tsx', import.meta.url), 'utf8');

  it('imports the helper from the shared module', () => {
    assert.match(source, /import \{ versionedKey \} from '\.\.\/versionKey';/);
  });

  it('keys the vehicle stock form by id and updated_at', () => {
    assert.match(source, /<StaffActionForm key=\{versionedKey\(v\.id, v\.updated_at\)\} action=\{updateVehicleStockAction\}/);
  });

  it('keys the spare-part stock form by id and updated_at', () => {
    assert.match(source, /<StaffActionForm key=\{versionedKey\(p\.id, p\.updated_at\)\} action=\{updateSparePartStockAction\}/);
  });

  it('has no stock form without a version key (every per-record stock form carries one)', () => {
    const stockForms = source.match(/<StaffActionForm [^>]*action=\{update(?:Vehicle|SparePart)StockAction\}/g) ?? [];
    assert.equal(stockForms.length, 2);
    for (const form of stockForms) assert.match(form, /key=\{versionedKey\(/);
  });

  it('feeds the same record version to the hidden token that the key uses', () => {
    assert.match(source, /<ConcurrencyToken updatedAt=\{v\.updated_at\} \/>/);
    assert.match(source, /<ConcurrencyToken updatedAt=\{p\.updated_at\} \/>/);
  });

  it('never converts the version through a Date anywhere it is used for the key or token', () => {
    for (const line of source.split('\n')) {
      if (/versionedKey|updatedAt|updated_at/.test(line)) {
        assert.ok(!/new Date\(|Date\.parse|toISOString|parseISO/.test(line), line.slice(0, 120));
      }
    }
  });
});
