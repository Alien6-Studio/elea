import type { DataValue } from "./csv.js";

export type DataTableOperator =
  | "contains" | "equals" | "notEquals" | "startsWith" | "endsWith"
  | "greaterThan" | "greaterOrEqual" | "lessThan" | "lessOrEqual"
  | "empty" | "notEmpty";

/** One condition of the filter panel. A value left empty leaves the condition inactive. */
export interface DataTableFilter {
  column: string;
  operator: DataTableOperator;
  value: string;
}

const TEXT: readonly DataTableOperator[] = ["contains", "equals", "notEquals", "startsWith", "endsWith", "empty", "notEmpty"];
const NUMBER: readonly DataTableOperator[] = ["equals", "notEquals", "greaterThan", "greaterOrEqual", "lessThan", "lessOrEqual", "empty", "notEmpty"];

/** The operators a column offers: comparisons for figures, text matches for the rest. */
export function operatorsOf(numeric: boolean): readonly DataTableOperator[] {
  return numeric ? NUMBER : TEXT;
}

export function takesValue(operator: DataTableOperator): boolean {
  return operator !== "empty" && operator !== "notEmpty";
}

export function isActive(filter: DataTableFilter): boolean {
  return !takesValue(filter.operator) || filter.value.trim() !== "";
}

/** A value as the text a search and a text filter read: dates in ISO form, nothing for an empty value. */
export function plain(value: DataValue): string {
  if (value === null || value === undefined) return "";
  return value instanceof Date ? value.toISOString() : String(value);
}

/** Lower case without accents, so that "ete" finds "Été". */
export function fold(text: string): string {
  return text.normalize("NFD").replaceAll(/\p{M}/gu, "").toLowerCase();
}

export function matchesSearch(values: readonly DataValue[], query: string): boolean {
  const needle = fold(query.trim());
  return needle === "" || values.some((value) => fold(plain(value)).includes(needle));
}

function figure(value: DataValue): number {
  if (value === null || value === undefined || value === "") return Number.NaN;
  return value instanceof Date ? value.getTime() : Number(value);
}

function matchesFigure(value: DataValue, operator: DataTableOperator, wanted: string): boolean {
  const left = figure(value);
  const right = Number(wanted.trim().replace(",", "."));
  if (Number.isNaN(right)) return true;
  if (operator === "notEquals") return left !== right;
  if (Number.isNaN(left)) return false;
  switch (operator) {
    case "greaterThan": return left > right;
    case "greaterOrEqual": return left >= right;
    case "lessThan": return left < right;
    case "lessOrEqual": return left <= right;
    default: return left === right;
  }
}

function matchesText(value: DataValue, operator: DataTableOperator, wanted: string): boolean {
  const left = fold(plain(value));
  const right = fold(wanted.trim());
  switch (operator) {
    case "equals": return left === right;
    case "notEquals": return left !== right;
    case "startsWith": return left.startsWith(right);
    case "endsWith": return left.endsWith(right);
    default: return left.includes(right);
  }
}

export function matchesFilter(value: DataValue, { operator, value: wanted }: DataTableFilter, numeric: boolean): boolean {
  const blank = plain(value) === "";
  if (operator === "empty") return blank;
  if (operator === "notEmpty") return !blank;
  return numeric ? matchesFigure(value, operator, wanted) : matchesText(value, operator, wanted);
}
