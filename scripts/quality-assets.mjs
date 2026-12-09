import { writeFile } from 'node:fs/promises';
import { ATTEMPTS, rowsToCsv } from '../lib/quality.js';

const output = new URL('../public/quality/test-attempts.csv', import.meta.url);
const fields = ['date', 'device', 'line', 'stage', 'attempt', 'timestamp', 'result', 'reason'];
await writeFile(output, rowsToCsv(ATTEMPTS, fields));
