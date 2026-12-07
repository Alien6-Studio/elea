"use client";

import { forwardRef, useId, useMemo, useState } from "react";
import { Input, type InputProps } from "./TextControls.js";
import { cx } from "./cx.js";

export interface NumberInputProps extends Pick<InputProps,
  "id" | "name" | "form" | "required" | "disabled" | "readOnly" | "size" | "className" | "placeholder" |
  "aria-label" | "aria-labelledby" | "aria-describedby" | "aria-invalid" | "onBlur" | "onFocus"
> {
  value: number | null;
  onChange: (value: number | null) => void;
  /** Displayed and announced after the field. 12.5 with unit="%" means 12.5 percent. */
  unit: string;
  locale?: string | undefined;
  min?: number | undefined;
  max?: number | undefined;
}

function decimalFormat(locale: string) {
  const format = new Intl.NumberFormat(locale, { useGrouping: false, maximumSignificantDigits: 21 });
  const symbols = new Map<string, string>([[",", "."]]);
  for (let digit = 0; digit < 10; digit++) symbols.set(format.format(digit), String(digit));
  for (const part of format.formatToParts(-1.5)) {
    if (part.type === "decimal") symbols.set(part.value, ".");
    if (part.type === "minusSign") symbols.set(part.value, "-");
    if (part.type === "literal") symbols.set(part.value, "");
  }
  function parse(text: string): number | null {
    const ascii = Array.from(text, char => symbols.get(char) ?? char).join("");
    if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/u.test(ascii)) return null;
    const number = Number(ascii);
    return Number.isFinite(number) ? number : null;
  }
  return { format: format.format, parse };
}

function inRange(number: number | null, min: number, max: number) {
  return number !== null && Number.isFinite(number) && number >= min && number <= max;
}

/** An ungrouped decimal with a separate unit and a locale-independent form value. */
export const NumberInput = forwardRef<HTMLInputElement, NumberInputProps>(function NumberInput({
  value, onChange, unit, locale = "en", min = -Infinity, max = Infinity, name, form, className,
  "aria-describedby": describedBy, "aria-invalid": ariaInvalid, onBlur, ...input
}, ref) {
  const unitId = useId();
  const decimal = useMemo(() => decimalFormat(locale), [locale]);
  const [draft, setDraft] = useState<{ text: string; value: number | null; locale: string; min: number; max: number } | null>(null);
  if (draft && (draft.value !== value || draft.locale !== locale || draft.min !== min || draft.max !== max)) setDraft(null);
  const formatted = value === null ? "" : decimal.format(value);
  const text = draft?.text ?? formatted;
  const parsed = decimal.parse(text);
  const valid = inRange(parsed, min, max);
  const invalid = text !== "" && !valid;

  function write(text: string) {
    const parsed = decimal.parse(text);
    const next = inRange(parsed, min, max) ? parsed : null;
    setDraft({ text, value: next, locale, min, max });
    if (next !== value) onChange(next);
  }
  return <span className={cx("elea-number-input", className)}>
    <Input {...input} ref={ref} form={form} lang={locale} type="text" inputMode="decimal" value={text}
      aria-describedby={[describedBy, unitId].filter(Boolean).join(" ")} aria-invalid={invalid || ariaInvalid}
      pattern={invalid ? "(?!)" : undefined} onChange={event => write(event.currentTarget.value)}
      onBlur={event => {
        if (!invalid) setDraft(null);
        onBlur?.(event);
      }} />
    <span id={unitId}>{unit}</span>
    {name && <input type="hidden" name={name} form={form} disabled={input.disabled} value={valid ? value as number : ""} />}
  </span>;
});
