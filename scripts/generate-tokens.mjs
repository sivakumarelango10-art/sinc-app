#!/usr/bin/env node
/**
 * Generates src/styles/tokens.css from packages/shared/src/tokens/tokens.ts.
 * Also enforces WCAG AA contrast for text/surface pairs. Exits non-zero on failure.
 *
 *   npm run tokens          # write the file
 *   npm run tokens:check    # verify the committed file is current (CI)
 *
 * Requires Node 22.18+ / 24 (built-in TypeScript type stripping).
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { colors, elevation, radius, motion, fontFamily, typeScale } from '../packages/shared/src/tokens/tokens.ts';
import { contrastRatio } from '../packages/shared/src/tokens/contrast.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'src/styles/tokens.css');
const check = process.argv.includes('--check');

// Token key -> CSS custom property names. Existing names are kept so the app's
// ~10k lines of CSS pick the new values up without edits; --sinc-* are the canonical names.
const cssNames = {
  bgApp: ['--bg-app', '--bg-page'],
  bgSurface: ['--bg-surface'],
  bgSurfaceSecondary: ['--bg-surface-secondary'],
  bgCard: ['--bg-card', '--fill-card'],
  bgCardHover: ['--bg-card-hover'],
  bgElevated: ['--bg-elevated'],
  bgInput: ['--bg-input'],
  bgOverlay: ['--sinc-overlay'],
  textPrimary: ['--text-primary', '--text-main'],
  textSecondary: ['--text-secondary'],
  textMuted: ['--text-muted', '--text-placeholder'],
  textOnBrand: ['--sinc-text-on-brand'],
  border: ['--border-color', '--border-app', '--border-card', '--fill-line'],
  borderSubtle: ['--border-subtle', '--fill-line-dark'],
  borderStrong: ['--sinc-border-strong'],
  focusRing: ['--sinc-focus-ring'],
  brand: ['--color-primary-blue', '--accent-blue'],
  brandHover: ['--color-blue-hover'],
  brandBright: ['--color-bright-blue'],
  brandSurface: ['--color-blue-surface', '--fill-avatar'],
  brandSurfaceStrong: ['--sinc-brand-surface-strong'],
  accent: ['--color-purple-accent'],
  success: ['--color-success'],
  successSurface: ['--sinc-success-surface'],
  warning: ['--color-warning'],
  warningSurface: ['--sinc-warning-surface'],
  danger: ['--color-error'],
  dangerSurface: ['--sinc-danger-surface'],
};

const kebab = (s) => s.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();

function themeBlock(theme) {
  const lines = [];
  for (const [key, value] of Object.entries(colors[theme])) {
    lines.push(`  --sinc-${kebab(key)}: ${value};`);
    for (const legacy of cssNames[key] ?? []) if (!legacy.startsWith('--sinc-')) lines.push(`  ${legacy}: var(--sinc-${kebab(key)});`);
  }
  for (const [k, v] of Object.entries(elevation[theme])) lines.push(`  --sinc-shadow-${k}: ${v};`);
  lines.push('  --shadow-sm: var(--sinc-shadow-sm);', '  --shadow-md: var(--sinc-shadow-md);', '  --shadow-lg: var(--sinc-shadow-lg);');
  lines.push(`  color-scheme: ${theme};`);
  return lines.join('\n');
}

function staticBlock() {
  const lines = [];
  for (const [k, v] of Object.entries(radius)) lines.push(`  --sinc-radius-${k}: ${v}px;`);
  lines.push('  --radius-sm: var(--sinc-radius-sm);', '  --radius-md: var(--sinc-radius-md);', '  --radius-lg: var(--sinc-radius-lg);', '  --radius-xl: var(--sinc-radius-xl);', '  --radius-full: var(--sinc-radius-full);');
  lines.push(`  --sinc-duration-fast: ${motion.durationFast}ms;`, `  --sinc-duration-normal: ${motion.durationNormal}ms;`, `  --sinc-duration-slow: ${motion.durationSlow}ms;`);
  lines.push(`  --sinc-ease-standard: ${motion.easeStandard};`, `  --sinc-ease-out: ${motion.easeOut};`, `  --sinc-ease-spring: ${motion.easeSpring};`);
  lines.push('  --motion-duration-fast: var(--sinc-duration-fast);', '  --motion-duration-normal: var(--sinc-duration-normal);', '  --motion-duration-slow: var(--sinc-duration-slow);');
  lines.push('  --motion-ease-spring: var(--sinc-ease-spring);', '  --motion-ease-standard: var(--sinc-ease-standard);', '  --motion-ease-out: var(--sinc-ease-out);');
  lines.push(`  --sinc-font-sans: var(--font-jakarta, '${fontFamily.sans}'), ${fontFamily.fallback};`, `  --sinc-font-mono: ${fontFamily.mono};`, '  --font-family: var(--sinc-font-sans);');
  for (const [k, t] of Object.entries(typeScale)) {
    lines.push(`  --sinc-text-${kebab(k)}: ${t.weight} ${t.size}px/${t.lineHeight}px var(--sinc-font-sans);`);
    lines.push(`  --sinc-tracking-${kebab(k)}: ${t.letterSpacing}em;`);
  }
  return lines.join('\n');
}

// WCAG AA gate: body text needs 4.5:1 on every surface it can sit on.
const failures = [];
for (const theme of ['dark', 'light']) {
  const c = colors[theme];
  const surfaces = ['bgApp', 'bgSurface', 'bgCard', 'bgCardHover', 'bgInput', 'bgElevated'];
  for (const text of ['textPrimary', 'textSecondary', 'textMuted']) {
    for (const s of surfaces) {
      const r = contrastRatio(c[text], c[s]);
      if (r < 4.5) failures.push(`${theme}: ${text} on ${s} = ${r.toFixed(2)}:1`);
    }
  }
  const btn = contrastRatio(c.textOnBrand, c.brand);
  if (btn < 4.5) failures.push(`${theme}: textOnBrand on brand = ${btn.toFixed(2)}:1`);
  for (const s of ['bgCard', 'bgSurface']) {
    const link = contrastRatio(c.brandBright, c[s]);
    if (theme === 'dark' && link < 4.5) failures.push(`${theme}: brandBright (links) on ${s} = ${link.toFixed(2)}:1`);
    const brandText = contrastRatio(c.brand, c[s]);
    if (theme === 'light' && brandText < 4.5) failures.push(`${theme}: brand (links) on ${s} = ${brandText.toFixed(2)}:1`);
  }
}
if (failures.length) {
  console.error('Contrast check failed (WCAG AA 4.5:1):\n  ' + failures.join('\n  '));
  process.exit(1);
}

const css = `/* AUTO-GENERATED by scripts/generate-tokens.mjs from packages/shared/src/tokens/tokens.ts. Do not edit by hand. */
:root {
${staticBlock()}
}

:root,
[data-theme="dark"] {
${themeBlock('dark')}
}

[data-theme="light"] {
${themeBlock('light')}
}
`;

if (check) {
  let current = '';
  try { current = readFileSync(out, 'utf8'); } catch {}
  if (current !== css) { console.error('src/styles/tokens.css is stale. Run: npm run tokens'); process.exit(1); }
  console.log('tokens.css is up to date; contrast checks pass.');
} else {
  writeFileSync(out, css);
  console.log(`Wrote ${path.relative(root, out)}; contrast checks pass.`);
}
