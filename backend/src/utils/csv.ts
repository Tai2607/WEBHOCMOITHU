/** RFC4180 CSV writer: UTF-8 BOM, CRLF, quoting, and spreadsheet formula-injection defence. */
export const CSV_BOM = '\uFEFF';
const DANGEROUS = /^[=+\-@\t\r]/;

export type Cell = string | number | boolean | Date | null | undefined;

export function csvCell(v: Cell): string {
  let s = v === null || v === undefined ? '' : v instanceof Date ? v.toISOString() : String(v);
  // Numbers (incl. negatives) are safe; only strings can carry formulas.
  if (typeof v !== 'number' && DANGEROUS.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(headers: readonly string[], rows: readonly (readonly Cell[])[]): string {
  const lines = [headers.map(csvCell).join(','), ...rows.map((r) => r.map(csvCell).join(','))];
  return CSV_BOM + lines.join('\r\n') + '\r\n';
}
