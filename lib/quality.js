export const LINES = ['Line A', 'Line B', 'Line C'];
export const STAGES = ['Stage 1', 'Stage 2'];
const defects = [
  ['Power rail', 'GPS acquisition', 'Firmware checksum', 'Current draw'],
  ['RF calibration', 'Network registration', 'Sensor offset', 'Serial link'],
];
export const DATES = Array.from({ length: 28 }, (_, i) =>
  new Date(Date.UTC(2026, 10, 3 + i)).toISOString().slice(0, 10)
);

export function generateAttempts() {
  let state = 72649;
  function random() {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  }
  const attempts = [];
  let number = 1000;
  for (const [day, date] of DATES.entries()) {
    for (const [lineIndex, line] of LINES.entries()) {
      const quantity = 13 + Math.floor(random() * 9);
      for (let i = 0; i < quantity; i++) {
        const device = 'UNIT-' + (++number);
        for (const [stageIndex, stage] of STAGES.entries()) {
          const incident = day >= 21 && lineIndex === 1 && stageIndex === 0;
          const risk = incident ? .30 : .08 + .025 * stageIndex + .012 * lineIndex;
          const fail = random() < risk;
          const choices = defects[stageIndex];
          const reason = fail ? (incident && random() < .74 ? choices[0] : choices[Math.floor(random() * choices.length)]) : '';
          const hour = 7 + i % 8 + stageIndex * 2;
          const minute = (i * 7) % 45;
          const stamp = (offset) => date + ' ' + String(hour).padStart(2, '0') + ':' + String(minute + offset).padStart(2, '0') + ':00';
          attempts.push({ date, device, line, stage, attempt: 1, timestamp: stamp(0), result: fail ? 'FAIL' : 'PASS', reason });
          let passed = !fail;
          if (fail && random() < .82) {
            passed = random() < (incident ? .38 : .68);
            attempts.push({ date, device, line, stage, attempt: 2, timestamp: stamp(8), result: passed ? 'PASS' : 'FAIL', reason: passed ? '' : reason });
            if (!passed && random() < .22) {
              passed = random() < .25;
              attempts.push({ date, device, line, stage, attempt: 3, timestamp: stamp(14), result: passed ? 'PASS' : 'FAIL', reason: passed ? '' : reason });
            }
          }
          if (!passed) break;
        }
      }
    }
  }
  return attempts;
}

export function rollUpAttempts(attempts) {
  const groups = new Map();
  for (const event of attempts) {
    const key = [event.date, event.device, event.stage].join('|');
    const group = groups.get(key);
    if (!group) {
      groups.set(key, { first: event, latest: event, attempts: 1 });
    } else {
      if (event.attempt < group.first.attempt) group.first = event;
      if (event.attempt > group.latest.attempt) group.latest = event;
      group.attempts++;
    }
  }
  return Array.from(groups.values(), ({ first, latest, attempts }) => {
    const { date, device, line, stage } = first;
    const outcome = latest.result === 'FAIL' ? 'Unresolved' : first.result === 'PASS' ? 'First pass' : 'Recovered';
    return { date, device, line, stage, outcome, attempts, reason: outcome === 'Unresolved' ? latest.reason : '' };
  });
}

export const ATTEMPTS = generateAttempts();
export const RECORDS = rollUpAttempts(ATTEMPTS);
export const DEFAULT_FILTER = Object.freeze({ days: 7, line: '', stage: '' });

export function summarize(records, { days, line, stage }) {
  const dates = DATES.slice(-days);
  const firstDate = dates[0];
  const selected = records.filter(r => r.date >= firstDate && (!line || r.line === line) && (!stage || r.stage === stage));
  const trend = dates.map(date => ({ date, total: 0, firstPass: 0 }));
  const trendByDate = new Map(trend.map(row => [row.date, row]));
  const reasons = new Map();
  const failures = [];
  let firstPass = 0;
  let recovered = 0;
  for (const row of selected) {
    const point = trendByDate.get(row.date);
    point.total++;
    if (row.outcome === 'First pass') {
      firstPass++;
      point.firstPass++;
    } else if (row.outcome === 'Recovered') {
      recovered++;
    } else {
      failures.push(row);
      reasons.set(row.reason, (reasons.get(row.reason) ?? 0) + 1);
    }
  }
  return {
    total: selected.length,
    firstPass,
    recovered,
    unresolved: failures.length,
    trend,
    defects: Array.from(reasons, ([reason, count]) => ({ reason, count }))
      .sort((a, b) => b.count - a.count || a.reason.localeCompare(b.reason)),
    failures: failures.sort((a, b) => b.date.localeCompare(a.date) || a.device.localeCompare(b.device)),
  };
}

export function percentage(count, total, decimals = 1) {
  return total ? (count / total * 100).toFixed(decimals) + '%' : '—';
}

export function rowsToCsv(rows, fields) {
  const cell = value => '"' + String(value ?? '').replaceAll('"', '""') + '"';
  return [fields.join(','), ...rows.map(row => fields.map(field => cell(row[field])).join(','))].join('\r\n') + '\r\n';
}
