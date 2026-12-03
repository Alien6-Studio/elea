import { useEffect, useMemo, useRef, useState } from "react";
import { Accordion, Button, Input, Slider, Tabs } from "@alien6-studio/elea-ui";
import { compileSpatial } from "@alien6-studio/elea-ui/spatial";
import {
  studyCases,
  isStudyCase,
  makeStudyWorkspace,
  withVolume,
  emptyWorkspace,
  families,
  layers,
  makeWorkspace,
  readWorkspace,
  workspaceName,
  type Volume,
  type Workspace,
} from "./document.js";
import { Canvas, MiniPlan, words } from "./Canvas.js";
import { RegionEditor, RelationEditor, LayoutEditor } from "./Editors.js";
import { StudioSelect } from "./Fields.js";
import { StudyComparison } from "./StudyComparison.js";

const sheetFamilies = [...studyCases, ...families, "blank"] as const;

function startingSheet(family: Workspace["family"], volume?: Volume, width?: number) {
  if (isStudyCase(family)) {
    const study = makeStudyWorkspace(family, volume);
    return { ...study, width: width ?? study.width };
  }
  if (family === "blank") return { ...emptyWorkspace(), width: width ?? 720 };
  return makeWorkspace(
    family,
    volume,
    width ?? Math.max(240, Math.min(720, document.documentElement.clientWidth - 48)),
  );
}

