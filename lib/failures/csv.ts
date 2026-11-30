/** Build and download a CSV file in the browser from data already on the page. */
export type CsvCell = string | number | null | undefined;

const esc = (v: CsvCell) => {
  if (v === null || v === undefined) return "";
  const s = String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function toCsv(header: string[], rows: CsvCell[][], firstLine?: string): string {
  const lines = [header.map(esc).join(","), ...rows.map((r) => r.map(esc).join(","))];
  if (firstLine) lines.unshift(esc(firstLine));
  return lines.join("\r\n");
}

export function downloadCsv(filename: string, csv: string): void {
  // BOM so spreadsheet apps read UTF-8 (Arabic client names) correctly.
  const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
