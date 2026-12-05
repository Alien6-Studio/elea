import "@vitejs/plugin-react/preamble";
import { createRoot } from "react-dom/client";
import { creativeStudioPath } from "./src/links.js";
import { isEdition } from "./src/spatial-studio/editions/document.js";
import { Studio } from "./src/spatial-studio/Studio.js";

const url = new URL(location.href);
if (isEdition(url.searchParams.get("edition"))) {
  url.pathname = creativeStudioPath;
  for (const key of ["family", "width", "volume"]) url.searchParams.delete(key);
  location.replace(url.href);
} else {
  createRoot(document.getElementById("spatial-studio")!).render(<Studio />);
}
