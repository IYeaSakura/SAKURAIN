import { afterEach, describe, expect, it, vi } from 'vitest';

import { fetchStatus, isStatusPayload, type StatusPayload } from './status';

function payload(overrides: Partial<StatusPayload> = {}): StatusPayload {
  return {
    generatedAt: '2027-01-01T12:00:00+08:00',
    version: 'test',
    uptimeSeconds: 10,
    startedAt: '2027-01-01T11:59:50+08:00',
    retentionDays: 7,
    hours: 24,
    system: {},
    series: {
      requests: [],
      errors: [],
      cpu: [],
      memory: [],
      load: [],
      rx: [],
      tx: [],
    },
    statusCodes: {},
    errorPaths: {},
    topPaths: [],
    totals: { requests: 0, errors: 0, errorRate: 0 },
    services: [],
    containers: { available: false, items: [] },
    git: { total: 0, activeDays: 0, heatmap: [], recent: [] },
    host: { hostname: 'hidden', timezone: 'Asia/Shanghai', python: '3.12' },
    ...overrides,
  };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('isStatusPayload', () => {
  it('accepts a restricted public snapshot', () => {
    expect(isStatusPayload(payload({ restricted: true }))).toBe(true);
  });

  it('rejects payloads without the series shape', () => {
    expect(isStatusPayload({ ...payload(), series: {} })).toBe(false);
  });

  it('rejects payloads without container metadata', () => {
    const value = payload();
    delete (value as Partial<StatusPayload>).containers;
    expect(isStatusPayload(value)).toBe(false);
  });
});

describe('fetchStatus', () => {
  it('requests the requested window and validates the response', async () => {
    const body = payload({ hours: 72 });
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(JSON.stringify(body), { status: 200 }));

    await expect(fetchStatus(72)).resolves.toMatchObject({ hours: 72 });
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain('hours=72');
  });

  it('rejects a response that does not look like status data', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ detail: 'nope' }), { status: 200 })
    );
    await expect(fetchStatus(25)).rejects.toThrow();
  });
});
