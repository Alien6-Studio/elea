import { CodeBlock } from "@alien6-studio/elea-ui";

const source = `<article aria-labelledby="notebook-title">
  <h1 id="notebook-title">The glacier notebook</h1>

  <p>Field notes on the shapes that ice leaves behind.</p>
</article>`;

export function CopyableCode() {
  return (
    <CodeBlock code={source} language="html" aria-label="Article markup"
      copyLabels={{
        copy: "Copy markup",
        copied: "Markup copied.",
        selected: "Markup selected. Use your copy shortcut.",
        failed: "Select the markup and copy it manually.",
      }} />
  );
}
