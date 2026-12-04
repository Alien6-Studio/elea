export function Plot({
  values,
  label,
  curve = false,
}: Readonly<{ values: readonly number[]; label: string; curve?: boolean }>) {
  const max = curve ? 255 : Math.max(1, ...values);
  return (
    <figure className={curve ? "pr-plot pr-curve" : "pr-plot"} aria-label={label}>
      {Array.from(values.entries(), ([level, v]) => (
        <i key={level} style={curve ? { bottom: (v / max) * 94 + "%" } : { height: (100 * v) / max + "%" }} />
      ))}
    </figure>
  );
}
