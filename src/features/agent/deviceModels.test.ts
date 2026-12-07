import { afterEach, describe, expect, it, vi } from 'vitest';
import { deviceAssistantModels, deviceMaxNumTokens, deviceModelId } from './deviceModels';
import { ASSISTANT_MODEL } from '../../data/tools/assistant';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 27_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/140.0 Mobile/15E148 Safari/604.1';
const ANDROID = 'Mozilla/5.0 (Linux; Android 16; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Mobile Safari/537.36';

const as = (userAgent: string, maxTouchPoints = 5) => vi.stubGlobal('navigator', { userAgent, maxTouchPoints });

afterEach(() => vi.unstubAllGlobals());

describe('device models', () => {
  it('offers only the small model, with a smaller context, on iPhone (Chrome included)', () => {
    as(IPHONE);
    expect(deviceAssistantModels().map((model) => model.id)).toEqual(['e2b']);
    expect(deviceModelId('e4b')).toBe('e2b');
    expect(deviceMaxNumTokens()).toBe(ASSISTANT_MODEL.appleMobile.maxNumTokens);
  });

  it('treats an iPad that reports itself as a Mac as Apple mobile', () => {
    as('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0 Safari/605.1.15', 5);
    expect(deviceModelId('e4b')).toBe('e2b');
  });

  it('keeps every model and the full context on Android', () => {
    as(ANDROID);
    expect(deviceAssistantModels().map((model) => model.id)).toEqual(['e2b', 'e4b']);
    expect(deviceModelId('e4b')).toBe('e4b');
    expect(deviceMaxNumTokens()).toBe(ASSISTANT_MODEL.maxNumTokens);
  });
});
