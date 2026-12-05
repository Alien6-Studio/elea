import { exposePlates } from "./exposure.mjs";
const lift = document.getElementById("lift");
const proof = document.querySelector(".proof-window");
lift.hidden = false;
lift.addEventListener("click", () => {
  const lifted = proof.classList.toggle("lifted");
  lift.setAttribute("aria-pressed", String(lifted));
});

exposePlates();
