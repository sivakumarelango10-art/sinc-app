/** Profile form fields: which columns hold them, how they are saved, and how they are loaded back. */

/** Form field -> public.profiles column. Everything here can be read by other members. */
export const PROFILE_COLUMNS: Record<string, string> = {
  first_name: 'first_name',
  last_name: 'last_name',
  name: 'name',
  username: 'username',
  role: 'role',
  bio: 'bio',
  avatarUrl: 'avatar_url',
  avatar_url: 'avatar_url',
  languages: 'languages',
  professional_photo_url: 'professional_photo_url',
  profession_type: 'profession_type',
  skills: 'skills',
  skills_technical: 'skills_technical',
  skills_soft: 'skills_soft',
  skills_languages: 'skills_languages',
  skills_tools: 'skills_tools',
  skills_technologies: 'skills_technologies',
  skills_expertise: 'skills_expertise',
  portfolio_url: 'portfolio_url',
  github_url: 'github_url',
  linkedin_url: 'linkedin_url',
  other_links: 'other_links',
  domains: 'domains',
  onboarding_completed: 'onboarding_completed'
};

/** Owner-only fields held in user_private_details that the forms load back. */
const PRIVATE_FORM_FIELDS = ['profession_details', 'preferred_work_location', 'preferences'];

const SKILL_GROUPS = [
  'skills_technical',
  'skills_soft',
  'skills_languages',
  'skills_tools',
  'skills_technologies',
  'skills_expertise'
];

const OPTIONAL_COLUMNS = [
  'first_name',
  'last_name',
  'languages',
  'professional_photo_url',
  'profession_type',
  ...SKILL_GROUPS,
  'portfolio_url',
  'github_url',
  'linkedin_url',
  'other_links'
];

/** What to call a column when it could not be saved. Columns the member never filled in are left out. */
const COLUMN_LABELS: Record<string, string> = {
  first_name: 'name parts',
  last_name: 'name parts',
  languages: 'languages',
  professional_photo_url: 'professional photo',
  profession_type: 'profession',
  portfolio_url: 'links',
  github_url: 'links',
  linkedin_url: 'links',
  other_links: 'links',
  ...Object.fromEntries(SKILL_GROUPS.map((group) => [group, 'skill groups']))
};

export const toProfileColumns = (fields: Record<string, any>): Record<string, any> => {
  const updates: Record<string, any> = {};
  for (const [field, column] of Object.entries(PROFILE_COLUMNS)) {
    if (fields[field] !== undefined) updates[column] = fields[field];
  }
  return updates;
};

const missingColumn = (error: any): string | null => {
  if (error?.code !== '42703' && error?.code !== 'PGRST204') return null;
  const message = String(error.message || '');
  const match = message.match(/'([^']+)' column/i) || message.match(/column "?(?:\w+\.)?(\w+)"?/i);
  return match?.[1] || null;
};

export interface ProfileRowResult {
  data: any;
  error: any;
  /** Columns that were left out because they could not be stored */
  unsaved: string[];
}

/**
 * Saves the row. A column the database doesn't have yet is left out on its own, so it can't take the
 * other fields down with it, and is returned in `unsaved` so the screen can say so.
 */
export const saveProfileRow = async (
  updates: Record<string, any>,
  run: (updates: Record<string, any>) => PromiseLike<{ data: any; error: any }>
): Promise<ProfileRowResult> => {
  const pending = { ...updates };
  const unsaved: string[] = [];

  // Still the on-screen preview: the upload has not finished or did not work
  if (String(pending.professional_photo_url || '').startsWith('data:')) {
    delete pending.professional_photo_url;
    unsaved.push('professional_photo_url');
  }

  for (;;) {
    const { data, error } = await run(pending);
    const column = missingColumn(error);
    if (!column || !(column in pending)) return { data, error, unsaved };
    delete pending[column];
    unsaved.push(column);
  }
};

/** "Profile saved, except your links and languages. ..." or null when everything was saved. */
export const unsavedNotice = (unsaved: string[] = [], privatePending = false): string | null => {
  const labels = Array.from(new Set(unsaved.map((column) => COLUMN_LABELS[column]).filter(Boolean)));
  if (privatePending) labels.push('private details');
  if (labels.length === 0) return null;
  const list = labels.length > 1 ? `${labels.slice(0, -1).join(', ')} and ${labels[labels.length - 1]}` : labels[0];
  return `Saved, except your ${list}. Please try again later.`;
};

const isEmpty = (value: any): boolean =>
  value === null || value === undefined || value === '' || (Array.isArray(value) && value.length === 0);

/**
 * The optional details of a profile, for display and for filling in the forms.
 * `cached` is what this device kept when the account could not store it; the account always wins.
 * Fields nobody has filled in are undefined, so the forms use their own defaults.
 */
export const loadProfileFields = (
  row: Record<string, any> | null,
  privateDetails: Record<string, any> | null = null,
  cached: Record<string, any> = {}
): Record<string, any> => {
  const fields: Record<string, any> = {};
  for (const key of OPTIONAL_COLUMNS) {
    fields[key] = isEmpty(row?.[key]) ? cached[key] ?? row?.[key] ?? undefined : row![key];
  }
  for (const key of PRIVATE_FORM_FIELDS) {
    fields[key] = privateDetails?.[key] ?? cached[key];
  }

  // The mobile app changes only the full name, so split names that no longer match are out of date
  if (row?.name && `${fields.first_name || ''} ${fields.last_name || ''}`.trim() !== row.name.trim()) {
    fields.first_name = undefined;
    fields.last_name = undefined;
  }

  // Same for skills: the mobile app changes only the full list, so make the groups match it
  const skills = row?.skills;
  if (Array.isArray(skills) && SKILL_GROUPS.some((group) => !isEmpty(fields[group]))) {
    const grouped = new Set<string>();
    for (const group of SKILL_GROUPS) {
      fields[group] = (fields[group] || []).filter((skill: string) => skills.includes(skill));
      fields[group].forEach((skill: string) => grouped.add(skill));
    }
    fields.skills_technical = [...fields.skills_technical, ...skills.filter((skill: string) => !grouped.has(skill))];
  }
  return fields;
};
