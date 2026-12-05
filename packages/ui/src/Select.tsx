"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type ComponentPropsWithoutRef, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { cx } from "./cx.js";
import { englishSelectLabels } from "./labels.js";
import { useLabels } from "./LabelsProvider.js";
import { alignPanel, showInTopLayer } from "./panelPosition.js";

export interface SelectLabels {
  /** The action that empties a filter. */
  clear: string;
  selectAll?: string | undefined;
  unselectAll?: string | undefined;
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
  /** Size the floating list to its content (default) or to the trigger. */
  listWidth?: "content" | "trigger" | undefined;
  /** Override action labels from the LabelsProvider. */
  labels?: Partial<SelectLabels> | undefined;
  disabled?: boolean | undefined;
  invalid?: boolean | undefined;
  /** Hidden inputs carry the value in a form. */
  name?: string | undefined;
  id?: string | undefined;
  className?: string | undefined;
  /** Replace the visible trigger contents. Supply label or labelledBy for its accessible name. */
  triggerContent?: ReactNode;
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
  /** Offer a first row that toggles every enabled option. */
  selectAll?: boolean | undefined;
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
function sections(options: readonly SelectOption[], first?: SelectOption) {
  const groups = new Map<string | undefined, SelectOption[]>();
  for (const option of options) {
    const group = groups.get(option.group);
    if (group) group.push(option);
    else groups.set(option.group, [option]);
  }
  const runs = [...groups];
  if (first) runs.unshift([undefined, [first]]);
  let index = 0;
  return runs.map(([group, members]) => ({ group, members: members.map(option => ({ option, index: index++ })) }));
}

const firstEnabled = (options: readonly SelectOption[]) => options.findIndex((option) => !option.disabled);

function nextEnabled(options: readonly SelectOption[], active: number, step: number): number {
  const indices = options.map((option, index) => (option.disabled ? -1 : index)).filter((index) => index >= 0);
  if (indices.length === 0) return active;
  return indices[(indices.indexOf(active) + step + indices.length) % indices.length] as number;
}

function openingRow(rows: readonly SelectOption[], selectedValues: readonly string[], bulk: boolean) {
  if (bulk) return firstEnabled(rows);
  const selected = rows.findIndex(option => !option.disabled && selectedValues.includes(option.value));
  return selected < 0 ? firstEnabled(rows) : selected;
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
    if (!boundaries) {
      if (rect.top > bottom || rect.bottom < top || rect.left > view.innerWidth || rect.right < 0) {
        setOpen(false);
        return;
      }
      list.style.minWidth = `${Math.min(rect.width, Math.max(0, view.innerWidth - 2 * gap))}px`;
      list.style.setProperty("--elea-select-trigger-width", list.style.minWidth);
    }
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

function pickOption(props: SelectProps, option: SelectOption, bulk: ReturnType<typeof bulkSelection>, done: () => void) {
  if (props.disabled || option.disabled) return;
  if (option === bulk?.option) {
    bulk.toggle();
    return;
  }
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
  rows: readonly SelectOption[];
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

function keyActions({ rows, open, active, keepOnTab, setOpen, setActive, openList, pick }: ListControl): Record<string, () => boolean> {
  const step = (by: number) => () => {
    if (open) setActive(nextEnabled(rows, active, by));
    else openList();
    return true;
  };
  const whenOpen = (act: () => void) => () => {
    if (open) act();
    return open;
  };
  const choose = () => {
    const option = rows[active];
    if (!open) openList();
    else if (option) pick(option);
    return true;
  };
  return {
    ArrowDown: step(1),
    ArrowUp: step(-1),
    Home: whenOpen(() => setActive(firstEnabled(rows))),
    End: whenOpen(() => setActive(rows.length - 1 - [...rows].reverse().findIndex((option) => !option.disabled))),
    Enter: choose,
    " ": choose,
    Escape: whenOpen(() => setOpen(false)),
    Tab: () => {
      if (!keepOnTab) setOpen(false);
      return false;
    },
  };
}

function typeAhead(event: KeyboardEvent, { props, rows, open, typed, setActive }: ListControl) {
  if (event.key.length !== 1 || event.ctrlKey || event.metaKey || event.altKey) return;
  const now = Date.now();
  typed.current = { text: now - typed.current.at < 600 ? typed.current.text + event.key : event.key, at: now };
  const needle = typed.current.text.toLowerCase();
  const index = rows.findIndex((option) => !option.disabled && textOf(option.label).toLowerCase().startsWith(needle));
  if (index === -1) return;
  if (open) setActive(index);
  else if (!props.multiple) props.onChange((rows[index] as SelectOption).value);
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

function ClearAction({ clear, onClear, onEscape, onLeave }: Readonly<{ clear: string; onClear: () => void; onEscape: () => void; onLeave: () => void }>) {
  return <button type="button" className="elea-ui-select__clear" onMouseDown={event => event.preventDefault()} onClick={onClear}
    onKeyDown={event => { if (event.key === "Escape") { event.preventDefault(); onEscape(); } }} onBlur={event => { if (!event.currentTarget.closest(".elea-ui-select")?.contains(event.relatedTarget)) onLeave(); }}>{clear}</button>;
}

function triggerName(props: SelectProps, labelId: string, valueId: string, chosen: ReactNode) {
  if (props.presentation === "filter" && props.triggerContent == null && !props.labelledBy) {
    // Include the visible count or value in the filter's accessible name.
    return { "aria-labelledby": chosen == null ? labelId : `${labelId} ${valueId}` };
  }
  return { "aria-label": props.label, "aria-labelledby": props.labelledBy };
}

function bulkSelection(props: SelectProps, labels: SelectLabels) {
  if (!props.multiple || !props.selectAll) return undefined;
  const enabled = new Set(props.options.filter(option => !option.disabled).map(option => option.value));
  const selected = new Set(props.value);
  const all = enabled.size > 0 && [...enabled].every(value => selected.has(value));
  const action = all ? "unselectAll" : "selectAll";
  const option: SelectOption = { value: "", label: labels[action] ?? englishSelectLabels[action], disabled: enabled.size === 0 };
  const toggle = () => {
    const next = all ? props.value.filter(value => !enabled.has(value)) : [...new Set([...props.value, ...enabled])];
    props.onChange(next);
  };
  return { option, all, toggle };
}

/**
 * A select built from a button and a listbox, so it is styled by the tokens on every platform,
 * and a checklist when `multiple`. Arrows move, Enter and Space pick, Escape closes, typing
 * jumps to the matching option; the trigger keeps the focus.
 */
export function Select(props: Readonly<SelectProps>) {
  const { label, labelledBy, placeholder, size = "md", disabled = false, invalid = false, name, id: givenId, className, triggerProps, presentation = "field" } = props;
  const labels = useLabels("select", props.labels, englishSelectLabels);
  const bulk = bulkSelection(props, labels);
  const parts = sections(props.options, bulk?.option);
  const rows = parts.flatMap(part => part.members.map(member => member.option));
  const filter = presentation === "filter";
  const generated = useId();
  const id = givenId ?? generated;
  const listId = `${id}-listbox`;
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const selectedValues = valuesOf(props);
  const [active, setActive] = useState(0);
  const typed = useRef({ text: "", at: 0 });

  useListFit(open, disabled, setOpen, triggerRef, listRef);
  useEffect(() => revealActive(listRef.current, `${id}-option-${active}`), [open, active]);

  const openList = () => {
    if (disabled) return;
    setActive(openingRow(rows, selectedValues, Boolean(bulk)));
    setOpen(true);
  };

  const closeList = () => {
    setOpen(false);
    triggerRef.current?.focus();
  };
  const pick = (option: SelectOption) => pickOption(props, option, bulk, closeList);

  const clear = () => {
    emptyOf(props);
    closeList();
  };
  const clearable = filter && canEmpty(props);
  const control = { props, rows, open, active, typed, keepOnTab: clearable, setOpen, setActive, openList, pick };

  const selectedOptions = rows.filter(option => option !== bulk?.option && selectedValues.includes(option.value));
  const chosen = filter ? filterOf(props, selectedOptions) : null;
  const labelId = `${id}-label`;
  const valueId = `${id}-value`;
  const choicesProps = { id: listId, "aria-label": label, "aria-labelledby": labelledBy, multiple: props.multiple };
  const items = <>
        {parts.map(({ group, members }) => {
          const membersRows = members.map(({ option, index }) => <ChoiceRow key={option.value} id={`${id}-option-${index}`}
            active={index === active} selected={option === bulk?.option ? bulk.all : selectedValues.includes(option.value)} disabled={option.disabled}
            multiple={props.multiple} onActivate={() => setActive(index)} onPick={() => pick(option)}>
            {option.label}
          </ChoiceRow>);
          if (group === undefined) return membersRows;
          const headingId = `${id}-group-${members[0]?.index}`;
          return <div key={headingId} role="group" aria-labelledby={headingId}>
            <div id={headingId} className="elea-ui-select__heading">{group}</div>
            {membersRows}
          </div>;
        })}
  </>;
  const listClass = "elea-ui-select__list elea-ui-select__list--floating";
  const listStyle = props.listWidth === "trigger" ? { width: "var(--elea-select-trigger-width)" } : undefined;
  const floating = { className: listClass, style: listStyle };
  const list = <ChoiceList {...choicesProps} {...(filter ? {} : { ...floating, listRef })}>{items}</ChoiceList>;
  const clearAction = clearable && <ClearAction clear={labels.clear} onClear={clear}
    onEscape={closeList} onLeave={() => setOpen(false)} />;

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
        {...triggerName(props, labelId, valueId, chosen)}
        aria-invalid={invalid || undefined}
        aria-activedescendant={open && rows[active] ? `${id}-option-${active}` : undefined}
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={(event) => handleKey(event, control)}
        {...triggerProps}
      >
        {props.triggerContent ?? <><TriggerValue filter={filter} ids={[labelId, valueId]} label={label ?? placeholder} chosen={chosen}
          shown={shownOf(props, selectedOptions, placeholder)} empty={selectedOptions.length === 0} />
        <span className="elea-ui-select__chevron"><ChevronIcon /></span></>}
      </button>
      {open && (filter ? <div ref={listRef} {...floating}>{list}{clearAction}</div> : list)}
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
