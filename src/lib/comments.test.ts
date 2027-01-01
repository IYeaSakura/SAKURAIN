import { afterEach, describe, expect, it, vi } from 'vitest';

import { readEditToken, saveEditToken } from './comments';

function stubStorage(): Map<string, string> {
  const store = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => store.clear(),
  });
  return store;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('comment edit tokens', () => {
  it('stores tokens under the comment namespace', () => {
    const store = stubStorage();
    saveEditToken(42, 'secret-token');
    expect(store.get('sakurain-cmt-token:42')).toBe('secret-token');
    expect(readEditToken(42)).toBe('secret-token');
  });

  it('keeps tokens isolated per comment', () => {
    stubStorage();
    saveEditToken(1, 'one');
    saveEditToken(2, 'two');
    expect(readEditToken(1)).toBe('one');
    expect(readEditToken(2)).toBe('two');
    expect(readEditToken(3)).toBeNull();
  });

  it('does not throw when storage is unavailable', () => {
    vi.stubGlobal('localStorage', undefined);
    expect(() => saveEditToken(1, 'x')).not.toThrow();
    expect(readEditToken(1)).toBeNull();
  });
});
