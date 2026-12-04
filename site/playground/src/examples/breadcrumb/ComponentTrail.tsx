import { Breadcrumb } from "@alien6-studio/elea-ui";

export function ComponentTrail(
  { componentsHref }: Readonly<{ componentsHref: string }>,
) {
  return (
    <Breadcrumb
      label="Component location"
      overflowLabel="Earlier pages"
      separator="›"
      items={[
        { id: "components", label: "Components", href: componentsHref },
        { id: "breadcrumb", label: "Breadcrumb" },
      ]}
    />
  );
}
