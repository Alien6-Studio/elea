import { hydrateRoot } from "react-dom/client";
import { VisualUtilities } from "./src/components/VisualUtilities.js";

const host = document.getElementById("visual-utilities-example");
if (host) hydrateRoot(host, <VisualUtilities />);
