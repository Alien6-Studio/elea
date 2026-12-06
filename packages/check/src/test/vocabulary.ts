// A small ELEA vocabulary for tests, read from sources the way the build reads the packages.
import { collectVocabulary } from "../vocabulary.js";

export const vocabulary = collectVocabulary([
  {
    path: "ui/grid.css",
    text: `.elea-grid { display: grid } .elea-card__title { margin: 0 }
[data-elea-ground="paper"], [data-elea-ground="ink"] { color: var(--elea-color-text) }
[data-elea-stage] { aspect-ratio: var(--elea-stage-ratio) }
[data-elea-reveal]:not([data-elea-reveal="none"]) { opacity: 0 }
[data-elea-size^="w"] { inline-size: auto }
[data-elea-tone~="quiet"] { opacity: .8 }`,
  },
  {
    path: "ui/reveal.ts",
    text: `el.dataset.eleaState = "open"; el.setAttribute("data-elea-ready", ""); const c = \`elea-col-\${n}\`;
const s = { "data-elea-key": 1 }; html = \`<i data-elea-index="\${i}">\`; style.setProperty(\`--elea-span-\${n}\`, "1"); const x = "elea-ui";`,
  },
  { path: "tokens/tokens.css", text: ":root { --elea-color-text: #111; --elea-space-: 0 }" },
]);
