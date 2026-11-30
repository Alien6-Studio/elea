import "@vitejs/plugin-react/preamble";
import { createRoot } from "react-dom/client";
import { HierarchyPage } from "./src/pages/hierarchy/HierarchyPage.js";

const root = document.getElementById("research-lab");
if (root) createRoot(root).render(<HierarchyPage atlas={root.dataset.view === "atlas"} />);
