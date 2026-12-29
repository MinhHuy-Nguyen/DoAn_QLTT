import { stringify } from 'csv-stringify/sync';

// Ô bắt đầu bằng =, @, tab hoặc +/- không theo sau bởi số có thể bị Excel hiểu là công thức.
const anToan = (v) => (typeof v === 'string' && /^([=@\t\r]|[+-](?![\d ]+$))/.test(v) ? `'${v}` : v);

export function guiCsv(res, tenTep, dong, cot) {
  const duLieu = dong.map((d) => Object.fromEntries(Object.entries(d).map(([k, v]) => [k, anToan(v)])));
  const noiDung = stringify(duLieu, { header: true, columns: cot, bom: true });
  res.type('text/csv; charset=utf-8').attachment(tenTep).send(noiDung);
}
