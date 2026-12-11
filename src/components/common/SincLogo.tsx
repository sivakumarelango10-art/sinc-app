import React from 'react';

export interface SincLogoProps {
  /** Emblem height in px (or a named size). The wordmark scales with it. */
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | number;
  /** `emblem`: the triadic emblem alone. `lockup`: emblem + official "SINC" wordmark, side by side. */
  variant?: 'emblem' | 'lockup';
  className?: string;
  style?: React.CSSProperties;
  alt?: string;
  priority?: boolean;
  onClick?: (e: React.MouseEvent<HTMLElement>) => void;
  role?: string;
}

const SIZE_MAP: Record<string, number> = { xs: 20, sm: 28, md: 36, lg: 52, xl: 68, '2xl': 84 };

/** Wordmark artwork is 473×112 (aspect 4.22). Displayed at 54% of the emblem height. */
const WORDMARK_RATIO = 473 / 112;

/**
 * Official SINC brand mark. All artwork is cut from public/images/sinc-corporate-logo.png by
 * scripts/generate-brand-assets.mjs — nothing is redrawn. Proportions are always preserved.
 * The lockup carries a navy wordmark for light surfaces and a white one for dark surfaces;
 * CSS (`[data-theme]`) shows the right one.
 */
export default function SincLogo({
  size = 'md',
  variant = 'emblem',
  className = '',
  style = {},
  alt = 'SINC',
  priority = true,
  onClick,
  role,
}: SincLogoProps) {
  const px = typeof size === 'number' ? size : SIZE_MAP[size] || 36;
  const emblemSrc = px <= 32 ? 64 : px <= 64 ? 128 : px <= 128 ? 256 : 512;
  const loading = priority ? 'eager' : 'lazy';

  const emblem = (
    <picture className="sinc-logo-emblem" style={{ width: px, height: px }}>
      <source type="image/webp" srcSet={`/brand/sinc-emblem-${emblemSrc}.webp 1x, /brand/sinc-emblem-${Math.min(512, emblemSrc * 2)}.webp 2x`} />
      <img
        src={`/brand/sinc-emblem-${emblemSrc}.png`}
        alt={variant === 'emblem' ? alt : ''}
        width={px}
        height={px}
        loading={loading}
        decoding="async"
        draggable={false}
      />
    </picture>
  );

  if (variant === 'emblem') {
    return (
      <span className={`sinc-logo ${className}`} style={style} onClick={onClick} role={role}>
        {emblem}
      </span>
    );
  }

  const wordHeight = Math.round(px * 0.54);
  const wordWidth = Math.round(wordHeight * WORDMARK_RATIO);
  return (
    <span
      className={`sinc-logo sinc-logo--lockup ${className}`}
      style={{ gap: Math.round(px * 0.26), ...style }}
      onClick={onClick}
      role={role ?? 'img'}
      aria-label={alt}
    >
      {emblem}
      <span className="sinc-logo-wordmark" style={{ width: wordWidth, height: wordHeight }} aria-hidden="true">
        <picture className="sinc-logo-wordmark--on-light">
          <source type="image/webp" srcSet="/brand/sinc-wordmark.webp" />
          <img src="/brand/sinc-wordmark.png" alt="" width={wordWidth} height={wordHeight} loading={loading} decoding="async" draggable={false} />
        </picture>
        <picture className="sinc-logo-wordmark--on-dark">
          <source type="image/webp" srcSet="/brand/sinc-wordmark-light.webp" />
          <img src="/brand/sinc-wordmark-light.png" alt="" width={wordWidth} height={wordHeight} loading={loading} decoding="async" draggable={false} />
        </picture>
      </span>
    </span>
  );
}
