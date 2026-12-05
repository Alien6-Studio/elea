import { useEffect, useRef, useState } from "react";
import { Button } from "@alien6-studio/elea-ui";
import { download } from "../../components/download.js";
import { StudioSelect } from "../Fields.js";
import {
  accepts,
  blank,
  editionHTML,
  editions,
  isEdition,
  loadKit,
  readEdition,
  restore,
  slot,
  titleOf,
  type Edition,
  type EditionDocument,
  type Field,
  type Group,
  type Kit,
  type Value,
  type Values,
} from "./document.js";

import { readDraft, saveDraft } from "./drafts.js";

type Reader = {
  apply: (values: Values) => Promise<void>;
  proofs: (values: Values) => Promise<Record<string, string>>;
  focus: (id: string) => void;
};
type EditionWindow = Window & { editionReader?: Reader };
const errorText = (error: unknown) => (error instanceof Error ? error.message : String(error));

function FieldEditor({ field, value, change }: Readonly<{ field: Field; value: Value; change: (v: Value) => void }>) {
  const [draft, setDraft] = useState(String(value));
  const [error, setError] = useState("");
  useEffect(() => {
    setDraft(String(value));
    setError("");
  }, [value]);
  const label = field.label;
  if (field.kind === "order") {
    const ids = value as string[];
    function move(index: number, step: number) {
      const next = [...ids];
      next.splice(index + step, 0, ...next.splice(index, 1));
      change(next);
    }
    return (
      <fieldset>
        <legend>{label}</legend>
        <ol className="edition-order">
          {ids.map((id, i) => {
            const name = field.labels![field.options!.indexOf(id)];
            return (
              <li key={id}>
                <span>{name}</span>
                <button
                  type="button"
                  disabled={!i}
                  aria-label={"Move " + name + " earlier"}
                  onClick={() => move(i, -1)}
                >
                  ↑
                </button>
                <button
                  type="button"
                  disabled={i === ids.length - 1}
                  aria-label={"Move " + name + " later"}
                  onClick={() => move(i, 1)}
                >
                  ↓
                </button>
              </li>
            );
          })}
        </ol>
      </fieldset>
    );
  }
  if (field.kind === "choice")
    return (
      <StudioSelect
        label={label}
        value={String(value)}
        options={field.options!.map((v) => ({ value: v, label: v }))}
        onChange={change}
      />
    );
  if (field.kind === "number")
    return (
      <label>
        {label} <span aria-hidden="true">{value}</span>
        <input
          type="range"
          aria-label={label}
          min={field.min}
          max={field.max}
          step={field.step}
          value={Number(value)}
          onChange={(e) => change(e.target.valueAsNumber)}
        />
      </label>
    );
  if (field.kind === "color")
    return (
      <label>
        {label}
        <input type="color" value={String(value)} onChange={(e) => change(e.target.value)} />
      </label>
    );
  if (field.kind === "image")
    return (
      <div>
        <label>
          {label}
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file) return;
              try {
                if (file.size > 5_000_000) throw new Error("Choose a photograph smaller than 5 MB.");
                const data = await new Promise<string>((resolve, reject) => {
                  const input = new FileReader();
                  input.onload = () => {
                    if (typeof input.result === "string") resolve(input.result);
                    else reject(new Error("The photograph could not be read."));
                  };
                  input.onerror = () => reject(input.error ?? new Error("The photograph could not be read."));
                  input.readAsDataURL(file);
                });
                if (!accepts(field, data)) throw new Error("Choose a JPEG, PNG or WebP photograph.");
                const image = new Image();
                image.src = data;
                await image.decode();
                change(data);
                setError("");
              } catch (ex) {
                setError(errorText(ex));
              }
            }}
          />
        </label>
        {value && (
          <button type="button" onClick={() => change("")}>
            Restore source image
          </button>
        )}
        {error && <small role="alert">{error}</small>}
      </div>
    );
  return (
    <label>
      {label}
      <textarea
        value={draft}
        aria-invalid={Boolean(error)}
        rows={field.kind === "path" ? 6 : 3}
        onChange={(e) => {
          const next = e.target.value;
          setDraft(next);
          if (accepts(field, next)) {
            setError("");
            change(next);
          } else if (field.kind === "polygon") {
            setError("Enter at least three percentage coordinate pairs, separated by commas.");
          } else if (field.kind === "path") {
            setError("Enter a closed SVG path starting with M and ending with Z.");
          } else {
            setError("Text exceeds 16,000 characters.");
          }
        }}
      />
      {error && <small role="alert">{error}</small>}
    </label>
  );
}

