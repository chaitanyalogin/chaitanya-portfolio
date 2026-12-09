import { RECORDS, percentage, rowsToCsv, summarize } from './lib/quality.js';

const PAGE_SIZE = 6;
const failureFields = ['date', 'device', 'line', 'stage', 'attempts', 'reason'];
const dateLabel = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const number = new Intl.NumberFormat('en-IN');
const formatDate = date => dateLabel.format(new Date(date));

function cellRow(values) {
  const row = document.createElement('tr');
  for (const value of values) {
    const cell = row.insertCell();
    cell.textContent = value;
  }
  return row;
}

function drawTrend(canvas, trend) {
  const width = Math.round(canvas.getBoundingClientRect().width);
  if (!width) return;
  const height = 190;
  const ratio = window.devicePixelRatio || 1;
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.scale(ratio, ratio);
  const min = Math.min(70, ...trend.filter(d => d.total).map(d => Math.floor(10 * d.firstPass / d.total) * 10));
  const left = 36;
  const plotWidth = width - left - 14;
  const plotHeight = height - 42;
  const x = index => left + index * plotWidth / (trend.length - 1 || 1);
  const y = value => 11 + (100 - value) / (100 - min) * plotHeight;
  ctx.font = '11px system-ui';
  ctx.textAlign = 'right';
  for (let label = min; label <= 100; label += 10) {
    ctx.fillStyle = '#55596b';
    ctx.fillText(label + '%', left - 7, y(label) + 4);
    ctx.strokeStyle = '#e2e5ec';
    ctx.beginPath();
    ctx.moveTo(left, y(label));
    ctx.lineTo(left + plotWidth, y(label));
    ctx.stroke();
  }
  ctx.textAlign = 'center';
  const labels = new Set([0, Math.floor((trend.length - 1) / 2), trend.length - 1]);
  trend.forEach((point, i) => {
    if (labels.has(i)) {
      ctx.textAlign = i === trend.length - 1 ? 'right' : i === 0 ? 'left' : 'center';
      ctx.fillText(formatDate(point.date), x(i), height - 6);
    }
  });

  ctx.strokeStyle = '#373cd2';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  let running = false;
  trend.forEach((point, i) => {
    if (!point.total) {
      running = false;
      return;
    }
    ctx[running ? 'lineTo' : 'moveTo'](x(i), y(point.firstPass / point.total * 100));
    running = true;
  });
  ctx.stroke();
  ctx.fillStyle = '#373cd2';
  for (const [i, point] of trend.entries()) {
    if (!point.total) continue;
    ctx.beginPath();
    ctx.arc(x(i), y(point.firstPass / point.total * 100), trend.length > 14 ? 2 : 3.3, 0, 2 * Math.PI);
    ctx.fill();
  }
}

