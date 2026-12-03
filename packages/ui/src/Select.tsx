"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type ComponentPropsWithoutRef, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { cx } from "./cx.js";
import { useLabels } from "./LabelsProvider.js";
import { alignPanel, showInTopLayer } from "./panelPosition.js";

export interface SelectLabels {
  /** The action that empties a filter. */
  clear: string;
}

export interface SelectOption {
  value: string;
  label: ReactNode;
  disabled?: boolean | undefined;
  /** Options with the same group are listed together under a heading. */
  group?: string | undefined;
}

interface SelectBaseProps {
  options: readonly SelectOption[];
  /** The accessible name of the control; a visible label can reference it with `labelledBy` instead. */
  label?: string | undefined;
  labelledBy?: string | undefined;
  placeholder?: ReactNode | undefined;
  size?: "sm" | "md" | undefined;
  /**
   * `filter` draws a quiet trigger that reads the label, then what is chosen: the value, or the count of several.
   * It takes its colours from the surface around it, and the list offers a clear action once something is chosen.
   */
  presentation?: "field" | "filter" | undefined;
  /** Defaults to the `LabelsProvider` set; read only by the clear action of a filter. */
  labels?: SelectLabels | undefined;
  disabled?: boolean | undefined;
  invalid?: boolean | undefined;
  /** Hidden inputs carry the value in a form. */
  name?: string | undefined;
  id?: string | undefined;
  className?: string | undefined;
  /** Attributes passed to the trigger, for test hooks and the like. */
  triggerProps?: Record<string, unknown> | undefined;
}

export interface SingleSelectProps extends SelectBaseProps {
  multiple?: false | undefined;
  value: string | null;
  onChange: (value: string) => void;
  /** Offers the clear action to a filter; the host then empties the value. */
  onClear?: (() => void) | undefined;
}

export interface MultipleSelectProps extends SelectBaseProps {
  /** A checklist: several values at once, each option shown with a check. */
  multiple: true;
  value: readonly string[];
  onChange: (values: string[]) => void;
  /** What the trigger shows for a set of values; defaults to the labels joined, or to the count in a filter. */
  summary?: ((values: readonly string[]) => ReactNode) | undefined;
}

export type SelectProps = SingleSelectProps | MultipleSelectProps;

const ChevronIcon = () => <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>;
const CheckIcon = () => <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg>;

const valuesOf = (props: SelectProps): readonly string[] => {
  if (props.multiple) return props.value;
  return props.value === null ? [] : [props.value];
};

/** Lists the options of a group together, in the order the groups first appear; ungrouped ones form a run of their own. */
function sections(options: readonly SelectOption[]) {
  const groups = new Map<string | undefined, SelectOption[]>();
  for (const option of options) groups.set(option.group, [...(groups.get(option.group) ?? []), option]);
  let index = 0;
  return Array.from(groups, ([group, members]) => ({ group, members: members.map((option) => ({ option, index: index++ })) }));
}

const firstEnabled = (options: readonly SelectOption[]) => options.findIndex((option) => !option.disabled);

function nextEnabled(options: readonly SelectOption[], active: number, step: number): number {
  const indices = options.map((option, index) => (option.disabled ? -1 : index)).filter((index) => index >= 0);
  if (indices.length === 0) return active;
  return indices[(indices.indexOf(active) + step + indices.length) % indices.length] as number;
}

function clippingAncestors(button: HTMLElement, doc: Document, view: Window): Element[] {
  const found: Element[] = [];
  for (let parent = button.parentElement; parent && parent !== doc.body; parent = parent.parentElement) {
    if (["auto", "scroll", "hidden", "clip"].includes(view.getComputedStyle(parent).overflowY)) found.push(parent);
  }
  return found;
}

/** Combobox and MultiSelect fit their lists to the nearest clipping edges. */
export function watchList(button: HTMLElement | null, list: HTMLElement | null, setOpen: (open: boolean) => void) {
  return watchAnchoredList(button, list, setOpen, clippingAncestors);
}

