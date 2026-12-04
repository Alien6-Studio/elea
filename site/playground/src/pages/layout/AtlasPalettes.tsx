import { colorThemes } from "@alien6-studio/elea-tokens/palette";

export function AtlasPalettes() {
  return <dl style={{ display: "flex", flexWrap: "wrap", gap: "var(--elea-space-5)" }}>
    {(["rasance", "reserve", "braise"] as const).map(id => {
      const palette = colorThemes[id];
      return <div key={id}>
        <dt>{palette.name}</dt>
        <dd style={{ display: "flex", margin: 0 }}>
          {(["primary", "secondary", "tertiary"] as const).map(role => <span key={role}
            style={{ width: "1.75rem", height: "1rem", backgroundColor: palette.colours[role] }}><span className="site__visually-hidden">{role} {palette.colours[role]}</span></span>)}
        </dd>
      </div>;
    })}
  </dl>;
}
