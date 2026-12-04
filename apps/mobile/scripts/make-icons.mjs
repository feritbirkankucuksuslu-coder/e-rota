import { mkdirSync, writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { encode } from 'fast-png';

// Logo.tsx'teki konum iğnesi + şimşek tasarımı (viewBox 48x48), tema renkleri src/theme.ts'ten.
const BG = '#050a14';
const defs = `<defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#22d3ee"/><stop offset="1" stop-color="#4ade80"/></linearGradient></defs>`;
const pin = `<path d="M24 3C14 3 7 10 7 19c0 12 17 26 17 26s17-14 17-26C41 10 34 3 24 3Z" fill="none" stroke="url(#lg)" stroke-width="2.6" stroke-linejoin="round"/>`;
const bolt = `<path d="M27 9 16 23h7l-2 12 12-16h-8Z" fill="url(#lg)"/>`;
const glyph = pin + bolt;

/** scale: glifin tuval içindeki oranı; bg: dolgu rengi (null = saydam). */
function svg(size, scale, bg) {
  const s = (size * scale) / 48;
  const off = (size - 48 * s) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${defs}${
    bg ? `<rect width="${size}" height="${size}" fill="${bg}"/>` : ''
  }<g transform="translate(${off} ${off}) scale(${s})">${glyph}</g></svg>`;
}

const out = (name, size, scale, bg) => {
  const img = new Resvg(svg(size, scale, bg), { fitTo: { mode: 'width', value: size } }).render();
  let png;
  if (bg) {
    // Opak zeminli simge: RGBA -> RGB (alfa kanalı yok; mağaza gereği). Zemin opak olduğundan kayıp olmaz.
    const rgba = img.pixels;
    const rgb = new Uint8Array(size * size * 3);
    for (let i = 0, j = 0; i < rgba.length; i += 4) {
      rgb[j++] = rgba[i];
      rgb[j++] = rgba[i + 1];
      rgb[j++] = rgba[i + 2];
    }
    png = encode({ width: size, height: size, data: rgb, channels: 3, depth: 8 });
  } else {
    png = img.asPng();
  }
  writeFileSync(new URL(`../assets/${name}`, import.meta.url), png);
  console.log(`${name} ${size}x${size}`);
};

mkdirSync(new URL('../assets/', import.meta.url), { recursive: true });
out('icon.png', 1024, 0.78, BG);
out('adaptive-icon.png', 1024, 0.56, null); // Android güvenli bölge (~%66) içinde kalır
out('splash-icon.png', 1024, 0.9, null);
out('favicon.png', 48, 0.92, BG);
