import { Demo, PropsTable } from "../components/Demo.js";
import { CopyableCode } from "../examples/code-block/CopyableCode.js";
import example from "../examples/code-block/CopyableCode.tsx?raw";

export function CodeBlockPage() {
  return (
    <>
      <h1>CodeBlock</h1>
      <p className="lead">Show source code with its indentation and line breaks. A reader can scroll the block or copy the original text.</p>
      <Demo title="Copyable HTML" code={example}>
        <div className="catalog-fill"><CopyableCode /></div>
      </Demo>
      <h2>Props</h2>
      <PropsTable rows={[
        { name: "code", type: "string", description: "The literal source displayed and copied." },
        { name: "language", type: "string", description: "Adds a language class to the code element." },
        { name: "copyLabels", type: "CodeBlockCopyLabels", description: "Adds the copy button and supplies the feedback messages." },
      ]} />
    </>
  );
}
