const commons = "https://commons.wikimedia.org/wiki/File:";
export const photographs = [
  {
    id: "architecture",
    subject: "Architecture",
    title: "Hong Kong façade",
    alt: "Laundry hangs between windows and air conditioners on a weathered apartment façade.",
    credit: "Wilfredor",
    rights: "CC0",
    source: commons + "Building_Facade_in_Hong_Kong.jpg",
  },
  {
    id: "nature",
    subject: "Nature",
    title: "Forest floor",
    alt: "A moss-covered boulder and a fern stand among brown leaves beneath a canopy.",
    credit: "Krishna k. sahh",
    rights: "CC0",
    source: commons + "Moss-covered_boulder_and_ferns_on_a_forest_floor.png",
  },
  {
    id: "portrait",
    subject: "Portrait",
    title: "Eileen Collins",
    alt: "Astronaut Eileen Collins in an orange suit beside her helmet and a model shuttle.",
    credit: "NASA, via scikit-image",
    rights: "Public domain",
    source: "https://scikit-image.org/docs/stable/api/skimage.data.html#skimage.data.astronaut",
  },
  {
    id: "product",
    subject: "Industrial product",
    title: "Camera lens",
    alt: "A black interchangeable camera lens with a thin red ring stands against white.",
    credit: "freestocks.org",
    rights: "CC0",
    source: commons + "Camera_lens_(29030649476).jpg",
  },
  {
    id: "night",
    subject: "Night scene",
    title: "Night traffic",
    alt: "A long exposure follows gold and white light trails along a blue-lit urban road.",
    credit: "Peng LIU",
    rights: "CC0",
    source: commons + "Long_exposure_of_urban_cityscape_at_night.jpg",
  },
] as const;
export type Photograph = (typeof photographs)[number];
export const sourceURL = (id: string) => "/assets/photographs/" + id + ".png";
export const proofURL = (id: string, look: string) => "/assets/photo-proofs/" + look + "-" + id + ".webp";
export const labURL = (id: string, look: string) =>
  "/research/photographic-rendering/laboratory/?subject=" + id + "&treatment=" + look;
