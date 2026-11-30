"use client";

import { forwardRef, useId, useMemo, useRef, useState, type AriaAttributes, type KeyboardEvent } from "react";
import { cx } from "./cx.js";
import { useLabels } from "./LabelsProvider.js";

type Segment = "hour" | "minute" | "period";
type Period = "am" | "pm";
interface Draft { hour: string; minute: string; period: Period }

export interface TimeFieldLabels {
  hour: string;
  minute: string;
  period: string;
  am: string;
  pm: string;
}

export interface TimeFieldProps extends Pick<AriaAttributes, "aria-describedby" | "aria-invalid"> {
  /** A 24-hour `HH:mm` time, whatever the clock shown, or null while incomplete or empty. */
  value: string | null;
  onChange: (time: string | null) => void;
  /** Sets the 12 or 24-hour clock, the order of the segments and the digits. */
  locale: string;
  /** Names the group of segments. */
  label: string;
  /** Earliest and latest accepted `HH:mm` time. */
  min?: string | undefined;
  max?: string | undefined;
  /** Minutes between accepted times, from the top of the hour; 1 by default. */
  step?: number | undefined;
  /** Defaults to the `LabelsProvider` set. */
  labels?: TimeFieldLabels | undefined;
  /** Label target and ref both reach the first segment. */
  id?: string | undefined;
  /** Submit the `HH:mm` value, irrespective of the clock shown. */
  name?: string | undefined;
  required?: boolean | undefined;
  disabled?: boolean | undefined;
  className?: string | undefined;
}

const pad = (number: number) => String(number).padStart(2, "0");

/** Joins a `DateField` date and a `TimeField` time into one local `YYYY-MM-DDTHH:mm` value; null unless both are set. */
export function joinDateTime(date: string | null, time: string | null): string | null {
  return date && time ? `${date}T${time}` : null;
}

/** Splits a local `YYYY-MM-DDTHH:mm` value into the date and the time each field takes. */
export function splitDateTime(value: string | null): { date: string | null; time: string | null } {
  const [date, time] = value?.split("T") ?? [];
  return { date: date || null, time: time?.slice(0, 5) || null };
}

function toDraft(value: string | null, twelve: boolean): Draft {
  if (!value) return { hour: "", minute: "", period: "am" };
  const hours = Number(value.slice(0, 2));
  const hour = twelve ? (hours + 11) % 12 + 1 : hours;
  return { hour: pad(hour), minute: value.slice(3, 5), period: hours < 12 ? "am" : "pm" };
}

function readDraft({ hour, minute, period }: Draft, twelve: boolean, step: number, min?: string, max?: string): string | null {
  if (hour.length !== 2 || minute.length !== 2) return null;
  const hours = Number(hour);
  const minutes = Number(minute);
  if (twelve ? hours < 1 || hours > 12 : hours > 23) return null;
  if (minutes > 59 || minutes % step !== 0) return null;
  const afternoon = period === "pm" ? 12 : 0;
  const time = `${pad(twelve ? hours % 12 + afternoon : hours)}:${minute}`;
  return (min && time < min) || (max && time > max) ? null : time;
}

function clockOf(locale: string) {
  const formatter = new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit" });
  const { hourCycle, numberingSystem } = formatter.resolvedOptions();
  const twelve = hourCycle === "h11" || hourCycle === "h12";
  const parts = formatter.formatToParts(0);
  const names: Record<string, Segment> = { hour: "hour", minute: "minute", dayPeriod: "period" };
  const order = parts.flatMap(({ type }): Segment[] => names[type] ? [names[type]] : []);
  const separator = parts.find(part => part.type === "literal")?.value ?? ":";
  const number = new Intl.NumberFormat(locale, { useGrouping: false, numberingSystem });
  const digits = Array.from({ length: 10 }, (_, index) => number.format(index));
  const ascii = (text: string) => Array.from(text, char => digits.includes(char) ? String(digits.indexOf(char)) : char).join("");
  return { twelve, order: twelve && !order.includes("period") ? [...order, "period" as const] : order, separator, digits, ascii };
}

function stepped(draft: Draft, part: "hour" | "minute", direction: number, twelve: boolean, step: number): Draft {
  if (part === "minute") {
    const total = Number(draft.minute || 0) + direction * step;
    return { ...draft, minute: pad(Math.min(59 - (59 % step), Math.max(0, total - (total % step)))) };
  }
  const [low, high] = twelve ? [1, 12] : [0, 23];
  const hour = Number(draft.hour || (direction > 0 ? low - 1 : high + 1)) + direction;
  if (hour > high) return { ...draft, hour: pad(low) };
  return { ...draft, hour: pad(hour < low ? high : hour) };
}

