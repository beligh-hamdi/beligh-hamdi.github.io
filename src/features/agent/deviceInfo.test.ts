import { afterEach, describe, expect, it, vi } from 'vitest';
import { readDeviceInfo } from './deviceInfo';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('readDeviceInfo', () => {
  it('reports cores and returns nulls for what the browser does not expose', async () => {
    const info = await readDeviceInfo();
    expect(info.cores === null || info.cores > 0).toBe(true);
    expect(info.gpu).toBeNull();
    expect(info.pageMemoryBytes).toBeNull();
  });

  it('builds the GPU name from the WebGPU adapter info', async () => {
    vi.stubGlobal('navigator', {
      hardwareConcurrency: 8,
      deviceMemory: 8,
      gpu: { requestAdapter: async () => ({ info: { vendor: 'apple', architecture: 'metal-3', description: 'Apple M2' } }) },
    });
    const info = await readDeviceInfo();
    expect(info).toMatchObject({ gpu: 'apple metal-3 Apple M2', cores: 8, deviceMemoryGb: 8 });
  });

  it('survives a failing adapter request', async () => {
    vi.stubGlobal('navigator', {
      hardwareConcurrency: 4,
      gpu: { requestAdapter: async () => Promise.reject(new Error('no gpu')) },
    });
    expect((await readDeviceInfo()).gpu).toBeNull();
  });
});
