import { Demo, PropsTable } from "../components/Demo.js";
import { PrintAllowance } from "../examples/number-input/PrintAllowance.js";
import source from "../examples/number-input/PrintAllowance.tsx?raw";

export function NumberInputPage() {
  return <>
    <h1>NumberInput</h1>
    <p className="lead">Enter a decimal quantity with its unit visible beside the field.</p>
    <Demo title="Percentage" description="Enter 12.5 or 12,5 and leave the field. This French edition displays 12,5 and submits 12.5." code={source}>
      <div className="catalog-card-demo"><PrintAllowance /></div>
    </Demo>
    <h2>Props</h2>
    <PropsTable rows={[
      { name: "value, onChange", type: "number | null, (value: number | null) => void", description: "An empty, incomplete or out-of-range entry yields null. A nonempty invalid draft stays editable and blocks form submission." },
      { name: "unit", type: "string", description: "A suffix such as %, kg or mm. Enter percentages in percentage points." },
      { name: "locale", type: "string", defaultValue: "en", description: "Sets display digits and decimal separator. The input also accepts an ungrouped decimal with a comma or a dot." },
      { name: "min, max", type: "number", description: "Optional inclusive bounds in the displayed unit." },
      { name: "name, form", type: "string", description: "Submit the numeric value independently of the visible locale and unit." },
      { name: "id, required, disabled, readOnly, size", type: "Input props", description: "Use Field for the label, help and validation messages." },
    ]} />
  </>;
}
