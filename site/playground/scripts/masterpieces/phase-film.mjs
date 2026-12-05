// Stream PNG frames with backpressure so a film can be encoded without staging images.
import { once } from "node:events";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import sharp from "sharp";
import { weavePlate } from "../../../../packages/ui/instruments/plates.mjs";

const { values } = parseArgs({ options: {
  frames: { type: "string", default: "96" }, threads: { type: "string", default: "83" },
  winding: { type: "string", default: "2:3" }, poster: { type: "string" },
} });
const frames = Number(values.frames);
if (!Number.isInteger(frames) || frames < 2 || frames > 2400) throw new RangeError("Choose 2–2400 frames");
const poster = values.poster ?? fileURLToPath(new URL("../../../docs/assets/masterpieces/phase-rest.webp", import.meta.url));
for (let frame = 0; frame < frames; frame++) {
  const phase = 360 * frame / (frames - 1);
  const image = sharp(Buffer.from(weavePlate({ phase, winding: values.winding, threads: Number(values.threads) })));
  if (frame === Math.floor((frames - 1) / 2)) await image.clone().webp({quality: 90}).toFile(poster);
  if (!process.stdout.write(await image.png().toBuffer())) await once(process.stdout, "drain");
}
