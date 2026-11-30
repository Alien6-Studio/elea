// MkDocs provides the page and its fallback text. Vite serves this module in both preview and production.
import "@vitejs/plugin-react/preamble";
import { createElement } from "react";
import { createRoot } from "react-dom/client";
import { MotionPage } from "./src/pages/motion/MotionPage.tsx";

const root = document.getElementById("research-lab");
createRoot(root).render(createElement(MotionPage, { view: root.dataset.view }));
