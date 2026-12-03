import "@vitejs/plugin-react/preamble";
import { createRoot } from "react-dom/client";
import { Studio } from "./src/spatial-studio/Studio.js";

createRoot(document.getElementById("spatial-studio")!).render(<Studio />);
