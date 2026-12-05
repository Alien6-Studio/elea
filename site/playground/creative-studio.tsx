import "@vitejs/plugin-react/preamble";
import { createRoot } from "react-dom/client";
import { EditionStudio } from "./src/spatial-studio/editions/EditionStudio.js";

createRoot(document.getElementById("creative-studio")!).render(<EditionStudio />);
