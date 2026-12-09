import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import { ATTEMPTS, RECORDS, rollUpAttempts } from '../lib/quality.js';

test('SQLite reporting model yields the same device-stage records as the dashboard', async () => {
  const db = new DatabaseSync(':memory:');
  try {
    db.exec('CREATE TABLE test_attempts(date TEXT, device TEXT, line TEXT, stage TEXT, attempt TEXT, result TEXT, reason TEXT)');
    const insert = db.prepare('INSERT INTO test_attempts VALUES(?, ?, ?, ?, ?, ?, ?)');
    for (const a of ATTEMPTS) insert.run(a.date, a.device, a.line, a.stage, String(a.attempt), a.result, a.reason);
    const sql = await readFile(new URL('../public/quality/device-stage-outcomes.sql', import.meta.url), 'utf8');
    const expected = [...RECORDS].sort((a, b) => a.date.localeCompare(b.date) || a.device.localeCompare(b.device) || a.stage.localeCompare(b.stage));
    assert.deepEqual(db.prepare(sql).all().map(row => ({ ...row })), expected);
  } finally {
    db.close();
  }
});

test('Attempt rollup uses the first and latest attempt even when events arrive out of order', () => {
  const row = { date: '2026-11-03', device: 'UNIT-1', line: 'Line A', stage: 'Stage 1' };
  const rollup = rollUpAttempts([
    { ...row, attempt: 3, result: 'PASS', reason: '' },
    { ...row, attempt: 1, result: 'FAIL', reason: 'Power rail' },
    { ...row, attempt: 2, result: 'FAIL', reason: 'Firmware checksum' },
  ]);
  assert.deepEqual(rollup, [{ ...row, outcome: 'Recovered', attempts: 3, reason: '' }]);
});
