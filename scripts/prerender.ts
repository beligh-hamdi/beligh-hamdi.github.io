import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * Build-time pre-rendering of every static route (GitHub Pages serves HTTP 200 per folder).
 * Each page gets its own <title>, description, canonical, Open Graph tags, an embedded
 * JSON-LD entity graph (Person / WebSite / Blog / BlogPosting linked by @id) and the
 * article text in the HTML body, so crawlers that do not run JavaScript still see the content.
 * All data comes from src/data/*.json — nothing is hardcoded here.
 */

const SITE = 'https://beligh-hamdi.github.io';
const PERSON_ID = `${SITE}/#person`;
const WEBSITE_ID = `${SITE}/#website`;
const BLOG_ID = `${SITE}/blog/#blog`;

type Block =
  | { type: 'paragraph'; text: string }
  | { type: 'heading'; text: string }
  | { type: 'callout'; title: string; text: string }
  | { type: 'code'; language: string; code: string }
  | { type: 'list'; items: string[] }
  | { type: 'sources'; items: { label: string; url: string }[] };

interface Post {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  tags: string[];
  blocks: Block[];
  isoDate: string;
}

interface Skill {
  group: string;
  items: string[];
}

interface Profile {
  fullName: string;
  firstName: string;
  avatarUrl?: string;
  email: string;
  githubUrl: string;
  linkedinUrl: string;
  twitterUrl?: string;
  mediumUrl?: string;
  localized: {
    en: { role: string; headline: string; subheadline: string; availability: string; location: string; skills: Skill[] };
  };
}

interface Page {
  route: string; // '' for home
  title: string;
  description: string;
  type: 'website' | 'article';
  jsonLd: Record<string, unknown>[];
  body: string;
  publishedTime?: string;
}

const esc = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const readJson = <T,>(path: string) => JSON.parse(readFileSync(path, 'utf8')) as T;

function loadPosts(postsDir: string): Post[] {
  return readdirSync(postsDir, { recursive: true, encoding: 'utf8' })
    .filter((file) => /(^|[\\/])\d{4}-\d{2}-\d{2}\.json$/.test(file))
    .map((file) => ({
      ...readJson<Omit<Post, 'isoDate'>>(resolve(postsDir, file)),
      isoDate: /(\d{4}-\d{2}-\d{2})\.json$/.exec(file)![1],
    }))
    .sort((a, b) => b.isoDate.localeCompare(a.isoDate));
}

function renderBlocks(blocks: Block[], sourcesTitle: string): string {
  return blocks
    .map((block) => {
      switch (block.type) {
        case 'paragraph':
          return `<p>${esc(block.text)}</p>`;
        case 'heading':
          return `<h2>${esc(block.text)}</h2>`;
        case 'callout':
          return `<aside><strong>${esc(block.title)}</strong> <span>${esc(block.text)}</span></aside>`;
        case 'code':
          return `<pre><code>${esc(block.code)}</code></pre>`;
        case 'list':
          return `<ul>${block.items.map((item) => `<li>${esc(item)}</li>`).join('')}</ul>`;
        case 'sources':
          return `<h2>${esc(sourcesTitle)}</h2><ul>${block.items
            .map((item) => `<li><a href="${esc(item.url)}" rel="noopener noreferrer">${esc(item.label)}</a></li>`)
            .join('')}</ul>`;
      }
    })
    .join('\n');
}

type UiText = Pick<ReturnType<typeof readUiText>, 'nav' | 'sourcesTitle' | 'primaryNavLabel'>;

/** UI labels come from src/data/i18n/en.json (no hardcoded strings). */
function readUiText(en: { nav: { home: string; about: string; blog: string; tools: string; contact: string; primaryNavLabel: string }; blog: { sourcesTitle: string } }) {
  return { nav: en.nav, sourcesTitle: en.blog.sourcesTitle, primaryNavLabel: en.nav.primaryNavLabel };
}

