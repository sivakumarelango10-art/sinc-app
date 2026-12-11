import React from 'react';
import { BRAND, brandMarkSize } from '@sinc/shared';

export interface BrandLogoProps {
  /** Mark height in px (or a named size). The wordmark scales with it. */
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | number;
  /** `mark`: the emblem alone. `lockup`: emblem + "SINC" wordmark, side by side. */
  variant?: 'mark' | 'lockup';
  className?: string;
  style?: React.CSSProperties;
  /** Accessible name; pass '' when the logo is decorative next to visible text. */
  alt?: string;
  priority?: boolean;
}

const SIZE_MAP: Record<string, number> = { xs: 20, sm: 28, md: 36, lg: 52, xl: 68, '2xl': 84 };

/**
 * The SINC logo. The only component that renders the company logo on the website; every page
 * uses it, so replacing brand/source/sinc-emblem.png and running `npm run brand` updates the
 * whole site. The mark is always square (never stretched); the wordmark is set in the brand
 * typeface and follows the theme's text colour, so it works on light and dark surfaces.
 */
export default function BrandLogo({ size = 'md', variant = 'mark', className = '', style, alt = BRAND.name, priority = true }: BrandLogoProps) {
  const px = typeof size === 'number' ? size : SIZE_MAP[size] || 36;
  const src = brandMarkSize(px);
  const hi = Math.min(512, src * 2) as 64 | 128 | 256 | 512;
  const mark = (
    <picture className="sinc-logo-mark" style={{ width: px, height: px }}>
      <source type="image/webp" srcSet={`${BRAND.web.mark(src, 'webp')} 1x, ${BRAND.web.mark(hi, 'webp')} 2x`} />
      <img
        src={BRAND.web.mark(src)}
        alt={variant === 'mark' ? alt : ''}
        width={px}
        height={px}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        draggable={false}
      />
    </picture>
  );
  if (variant === 'mark') {
    return (
      <span className={`sinc-logo ${className}`} style={style} role={alt ? undefined : 'presentation'}>
        {mark}
      </span>
    );
  }
  return (
    <span className={`sinc-logo sinc-logo--lockup ${className}`} style={{ gap: Math.round(px * 0.26), ...style }} role="img" aria-label={alt || BRAND.name}>
      {mark}
      <span
        className="sinc-logo-wordmark"
        aria-hidden="true"
        style={{ fontSize: Math.round(px * 0.62), fontWeight: BRAND.wordmark.fontWeight, letterSpacing: `${BRAND.wordmark.letterSpacingEm}em` }}
      >
        {BRAND.wordmark.text}
      </span>
    </span>
  );
}
