import { beforeAll, describe, expect, it, vi } from 'vitest';

let searchPostSlugs: (query: string) => string[];

beforeAll(async () => {
  // Pin the date after every article so the whole archive is published.
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2030-01-01T12:00:00'));
  vi.resetModules();
  ({ searchPostSlugs } = await import('./search'));
  vi.useRealTimers();
});

describe('searchPostSlugs', () => {
  it('returns nothing for an empty query', () => {
    expect(searchPostSlugs('')).toEqual([]);
    expect(searchPostSlugs('   ')).toEqual([]);
  });

  it('finds an article by a word from its title', () => {
    expect(searchPostSlugs('fargate')).toContain('amazon-ecs-fargate-32-vcpu-tasks');
  });

  it('matches prefixes', () => {
    expect(searchPostSlugs('kuber')).toContain('kubernetes-1-37-garhwal-whats-new');
  });

  it('tolerates a one-letter typo', () => {
    expect(searchPostSlugs('kubernets')).toContain('kubernetes-1-37-garhwal-whats-new');
  });

  it('finds words that only appear in the article text', () => {
    expect(searchPostSlugs('reciprocal rank fusion')).toContain('rag-in-production-hybrid-search-reranking');
  });

  it('ignores accents', () => {
    expect(searchPostSlugs('securite')).toEqual(searchPostSlugs('sécurité'));
  });

  it('requires every word to match', () => {
    const both = searchPostSlugs('graphql grpc');
    expect(both).toContain('rest-soap-graphql-grpc-choosing-an-api-style');
    expect(searchPostSlugs('graphql grpc zzzzzzzz')).toEqual([]);
  });
});