const fill = (template: string, values: Record<string, string>) =>
  template.replace(/\{(\w+)\}/g, (_, key: string) => values[key] ?? '');

const renderNav = (ui: UiText) =>
  `<nav aria-label="${esc(ui.primaryNavLabel)}"><a href="/">${esc(ui.nav.home)}</a> <a href="/about">${esc(ui.nav.about)}</a> <a href="/blog">${esc(ui.nav.blog)}</a> <a href="/tools">${esc(ui.nav.tools)}</a> <a href="/contact">${esc(ui.nav.contact)}</a></nav>`;

function setMeta(html: string, attr: 'name' | 'property', key: string, content: string): string {
  const pattern = new RegExp(`<meta\\s+${attr}="${key}"\\s+content="[^"]*"\\s*/>`);
  const tag = `<meta ${attr}="${key}" content="${esc(content)}" />`;
  return pattern.test(html) ? html.replace(pattern, () => tag) : html.replace('</head>', () => `    ${tag}\n  </head>`);
}

/** Keeps "<" out of the inline script so article text can never close it early. */
const BACKSLASH = String.fromCharCode(92);
const safeJson = (value: unknown) => JSON.stringify(value, null, 2).replace(/</g, () => BACKSLASH + 'u003c');

function renderPage(template: string, page: Page, profile: Profile, ui: UiText): string {
  // GitHub Pages serves folders at a trailing-slash URL (the slashless form answers 301), so that is the canonical form.
  const url = page.route ? `${SITE}/${page.route}/` : `${SITE}/`;
  let html = template;
  html = html.replace(/<title>[\s\S]*?<\/title>/, () => `<title>${esc(page.title)}</title>`);
  html = setMeta(html, 'name', 'description', page.description);
  html = html.replace(/<link rel="canonical"[^>]*>/, () => `<link rel="canonical" href="${url}" />`);
  html = setMeta(html, 'property', 'og:type', page.type);
  html = setMeta(html, 'property', 'og:url', url);
  html = setMeta(html, 'property', 'og:title', page.title);
  html = setMeta(html, 'property', 'og:description', page.description);
  html = setMeta(html, 'name', 'twitter:title', page.title);
  html = setMeta(html, 'name', 'twitter:description', page.description);
  if (page.publishedTime) html = setMeta(html, 'property', 'article:published_time', page.publishedTime);

  // Replace any template JSON-LD with this page's linked entity graph.
  html = html.replace(/\s*<script type="application\/ld\+json">[\s\S]*?<\/script>/g, '');
  const graph = safeJson({ '@context': 'https://schema.org', '@graph': page.jsonLd });
  html = html.replace('</head>', () => `    <script type="application/ld+json">\n${graph}\n    </script>\n  </head>`);

  // data-prerendered content is for crawlers/no-JS; the head script adds html.js so it is hidden once React renders.
  const root = `<div id="root"><div data-prerendered>\n<header>${renderNav(ui)}</header>\n<main>\n${page.body}\n</main>\n<footer><p>${esc(profile.fullName)} — ${esc(profile.localized.en.location)}</p></footer>\n</div></div>`;
  return html.replace(/<div id="root">\s*<\/div>/, () => root);
}

