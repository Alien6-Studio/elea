import { createRoot } from "react-dom/client";
import { Atlas } from "./src/graphics/Atlas.js";
import { Studio } from "./src/graphics/Studio.js";
import { plates } from "./src/graphics/specimens.js";
const host = document.getElementById("research-lab");
if (host) {
  const id = new URLSearchParams(location.search).get("plate") ?? "envelope";
  createRoot(host).render(
    host.dataset.view === "atlas" ? (
      <Atlas />
    ) : (
      <Studio initial={Object.hasOwn(plates, id) ? plates[id] : plates.envelope} />
    ),
  );
}
