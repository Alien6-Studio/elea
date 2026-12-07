import "./test/dom.js";
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createRef, useState } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { DateField } from "./DateField.js";
import { cycleFocus, Dialog } from "./Dialog.js";
import { Field, Input, Textarea } from "./Field.js";
import { MeasurementLog, MeasurementMap, MeasurementPlot } from "./Measurement.js";
import { MenuContent, MenuItem, MenuRoot, MenuTrigger } from "./Menu.js";
import { NumberInput } from "./NumberInput.js";
import { Pagination } from "./Pagination.js";
import { priorityProps } from "./ResponsiveImage.js";
import { SearchField } from "./SearchField.js";
import { inertProps } from "./Skeleton.js";
import { TabPanel, Tab, TabsRoot } from "./Tabs.js";
import { ToastProvider, useToast } from "./Toast.js";
import { Tooltip } from "./Tooltip.js";

afterEach(cleanup);

const dateLabels = { day: "Day", month: "Month", year: "Year", openCalendar: "Open calendar", previousMonth: "Previous month", nextMonth: "Next month" };

test("a date segment ignores modified keys, other keys and secondary buttons", () => {
  render(<DateField value="2024-02-29" onChange={() => {}} label="Date" locale="en-GB" labels={dateLabels} />);
  const day = screen.getByRole<HTMLInputElement>("textbox", { name: "Day" });
  day.focus();
  assert.equal(fireEvent.keyDown(day, { key: "ArrowUp", ctrlKey: true }), true);
  assert.equal(fireEvent.keyDown(day, { key: "a" }), true);
  assert.equal(fireEvent.mouseDown(day, { button: 1 }), true);
  assert.equal(fireEvent.mouseDown(day, { button: 0 }), false);
  assert.equal(day.value, "29");
});

test("the Tab cycle starts from the panel on Shift+Tab and gives up when focus is inside", () => {
  const panel = document.createElement("div");
  panel.tabIndex = -1;
  panel.innerHTML = "<button>One</button><button>Two</button>";
  document.body.append(panel);
  const [one, two] = Array.from(panel.querySelectorAll("button"));
  panel.focus();
  let prevented = 0;
  cycleFocus({ shiftKey: true, preventDefault: () => { prevented += 1; } }, panel);
  assert.equal(document.activeElement, two);
  assert.equal(prevented, 1);
  one?.focus();
  cycleFocus({ shiftKey: false, preventDefault: () => { prevented += 1; } }, panel);
  assert.equal(prevented, 1);
  const empty = document.createElement("div");
  empty.tabIndex = -1;
  document.body.append(empty);
  empty.focus();
  cycleFocus({ shiftKey: false, preventDefault: () => { prevented += 1; } }, empty);
  assert.equal(prevented, 2);
  panel.remove();
  empty.remove();
});

test("a motion dialog without a running fade unmounts as soon as it closes", () => {
  const dialog = (open: boolean) => <Dialog open={open} motion onClose={() => {}} title="Share" closeLabel="Close" />;
  const { rerender } = render(dialog(true));
  const backdrop = screen.getByRole("dialog").parentElement!;
  rerender(dialog(false));
  assert.equal(backdrop.isConnected, false);
});

test("a field without help or error leaves the control undescribed", () => {
  render(<Field label="Name">{props => <Input {...props} />}</Field>);
  assert.equal(screen.getByRole("textbox", { name: "Name" }).hasAttribute("aria-describedby"), false);
});

test("measurement marks without selection or caption, scales that cannot be drawn, and a log row click", () => {
  const html = renderToStaticMarkup(<MeasurementPlot min={0} max={0} format={String} label="Flat"
    lanes={[{ id: "a", label: "A", marks: [{ id: "p", at: 5 }] }]} />);
  assert.match(html, /inset-inline-start:0%/);
  assert.doesNotMatch(html, /data-selected|figcaption/);
  const chosen: string[] = [];
  render(<MeasurementLog entries={[{ id: "one", label: "First", value: "0 ms" }]} onSelect={id => chosen.push(id)} />);
  fireEvent.click(screen.getByRole("button", { name: /First/ }));
  assert.deepEqual(chosen, ["one"]);
});

test("a menu list takes ArrowUp from outside its items as a step back from the end", () => {
  render(<MenuRoot>
    <MenuTrigger>{props => <button type="button" {...props}>Actions</button>}</MenuTrigger>
    <MenuContent label="Actions">
      <MenuItem onSelect={() => {}}>One</MenuItem>
      <MenuItem onSelect={() => {}}>Two</MenuItem>
    </MenuContent>
  </MenuRoot>);
  const trigger = screen.getByRole("button", { name: "Actions" });
  fireEvent.click(trigger);
  trigger.focus();
  fireEvent.keyDown(screen.getByRole("menu"), { key: "ArrowUp" });
  assert.equal(document.activeElement, screen.getByRole("menuitem", { name: "Two" }));
});

test("a number input hands its blur to the host and ignores digits beyond what a number can hold", () => {
  const blurred: string[] = [];
  function Host() {
    const [value, setValue] = useState<number | null>(null);
    return <NumberInput aria-label="Amount" unit="kg" value={value} onChange={setValue} onBlur={event => blurred.push(event.currentTarget.value)} />;
  }
  render(<Host />);
  const input = screen.getByRole<HTMLInputElement>("textbox", { name: "Amount" });
  fireEvent.change(input, { target: { value: "9".repeat(400) } });
  assert.equal(input.getAttribute("aria-invalid"), "true");
  fireEvent.blur(input);
  assert.equal(blurred.length, 1);
});

