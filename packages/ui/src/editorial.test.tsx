import { FakeIntersectionObserver } from "./test/dom.js";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { afterEach, test } from "node:test";
import { cleanup, render, screen } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { EditorialFilm, EditorialPage, EditorialSection } from "./Editorial.js";

afterEach(cleanup);

test("an edition has a still, semantic server rendering", () => {
  const page = renderToStaticMarkup(<EditorialPage edition="impressions">
    <EditorialSection kind="opening"><h1>Flight record</h1></EditorialSection>
    <EditorialSection kind="chapter"><p>Discovery</p></EditorialSection>
    <EditorialSection kind="credits">NASA</EditorialSection>
    <EditorialFilm label="One turn" src="/cycle.mp4" poster="/still.webp" />
  </EditorialPage>);
  for (const mark of ['<article data-elea-edition="impressions"', '<header data-elea-section="opening"',
    '<section data-elea-section="chapter"', '<footer data-elea-section="credits"', 'controls=""', 'poster="/still.webp"']) {
    assert.ok(page.includes(mark), mark);
  }
  assert.doesNotMatch(page, /autoplay|data-elea-ambient/i);
});

test("ambient film honours reduced motion, pauses on exit and leaves replay to the reader", t => {
  FakeIntersectionObserver.reset();
  const preference = new window.EventTarget() as MediaQueryList;
  let reduce = true;
  Object.defineProperty(preference, "matches", { get: () => reduce });
  Object.defineProperty(window, "matchMedia", { configurable: true, value: () => preference });
  Object.defineProperty(window, "IntersectionObserver", { configurable: true, value: FakeIntersectionObserver });
  t.after(() => {
    Reflect.deleteProperty(window, "IntersectionObserver");
    Reflect.deleteProperty(window, "matchMedia");
  });
  const result = render(<EditorialFilm ambient label="One turn" src="/film.mp4" poster="/still.webp" />);
  const video = screen.getByLabelText("One turn") as HTMLVideoElement;
  const observer = FakeIntersectionObserver.instances.at(-1)!;
  let playing = false;
  const play = t.mock.method(video, "play", () => { playing = true; return Promise.resolve(); });
  const pause = t.mock.method(video, "pause", () => { playing = false; });
  Object.defineProperty(video, "paused", { get: () => !playing });
  const bounds = video.getBoundingClientRect();
  const position = (ratio: number) => observer.callback(
    [{ target: video, isIntersecting: ratio > 0, intersectionRatio: ratio, time: 0, rootBounds: null,
      boundingClientRect: bounds, intersectionRect: bounds, isVisible: ratio > 0 } as IntersectionObserverEntry],
    observer as unknown as IntersectionObserver);
  position(1);
  assert.equal(play.mock.callCount(), 0);
  reduce = false;
  position(0.25);
  assert.equal(play.mock.callCount(), 0);
  position(0.9);
  assert.equal(play.mock.callCount(), 1);
  reduce = true;
  preference.dispatchEvent(new window.Event("change"));
  assert.equal(pause.mock.callCount(), 1);
  reduce = false;
  playing = true;
  position(0);
  position(1);
  assert.equal(pause.mock.callCount(), 2);
  assert.equal(play.mock.callCount(), 1);
  result.unmount();
  assert.ok(observer.disconnected);
});

test("an edition's links take the colour of their copy, its buttons keep their own", () => {
  const sheet = ["button", "editorial"].map((name) => readFileSync(new URL(`css/${name}.css`, import.meta.url), "utf8")).join("");
  const { container } = render(<>
    <style>{sheet}</style>
    <article data-elea-edition="impressions" style={{ color: "rgb(24, 24, 23)" }}>
      <a href="#a">Plain</a>
      <a className="elea-button elea-button--primary" href="#b">Book</a>
    </article>
  </>);
  container.style.setProperty("--elea-color-action-primary", "#2f6a3a");
  container.style.setProperty("--elea-color-action-primary-text", "#ffffff");
  assert.equal(getComputedStyle(screen.getByRole("link", { name: "Plain" })).color, "rgb(24, 24, 23)");
  assert.equal(getComputedStyle(screen.getByRole("link", { name: "Book" })).color, "rgb(255, 255, 255)");
});
