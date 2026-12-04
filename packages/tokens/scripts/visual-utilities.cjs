// Tailwind's CLI emits a standalone sheet. Inline the selected PNGs so moving that
// sheet never changes the meaning of its URLs. No Node code reaches the browser.
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const rules = require("./rules.json");

module.exports = function visualUtilities({ addUtilities, matchUtilities }) {
  const values = {};
  const staticRules = {};
  for (const [name, rule] of Object.entries(rules)) {
    if (rule["background-image"]?.startsWith("url(")) {
      const id = name.slice("gradient-".length);
      values[id] = id;
    } else {
      staticRules["." + name] = rule;
    }
  }
  addUtilities(staticRules);
  matchUtilities({
    gradient(id) {
      if (!Object.hasOwn(values, id)) return {};
      const png = readFileSync(join(__dirname, "fields", id + ".png"));
      return { ...rules["gradient-" + id], "background-image": "url(data:image/png;base64," + png.toString("base64") + ")" };
    },
  }, { values });
};
