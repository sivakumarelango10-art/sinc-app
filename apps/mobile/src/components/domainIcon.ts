import type { Ionicons } from '@expo/vector-icons';
import type { DomainIcon } from '@sinc/shared';
import type { Theme } from '@/theme';

export const domainIcon: Record<DomainIcon, keyof typeof Ionicons.glyphMap> = {
  all: 'apps-outline',
  tech: 'code-slash-outline',
  marketing: 'megaphone-outline',
  social: 'chatbubbles-outline',
  design: 'color-palette-outline',
  food: 'cafe-outline',
  ai: 'sparkles-outline',
  ml: 'git-network-outline',
  cybersecurity: 'shield-checkmark-outline',
  finance: 'cash-outline',
  business: 'briefcase-outline',
  education: 'school-outline',
  research: 'flask-outline',
};

/** A stable muted tone per domain, so each community is recognisable at a glance. */
export function domainTone(t: Theme, index: number) {
  return t.x.avatarTones[index % t.x.avatarTones.length];
}
