'use client';

/**
 * System 面板。
 *
 * 只讲指标：流量、延迟、资源、容器、服务探活和 Git 画像。
 * 内容资产、定时任务这类运维配置不放在这里 —— 那是后台的事。
 *
 * 页面加载一次就停，不做轮询：数据由后端定时采集并缓存快照，
 * 面板上的时间戳就是后端生成快照的时间，要新数据点「刷新」重拉。
 */

import { useCallback, useEffect, useMemo, useState } from 'react';

import { fetchStatus } from '@/lib/api/status';
import type { StatusContainer, StatusPayload, StatusPoint } from '@/lib/api/status';
import { useTranslation } from '@/hooks';
import { AreaChart, Heatmap, Meter, Sparkline, StatusBars } from '@/components/status/charts';

import '@/components/status/status.css';
import { PageLoader } from '@/components/ui/page-loader';

function formatNumber(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 10_000) return `${(value / 1_000).toFixed(1)}k`;
  return value.toLocaleString();
}

function formatBytes(bytes: number | null): string {
  if (bytes === null) return '—';
  if (bytes >= 1024 ** 3) return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
  if (bytes >= 1024 ** 2) return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${bytes} B`;
}

function formatDuration(seconds: number, labels: { d: string; h: string; m: string; s: string }): string {
  if (seconds <= 0) return `0${labels.s}`;
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (days > 0) return `${days}${labels.d} ${hours}${labels.h}`;
  if (hours > 0) return `${hours}${labels.h} ${minutes}${labels.m}`;
  if (minutes > 0) return `${minutes}${labels.m} ${seconds % 60}${labels.s}`;
  return `${seconds}${labels.s}`;
}

/** 快照生成时间按时区分HH:mm:ss，拿不到就显示 —。 */
function formatSnapshotTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleTimeString();
}

function averageLatency(points: StatusPoint[]): number {
  if (points.length === 0) return 0;
  return points.reduce((sum, point) => sum + point.v, 0) / points.length;
}

/** 三个固定窗口。后端只接受 1 / 24 / 168。 */
const RANGE_OPTIONS = [
  { value: 1, key: 'range1h' },
  { value: 24, key: 'range24h' },
  { value: 168, key: 'range7d' },
] as const;

export default function SystemPage() {
  const { t } = useTranslation();
  const copy = t.status;
  const [data, setData] = useState<StatusPayload | null>(null);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState<24 | 1 | 168>(24);

  const load = useCallback(async () => {
    try {
      const payload = await fetchStatus(range);
      setData(payload);
      setError(false);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => {
    void load();
  }, [load]);

  const statusBarItems = useMemo(() => {
    if (!data) return [];
    return Object.entries(data.statusCodes)
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count);
  }, [data]);

  const containers = data?.containers.items ?? [];
  const runningCount = containers.filter((item) => item.state === 'running').length;
  const healthyServices = data?.services.filter((service) => service.ok).length ?? 0;

  if (loading && !data) {
    return <PageLoader label={copy.loading} />;
  }

  if (error && !data) {
    return (
      <main className="st-page">
        <div className="st-error">
          <h2>{copy.errorTitle}</h2>
          <button type="button" onClick={() => void load()}>
            {t.common.retry}
          </button>
        </div>
      </main>
    );
  }

  if (!data) return null;

  const memTotal = data.system.mem_total_mb ?? 0;
  const memUsed = data.system.mem_used_mb ?? 0;
  const diskTotal = data.system.disk_total_gb ?? 0;
  const diskUsed = data.system.disk_used_gb ?? 0;

  return (
    <main className="st-page">
      <header className="st-header">
        <div className="st-header-main">
          <p className="st-kicker">SAKURAIN / {copy.title}</p>
          <h1>{copy.title}</h1>
          <p className="st-sub">{copy.subtitle}</p>
        </div>
        <div className="st-header-side">
          <div className="st-range" role="group" aria-label={copy.rangeLabel}>
            {RANGE_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                className={range === option.value ? 'is-active' : undefined}
                onClick={() => setRange(option.value)}
              >
                {copy[option.key]}
              </button>
            ))}
          </div>
          <button type="button" className="st-refresh" onClick={() => void load()}>
            {copy.refresh}
          </button>
          <p className="st-updated">
            {copy.updatedAt} {formatSnapshotTime(data.generatedAt)}
          </p>
        </div>
      </header>

      <section className="st-kpis">
        <Kpi
          label={copy.kpiRequests}
          value={formatNumber(data.totals.requests)}
          hint={`${data.hours}h`}
        />
        <Kpi
          label={copy.kpiErrorRate}
          value={`${data.totals.errorRate.toFixed(2)}%`}
          hint={`${formatNumber(data.totals.errors)} errors`}
          danger={data.totals.errorRate > 1}
        />
        <Kpi
          label={copy.kpiLatency}
          value={`${Math.round(averageLatency(data.series.requests))}ms`}
          hint={copy.avg}
        />
        <Kpi
          label={copy.uptime}
          value={formatDuration(data.uptimeSeconds, {
            d: copy.days,
            h: copy.hours,
            m: copy.minutes,
            s: copy.seconds,
          })}
          hint={data.version}
        />
        <Kpi
          label={copy.kpiCpu}
          value={`${(data.system.cpu_busy_percent ?? 0).toFixed(1)}%`}
          hint={copy.cpu}
        />
        <Kpi
          label={copy.kpiMem}
          value={memTotal ? `${((memUsed / memTotal) * 100).toFixed(0)}%` : '—'}
          hint={`${memUsed.toFixed(0)} / ${memTotal.toFixed(0)} MB`}
        />
        <Kpi
          label={copy.kpiContainers}
          value={data.restricted ? '—' : `${runningCount}/${containers.length || '—'}`}
          hint={copy.state}
        />
        <Kpi
          label={copy.kpiServices}
          value={`${healthyServices}/${data.services.length}`}
          hint={copy.latency}
        />
      </section>

      <AreaChart
        title={copy.requestsTitle}
        caption={
          data.series.requests.length < 6 ? (
            <>
              {copy.requestsCaption}
              <em className="st-warming">{copy.warming}</em>
            </>
          ) : (
            copy.requestsCaption
          )
        }
        data={data.series.requests}
        secondary={data.series.errors}
        unit=""
      />

      <section className="st-grid-two">
        <div className="st-panel">
          <div className="st-panel-head">
            <h3>{copy.resourcesTitle}</h3>
            <span className="st-panel-meta">{copy.host} {data.host.hostname || '—'}</span>
          </div>
          <div className="st-meters">
            <Meter
              label={copy.cpu}
              value={data.system.cpu_busy_percent ?? 0}
              max={100}
              unit="%"
              display={`${(data.system.cpu_busy_percent ?? 0).toFixed(1)}%`}
              danger={(data.system.cpu_busy_percent ?? 0) > 80}
            />
            <Meter
              label={copy.memory}
              value={memUsed}
              max={memTotal}
              display={`${memUsed.toFixed(0)} / ${memTotal.toFixed(0)} MB`}
              danger={memTotal > 0 && memUsed / memTotal > 0.9}
            />
            <Meter
              label={t.status.kpiDisk}
              value={diskUsed}
              max={diskTotal}
              display={`${diskUsed.toFixed(1)} / ${diskTotal.toFixed(1)} GB`}
              danger={diskTotal > 0 && diskUsed / diskTotal > 0.9}
            />
          </div>
        </div>

        <div className="st-panel">
          <div className="st-panel-head">
            <h3>{copy.statusCodes}</h3>
          </div>
          <StatusBars items={statusBarItems} />
        </div>
      </section>

      <section className="st-grid-four">
        <Sparkline
          label={copy.cpu}
          value={`${(data.system.cpu_busy_percent ?? 0).toFixed(1)}`}
          unit="%"
          data={data.series.cpu}
          stats={data.stats?.cpu}
          accent="var(--accent-primary)"
        />
        <Sparkline
          label={copy.memory}
          value={memTotal ? `${((memUsed / memTotal) * 100).toFixed(0)}` : '—'}
          unit="%"
          data={data.series.memory}
          stats={data.stats?.memory}
          accent="var(--accent-secondary)"
        />
        <Sparkline
          label={`${copy.network} ↓`}
          value={`${(data.system.net_rx_mb ?? 0).toFixed(0)}`}
          unit="MB"
          data={data.series.rx}
          stats={data.stats?.rx}
        />
        <Sparkline
          label={`${copy.network} ↑`}
          value={`${(data.system.net_tx_mb ?? 0).toFixed(0)}`}
          unit="MB"
          data={data.series.tx}
          stats={data.stats?.tx}
          accent="var(--accent-secondary)"
        />
      </section>

      <section className="st-grid-two">
        <div className="st-panel">
          <div className="st-panel-head">
            <h3>{copy.topPaths}</h3>
          </div>
          <table className="st-table">
            <thead>
              <tr>
                <th>{copy.path}</th>
                <th>{copy.hits}</th>
                <th>{copy.avg}</th>
                <th>{copy.max}</th>
              </tr>
            </thead>
            <tbody>
              {data.topPaths.map((item) => (
                <tr key={item.path}>
                  <td className="st-path">{item.path}</td>
                  <td>{item.count.toLocaleString()}</td>
                  <td>{item.avgMs.toFixed(0)}ms</td>
                  <td>{item.maxMs.toFixed(0)}ms</td>
                </tr>
              ))}
              {data.topPaths.length === 0 && (
                <tr>
                  <td colSpan={4} className="st-empty-cell">
                    {copy.noData}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="st-panel">
          <div className="st-panel-head">
            <h3>{copy.services}</h3>
          </div>
          <ul className="st-services">
            {data.services.map((service) => (
              <li key={service.name} className={service.ok ? 'is-up' : 'is-down'}>
                <span className="st-dot" />
                <div className="st-service-body">
                  <strong>{service.name}</strong>
                  {service.url ? <small>{service.url.replace(/^https?:\/\//, '')}</small> : null}
                </div>
                <div className="st-service-meta">
                  <b>{service.ok ? `${service.latencyMs.toFixed(0)}ms` : '—'}</b>
                  <small>{service.status || 'ERR'}</small>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {!data.restricted && (
      <section className="st-panel">
        <div className="st-panel-head">
          <h3>{copy.containers}</h3>
          <span className="st-panel-meta">
            {data.containers.available ? `${containers.length} · docker` : 'docker.sock 未挂载'}
          </span>
        </div>
        {containers.length === 0 ? (
          <div className="st-chart-empty">{copy.noData}</div>
        ) : (
          <div className="st-containers">
            {containers.map((item: StatusContainer) => (
              <div className="st-container" key={item.id}>
                <div className="st-container-head">
                  <strong>{item.name}</strong>
                  <span className={`st-pill ${item.state === 'running' ? 'is-ok' : 'is-bad'}`}>
                    {item.state}
                  </span>
                </div>
                <p className="st-container-image">{item.image}</p>
                <div className="st-container-row">
                  <span>CPU</span>
                  <b>{item.cpuPct === null ? '—' : `${item.cpuPct.toFixed(2)}%`}</b>
                </div>
                <div className="st-container-row">
                  <span>{copy.memory}</span>
                  <b>
                    {formatBytes(item.memBytes)}
                    {item.memPct === null ? '' : ` · ${item.memPct.toFixed(1)}%`}
                  </b>
                </div>
                <div className="st-container-row">
                  <span>{copy.restarts}</span>
                  <b>{item.restarts}</b>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
      )}

      <section className="st-grid-two">
        <div className="st-panel">
          <div className="st-panel-head">
            <h3>{copy.git}</h3>
            <span className="st-panel-meta">
              {data.git.total} {copy.commits} · {data.git.activeDays} {copy.activeDays}
            </span>
          </div>
          {!data.restricted && <Heatmap days={data.git.heatmap} />}
        </div>

        {!data.restricted && <div className="st-panel">
          <div className="st-panel-head">
            <h3>{copy.recentCommits}</h3>
          </div>
          <ul className="st-commits">
            {data.git.recent.map((commit) => (
              <li key={commit.sha}>
                <code>{commit.sha}</code>
                <span>{commit.title}</span>
                <time>{commit.date}</time>
              </li>
            ))}
            {data.git.recent.length === 0 && <li className="st-empty-cell">{copy.noData}</li>}
          </ul>
        </div>}
      </section>

      <footer className="st-foot">
        <span>
          {data.host.hostname || '—'} · {data.host.timezone} · Python {data.host.python}
        </span>
        <span>
          {copy.retention} {data.retentionDays} {copy.days}
        </span>
      </footer>
    </main>
  );
}

function Kpi({
  label,
  value,
  hint,
  danger,
}: {
  label: string;
  value: string;
  hint?: string;
  danger?: boolean;
}) {
  return (
    <div className={`st-kpi${danger ? ' is-danger' : ''}`}>
      <span className="st-kpi-label">{label}</span>
      <strong className="st-kpi-value">{value}</strong>
      {hint && <span className="st-kpi-hint">{hint}</span>}
    </div>
  );
}
