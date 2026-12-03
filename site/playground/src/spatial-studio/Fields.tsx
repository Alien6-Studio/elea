import { Field, Input, Select, type InputProps, type SingleSelectProps } from "@alien6-studio/elea-ui";

export function StudioSelect({ label, id, ...props }: SingleSelectProps & { label: string }) {
  return (
    <Field label={label} id={id}>
      {(control) => <Select {...props} id={control.id} label={label} size="sm" />}
    </Field>
  );
}

export function StudioInput({ label, required, ...props }: InputProps & { label: string }) {
  return (
    <Field label={label} required={required}>
      {(control) => <Input {...props} {...control} size="sm" />}
    </Field>
  );
}
