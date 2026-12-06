export type BlogCategory =
  | 'Design Systems'
  | 'React'
  | 'Architecture'
  | 'Engineering';

export type ArticleBlock =
  | { type: 'paragraph'; text: string }
  | { type: 'heading'; text: string }
  | { type: 'callout'; title: string; text: string }
  | { type: 'code'; language: string; code: string }
  | { type: 'list'; items: string[] };

export interface BlogPost {
  slug: string;
  title: string;
  excerpt: string;
  category: BlogCategory;
  date: string;
  readTime: string;
  tags: string[];
  featured?: boolean;
  coverTone: 'primary' | 'secondary' | 'tertiary';
  coverShape: 'cookie' | 'clover' | 'arch' | 'burst';
  icon: string;
  blocks: ArticleBlock[];
}

export const BLOG_CATEGORIES: ('All' | BlogCategory)[] = [
  'All',
  'Design Systems',
  'React',
  'Architecture',
  'Engineering',
];

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: 'm3-expressive-two-track-spring-physics',
    title: 'Two-Track Spring Physics in React: Separating Spatial from Effects',
    excerpt:
      'Why Material Design 3 Expressive never bounces colors or opacity, and how separating spatial and effects tokens transforms UI tactility.',
    category: 'Design Systems',
    date: 'Nov 24, 2026',
    readTime: '6 min read',
    tags: ['M3 Expressive', 'Motion', 'CSS', 'UX'],
    featured: true,
    coverTone: 'primary',
    coverShape: 'cookie',
    icon: 'motion_photos_on',
    blocks: [
      {
        type: 'paragraph',
        text: 'Most web transitions still lump every visual change under a single generic ease-in-out timer. When a button changes color, scales down, and morphs its corner radius on the same curve, it either feels sluggish or uncomfortably jittery.',
      },
      {
        type: 'heading',
        text: 'The Core Rule: Bounce Geometry, Never Effects',
      },
      {
        type: 'paragraph',
        text: 'Material Design 3 Expressive solves this cleanly with two independent spring tracks. Spatial springs carry energetic overshoot for movement, scale, rotation, and shape morphing. Effects springs are critically damped (damping ratio = 1.0) so color, opacity, and elevation settle crisply with zero overshoot.',
      },
      {
        type: 'code',
        language: 'css',
        code: `.m3-btn-filled {
  border-radius: 9999px;
  transition:
    transform 340ms cubic-bezier(0.42, 1.67, 0.21, 0.9),
    border-radius 340ms cubic-bezier(0.42, 1.67, 0.21, 0.9),
    background-color 150ms cubic-bezier(0.31, 0.94, 0.34, 1);
}

.m3-btn-filled:active {
  transform: scale(0.94);
  border-radius: 12px;
}`,
      },
      {
        type: 'callout',
        title: 'Accessibility First',
        text: 'Every spring-based micro-interaction must honor prefers-reduced-motion: reduce. Spatial slides, bounces, and continuous shape morphs should degrade cleanly to instantaneous state changes or subtle opacity transitions.',
      },
      {
        type: 'heading',
        text: 'Practical Choreography Guidelines',
      },
      {
        type: 'list',
        items: [
          'Stagger sibling cards by 45–65ms each, capping total stagger around 300ms so navigation stays snappy.',
          'Morph pill buttons into 12px rounded squares on :active press for unmistakable tactile feedback.',
          'Animate Material Symbols variable axes (FILL 0 -> 1, GRAD -25 -> 0) on the effects track so icons gain weight without shifting layout.',
        ],
      },
    ],
  },
  {
    slug: 'tailwind-v4-layer-guardrails-design-systems',
    title: 'Tailwind CSS v4 & Semantic Design Tokens Without Utility Collisions',
    excerpt:
      'Lessons from building a multi-palette M3 token system in Tailwind v4—including why @layer components and color-mix() change everything.',
    category: 'Engineering',
    date: 'Nov 10, 2026',
    readTime: '5 min read',
    tags: ['Tailwind v4', 'CSS Tokens', 'Theming'],
    coverTone: 'tertiary',
    coverShape: 'clover',
    icon: 'palette',
    blocks: [
      {
        type: 'paragraph',
        text: 'Tailwind CSS v4 embraces native CSS cascade layers directly. That brings massive performance and simplicity wins, along with one crucial rule for design-system authors: unlayered custom classes beat @layer utilities.',
      },
      {
        type: 'heading',
        text: 'Always Wrap Design Primitives in @layer components',
      },
      {
        type: 'paragraph',
        text: 'If you define .m3-card outside any @layer, adding responsive utility overrides like md:p-8 or rounded-3xl on that element will silently lose the cascade battle. Wrapping all custom tokens and component classes inside @layer components preserves predictable composability.',
      },
      {
        type: 'code',
        language: 'css',
        code: `@layer components {
  .m3-card {
    background-color: var(--md-sys-color-surface-container-lowest);
    border-radius: var(--m3-shape-xl);
  }
}`,
      },
      {
        type: 'heading',
        text: 'State Layers Powered by color-mix()',
      },
      {
        type: 'paragraph',
        text: 'Instead of hardcoding separate hover hex values for every light, dark, and dynamic palette combination, CSS color-mix(in srgb, ...) lets you derive exact 8% hover and 10% pressed M3 state layers straight from semantic surface and primary variables.',
      },
    ],
  },
  {
    slug: 'zero-reflow-typography-variable-fonts',
    title: 'Zero-Reflow Emphasis: Pairing Variable Display Fonts with Crisp UI Type',
    excerpt:
      'How M3 Expressive expands the type scale to 30 styles and lets active tabs and cards bolden smoothly without shifting a single pixel.',
    category: 'Design Systems',
    date: 'Oct 27, 2026',
    readTime: '4 min read',
    tags: ['Typography', 'Variable Fonts', 'M3'],
    coverTone: 'secondary',
    coverShape: 'arch',
    icon: 'text_fields',
    blocks: [
      {
        type: 'paragraph',
        text: 'Have you ever clicked a navigation tab and watched the entire row jitter horizontally by two pixels because the active label switched from font-weight 400 to 700? Zero-reflow emphasis exists specifically to eliminate that visual distraction.',
      },
      {
        type: 'heading',
        text: 'Same Metrics, Stronger Emotional Hierarchy',
      },
      {
        type: 'paragraph',
        text: 'M3 Expressive pairs 15 baseline type styles with 15 emphasized counterparts that share identical font-size and line-height. Combined with expressive variable display faces like Bricolage Grotesque or Roboto Flex, headlines command immediate attention while UI labels remain calm and rock-steady.',
      },
      {
        type: 'callout',
        title: 'Dark Mode Optical Grade Tip',
        text: 'For Material Symbols on dark surfaces, set GRAD to -25 at rest. Light glyphs on dark backgrounds appear optically thicker due to halation—nudging grade downward restores crisp stroke balance.',
      },
    ],
  },
  {
    slug: 'react-19-clean-component-boundaries',
    title: 'Structuring Resilient React 19 Applications with Clean State Boundaries',
    excerpt:
      'Practical heuristics for keeping React components composable, accessible, and fast without over-engineering global stores.',
    category: 'React',
    date: 'Oct 12, 2026',
    readTime: '7 min read',
    tags: ['React 19', 'TypeScript', 'State'],
    coverTone: 'primary',
    coverShape: 'burst',
    icon: 'deployed_code',
    blocks: [
      {
        type: 'paragraph',
        text: 'Great frontend architecture rarely starts with the heaviest library in the ecosystem. It starts with crisp ownership boundaries: knowing which state belongs to the URL, which belongs to local interaction, and which truly deserves shared context.',
      },
      {
        type: 'heading',
        text: 'Three Questions Before Lifting State',
      },
      {
        type: 'list',
        items: [
          'Should reloading or sharing the URL preserve this state? Put it in router params or query strings.',
          'Does this affect visual theme, snackbars, or cross-route shell chrome? A focused Context provider keeps it clean.',
          'Is this purely transient interaction (hover, form draft, filter transition)? Keep it colocalized with the component.',
        ],
      },
      {
        type: 'paragraph',
        text: 'When every component receives strictly typed props and owns only the state it truly governs, refactors become low-risk and onboarding new engineers takes hours instead of weeks.',
      },
    ],
  },
  {
    slug: 'surface-containers-over-box-shadows',
    title: 'Why 5 Tonal Surface Containers Beat Drop Shadows in Dark Mode',
    excerpt:
      'Replacing legacy elevation shadows with Material 3 surface-container-lowest through surface-container-highest for effortless visual depth.',
    category: 'Architecture',
    date: 'Sep 29, 2026',
    readTime: '5 min read',
    tags: ['Color System', 'Dark Mode', 'UI Architecture'],
    coverTone: 'tertiary',
    coverShape: 'cookie',
    icon: 'layers',
    blocks: [
      {
        type: 'paragraph',
        text: 'Drop shadows work reasonably well on bright white canvases, yet they nearly vanish on deep dark backgrounds. Material 3 decouples visual hierarchy from z-elevation by introducing five explicit tonal surface containers.',
      },
      {
        type: 'list',
        items: [
          'surface-container-lowest: Purest card contrast for primary interactive tiles.',
          'surface-container-low: Generous hero containers and soft section groupings.',
          'surface-container: Navigation rails, persistent shells, and tonal tiles.',
          'surface-container-high: Search bars, menus, dialogs, and floating controls.',
          'surface-container-highest: Active input fills and prominent badges.',
        ],
      },
      {
        type: 'paragraph',
        text: 'Once your UI expresses hierarchy through tonal surfaces instead of heavy borders or muddy shadows, switching between light, dark, and dynamic palettes becomes automatic and consistently legible.',
      },
    ],
  },
  {
    slug: 'shipping-fast-react-profiles-github-pages',
    title: 'Shipping Zero-Friction React SPAs on GitHub Pages with Clean Routes',
    excerpt:
      'A practical guide to Vite builds, SPA 404 route restoration, theme flash prevention, and Lighthouse-ready static assets.',
    category: 'Engineering',
    date: 'Sep 14, 2026',
    readTime: '4 min read',
    tags: ['Vite', 'GitHub Pages', 'Performance'],
    coverTone: 'secondary',
    coverShape: 'clover',
    icon: 'rocket_launch',
    blocks: [
      {
        type: 'paragraph',
        text: 'Static hosting on GitHub Pages remains one of the fastest, cleanest ways to publish a personal engineering profile and technical blog. The only classic snag is handling direct refreshes on nested client-side routes like /blog/my-post.',
      },
      {
        type: 'heading',
        text: 'The Tiny 404 Route-Restore Pattern',
      },
      {
        type: 'paragraph',
        text: 'By placing a lightweight public/404.html that stores the requested pathname in sessionStorage and redirects to /, then restoring history.replaceState() in index.html before React mounts, visitors get clean URLs with zero hash-routing clutter.',
      },
      {
        type: 'callout',
        title: 'Preventing Dark-Mode Flash',
        text: 'Always apply the persisted .dark class and dynamic data-palette attribute inside a tiny inline script in index.html before CSS paints. That guarantees instant theme fidelity with zero flicker.',
      },
    ],
  },
];

export function getPostBySlug(slug: string): BlogPost | undefined {
  return BLOG_POSTS.find((post) => post.slug === slug);
}
