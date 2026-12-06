import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { store } from '../store/store';
import { setLanguage, setThemeMode, type ThemeMode } from '../store/slices/preferencesSlice';
import { BLOG_CATEGORIES, BLOG_POSTS, getPostBySlug, type BlogPost } from '../data/posts';
import type { LanguageCode } from '../data/i18n';
import { getProfile } from '../data/profile';
import { WEBMCP_TOOLS, type WebMcpToolName } from '../data/webmcp';

/**
 * WebMCP (https://webmachinelearning.github.io/webmcp/): exposes site capabilities as
 * tools that in-browser AI agents can call through `document.modelContext`.
 * The API is an evolving draft, so everything is feature-detected and failures are silent.
 */
interface WebMcpRegistration {
  name: string;
  title: string;
  description: string;
  inputSchema: Record<string, unknown>;
  annotations?: { readOnlyHint?: boolean };
  execute: (input: Record<string, unknown>) => Promise<unknown> | unknown;
}

interface ModelContext {
  registerTool: (tool: WebMcpRegistration, options?: { signal?: AbortSignal }) => Promise<unknown> | unknown;
}

function getModelContext(): ModelContext | null {
  if (typeof document === 'undefined') return null;
  // Chrome 152+ uses document.modelContext; navigator.modelContext is the older/spec name.
  const candidate =
    (document as unknown as { modelContext?: ModelContext }).modelContext ??
    (navigator as unknown as { modelContext?: ModelContext }).modelContext;
  return candidate && typeof candidate.registerTool === 'function' ? candidate : null;
}

const siteOrigin = () => window.location.origin;
const postUrl = (post: BlogPost) => `${siteOrigin()}/blog/${post.slug}`;
const asString = (value: unknown) => (typeof value === 'string' ? value.trim() : '');
const asInt = (value: unknown, fallback: number, min: number, max: number) =>
  typeof value === 'number' && Number.isFinite(value)
    ? Math.min(max, Math.max(min, Math.trunc(value)))
    : fallback;

function postText(post: BlogPost): string {
  return post.blocks
    .map((block) => {
      switch (block.type) {
        case 'paragraph':
          return block.text;
        case 'heading':
          return `## ${block.text}`;
        case 'callout':
          return `${block.title}: ${block.text}`;
        case 'code':
          return block.code;
        case 'list':
          return block.items.map((item) => `- ${item}`).join('\n');
        case 'sources':
          return '';
      }
    })
    .filter(Boolean)
    .join('\n\n');
}

function createHandlers(navigate: (to: string) => void): Record<WebMcpToolName, WebMcpRegistration['execute']> {
  const language = () => store.getState().preferences.language;

  return {
    get_profile: () => {
      const p = getProfile(language());
      return {
        name: p.fullName,
        role: p.role,
        headline: p.headline,
        summary: p.subheadline,
        location: p.location,
        availability: p.availability,
        stats: p.stats,
        pillars: p.pillars.map(({ title, description }) => ({ title, description })),
        projects: p.projects.map(({ title, tagline, tags, year, url }) => ({ title, tagline, tags, year, url })),
        links: {
          github: p.githubUrl,
          linkedin: p.linkedinUrl,
          twitter: p.twitterUrl,
          medium: p.mediumUrl,
          contactPage: `${siteOrigin()}/contact`,
        },
      };
    },

    get_skills: (input) => {
      const filter = asString(input.group).toLowerCase();
      return getProfile(language())
        .skills.filter((group) => !filter || group.group.toLowerCase().includes(filter))
        .map(({ group, items }) => ({ group, items }));
    },

    list_blog_posts: (input) => {
      const category = asString(input.category).toLowerCase();
      const query = asString(input.query).toLowerCase();
      const limit = asInt(input.limit, 10, 1, 50);
      const offset = asInt(input.offset, 0, 0, Number.MAX_SAFE_INTEGER);
      const matches = BLOG_POSTS.filter(
        (post) =>
          (!category || category === 'all' || post.category.toLowerCase() === category) &&
          (!query ||
            [post.title, post.excerpt, ...post.tags].some((field) => field.toLowerCase().includes(query))),
      );
      return {
        total: matches.length,
        offset,
        categories: BLOG_CATEGORIES.filter((c) => c !== 'All'),
        posts: matches.slice(offset, offset + limit).map((post) => ({
          slug: post.slug,
          title: post.title,
          excerpt: post.excerpt,
          category: post.category,
          date: post.date,
          tags: post.tags,
          url: postUrl(post),
        })),
      };
    },

    get_blog_post: (input) => {
      const post = getPostBySlug(asString(input.slug));
      if (!post) throw new Error('No blog article matches that slug. Call list_blog_posts to find valid slugs.');
      const sources = post.blocks.flatMap((block) => (block.type === 'sources' ? block.items : []));
      return {
        slug: post.slug,
        title: post.title,
        category: post.category,
        date: post.date,
        readTime: post.readTime,
        tags: post.tags,
        url: postUrl(post),
        text: postText(post),
        sources,
      };
    },

    navigate_to: (input) => {
      const slug = asString(input.slug);
      let path: string;
      if (slug) {
        if (!getPostBySlug(slug)) throw new Error('No blog article matches that slug.');
        path = `/blog/${slug}`;
      } else {
        const page = asString(input.page) || 'home';
        const routes: Record<string, string> = { home: '/', blog: '/blog', contact: '/contact' };
        if (!(page in routes)) throw new Error('page must be one of: home, blog, contact.');
        path = routes[page];
      }
      navigate(path);
      return { navigatedTo: `${siteOrigin()}${path}` };
    },

    set_preferences: (input) => {
      const rawTheme = asString(input.theme);
      const rawLang = asString(input.language);
      if (rawTheme && rawTheme !== 'light' && rawTheme !== 'dark') throw new Error('theme must be "light" or "dark".');
      if (rawLang && rawLang !== 'en' && rawLang !== 'fr') throw new Error('language must be "en" or "fr".');
      const theme = rawTheme as ThemeMode | '';
      const lang = rawLang as LanguageCode | '';
      if (theme) store.dispatch(setThemeMode(theme));
      if (lang) store.dispatch(setLanguage(lang));
      const { themeMode, language: current } = store.getState().preferences;
      return { theme: themeMode, language: current };
    },
  };
}

/** Registers the site's WebMCP tools while mounted; a no-op where WebMCP is unsupported. */
export function useWebMcp() {
  const navigate = useNavigate();
  const navigateRef = useRef(navigate);
  navigateRef.current = navigate;

  useEffect(() => {
    const modelContext = getModelContext();
    if (!modelContext) return;

    const controller = new AbortController();
    const handlers = createHandlers((to) => navigateRef.current(to));

    for (const tool of WEBMCP_TOOLS) {
      try {
        const result = modelContext.registerTool(
          { ...tool, execute: (input) => handlers[tool.name](input ?? {}) },
          { signal: controller.signal },
        );
        // Registration is async in newer Chrome; ignore rejections (e.g. duplicate name).
        Promise.resolve(result).catch(() => undefined);
      } catch {
        // Unsupported shape on this browser version — skip silently.
      }
    }

    return () => controller.abort();
  }, []);
}
