import type { Field, Gradient, Layer, Stop } from "./model.js";
import type { Space } from "./colour.js";
import { gradientField, type FieldPattern } from "./pattern.js";
import type { Material } from "./material.js";

export type Family = "Blue Hour" | "Solaris" | "Pelagic" | "Mineral" | "Iridescence" | "Ember" | "Alabaster" | "Nocturne";
export type Use = "Page" | "Surface" | "Graphic";
export interface Composition { id: string; family: Family; title: string; use: Use; note: string; gradient: Field; pattern: FieldPattern; field: Field }
type Knot = readonly [number, string];
const stops = (knots: Knot[]): Stop[] => knots.map(([position,color]) => ({position, color:"#"+color}));
const line = (angle: number, space: Space, ...knots: Knot[]): Gradient => ({kind:"linear", angle, space, stops:stops(knots)});
const fan = (x: number,y: number,angle: number,...knots: Knot[]): Gradient =>
  ({kind:"conic", centre:{x,y}, angle, space:"oklab", stops:stops(knots)});
const net = (...rows: string[][]): Layer => ({kind:"mesh", rows:rows.map(row => row.map(c => "#"+c))});
type Slug<S extends string> = S extends `${infer Word} ${infer Rest}` ? `${Lowercase<Word>}-${Slug<Rest>}` : Lowercase<S>;
function plate<T extends string>(family: Family, title: T, use: Use, note: string, field: Field, print: Material): Composition & { id: Slug<T> } {
  const gradient = gradientField(field);
  const pattern: FieldPattern = {
    ...(field.mosaic && { mosaic: field.mosaic }),
    material: { drawing: 2, scale: "short-edge", fade: 0.12, ...print },
  };
  return { id: title.toLowerCase().replaceAll(" ", "-") as Slug<T>, family, title, use, note,
    gradient, pattern, field: { ...gradient, ...pattern } };
}

