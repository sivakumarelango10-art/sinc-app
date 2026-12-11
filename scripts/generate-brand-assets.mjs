// Generates the web brand assets from the official SINC lockup (public/images/sinc-corporate-logo.png).
// Nothing is redrawn: the emblem and the wordmark are cut out of the official artwork, trimmed and resized.
//
//   node scripts/generate-brand-assets.mjs
//
// Output (public/brand/):
//   sinc-emblem-{64,128,256,512}.png / .webp   emblem on transparency
//   sinc-wordmark.png / .webp                   official "SINC" wordmark (navy, for light surfaces)
//   sinc-wordmark-light.png / .webp             same artwork tinted white, for dark surfaces
//   favicon-32.png, favicon-48.png, apple-touch-icon.png (180), icon-192.png, icon-512.png, icon-maskable-512.png
import fs from 'node:fs';
import sharp from 'sharp';

const SRC = 'public/images/sinc-corporate-logo.png';
const OUT = 'public/brand';
fs.mkdirSync(OUT, { recursive: true });

const meta = await sharp(SRC).metadata();
// Row bands measured from the alpha channel: emblem 105–902, wordmark 953–1164 (of 1254).
const EMBLEM = { left: 0, top: 96, width: meta.width, height: 816 };
const WORDMARK = { left: 0, top: 944, width: meta.width, height: 230 };

const cut = async (region) => sharp(await sharp(SRC).extract(region).png().toBuffer()).trim({ threshold: 10 }).png().toBuffer();
const emblem = await cut(EMBLEM);
const wordmark = await cut(WORDMARK);

// Square, padded emblem master so every size keeps the original proportions.
const em = await sharp(emblem).metadata();
const side = Math.max(em.width, em.height);
const pad = Math.round(side * 0.04);
const emblemSquare = await sharp(emblem)
  .extend({
    top: Math.floor((side - em.height) / 2) + pad,
    bottom: Math.ceil((side - em.height) / 2) + pad,
    left: Math.floor((side - em.width) / 2) + pad,
    right: Math.ceil((side - em.width) / 2) + pad,
    background: { r: 0, g: 0, b: 0, alpha: 0 },
  })
  .png()
  .toBuffer();

for (const size of [64, 128, 256, 512]) {
  const img = sharp(emblemSquare).resize(size, size, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } });
  await img.clone().png({ compressionLevel: 9 }).toFile(`${OUT}/sinc-emblem-${size}.png`);
  await img.clone().webp({ quality: 90, alphaQuality: 100 }).toFile(`${OUT}/sinc-emblem-${size}.webp`);
}

// Wordmark at 2x for a 28px display height.
const wm = sharp(wordmark).resize({ height: 112 });
await wm.clone().png({ compressionLevel: 9 }).toFile(`${OUT}/sinc-wordmark.png`);
await wm.clone().webp({ quality: 92, alphaQuality: 100 }).toFile(`${OUT}/sinc-wordmark.webp`);

// Light variant: keep the artwork's alpha, fill with near-white so it reads on dark surfaces.
const wmBuf = await wm.clone().ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const { data, info } = wmBuf;
const light = Buffer.alloc(data.length);
for (let i = 0; i < data.length; i += 4) {
  // Preserve the artwork's internal shading as a subtle tone (0.86–1.0 of white).
  const lum = (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) / 255;
  const v = Math.round(255 * (0.86 + 0.14 * Math.min(1, lum * 2.2)));
  light[i] = v; light[i + 1] = v; light[i + 2] = Math.min(255, v + 4); light[i + 3] = data[i + 3];
}
const lightImg = sharp(light, { raw: { width: info.width, height: info.height, channels: 4 } });
await lightImg.clone().png({ compressionLevel: 9 }).toFile(`${OUT}/sinc-wordmark-light.png`);
await lightImg.clone().webp({ quality: 92, alphaQuality: 100 }).toFile(`${OUT}/sinc-wordmark-light.webp`);

// Browser and app icons.
for (const size of [32, 48]) {
  await sharp(emblemSquare).resize(size, size, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toFile(`${OUT}/favicon-${size}.png`);
}
const onPlate = async (size, inset, file) => {
  const inner = Math.round(size * (1 - inset * 2));
  const glyph = await sharp(emblemSquare).resize(inner, inner, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
  await sharp({ create: { width: size, height: size, channels: 4, background: '#FFFFFF' } })
    .composite([{ input: glyph, gravity: 'center' }])
    .png()
    .toFile(file);
};
await onPlate(180, 0.1, `${OUT}/apple-touch-icon.png`);
await onPlate(192, 0.08, `${OUT}/icon-192.png`);
await onPlate(512, 0.08, `${OUT}/icon-512.png`);
await onPlate(512, 0.18, `${OUT}/icon-maskable-512.png`); // safe zone for Android adaptive masks

const report = fs.readdirSync(OUT).map((f) => `${f} ${(fs.statSync(`${OUT}/${f}`).size / 1024).toFixed(1)}KB`);
console.log(report.join('\n'));
