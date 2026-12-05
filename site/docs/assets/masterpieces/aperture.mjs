import { exposePlates } from "./exposure.mjs";
const slider = document.querySelector("#incidence");
const output = document.querySelector('output[for="incidence"]');
const lip = document.getElementById("lip-image");
const exposure = document.getElementById("exposure-image");

function light() {
  const angle = Number(slider.value);
  const suffix = angle === 0 ? "" : "-" + angle;
  lip.src = new URL("torsion-detail" + suffix + ".webp", import.meta.url).href;
  exposure.src = new URL("exposure-" + angle + ".webp", import.meta.url).href;
  output.value = (angle > 0 ? "+" : "") + angle + "°";
  slider.setAttribute("aria-valuetext", angle + " degrees");
}
slider.addEventListener("input", light);
light();
slider.closest(".control").hidden = false;

exposePlates();
