// The ELEA vocabulary: every data-elea-* attribute, the values a stylesheet states for it, every elea-* class and
// every --elea-* custom property the packages define or read. It is read from the package sources, never written by
// hand, so the checker knows exactly what the version it ships with provides.

export interface Vocabulary {
  /** Attribute name to the values ELEA styles, or null when any value is valid (a variable, a flag, a value set by script). */
  attributes: Record<string, string[] | null>;
  classes: string[];
  /** Class prefixes completed at run time, as `elea-col-` in `elea-col-${n}`. */
  classPrefixes: string[];
  properties: string[];
  propertyPrefixes: string[];
}

export interface Source {
  path: string;
  text: string;
}

const camelToKebab = (name: string) => name.replaceAll(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
const sorted = (set: Iterable<string>) => [...set].sort((a, b) => a.localeCompare(b));

/** What the sources state so far: attribute values (null once a script or a pattern opens them), classes and properties. */
class Collector {
  readonly values = new Map<string, Set<string> | null>();
  readonly classes = new Set<string>();
  readonly classPrefixes = new Set<string>();
  readonly properties = new Set<string>();
  readonly propertyPrefixes = new Set<string>();

  open(name: string) {
    this.values.set(name, null);
  }

  add(name: string, value?: string) {
    if (!this.values.has(name)) this.values.set(name, new Set());
    const known = this.values.get(name);
    if (known && value !== undefined) known.add(value);
  }

  /** Attributes and custom properties, named the same way in a sheet and a script. */
  readAny(text: string) {
    for (const [, name] of text.matchAll(/data-(elea-[a-z0-9_]+(?:-[a-z0-9_]+)*)/g)) this.add(name!);
    for (const [, name] of text.matchAll(/dataset\.(elea[A-Z][A-Za-z0-9]*)/g)) this.open(camelToKebab(name!));
    for (const [, name, rest] of text.matchAll(/--(elea-[a-z0-9-]*)(\$\{)?/g)) {
      if (rest || name!.endsWith("-")) this.propertyPrefixes.add(name!.replace(/-?$/, "-"));
      else this.properties.add(name!);
    }
  }

  readSheet(text: string) {
    for (const match of text.matchAll(/\[data-(elea-[a-z0-9-]+)(?![a-z0-9-])([^[\]]*)\]/g)) {
      const name = match[1]!;
      // What follows the name is nothing, or an operator and a value, quoted either way or bare; a script escapes the bracket.
      const condition = match[2]!.replace(/\\$/, "").trim();
      const operator = /^[~|^$*]?=/.exec(condition)?.[0];
      const value = operator && condition.slice(operator.length).trim().replace(/^(["'])(.*)\1$/, "$2");
      if (value === undefined) this.add(name, "");
      else if (value.includes("${") || (operator !== "=" && operator !== "~=")) this.open(name);
      else this.add(name, value);
    }
    // A rule for every value but the named ones styles any value: the named ones are variants of a default.
    for (const [, name] of text.matchAll(/\[data-(elea-[a-z0-9-]+)\]:not\(\[data-\1[~|^$*]?=/g)) this.open(name!);
    for (const [, name] of text.matchAll(/\.(elea-[a-z0-9_]+(?:-[a-z0-9_]+)*)/g)) this.classes.add(name!);
  }

  /** A script that sets or reads an attribute decides its values, so the stylesheets do not close it. */
  readScript(text: string) {
    for (const [, name] of text.matchAll(/(?:get|set|has|remove|toggle)Attribute\(\s*["'`]data-(elea-[a-z0-9-]+)/g)) this.open(name!);
    for (const [, name] of text.matchAll(/["'`]data-(elea-[a-z0-9-]+)["'`]\s*[:\]]/g)) this.open(name!);
    for (const [, name] of text.matchAll(/data-(elea-[a-z0-9-]+)=["'`]?\$\{/g)) this.open(name!);
    for (const [, name, template] of text.matchAll(/(?<![\w-])(elea-[a-z0-9_]+(?:-[a-z0-9_]+)*-?)(\$\{)?/g)) {
      if (/^elea-(?:ui|tokens|media|graphics|content|check)\b/.test(name!)) continue;
      if (template || name!.endsWith("-")) this.classPrefixes.add(name!.replace(/-?$/, "-"));
      else this.classes.add(name!);
    }
  }

  /** An attribute no stylesheet gives a value is a flag or a variable: its value is the page's. */
  vocabulary(): Vocabulary {
    const attributes: Record<string, string[] | null> = {};
    for (const [name, set] of [...this.values].sort(([a], [b]) => a.localeCompare(b))) {
      attributes[name] = set && [...set].some((v) => v !== "") ? sorted(set) : null;
    }
    return { attributes, classes: sorted(this.classes), classPrefixes: sorted(this.classPrefixes), properties: sorted(this.properties), propertyPrefixes: sorted(this.propertyPrefixes) };
  }
}

/** Reads the vocabulary from ELEA sources: stylesheets give attribute values, scripts only open them. */
export function collectVocabulary(sources: readonly Source[]): Vocabulary {
  const collector = new Collector();
  for (const { path, text } of sources) {
    collector.readAny(text);
    if (path.endsWith(".css")) collector.readSheet(text);
    else collector.readScript(text);
  }
  return collector.vocabulary();
}

/** A vocabulary extended by a theme built on ELEA: its classes, properties and values join ELEA's. */
export function extendVocabulary(base: Vocabulary, extension: Vocabulary): Vocabulary {
  const union = (a: string[], b: string[]) => [...new Set([...a, ...b])].sort((x, y) => x.localeCompare(y));
  const attributes = { ...base.attributes };
  for (const [name, values] of Object.entries(extension.attributes)) {
    const known = attributes[name];
    if (name in attributes) attributes[name] = known && values ? union(known, values) : null;
    else attributes[name] = values;
  }
  return {
    attributes,
    classes: union(base.classes, extension.classes),
    classPrefixes: union(base.classPrefixes, extension.classPrefixes),
    properties: union(base.properties, extension.properties),
    propertyPrefixes: union(base.propertyPrefixes, extension.propertyPrefixes),
  };
}

export function knowsClass(vocabulary: Vocabulary, name: string) {
  return vocabulary.classes.includes(name) || vocabulary.classPrefixes.some((prefix) => name.startsWith(prefix));
}

export function knowsProperty(vocabulary: Vocabulary, name: string) {
  return vocabulary.properties.includes(name) || vocabulary.propertyPrefixes.some((prefix) => name.startsWith(prefix));
}

/** Whether an attribute value is one ELEA styles; a list attribute (`~=`) is checked word by word. */
export function knowsValue(vocabulary: Vocabulary, name: string, value: string) {
  const values = vocabulary.attributes[name];
  if (!values) return true;
  return value.trim() === "" || value.trim().split(/\s+/).every((word) => values.includes(word));
}