export function initializePortfolio() {
  const dashboard = document.querySelector('.dashboard');
  if (!dashboard || dashboard.dataset.initialized) return;
  dashboard.dataset.initialized = 'true';
  const byId = id => document.getElementById(id);
  const days = byId('quality-days');
  const line = byId('quality-line');
  const stage = byId('quality-stage');
  const defectList = byId('defect-list');
  const failures = byId('failure-rows');
  const previous = byId('previous-failure');
  const next = byId('next-failure');
  const clear = byId('clear-defect');
  const exportButton = byId('export-failures');
  const status = byId('table-status');
  const canvas = byId('quality-trend');
  let activeReason = '';
  let page = 0;
  let report;
  let visibleFailures = [];

  function renderDefects() {
    if (!report.defects.length) {
      const empty = document.createElement('p');
      empty.className = 'empty-state';
      empty.textContent = 'No unresolved failures in this selection.';
      defectList.replaceChildren(empty);
      return;
    }
    const maximum = report.defects[0].count;
    defectList.replaceChildren(...report.defects.map(({ reason, count }) => {
      const control = document.createElement('button');
      control.type = 'button';
      control.className = 'defect-row';
      control.setAttribute('aria-pressed', String(reason === activeReason));
      control.setAttribute('aria-label', reason + ', ' + count + ' unresolved');
      const label = document.createElement('span');
      label.textContent = reason;
      const value = document.createElement('strong');
      value.textContent = count;
      const bar = document.createElement('meter');
      bar.max = maximum;
      bar.value = count;
      bar.setAttribute('aria-hidden', 'true');
      control.append(label, value, bar);
      control.addEventListener('click', () => {
        activeReason = activeReason === reason ? '' : reason;
        page = 0;
        defectList.querySelectorAll('button').forEach(button => button.setAttribute('aria-pressed', String(button === control && !!activeReason)));
        renderFailures();
      });
      return control;
    }));
  }

  function renderFailures() {
    visibleFailures = report.failures.filter(row => !activeReason || row.reason === activeReason);
    const start = page * PAGE_SIZE;
    const slice = visibleFailures.slice(start, start + PAGE_SIZE);
    failures.replaceChildren(...slice.map(row => cellRow(failureFields.map(field => row[field]))));
    if (!slice.length) {
      const empty = cellRow(['No unresolved checks match the selected filters.']);
      empty.cells[0].colSpan = failureFields.length;
      failures.append(empty);
    }
    byId('failure-caption').textContent = activeReason ? 'Reason: ' + activeReason : 'Latest failed checks in the selected period.';
    status.textContent = slice.length ? (start + 1) + ' to ' + (start + slice.length) + ' of ' + number.format(visibleFailures.length) + ' unresolved checks' : '0 unresolved checks';
    previous.disabled = page === 0;
    next.disabled = start + PAGE_SIZE >= visibleFailures.length;
    clear.hidden = !activeReason;
    exportButton.disabled = !slice.length;
  }

  function render() {
    page = 0;
    activeReason = '';
    report = summarize(RECORDS, { days: Number(days.value), line: line.value, stage: stage.value });
    for (const key of ['total', 'recovered', 'unresolved']) {
      byId('metric-' + key).textContent = number.format(report[key]);
    }
    byId('metric-yield').textContent = percentage(report.firstPass, report.total);
    const firstDate = report.trend[0].date;
    const lastDate = report.trend.at(-1).date;
    byId('filter-range').textContent = formatDate(firstDate) + ' to ' + formatDate(lastDate) + ' 2026';
    canvas.setAttribute('aria-label', 'Daily first pass yield from ' + formatDate(firstDate) + ' to ' + formatDate(lastDate) + '. Detailed values in the trend data table.');
    byId('trend-data').replaceChildren(...report.trend.map(day => cellRow([day.date, day.total, percentage(day.firstPass, day.total)])));
    drawTrend(canvas, report.trend);
    renderDefects();
    renderFailures();
  }

  for (const filter of [days, line, stage]) filter.addEventListener('change', render);
  previous.addEventListener('click', () => { page--; renderFailures(); });
  next.addEventListener('click', () => { page++; renderFailures(); });
  clear.addEventListener('click', () => {
    activeReason = '';
    page = 0;
    defectList.querySelectorAll('button').forEach(button => button.setAttribute('aria-pressed', 'false'));
    renderFailures();
    defectList.querySelector('button')?.focus();
  });
  exportButton.addEventListener('click', () => {
    if (!visibleFailures.length) return;
    const url = URL.createObjectURL(new Blob([rowsToCsv(visibleFailures, failureFields)], { type: 'text/csv;charset=utf-8' }));
    const download = document.createElement('a');
    download.href = url;
    download.download = 'production-quality-failures.csv';
    download.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  render();
  const resize = new ResizeObserver(() => drawTrend(canvas, report.trend));
  resize.observe(canvas.parentElement);
  return () => {
    resize.disconnect();
    delete dashboard.dataset.initialized;
  };
}
