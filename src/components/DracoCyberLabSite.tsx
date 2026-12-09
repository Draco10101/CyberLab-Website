import { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Copy,
  FileCode2,
  Folder,
  GitBranch,
  Lock,
  RefreshCw,
} from 'lucide-react';
import { DRACO_OWNER, DRACO_REPOSITORIES, type DracoRepoDefinition } from '../data/dracoData';
import {
  buildGitCloneCommand,
  formatIsoDateShort,
  normalizeGitHubRepoPayload,
  type CloneProtocol,
  type RepoLiveSummary,
  type SiteId,
} from '../utils/portalLogic';
import { parseGitHubReposResponse, type GitHubRepoMetricItem } from '../utils/dracoMetrics';
import { DracoMetricsDashboard } from './DracoMetricsDashboard';
import { MediaFrame } from './MediaFrame';
import { SiteSwitcherBar } from './SiteSwitcherBar';
import { TechnicalAdvisorPanel } from './TechnicalAdvisorPanel';
import type { DriveDraftPreset } from './GoogleDriveDrawer';

interface DracoCyberLabSiteProps {
  onSelectSite: (site: SiteId) => void;
  onOpenDrive: (draft?: DriveDraftPreset) => void;
}

interface RepoTreeEntry {
  name: string;
  type: 'dir' | 'file';
  htmlUrl?: string;
  summary?: string;
}

type FetchStatus = 'loading' | 'ready' | 'fallback';

