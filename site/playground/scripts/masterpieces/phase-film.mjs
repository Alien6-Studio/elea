// Render the instrument's equation at 24 frames per second, including both closed endpoints.
import { once } from "node:events";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { trace } from "../../../docs/assets/masterpieces/orbits.mjs";

const output = fileURLToPath(new URL("../../../docs/assets/masterpieces/", import.meta.url));
for (let frame = 0; frame < 96; frame++) {
  const spread = (1 - Math.cos(2 * Math.PI * frame / 95)) / 2;
  const paths = [];
  trace(0, 83, 0, (points, color) => {
    const curve = points.map(([x, y]) => [(140 + 680 * x).toFixed(2), (25 + 490 * y).toFixed(2)].join(",")).join(" ");
    paths.push('<polygon points="' + curve + '" stroke="' + color + '"/>');
  }, 300, spread);
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="960" height="540"><rect width="100%" height="100%" fill="#181523"/><g fill="none" stroke-width="1">' + paths.join("") + '</g></svg>';
  const image = sharp(Buffer.from(svg));
  if (frame === 47) await image.clone().webp({quality: 90}).toFile(join(output, "phase-rest.webp"));
  if (!process.stdout.write(await image.png().toBuffer())) await once(process.stdout, "drain");
}
