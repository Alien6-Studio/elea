import "./test/dom.js";
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { Banner } from "./Banner.js";

afterEach(cleanup);

test("renders a labelled announcement with the supplied media and actions", () => {
  const ref = createRef<HTMLDivElement>();
  const { container } = render(
    <Banner ref={ref} title="Publication ready" tone="success"
      media={<img src="/cover.webp" alt="Cover" />}
      actions={<a href="/edition">Read the edition</a>}>
      The Sunday issue is online.
    </Banner>,
  );
  assert.equal(ref.current, container.firstElementChild);
  assert.match(screen.getByRole("note").textContent ?? "", /Publication ready.*Sunday issue/);
  assert.equal(screen.getByRole("img", { name: "Cover" }).getAttribute("src"), "/cover.webp");
  assert.equal(screen.getByRole("link", { name: "Read the edition" }).getAttribute("href"), "/edition");
  assert.equal(screen.queryByRole("button"), null);
});

test("returns focus to the banner when hiding or restoring it", () => {
  let dismissals = 0;
  render(
    <Banner aria-label="Maintenance" title="Publishing pauses" dismissLabel="Hide"
      restoreLabel="Show" onDismiss={() => { dismissals++; }} />,
  );
  const group = screen.getByRole("group", { name: "Maintenance" });
  const dismiss = screen.getByRole("button", { name: "Hide" });
  dismiss.focus();
  fireEvent.click(dismiss);
  assert.equal(screen.queryByRole("note"), null);
  assert.equal(document.activeElement, group);
  assert.equal(dismissals, 1);
  const restore = screen.getByRole("button", { name: "Show" });
  restore.focus();
  fireEvent.click(restore);
  assert.equal(document.activeElement, group);
  assert.match(screen.getByRole("note").textContent ?? "", /Publishing pauses/);
  assert.equal(dismissals, 1);
});
