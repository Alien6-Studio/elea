import { FakeIntersectionObserver } from "./test/dom.js";
import assert from "node:assert/strict";
import { test } from "node:test";
import { eleaReveal } from "./reveal.js";

const entry = (target: Element, isIntersecting: boolean) => ({ target, isIntersecting }) as IntersectionObserverEntry;

test("an entrance waits only while an observer watches, and plays once when its element is first seen", t => {
  FakeIntersectionObserver.reset();
  Object.defineProperty(window, "IntersectionObserver", { configurable: true, value: FakeIntersectionObserver });
  t.after(() => Reflect.deleteProperty(window, "IntersectionObserver"));
  const root = document.createElement("main");
  root.innerHTML = `<p data-elea-reveal="rise">One</p><p data-elea-reveal="fade">Two</p><p>Still</p>`;
  const [first, second] = [...root.querySelectorAll("[data-elea-reveal]")] as [Element, Element];
  const stop = eleaReveal(root);
  assert.ok(root.hasAttribute("data-elea-revealing"));
  const observer = FakeIntersectionObserver.instances.at(-1)!;
  observer.callback([entry(first, true), entry(second, false)], observer as unknown as IntersectionObserver);
  assert.ok(first.hasAttribute("data-elea-seen"));
  assert.ok(!second.hasAttribute("data-elea-seen"));
  stop();
  assert.ok(!root.hasAttribute("data-elea-revealing"));
});

test("without an observer nothing waits, so every element shows in place", () => {
  const root = document.createElement("main");
  root.innerHTML = `<p data-elea-reveal="rise">One</p>`;
  eleaReveal(root)();
  assert.ok(!root.hasAttribute("data-elea-revealing"));
});