export function prerenderRoutes(rootDir: string): void {
  const distDir = resolve(rootDir, 'dist');
  const about = readJson<{
    localized: { en: { summary: string } };
    jobs: { start: string; end: string | null; localized: { en: { role: string; company: string; location: string; bullets: string[] } } }[];
    education: { localized: { en: { title: string; school: string } } }[];
  }>(resolve(rootDir, 'src/data/core/about.json'));
  const toolList = readJson<{ tools: { id: string; to: string }[] }>(resolve(rootDir, 'src/data/tools/tools.json')).tools;
  const template = readFileSync(resolve(distDir, 'index.html'), 'utf8');
  const profile = readJson<Profile>(resolve(rootDir, 'src/data/core/profile.json'));
  const en = readJson<{
    nav: { home: string; about: string; blog: string; tools: string; contact: string; primaryNavLabel: string };
    about: { title: string; subtitle: string; timelineTitle: string; educationTitle: string };
    meta: { homeTitle: string; pageTitle: string };
    home: { skillsTitle: string };
    blog: { title: string; subtitle: string; sourcesTitle: string };
    contact: { title: string; subtitle: string };
    semantic: { title: string; subtitle: string; privacy: string };
    assistant: { title: string; pageSubtitle: string };
    medgemma: { title: string; subtitle: string; warningTitle: string; warning: string };
    judge: { title: string; subtitle: string; privacy: string };
    tools: { title: string; subtitle: string; items: Record<string, { title: string; description: string }> };
  }>(
    resolve(rootDir, 'src/data/i18n/en.json'),
  );
  const posts = loadPosts(resolve(rootDir, 'src/data/posts'));
  const p = profile.localized.en;
  const ui = readUiText(en);
  const sameAs = [profile.linkedinUrl, profile.githubUrl, profile.mediumUrl, profile.twitterUrl].filter(
    (link): link is string => Boolean(link),
  );

  const person = (withEmail: boolean) => ({
    '@type': 'Person',
    '@id': PERSON_ID,
    name: profile.fullName,
    url: `${SITE}/`,
    image: profile.avatarUrl?.startsWith('/') ? `${SITE}${profile.avatarUrl}` : profile.avatarUrl,
    jobTitle: p.role,
    address: { '@type': 'PostalAddress', addressLocality: p.location },
    knowsAbout: p.skills.flatMap((group) => group.items),
    sameAs,
    ...(withEmail ? { email: `mailto:${profile.email}` } : {}),
  });
  const website = {
    '@type': 'WebSite',
    '@id': WEBSITE_ID,
    url: `${SITE}/`,
    name: profile.fullName,
    inLanguage: 'en',
    publisher: { '@id': PERSON_ID },
  };
  const blog = {
    '@type': 'Blog',
    '@id': BLOG_ID,
    url: `${SITE}/blog/`,
    name: en.blog.title,
    description: en.blog.subtitle,
    inLanguage: 'en',
    isPartOf: { '@id': WEBSITE_ID },
    author: { '@id': PERSON_ID },
    publisher: { '@id': PERSON_ID },
  };

  const pages: Page[] = [
    {
      route: '',
      title: fill(en.meta.homeTitle, { name: profile.fullName }),
      description: `${p.headline} ${p.subheadline}`,
      type: 'website',
      jsonLd: [person(false), website],
      body: [
        `<h1>${esc(p.headline)}</h1>`,
        `<p>${esc(profile.fullName)} — ${esc(p.role)}</p>`,
        `<p>${esc(p.subheadline)}</p>`,
        `<p>${esc(p.availability)}</p>`,
        `<h2>${esc(en.home.skillsTitle)}</h2>`,
        ...p.skills.map((g) => `<h3>${esc(g.group)}</h3><ul>${g.items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>`),
      ].join('\n'),
    },
    {
      route: 'blog',
      title: fill(en.meta.pageTitle, { page: en.nav.blog, name: profile.fullName }),
      description: en.blog.subtitle,
      type: 'website',
      jsonLd: [person(false), website, blog],
      body: [
        `<h1>${esc(en.blog.title)}</h1>`,
        `<p>${esc(en.blog.subtitle)}</p>`,
        `<ul>${posts
          .map((post) => `<li><a href="/blog/${esc(post.slug)}">${esc(post.title)}</a> — ${esc(post.excerpt)}</li>`)
          .join('\n')}</ul>`,
      ].join('\n'),
    },
    {
      route: 'tools',
      title: fill(en.meta.pageTitle, { page: en.nav.tools, name: profile.fullName }),
      description: en.tools.subtitle,
      type: 'website',
      jsonLd: [person(false), website],
      body: [
        `<h1>${esc(en.tools.title)}</h1>`,
        `<p>${esc(en.tools.subtitle)}</p>`,
        `<ul>${toolList
          .map((tool) => `<li><a href="${esc(tool.to)}">${esc(en.tools.items[tool.id].title)}</a> — ${esc(en.tools.items[tool.id].description)}</li>`)
          .join('')}</ul>`,
      ].join('\n'),
    },
    {
      route: 'tools/assistant',
      title: fill(en.meta.pageTitle, { page: en.assistant.title, name: profile.fullName }),
      description: en.assistant.pageSubtitle,
      type: 'website',
      jsonLd: [
        person(false),
        website,
        {
          '@type': 'WebPage',
          '@id': `${SITE}/tools/assistant/#page`,
          url: `${SITE}/tools/assistant/`,
          name: en.assistant.title,
          description: en.assistant.pageSubtitle,
          isPartOf: { '@id': WEBSITE_ID },
        },
      ],
      body: [`<h1>${esc(en.assistant.title)}</h1>`, `<p>${esc(en.assistant.pageSubtitle)}</p>`].join('\n'),
    },
    {
      route: 'tools/semantic-search',
      title: fill(en.meta.pageTitle, { page: en.semantic.title, name: profile.fullName }),
      description: en.semantic.subtitle,
      type: 'website',
      jsonLd: [
        person(false),
        website,
        {
          '@type': 'WebPage',
          '@id': `${SITE}/tools/semantic-search/#page`,
          url: `${SITE}/tools/semantic-search/`,
          name: en.semantic.title,
          description: en.semantic.subtitle,
          isPartOf: { '@id': WEBSITE_ID },
        },
      ],
      body: [`<h1>${esc(en.semantic.title)}</h1>`, `<p>${esc(en.semantic.subtitle)}</p>`, `<p>${esc(en.semantic.privacy)}</p>`].join('\n'),
    },
    {
      route: 'tools/health-education-assistant',
      title: fill(en.meta.pageTitle, { page: en.medgemma.title, name: profile.fullName }),
      description: en.medgemma.subtitle,
      type: 'website',
      jsonLd: [
        person(false),
        website,
        {
          '@type': 'WebPage',
          '@id': `${SITE}/tools/health-education-assistant/#page`,
          url: `${SITE}/tools/health-education-assistant/`,
          name: en.medgemma.title,
          description: en.medgemma.subtitle,
          isPartOf: { '@id': WEBSITE_ID },
        },
      ],
      body: [
        `<h1>${esc(en.medgemma.title)}</h1>`,
        `<p>${esc(en.medgemma.subtitle)}</p>`,
        `<p><strong>${esc(en.medgemma.warningTitle)}.</strong> ${esc(en.medgemma.warning)}</p>`,
      ].join('\n'),
    },
    {
      route: 'tools/judge',
      title: fill(en.meta.pageTitle, { page: en.judge.title, name: profile.fullName }),
      description: en.judge.subtitle,
      type: 'website',
      jsonLd: [
        person(false),
        website,
        {
          '@type': 'WebPage',
          '@id': `${SITE}/tools/judge/#page`,
          url: `${SITE}/tools/judge/`,
          name: en.judge.title,
          description: en.judge.subtitle,
          isPartOf: { '@id': WEBSITE_ID },
        },
      ],
      body: [`<h1>${esc(en.judge.title)}</h1>`, `<p>${esc(en.judge.subtitle)}</p>`, `<p>${esc(en.judge.privacy)}</p>`].join('\n'),
    },
    {
      route: 'about',
      title: fill(en.meta.pageTitle, { page: en.nav.about, name: profile.fullName }),
      description: about.localized.en.summary,
      type: 'website',
      jsonLd: [
        person(true),
        website,
        {
          '@type': 'AboutPage',
          '@id': `${SITE}/about/#page`,
          url: `${SITE}/about/`,
          name: en.about.title,
          isPartOf: { '@id': WEBSITE_ID },
          about: { '@id': PERSON_ID },
        },
      ],
      body: [
        `<h1>${esc(en.about.title)}</h1>`,
        `<p>${esc(about.localized.en.summary)}</p>`,
        `<h2>${esc(en.about.timelineTitle)}</h2>`,
        `<ol>${about.jobs
          .map((job) => {
            const j = job.localized.en;
            return `<li><h3>${esc(j.role)} — ${esc(j.company)}</h3><p>${esc(job.start)} – ${esc(job.end ?? 'present')} · ${esc(j.location)}</p><ul>${j.bullets.map((bullet) => `<li>${esc(bullet)}</li>`).join('')}</ul></li>`;
          })
          .join('')}</ol>`,
        `<h2>${esc(en.about.educationTitle)}</h2>`,
        `<ul>${about.education.map((item) => `<li>${esc(item.localized.en.title)} — ${esc(item.localized.en.school)}</li>`).join('')}</ul>`,
      ].join('\n'),
    },
    {
      route: 'contact',
      title: fill(en.meta.pageTitle, { page: en.nav.contact, name: profile.fullName }),
      description: en.contact.subtitle,
      type: 'website',
      jsonLd: [
        person(true),
        website,
        {
          '@type': 'ContactPage',
          '@id': `${SITE}/contact/#page`,
          url: `${SITE}/contact/`,
          name: en.contact.title,
          isPartOf: { '@id': WEBSITE_ID },
          about: { '@id': PERSON_ID },
        },
      ],
      body: [
        `<h1>${esc(en.contact.title)}</h1>`,
        `<p>${esc(en.contact.subtitle)}</p>`,
        `<p><a href="mailto:${esc(profile.email)}">${esc(profile.email)}</a></p>`,
        `<ul>${sameAs.map((link) => `<li><a href="${esc(link)}" rel="noopener noreferrer">${esc(link)}</a></li>`).join('')}</ul>`,
      ].join('\n'),
    },
    ...posts.map<Page>((post) => ({
      route: `blog/${post.slug}`,
      title: fill(en.meta.pageTitle, { page: post.title, name: profile.fullName }),
      description: post.excerpt,
      type: 'article',
      publishedTime: post.isoDate,
      jsonLd: [
        person(false),
        website,
        blog,
        {
          '@type': 'BlogPosting',
          '@id': `${SITE}/blog/${post.slug}/#article`,
          mainEntityOfPage: { '@type': 'WebPage', '@id': `${SITE}/blog/${post.slug}/` },
          url: `${SITE}/blog/${post.slug}/`,
          headline: post.title,
          description: post.excerpt,
          articleSection: post.category,
          keywords: post.tags.join(', '),
          datePublished: post.isoDate,
          dateModified: post.isoDate,
          inLanguage: 'en',
          author: { '@id': PERSON_ID },
          publisher: { '@id': PERSON_ID },
          isPartOf: { '@id': BLOG_ID },
          image: `${SITE}/icons/pwa-512x512.png`,
        },
      ],
      body: [
        `<article>`,
        `<p><a href="/blog">Blog</a> · ${esc(post.category)} · <time datetime="${post.isoDate}">${post.isoDate}</time></p>`,
        `<h1>${esc(post.title)}</h1>`,
        `<p>${esc(post.excerpt)}</p>`,
        renderBlocks(post.blocks, en.blog.sourcesTitle),
        `</article>`,
      ].join('\n'),
    })),
  ];

  for (const page of pages) {
    const targetDir = resolve(distDir, page.route);
    mkdirSync(targetDir, { recursive: true });
    writeFileSync(resolve(targetDir, 'index.html'), renderPage(template, page, profile, ui));
  }
}
