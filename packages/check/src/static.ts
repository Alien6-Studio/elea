// Static compliance: what a page states in its markup and its own sheet, read without a browser. A page tags its
// elements with ELEA's vocabulary and states its content; layout, type, depth and colour belong to ELEA and its tokens.
import { knowsClass, knowsProperty, knowsValue, type Vocabulary } from "./vocabulary.js";

export interface Finding {
  rule: string;
  file: string;
  line: number;
  message: string;
}

export interface StaticOptions {
  /** The most rules a page sheet may hold before it is rebuilding what ELEA composes. */
  maxRules: number;
}

export const defaultStaticOptions: StaticOptions = { maxRules: 24 };

/** Declarations a page sheet never makes: column placement, absolute layering, type size and tracking, negative margins. */
const RESERVED = /^(?:grid-template-columns|grid-column(?:-start|-end)?|grid-row(?:-start|-end)?|grid-area|z-index|outline|font-size|letter-spacing|text-transform)$/;

const NAMED_COLORS = "aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue slategray slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen";
// A colour word stands alone: `tan(` is trigonometry and `--x-red` a name, neither a colour.
const COLOR = new RegExp(
  [
    String.raw`#[0-9a-f]{3,8}\b`,
    String.raw`(?<![\w-])(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\([^()]*(?:\([^()]*\)[^()]*)*\)`,
    String.raw`(?<![\w-])(?:${NAMED_COLORS.replaceAll(" ", "|")})(?![\w(-])`,
  ].join("|"),
  "i",
);

const lineAt = (text: string, offset: number) => {
  let line = 1;
  for (let i = text.indexOf("\n"); i !== -1 && i < offset; i = text.indexOf("\n", i + 1)) line++;
  return line;
};

/** Blanks comments, strings and url() bodies with spaces, so offsets and line numbers still point into the source. */
const OPAQUE = new RegExp([String.raw`/\*[\s\S]*?\*/`, String.raw`"(?:\\.|[^"\\])*"`, String.raw`'(?:\\.|[^'\\])*'`, String.raw`url\([^)]*\)`].join("|"), "g");
const spaces = (text: string) => text.replaceAll(/[^\n]/g, " ");

function blank(css: string) {
  return css.replaceAll(OPAQUE, (match) => (match.startsWith("/*") ? spaces(match) : match[0] + spaces(match.slice(1, -1)) + match.at(-1)));
}

interface Declaration {
  property: string;
  value: string;
  offset: number;
}

function declarations(css: string, base = 0): Declaration[] {
  return [...css.matchAll(/(?<![-\w])([-\w]+)\s*:([^;{}]*)/g)].map((match) => ({ property: match[1]!.toLowerCase(), value: match[2]!.trim(), offset: base + match.index }));
}

// A token read with a literal fallback still puts that literal on the page when the token is missing, so it counts.
const colorIn = (value: string) => COLOR.exec(value)?.[0];

