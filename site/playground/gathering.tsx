import { hydrateRoot } from "react-dom/client";
import { Gathering } from "./src/components/Gathering";

const root = document.getElementById("gathering");
if (root) hydrateRoot(root, <Gathering />);