function initial() {
  const params = new URLSearchParams(location.search);
  const family = sheetFamilies.find((f) => f === params.get("family")) ?? "hours";
  const width = Number(params.get("width"));
  const volume = params.get("volume");
  return startingSheet(
    family,
    volume === "extended" || volume === "concise" ? volume : undefined,
    Number.isInteger(width) && width >= 160 && width <= 1440 ? width : undefined,
  );
}
function download(name: string, data: string, type: string) {
  const url = URL.createObjectURL(new Blob([data], { type })),
    a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function Studio() {
  const [w, set] = useState(initial);
  useEffect(() => {
    const url = new URL(location.href);
    const previousFamily = url.searchParams.get("family");
    const legacy = url.hash === "#lab" || url.hash === "#compose";
    if (previousFamily === w.family && !legacy) return;
    if (previousFamily && previousFamily !== w.family) {
      url.searchParams.delete("volume");
      url.searchParams.delete("width");
    }
    url.searchParams.set("family", w.family);
    if (legacy) url.hash = "";
    history.replaceState(history.state, "", url);
  }, [w.family]);
  const selected = w.activeRegion;
  const select = (id: string) => set((previous) => ({ ...previous, activeRegion: id }));
  const [editTab, setTab] = useState("Regions"),
    [notice, setNotice] = useState("");
  const drafts = useRef(new Map<Workspace["family"], Workspace>());
  const file = useRef<HTMLInputElement>(null);
  const compiled = useMemo(() => compileSpatial(w.model), [w.model]),
    result = useMemo(() => compiled.solve(w.width), [compiled, w.width]);
  function open(next: Workspace) {
    drafts.current.set(w.family, w);
    set(next);
    setNotice("");
  }
  function changeFamily(value: string) {
    const family = sheetFamilies.find((f) => f === value);
    if (family) open(drafts.current.get(family) ?? startingSheet(family));
  }
  const preferred = result.candidates[0]!,
    active = result.selected;
  function chooseTemplate(id: string) {
    const alternatives = w.model.alternatives;
    if (alternatives[0]!.id !== id) {
      const template = alternatives.find((a) => a.id === id)!;
      set({ ...w, model: { ...w.model, alternatives: [template, ...alternatives.filter((a) => a.id !== id)] } });
    }
    setTab("Layouts");
  }
  return (
    <article className="elea-frame ss-edition ss-studio" data-elea-spatial="laboratory">
      <header className="ss-studio-title">
        <div>
          <div className="ss-kicker">Computational Architecture</div>
          <h1 id="lab">Laboratory</h1>
        </div>
        <Accordion
          className="ss-files"
          headingLevel="h2"
          items={[
            {
              value: "files",
              label: "Import / export",
              panel: (
                <div className="ss-file-actions">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      download(w.model.id + ".workspace.json", JSON.stringify(w, null, 2), "application/json")
                    }
                  >
                    Save workspace
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => file.current?.click()}>
                    Open workspace
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      download(w.model.id + ".json", JSON.stringify(compiled.model, null, 2), "application/json")
                    }
                  >
                    Export specification
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => download(w.model.id + ".css", compiled.css, "text/css")}
                  >
                    Export layout CSS
                  </Button>
                  <small>
                    Workspace files retain the artwork, preferences and view. The specification and CSS describe the
                    layout. <a href="/spatial-engine/">Engine API</a>
                  </small>
                  {compiled.transitions.length === 0 && (
                    <small>The locks rule out every template. The CSS export contains the fallback stack.</small>
                  )}
                  <span hidden>
                    <Input
                      aria-label="Workspace JSON"
                      ref={file}
                      type="file"
                      accept=".json,application/json"
                      hidden
                      onChange={async (e) => {
                        const el = e.currentTarget,
                          f = el.files?.[0];
                        if (!f) return;
                        try {
                          if (f.size > 1000000) throw new Error("Choose a workspace smaller than 1 MB.");
                          const next = readWorkspace(JSON.parse(await f.text()));
                          open(next);
                          setNotice("Workspace restored.");
                        } catch (ex) {
                          setNotice((ex as Error).message);
                        } finally {
                          el.value = "";
                        }
                      }}
                    />
                  </span>
                </div>
              ),
            },
          ]}
        />
      </header>
      {notice && <p role="status">{notice}</p>}
      <div className="ss-tools">
        <StudioSelect
          label="Composition"
          id="studio-composition"
          value={w.family}
          onChange={changeFamily}
          options={sheetFamilies.map((value) => ({
            value,
            label: workspaceName(value),
          }))}
        />
        {w.family !== "blank" && (
          <StudioSelect
            label="Content volume"
            value={w.volume}
            options={[
              { value: "concise", label: "Concise" },
              { value: "extended", label: "Extended" },
            ]}
            onChange={(volume) => set(withVolume(w, volume === "extended" ? volume : "concise"))}
          />
        )}
        <Slider
          label="Sheet width"
          min={160}
          max={1440}
          step={1}
          value={w.width}
          showValue
          formatValue={(v) => v + " px"}
          onChange={(width) => set({ ...w, width })}
        />
      </div>
      <nav className="ss-panel-nav" aria-label="Laboratory panels">
        <Button href="#drawing-sheet" size="sm" variant="ghost">
          Sheet
        </Button>
        <Button href="#region-editor" size="sm" variant="ghost">
          Editor
        </Button>
        <Button href="#compare-layouts" size="sm" variant="ghost">
          Solutions
        </Button>
      </nav>
      <div id="drawing-sheet" className="ss-workbench" data-elea-spatial-grid>
        <div className="ss-work" data-elea-region="sheet">
          <div className="ss-layer-bar" role="group" aria-label="Drawing layers">
            {layers.map((l) => (
              <Button
                size="xs"
                variant={w.layers.includes(l) ? "solid" : "outline"}
                key={l}
                aria-pressed={w.layers.includes(l)}
                onClick={() =>
                  set({ ...w, layers: w.layers.includes(l) ? w.layers.filter((x) => x !== l) : [...w.layers, l] })
                }
              >
                {l}
              </Button>
            ))}
          </div>
          <Canvas
            w={w}
            compiled={compiled}
            selected={selected}
            onSelect={(id) => {
              select(id);
              setTab("Regions");
            }}
          />
          <section id="compare-layouts" className="ss-solutions">
            <h2>
              Solutions{" "}
              <small>
                {result.admissible.length} of {result.candidates.length} fit
              </small>
            </h2>
            <p role="status">
              Showing <b>{active ? words(active.id) : "Fallback stack"}</b> at {w.width} px.
              {preferred.id !== active?.id &&
                ` First choice is ${words(preferred.id)}. ${preferred.conflicts[0]?.explanation ?? ""}`}
            </p>
            <div className="ss-candidates" role="group" aria-label="Choose a template">
              {result.candidates.map((c) => (
                <div key={c.id} data-feasible={!c.conflicts.length}>
                  <Button
                    size="sm"
                    variant={preferred.id === c.id ? "solid" : "outline"}
                    icon={<MiniPlan candidate={c} width={w.width} />}
                    aria-pressed={preferred.id === c.id}
                    onClick={() => chooseTemplate(c.id)}
                  >
                    <b>{words(c.id)}</b>
                  </Button>
                  <small>
                    {c.minimum === null ? "Incompatible locks" : "Fits from " + Number(c.minimum.toFixed(2)) + " px"}
                  </small>
                  <small className="ss-preference-readout">
                    {w.notes.find((n) => n.id === selected)?.label} · {Math.round(c.boxes[selected]!.width)} px wide
                    {" / "}
                    {w.notes.find((n) => n.id === selected)?.preferredInline} preferred
                  </small>
                  {c.conflicts.length > 0 && (
                    <Accordion
                      headingLevel="h3"
                      items={[
                        {
                          value: "conflicts",
                          label: c.conflicts.length + " " + (c.conflicts.length === 1 ? "conflict" : "conflicts"),
                          panel: (
                            <ul>
                              {c.conflicts.map((k, i) => (
                                <li key={i}>{k.explanation}</li>
                              ))}
                            </ul>
                          ),
                        },
                      ]}
                    />
                  )}
                </div>
              ))}
            </div>
          </section>
          {isStudyCase(w.family) && <StudyComparison w={w} preferred={preferred} change={set} />}
          <section className="ss-thresholds">
            <h2>Transformation thresholds</h2>
            {compiled.transitions.length === 0 ? (
              <p>No template satisfies the locked relations.</p>
            ) : (
              <ol>
                {compiled.transitions.map((t) => (
                  <li key={t.at}>
                    <Button
                      size="xs"
                      variant="outline"
                      disabled={Math.ceil(t.at) < 160 || Math.ceil(t.at) > 1440}
                      onClick={() => set({ ...w, width: Math.ceil(t.at) })}
                    >
                      {Number(t.at.toFixed(2))} px
                    </Button>
                    <span>{words(t.alternative)}</span>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>
        <aside id="region-editor" className="ss-inspector" data-elea-region="inspector" aria-label="Composition editor">
          <Tabs
            label="Edit composition"
            presentation="underline"
            value={editTab}
            onChange={setTab}
            items={[
              {
                value: "Regions",
                label: "Regions",
                panel: <RegionEditor w={w} change={set} selected={selected} select={select} />,
              },
              { value: "Relations", label: "Relations", panel: <RelationEditor w={w} change={set} /> },
              { value: "Layouts", label: "Layouts", panel: <LayoutEditor key={preferred.id} w={w} change={set} /> },
            ]}
          />
        </aside>
      </div>
    </article>
  );
}
