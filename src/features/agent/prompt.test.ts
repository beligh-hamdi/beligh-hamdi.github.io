import { describe, expect, it } from 'vitest';
import { buildSystemPrompt, buildUserMessage, getPageContext, sourcesFor } from './prompt';
import type { SiteChunk } from '../../data/search/siteIndex';

const chunk = (id: string, url: string, title: string, text: string): SiteChunk => ({
  id, kind: 'post', title, url, text, extra: '',
});

describe('buildSystemPrompt', () => {
  it('tells the model the resume is part of what it can answer about, in both languages', () => {
    expect(buildSystemPrompt('en', 'Ada')).toMatch(/resume/i);
    expect(buildSystemPrompt('fr', 'Ada')).toMatch(/\bCV\b/);
  });
});

describe('getPageContext', () => {
  it('classifies routes', () => {
    expect(getPageContext('/').kind).toBe('home');
    expect(getPageContext('/blog').kind).toBe('blog');
    expect(getPageContext('/blog/').kind).toBe('blog');
    expect(getPageContext('/blog/some-slug').kind).toBe('post');
    expect(getPageContext('/contact').kind).toBe('contact');
    expect(getPageContext('/nope').kind).toBe('other');
  });
});

describe('prompts', () => {
  it('puts the name and language into the system prompt', () => {
    expect(buildSystemPrompt('en', 'Ada Lovelace')).toContain('Ada Lovelace');
    expect(buildSystemPrompt('en', 'Ada')).toContain('Reply in English');
    expect(buildSystemPrompt('fr', 'Ada')).toContain('français');
  });

  it('builds the user turn with numbered context, the page and the question', () => {
    const message = buildUserMessage(
      'en',
      ' What is MCP? ',
      [chunk('a#0', '/blog/a', 'Article A', 'Text A'), chunk('b#0', '/blog/b', 'Article B', 'Text B')],
      { kind: 'post', url: '/blog/a' },
    );
    expect(message).toContain('[1] Article A (/blog/a)\nText A');
    expect(message).toContain('[2] Article B (/blog/b)');
    expect(message).toContain('/blog/a');
    expect(message.trimEnd().endsWith('Question: What is MCP?')).toBe(true);
  });

  it('says so when there is no context', () => {
    expect(buildUserMessage('en', 'Hi', [], { kind: 'home', url: '/' })).toContain('No relevant context');
  });

  it('lists each source page once', () => {
    const sources = sourcesFor([
      chunk('a#0', '/blog/a', 'A', '1'),
      chunk('a#1', '/blog/a', 'A', '2'),
      chunk('b#0', '/blog/b', 'B', '3'),
    ]);
    expect(sources).toEqual([
      { title: 'A', url: '/blog/a' },
      { title: 'B', url: '/blog/b' },
    ]);
  });
});