export function DracoCyberLabSite({ onSelectSite, onOpenDrive }: DracoCyberLabSiteProps) {
  const [selectedRepoId, setSelectedRepoId] = useState<DracoRepoDefinition['id']>(
    'draco-cyber-lab-app'
  );
  const [repoSummaries, setRepoSummaries] = useState<Record<string, RepoLiveSummary>>(() => {
    const initial: Record<string, RepoLiveSummary> = {};
    for (const def of DRACO_REPOSITORIES) {
      initial[def.id] = normalizeGitHubRepoPayload(
        def.repo,
        def.owner,
        null,
        def.fallbackDescription
      );
    }
    return initial;
  });
  const [liveTreeEntries, setLiveTreeEntries] = useState<RepoTreeEntry[] | null>(null);
  const [publicRepos, setPublicRepos] = useState<GitHubRepoMetricItem[]>([]);
  const [fetchStatus, setFetchStatus] = useState<FetchStatus>('loading');

  // Clone & Setup Command Builder State
  const [protocol, setProtocol] = useState<CloneProtocol>('https');
  const [branch, setBranch] = useState<string>('main');
  const [directory, setDirectory] = useState<string>('');
  const [includeInstall, setIncludeInstall] = useState<boolean>(true);
  const [copiedCommand, setCopiedCommand] = useState<boolean>(false);

  const loadGitHubMetadata = useCallback(async () => {
    setFetchStatus('loading');
    try {
      const [reposRes, contentsRes] = await Promise.all([
        fetch(`https://api.github.com/users/${DRACO_OWNER}/repos?per_page=100`),
        fetch(`https://api.github.com/repos/${DRACO_OWNER}/Draco-Cyber-Lab-App/contents`),
      ]);

      let appPayload: Record<string, unknown> | null = null;
      let versionPayload: Record<string, unknown> | null = null;

      if (reposRes.ok) {
        const list = (await reposRes.json()) as Array<Record<string, unknown>>;
        if (Array.isArray(list)) {
          setPublicRepos(parseGitHubReposResponse(list, DRACO_OWNER));
          appPayload = list.find((item) => item.name === 'Draco-Cyber-Lab-App') ?? null;
          versionPayload = list.find((item) => item.name === 'Github-Dracos-Version') ?? null;
        }
      }

      setRepoSummaries({
        'draco-cyber-lab-app': normalizeGitHubRepoPayload(
          'Draco-Cyber-Lab-App',
          DRACO_OWNER,
          appPayload,
          DRACO_REPOSITORIES[0].fallbackDescription
        ),
        'github-dracos-version': normalizeGitHubRepoPayload(
          'Github-Dracos-Version',
          DRACO_OWNER,
          versionPayload,
          DRACO_REPOSITORIES[1].fallbackDescription
        ),
      });

      if (contentsRes.ok) {
        const rawList = (await contentsRes.json()) as Array<Record<string, unknown>>;
        if (Array.isArray(rawList)) {
          const parsed: RepoTreeEntry[] = rawList.slice(0, 12).map((item) => ({
            name: typeof item.name === 'string' ? item.name : 'unknown',
            type: item.type === 'dir' ? 'dir' : 'file',
            htmlUrl: typeof item.html_url === 'string' ? item.html_url : undefined,
          }));
          setLiveTreeEntries(parsed);
        }
      }

      setFetchStatus(appPayload ? 'ready' : 'fallback');
    } catch {
      setFetchStatus('fallback');
    }
  }, []);

  useEffect(() => {
    void loadGitHubMetadata();
  }, [loadGitHubMetadata]);

  const activeDef =
    DRACO_REPOSITORIES.find((item) => item.id === selectedRepoId) ?? DRACO_REPOSITORIES[0];
  const activeSummary = repoSummaries[activeDef.id];

  const inspectorEntries: RepoTreeEntry[] =
    activeDef.id === 'draco-cyber-lab-app' && liveTreeEntries && liveTreeEntries.length > 0
      ? liveTreeEntries
      : activeDef.fallbackTree;

  const generatedCommand = buildGitCloneCommand({
    owner: activeDef.owner,
    repo: activeDef.repo,
    protocol,
    branch,
    directory,
    includeInstall,
  });

  const handleCopyCommand = async () => {
    try {
      await navigator.clipboard.writeText(generatedCommand);
      setCopiedCommand(true);
      setTimeout(() => setCopiedCommand(false), 1800);
    } catch {
      setCopiedCommand(false);
    }
  };

  return (
    <div id="top" className="min-h-screen overflow-x-hidden bg-slate-950 text-slate-100">
      {/* HERO SECTION */}
      <section className="border-b border-slate-800 bg-slate-950">
        <div className="mx-auto max-w-6xl px-4 pb-12 pt-8 sm:px-6 lg:px-8 lg:pb-16 lg:pt-10">
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
            <SiteSwitcherBar activeSite="draco" onSelectSite={onSelectSite} variant="dark" />
            <p className="font-mono text-xs text-slate-400">
              GitHub Account: {DRACO_OWNER} · 2 Repositories
            </p>
          </div>

          <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12 lg:gap-10">
            <div className="flex flex-col justify-between lg:col-span-6">
              <div>
                <h1 className="text-balance text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl">
                  Draco Cyber Lab &amp; Dracos Version
                </h1>
                <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
                  Dedicated engineering portal for{' '}
                  <span className="font-mono text-sky-400">Draco-Cyber-Lab-App</span> and{' '}
                  <span className="font-mono text-sky-400">Github-Dracos-Version</span>. Inspect
                  repository metadata, browse structure, and configure clone commands for local
                  deployment.
                </p>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <a
                  href="#draco-cli"
                  className="inline-flex whitespace-nowrap shrink-0 items-center gap-2 rounded-lg bg-sky-500 px-5 py-3 text-sm font-semibold text-slate-950 transition-colors duration-150 hover:bg-sky-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
                >
                  Configure Clone Command
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
                <a
                  href="#draco-repos"
                  className="inline-flex whitespace-nowrap shrink-0 items-center rounded-lg border border-slate-700 bg-slate-900 px-5 py-3 text-sm font-semibold text-slate-200 transition-colors duration-150 hover:border-slate-500 hover:bg-slate-800"
                >
                  View Repositories
                </a>
              </div>
            </div>

            <div className="lg:col-span-6">
              <MediaFrame
                src="/src/assets/images/hero_draco_lab_1796391496085.jpg"
                alt="Draco Cyber Lab dual-monitor cybersecurity research workstation"
                fallbackTitle="Draco Cyber Lab Workstation"
                variant="dark"
                aspectClass="aspect-video lg:aspect-auto lg:h-full"
                className="min-h-[260px]"
              />
            </div>
          </div>
        </div>
      </section>

      {/* DUAL REPOSITORY PORTFOLIO */}
      <section id="draco-repos" className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold tracking-wider text-sky-400 uppercase">
              Repository Hub
            </p>
            <h2 className="text-balance mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Active GitHub Repositories
            </h2>
          </div>

          <button
            type="button"
            onClick={() => void loadGitHubMetadata()}
            disabled={fetchStatus === 'loading'}
            className="inline-flex whitespace-nowrap shrink-0 items-center gap-2 rounded-lg border border-slate-800 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-200 transition-colors hover:border-slate-700 hover:bg-slate-800 disabled:opacity-60"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${fetchStatus === 'loading' ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            {fetchStatus === 'loading' ? 'Syncing GitHub...' : 'Refresh GitHub Data'}
          </button>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
          {DRACO_REPOSITORIES.map((def, index) => {
            const summary = repoSummaries[def.id];
            const isSelected = def.id === activeDef.id;
            const isPublic = summary.visibility === 'public';

            return (
              <article
                key={def.id}
                className={`flex flex-col justify-between rounded-xl border p-6 transition-colors duration-150 ${
                  isSelected
                    ? 'border-sky-500 bg-slate-900'
                    : 'border-slate-800 bg-slate-900/60 hover:border-slate-700'
                }`}
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                    <span>
                      0{index + 1}. {isPublic ? 'Public Repository' : 'Private / Access Restricted'}
                    </span>
                    <span className="font-mono tabular-nums">
                      {summary.language ?? 'Git / Versioned'} · Branch: {summary.defaultBranch}
                    </span>
                  </div>

                  <h3 className="mt-3 font-mono text-xl font-bold text-white">{def.title}</h3>
                  <p className="mt-1 text-xs font-medium text-sky-400">{def.role}</p>
                  <p className="mt-3 text-sm leading-relaxed text-slate-300">
                    {summary.description}
                  </p>

                  <div className="mt-5 grid grid-cols-3 divide-x divide-slate-800 rounded-lg border border-slate-800 bg-slate-950/60 text-center">
                    <div className="px-3 py-2.5">
                      <p className="text-[11px] text-slate-400">Stars</p>
                      <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-white">
                        {isPublic ? summary.stars : 'Private'}
                      </p>
                    </div>
                    <div className="px-3 py-2.5">
                      <p className="text-[11px] text-slate-400">Forks</p>
                      <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-white">
                        {isPublic ? summary.forks : 'Private'}
                      </p>
                    </div>
                    <div className="px-3 py-2.5">
                      <p className="text-[11px] text-slate-400">Updated</p>
                      <p className="mt-0.5 text-xs font-semibold tabular-nums text-slate-200">
                        {formatIsoDateShort(summary.updatedAt)}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-slate-800 pt-5">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedRepoId(def.id);
                      setBranch(summary.defaultBranch || 'main');
                    }}
                    className={`whitespace-nowrap shrink-0 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
                      isSelected
                        ? 'bg-sky-500 text-slate-950'
                        : 'border border-slate-700 bg-slate-800 text-slate-100 hover:bg-slate-700'
                    }`}
                  >
                    {isSelected ? 'Selected in Inspector' : 'Inspect Repository'}
                  </button>

                  <a
                    href={summary.htmlUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex whitespace-nowrap shrink-0 items-center gap-1.5 rounded-lg border border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-300 transition-colors hover:border-slate-500 hover:text-white"
                  >
                    Open on GitHub
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* RECHARTS METRICS DASHBOARD */}
      <DracoMetricsDashboard
        owner={DRACO_OWNER}
        publicRepos={publicRepos}
        isLoadingRepos={fetchStatus === 'loading'}
      />

      {/* REPOSITORY INSPECTOR */}
      <section id="draco-inspector" className="border-y border-slate-800 bg-slate-900/40 py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold tracking-wider text-sky-400 uppercase">
                Repository Inspector
              </p>
              <h2 className="mt-1.5 text-2xl font-bold text-white">
                Structure &amp; Architecture: {activeDef.title}
              </h2>
            </div>

            <div
              role="tablist"
              aria-label="Inspect Repository"
              className="inline-flex gap-1 rounded-lg border border-slate-800 bg-slate-950 p-1"
            >
              {DRACO_REPOSITORIES.map((repo) => (
                <button
                  key={repo.id}
                  type="button"
                  role="tab"
                  aria-selected={repo.id === activeDef.id}
                  onClick={() => setSelectedRepoId(repo.id)}
                  className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                    repo.id === activeDef.id
                      ? 'bg-sky-500 text-slate-950'
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  {repo.title}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* File Tree */}
            <div className="rounded-xl border border-slate-800 bg-slate-950 lg:col-span-7">
              <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3.5">
                <span className="font-mono text-xs font-semibold text-slate-300">
                  {activeSummary.fullName} / root
                </span>
                <span className="flex items-center gap-1.5 font-mono text-xs text-slate-400">
                  {activeSummary.visibility === 'public' ? (
                    <>
                      <GitBranch className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
                      {activeSummary.defaultBranch}
                    </>
                  ) : (
                    <>
                      <Lock className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                      Private / Restricted
                    </>
                  )}
                </span>
              </div>

              <ul className="divide-y divide-slate-800/80">
                {inspectorEntries.map((entry) => (
                  <li
                    key={entry.name}
                    className="flex items-center justify-between gap-4 px-5 py-3 text-sm"
                  >
                    <div className="flex items-center gap-3">
                      {entry.type === 'dir' ? (
                        <Folder className="h-4 w-4 shrink-0 text-sky-400" aria-hidden="true" />
                      ) : (
                        <FileCode2
                          className="h-4 w-4 shrink-0 text-slate-400"
                          aria-hidden="true"
                        />
                      )}
                      <span className="font-mono text-xs font-medium text-slate-100 sm:text-sm">
                        {entry.name}
                      </span>
                    </div>
                    {entry.htmlUrl ? (
                      <a
                        href={entry.htmlUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="whitespace-nowrap text-xs font-medium text-sky-400 hover:underline"
                      >
                        View File
                      </a>
                    ) : (
                      <span className="text-xs text-slate-500">{entry.summary}</span>
                    )}
                  </li>
                ))}
              </ul>
            </div>

            {/* Technical Notes */}
            <div className="rounded-xl border border-slate-800 bg-slate-950 p-6 lg:col-span-5">
              <h3 className="text-base font-bold text-white">Engineering Notes</h3>
              <p className="mt-2 text-sm text-slate-400">
                Stack focus: {activeDef.expectedStack.join(' · ')}
              </p>

              <ul className="mt-5 space-y-3 border-t border-slate-800 pt-5">
                {activeDef.workflowNotes.map((note) => (
                  <li key={note} className="flex items-start gap-2.5 text-sm text-slate-300">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" aria-hidden="true" />
                    <span>{note}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* INTERACTIVE CLONE & SETUP COMMAND BUILDER */}
      <section id="draco-cli" className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="rounded-xl border border-slate-800 bg-slate-900 p-6 sm:p-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wider text-sky-400 uppercase">
              Local Setup Builder
            </p>
            <h2 className="mt-2 text-2xl font-bold text-white">
              Clone &amp; Workspace Command Generator
            </h2>
            <p className="mt-2 text-sm text-slate-300">
              Select your target repository, transport protocol, and optional local folder to
              generate a ready-to-run shell command.
            </p>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label
                htmlFor="cli-repo"
                className="block text-xs font-semibold text-slate-300"
              >
                Repository
              </label>
              <select
                id="cli-repo"
                value={selectedRepoId}
                onChange={(e) => setSelectedRepoId(e.target.value as DracoRepoDefinition['id'])}
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-sky-500 focus:outline-none"
              >
                {DRACO_REPOSITORIES.map((repo) => (
                  <option key={repo.id} value={repo.id}>
                    {repo.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="cli-protocol"
                className="block text-xs font-semibold text-slate-300"
              >
                Clone Protocol
              </label>
              <select
                id="cli-protocol"
                value={protocol}
                onChange={(e) => setProtocol(e.target.value as CloneProtocol)}
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-sky-500 focus:outline-none"
              >
                <option value="https">HTTPS</option>
                <option value="ssh">SSH</option>
                <option value="gh">GitHub CLI (gh)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="cli-branch"
                className="block text-xs font-semibold text-slate-300"
              >
                Branch
              </label>
              <input
                id="cli-branch"
                type="text"
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                placeholder="main"
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 font-mono text-sm text-white focus:border-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="cli-dir"
                className="block text-xs font-semibold text-slate-300"
              >
                Local Folder (Optional)
              </label>
              <input
                id="cli-dir"
                type="text"
                value={directory}
                onChange={(e) => setDirectory(e.target.value)}
                placeholder={activeDef.repo}
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 font-mono text-sm text-white focus:border-sky-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-4 flex items-center gap-2.5">
            <input
              id="cli-install"
              type="checkbox"
              checked={includeInstall}
              onChange={(e) => setIncludeInstall(e.target.checked)}
              className="h-4 w-4 rounded border-slate-700 bg-slate-950 text-sky-500 focus:ring-sky-500"
            />
            <label htmlFor="cli-install" className="text-xs font-medium text-slate-300">
              Append dependency installation (<code className="font-mono text-sky-400">npm install</code>)
            </label>
          </div>

          {/* Generated Command Box */}
          <div className="mt-6 flex min-w-0 flex-col gap-3 rounded-lg border border-slate-800 bg-slate-950 p-4 sm:flex-row sm:items-center sm:justify-between">
            <code
              data-testid="generated-clone-command"
              className="min-w-0 break-all font-mono text-xs text-sky-300 sm:break-normal sm:overflow-x-auto sm:text-sm"
            >
              {generatedCommand}
            </code>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() =>
                  onOpenDrive({
                    name: `${activeDef.repo}-setup.sh`,
                    content: `#!/usr/bin/env bash\n# Draco Cyber Lab Setup Command for ${activeSummary.fullName}\n${generatedCommand}\n`,
                  })
                }
                className="inline-flex whitespace-nowrap shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-200 transition-colors hover:border-slate-500 hover:text-white"
              >
                Save to Drive
              </button>
              <button
                type="button"
                onClick={() => void handleCopyCommand()}
                className="inline-flex whitespace-nowrap shrink-0 items-center justify-center gap-2 rounded-lg bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-400"
              >
                {copiedCommand ? (
                  <>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    Copy Command
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        <div className="mt-8">
          <TechnicalAdvisorPanel site="draco" variant="dark" onSaveToDrive={onOpenDrive} />
        </div>
      </section>

      {/* QUIET FOOTER */}
      <footer className="border-t border-slate-800 bg-slate-950 text-slate-400">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 py-8 text-xs sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <p>
            Draco Cyber Lab · Repositories maintained by{' '}
            <a
              href={`https://github.com/${DRACO_OWNER}`}
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono text-slate-200 hover:underline"
            >
              {DRACO_OWNER}
            </a>
          </p>
          <button
            type="button"
            onClick={() => onSelectSite('rocks')}
            className="whitespace-nowrap font-semibold text-sky-400 hover:underline"
          >
            &larr; Return to Site 1: Rocks Computers
          </button>
        </div>
      </footer>
    </div>
  );
}
