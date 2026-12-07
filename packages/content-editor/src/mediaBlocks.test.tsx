import "./test/dom.js";
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { en, type EleaBlock } from "@alien6-studio/elea-content";
import { AttachmentBlock } from "./blocks/AttachmentBlock.js";
import { VideoBlock } from "./blocks/VideoBlock.js";
import { ContentProvider } from "./provider.js";

afterEach(cleanup);

const noop = () => {};
const video = (data: Record<string, unknown>): EleaBlock => ({ id: "v", type: "video", data });
const attachment = (data: Record<string, unknown>): EleaBlock => ({ id: "a", type: "attachment", data });

test("a video without a caption shows an empty caption field, which an edit fills", () => {
  const updates: unknown[] = [];
  render(<VideoBlock block={video({ url: "https://example.org/v.mp4" })} onUpdate={(data) => updates.push(data)} onFocus={noop} />);
  const caption = screen.getByLabelText(en.video.captionPlaceholder) as HTMLInputElement;
  assert.equal(caption.value, "");
  fireEvent.change(caption, { target: { value: "Clip" } });
  assert.deepEqual(updates, [{ url: "https://example.org/v.mp4", caption: "Clip" }]);
});

test("a host bundle without the video removal label still gets the default one", () => {
  const messages = { ...en, video: { ...en.video, remove: undefined } } as never;
  render(<ContentProvider messages={messages}><VideoBlock block={video({ url: "https://example.org/v.mp4" })} onUpdate={noop} onFocus={noop} /></ContentProvider>);
  assert.ok(screen.getByRole("button", { name: en.video.remove }));
});

test("closing the address form when the block has lost its button leaves focus alone", async () => {
  render(<VideoBlock block={video({})} onUpdate={noop} onFocus={noop} />);
  fireEvent.change(screen.getByLabelText(en.video.urlPlaceholder), { target: { value: "https://example.org/v.mp4" } });
  fireEvent.keyDown(screen.getByLabelText(en.video.urlPlaceholder), { key: "Enter" });
  await act(async () => { await new Promise((resolve) => setTimeout(resolve, 20)); });
  assert.ok(screen.getByLabelText(en.video.urlPlaceholder));
});

test("an attachment shows its card from whichever reference it holds, and the picker when it holds none", () => {
  const picker = () => <p>picker</p>;
  const cases: [Record<string, unknown>, string][] = [
    [{ resourceId: "r1" }, en.blockTypes.attachment],
    [{ file: { id: "f1", url: "" } }, en.blockTypes.attachment],
    [{ file: { id: "", url: "/f.pdf" } }, "/f.pdf"],
    [{ url: "/u.pdf" }, "/u.pdf"],
    [{ title: "Report" }, "Report"],
  ];
  for (const [data, label] of cases) {
    const { container, unmount } = render(<ContentProvider renderAttachmentPicker={picker}><AttachmentBlock block={attachment(data)} onUpdate={noop} onFocus={noop} context={{}} /></ContentProvider>);
    assert.equal(container.querySelector(".elea-attachment__title")?.textContent, label, JSON.stringify(data));
    unmount();
  }
  render(<ContentProvider renderAttachmentPicker={picker}><AttachmentBlock block={attachment({})} onUpdate={noop} onFocus={noop} context={{}} /></ContentProvider>);
  assert.ok(screen.getByText("picker"));
});

test("an attachment picked with a file keeps the file, and one picked without drops the old file", () => {
  const updates: Record<string, unknown>[] = [];
  let select: ((value: { id: string; title: string; file?: { url: string; id: string } }) => void) | undefined;
  const picker = (props: { onSelect: typeof select }) => { select = props.onSelect; return <p>picker</p>; };
  render(<ContentProvider renderAttachmentPicker={picker as never}><AttachmentBlock block={attachment({ file: { url: "/old", id: "o" } })} onUpdate={(data) => updates.push(data as Record<string, unknown>)} onFocus={noop} context={{}} /></ContentProvider>);
  fireEvent.click(screen.getByRole("button", { name: en.attachment.replace }));
  act(() => select!({ id: "n", title: "New", file: { url: "/new", id: "n" } }));
  assert.deepEqual(updates[0]?.file, { url: "/new", id: "n" });
  fireEvent.click(screen.getByRole("button", { name: en.attachment.replace }));
  act(() => select!({ id: "m", title: "Other" }));
  assert.equal("file" in updates[1]!, false);
});

test("a host bundle without the attachment replace label still gets the default one", () => {
  const messages = { ...en, attachment: { ...en.attachment, replace: undefined } } as never;
  render(<ContentProvider messages={messages}><AttachmentBlock block={attachment({ title: "Report" })} onUpdate={noop} onFocus={noop} context={{}} /></ContentProvider>);
  assert.ok(screen.getByRole("button", { name: en.attachment.replace }));
});

test("leaving the address form with Escape gives focus back to the change button", async () => {
  render(<VideoBlock block={video({ url: "https://example.org/v.mp4" })} onUpdate={noop} onFocus={noop} />);
  fireEvent.click(screen.getByRole("button", { name: en.video.changeUrl }));
  fireEvent.keyDown(screen.getByLabelText(en.video.urlPlaceholder), { key: "Escape" });
  await act(async () => { await new Promise((resolve) => setTimeout(resolve, 20)); });
  assert.equal(document.activeElement, screen.getByRole("button", { name: en.video.changeUrl }));
});

test("cancelling the replacement of an attachment closes its picker", () => {
  const picker = () => <p>picker</p>;
  render(<ContentProvider renderAttachmentPicker={picker as never}><AttachmentBlock block={attachment({ title: "Report", url: "/r.pdf" })} onUpdate={noop} onFocus={noop} context={{}} /></ContentProvider>);
  fireEvent.click(screen.getByRole("button", { name: en.attachment.replace }));
  assert.ok(screen.getByText("picker"));
  fireEvent.click(screen.getByRole("button", { name: en.editor.linkCancel }));
  assert.equal(screen.queryByText("picker"), null);
});
