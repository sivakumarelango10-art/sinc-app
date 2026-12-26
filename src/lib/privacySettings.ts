export interface PrivacySettings {
  profile_visibility: string;
  dob_visibility: string;
  gender_visibility: string;
  location_visibility: string;
}

/** Anything narrower than "everyone" makes the account private (profiles.is_private). */
export const isPrivateVisibility = (visibility?: string | null): boolean =>
  Boolean(visibility) && visibility !== 'everyone' && visibility !== 'public';

/**
 * Fills in defaults and settles older spellings ("followers", "private").
 * `isPrivate` is profiles.is_private, the flag the database actually enforces, so when it
 * disagrees with the stored choice it wins: the screen must never claim more privacy than there is.
 */
export const normalizePrivacySettings = (stored: any, isPrivate?: boolean | null): PrivacySettings => {
  let visibility: string = isPrivateVisibility(stored?.profile_visibility)
    ? stored.profile_visibility === 'verified_profile' ? 'verified_profile' : 'followers_only'
    : 'everyone';
  if (isPrivate === true && visibility === 'everyone') visibility = 'followers_only';
  if (isPrivate === false) visibility = 'everyone';

  return {
    profile_visibility: visibility,
    dob_visibility: stored?.dob_visibility || 'followers',
    gender_visibility: stored?.gender_visibility || 'only_me',
    location_visibility: stored?.location_visibility || 'followers'
  };
};
