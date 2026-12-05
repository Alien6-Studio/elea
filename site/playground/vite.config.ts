import react from "@vitejs/plugin-react";
import { readFileSync } from "node:fs";
import { defineConfig, type PreviewServer, type ViteDevServer } from "vite";
import { documentedRelease } from "./scripts/repository-metadata.js";

function serveSiteAssets(server: ViteDevServer | PreviewServer) {
  for (const filename of ["glacier.webp", "glacier-560.webp", "harbour-light.webp", "harbour-light-square.webp", ...["architecture", "nature", "night", "portrait", "product"].map(id => "photographs/" + id + ".png")]) {
    server.middlewares.use(`/assets/${filename}`, (_request, response) => {
      response.setHeader("Content-Type", filename.endsWith(".png") ? "image/png" : "image/webp");
      response.end(readFileSync(new URL(`../docs/assets/${filename}`, import.meta.url)));
    });
  }
  server.middlewares.use("/colours", (_request, response) => {
    response.setHeader("Content-Type", "text/html; charset=utf-8");
    response.end(readFileSync(new URL("../docs/colours/index.html", import.meta.url)));
  });
  server.middlewares.use("/assets/site-theme.js", (_request, response) => {
    response.setHeader("Content-Type", "text/javascript; charset=utf-8");
    response.end(readFileSync(new URL("../docs/assets/site-theme.js", import.meta.url)));
  });
}

export default defineConfig({
  base: "/playground/",
  resolve: { dedupe: ["react", "react-dom", "@alien6-studio/elea-ui", "@alien6-studio/elea-graphics"] },
  define: {
    "import.meta.env.VITE_ELEA_REPOSITORY_METADATA": JSON.stringify(
      process.env.VITE_ELEA_REPOSITORY_METADATA || JSON.stringify({ release: documentedRelease() })
    ),
  },
  build: {
    rolldownOptions: {
      input: {
        index: "index.html",
        "glyph-carousel": "glyph-carousel.js",
        "geometry-lab": "geometry-lab.js",
        "light-atlas": "src/pages/light/atlas-canvas.ts",
        "visual-utilities": "visual-utilities.tsx",
        gathering: "gathering.tsx",
        "graphics-studio": "graphics-studio.tsx",
        "materials-studio": "materials-studio.tsx",
        "photographic-lab": "photographic-lab.tsx",
        "light-fields-lab": "light-fields-lab.tsx",
        "motion-lab": "motion-lab.js",
        "visual-hierarchy-lab": "visual-hierarchy-lab.tsx",
        "creative-studio": "creative-studio.tsx",
        "spatial-studio": "spatial-studio.tsx",
        "spatial-example": "spatial-example.ts",
        "composition-lab": "composition-lab.js",
        "interaction-lab": "interaction-lab.tsx",
        "site-profile": "site-profile.js",
      },
      output: { entryFileNames: entry => entry.name === "index" ? "assets/[name]-[hash].js" : "[name].js" },
    },
  },
  plugins: [
    react(),
    {
      name: "site-assets",
      configureServer: serveSiteAssets,
      configurePreviewServer: serveSiteAssets,
    },
  ],
});
