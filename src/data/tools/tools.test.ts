import { describe, expect, it } from 'vitest';
import { TOOLS, TOOL_TAGS, toolsWithTag } from './tools';
import { getMessages } from '../i18n';

describe('tools catalog', () => {
  it('lists tools under /tools with unique ids and paths', () => {
    expect(TOOLS.length).toBeGreaterThan(0);
    expect(new Set(TOOLS.map((tool) => tool.id)).size).toBe(TOOLS.length);
    expect(new Set(TOOLS.map((tool) => tool.to)).size).toBe(TOOLS.length);
    for (const tool of TOOLS) expect(tool.to).toMatch(/^\/tools\/[a-z-]+$/);
  });

  it('gives every tool a color tone and a shape', () => {
    for (const tool of TOOLS) {
      expect(['primary', 'secondary', 'tertiary']).toContain(tool.tone);
      expect(['cookie', 'clover', 'burst', 'arch']).toContain(tool.shape);
    }
  });

  it('describes every tool in both languages', () => {
    for (const language of ['en', 'fr'] as const) {
      const items = getMessages(language).tools.items as Record<string, { title: string; description: string }>;
      for (const tool of TOOLS) expect(items[tool.id]?.title).toBeTruthy();
    }
  });

  it('tags every tool with known types, each with an icon and both translations', () => {
    const ids = TOOL_TAGS.map((tag) => tag.id);
    for (const tool of TOOLS) {
      expect(tool.tags.length).toBeGreaterThan(0);
      for (const tag of tool.tags) expect(ids).toContain(tag);
    }
    for (const tag of TOOL_TAGS) {
      expect(tag.icon).toBeTruthy();
      expect(toolsWithTag(tag.id).length).toBeGreaterThan(0);
      for (const language of ['en', 'fr'] as const) expect(getMessages(language).tools.tags[tag.id]).toBeTruthy();
    }
  });

  it('filters by type and returns everything without one', () => {
    expect(toolsWithTag(null)).toEqual(TOOLS);
    expect(toolsWithTag('medical').map((tool) => tool.id)).toEqual(['medgemma']);
    expect(toolsWithTag('decisions').map((tool) => tool.id)).toEqual(['judge']);
    expect(toolsWithTag('search').every((tool) => tool.tags.includes('search'))).toBe(true);
  });
});
