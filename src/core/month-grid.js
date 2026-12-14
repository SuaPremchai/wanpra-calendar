import { addDays, assertIsoDate } from './date.js';

export function monthCells(month, { from, to }) {
  const first = assertIsoDate(month + '-01');
  const [year, number] = month.split('-').map(Number);
  const offset = new Date(first + 'T00:00:00Z').getUTCDay();
  const length = new Date(Date.UTC(year, number, 0)).getUTCDate();
  return [
    ...Array(offset).fill(null),
    ...Array.from({length}, (_, i) => addDays(first, i)).map(date => date >= from && date <= to ? date : null),
  ];
}
