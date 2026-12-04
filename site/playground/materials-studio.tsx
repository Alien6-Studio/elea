import { useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { Button, Checkbox, Slider } from "@alien6-studio/elea-ui";
import { surfaces, type SurfaceRecipe, type Surface } from "@alien6-studio/elea-tokens/materials";
import { type PatternId } from "@alien6-studio/elea-tokens/fields";
import { patternOptions, savedPatternLabel } from "./src/pages/materials/pattern-options.js";
import { compositions } from "@alien6-studio/elea-tokens/fields/collection";
import { treatments } from "@alien6-studio/elea-media/photographic/collection";
import { StudioSelect } from "./src/spatial-studio/Fields.js";
import { download } from "./src/components/download.js";
import { editions, editionIds, type Edition } from "./src/pages/materials/editions.js";
import { ProductExample } from "./src/pages/materials/ProductExample.js";
import { LiveBoard } from "./src/pages/materials/LiveBoard.js";
import {
  editionPreset,
  namedField,
  namedPrint,
  newWorkspace,
  readWorkspace,
  surfaceTokens,
  type Composition,
  type Workspace,
} from "./src/pages/materials/workspace.js";

const key = "elea-material-studio-v3";
const names = ["A", "B"] as const;
const option = (value: string, label: string) => ({ value, label });
const title = (name: string) => name[0]!.toUpperCase() + name.slice(1);
function start() {
  const edition = new URLSearchParams(location.search).get("edition");
  if (!edition) {
    try {
      const saved = localStorage.getItem(key) ?? localStorage.getItem("elea-material-studio-v2") ?? localStorage.getItem("elea-material-studio-v1");
      if (saved) return readWorkspace(JSON.parse(saved));
    } catch {
      /* Start from the edition when browser storage is unavailable. */
    }
  }
  return newWorkspace(edition);
}
function selectedPattern(pattern: Composition["pattern"], edition: Composition["pattern"]) {
  if (typeof pattern === "string") return pattern;
  return JSON.stringify(pattern) === JSON.stringify(edition) ? "edition" : "saved";
}

function Studio() {
  const [workspace, setWorkspace] = useState(start),
    [notice, setNotice] = useState("");
  const picker = useRef<HTMLInputElement>(null),
    fileSequence = useRef(0);
  const c = workspace.slots[workspace.active],
    other = workspace.active === 0 ? 1 : 0,
    surface = c.surface,
    light = surface.light;
  const pairJSON = JSON.stringify(workspace, null, 2);
  const tokens = surfaceTokens(c),
    description = surfaces[surface.material];
  const editionPattern = editions[c.edition].pattern;
  const patternChoice = selectedPattern(c.pattern, editionPattern);
  const studioPatterns = [...patternOptions, option("edition", "Edition · " + savedPatternLabel(editionPattern))];
  if (patternChoice === "saved" && typeof c.pattern === "object") {
    studioPatterns.push(option("saved", "Saved · " + savedPatternLabel(c.pattern)));
  }
  function update(patch: Partial<Composition>) {
    const slots: [Composition, Composition] = [...workspace.slots];
    slots[workspace.active] = { ...c, ...patch };
    setWorkspace({ ...workspace, slots });
    setNotice("");
  }
  function changeSurface(patch: Partial<SurfaceRecipe>) {
    update({ surface: { ...surface, ...patch } });
  }
  function changeLight(patch: Partial<SurfaceRecipe["light"]>) {
    changeSurface({ light: { ...light, ...patch } });
  }
  function copy() {
    const slots: [Composition, Composition] = [...workspace.slots];
    slots[other] = structuredClone(c);
    setWorkspace({ ...workspace, slots, compare: true, active: other });
    setNotice("Copied to " + names[other] + ". You are editing the copy.");
  }
  function remember() {
    try {
      localStorage.setItem(key, pairJSON);
      const url = new URL(location.href);
      url.searchParams.delete("edition");
      history.replaceState(null, "", url);
      setNotice("Both compositions saved on this browser.");
    } catch {
      setNotice("Browser storage is unavailable. Download the pair to keep it.");
    }
  }
  async function restore(file: File) {
    const request = ++fileSequence.current;
    try {
      if (file.size > 500_000) throw new RangeError("Pair exceeds 500 KB");
      const next = readWorkspace(JSON.parse(await file.text()));
      if (request === fileSequence.current) {
        setWorkspace(next);
        setNotice("Pair restored from file.");
      }
    } catch {
      if (request === fileSequence.current)
        setNotice("Could not open this pair. Choose a version 1, 2 or 3 studio JSON under 500 KB.");
    }
  }
  return (
    <article className="ml-studio">
      <h1 data-elea-type="display">Materials &amp; Light Studio</h1>
      <div className="ml-toolbar">
        <StudioSelect
          label="Art direction"
          value={c.edition}
          options={editionIds.map((id) => option(id, editions[id].title))}
          onChange={(id) => update(editionPreset(id as Edition))}
        />
        <StudioSelect
          label="Editing composition"
          value={String(workspace.active)}
          options={names.map((n, i) => option(String(i), "Composition " + n))}
          onChange={(id) => {
            setWorkspace({ ...workspace, active: Number(id) as Workspace["active"] });
            setNotice("");
          }}
        />
        <Checkbox
          label="Compare A and B"
          checked={workspace.compare}
          onCheckedChange={(compare) => setWorkspace({ ...workspace, compare })}
        />
        <Button variant="outline" size="sm" onClick={copy}>
          Copy {names[workspace.active]} to {names[other]}
        </Button>
      </div>
      <div className="grid ml-workbench">
        <div id="ml-proof" className="ml-previews start-1" data-compare={workspace.compare}>
          {names.map(
            (slotName, i) =>
              (workspace.compare || i === workspace.active) && (
                <div key={slotName}>
                  {workspace.compare && <h2 className="ml-slot-title">Composition {names[i]}</h2>}
                  <LiveBoard c={workspace.slots[i]!} slot={slotName} />
                </div>
              ),
          )}
        </div>
        <section className="ml-settings ml-controls start-1" aria-label="Composition settings">
          <div className="ml-settings-title">
            <h2 data-elea-type="section">Composition {names[workspace.active]}</h2>
            <Checkbox
              label="Apply visual treatments"
              checked={c.enabled}
              onCheckedChange={(enabled) => update({ enabled })}
            />
          </div>
          <div className="ml-fields">
            <StudioSelect
              label="Layout"
              value={c.variant}
              options={[option("spread", "Spread"), option("detail", "Detail")]}
              onChange={(v) => update({ variant: v as Composition["variant"] })}
            />
            <StudioSelect
              label="Gradient"
              value={c.field?.id ?? ""}
              options={[
                option("", "Solid ground"),
                ...compositions.map((g) => option(g.id, g.family + " · " + g.title)),
              ]}
              onChange={(id) => update({ field: namedField(id) })}
            />
            <StudioSelect
              label="Pattern"
              value={patternChoice}
              options={studioPatterns}
              onChange={id => {
                if (id !== "saved") update({ pattern: id === "edition" ? structuredClone(editionPattern) : id as PatternId | "none" });
              }}
            />
            <StudioSelect
              label="Material"
              value={surface.material}
              options={Object.keys(surfaces).map((k) => option(k, title(k)))}
              onChange={(v) => changeSurface({ material: v as Surface })}
            />
            <Checkbox label="Invert · white ink and relief" checked={surface.invert ?? false}
              onCheckedChange={invert => changeSurface({ invert })} />
            <StudioSelect
              label="Photographic print"
              value={c.print?.id ?? ""}
              options={[option("", "Original"), ...treatments.map((p) => option(p.id, p.title))]}
              onChange={(id) => update({ print: namedPrint(id) })}
            />
          </div>
          <p className="ml-material-note">
            <strong>{title(surface.material)}.</strong> {description.construction} {description.use} {description.limit}
          </p>
          <div className="ml-sliders">
            <Slider
              label="Light direction (degrees)"
              min={0}
              max={360}
              step={1}
              value={light.direction}
              onChange={(direction) => changeLight({ direction })}
              showValue
            />
            <Slider
              label="Light diffusion (%)"
              min={0}
              max={100}
              value={Math.round(100 * light.diffusion)}
              onChange={(n) => changeLight({ diffusion: n / 100 })}
              showValue
            />
            <Slider
              label="Light intensity (%)"
              min={0}
              max={100}
              value={Math.round(100 * light.intensity)}
              onChange={(n) => changeLight({ intensity: n / 100 })}
              showValue
            />
            <Slider
              label="Surface relief (%)"
              min={0}
              max={100}
              value={Math.round(100 * surface.relief)}
              onChange={(n) => changeSurface({ relief: n / 100 })}
              showValue
            />
            <Slider
              label="Material scale (cycles)"
              min={1}
              max={32}
              step={1}
              value={surface.scale}
              onChange={(scale) => changeSurface({ scale })}
              showValue
            />
            {c.print && (
              <Slider
                label="Print intensity (%)"
                min={0}
                max={100}
                value={Math.round(100 * c.print.recipe.intensity)}
                onChange={(n) =>
                  c.print && update({ print: { ...c.print, recipe: { ...c.print.recipe, intensity: n / 100 } } })
                }
                showValue
              />
            )}
          </div>
        </section>
      </div>
      <section className="ml-settings">
        <h2 data-elea-type="section">Save and reproduce</h2>
        <div className="ml-actions">
          <Button size="sm" onClick={remember}>
            Save pair locally
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => download("elea-material-pair.json", pairJSON, "application/json")}
          >
            Download pair JSON
          </Button>
          <Button size="sm" variant="outline" onClick={() => picker.current?.click()}>
            Open pair JSON
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              download(c.edition + "-surface.tokens.json", JSON.stringify(tokens, null, 2), "application/json")
            }
          >
            Download surface tokens
          </Button>
          <input
            ref={picker}
            type="file"
            accept=".json,application/json"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) void restore(file);
            }}
          />
        </div>
        <output>{notice}</output>
        <ProductExample composition={c} />
        <details>
          <summary>Inspect field, surface and photographic recipes</summary>
          <pre>{JSON.stringify(c, null, 2)}</pre>
        </details>
      </section>
    </article>
  );
}
const host = document.getElementById("research-lab");
if (host) createRoot(host).render(<Studio />);