export const compositions = [
  plate("Blue Hour", "West window", "Page",
    "Indigo opens into faded lilac, shell pink and the last apricot light.", {
    ground: "#192537",
    layers: [
      line(177,"oklab",[0,"20284a"],[0.24,"494469"],[0.53,"967da0"],[0.78,"d9a8ac"],[1,"fed098"])
    ],
  }, {kind:"engraving",frequency:34,strength:0.32,seed:17,ink:"#d8cedd"}),
  plate("Ember", "Red earth", "Surface",
    "A thread of clay warms a passage from charred bark through walnut to flax.", {
    ground: "#764236",
    layers: [
      line(184,"oklab",[0,"282420"],[0.24,"433830"],[0.47,"786455"],[0.68,"ad9782"],[0.84,"c5b7a4"],[1,"e1d5bf"])
    ],
  }, {kind:"currents",frequency:31,strength:0.23,seed:8,ink:"#c6bda8"}),
  plate("Mineral", "Pumice", "Surface",
    "A band of pale chalk interrupts the passage from blue graphite into charcoal.", {
    ground: "#c2b9a2",
    layers: [
      line(174,"oklab",[0,"414958"],[0.23,"92949a"],[0.48,"eae2ca"],[0.61,"c5c0b7"],[0.8,"787b89"],[1,"28303d"])
    ],
  }, {kind:"aquatint",frequency:62,strength:0.28,seed:80,ink:"#585963"}),
  plate("Solaris", "Heat shelf", "Graphic",
    "Night blue crosses a bank of silver air, then breaks into mandarin and burnt orange.", {
    ground: "#ae5327",
    layers: [
      line(180,"oklab",[0,"101e37"],[0.22,"304b70"],[0.45,"8da6b6"],[0.62,"efe0aa"],[0.82,"f0a462"],[1,"d76023"])
    ],
  }, {kind:"numerals",frequency:23,strength:0.18,seed:46,ink:"#b4bfd2"}),
  plate("Blue Hour", "Indigo ledger", "Surface",
    "A cool harbour blue gives way to smoky mauve and reflected shell pink.", {
    ground: "#192740",
    layers: [
      line(165,"srgb-linear",[0,"172336"],[0.26,"344959"],[0.51,"747a8d"],[0.73,"ac939e"],[1,"e4b7a7"])
    ],
  }, {kind:"rings",frequency:25,strength:0.44,seed:39,ink:"#c7c0c6"}),
  plate("Mineral", "Verdigris bed", "Graphic",
    "Pale lichen sinks through sage and oxidised green to a nearly black foot.", {
    ground: "#57685b",
    layers: [
      net(["eeeacb","dce5ce","ccddc8"],["c9cc94","a5ba98","8da595"],["79976e","54785d","526b5c"],["2e5240","263e32","354633"],["121e19","0c1a14","22291a"])
    ],
  }, {kind:"engraving",frequency:36,strength:0.37,seed:59,ink:"#465b48"}),
  plate("Solaris", "Saffron paper", "Surface",
    "Rice paper runs through citron and young olive to the green of tea leaves.", {
    ground: "#edd58c",
    layers: [
      line(178,"srgb-linear",[0,"f5efd2"],[0.22,"e8e3a9"],[0.48,"d7cf71"],[0.67,"b4bf68"],[0.83,"96a65d"],[1,"627744"])
    ],
  }, {kind:"triangles",frequency:22,strength:0.47,seed:27,ink:"#818541"}),
  plate("Pelagic", "Estuary glass", "Surface",
    "Sky blue enters the estuary through a milk-green tide and a bank of reeds.", {
    ground: "#577d79",
    layers: [
      line(187,"oklab",[0,"95b9db"],[0.22,"afcdd4"],[0.43,"bedcc1"],[0.62,"91c692"],[0.83,"52925d"],[1,"234e36"])
    ],
  }, {kind:"halftone",frequency:29,strength:0.43,seed:23,ink:"#55816b"}),
  plate("Pelagic", "Littoral section", "Graphic",
    "Dark slate gives way to blue silt, bleached water and the warm reed bed.", {
    ground: "#27494c",
    layers: [
      line(174,"oklab",[0,"152b45"],[0.25,"3c6481"],[0.47,"8cbac6"],[0.64,"cfdbc1"],[0.79,"afc799"],[1,"738b5a"])
    ],
  }, {kind:"halftone",frequency:34,strength:0.3,seed:15,ink:"#a3c6b8"}),
  plate("Nocturne", "Night instrument", "Surface",
    "Pine black opens through petroleum green into an olive and brass light.", {
    ground: "#152321",
    layers: [
      line(181,"oklab",[0,"0b1c19"],[0.27,"234c43"],[0.52,"657c62"],[0.76,"a9a369"],[1,"d5ca85"])
    ],
  }, {kind:"woven",frequency:30,strength:0.21,seed:22,ink:"#78866d"}),
  plate("Pelagic", "Sounding line", "Page",
    "A pale tidal current turns through jade and bottle glass into the blue-black deep.", {
    ground: "#082934",
    layers: [
      net(["d9e8d2","b9daca","99c9c4"],["87b6a4","a2cbb5","77b5b3"],["427d74","4d9486","589b95"],["20565b","236362","246065"],["152c43","112f3e","163b45"])
    ],
  }, {kind:"currents",frequency:27,strength:0.29,seed:52,ink:"#9cc9bb"}),
  plate("Pelagic", "Salt pan", "Page",
    "A chalk-white shore takes on a blush of salt pink before the water turns turquoise and deep teal.", {
    ground: "#e6dac9",
    layers: [
      net(["eee8d5","f3ecdd","e6ded2"],["d2abad","e7c2b9","e9d1c5"],["9eb8ae","bed2bd","d6d4bb"],
        ["5caaa6","79bcaf","a2c2a7"],["285f68","367d7d","68988b"])
    ],
  }, {kind:"aquatint",frequency:65,strength:0.19,seed:95,ink:"#827881"}),
  plate("Alabaster", "Borrowed daylight", "Page",
    "Pale shell gives way to warm limestone, then a soft celadon seam.", {
    ground: "#ddd5c5",
    layers: [
      net(["fae4ce","fff0df","f1dcca"],["e3c2a8","f6dfc3","ead0b5"],["c1bba7","e9e9cc","c8d0b9"],["9aada2","c7d7bc","b8c5ac"],["809796","a6bba8","94aaa3"])
    ],
  }, {kind:"aquatint",frequency:67,strength:0.17,seed:91,ink:"#988f78"}),
  plate("Alabaster", "Cut chalk", "Graphic",
    "A peach wash cools through mauve mist to the blue of a shadowed ledge.", {
    ground: "#d1c7bb",
    layers: [
      line(175,"oklab",[0,"f6eee7"],[0.23,"efc7b5"],[0.44,"d4b8bc"],[0.64,"b1b8cc"],[0.82,"8097b6"],[1,"495979"])
    ],
  }, {kind:"strata",frequency:12,strength:0.21,seed:34,ink:"#a3aabd"}),
  plate("Alabaster", "Reading plaster", "Surface",
    "Cold white plaster drops into rain grey, slate and a final ink edge.", {
    ground: "#e6e3d6",
    layers: [
      line(180,"oklab",[0,"edf2ed"],[0.26,"d4dfe2"],[0.48,"acb7bd"],[0.73,"687689"],[1,"2c3545"])
    ],
  }, {kind:"numerals",frequency:24,strength:0.23,seed:54,ink:"#b5c3c4"}),
  plate("Nocturne", "Carbon paper", "Surface",
    "Buff paper slips into a narrow violet fold. Below it, blue-black ink spreads from edge to edge.", {
    ground: "#202531",
    layers: [
      line(176,"oklab",[0,"f0deba"],[.28,"cfbb9f"],[.46,"99919e"],[.52,"706585"],[.68,"49485c"],[.86,"333643"],[1,"1c2231"])
    ],
  }, {kind:"scanlines",frequency:53,strength:0.17,seed:33,ink:"#a49994"}),
  plate("Blue Hour", "Ferry signal", "Graphic",
    "A band of lantern gold crosses blue smoke before the colour cools into ash.", {
    ground: "#1b2541",
    layers: [
      line(178,"oklab",[0,"28364e"],[0.26,"63657c"],[0.5,"a49792"],[0.67,"e6c58e"],[0.81,"c6a9a3"],[1,"827f91"])
    ],
  }, {kind:"halftone",frequency:32,strength:0.3,seed:62,ink:"#e2d5b5"}),
  plate("Blue Hour", "Glass landing", "Page",
    "A cool glazed landing takes the colour of the sand at its lower edge.", {
    ground: "#18283c",
    layers: [
      net(["213c59","354e6e","4c657e"],["6a8c9f","839baa","9aaab0"],["bdbdaf","d9d2b2","c7c4ab"],["cfad81","e3bc85","d0a167"],["9e744f","b08756","b5764c"])
    ],
  }, {kind:"aquatint",frequency:56,strength:0.24,seed:9,ink:"#b4a58c"}),
  plate("Alabaster", "Vein register", "Graphic",
    "Thin beds of grey limestone lie between longer passages of polished ivory.", {
    ground: "#e8decf",
    layers: [
      line(156,"oklab",[0,"ede8db"],[0.3,"e2d9c9"],[0.41,"c9c4b8"],[0.41,"b8b7ab"],[0.48,"c0bdb3"],[0.48,"dbd5c7"],[0.74,"dad1c0"],[1,"c7c7bd"])
    ],
  }, {kind:"currents",frequency:33,strength:0.26,seed:87,ink:"#898a7e"}),
  plate("Mineral", "Cleavage", "Graphic",
    "A fine triangular screen runs through powder blue, pale clay and terracotta.", {
    ground: "#55625d",
    layers: [
      line(160,"oklab",[0,"a8c0cf"],[0.37,"e3d7c8"],[0.56,"e6bca7"],[0.78,"db8765"],[1,"b34c37"])
    ],
  }, {kind:"triangles",frequency:32,strength:0.24,seed:6,ink:"#857a79"}),
  plate("Iridescence", "Shell interior", "Surface",
    "Pale rose travels through warm pearl to a pool of lilac-grey shadow.", {
    ground: "#ccc2bf",
    layers: [
      line(167,"oklab",[0,"bca7b5"],[0.22,"efd4c7"],[0.42,"fae9cf"],[0.58,"dbe1ce"],[0.79,"c5bfca"],[1,"8d819c"])
    ],
  }, {kind:"aquatint",frequency:72,strength:0.19,seed:18,ink:"#9f919e"}),
  plate("Iridescence", "Peacock silk", "Graphic",
    "Mulberry crosses peacock blue and bottle green. A narrow pistachio interval loosens into pale gold.", {
    ground: "#283e40",
    layers: [
      line(164,"oklab",[0,"573d59"],[.18,"485574"],[.37,"28697b"],[.55,"317a6e"],[.73,"88aa78"],[.85,"bcc58c"],[1,"dfc991"])
    ],
  }, {kind:"woven",frequency:41,strength:0.24,seed:58,ink:"#aaad9f"}),
  plate("Iridescence", "Nacre fold", "Page",
    "Milk, copper and celadon trade places across an angled fold.", {
    ground: "#d3c7b9",
    layers: [
      line(125,"oklab",[0,"707987"],[.23,"b4adc4"],[.38,"e6bca9"],[.48,"f4e7b6"],[.55,"b3d9c7"],[.74,"a4b8cd"],[1,"7c839d"])
    ],
  }, {kind:"diamonds",frequency:32,strength:0.32,seed:21,ink:"#b69caa"}),
  plate("Solaris", "Gnomon", "Graphic",
    "Wide planes carry straw yellow through ochre into olive shadow.", {
    ground: "#924827",
    layers: [
      line(169,"oklab",[0,"f4e3b2"],[.29,"ebc477"],[.53,"cea25b"],[.78,"af9556"],[1,"888355"]),
      fan(-.25,.78,15,[0,"5f654138"],[.17,"5f654138"],[.17,"f1c77430"],[.32,"f1c77430"],[.32,"aa735726"],[1,"aa735726"])
    ],
  }, {kind:"engraving",frequency:28,strength:0.24,seed:31,ink:"#9c8052"}),
  plate("Mineral", "Oxide fault", "Page",
    "Bottle-green slate gives way to two adjoining strata of rose ochre and rust.", {
    ground: "#384446",
    layers: [
      line(158,"oklab",[0,"294449"],[0.32,"6d897c"],[0.47,"b3b69b"],[0.5,"c3ac8c"],[0.5,"946e5d"],[0.75,"a87c66"],[1,"d9b795"])
    ],
  }, {kind:"strata",frequency:21,strength:0.24,seed:66,ink:"#a48876"}),
  plate("Iridescence", "Interleaf", "Graphic",
    "Peach and dusty lilac give way to a narrow wash of mint and a mulberry foot.", {
    ground: "#adabad",
    layers: [
      line(174,"oklab",[0,"f1ccae"],[0.27,"cda6ba"],[0.46,"d8cad2"],[0.66,"a3c6b5"],[0.81,"9ca2a4"],[1,"74566d"])
    ],
  }, {kind:"woven",frequency:35,strength:0.19,seed:12,ink:"#a28f9d"}),
  plate("Iridescence", "Oil aperture", "Graphic",
    "A thin copper turn lifts from petrol blue into plum and green-gold.", {
    ground: "#233942",
    layers: [
      line(171,"oklab",[0,"163d46"],[0.24,"3b7476"],[0.43,"acac80"],[0.5,"e9b97e"],[0.65,"ad7483"],[0.84,"836b8c"],[1,"727e78"])
    ],
  }, {kind:"rings",frequency:27,strength:0.36,seed:60,ink:"#b4b8a2"}),
  plate("Pelagic", "Pressure bell", "Graphic",
    "Small tesserae carry the colour of deep water up through jade into a pale tidal green.", {
    ground: "#0b2529",
    layers: [
      net(["15394d","203849","24414b"],["205264","317176","488a87"],["397782","8abfb1","65a69a"],["a4c7a8","d0d5aa","8ba991"],["457f73","689b85","326666"])
    ],
    mosaic: {shape:"squares",cells:30,mix:0.22},
  }, {kind:"halftone",frequency:30,strength:0.38,seed:13,ink:"#98cabb"}),
  plate("Nocturne", "Sodium quay", "Page",
    "Staggered courses rise from brass and grey olive into the inky blues of the quay.", {
    ground: "#111e26",
    layers: [
      net(["202737","253546","152838"],["394550","304d59","496774"],["697a78","718c88","517478"],["aa9871","baa473","9d916d"],["d2b776","b09060","90764e"])
    ],
    mosaic: {shape:"bricks",cells:31,mix:0.22},
  }, {kind:"woven",frequency:31,strength:0.26,seed:72,ink:"#b1a68b"}),
  plate("Ember", "Carbon cut", "Graphic",
    "Fine triangular marks turn from blue charcoal to wine, fired clay and pale copper.", {
    ground: "#201e23",
    layers: [
      net(["292632","363040","272a34"],["513541","60404e","654449"],["763d46","985457","ae6a55"],["aa6958","ca8969","d5a076"],["cd9987","dfaf94","f0c6a0"])
    ],
    mosaic: {shape:"triangles",cells:26,mix:0.22},
  }, {kind:"triangles",frequency:26,strength:0.34,seed:5,ink:"#c89d93"}),
  plate("Solaris", "Occultation", "Page",
    "A fine diamond screen carries pale gold through apricot and red ochre into the cool plum of the lower edge.", {
    ground: "#25131b",
    layers: [
      line(144,"oklab",[0,"f4deaa"],[.21,"eab669"],[.43,"d88254"],[.62,"b15a51"],[.83,"744355"],[1,"43334d"]),
      line(65,"oklab",[0,"58446340"],[.43,"9b67540a"],[1,"f5d89447"])
    ],
    mosaic: {shape:"diamonds",cells:24,mix:0.22},
  }, {kind:"diamonds",frequency:38,strength:0.31,seed:41,ink:"#965d68"}),
  plate("Ember", "Kiln mouth", "Page",
    "Plum-black brick warms through red earth and ends in a wash of burnt apricot.", {
    ground: "#271a21",
    layers: [
      line(166,"oklab",[0,"211727"],[0.28,"432634"],[0.52,"803b39"],[0.72,"b75b3e"],[1,"e19d6b"])
    ],
  }, {kind:"diamonds",frequency:25,strength:0.37,seed:53,ink:"#daad84"}),
  plate("Ember", "Madder lake", "Graphic",
    "Flax gives way to coral and carmine. A longer oxblood interval brings the colour to rest.", {
    ground: "#612c38",
    layers: [
      line(183,"oklab",[0,"f1d8ae"],[.21,"eabb9c"],[.43,"d48178"],[.6,"b64c59"],[.78,"822e43"],[1,"482738"])
    ],
  }, {kind:"diamonds",frequency:37,strength:0.25,seed:71,ink:"#aa7570"}),
  plate("Ember", "Cooling bed", "Graphic",
    "Smoked umber cools through saddle leather and biscuit to the colour of raw linen.", {
    ground: "#352a33",
    layers: [
      line(165,"oklab",[0,"362d32"],[0.26,"675044"],[0.49,"a17856"],[0.75,"ccb18c"],[1,"eee2c9"])
    ],
  }, {kind:"aquatint",frequency:62,strength:0.29,seed:11,ink:"#9b8876"}),
  plate("Nocturne", "Occult beacon", "Graphic",
    "Black cherry opens into raspberry, dusty orchid and the pale pink of the morning sky.", {
    ground: "#141b2a",
    layers: [
      line(172,"oklab",[0,"1f2031"],[0.27,"53283f"],[0.52,"933856"],[0.73,"be7d98"],[1,"e8cfd5"])
    ],
  }, {kind:"rings",frequency:32,strength:0.37,seed:92,ink:"#cba3b1"}),
  plate("Nocturne", "Afterimage", "Graphic",
    "Mulberry and vermilion dissolve through ash rose into pale blue light.", {
    ground: "#201d29",
    layers: [
      net(["381b32","43223f","282136"],["843347","9c374a","b14d55"],["bd6c69","ce786a","d89584"],["a4afb7","acbbbf","c4c6c7"],["b7d9db","cee3dc","d6e0d9"])
    ],
  }, {kind:"scanlines",frequency:47,strength:0.24,seed:44,ink:"#bd9fab"}),
] as const;
export type GradientId = (typeof compositions)[number]["id"];

export const reviewTitles = ["West window","Occultation","Gnomon","Sounding line","Pressure bell","Oxide fault",
  "Nacre fold","Shell interior","Kiln mouth","Borrowed daylight","Vein register","Sodium quay"] as const;

/** Resolve the same public identifier used by an atlas plate, lab URL and token download. */
export function getComposition(id: string): Composition | undefined {
  return compositions.find(plate => plate.id === id);
}
