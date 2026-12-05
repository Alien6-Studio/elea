import { hydrateRoot } from "react-dom/client";
import { VisualUtilities, WindowPrint } from "./src/components/VisualUtilities.js";

const host = document.getElementById("visual-utilities-example");
if (host) hydrateRoot(host, <VisualUtilities />);

const print = document.getElementById("window-print");
if (print) hydrateRoot(print, <WindowPrint />);