/** Localized hour and minute segments backed by one controlled `HH:mm` value. */
export const TimeField = forwardRef<HTMLInputElement, TimeFieldProps>(function TimeField({
  value, onChange, locale, label, min, max, step = 1, labels: own, id, name, required, disabled, className,
  "aria-describedby": description, "aria-invalid": invalid,
}, ref) {
  const labels = useLabels("timeField", own);
  const generated = useId();
  const controlId = id ?? generated;
  const { twelve, order, separator, digits, ascii } = useMemo(() => clockOf(locale), [locale]);
  const group = useRef<HTMLFieldSetElement>(null);
  // Only incomplete input lives here. A host-selected time always replaces a previous draft.
  const [partial, setPartial] = useState<Draft | null>(null);
  if (partial && value !== null) setPartial(null);
  const draft = value === null && partial ? partial : toDraft(value, twelve);
  const populated = Boolean(draft.hour || draft.minute);
  const time = readDraft(draft, twelve, step, min, max);
  const invalidTime = populated && !time;
  const invalidComplete = invalidTime && draft.hour.length === 2 && draft.minute.length === 2;

  function write(next: Draft) {
    const valid = readDraft(next, twelve, step, min, max);
    setPartial(valid ? null : next);
    if (value !== valid) onChange(valid);
  }

  function move(part: Segment, direction: number) {
    const target = order[order.indexOf(part) + direction];
    const input = target && group.current?.querySelector<HTMLElement>(`[data-segment="${target}"]`);
    input?.focus();
    return Boolean(input);
  }

  function navigate(event: KeyboardEvent<HTMLInputElement>, part: "hour" | "minute") {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const input = event.currentTarget;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      const forward = (event.key === "ArrowRight") !== (getComputedStyle(input).direction === "rtl");
      const atEdge = forward ? input.selectionEnd === input.value.length : input.selectionStart === 0;
      if (atEdge && move(part, forward ? 1 : -1)) event.preventDefault();
      return;
    }
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
    event.preventDefault();
    const next = stepped(draft, part, event.key === "ArrowUp" ? 1 : -1, twelve, step);
    if (time && !readDraft(next, twelve, step, min, max)) return;
    write(next);
    input.select();
  }

  return (
    <fieldset ref={group} aria-label={label} lang={locale} className={cx("elea-time-field", className)}>
      <div className={cx("elea-time-field__control", "elea-ui-input", Boolean(invalidComplete || invalid === true || invalid === "true") && "elea-ui-input--invalid")}>
        <div className="elea-time-field__segments">
          {order.map((part, index) => {
            const first = index === 0;
            const lead = index > 0 && part !== "period" && order[index - 1] !== "period";
            const common = { "data-segment": part, "aria-label": labels[part], "aria-describedby": description, "aria-invalid": invalid || invalidComplete || undefined, disabled };
            const idFor = first ? controlId : `${controlId}-${part}`;
            return (
              <span key={part} className="elea-time-field__part">
                {lead && <span aria-hidden="true" className="elea-time-field__separator">{separator}</span>}
                {part === "period" ? (
                  <select {...common} id={idFor} value={draft.period} onChange={event => write({ ...draft, period: event.target.value as Period })}>
                    <option value="am">{labels.am}</option>
                    <option value="pm">{labels.pm}</option>
                  </select>
                ) : (
                  <input {...common} id={idFor} ref={first ? ref : undefined} inputMode="numeric" autoComplete="off" required={required}
                    pattern={invalidTime ? "(?!)" : undefined} placeholder="––"
                    value={Array.from(draft[part], digit => digits[Number(digit)]).join("")}
                    onFocus={event => event.currentTarget.select()}
                    onMouseDown={event => {
                      if (event.button !== 0) return;
                      // WebKit places a caret after click, overriding a segment selected only on focus.
                      event.preventDefault();
                      event.currentTarget.focus();
                      event.currentTarget.select();
                    }}
                    onKeyDown={event => navigate(event, part)}
                    onBlur={event => {
                      const text = ascii(event.currentTarget.value);
                      if (text.length === 1) write({ ...draft, [part]: pad(Number(text)) });
                    }}
                    onChange={event => {
                      const text = ascii(event.target.value);
                      if (/\D/u.test(text) || text.length > 2) return;
                      write({ ...draft, [part]: text });
                      if (text.length === 2) move(part, 1);
                    }} />
                )}
              </span>
            );
          })}
        </div>
      </div>
      {name && <input type="hidden" name={name} value={time ?? ""} disabled={disabled} />}
    </fieldset>
  );
});
