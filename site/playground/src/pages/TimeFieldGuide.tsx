import { Demo, PropsTable } from "../components/Demo.js";
import { Appointment } from "../examples/time-field/Appointment.js";
import source from "../examples/time-field/Appointment.tsx?raw";

export function TimeFieldPage() {
  return (
    <>
      <h1>TimeField</h1>
      <p className="lead">Type an hour and a minute in the clock of the locale, 12 or 24 hours. Arrow keys step them, within the range you allow.</p>
      <Demo title="Book an appointment" description={<>A <code>DateField</code> and a <code>TimeField</code> side by side. <code>joinDateTime</code> and <code>splitDateTime</code> hold both as one local <code>YYYY-MM-DDTHH:mm</code> value.</>} code={source}>
        <div className="catalog-stack catalog-card-demo">
          <Appointment />
        </div>
      </Demo>
      <h2>Props</h2>
      <PropsTable rows={[
        { name: "value, onChange", type: "string | null, (time: string | null) => void", description: "A 24-hour HH:mm time, whichever clock is shown. Clearing a segment, an impossible time or a time outside the range clears it." },
        { name: "locale, labels, label", type: "string, TimeFieldLabels, string", description: "The locale sets the 12 or 24-hour clock, the segment order and the digits. Supply translated segment labels, or take them from a LabelsProvider, plus an accessible name for the group." },
        { name: "min, max", type: "string", description: "Inclusive HH:mm limits." },
        { name: "step", type: "number", description: "Minutes between accepted times, from the top of the hour. Arrow keys on the minutes move by it.", defaultValue: "1" },
        { name: "name, required, disabled", type: "string, boolean, boolean", description: "Supply a name to submit the HH:mm value." },
        { name: "joinDateTime, splitDateTime", type: "(date, time) => string | null, (value) => { date, time }", description: "Join a DateField date and a TimeField time into one local YYYY-MM-DDTHH:mm value, and split it back." },
      ]} />
    </>
  );
}