function watchAnchoredList(button: HTMLElement | null, list: HTMLElement | null, setOpen: (open: boolean) => void,
  findBoundaries?: typeof clippingAncestors): (() => void) | undefined {
  const doc = button?.ownerDocument;
  const view = doc?.defaultView;
  if (!button || !list || !doc || !view) return undefined;
  const boundaries = findBoundaries?.(button, doc, view);
  if (!boundaries) showInTopLayer(list, button);
  list.style.removeProperty("--elea-list-room");
  const style = view.getComputedStyle(list);
  const maxHeight = Number.parseFloat(style.maxHeight) || Infinity;
  const gap = Number.parseFloat(style.paddingTop) || 0;
  const align = style.getPropertyValue("--elea-_select-align").trim() === "end" ? "end" : "start";
  const position = () => {
    let top = 0;
    let bottom = view.innerHeight;
    for (const boundary of boundaries ?? []) {
      const edge = boundary.getBoundingClientRect().top + boundary.clientTop;
      top = Math.max(top, edge);
      bottom = Math.min(bottom, edge + boundary.clientHeight);
    }
    const rect = button.getBoundingClientRect();
    if (!boundaries) list.style.minWidth = `${Math.min(rect.width, Math.max(0, view.innerWidth - 2 * gap))}px`;
    const above = rect.top - top - 2 * gap;
    const below = bottom - rect.bottom - 2 * gap;
    const upward = below < Math.min(maxHeight, list.scrollHeight + list.offsetHeight - list.clientHeight) && above > below;
    list.toggleAttribute("data-above", upward);
    list.style.setProperty("--elea-list-room", `${Math.max(0, upward ? above : below)}px`);
    if (!boundaries) {
      list.style.top = `${upward ? rect.top - list.offsetHeight - gap : rect.bottom + gap}px`;
      alignPanel(list, rect, align, gap);
    }
  };
  position();
  const close = (event: MouseEvent) => {
    if (!button.parentElement?.contains(event.target as Node)) setOpen(false);
  };
  // The list can outlive its scrollport visually. Dismiss it when its trigger leaves view.
  const visibility = !boundaries && view.IntersectionObserver
    ? new view.IntersectionObserver(([entry]) => { if (entry && !entry.isIntersecting) setOpen(false); })
    : undefined;
  visibility?.observe(button);
  const observer = view.ResizeObserver && new view.ResizeObserver(position);
  observer?.observe(list);
  if (!boundaries) observer?.observe(button);
  doc.addEventListener("mousedown", close);
  view.addEventListener("scroll", position, true);
  view.addEventListener("resize", position);
  return () => {
    visibility?.disconnect();
    observer?.disconnect();
    doc.removeEventListener("mousedown", close);
    view.removeEventListener("scroll", position, true);
    view.removeEventListener("resize", position);
  };
}

function pickOption(props: SelectProps, option: SelectOption, done: () => void) {
  if (props.disabled || option.disabled) return;
  if (props.multiple) {
    props.onChange(props.value.includes(option.value) ? props.value.filter((value) => value !== option.value) : [...props.value, option.value]);
    return;
  }
  props.onChange(option.value);
  done();
}

const useListLayout = typeof document === "undefined" ? useEffect : useLayoutEffect;

function useListFit(open: boolean, disabled: boolean, setOpen: (open: boolean) => void, trigger: RefObject<HTMLElement | null>, list: RefObject<HTMLElement | null>) {
  useListLayout(() => {
    if (!open) return undefined;
    if (disabled) {
      setOpen(false);
      return undefined;
    }
    return watchAnchoredList(trigger.current, list.current, setOpen);
  }, [open, disabled]);
}

export function reveal(list: HTMLElement | null, index: number, items = list) {
  const option = items?.children[index] as HTMLElement | undefined;
  if (!list || !option) return;
  scrollTo(list, option);
}

