import { useEffect, useState } from 'react';

/** The single layout breakpoint: persistent sidebar at and above it, drawer + bottom tabs below. */
export const DESKTOP_QUERY = '(min-width: 1024px)';

/** Subscribes to a CSS media query. Returns false during SSR and the first client render. */
export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(false);
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mql = window.matchMedia(query);
    const update = () => setMatches(mql.matches);
    update();
    mql.addEventListener('change', update);
    return () => mql.removeEventListener('change', update);
  }, [query]);
  return matches;
}
