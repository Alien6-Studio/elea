import { createElement } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { ProofSheet } from "./src/spatial/ProofSheet.js";

import { LayoutSettings } from "./src/spatial/LayoutSettings.js";

const settings = document.getElementById("spatial-layout-settings");
if (settings) createRoot(settings).render(createElement(LayoutSettings));

const model = JSON.parse(document.getElementById("proof-model")!.textContent!);
hydrateRoot(document.getElementById("spatial-example")!, createElement(ProofSheet, { model }));
