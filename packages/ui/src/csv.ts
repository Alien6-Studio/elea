/** A plain value a table sorts and exports, whatever its cell shows. */
export type DataValue = string | number | boolean | Date | null | undefined;

/** Headings and rows of plain values: what a file format writes and reads. */
export interface DataSheet {
  headings: readonly string[];
  rows: readonly (readonly DataValue[])[];
}

/** A file format a `DataTable` exports to. CSV ships here; a heavier format belongs in an entry of its own. */
export interface DataFormat {
  /** Names the format in the export button, such as "CSV". */
  label: string;
  /** Without the dot. */
  extension: string;
  mimeType: string;
  write: (sheet: DataSheet) => BlobPart | Promise<BlobPart>;
  /** Reads a file back into headings and rows. */
  read?: ((file: Blob) => Promise<DataSheet>) | undefined;
}

export type CsvDelimiter = "," | ";" | "\t";

export interface CsvOptions {
  /** A comma by default; a semicolon suits spreadsheets set to a decimal comma. */
  delimiter?: CsvDelimiter | undefined;
  /** Starts the file with a byte order mark, which Excel needs to read UTF-8; on by default. */
  bom?: boolean | undefined;
  /**
   * Text that starts like a formula (`=`, `+`, `-`, `@`, tab, return) gets a leading apostrophe, so a
   * spreadsheet shows it instead of running it; on by default. Numbers are written as they are.
   */
  escapeFormulas?: boolean | undefined;
}

function text(value: DataValue, escapeFormulas: boolean): string {
  if (value === null || value === undefined) return "";
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? "" : value.toISOString();
  if (typeof value === "number") return Number.isFinite(value) ? String(value) : "";
  if (typeof value === "boolean") return String(value);
  return escapeFormulas && /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
}

/** Writes a sheet as RFC 4180 CSV: a field is quoted only when it needs to be, and lines end with CRLF. */
export function serializeCsv(sheet: DataSheet, { delimiter = ",", escapeFormulas = true }: Readonly<CsvOptions> = {}): string {
  const field = (value: string) => (value.includes(delimiter) || /["\r\n]|^\s|\s$/.test(value) ? `"${value.replaceAll('"', '""')}"` : value);
  const line = (values: readonly DataValue[], escape: boolean) => values.map((value) => field(text(value, escape))).join(delimiter);
  return [line(sheet.headings, false), ...sheet.rows.map((row) => line(row, escapeFormulas))].join("\r\n");
}

/** The delimiter the first line uses most, outside its quoted fields. */
function detectDelimiter(source: string): CsvDelimiter {
  const end = source.indexOf("\n");
  const line = source.slice(0, end === -1 ? source.length : end).replaceAll(/"[^"]*"/g, "");
  const count = (delimiter: string) => line.split(delimiter).length;
  return ([";", "\t"] as const).reduce<CsvDelimiter>((best, delimiter) => (count(delimiter) > count(best) ? delimiter : best), ",");
}

/** A quoted field read from after its opening quote; `end` is the index after its closing quote. */
function quoted(source: string, start: number): { value: string; end: number } {
  let value = "";
  let index = start;
  for (;;) {
    const close = source.indexOf('"', index);
    if (close === -1) return { value: value + source.slice(index), end: source.length };
    value += source.slice(index, close);
    if (source[close + 1] !== '"') return { value, end: close + 1 };
    value += '"';
    index = close + 2;
  }
}

/**
 * Reads CSV text into rows of fields. Without a delimiter it takes the one the first line uses most.
 * Quoted fields keep their delimiters, quotes and line breaks; a byte order mark and empty lines are dropped.
 */
export function parseCsv(input: string, delimiter?: CsvDelimiter): string[][] {
  const source = input.startsWith("﻿") ? input.slice(1) : input;
  const separator = delimiter ?? detectDelimiter(source);
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  const endRow = () => {
    row.push(field);
    if (row.length > 1 || field !== "") rows.push(row);
    row = [];
    field = "";
  };
  let index = 0;
  while (index < source.length) {
    const char = source[index]!;
    if (char === '"' && field === "") {
      const read = quoted(source, index + 1);
      field = read.value;
      index = read.end;
      continue;
    }
    if (char === separator) {
      row.push(field);
      field = "";
    } else if (char === "\n") endRow();
    else if (char !== "\r") field += char;
    index += 1;
  }
  if (field !== "" || row.length > 0) endRow();
  return rows;
}

/** CSV as a `DataTable` format: the first line of a file holds the headings. */
export function csvFormat(options: Readonly<CsvOptions> = {}): DataFormat {
  return {
    label: "CSV",
    extension: "csv",
    mimeType: "text/csv;charset=utf-8",
    write: (sheet) => (options.bom === false ? "" : "﻿") + serializeCsv(sheet, options),
    read: async (file) => {
      const [headings = [], ...rows] = parseCsv(await file.text(), options.delimiter);
      return { headings, rows };
    },
  };
}
