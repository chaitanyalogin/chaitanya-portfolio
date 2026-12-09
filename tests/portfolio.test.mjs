import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { ATTEMPTS, DEFAULT_FILTER, RECORDS, percentage, rowsToCsv, summarize } from '../lib/quality.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const html = await readFile(root + 'index.html', 'utf8');

test('Public portfolio presents analytics work first and lists software evidence', () => {
  assert.match(html, /Production Quality Monitor/);
  assert.match(html, /Synthetic data/);
  assert.match(html, /built with AI assistance/);
  assert.ok(html.indexOf('Production Quality Monitor') < html.indexOf('EntitlementCI'));
  assert.ok(!html.includes('<iframe'));
});

test('All internal fragments resolve to one element', () => {
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
  assert.equal(ids.length, new Set(ids).size);
  for (const match of html.matchAll(/\bhref="#([^"]+)"/g)) assert.ok(ids.includes(match[1]), match[1]);
});

test('Public documents, data and scripts are available from both roots', async () => {
  for (const base of ['', 'public/']) {
    for (const path of ['quality/test-attempts.csv', 'quality/device-stage-outcomes.sql', 'quality/power-bi-measures.dax']) {
      assert.ok((await stat(root + base + path)).size > 120, base + path);
    }
  }
  assert.ok(ATTEMPTS.length > RECORDS.length);
});

test('All KPI counts and defect counts reconcile across changing filters', () => {
  for (const line of ['', 'Line A', 'Line B', 'Line C']) {
    for (const stage of ['', 'Stage 1', 'Stage 2']) {
      for (const days of [7, 14, 28]) {
        const report = summarize(RECORDS, { days, line, stage });
        assert.equal(report.total, report.firstPass + report.recovered + report.unresolved);
        assert.equal(report.defects.reduce((total, row) => total + row.count, 0), report.unresolved);
        assert.equal(report.trend.reduce((total, row) => total + row.total, 0), report.total);
        assert.equal(report.failures.length, report.unresolved);
      }
    }
  }
  const defaultReport = summarize(RECORDS, DEFAULT_FILTER);
  assert.equal(percentage(defaultReport.firstPass, defaultReport.total), '86.7%');
  const incident = summarize(RECORDS, { days: 7, line: 'Line B', stage: 'Stage 1' });
  assert.equal(incident.defects[0].reason, 'Power rail');
});

test('CSV data preserves quotes, commas and newlines', () => {
  assert.equal(rowsToCsv([{ reason: 'Power, "rail"\ncheck' }], ['reason']), 'reason\r\n"Power, ""rail""\ncheck"\r\n');
});

test('Hosting policy preserves restricted inline scripts and no third-party frames', async () => {
  const headers = await readFile(root + '_headers', 'utf8');
  assert.ok(headers.includes("script-src 'self'"));
  assert.ok(headers.includes("frame-src 'none'"));
  assert.ok(!headers.includes('unsafe-inline'));
  assert.ok(!headers.includes('unsafe-eval'));
});
