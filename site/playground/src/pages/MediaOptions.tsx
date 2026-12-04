import { useState } from "react";
import { Button, Field, Textarea } from "@alien6-studio/elea-ui";

export function RecipeEditor<T>({ label, initial, parse, onApply }: Readonly<{
  label: string;
  initial: T;
  parse: (value: unknown) => T;
  onApply: (value: T) => void;
}>) {
  const [draft, setDraft] = useState(() => JSON.stringify(initial, null, 2));
  const [errorMessage, setErrorMessage] = useState("");
  const [message, setMessage] = useState("");
  return <form className="media-options__editor" onSubmit={event => {
    event.preventDefault();
    try {
      onApply(parse(JSON.parse(draft)));
      setErrorMessage("");
      setMessage("Applied to the preview.");
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Invalid JSON");
      setMessage("");
    }
  }}>
    <Field label={label} error={errorMessage}>{control =>
      <Textarea {...control} rows={7} spellCheck={false} value={draft} onChange={event => {
        setDraft(event.target.value);
        setErrorMessage("");
        setMessage("");
      }} />}
    </Field>
    <Button type="submit" variant="outline" size="sm">Apply to preview</Button>
    <output>{message}</output>
  </form>;
}