test("a pagination summary keeps placeholders it does not know", () => {
  render(<Pagination page={1} pageCount={2} totalItems={9} pageSize={5} href={page => `#${page}`}
    labels={{ navigation: "Pages", previous: "Previous", next: "Next", page: "Page {page}", summary: "{unknown} of {total}" }} />);
  assert.ok(screen.getByText("{unknown} of 9"));
});

test("the image priority and the inert switch follow the React major", () => {
  assert.deepEqual(priorityProps("18.3.1", "high"), { fetchpriority: "high" });
  assert.deepEqual(priorityProps("19.0.0", "high"), { fetchPriority: "high" });
  assert.deepEqual(inertProps("18.3.1"), { inert: "" });
  assert.deepEqual(inertProps("19.0.0"), { inert: true });
});

test("a search field clears nothing when its text was already gone", () => {
  const ref = createRef<HTMLInputElement>();
  render(<SearchField ref={ref} label="Search" clearLabel="Clear" defaultValue="abc" />);
  ref.current!.value = "";
  let inputs = 0;
  ref.current!.addEventListener("input", () => { inputs += 1; });
  fireEvent.click(screen.getByRole("button", { name: "Clear" }));
  assert.equal(inputs, 0);
});

test("a measurement map shows its caption and an input can be marked invalid", () => {
  const map = renderToStaticMarkup(<MeasurementMap maximum={8} caption="Taps per control" cells={[{ id: "save", label: "Save", value: 4 }]} />);
  assert.match(map, /<figcaption>Taps per control<\/figcaption>/);
  render(<Input aria-label="Bad" invalid />);
  assert.ok(screen.getByRole("textbox", { name: "Bad" }).classList.contains("elea-ui-input--invalid"));
});

test("a tab outside any tab list still takes the key without moving", () => {
  render(<TabsRoot defaultValue="a"><Tab value="a">A</Tab><TabPanel value="a">Panel</TabPanel></TabsRoot>);
  const tab = screen.getByRole("tab", { name: "A" });
  tab.focus();
  assert.equal(fireEvent.keyDown(tab, { key: "ArrowRight" }), false);
  assert.equal(document.activeElement, tab);
});

test("masked inputs pass composition events to the host, and an uncontrolled textarea counter passes change", () => {
  const seen: string[] = [];
  render(<Input aria-label="Code" mask="### ###" defaultValue="" onCompositionStart={() => seen.push("start")} onCompositionEnd={() => seen.push("end")} />);
  const code = screen.getByRole("textbox", { name: "Code" });
  fireEvent.compositionStart(code);
  fireEvent.compositionEnd(code);
  assert.deepEqual(seen, ["start", "end"]);
  const changes: string[] = [];
  render(<Textarea aria-label="Note" counter={{ max: 5 }} onChange={event => changes.push(event.currentTarget.value)} />);
  fireEvent.change(screen.getByRole("textbox", { name: "Note" }), { target: { value: "abc" } });
  assert.deepEqual(changes, ["abc"]);
});

function Notifier() {
  const { toast, dismiss } = useToast();
  return <>
    <button type="button" onClick={() => { toast({ id: "a", title: "A", duration: Infinity }); toast({ id: "b", title: "B", duration: Infinity }); }}>Both</button>
    <button type="button" onClick={() => toast({ id: "b", title: "B again", duration: Infinity })}>Replace</button>
    <button type="button" onClick={() => dismiss()}>Clear</button>
  </>;
}

test("a toast replaced in place leaves the others alone, and a toast that leaves under focus releases the pause", async () => {
  render(<ToastProvider label="Notes" dismissLabel="Dismiss"><Notifier /></ToastProvider>);
  fireEvent.click(screen.getByRole("button", { name: "Both" }));
  fireEvent.click(screen.getByRole("button", { name: "Replace" }));
  const region = screen.getByRole("region", { name: "Notes" });
  assert.deepEqual(Array.from(region.querySelectorAll(".elea-toast__title"), node => node.textContent), ["A", "B again"]);
  screen.getAllByRole("button", { name: "Dismiss" })[0]!.focus();
  fireEvent.click(screen.getByRole("button", { name: "Clear" }));
  await act(async () => { await new Promise(resolve => setTimeout(resolve, 300)); });
  assert.equal(region.children.length, 0);
});

test("a tooltip uses the top layer once, and measures a wrapper whose ranges cannot be measured", () => {
  const proto = window.HTMLElement.prototype as unknown as { showPopover?: () => void };
  let shown = 0;
  proto.showPopover = () => { shown += 1; };
  try {
    const { rerender } = render(<Tooltip content="One">Label</Tooltip>);
    fireEvent.mouseEnter(screen.getByText("Label"));
    assert.equal(shown, 1);
    assert.equal(screen.getByRole("tooltip", { hidden: true }).getAttribute("popover"), "manual");
    rerender(<Tooltip content="Two">Label</Tooltip>);
    assert.equal(shown, 1);
  } finally {
    Reflect.deleteProperty(proto, "showPopover");
  }
  cleanup();
  const range = window.Range.prototype as { getBoundingClientRect?: () => DOMRect };
  const original = range.getBoundingClientRect;
  Reflect.deleteProperty(range, "getBoundingClientRect");
  try {
    render(<Tooltip content="Hint">Label</Tooltip>);
    fireEvent.mouseEnter(screen.getByText("Label"));
    assert.ok(screen.getByRole("tooltip"));
  } finally {
    if (original) range.getBoundingClientRect = original;
  }
});