export function EditionStudio() {
  const [edition, setEdition] = useState<Edition>(() => {
    const name = new URLSearchParams(location.search).get("edition");
    return isEdition(name) ? name : "impressions";
  });
  function switchEdition(name: Edition) {
    const url = new URL(location.href);
    url.searchParams.set("edition", name);
    history.replaceState(history.state, "", url);
    setEdition(name);
  }
  const [state, setState] = useState<{ kit: Kit; doc: EditionDocument }>();
  const latest = useRef(state);
  latest.current = state;
  const [message, setMessage] = useState("");
  const [active, setActive] = useState("");
  const [preview, setPreview] = useState<Reader>();
  const [size, setSize] = useState("fit");
  const [available, setAvailable] = useState(0);
  const surface = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null),
    input = useRef<HTMLInputElement>(null);
  const pendingImport = useRef<EditionDocument | undefined>(undefined);
  const generation = useRef(0);
  useEffect(() => {
    const controller = new AbortController();
    setState(undefined);
    setPreview(undefined);
    setMessage("");
    loadKit(edition, controller.signal)
      .then(async (kit) => {
        let doc = blank(kit),
          notice = "";
        try {
          const stored =
            pendingImport.current?.edition === edition ? pendingImport.current : await readDraft(edition);
          if (stored) doc = restore(kit, stored);
        } catch (ex) {
          notice = "Local draft unavailable. " + errorText(ex);
        }
        if (controller.signal.aborted) return;
        const imported = pendingImport.current?.edition === edition;
        pendingImport.current = undefined;
        setActive(kit.groups.find((g) => g.category === "Text")!.id);
        setState({ kit, doc });
        setMessage(notice);
        if (imported) persist(doc, "Edition restored.");
      })
      .catch((ex) => {
        if (!controller.signal.aborted) setMessage(errorText(ex));
      });
    return () => {
      controller.abort();
      generation.current++;
    };
  }, [edition]);
  useEffect(() => {
    if (!state || !preview) return;
    let current = true;
    preview.apply(state.doc.values).catch((ex) => {
      if (current) setMessage("Preview: " + errorText(ex));
    });
    return () => {
      current = false;
    };
  }, [state, preview]);
  const kit = state?.kit;
  useEffect(() => {
    const el = surface.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setAvailable(entry!.contentRect.width));
    observer.observe(el);
    return () => observer.disconnect();
  }, [kit]);
  const width = size === "fit" ? available : Number(size);
  const scale = width && available ? Math.min(1, available / width) : 1;
  function persist(doc: EditionDocument, notice = "Draft saved in this browser.") {
    const current = ++generation.current;
    saveDraft(doc)
      .then(() => {
        if (current === generation.current) setMessage(notice);
      })
      .catch(() => {
        if (current === generation.current)
          setMessage("Browser storage unavailable. Use Save edition to keep your changes.");
      });
  }
  function change(group: Group, field: Field, value: Value) {
    const current = latest.current;
    if (!current || current.kit !== state?.kit || !accepts(field, value)) return;
    const values = { ...current.doc.values },
      key = slot(group, field);
    if (
      value === field.initial ||
      (Array.isArray(value) && JSON.stringify(value) === JSON.stringify(field.initial))
    )
      delete values[key];
    else values[key] = value;
    const doc = { ...current.doc, values };
    latest.current = { kit: current.kit, doc };
    setState(latest.current);
    persist(doc);
  }
  function select(id: string) {
    setActive(id);
    preview?.focus(id);
  }
  const group = state?.kit.groups.find((g) => g.id === active);
  const categories = [...new Set(state?.kit.groups.map((g) => g.category))];
  return (
    <article className="elea-frame ss-edition ss-studio" data-elea-spatial="laboratory">
      <header className="ss-studio-title">
        <div>
          <div className="ss-kicker">Studio editions</div>
          <h1>Creative Studio</h1>
        </div>
        {state && (
          <div className="ss-file-actions">
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                download(edition + ".edition.json", JSON.stringify(state.doc), "application/json")
              }
            >
              Save edition
            </Button>
            <Button size="sm" variant="outline" onClick={() => input.current?.click()}>
              Open edition
            </Button>
            <Button
              size="sm"
              disabled={!preview}
              onClick={async () => {
                if (!preview) return;
                try {
                  const proofs = await preview.proofs(state.doc.values);
                  download(edition + ".html", editionHTML(state.kit, state.doc, proofs), "text/html");
                } catch (ex) {
                  setMessage(errorText(ex));
                }
              }}
            >
              Export HTML
            </Button>
            <input
              ref={input}
              hidden
              type="file"
              accept=".json,application/json"
              aria-label="Edition document"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (!file) return;
                const previous = generation.current;
                try {
                  if (file.size > 96_000_000) throw new Error("Edition file is too large.");
                  const parsed = JSON.parse(await file.text());
                  const { kit, doc } = await readEdition(parsed, state.kit);
                  if (previous !== generation.current) return;
                  if (doc.edition === edition) {
                    setState({ kit, doc });
                    persist(doc, "Edition restored.");
                  } else {
                    pendingImport.current = doc;
                    switchEdition(doc.edition);
                  }
                } catch (ex) {
                  setMessage(errorText(ex));
                }
              }}
            />
          </div>
        )}
      </header>
      <div className="ss-tools">
        <StudioSelect
          label="Edition"
          value={edition}
          options={editions.map(value => ({ value, label: titleOf(value) }))}
          onChange={value => { if (isEdition(value)) switchEdition(value); }}
        />
        <StudioSelect
          label="Preview width"
          value={size}
          onChange={setSize}
          options={[
            { value: "fit", label: "Fit the studio" },
            { value: "1280", label: "Desktop · 1280 px" },
            { value: "390", label: "Phone · 390 px" },
          ]}
        />
        <output>{message}</output>
      </div>
      {state && group ? (
        <div className="edition-workbench">
          <aside className="ss-inspector edition-inspector" aria-label="Edition inspector">
            <StudioSelect
              label="Operation"
              value={group.category}
              options={categories.map((c) => ({ value: c, label: c }))}
              onChange={(c) => select(state.kit.groups.find((g) => g.category === c)!.id)}
            />
            <StudioSelect
              label="Target"
              value={group.id}
              options={state.kit.groups
                .filter((g) => g.category === group.category)
                .map((g) => ({ value: g.id, label: g.label }))}
              onChange={select}
            />
            <fieldset key={group.id}>
              <legend>{group.label}</legend>
              {group.fields.map((f) => (
                <FieldEditor
                  key={slot(group, f)}
                  field={f}
                  value={state.doc.values[slot(group, f)] ?? f.initial}
                  change={(v) => change(group, f, v)}
                />
              ))}
            </fieldset>
            <Button
              size="sm"
              variant="outline"
              disabled={!group.fields.some((f) => slot(group, f) in state.doc.values)}
              onClick={() => {
                const values = { ...state.doc.values };
                group.fields.forEach((f) => delete values[slot(group, f)]);
                const doc = { ...state.doc, values };
                setState({ ...state, doc });
                persist(doc);
              }}
            >
              Restore target
            </Button>
          </aside>
          <div className="edition-surface" ref={surface}>
            <iframe
              ref={frame}
              style={{ width: width || "100%", height: 100 / scale + "%", transform: "scale(" + scale + ")" }}
              title={titleOf(edition) + " composition"}
              srcDoc={state.kit.html}
              onLoad={() => {
                const win = frame.current?.contentWindow as EditionWindow | null;
                if (!win?.editionReader) {
                  setMessage("The edition preview could not start.");
                  return;
                }
                setPreview(win.editionReader);
                win.document.addEventListener("dblclick", (e) => {
                  const element = e.target as Element;
                  for (
                    let at = element.closest<HTMLElement>("[data-edition-node]");
                    at;
                    at = at.parentElement?.closest<HTMLElement>("[data-edition-node]") ?? null
                  ) {
                    const nodeId = at.dataset.editionNode;
                    const matches = state.kit.groups.filter((g) => g.node === nodeId);
                    const selected = matches.find((g) =>
                      ["Printing plates", "Text", "Layers", "Photographs"].includes(g.category),
                    );
                    if (selected) {
                      setActive(selected.id);
                      return;
                    }
                  }
                });
                win.document.addEventListener("click", (e) => {
                  const link = (e.target as Element).closest("a[href]");
                  if (link && !link.getAttribute("href")?.startsWith("#")) e.preventDefault();
                });
              }}
            />
          </div>
        </div>
      ) : (
        <p>{message || "Opening composition…"}</p>
      )}
    </article>
  );
}
