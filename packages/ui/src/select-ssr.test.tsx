import assert from "node:assert/strict";
import { test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { Select } from "./Select.js";

// No DOM is set up here: the module loads the way it does on a server, where layout effects do not run.
test("Select renders on a server without a document", () => {
  assert.equal(typeof document, "undefined");
  const markup = renderToStaticMarkup(<Select label="Pick" options={[{ value: "a", label: "Alpha" }]} value="a" onChange={() => {}} name="pick" />);
  assert.match(markup, /Alpha/);
  assert.match(markup, /type="hidden" name="pick" value="a"/);
});
