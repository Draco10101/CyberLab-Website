import { useCallback, useEffect, useId, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowUpRight, Lock, RefreshCw } from 'lucide-react';
import {
  aggregateCommitsByBucket,
  buildRepoStarsComparison,
  computeMetricsSummary,
  parseGitHubCommitsResponse,
  type CommitGranularity,
  type GitHubCommitItem,
  type GitHubRepoMetricItem,
  type RepoScope,
} from '../utils/dracoMetrics';
import { formatIsoDateShort } from '../utils/portalLogic';

interface DracoMetricsDashboardProps {
  owner: string;
  publicRepos: GitHubRepoMetricItem[];
  isLoadingRepos: boolean;
}

type ChartLayoutMode = 'split' | 'commits' | 'stars';

interface ChartTooltipPayloadItem {
  name?: string;
  value?: number;
  color?: string;
}

interface CustomTooltipProps {
  active?: boolean;
  label?: string;
  payload?: ChartTooltipPayloadItem[];
}

function MetricsTooltip({ active, label, payload }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  return (
    <div className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 shadow-lg">
      <p className="font-mono font-semibold text-slate-200">{label}</p>
      <div className="mt-1.5 space-y-1">
        {payload.map((entry) => (
          <div key={entry.name} className="flex items-center justify-between gap-4">
            <span className="text-slate-400">{entry.name}</span>
            <span className="font-mono font-semibold tabular-nums text-white">
              {entry.value ?? 0}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function DracoMetricsDashboard({
  owner,
  publicRepos,
  isLoadingRepos,
}: DracoMetricsDashboardProps) {
  const gradientId = useId();
  const [scope, setScope] = useState<RepoScope>('draco');
  const [granularity, setGranularity] = useState<CommitGranularity>('day');
  const [layoutMode, setLayoutMode] = useState<ChartLayoutMode>('split');
  const [selectedCommitRepo, setSelectedCommitRepo] = useState<string>('Draco-Cyber-Lab-App');

  const [commits, setCommits] = useState<GitHubCommitItem[]>([]);
  const [commitStatus, setCommitStatus] = useState<'loading' | 'ready' | 'private' | 'error'>(
    'loading'
  );

  const commitRepoOptions = useMemo(() => {
    const names = publicRepos.map((repo) => repo.name);
    const ordered = Array.from(
      new Set(['Draco-Cyber-Lab-App', ...names, 'Github-Dracos-Version'])
    );
    return ordered;
  }, [publicRepos]);

  const fetchCommitsForRepo = useCallback(
    async (repoName: string) => {
      if (repoName === 'Github-Dracos-Version') {
        const isPublic = publicRepos.some((item) => item.name === 'Github-Dracos-Version');
        if (!isPublic) {
          setCommits([]);
          setCommitStatus('private');
          return;
        }
      }

      setCommitStatus('loading');
      try {
        const res = await fetch(
          `https://api.github.com/repos/${owner}/${repoName}/commits?per_page=30`
        );
        if (!res.ok) {
          setCommits([]);
          setCommitStatus(res.status === 404 || res.status === 403 ? 'private' : 'error');
          return;
        }
        const raw = (await res.json()) as unknown;
        setCommits(parseGitHubCommitsResponse(raw, repoName, owner));
        setCommitStatus('ready');
      } catch {
        setCommits([]);
        setCommitStatus('error');
      }
    },
    [owner, publicRepos]
  );

  useEffect(() => {
    void fetchCommitsForRepo(selectedCommitRepo);
  }, [fetchCommitsForRepo, selectedCommitRepo]);

  const comparedRepos = useMemo(
    () => buildRepoStarsComparison(publicRepos, scope, 8),
    [publicRepos, scope]
  );

  const commitSeries = useMemo(
    () => aggregateCommitsByBucket(commits, granularity),
    [commits, granularity]
  );

  const summary = useMemo(
    () => computeMetricsSummary(comparedRepos, commits),
    [comparedRepos, commits]
  );

  return (
    <section
      id="draco-metrics"
      className="mx-auto max-w-6xl scroll-mt-20 px-4 pb-14 sm:px-6 lg:px-8"
    >
      <div className="rounded-xl border border-slate-800 bg-slate-900 p-6 sm:p-8">
        {/* Header & Interactive Controls */}
        <div className="flex flex-col justify-between gap-6 border-b border-slate-800 pb-6 lg:flex-row lg:items-end">
          <div>
            <p className="text-xs font-semibold tracking-wider text-sky-400 uppercase">
              Repository Analytics
            </p>
            <h2 className="text-balance mt-1.5 text-2xl font-bold text-white">
              Stars &amp; Commit Activity
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm text-slate-400">
              Live GitHub metrics for <span className="font-mono text-slate-200">{owner}</span>.
              Private repositories such as{' '}
              <span className="font-mono text-slate-300">Github-Dracos-Version</span> require
              authenticated access and are excluded from public totals.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2.5 sm:flex-nowrap">
            {/* View Mode Tabs */}
            <div
              role="tablist"
              aria-label="Chart View Mode"
              className="inline-flex rounded-lg border border-slate-800 bg-slate-950 p-1"
            >
              {(
                [
                  { id: 'split', label: 'Split View' },
                  { id: 'commits', label: 'Commit Activity' },
                  { id: 'stars', label: 'Stars & Forks' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={layoutMode === tab.id}
                  onClick={() => setLayoutMode(tab.id)}
                  className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                    layoutMode === tab.id
                      ? 'bg-sky-500 text-slate-950'
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => void fetchCommitsForRepo(selectedCommitRepo)}
              disabled={commitStatus === 'loading'}
              aria-label="Refresh commit metrics"
              className="inline-flex whitespace-nowrap shrink-0 items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-semibold text-slate-200 transition-colors hover:border-slate-500 disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${commitStatus === 'loading' ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              Refresh
            </button>
          </div>
        </div>

        {/* 4-Column KPI Summary Strip */}
        <div
          data-testid="draco-kpi-strip"
          className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-slate-800 bg-slate-800 sm:grid-cols-4"
        >
          <div className="bg-slate-950 p-4">
            <p className="text-xs text-slate-400">Public Stars ({scope === 'draco' ? 'Core' : 'All'})</p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-white">
              {isLoadingRepos ? '—' : summary.totalStars}
            </p>
          </div>
          <div className="bg-slate-950 p-4">
            <p className="text-xs text-slate-400">Public Forks ({scope === 'draco' ? 'Core' : 'All'})</p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-white">
              {isLoadingRepos ? '—' : summary.totalForks}
            </p>
          </div>
          <div className="bg-slate-950 p-4">
            <p className="text-xs text-slate-400">Fetched Commits</p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-sky-400">
              {commitStatus === 'loading'
                ? '—'
                : commitStatus === 'private'
                ? 'Private'
                : summary.recentCommits}
            </p>
          </div>
          <div className="bg-slate-950 p-4">
            <p className="text-xs text-slate-400">Latest Commit</p>
            <p className="mt-1 font-mono text-sm font-semibold tabular-nums text-slate-200 sm:text-base">
              {commitStatus === 'loading'
                ? 'Syncing...'
                : formatIsoDateShort(summary.latestCommitDate)}
            </p>
          </div>
        </div>

        {/* Charts Grid */}
        <div
          className={`mt-6 grid grid-cols-1 gap-6 ${
            layoutMode === 'split' ? 'lg:grid-cols-12' : ''
          }`}
        >
          {/* Commit Activity Chart */}
          {(layoutMode === 'split' || layoutMode === 'commits') && (
            <div
              data-testid="commit-activity-panel"
              className={`min-w-0 rounded-xl border border-slate-800 bg-slate-950 p-5 ${
                layoutMode === 'split' ? 'lg:col-span-7' : ''
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-white">Commit Activity</h3>
                  <p className="text-xs text-slate-400">
                    Recent commits grouped by {granularity === 'day' ? 'calendar day' : 'week'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <label htmlFor="metrics-commit-repo" className="sr-only">
                    Commit Repository
                  </label>
                  <select
                    id="metrics-commit-repo"
                    value={selectedCommitRepo}
                    onChange={(e) => setSelectedCommitRepo(e.target.value)}
                    className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-mono text-xs text-slate-100 focus:border-sky-500 focus:outline-none"
                  >
                    {commitRepoOptions.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </select>

                  <div
                    role="group"
                    aria-label="Commit Granularity"
                    className="inline-flex rounded-lg border border-slate-800 bg-slate-900 p-0.5"
                  >
                    <button
                      type="button"
                      onClick={() => setGranularity('day')}
                      aria-pressed={granularity === 'day'}
                      className={`whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                        granularity === 'day'
                          ? 'bg-sky-500 text-slate-950'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Daily
                    </button>
                    <button
                      type="button"
                      onClick={() => setGranularity('week')}
                      aria-pressed={granularity === 'week'}
                      className={`whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                        granularity === 'week'
                          ? 'bg-sky-500 text-slate-950'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Weekly
                    </button>
                  </div>
                </div>
              </div>

              <div className="mt-5 h-[260px] w-full min-w-0">
                {commitStatus === 'loading' ? (
                  <div className="flex h-full items-center justify-center rounded-lg border border-slate-800/80 bg-slate-900/50 text-xs text-slate-400">
                    Loading commit timeline...
                  </div>
                ) : commitStatus === 'private' ? (
                  <div className="flex h-full flex-col items-center justify-center rounded-lg border border-slate-800 bg-slate-900/40 p-6 text-center">
                    <Lock className="mb-2 h-6 w-6 text-amber-400" aria-hidden="true" />
                    <p className="text-sm font-semibold text-white">
                      Private or Restricted Commit History
                    </p>
                    <p className="mt-1 max-w-sm text-xs text-slate-400">
                      <span className="font-mono">{selectedCommitRepo}</span> is private or
                      unindexed on the public GitHub API. Select{' '}
                      <span className="font-mono text-sky-400">Draco-Cyber-Lab-App</span> to inspect
                      live public commits.
                    </p>
                  </div>
                ) : commitStatus === 'error' ? (
                  <div className="flex h-full flex-col items-center justify-center rounded-lg border border-slate-800 bg-slate-900/40 p-6 text-center">
                    <p className="text-sm font-semibold text-red-300">
                      Unable to load commit history
                    </p>
                    <button
                      type="button"
                      onClick={() => void fetchCommitsForRepo(selectedCommitRepo)}
                      className="mt-3 rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-800"
                    >
                      Retry Fetch
                    </button>
                  </div>
                ) : commitSeries.length === 0 ? (
                  <div className="flex h-full items-center justify-center rounded-lg border border-slate-800 bg-slate-900/40 text-xs text-slate-400">
                    No public commits recorded for {selectedCommitRepo}.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height={260}>
                    <AreaChart
                      data={commitSeries}
                      margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#0EA5E9" stopOpacity={0.35} />
                          <stop offset="95%" stopColor="#0EA5E9" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                      <XAxis
                        dataKey="label"
                        stroke="#64748B"
                        tick={{ fill: '#94A3B8', fontSize: 11 }}
                        tickLine={false}
                        axisLine={{ stroke: '#1E293B' }}
                      />
                      <YAxis
                        allowDecimals={false}
                        stroke="#64748B"
                        tick={{ fill: '#94A3B8', fontSize: 11 }}
                        tickLine={false}
                        axisLine={false}
                      />
                      <Tooltip content={<MetricsTooltip />} />
                      <Area
                        type="monotone"
                        dataKey="commits"
                        name="Commits"
                        stroke="#0EA5E9"
                        strokeWidth={2}
                        fill={`url(#${gradientId})`}
                        activeDot={{ r: 5, fill: '#38BDF8', stroke: '#0F172A', strokeWidth: 2 }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </div>

              {/* Compact Recent Commit Feed */}
              {commitStatus === 'ready' && commits.length > 0 && (
                <div className="mt-5 border-t border-slate-800 pt-4">
                  <p className="text-xs font-semibold text-slate-300">
                    Latest Commits ({selectedCommitRepo})
                  </p>
                  <ul className="mt-2.5 divide-y divide-slate-800/70">
                    {commits.slice(0, 3).map((commit) => (
                      <li
                        key={commit.sha}
                        className="flex items-center justify-between gap-3 py-2 text-xs"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className="shrink-0 font-mono text-[11px] text-sky-400">
                            {commit.sha}
                          </span>
                          <span className="truncate text-slate-200">{commit.message}</span>
                        </div>
                        <a
                          href={commit.htmlUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex shrink-0 items-center gap-1 font-mono text-[11px] tabular-nums text-slate-400 hover:text-sky-400"
                        >
                          {formatIsoDateShort(commit.dateIso)}
                          <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* Repository Stars & Forks Bar Chart */}
          {(layoutMode === 'split' || layoutMode === 'stars') && (
            <div
              data-testid="repo-stars-panel"
              className={`min-w-0 rounded-xl border border-slate-800 bg-slate-950 p-5 ${
                layoutMode === 'split' ? 'lg:col-span-5' : ''
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-white">Stars &amp; Forks</h3>
                  <p className="text-xs text-slate-400">
                    Public repository traction across {owner}
                  </p>
                </div>

                <div
                  role="group"
                  aria-label="Repository Comparison Scope"
                  className="inline-flex rounded-lg border border-slate-800 bg-slate-900 p-0.5"
                >
                  <button
                    type="button"
                    onClick={() => setScope('draco')}
                    aria-pressed={scope === 'draco'}
                    className={`whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                      scope === 'draco'
                        ? 'bg-sky-500 text-slate-950'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Draco &amp; Core
                  </button>
                  <button
                    type="button"
                    onClick={() => setScope('all')}
                    aria-pressed={scope === 'all'}
                    className={`whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                      scope === 'all'
                        ? 'bg-sky-500 text-slate-950'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    All Public
                  </button>
                </div>
              </div>

              <div className="mt-5 h-[260px] w-full min-w-0">
                {isLoadingRepos ? (
                  <div className="flex h-full items-center justify-center rounded-lg border border-slate-800/80 bg-slate-900/50 text-xs text-slate-400">
                    Loading repository metrics...
                  </div>
                ) : comparedRepos.length === 0 ? (
                  <div className="flex h-full items-center justify-center rounded-lg border border-slate-800 bg-slate-900/40 p-6 text-center text-xs text-slate-400">
                    No public repository star or fork data returned. Refresh to retry GitHub API
                    sync.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart
                      data={comparedRepos}
                      layout="vertical"
                      margin={{ top: 4, right: 16, left: 4, bottom: 4 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" horizontal={false} />
                      <XAxis
                        type="number"
                        allowDecimals={false}
                        stroke="#64748B"
                        tick={{ fill: '#94A3B8', fontSize: 11 }}
                        tickLine={false}
                        axisLine={{ stroke: '#1E293B' }}
                      />
                      <YAxis
                        type="category"
                        dataKey="name"
                        width={136}
                        stroke="#64748B"
                        tick={{ fill: '#CBD5E1', fontSize: 11 }}
                        tickLine={false}
                        axisLine={false}
                        tickFormatter={(val: string) =>
                          val.length > 18 ? `${val.slice(0, 17)}…` : val
                        }
                      />
                      <Tooltip
                        content={<MetricsTooltip />}
                        cursor={{ fill: 'rgba(30, 41, 59, 0.45)' }}
                      />
                      <Legend
                        wrapperStyle={{ fontSize: '12px', color: '#CBD5E1', paddingTop: '6px' }}
                      />
                      <Bar
                        dataKey="stars"
                        name="Stars"
                        fill="#0EA5E9"
                        radius={[0, 4, 4, 0]}
                        maxBarSize={14}
                      />
                      <Bar
                        dataKey="forks"
                        name="Forks"
                        fill="#10B981"
                        radius={[0, 4, 4, 0]}
                        maxBarSize={14}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>

              <p className="mt-4 border-t border-slate-800 pt-3 text-xs text-slate-400">
                Showing {comparedRepos.length} public{' '}
                {comparedRepos.length === 1 ? 'repository' : 'repositories'} ranked by stars and
                forks.
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
