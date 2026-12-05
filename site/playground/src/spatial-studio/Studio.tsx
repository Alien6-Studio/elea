import { download } from "../components/download.js";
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

import { readEdition } from "./editions/document.js";
import { saveDraft } from "./editions/drafts.js";
import { creativeStudioPath } from "../links.js";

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
export function Studio() {
  const [workspace, setWorkspace] = useState(initial);
  useEffect(() => {
    const url = new URL(location.href);
    const previousFamily = url.searchParams.get("family");
    const legacy = url.hash === "#lab" || url.hash === "#compose";
    if (previousFamily === workspace.family && !legacy) return;
    if (previousFamily && previousFamily !== workspace.family) {
      url.searchParams.delete("volume");
      url.searchParams.delete("width");
    }
    url.searchParams.set("family", workspace.family);
    if (legacy) url.hash = "";
    history.replaceState(history.state, "", url);
  }, [workspace.family]);
  const selected = workspace.activeRegion;
  const select = (id: string) => setWorkspace((previous) => ({ ...previous, activeRegion: id }));
  const [editTab, setEditTab] = useState("Regions"),
    [notice, setNotice] = useState("");
  const drafts = useRef(new Map<Workspace["family"], Workspace>());
  const file = useRef<HTMLInputElement>(null);
  const compiled = useMemo(() => compileSpatial(workspace.model), [workspace.model]),
    result = useMemo(() => compiled.solve(workspace.width), [compiled, workspace.width]);
  function open(next: Workspace) {
    drafts.current.set(workspace.family, workspace);
    setWorkspace(next);
    setNotice("");
  }
  function changeFamily(value: string) {
    const family = sheetFamilies.find((f) => f === value);
    if (family) open(drafts.current.get(family) ?? startingSheet(family));
  }
  const preferred = result.candidates[0]!,
    active = result.selected;
  function chooseTemplate(id: string) {
    const alternatives = workspace.model.alternatives;
    if (alternatives[0]!.id !== id) {
      const template = alternatives.find((a) => a.id === id)!;
      setWorkspace({ ...workspace, model: { ...workspace.model, alternatives: [template, ...alternatives.filter((a) => a.id !== id)] } });
    }
    setEditTab("Layouts");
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
                      download(workspace.model.id + ".workspace.json", JSON.stringify(workspace, null, 2), "application/json")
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
                      download(workspace.model.id + ".json", JSON.stringify(compiled.model, null, 2), "application/json")
                    }
                  >
                    Export specification
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => download(workspace.model.id + ".css", compiled.css, "text/css")}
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
                          if (f.size > 96_000_000) throw new Error("Edition file is too large.");
                          const data = JSON.parse(await f.text());
                          if (data?.format === "elea.edition") {
                            const { doc } = await readEdition(data);
                            await saveDraft(doc);
                            location.assign(creativeStudioPath + "?edition=" + doc.edition);
                            return;
                          }
                          if (f.size > 1000000) throw new Error("Choose a workspace smaller than 1 MB.");
                          const next = readWorkspace(data);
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
      {notice && <output className="ss-status">{notice}</output>}
      <div className="ss-tools">
        <StudioSelect
          label="Composition"
          id="studio-composition"
          value={workspace.family}
          onChange={changeFamily}
          options={sheetFamilies.map(value => ({ value, label: workspaceName(value) }))}
        />
        {workspace.family !== "blank" && (
          <StudioSelect
            label="Content volume"
            value={workspace.volume}
            options={[
              { value: "concise", label: "Concise" },
              { value: "extended", label: "Extended" },
            ]}
            onChange={(volume) => setWorkspace(withVolume(workspace, volume === "extended" ? volume : "concise"))}
          />
        )}
        <Slider
          label="Sheet width"
          min={160}
          max={1440}
          step={1}
          value={workspace.width}
          showValue
          formatValue={(v) => v + " px"}
          onChange={(width) => setWorkspace({ ...workspace, width })}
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
          <fieldset className="ss-layer-bar" aria-label="Drawing layers">
            {layers.map((l) => (
              <Button
                size="xs"
                variant={workspace.layers.includes(l) ? "solid" : "outline"}
                key={l}
                aria-pressed={workspace.layers.includes(l)}
                onClick={() =>
                  setWorkspace({ ...workspace, layers: workspace.layers.includes(l) ? workspace.layers.filter((x) => x !== l) : [...workspace.layers, l] })
                }
              >
                {l}
              </Button>
            ))}
          </fieldset>
          <Canvas
            w={workspace}
            compiled={compiled}
            selected={selected}
            onSelect={(id) => {
              select(id);
              setEditTab("Regions");
            }}
          />
          <section id="compare-layouts" className="ss-solutions">
            <h2>
              Solutions{" "}
              <small>
                {result.admissible.length} of {result.candidates.length} fit
              </small>
            </h2>
            <output className="ss-status">
              Showing <b>{active ? words(active.id) : "Fallback stack"}</b> at {workspace.width} px.
              {preferred.id !== active?.id &&
                ` First choice is ${words(preferred.id)}. ${preferred.conflicts[0]?.explanation ?? ""}`}
            </output>
            <fieldset className="ss-candidates" aria-label="Choose a template">
              {result.candidates.map((c) => (
                <div key={c.id} data-feasible={!c.conflicts.length}>
                  <Button
                    size="sm"
                    variant={preferred.id === c.id ? "solid" : "outline"}
                    icon={<MiniPlan candidate={c} width={workspace.width} />}
                    aria-pressed={preferred.id === c.id}
                    onClick={() => chooseTemplate(c.id)}
                  >
                    <b>{words(c.id)}</b>
                  </Button>
                  <small>
                    {c.minimum === null ? "Incompatible locks" : "Fits from " + Number(c.minimum.toFixed(2)) + " px"}
                  </small>
                  <small className="ss-preference-readout">
                    {workspace.notes.find((n) => n.id === selected)?.label} · {Math.round(c.boxes[selected]!.width)} px wide
                    {" / "}
                    {workspace.notes.find((n) => n.id === selected)?.preferredInline} preferred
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
                              {c.conflicts.map((k) => (
                                <li key={`${k.constraint}:${k.regions.join(":")}`}>{k.explanation}</li>
                              ))}
                            </ul>
                          ),
                        },
                      ]}
                    />
                  )}
                </div>
              ))}
            </fieldset>
          </section>
          {isStudyCase(workspace.family) && <StudyComparison w={workspace} preferred={preferred} change={setWorkspace} />}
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
                      onClick={() => setWorkspace({ ...workspace, width: Math.ceil(t.at) })}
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
            onChange={setEditTab}
            items={[
              {
                value: "Regions",
                label: "Regions",
                panel: <RegionEditor w={workspace} change={setWorkspace} selected={selected} select={select} />,
              },
              { value: "Relations", label: "Relations", panel: <RelationEditor w={workspace} change={setWorkspace} /> },
              { value: "Layouts", label: "Layouts", panel: <LayoutEditor key={preferred.id} w={workspace} change={setWorkspace} /> },
            ]}
          />
        </aside>
      </div>
    </article>
  );
}
