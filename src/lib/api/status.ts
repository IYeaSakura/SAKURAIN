import { API_BASE } from '@/config/version';
import { cachedJson } from '@/lib/client-cache';

export interface StatusPoint {
  t: string;
  v: number;
}

export interface StatusContainer {
  id: string;
  name: string;
  image: string;
  state: string;
  status: string;
  restarts: number;
  cpuPct: number | null;
  memBytes: number | null;
  memPct: number | null;
  netIn: number;
  netOut: number;
}

export interface StatusService {
  name: string;
  url: string;
  status: number;
  latencyMs: number;
  ok: boolean;
  error?: string;
}

export interface StatusPayload {
  generatedAt: string;
  version: string;
  uptimeSeconds: number;
  startedAt: string;
  retentionDays: number;
  hours: number;
  system: Record<string, number>;
  series: {
    requests: StatusPoint[];
    errors: StatusPoint[];
    cpu: StatusPoint[];
    memory: StatusPoint[];
    load: StatusPoint[];
    rx: StatusPoint[];
    tx: StatusPoint[];
  };
  statusCodes: Record<string, number>;
  errorPaths: Record<string, number>;
  topPaths: { path: string; count: number; avgMs: number; maxMs: number }[];
  totals: { requests: number; errors: number; errorRate: number };
  services: StatusService[];
  containers: { available: boolean; items: StatusContainer[] };
  git: {
    total: number;
    activeDays: number;
    heatmap: { date: string; count: number }[];
    recent: { sha: string; title: string; author: string; date: string }[];
  };
  host: { hostname: string; timezone: string; python: string };
}

function isStatusPayload(value: unknown): value is StatusPayload {
  if (!value || typeof value !== 'object') return false;
  const data = value as Partial<StatusPayload>;
  return (
    typeof data.generatedAt === 'string' &&
    typeof data.totals === 'object' &&
    typeof data.series === 'object' &&
    Array.isArray(data.series?.requests) &&
    Array.isArray(data.services) &&
    typeof data.containers === 'object'
  );
}

/** 面板数据。缓存 20 秒，窗口内重复打开不重复打接口。 */
export async function fetchStatus(): Promise<StatusPayload> {
  return cachedJson<StatusPayload>(`${API_BASE}/api/status`, {
    ttl: 20_000,
    validate: isStatusPayload,
  });
}
