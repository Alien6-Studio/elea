// A PNG decoder for the screenshots the browser returns: 8-bit greyscale, RGB and RGBA, with or without alpha,
// non-interlaced, all five row filters. It is all the checker reads, so it needs no image library.
import { inflateSync } from "node:zlib";

export interface Bitmap {
  width: number;
  height: number;
  /** RGBA, four bytes a pixel, row by row. */
  data: Uint8Array;
}

const SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const CHANNELS: Record<number, number> = { 0: 1, 2: 3, 4: 2, 6: 4 };

export function decodePng(png: Uint8Array): Bitmap {
  if (!SIGNATURE.every((byte, i) => png[i] === byte)) throw new Error("not a PNG");
  const { width, height, channels, chunks } = readChunks(png);
  const rows = unfilterRows(inflateSync(Buffer.concat(chunks)), width * channels, height, channels);
  // Grey and grey with alpha repeat their one channel; without alpha the pixel is opaque.
  const at = channels < 3 ? [0, 0, 0] : [0, 1, 2];
  const alpha = channels % 2 === 0 ? channels - 1 : -1;
  const data = new Uint8Array(width * height * 4);
  for (let i = 0, j = 0; i < data.length; i += 4, j += channels) {
    data[i] = rows[j + at[0]!]!;
    data[i + 1] = rows[j + at[1]!]!;
    data[i + 2] = rows[j + at[2]!]!;
    data[i + 3] = alpha < 0 ? 255 : rows[j + alpha]!;
  }
  return { width, height, data };
}

function readChunks(png: Uint8Array) {
  const view = new DataView(png.buffer, png.byteOffset, png.byteLength);
  const found = { width: 0, height: 0, channels: 0, chunks: [] as Uint8Array[] };
  for (let at = 8; at < png.length; ) {
    const length = view.getUint32(at);
    const type = String.fromCodePoint(...png.subarray(at + 4, at + 8));
    const body = png.subarray(at + 8, at + 8 + length);
    if (type === "IEND") break;
    if (type === "IHDR") Object.assign(found, readHeader(body));
    else if (type === "IDAT") found.chunks.push(body);
    at += 12 + length;
  }
  return found;
}

function readHeader(body: Uint8Array) {
  const header = new DataView(body.buffer, body.byteOffset, body.byteLength);
  const [depth, color, , , interlace] = body.subarray(8, 13);
  const channels = CHANNELS[color!] ?? 0;
  if (depth !== 8 || !channels || interlace) throw new Error(`unsupported PNG: depth ${depth}, colour type ${color}, interlace ${interlace}`);
  return { width: header.getUint32(0), height: header.getUint32(4), channels };
}

function unfilterRows(raw: Uint8Array, stride: number, height: number, channels: number) {
  const rows = new Uint8Array(stride * height);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)]!;
    const line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    const out = y * stride;
    for (let x = 0; x < stride; x++) {
      const a = x >= channels ? rows[out + x - channels]! : 0;
      const b = y ? rows[out - stride + x]! : 0;
      const c = x >= channels && y ? rows[out - stride + x - channels]! : 0;
      rows[out + x] = (line[x]! + unfilter(filter, a, b, c)) & 0xff;
    }
  }
  return rows;
}

function unfilter(filter: number, a: number, b: number, c: number) {
  switch (filter) {
    case 0: return 0;
    case 1: return a;
    case 2: return b;
    case 3: return (a + b) >> 1;
    case 4: {
      const p = a + b - c;
      const pa = Math.abs(p - a);
      const pb = Math.abs(p - b);
      const pc = Math.abs(p - c);
      if (pa <= pb && pa <= pc) return a;
      return pb <= pc ? b : c;
    }
    default: throw new Error(`unknown PNG filter ${filter}`);
  }
}
