// Generates simple PNG app icons (hub mark on dark background) without any
// image dependencies, by writing raw PNG chunks. Replace with branded icons
// whenever you have them — just keep the same file names.
import { deflateSync } from "node:zlib";
import { writeFileSync, mkdirSync } from "node:fs";

const INK = [17, 21, 28];
const TEAL = [20, 184, 166];
const PAPER = [244, 245, 241];

function crc32(buf) {
  let c,
    table = [];
  for (let n = 0; n < 256; n++) {
    c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  let crc = 0xffffffff;
  for (const b of buf) crc = table[(crc ^ b) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function makeIcon(size) {
  const cx = size / 2;
  const cy = size / 2;
  const ringR = size * 0.22;
  const ringW = size * 0.075;
  const coreR = size * 0.07;
  const satX = size * 0.78;
  const satY = size * 0.22;
  const satR = size * 0.075;

  const rows = [];
  for (let y = 0; y < size; y++) {
    const row = Buffer.alloc(1 + size * 3);
    row[0] = 0; // filter: none
    for (let x = 0; x < size; x++) {
      const dRing = Math.abs(Math.hypot(x - cx, y - cy) - ringR);
      const dCore = Math.hypot(x - cx, y - cy);
      const dSat = Math.hypot(x - satX, y - satY);
      let px = INK;
      if (dRing < ringW / 2 || dCore < coreR) px = TEAL;
      else if (dSat < satR) px = PAPER;
      row[1 + x * 3] = px[0];
      row[1 + x * 3 + 1] = px[1];
      row[1 + x * 3 + 2] = px[2];
    }
    rows.push(row);
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(Buffer.concat(rows))),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

mkdirSync("public/icons", { recursive: true });
writeFileSync("public/icons/icon-192.png", makeIcon(192));
writeFileSync("public/icons/icon-512.png", makeIcon(512));
writeFileSync("public/icons/apple-touch-icon.png", makeIcon(180));
console.log("Icons written to public/icons/");
