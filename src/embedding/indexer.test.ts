import { describe, expect, it, vi } from 'vitest';
import { embedPassages } from './indexer';
import { createMemoryVectorCache } from './vectorStore';

const embed = vi.fn(async (texts: string[]) => texts.map((text) => Float32Array.from([text.length])));

const deps = (extra = {}) => ({ embed, cache: createMemoryVectorCache(), keyPrefix: 'm:256', batchSize: 2, ...extra });
const inputs = ['a', 'bb', 'ccc', 'dddd', 'eeeee'].map((text) => ({ id: text, text }));

describe('embedPassages', () => {
  it('embeds in batches and returns vectors in input order', async () => {
    embed.mockClear();
    const vectors = await embedPassages(inputs, deps());
    expect(vectors.map((v) => v[0])).toEqual([1, 2, 3, 4, 5]);
    expect(embed.mock.calls.map(([texts]) => texts.length)).toEqual([2, 2, 1]);
  });

  it('reuses cached vectors so a second run embeds nothing', async () => {
    const shared = deps();
    await embedPassages(inputs, shared);
    embed.mockClear();
    const progress: number[] = [];
    await embedPassages(inputs, { ...shared, onProgress: (done) => progress.push(done) });
    expect(embed).not.toHaveBeenCalled();
    expect(progress).toEqual([5]);
  });

  it('embeds only the passages whose text changed', async () => {
    const shared = deps();
    await embedPassages(inputs, shared);
    embed.mockClear();
    await embedPassages([...inputs.slice(0, 4), { id: 'eeeee', text: 'changed text' }], shared);
    expect(embed.mock.calls).toEqual([[['changed text']]]);
  });

  it('keeps models apart through the key prefix', async () => {
    const cache = createMemoryVectorCache();
    await embedPassages(inputs, { ...deps(), cache, keyPrefix: 'one' });
    embed.mockClear();
    await embedPassages(inputs, { ...deps(), cache, keyPrefix: 'two' });
    expect(embed).toHaveBeenCalled();
  });

  it('stops when aborted and keeps the batches already stored', async () => {
    const controller = new AbortController();
    const shared = deps({ signal: controller.signal, onProgress: (done: number) => done >= 2 && controller.abort() });
    await expect(embedPassages(inputs, shared)).rejects.toMatchObject({ name: 'AbortError' });
    embed.mockClear();
    await embedPassages(inputs, { ...shared, signal: undefined, onProgress: undefined });
    expect(embed.mock.calls.flatMap(([texts]) => texts)).toEqual(['ccc', 'dddd', 'eeeee']);
  });
});
