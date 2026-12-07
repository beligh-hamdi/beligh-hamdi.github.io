import profileData from './profile.json';
import type { LanguageCode } from '../i18n';

export interface ProfileStat {
  label: string;
  value: string;
  icon: string;
}

export interface SkillGroup {
  group: string;
  icon: string;
  items: string[];
}

export interface CraftPillar {
  id: string;
  title: string;
  description: string;
  icon: string;
  medallionShape: 'squircle' | 'clover' | 'arch' | 'pill';
  tone: 'primary' | 'secondary' | 'tertiary';
}

export interface ProjectItem {
  id: string;
  title: string;
  tagline: string;
  description: string;
  tags: string[];
  year: string;
  icon: string;
  accent: 'primary' | 'secondary' | 'tertiary';
  url?: string;
  highlight: string;
}

export interface SocialLink {
  id: string;
  label: string;
  handle: string;
  url: string;
  icon: string;
  /** Brand logo shown instead of `icon` (see BrandIcon): linkedin, github, medium or x. */
  brand?: string;
  /** Also shown as an icon link in the header and footer (the contact page lists every social link). */
  showInLinks?: boolean;
  description: string;
}

export interface LocalizedProfileFields {
  role: string;
  headline: string;
  subheadline: string;
  availability: string;
  location: string;
  stats: ProfileStat[];
  skills: SkillGroup[];
  pillars: CraftPillar[];
  projects: ProjectItem[];
  socials: SocialLink[];
}

export interface ProfileBase {
  firstName: string;
  lastName: string;
  fullName: string;
  monogram: string;
  avatarUrl?: string;
  email: string;
  githubUrl: string;
  linkedinUrl: string;
  twitterUrl?: string;
  mediumUrl?: string;
  localized: Record<LanguageCode, LocalizedProfileFields>;
}

export type ResolvedProfile = Omit<ProfileBase, 'localized'> & LocalizedProfileFields;

const rawProfile = profileData as ProfileBase;

export function getProfile(language: LanguageCode): ResolvedProfile {
  const { localized, ...base } = rawProfile;
  return {
    ...base,
    ...localized[language],
  };
}
