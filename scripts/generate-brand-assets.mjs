// Generates every SINC logo asset, for the website AND the mobile apps, from ONE master file.
//
//   npm run brand            (= node scripts/generate-brand-assets.mjs)
//
// Master:  brand/source/sinc-emblem.png   official emblem, square-ish, TRANSPARENT background,
//                                          at least 1024 px (currently 1254 x 1254).
// To change the logo everywhere: replace that file and run `npm run brand`. See docs/LOGO-ASSET-GUIDE.md.
// Nothing is redrawn: the emblem is trimmed, padded to a square and resized; proportions never change.
//
// Output, web (public/brand/):
//   logo-mark-{64,128,256,512}.png/.webp   emblem on transparency (BrandLogo component)
//   favicon-32.png, favicon-48.png          browser tab icons
//   apple-touch-icon.png (180)              iOS home screen
//   icon-192.png, icon-512.png              PWA icons (manifest)
//   icon-maskable-512.png                   PWA maskable icon (Android safe zone)
//   og-image.png (1200 x 630)               social sharing preview
// Output, mobile (apps/mobile/assets/):
//   logo.png (512)                          emblem on transparency (BrandLogo component)
//   icon.png (1024, opaque)                 iOS / Android app icon
//   adaptive-icon.png (1024)                Android adaptive icon foreground (background colour in app.config.ts)
//   splash-icon.png (1024)                  splash screen image (background colour in app.config.ts)
//   favicon.png (196)                       Expo web build
import fs from 'node:fs';
import sharp from 'sharp';

const MASTER = 'brand/source/sinc-emblem.png';
const WEB = 'public/brand';
const MOBILE = 'apps/mobile/assets';
const PLATE = '#FFFFFF'; // icon plate: the emblem's blues read best on white (also the adaptive-icon background)
const OG_BACKGROUND = '#0B1017'; // tokens.colors.dark.bgApp

if (!fs.existsSync(MASTER)) throw new Error(`Missing ${MASTER}. See docs/LOGO-ASSET-GUIDE.md.`);
const meta = await sharp(MASTER).metadata();
if (!meta.hasAlpha) console.warn('Warning: the master has no transparency; icons will show its background colour.');
if (Math.min(meta.width, meta.height) < 1024) console.warn(`Warning: master is ${meta.width}x${meta.height}; 1024 px or more is recommended.`);
fs.mkdirSync(WEB, { recursive: true });
fs.mkdirSync(MOBILE, { recursive: true });

// Trim empty space, then pad to a square with a small even margin.
const trimmed = await sharp(MASTER).trim({ threshold: 8 }).png().toBuffer();
const t = await sharp(trimmed).metadata();
const side = Math.max(t.width, t.height);
const pad = Math.round(side * 0.04);
const square = await sharp(trimmed)
  .extend({
    top: Math.floor((side - t.height) / 2) + pad,
    bottom: Math.ceil((side - t.height) / 2) + pad,
    left: Math.floor((side - t.width) / 2) + pad,
    right: Math.ceil((side - t.width) / 2) + pad,
    background: { r: 0, g: 0, b: 0, alpha: 0 },
  })
  .png()
  .toBuffer();

const CLEAR = { r: 0, g: 0, b: 0, alpha: 0 };
const mark = (size) => sharp(square).resize(size, size, { fit: 'contain', background: CLEAR });
/** Emblem centred on a solid plate; `inset` is the margin on each side as a fraction of the size. */
const onPlate = async (size, inset, background) => {
  const inner = Math.round(size * (1 - inset * 2));
  const glyph = await mark(inner).png().toBuffer();
  return sharp({ create: { width: size, height: size, channels: 4, background } }).composite([{ input: glyph, gravity: 'center' }]);
};
/** Emblem centred on transparency with a margin (splash, adaptive foreground). */
const padded = async (size, inset) => {
  const inner = Math.round(size * (1 - inset * 2));
  const glyph = await mark(inner).png().toBuffer();
  return sharp({ create: { width: size, height: size, channels: 4, background: CLEAR } }).composite([{ input: glyph, gravity: 'center' }]);
};

// Web
for (const size of [64, 128, 256, 512]) {
  await mark(size).png({ compressionLevel: 9 }).toFile(`${WEB}/logo-mark-${size}.png`);
  await mark(size).webp({ quality: 90, alphaQuality: 100 }).toFile(`${WEB}/logo-mark-${size}.webp`);
}
for (const size of [32, 48]) await mark(size).png().toFile(`${WEB}/favicon-${size}.png`);
await (await onPlate(180, 0.1, PLATE)).flatten({ background: PLATE }).png().toFile(`${WEB}/apple-touch-icon.png`);
await (await onPlate(192, 0.08, PLATE)).png().toFile(`${WEB}/icon-192.png`);
await (await onPlate(512, 0.08, PLATE)).png().toFile(`${WEB}/icon-512.png`);
await (await onPlate(512, 0.18, PLATE)).png().toFile(`${WEB}/icon-maskable-512.png`);
const ogMark = await mark(420).png().toBuffer();
await sharp({ create: { width: 1200, height: 630, channels: 4, background: OG_BACKGROUND } })
  .composite([{ input: ogMark, gravity: 'center' }])
  .png()
  .toFile(`${WEB}/og-image.png`);

// Mobile
await mark(512).png({ compressionLevel: 9 }).toFile(`${MOBILE}/logo.png`);
await (await onPlate(1024, 0.16, PLATE)).flatten({ background: PLATE }).png().toFile(`${MOBILE}/icon.png`); // iOS requires no transparency
await (await padded(1024, 0.22)).png().toFile(`${MOBILE}/adaptive-icon.png`); // within Android's 66 % safe zone
await (await padded(1024, 0.1)).png().toFile(`${MOBILE}/splash-icon.png`);
await (await onPlate(196, 0.1, PLATE)).png().toFile(`${MOBILE}/favicon.png`);

const list = (dir, names) => names.map((f) => `${dir}/${f}  ${(fs.statSync(`${dir}/${f}`).size / 1024).toFixed(1)} KB`);
console.log(
  [
    ...list(WEB, fs.readdirSync(WEB).sort()),
    ...list(MOBILE, ['logo.png', 'icon.png', 'adaptive-icon.png', 'splash-icon.png', 'favicon.png']),
  ].join('\n'),
);
