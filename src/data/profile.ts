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
  role: 'Lead Full-Stack Developer · Java, Spring & Angular',
  headline: 'Building resilient full-stack systems, modern web apps, and AI tooling.',
  subheadline:
    'Montreal-based Lead Full-Stack Developer specializing in Java, Spring Boot, Angular, TypeScript, and practical AI agent workflows — crafting clean architectures and expressive user experiences.',
  availability: 'Open to technical leadership & architecture collaborations',
  location: 'Montreal, Canada',
  timezone: 'America/Toronto (EST / EDT)',
  responseTime: 'Typically replies within 24 hours',
  email: 'beligh.hamdi@gmail.com',
  githubUrl: 'https://github.com/beligh-hamdi',
  linkedinUrl: 'https://www.linkedin.com/in/beligh/',
  mediumUrl: 'https://medium.com/@beligh.hamdi',
  stats: [
    { label: 'Core Stack', value: 'Java · Spring · Angular', icon: 'layers' },
    { label: 'GitHub', value: '70+ Public Repos', icon: 'code' },
    { label: 'Base', value: 'Montreal, CA', icon: 'location_on' },
  ],
  pillars: [
    {
      id: 'java-spring',
      title: 'Java & Spring Boot',
      description:
        'Architecting secure, production-grade backend services with Java, Spring Boot, Spring Security, REST APIs, and clean design patterns.',
      icon: 'hub',
      medallionShape: 'squircle',
      tone: 'primary',
    },
    {
      id: 'frontend-m3',
      title: 'Angular, React & M3 UI',
      description:
        'Engineering accessible, responsive web applications in Angular and React grounded in Material Design 3 tokens, motion physics, and crisp TypeScript.',
      icon: 'auto_awesome',
      medallionShape: 'clover',
      tone: 'tertiary',
    },
    {
      id: 'ai-agents-mcp',
      title: 'AI Agents, MCP & Skills',
      description:
        'Building reusable AI coding skills, Model Context Protocol integrations, and pragmatic LLM workflows for modern engineering teams.',
      icon: 'smart_toy',
      medallionShape: 'arch',
      tone: 'secondary',
    },
    {
      id: 'writing-leadership',
      title: 'Tech Leadership & Writing',
      description:
        'Leading delivery, mentoring developers, and publishing deep dives on AI engineering, web frameworks, Angular, and developer productivity.',
      icon: 'menu_book',
      medallionShape: 'pill',
      tone: 'primary',
    },
  ] satisfies CraftPillar[],
  projects: [
    {
      id: 'ai-skills',
      title: 'AI Agent Skills',
      tagline: 'Published on skills.sh/beligh-hamdi/skills',
      description:
        'Curated collection of reusable AI agent skills covering Angular 22, Material Design 3 Expressive conventions, and Maven build workflows.',
      tags: ['AI Skills', 'Angular', 'M3 Expressive', 'Maven'],
      year: '2026',
      icon: 'auto_fix_high',
      accent: 'primary',
      url: 'https://github.com/beligh-hamdi/skills',
      highlight: 'Published on skills.sh',
    },
    {
      id: 'ngx-tools',
      title: 'ngx-tools',
      tagline: 'Angular 22 utilities & developer toolkit',
      description:
        'A TypeScript developer utilities suite built with Angular 22 and deployed to GitHub Pages for everyday frontend and web engineering workflows.',
      tags: ['Angular 22', 'TypeScript', 'GitHub Pages', 'DX'],
      year: '2026',
      icon: 'construction',
      accent: 'tertiary',
      url: 'https://beligh-hamdi.github.io/ngx-tools/',
      highlight: 'Live web toolkit',
    },
    {
      id: 'sb4-security',
      title: 'Spring Boot 4 Security',
      tagline: 'Modern Java & Spring Security reference',
      description:
        'Hands-on reference repository exploring Spring Boot 4 security configurations, API hardening, and clean Java backend architecture.',
      tags: ['Java', 'Spring Boot 4', 'Spring Security', 'Maven'],
      year: '2026',
      icon: 'shield_lock',
      accent: 'secondary',
      url: 'https://github.com/beligh-hamdi/sb4-security',
      highlight: 'Production security patterns',
    },
  ] satisfies ProjectItem[],
  socials: [
    {
      id: 'linkedin',
      label: 'LinkedIn',
      handle: '/in/beligh',
      url: 'https://www.linkedin.com/in/beligh/',
      icon: 'work',
      description: 'Career journey, Lead Developer experience, and professional network.',
    },
    {
      id: 'github',
      label: 'GitHub',
      handle: '@beligh-hamdi',
      url: 'https://github.com/beligh-hamdi',
      icon: 'code',
      description: '70+ open-source repositories across Java, Spring, Angular, and AI skills.',
    },
    {
      id: 'medium',
      label: 'Medium',
      handle: '@beligh.hamdi',
      url: 'https://medium.com/@beligh.hamdi',
      icon: 'edit_note',
      description: 'Published guides on Angular, Chrome dev workflows, and LLM fundamentals.',
    },
    {
      id: 'blog',
      label: 'Blog',
      handle: 'beligh-hamdi.github.io/blog',
      url: '/blog',
      icon: 'rss_feed',
      description: 'Essays on MCP, AI agents, modern web frameworks, and engineering.',
    },
  ] satisfies SocialLink[],
};