function scrollTo(list: HTMLElement, option: HTMLElement) {
  const top = option.offsetTop;
  if (top < list.scrollTop) list.scrollTop = top;
  else if (top + option.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = top + option.offsetHeight - list.clientHeight;
}

interface ListControl {
  props: SelectProps;
  open: boolean;
  active: number;
  typed: RefObject<{ text: string; at: number }>;
  /** Tab moves on to the clear action instead of closing the list. */
  keepOnTab: boolean;
  setOpen: (open: boolean) => void;
  setActive: (index: number) => void;
  openList: () => void;
  pick: (option: SelectOption) => void;
}

function keyActions({ props, open, active, keepOnTab, setOpen, setActive, openList, pick }: ListControl): Record<string, () => boolean> {
  const step = (by: number) => () => {
    if (open) setActive(nextEnabled(props.options, active, by));
    else openList();
    return true;
  };
  const whenOpen = (act: () => void) => () => {
    if (open) act();
    return open;
  };
  const choose = () => {
    const option = props.options[active];
    if (!open) openList();
    else if (option) pick(option);
    return true;
  };
  return {
    ArrowDown: step(1),
    ArrowUp: step(-1),
    Home: whenOpen(() => setActive(firstEnabled(props.options))),
    End: whenOpen(() => setActive(props.options.length - 1 - [...props.options].reverse().findIndex((option) => !option.disabled))),
    Enter: choose,
    " ": choose,
    Escape: whenOpen(() => setOpen(false)),
    Tab: () => {
      if (!keepOnTab) setOpen(false);
      return false;
    },
  };
}

function typeAhead(event: KeyboardEvent, { props, open, typed, setActive }: ListControl) {
  if (event.key.length !== 1 || event.ctrlKey || event.metaKey || event.altKey) return;
  const now = Date.now();
  typed.current = { text: now - typed.current.at < 600 ? typed.current.text + event.key : event.key, at: now };
  const needle = typed.current.text.toLowerCase();
  const index = props.options.findIndex((option) => !option.disabled && textOf(option.label).toLowerCase().startsWith(needle));
  if (index === -1) return;
  if (open) setActive(index);
  else if (!props.multiple) props.onChange((props.options[index] as SelectOption).value);
}

function handleKey(event: KeyboardEvent, control: ListControl) {
  if (control.props.disabled) return;
  if (keyActions(control)[event.key]?.()) event.preventDefault();
  else typeAhead(event, control);
}

/** What a filter reads after its label: the one value, or the count of several; nothing when empty. */
function filterOf(props: SelectProps, selected: readonly SelectOption[]): ReactNode {
  if (selected.length === 0) return null;
  if (!props.multiple || selected.length === 1) return selected[0]?.label;
  return props.summary ? props.summary(props.value) : selected.length;
}

function shownOf(props: SelectProps, selected: readonly SelectOption[], placeholder: ReactNode): ReactNode {
  if (!props.multiple) return selected[0]?.label ?? placeholder;
  if (selected.length === 0) return placeholder;
  if (props.summary) return props.summary(props.value);
  return selected.map((option, index) => <span key={option.value}>{index > 0 ? ", " : ""}{option.label}</span>);
}

interface ChoiceListProps extends ComponentPropsWithoutRef<"div"> {
  multiple?: boolean | undefined;
  listRef?: RefObject<HTMLDivElement | null>;
}

/** The trigger owns focus and identifies the active row through aria-activedescendant. */
export function ChoiceList({ multiple, listRef, ...props }: Readonly<ChoiceListProps>) {
  return <div {...props} ref={listRef} role="listbox" aria-multiselectable={multiple || undefined} />;
}

interface ChoiceRowProps {
  id: string;
  label?: string | undefined;
  disabled?: boolean | undefined;
  active: boolean;
  selected: boolean;
  multiple?: boolean | undefined;
  prefix?: ReactNode;
  onActivate: () => void;
  onPick: () => void;
  children: ReactNode;
}

export function ChoiceRow({ id, label, disabled, active, selected, multiple, prefix, onActivate, onPick, children }: Readonly<ChoiceRowProps>) {
  return <div id={id} role="option" tabIndex={-1} aria-label={label} aria-selected={selected} aria-disabled={disabled || undefined}
    className={cx("elea-ui-select__option", active && "elea-ui-select__option--active",
      selected && "elea-ui-select__option--selected", disabled && "elea-ui-select__option--disabled")}
    onMouseEnter={() => { if (!disabled) onActivate(); }}
    onMouseDown={event => event.preventDefault()} onClick={() => { if (!disabled) onPick(); }}>
    {prefix ?? (multiple && <span className={cx("elea-ui-select__check", selected && "elea-ui-select__check--on")} aria-hidden="true">{selected && <CheckIcon />}</span>)}
    <span className="elea-ui-select__label">{children}</span>
    {!multiple && selected && <span className="elea-ui-select__mark" aria-hidden="true"><CheckIcon /></span>}
  </div>;
}

const canEmpty = (props: SelectProps) => valuesOf(props).length > 0 && (props.multiple || !!props.onClear);

function emptyOf(props: SelectProps) {
  if (props.multiple) props.onChange([]);
  else props.onClear?.();
}

interface TriggerValueProps {
  filter: boolean;
  ids: readonly [string, string];
  label: ReactNode;
  chosen: ReactNode;
  shown: ReactNode;
  empty: boolean;
}

function TriggerValue({ filter, ids, label, chosen, shown, empty }: Readonly<TriggerValueProps>) {
  if (!filter) return <span className={cx("elea-ui-select__value", empty && "elea-ui-select__value--placeholder")}>{shown}</span>;
  return <span className="elea-ui-select__value">
    <span id={ids[0]} className="elea-ui-select__filter-label">{label}</span>
    {chosen != null && <span id={ids[1]} className="elea-ui-select__filter-value">{chosen}</span>}
  </span>;
}

/** Scrolls the active row into view, with its group heading when it opens the group. */
function revealActive(list: HTMLElement | null, rowId: string) {
  const row = list?.querySelector<HTMLElement>(`[id="${rowId}"]`);
  if (!list || !row) return;
  const heading = row.previousElementSibling?.classList.contains("elea-ui-select__heading");
  scrollTo(list, heading ? row.previousElementSibling as HTMLElement : row);
}

function ClearAction({ labels, onClear, onEscape, onLeave }: Readonly<{ labels: SelectLabels | undefined; onClear: () => void; onEscape: () => void; onLeave: () => void }>) {
  const { clear } = useLabels("select", labels);
  return <button type="button" className="elea-ui-select__clear" onMouseDown={event => event.preventDefault()} onClick={onClear}
    onKeyDown={event => { if (event.key === "Escape") { event.preventDefault(); onEscape(); } }} onBlur={event => { if (!event.currentTarget.closest(".elea-ui-select")?.contains(event.relatedTarget)) onLeave(); }}>{clear}</button>;
}

/**
 * A select built from a button and a listbox, so it is styled by the tokens on every platform,
 * and a checklist when `multiple`. Arrows move, Enter and Space pick, Escape closes, typing
 * jumps to the matching option; the trigger keeps the focus.
 */
export function Select(given: Readonly<SelectProps>) {
  const parts = sections(given.options);
  const props = { ...given, options: parts.flatMap((part) => part.members.map((member) => member.option)) } as SelectProps;
  const { options, label, labelledBy, placeholder, size = "md", disabled = false, invalid = false, name, id: givenId, className, triggerProps, presentation = "field" } = props;
  const filter = presentation === "filter";
  const generated = useId();
  const id = givenId ?? generated;
  const listId = `${id}-listbox`;
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const selectedValues = valuesOf(props);
  const [active, setActive] = useState(() => Math.max(0, options.findIndex((option) => selectedValues.includes(option.value))));
  const typed = useRef({ text: "", at: 0 });

  useListFit(open, disabled, setOpen, triggerRef, listRef);
  useEffect(() => revealActive(listRef.current, `${id}-option-${active}`), [open, active]);

  const openList = () => {
    if (disabled) return;
    const selected = options.findIndex((option) => selectedValues.includes(option.value));
    setActive(selected >= 0 ? selected : firstEnabled(options));
    setOpen(true);
  };

  const pick = (option: SelectOption) => pickOption(props, option, () => {
    setOpen(false);
    triggerRef.current?.focus();
  });

  const clear = () => {
    emptyOf(props);
    setOpen(false);
    triggerRef.current?.focus();
  };
  const clearable = filter && canEmpty(props);
  const control = { props, open, active, typed, keepOnTab: clearable, setOpen, setActive, openList, pick };

  const selectedOptions = options.filter((option) => selectedValues.includes(option.value));
  const chosen = filter ? filterOf(props, selectedOptions) : null;
  const labelId = `${id}-label`;
  const valueId = `${id}-value`;
  // A filter is named by what it shows, so a screen reader hears the label and then the value.
  const ownName = filter && !labelledBy;
  const names = [labelId, chosen == null ? "" : valueId].join(" ").trim();

  const choicesProps = { id: listId, "aria-label": label, "aria-labelledby": labelledBy, multiple: props.multiple };
  const items = <>
        {parts.map(({ group, members }) => {
          const rows = members.map(({ option, index }) => <ChoiceRow key={option.value} id={`${id}-option-${index}`}
            active={index === active} selected={selectedValues.includes(option.value)} disabled={option.disabled}
            multiple={props.multiple} onActivate={() => setActive(index)} onPick={() => pick(option)}>
            {option.label}
          </ChoiceRow>);
          if (group === undefined) return rows;
          const headingId = `${id}-group-${members[0]?.index}`;
          return <div key={headingId} role="group" aria-labelledby={headingId}>
            <div id={headingId} className="elea-ui-select__heading">{group}</div>
            {rows}
          </div>;
        })}
  </>;
  const choices = <ChoiceList {...choicesProps}>{items}</ChoiceList>;
  const listClass = "elea-ui-select__list elea-ui-select__list--floating";
  const list = <ChoiceList {...choicesProps} listRef={listRef} className={listClass}>{items}</ChoiceList>;
  const clearAction = clearable && <ClearAction labels={props.labels} onClear={clear}
    onEscape={() => { setOpen(false); triggerRef.current?.focus(); }} onLeave={() => setOpen(false)} />;

  return (
    <div className={cx("elea-ui-select", `elea-ui-select--${size}`, filter && "elea-ui-select--filter", open && "elea-ui-select--open", className)}>
      <button
        ref={triggerRef}
        type="button"
        id={id}
        className={cx("elea-ui-select__trigger", invalid && "elea-ui-select__trigger--invalid")}
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={ownName ? undefined : label}
        aria-labelledby={ownName ? names : labelledBy}
        aria-invalid={invalid || undefined}
        aria-activedescendant={open && options[active] ? `${id}-option-${active}` : undefined}
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={(event) => handleKey(event, control)}
        {...triggerProps}
      >
        <TriggerValue filter={filter} ids={[labelId, valueId]} label={label ?? placeholder} chosen={chosen}
          shown={shownOf(props, selectedOptions, placeholder)} empty={selectedOptions.length === 0} />
        <span className="elea-ui-select__chevron"><ChevronIcon /></span>
      </button>
      {open && (filter ? <div ref={listRef} className={listClass}>{choices}{clearAction}</div> : list)}
      {name && selectedValues.map((value) => <input key={value} type="hidden" name={name} value={value} disabled={disabled} />)}
    </div>
  );
}

function textOf(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (node && typeof node === "object" && "props" in node) return textOf((node as { props: { children?: ReactNode } }).props.children);
  return "";
}
