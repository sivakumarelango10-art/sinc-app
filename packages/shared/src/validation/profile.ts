import { z } from 'zod';
import { BIO_MAX_LENGTH, HEADLINE_MAX_LENGTH } from './content';

export const SKILL_MAX_LENGTH = 40;
export const SKILLS_MAX = 20;
/** Required minimums for a complete profile. */
export const SKILLS_REQUIRED = 3;
export const DOMAINS_REQUIRED = 1;
export const DOMAINS_MAX = 5;
export const OTHER_LINKS_MAX = 5;

/** Values for profiles.profession_type. Same ids the website's setup wizard writes. */
export const PROFESSION_TYPES = [
  { id: 'student', label: 'Student' },
  { id: 'professional', label: 'Working professional' },
  { id: 'freelancer', label: 'Freelancer' },
  { id: 'business', label: 'Founder or business owner' },
  { id: 'other', label: 'Something else' },
] as const;
export type ProfessionType = (typeof PROFESSION_TYPES)[number]['id'];

export function professionLabel(id?: string | null): string | null {
  return PROFESSION_TYPES.find((p) => p.id === id)?.label ?? null;
}

const URL_PATTERN = /^https?:\/\/[^\s.]+\.[^\s]+$/i;
const isUrl = (v?: string | null) => !!v && URL_PATTERN.test(v.trim());

const optionalUrl = z
  .string()
  .trim()
  .max(500, 'Links can be up to 500 characters')
  .refine((v) => v === '' || URL_PATTERN.test(v), 'Enter a full link starting with https://')
  .optional()
  .or(z.literal(''));

/** Every field on the full profile editor. Required: name, headline, profession, city, country, 3 skills, 1 domain. */
export const profileDetailsSchema = z.object({
  name: z.string().trim().min(2, 'Enter your name').max(80, 'Names can be up to 80 characters'),
  headline: z.string().trim().min(2, 'Add a headline').max(HEADLINE_MAX_LENGTH, `Headlines can be up to ${HEADLINE_MAX_LENGTH} characters`),
  bio: z.string().trim().max(BIO_MAX_LENGTH, `Bios can be up to ${BIO_MAX_LENGTH} characters`).optional().or(z.literal('')),
  profession_type: z.enum(PROFESSION_TYPES.map((p) => p.id) as [ProfessionType, ...ProfessionType[]], { message: 'Choose what describes you' }),
  location_city: z.string().trim().min(2, 'Enter your city').max(80),
  location_state: z.string().trim().max(80).optional().or(z.literal('')),
  location_country: z.string().trim().min(2, 'Enter your country').max(80),
  skills: z
    .array(z.string().trim().min(1).max(SKILL_MAX_LENGTH))
    .min(SKILLS_REQUIRED, `Add at least ${SKILLS_REQUIRED} skills`)
    .max(SKILLS_MAX, `Up to ${SKILLS_MAX} skills`),
  domains: z.array(z.string()).min(DOMAINS_REQUIRED, 'Pick at least one domain').max(DOMAINS_MAX, `Pick up to ${DOMAINS_MAX} domains`),
  portfolio_url: optionalUrl,
  github_url: optionalUrl,
  linkedin_url: optionalUrl,
});
export type ProfileDetailsInput = z.infer<typeof profileDetailsSchema>;

export interface CompletionFields {
  name?: string | null;
  role?: string | null;
  bio?: string | null;
  avatar_url?: string | null;
  profession_type?: string | null;
  location_city?: string | null;
  location_country?: string | null;
  skills?: string[] | null;
  domains?: string[] | null;
  portfolio_url?: string | null;
  github_url?: string | null;
  linkedin_url?: string | null;
}

export type CompletionSection = 'basics' | 'profession' | 'location' | 'skills' | 'domains' | 'bio' | 'links' | 'photo';

export interface CompletionStep {
  key: CompletionSection;
  label: string;
  required: boolean;
  done: boolean;
}

/**
 * Profile strength. Required steps carry 80% of the score, optional ones 20%, so a profile with
 * every required field reads 80% and the optional ones take it to 100%.
 */
export function profileCompletion(p: CompletionFields) {
  const has = (v?: string | null) => !!v && !!v.trim();
  const steps: CompletionStep[] = [
    { key: 'basics', label: 'Name and headline', required: true, done: has(p.name) && has(p.role) && p.role !== 'Member' },
    { key: 'profession', label: 'Profession', required: true, done: has(p.profession_type) },
    { key: 'location', label: 'Location', required: true, done: has(p.location_city) && has(p.location_country) },
    { key: 'skills', label: `Skills & expertise (${SKILLS_REQUIRED}+)`, required: true, done: (p.skills?.length ?? 0) >= SKILLS_REQUIRED },
    { key: 'domains', label: 'Domains you follow', required: true, done: (p.domains?.length ?? 0) >= DOMAINS_REQUIRED },
    { key: 'bio', label: 'Short bio', required: false, done: has(p.bio) },
    { key: 'links', label: 'Portfolio & links', required: false, done: isUrl(p.portfolio_url) || isUrl(p.github_url) || isUrl(p.linkedin_url) },
    { key: 'photo', label: 'Profile photo', required: false, done: has(p.avatar_url) },
  ];
  const req = steps.filter((s) => s.required);
  const opt = steps.filter((s) => !s.required);
  const pct = Math.round((req.filter((s) => s.done).length / req.length) * 80 + (opt.filter((s) => s.done).length / opt.length) * 20);
  return {
    steps,
    pct,
    done: steps.filter((s) => s.done).length,
    total: steps.length,
    requiredDone: req.every((s) => s.done),
  };
}

/** "Chennai, Tamil Nadu, India" from the parts that are filled in. */
export function formatLocation(p: { location_city?: string | null; location_state?: string | null; location_country?: string | null }): string {
  return [p.location_city, p.location_state, p.location_country].map((s) => s?.trim()).filter(Boolean).join(', ');
}
