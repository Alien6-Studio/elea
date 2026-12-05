import { degrees, type Colour } from "./colour.js";
import type { Field, Stop } from "./model.js";

/**
 * A field of two or three flat blocks, as a hard-stop linear gradient, so it goes through
 * `compileField`, `rasterize`, `cssBackground`, `withPattern` and the qualification tools like any gradient.
 * `angle` is the direction the blocks follow (90 puts them side by side, 180 stacks them);
 * `cuts` are the block edges in (0, 1), ascending, equal parts when absent.
 */
export function flatField(blocks: readonly Colour[], angle = 90, cuts?: readonly number[]): Field {
  if (blocks.length < 2 || blocks.length > 3) throw new RangeError("Declare two or three flat blocks");
  const edges = cuts ?? Array.from({ length: blocks.length - 1 }, (_, i) => (i + 1) / blocks.length);
  if (
    edges.length !== blocks.length - 1 ||
    !edges.every((edge, i) => edge > 0 && edge < 1 && (!i || edge > edges[i - 1]!))
  )
    throw new RangeError("Block edges ascend inside the frame");
  const stops: Stop[] = blocks.flatMap((color, i): Stop[] => [
    { position: i ? edges[i - 1]! : 0, color },
    { position: i < edges.length ? edges[i]! : 1, color },
  ]);
  return { ground: blocks[0]!, layers: [{ kind: "linear", space: "srgb", angle: degrees(angle), stops }] };
}
