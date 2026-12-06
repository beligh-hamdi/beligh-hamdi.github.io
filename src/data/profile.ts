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

export const PROFILE = {
  firstName: 'Beligh',
  lastName: 'Hamdi',
  fullName: 'Beligh Hamdi',
  monogram: 'BH',
  role: 'Software Engineer & Creative Technologist',
  headline: 'Building expressive software with clarity, craft, and momentum.',
  subheadline:
    'I design and engineer resilient web applications, thoughtful design systems, and developer-first architectures that feel effortless to use.',
  availability: 'Open to meaningful collaborations & engineering leadership',
  location: 'Remote · Worldwide',
  timezone: 'UTC+1 / EST friendly',
  responseTime: 'Typically replies within 24 hours',
  email: 'beligh.hamdi@gmail.com',
  githubUrl: 'https://github.com/beligh-hamdi',
  stats: [
    { label: 'Focus', value: 'Full-Stack & UI', icon: 'layers' },
    { label: 'Design Craft', value: 'M3 Expressive', icon: 'palette' },
    { label: 'Writing', value: '6 Deep Dives', icon: 'edit_note' },
  ],
  pillars: [
    {
      id: 'frontend-craft',
      title: 'Expressive Interfaces',
      description:
        'Crafting tactile, accessible React & TypeScript interfaces grounded in Material 3 spring physics, contrasting shapes, and zero-reflow typography.',
      icon: 'auto_awesome',
      medallionShape: 'squircle',
      tone: 'primary',
    },
    {
      id: 'architecture',
      title: 'Scalable Architecture',
      description:
        'Designing clean modular boundaries, strict type contracts, and maintainable state flows that stay fast and predictable as teams scale.',
      icon: 'hub',
      medallionShape: 'clover',
      tone: 'tertiary',
    },
    {
      id: 'design-systems',
      title: 'Design Systems & Tokens',
      description:
        'Bridging Figma and production code with HCT color roles, semantic surface containers, and multi-theme token pipelines.',
      icon: 'style',
      medallionShape: 'arch',
      tone: 'secondary',
    },
    {
      id: 'writing',
      title: 'Engineering Writing',
      description:
        'Documenting real-world architecture trade-offs, UI motion experiments, and practical engineering notes for fellow builders.',
      icon: 'menu_book',
      medallionShape: 'pill',
      tone: 'primary',
    },
  ] satisfies CraftPillar[],
  projects: [
    {
      id: 'm3-expressive-kit',
      title: 'M3 Expressive Web Kit',
      tagline: 'Spring-driven React & Tailwind v4 primitives',
      description:
        'A lightweight component architecture translating Material Design 3 Expressive two-track spring motion, 5-level surface containers, and shape morphing to the modern web.',
      tags: ['React 19', 'Tailwind v4', 'M3 Expressive', 'TypeScript'],
      year: '2026',
      icon: 'animation',
      accent: 'primary',
      url: 'https://github.com/beligh-hamdi',
      highlight: 'Zero runtime CSS-in-JS',
    },
    {
      id: 'cloud-pulse',
      title: 'Observability & DX Console',
      tagline: 'Real-time service telemetry & adaptive workspaces',
      description:
        'An adaptive multi-pane developer console built with keyboard-first navigation, crisp tonal hierarchy, and high-contrast accessibility modes for incident response.',
      tags: ['TypeScript', 'Adaptive Layout', 'WebSockets', 'A11y'],
      year: '2025',
      icon: 'monitoring',
      accent: 'tertiary',
      url: 'https://github.com/beligh-hamdi',
      highlight: 'Sub-50ms interaction loop',
    },
    {
      id: 'token-forge',
      title: 'HCT Theme Token Pipeline',
      tagline: 'Automated dynamic color palettes for web apps',
      description:
        'Generates perceptually uniform light, dark, and high-contrast CSS custom properties from a single seed hue with WCAG AA/AAA tone separation guaranteed.',
      tags: ['Design Tokens', 'CSS Variables', 'WCAG', 'Vite'],
      year: '2025',
      icon: 'color_lens',
      accent: 'secondary',
      url: 'https://github.com/beligh-hamdi',
      highlight: '4.5:1+ contrast verified',
    },
  ] satisfies ProjectItem[],
  socials: [
    {
      id: 'github',
      label: 'GitHub',
      handle: '@beligh-hamdi',
      url: 'https://github.com/beligh-hamdi',
      icon: 'code',
      description: 'Open-source repositories, UI experiments, and engineering tools.',
    },
    {
      id: 'linkedin',
      label: 'LinkedIn',
      handle: 'Beligh Hamdi',
      url: 'https://www.linkedin.com',
      icon: 'work',
      description: 'Career journey, engineering leadership, and professional updates.',
    },
    {
      id: 'blog',
      label: 'RSS & Articles',
      handle: 'beligh-hamdi.github.io/blog',
      url: '/blog',
      icon: 'rss_feed',
      description: 'Deep dives on React, Material Design 3, and software craftsmanship.',
    },
  ] satisfies SocialLink[],
};
