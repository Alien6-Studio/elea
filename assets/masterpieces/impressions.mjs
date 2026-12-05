import { exposePlates } from "./exposure.mjs";
import { bindReaderToggle, studioOperations } from "./reader.js";
const lift = document.getElementById("lift");
const proof = document.querySelector(".proof-window");
lift.hidden = false;
bindReaderToggle(lift, studioOperations.impressions.initial, lifted => proof.classList.toggle("lifted", lifted));

exposePlates();
