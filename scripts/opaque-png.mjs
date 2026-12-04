import { deflateSync } from "node:zlib";

// PNG uses the reflected IEEE CRC-32 over the chunk type followed by its payload.
// Keep the package build compatible with the full Node 22 line.
const crcTable = Uint32Array.from({ length: 256 }, (_, byte) => {
  let crc = byte;
  for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  return crc;
});
function chunkCRC(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) crc = (crc >>> 8) ^ crcTable[(crc ^ byte) & 255];
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const name = Buffer.from(type);
  const bytes = Buffer.alloc(data.length + 12);
  bytes.writeUInt32BE(data.length);
  name.copy(bytes, 4);
  data.copy(bytes, 8);
  bytes.writeUInt32BE(chunkCRC(bytes.subarray(4, data.length + 8)), data.length + 8);
  return bytes;
}
export function encodeOpaquePNG(data, width, height) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = 2;
  const stride = 3 * width + 1;
  const rows = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    rows[y * stride] = 1;
    for (let x = 0; x < width; x++) {
      const offset = (y * width + x) * 4;
      for (let c = 0; c < 3; c++) rows[y * stride + 1 + x * 3 + c] = data[offset + c] - (x ? data[offset + c - 4] : 0);
    }
  }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", header),
    chunk("sRGB", Buffer.from([0])),
    chunk("IDAT", deflateSync(rows)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}
