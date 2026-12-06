import profileData from './profile.json';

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
  description: string;
}

export interface ProfileData {
  firstName: string;
  lastName: string;
  fullName: string;
  monogram: string;
  avatarUrl?: string;
  role: string;
  headline: string;
  subheadline: string;
  availability: string;
  location: string;
  timezone: string;
  responseTime: string;
  email: string;
  githubUrl: string;
  linkedinUrl: string;
  twitterUrl?: string;
  mediumUrl?: string;
  stats: ProfileStat[];
  skills: SkillGroup[];
  pillars: CraftPillar[];
  projects: ProjectItem[];
  socials: SocialLink[];
}

export const PROFILE = profileData as ProfileData;
