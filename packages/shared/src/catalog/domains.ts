/**
 * Product catalog: SINC domains (communities) and feed categories.
 * This is product configuration, not user data. It is shared so web and mobile
 * show the same communities in the same order.
 */

export type DomainIcon =
  | 'tech' | 'marketing' | 'social' | 'design' | 'food' | 'ai' | 'ml'
  | 'cybersecurity' | 'finance' | 'business' | 'education' | 'research' | 'all';

export interface DomainChannel {
  id: 'general' | 'doubt' | 'work_job';
  title: string;
  description: string;
}

export interface DomainDefinition {
  id: string;
  name: string;
  iconType: DomainIcon;
  description: string;
}

export const DOMAIN_CHANNELS: readonly DomainChannel[] = [
  { id: 'general', title: 'General', description: 'Open discussion for the community' },
  { id: 'doubt', title: 'Doubts', description: 'Ask questions and get help' },
  { id: 'work_job', title: 'Work & Jobs', description: 'Opportunities, hiring and collaboration' },
] as const;

export const DOMAINS: readonly DomainDefinition[] = [
  { id: 'tech', name: 'Tech', iconType: 'tech', description: 'Software architecture, frontend frameworks and cloud systems.' },
  { id: 'marketing', name: 'Marketing', iconType: 'marketing', description: 'Performance marketing, SEO, conversion and paid acquisition.' },
  { id: 'social_media', name: 'Social Media', iconType: 'social', description: 'Content strategy, platform algorithms and audience engagement.' },
  { id: 'design', name: 'Design', iconType: 'design', description: 'Interaction design, color, typography and design systems.' },
  { id: 'food', name: 'Food', iconType: 'food', description: 'Recipes, coffee, food businesses and culinary craft.' },
  { id: 'ai', name: 'Artificial Intelligence', iconType: 'ai', description: 'Model architectures, agents and applied AI.' },
  { id: 'ml', name: 'Machine Learning', iconType: 'ml', description: 'Pipelines, feature stores, evaluation and retrieval.' },
  { id: 'cybersecurity', name: 'Cybersecurity', iconType: 'cybersecurity', description: 'Vulnerability research, disclosure and cloud defense.' },
  { id: 'finance', name: 'Finance', iconType: 'finance', description: 'Markets, risk, fintech and venture.' },
  { id: 'business', name: 'Business', iconType: 'business', description: 'Company building, strategy and operations.' },
  { id: 'education', name: 'Education', iconType: 'education', description: 'Teaching, learning and academic milestones.' },
  { id: 'research', name: 'Research', iconType: 'research', description: 'Preprints, methods and reproducible science.' },
] as const;

export interface FeedCategory {
  id: string;
  name: string;
  iconType: DomainIcon;
  /** Values that may appear in `posts.domain` for this category (legacy data uses several spellings). */
  matchValues: readonly string[];
}

export const FEED_CATEGORIES: readonly FeedCategory[] = [
  { id: 'all', name: 'All', iconType: 'all', matchValues: ['all'] },
  { id: 'tech', name: 'Tech', iconType: 'tech', matchValues: ['tech', 'technology'] },
  { id: 'marketing', name: 'Marketing', iconType: 'marketing', matchValues: ['marketing'] },
  { id: 'social_media', name: 'Social Media', iconType: 'social', matchValues: ['social_media', 'social', 'social media'] },
  { id: 'business', name: 'Business', iconType: 'business', matchValues: ['business'] },
  { id: 'design', name: 'Design', iconType: 'design', matchValues: ['design'] },
  { id: 'ai', name: 'AI', iconType: 'ai', matchValues: ['ai', 'artificial intelligence', 'artificial_intelligence'] },
  { id: 'ml', name: 'Machine Learning', iconType: 'ml', matchValues: ['ml', 'machine learning', 'machine_learning'] },
  { id: 'cybersecurity', name: 'Cybersecurity', iconType: 'cybersecurity', matchValues: ['cybersecurity', 'security', 'infosec'] },
  { id: 'finance', name: 'Finance', iconType: 'finance', matchValues: ['finance'] },
  { id: 'food', name: 'Food', iconType: 'food', matchValues: ['food', 'food & lifestyle'] },
  { id: 'education', name: 'Education', iconType: 'education', matchValues: ['education'] },
  { id: 'research', name: 'Research', iconType: 'research', matchValues: ['research'] },
] as const;

/** All case variants of the stored values for a category, for `.in('domain', ...)` filters. */
export function getCategoryMatchValues(categoryId?: string | null): string[] {
  if (!categoryId || categoryId === 'all') return [];
  const found = FEED_CATEGORIES.find((c) => c.id.toLowerCase() === categoryId.toLowerCase());
  const base = found?.matchValues ?? [categoryId];
  const variants = new Set<string>();
  for (const v of base) {
    variants.add(v.toLowerCase());
    variants.add(v.charAt(0).toUpperCase() + v.slice(1));
    variants.add(v.toUpperCase());
  }
  return [...variants];
}

/** Maps a stored `posts.domain` value back to its category, if any. */
export function categoryForDomainValue(value?: string | null): FeedCategory | undefined {
  if (!value) return undefined;
  const v = value.toLowerCase().trim();
  return FEED_CATEGORIES.find((c) => c.id !== 'all' && (c.id === v || c.matchValues.includes(v)));
}

export function getDomain(id: string): DomainDefinition | undefined {
  return DOMAINS.find((d) => d.id === id);
}

/** Display label for a stored `posts.domain` value, or null when the post has no known topic. */
export function categoryLabel(value?: string | null): string | null {
  return categoryForDomainValue(value)?.name ?? null;
}
