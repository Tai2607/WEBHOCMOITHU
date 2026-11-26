import { describe, expect, it } from 'vitest';
import { CSV_BOM, csvCell, toCsv } from '../src/utils/csv';

describe('csv writer', () => {
  it('starts with a UTF-8 BOM and uses CRLF line endings', () => {
    const out = toCsv(['a', 'b'], [[1, 'x']]);
    expect(out.startsWith(CSV_BOM)).toBe(true);
    expect(out).toBe(`${CSV_BOM}a,b\r\n1,x\r\n`);
  });

  it('quotes commas, quotes and newlines (RFC4180)', () => {
    expect(csvCell('a,b')).toBe('"a,b"');
    expect(csvCell('say "hi"')).toBe('"say ""hi"""');
    expect(csvCell('line1\nline2')).toBe('"line1\nline2"');
    expect(csvCell('plain')).toBe('plain');
  });

  it('renders null/undefined as empty, dates as ISO, booleans as text', () => {
    expect(csvCell(null)).toBe('');
    expect(csvCell(undefined)).toBe('');
    expect(csvCell(new Date('2026-01-02T03:04:05Z'))).toBe('2026-01-02T03:04:05.000Z');
    expect(csvCell(true)).toBe('true');
  });

  it.each(['=1+1', '+1', '-1', '@SUM(A1)', '\tx', '\rx'])('prefixes a quote to formula-like cell %j', (v) => {
    const cell = csvCell(v);
    expect(cell.replace(/^"/, '').startsWith("'")).toBe(true);
  });

  it('keeps real numbers untouched, including negatives', () => {
    expect(csvCell(-5)).toBe('-5');
  });

  it('defends and quotes together', () => {
    expect(csvCell('=HYPERLINK("http://x","y")')).toBe(`"'=HYPERLINK(""http://x"",""y"")"`);
  });
});