const reserved = (property: string, value: string) =>
  RESERVED.test(property) ||
  (property === "position" && /^(?:absolute|fixed)\b/.test(value)) ||
  (property.startsWith("margin") && /(?:^|\s)(?:-\d|-\.|calc\(\s*-)/.test(value));

function checkDeclaration(declaration: Declaration, report: (offset: number, rule: string, message: string) => void, vocabulary: Vocabulary, inline: boolean) {
  const { property, value, offset } = declaration;
  if (property.startsWith("--elea-") && !knowsProperty(vocabulary, property.slice(2))) report(offset, "vocabulary/property", `${property} is not an ELEA property`);
  for (const [, name] of value.matchAll(/var\(\s*--(elea-[a-z0-9-]+)/g)) {
    if (!knowsProperty(vocabulary, name!)) report(offset, "vocabulary/property", `--${name} is not an ELEA property`);
  }
  if (inline && !property.startsWith("--")) {
    report(offset, "style/inline", `inline ${property}: an inline style carries only custom properties`);
    return;
  }
  // A theme sets ELEA's own tokens; any other literal colour is a colour the tokens do not know.
  const color = property.startsWith("--elea-") ? undefined : colorIn(value);
  if (color) report(offset, "color/literal", `${property} uses ${color}, a colour outside the tokens`);
  if (!inline && reserved(property, value)) {
    report(offset, "style/reserved", `${property}: ${value}: layout, type and depth belong to ELEA primitives`);
  }
}

/** A page sheet: no reserved declaration, no literal colour, ELEA names that exist, and few rules. */
export function checkCss(css: string, file: string, vocabulary: Vocabulary, options: StaticOptions = defaultStaticOptions, at?: { text: string; offset: number }): Finding[] {
  const findings: Finding[] = [];
  const source = at ?? { text: css, offset: 0 };
  const report = (offset: number, rule: string, message: string) => findings.push({ rule, file, line: lineAt(source.text, source.offset + offset), message });
  const clean = blank(css);
  let rules = 0;
  for (const match of clean.matchAll(/(?<=^|[{}])([^{}]*)\{([^{}]*)\}/g)) {
    const selector = match[1]!.trim();
    const bodyOffset = match.index + match[1]!.length + 1;
    if (selector.startsWith("@")) continue;
    rules++;
    // The selector is read from the source: blanking empties the quoted values it names.
    const start = match.index + match[1]!.length - match[1]!.trimStart().length;
    checkSelector(css.slice(start, start + selector.length), start, report, vocabulary);
    // Values are read blanked: a colour word in a font name or a url is not a colour.
    for (const declaration of declarations(match[2]!, bodyOffset)) checkDeclaration(declaration, report, vocabulary, false);
  }
  if (rules > options.maxRules) findings.push({ rule: "style/rules", file, line: 1, message: `${rules} rules, more than ${options.maxRules}: the page is composing what ELEA composes` });
  return findings;
}

function checkSelector(selector: string, offset: number, report: (offset: number, rule: string, message: string) => void, vocabulary: Vocabulary) {
  for (const [, name] of selector.matchAll(/\.(elea-[a-z0-9_]+(?:-[a-z0-9_]+)*)/g)) {
    if (!knowsClass(vocabulary, name!)) report(offset, "vocabulary/class", `.${name} is not an ELEA class`);
  }
  for (const match of selector.matchAll(/\[data-(elea-[a-z0-9-]+)(?![a-z0-9-])([^[\]]*)\]/g)) {
    // What follows the name is nothing, or an operator and a value, quoted either way or bare.
    const name = match[1]!;
    const condition = match[2]!.trim();
    const operator = /^[~|^$*]?=/.exec(condition)?.[0];
    if (condition && !operator) continue;
    const value = operator && condition.slice(operator.length).trim().replace(/^(["'])(.*)\1$/, "$2");
    if (!(name in vocabulary.attributes)) report(offset, "vocabulary/attribute", `data-${name} is not an ELEA attribute`);
    else if (value !== undefined && !knowsValue(vocabulary, name, value)) report(offset, "vocabulary/value", `data-${name}="${value}" is not a value ELEA styles`);
  }
}

interface Tag {
  name: string;
  attributes: { name: string; value: string; offset: number }[];
  offset: number;
  end: number;
}

// An attribute and its value, quoted either way or bare, or the end of the tag.
const ATTRIBUTE = new RegExp([String.raw`\s*([^\s"'>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?`, String.raw`\s*\/?>`].join("|"), "y");

/** The start tag at `i` with its attributes; its end is the offset after `>`. */
function readTag(html: string, i: number, name: string, from: number): Tag {
  const tag: Tag = { name: name.toLowerCase(), attributes: [], offset: i, end: html.length };
  ATTRIBUTE.lastIndex = from;
  for (let match = ATTRIBUTE.exec(html); match; match = ATTRIBUTE.exec(html)) {
    if (!match[1]) {
      tag.end = ATTRIBUTE.lastIndex;
      break;
    }
    tag.attributes.push({ name: match[1].toLowerCase(), value: match[2] ?? match[3] ?? match[4] ?? "", offset: match.index + match[0].length - match[0].trimStart().length });
  }
  return tag;
}

/** The start tags of a document with their attributes, skipping comments, scripts and the bodies of style elements. */
export function tags(html: string): Tag[] {
  const found: Tag[] = [];
  const lower = html.toLowerCase();
  const after = (needle: string, from: number, skip = 0) => {
    const at = lower.indexOf(needle, from);
    return at === -1 ? html.length : at + skip;
  };
  let i = 0;
  while ((i = html.indexOf("<", i)) !== -1) {
    const open = /^<([a-zA-Z][\w-]*)/.exec(html.slice(i, i + 64));
    if (html.startsWith("<!--", i)) i = after("-->", i + 4, 3);
    else if (open) {
      const tag = readTag(html, i, open[1]!, i + open[0].length);
      found.push(tag);
      i = tag.end;
      if (tag.name === "script" || tag.name === "style") {
        const close = after(`</${tag.name}`, i);
        found.push({ name: `/${tag.name}`, attributes: [], offset: i, end: close });
        i = close;
      }
    } else i++;
  }
  return found;
}

function checkAttribute({ name, value, offset }: Tag["attributes"][number], report: (offset: number, rule: string, message: string) => void, vocabulary: Vocabulary) {
  if (name.startsWith("data-elea-")) {
    const key = name.slice(5);
    if (!(key in vocabulary.attributes)) report(offset, "vocabulary/attribute", `${name} is not an ELEA attribute`);
    else if (!knowsValue(vocabulary, key, value)) report(offset, "vocabulary/value", `${name}="${value}" is not a value ELEA styles (${vocabulary.attributes[key]!.join(", ")})`);
  } else if (name === "class") {
    for (const word of value.split(/\s+/)) {
      if (word.startsWith("elea-") && !knowsClass(vocabulary, word)) report(offset, "vocabulary/class", `${word} is not an ELEA class`);
    }
  } else if (name === "style") {
    const base = offset + name.length + 2;
    for (const declaration of declarations(value)) checkDeclaration({ ...declaration, offset: base + declaration.offset }, report, vocabulary, true);
  }
}

/** A page: ELEA attributes, values and classes that exist, inline styles that carry only custom properties, and the page's own style elements. */
export function checkHtml(html: string, file: string, vocabulary: Vocabulary, options: StaticOptions = defaultStaticOptions): Finding[] {
  const findings: Finding[] = [];
  const report = (offset: number, rule: string, message: string) => findings.push({ rule, file, line: lineAt(html, offset), message });
  const all = tags(html);
  all.forEach((tag, index) => {
    if (tag.name === "/style" && all[index - 1]?.name === "style") findings.push(...checkCss(html.slice(tag.offset, tag.end), file, vocabulary, options, { text: html, offset: tag.offset }));
    if (!tag.name.startsWith("/")) for (const attribute of tag.attributes) checkAttribute(attribute, report, vocabulary);
  });
  return findings;
}

/** The stylesheets a page links, as written in its href. */
export function linkedSheets(html: string) {
  return tags(html)
    .filter((tag) => tag.name === "link" && tag.attributes.some((a) => a.name === "rel" && /\bstylesheet\b/i.test(a.value)))
    .map((tag) => tag.attributes.find((a) => a.name === "href")?.value)
    .filter((href): href is string => Boolean(href));
}
