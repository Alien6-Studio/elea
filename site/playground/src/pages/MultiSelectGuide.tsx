import { Demo, PropsTable } from "../components/Demo.js";
import { TerritoryPicker } from "../examples/multi-select/TerritoryPicker.js";
import territorySource from "../examples/multi-select/TerritoryPicker.tsx?raw";
import { SubjectTags } from "../examples/multi-select/SubjectTags.js";
import subjectSource from "../examples/multi-select/SubjectTags.tsx?raw";
import { KeywordTags } from "../examples/multi-select/KeywordTags.js";
import keywordSource from "../examples/multi-select/KeywordTags.tsx?raw";
import { PublicationFilter } from "../examples/multi-select/PublicationFilter.js";
import publicationSource from "../examples/multi-select/PublicationFilter.tsx?raw";

const publications = [
  { id: "sentiers", title: "Les sentiers du large", region: "Bretagne" },
  { id: "paris", title: "Paris à pied", region: "Île-de-France" },
  { id: "maree", title: "Carnets de marée", region: "Bretagne" },
  { id: "canal", title: "Au fil du canal", region: "Occitanie" },
  { id: "phares", title: "Les phares d’Iroise", region: "Bretagne" },
  { id: "seine", title: "Les jardins de la Seine", region: "Île-de-France" },
  { id: "iles", title: "Les îles à vélo", region: "Bretagne" },
  { id: "midi", title: "Les marchés du Midi", region: "Occitanie" },
];

export function MultiSelectPage() {
  return <>
    <h1>MultiSelect</h1>
    <p className="lead">Search a list and keep several choices as removable tags. Search and duplicate checks ignore case and accents.</p>
    <Demo title="Distribution territories" description="Add territories individually or select a region in one action. Each selected territory contributes one value to the form." code={territorySource}>
      <div className="catalog-card-demo"><TerritoryPicker /></div>
    </Demo>
    <Demo title="Subject tags" description="Choose a subject or type a new one. Saving includes the last typed subject. Escape discards the draft." code={subjectSource}>
      <div className="catalog-card-demo"><SubjectTags /></div>
    </Demo>
    <Demo title="Free-text keywords" description="Add a keyword with Enter or by leaving the field. Backspace in the empty field removes the last editable keyword." code={keywordSource}>
      <div className="catalog-card-demo"><KeywordTags /></div>
    </Demo>
    <Demo title="Filter publications by region" description="Use MultiSelect’s value to filter the rows passed to Table. Changing the selection returns Pagination to the first page." code={publicationSource}>
      <div className="catalog-publications"><PublicationFilter publications={publications} /></div>
    </Demo>
    <h2>Props</h2>
    <PropsTable rows={[
      { name: "options, value, onChange", type: "MultiSelectOption[], string[], (value: string[]) => void", description: "Each option has a unique string value, a plain-text label and optional group and disabled fields. Pass the new array back to commit a change." },
      { name: "label, labels, placeholder", type: "string, MultiSelectLabels, string", description: "Supply the field name, empty-state message and remove action label. Add selectGroup to offer bulk selection in the unfiltered list." },
      { name: "creatable, max", type: "boolean, number", description: "Allow new values and optionally limit the selection count. Use labels.create for a localized creation action. A whole group must fit in the remaining space." },
      { name: "commitOnBlur", type: "boolean", defaultValue: "false", description: "Add an eligible new tag when focus leaves the entire field. Escape discards the draft." },
      { name: "presentation", type: '"search" | "tags"', defaultValue: '"search"', description: "Use tags with an empty options array for a plain text input with removable free tags. Enter confirms a new tag." },
      { name: "renderOption", type: "(option, { selected, disabled }) => ReactNode", description: "Customize a row’s visual content. The option label continues to name the row for assistive technology." },
      { name: "name, required, disabled", type: "string, boolean, boolean", description: "Submit each selected value under the same field name. A required field needs a committed value. Spread the Field control props to associate help and errors." },
    ]} />
  </>;
}
