// Gera ícones provisórios: quadrado verde com um "V" branco. Uso: node scripts/gerar-icones.mjs
import { deflateSync } from "node:zlib";
import { writeFileSync } from "node:fs";

const crcTab = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc = (b) => {
  let c = 0xffffffff;
  for (const x of b) c = crcTab[(c ^ x) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (t, d) => {
  const len = Buffer.alloc(4); len.writeUInt32BE(d.length);
  const td = Buffer.concat([Buffer.from(t), d]);
  const c = Buffer.alloc(4); c.writeUInt32BE(crc(td));
  return Buffer.concat([len, td, c]);
};

function png(n) {
  const raw = Buffer.alloc((n * 3 + 1) * n);
  const meio = n / 2, topo = n * 0.25, base = n * 0.75, esp = n * 0.07;
  for (let y = 0; y < n; y++) {
    const o = y * (n * 3 + 1);
    for (let x = 0; x < n; x++) {
      const t = (y - topo) / (base - topo);
      const dx = t >= 0 && t <= 1 ? (1 - t) * n * 0.22 : -1; // braços do V
      const letra = dx >= 0 && Math.abs(Math.abs(x - meio) - dx) < esp;
      const [r, g, b] = letra ? [255, 255, 255] : [0x0f, 0x4c, 0x4a];
      raw[o + 1 + x * 3] = r; raw[o + 2 + x * 3] = g; raw[o + 3 + x * 3] = b;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(n, 0); ihdr.writeUInt32BE(n, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}

for (const n of [192, 512]) writeFileSync(`public/icone-${n}.png`, png(n));
