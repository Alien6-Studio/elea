import { projection } from "./optics.mjs";
import { exposePlates } from "./exposure.mjs";
import { bindReaderRange, studioOperations } from "./reader.js";
const slider = document.querySelector("#incidence");
const output = document.querySelector('output[for="incidence"]');
const lip = document.getElementById("lip-image");
const exposure = document.getElementById("exposure-image");

let receiverDistance = 1.9;

function imageUrl(file) {
  return globalThis.editionAsset?.("masterpieces/" + file) ?? new URL(file, import.meta.url).href;
}

function light() {
  const angle = Number(slider.value);
  const suffix = angle === 0 ? "" : "-" + angle;
  lip.src = imageUrl("torsion-detail" + suffix + ".webp");
  exposure.src = receiverDistance === 1.9 ? imageUrl("exposure-" + angle + ".webp") :
    "data:image/svg+xml;charset=utf-8," + encodeURIComponent(projection(angle, false, receiverDistance));
  output.value = (angle > 0 ? "+" : "") + angle + "°";
  slider.setAttribute("aria-valuetext", angle + " degrees");
}
slider.addEventListener("edition:light", ({ detail }) => {
  receiverDistance = detail.distance;
  slider.value = detail.angle;
  light();
});
bindReaderRange(slider, studioOperations.aperture, light);
slider.closest(".control").hidden = false;

exposePlates();
