import { API_BASE } from '@/config/version';
import { cachedJson } from '@/lib/client-cache';

export interface StatusPoint {
  t: string;
  v: number;
}

export interface StatusStats {
  avg: number;
  max: number;
  min: number;
  last: number;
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
  url?: string;
  status: number;
  latencyMs: number;
  ok: boolean;
  error?: string;
}

export interface StatusPayload {
  /** 公开快照：主机名、容器明细、提交标题被后端隐去。 */
  restricted?: boolean;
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
  stats?: Record<keyof StatusPayload['series'], StatusStats>;
  stepMinutes?: number;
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

export function isStatusPayload(value: unknown): value is StatusPayload {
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

/**
 * 面板数据。
 *
 * 后端每 30 秒重算一次快照，前端只管读；本地缓存压到 10 秒，
 * 这样点「刷新」时基本能拿到新快照，又不会在连续交互里反复打接口。
 */
export async function fetchStatus(hours = 24): Promise<StatusPayload> {
  return cachedJson<StatusPayload>(`${API_BASE}/api/system?hours=${hours}`, {
    ttl: 10_000,
    validate: isStatusPayload,
  });
}
