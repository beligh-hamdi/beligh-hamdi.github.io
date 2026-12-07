import { describe, expect, it, vi } from 'vitest';
import { navigateToAction, setPreferencesAction } from './actions';
import { store } from '../../core/store/store';
import { BLOG_POSTS } from '../../data/posts/posts';

describe('navigateToAction', () => {
  it('opens a known page', () => {
    const navigate = vi.fn();
    const result = navigateToAction({ page: 'contact' }, navigate);
    expect(navigate).toHaveBeenCalledWith('/contact');
    expect(result.navigatedTo).toMatch(/\/contact$/);
  });

  it('opens the tools hub and the semantic search tool', () => {
    const navigate = vi.fn();
    navigateToAction({ page: 'tools' }, navigate);
    navigateToAction({ page: 'semantic-search' }, navigate);
    navigateToAction({ page: 'assistant' }, navigate);
    expect(navigate.mock.calls).toEqual([['/tools'], ['/tools/semantic-search'], ['/tools/assistant']]);
  });

  it('defaults to home and rejects unknown pages', () => {
    const navigate = vi.fn();
    navigateToAction({}, navigate);
    expect(navigate).toHaveBeenCalledWith('/');
    expect(() => navigateToAction({ page: 'admin' }, navigate)).toThrow(/page must be one of/);
  });

  it('opens a published article by slug and rejects unknown slugs', () => {
    const navigate = vi.fn();
    const slug = BLOG_POSTS[0].slug;
    navigateToAction({ slug }, navigate);
    expect(navigate).toHaveBeenCalledWith(`/blog/${slug}`);
    expect(() => navigateToAction({ slug: 'does-not-exist' }, navigate)).toThrow(/No blog article/);
  });
});

describe('setPreferencesAction', () => {
  it('changes theme and language', () => {
    const result = setPreferencesAction({ theme: 'dark', language: 'fr' });
    expect(result).toEqual({ theme: 'dark', language: 'fr' });
    expect(store.getState().preferences.language).toBe('fr');
    setPreferencesAction({ theme: 'light', language: 'en' });
  });

  it('accepts the system theme', () => {
    expect(setPreferencesAction({ theme: 'system' })).toEqual({ theme: 'system', language: 'en' });
    setPreferencesAction({ theme: 'light' });
  });

  it('rejects invalid values', () => {
    expect(() => setPreferencesAction({ theme: 'neon' })).toThrow(/theme must be/);
    expect(() => setPreferencesAction({ language: 'de' })).toThrow(/language must be/);
  });
});
