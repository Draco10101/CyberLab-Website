export interface GitHubRepoMetricItem {
  name: string;
  fullName: string;
  stars: number;
  forks: number;
  openIssues: number;
  language: string | null;
  updatedAt: string | null;
  htmlUrl: string;
  isPrivate: boolean;
}

export interface GitHubCommitItem {
  sha: string;
  message: string;
  authorName: string;
  dateIso: string;
  htmlUrl: string;
  repoName: string;
}

export interface CommitBucketPoint {
  bucket: string;
  label: string;
  commits: number;
}

export type CommitGranularity = 'day' | 'week';
export type RepoScope = 'draco' | 'all';

const DRACO_RELATED_NAMES = new Set([
  'Draco-Cyber-Lab-App',
  'Github-Dracos-Version',
  'Draco-Website',
  'Draco10101',
  'PortfolioDraco10101',
  'Rocks-Computers-Inc',
]);

export function parseGitHubReposResponse(
  rawList: unknown,
  owner: string
): GitHubRepoMetricItem[] {
  if (!Array.isArray(rawList)) {
    return [];
  }

  const mapped: GitHubRepoMetricItem[] = [];
  for (const item of rawList) {
    if (!item || typeof item !== 'object') continue;
    const record = item as Record<string, unknown>;
    if (typeof record.name !== 'string') continue;

    mapped.push({
      name: record.name,
      fullName:
        typeof record.full_name === 'string'
          ? record.full_name
          : `${owner}/${record.name}`,
      stars: typeof record.stargazers_count === 'number' ? record.stargazers_count : 0,
      forks: typeof record.forks_count === 'number' ? record.forks_count : 0,
      openIssues: typeof record.open_issues_count === 'number' ? record.open_issues_count : 0,
      language: typeof record.language === 'string' ? record.language : null,
      updatedAt: typeof record.updated_at === 'string' ? record.updated_at : null,
      htmlUrl:
        typeof record.html_url === 'string'
          ? record.html_url
          : `https://github.com/${owner}/${record.name}`,
      isPrivate: record.private === true,
    });
  }

  return mapped;
}

export function parseGitHubCommitsResponse(
  rawList: unknown,
  repoName: string,
  owner: string
): GitHubCommitItem[] {
  if (!Array.isArray(rawList)) {
    return [];
  }

  const commits: GitHubCommitItem[] = [];
  for (const item of rawList) {
    if (!item || typeof item !== 'object') continue;
    const record = item as Record<string, unknown>;
    const sha = typeof record.sha === 'string' ? record.sha : '';
    const commitObj =
      record.commit && typeof record.commit === 'object'
        ? (record.commit as Record<string, unknown>)
        : null;
    if (!commitObj) continue;

    const authorObj =
      commitObj.author && typeof commitObj.author === 'object'
        ? (commitObj.author as Record<string, unknown>)
        : null;

    const dateIso =
      authorObj && typeof authorObj.date === 'string' ? authorObj.date : '';
    if (!dateIso || Number.isNaN(new Date(dateIso).getTime())) continue;

    const rawMessage = typeof commitObj.message === 'string' ? commitObj.message : 'Commit';
    const firstLine = rawMessage.split('\n')[0]?.trim() || 'Commit';

    commits.push({
      sha: sha.slice(0, 7) || 'unknown',
      message: firstLine,
      authorName:
        authorObj && typeof authorObj.name === 'string' ? authorObj.name : owner,
      dateIso,
      htmlUrl:
        typeof record.html_url === 'string'
          ? record.html_url
          : `https://github.com/${owner}/${repoName}/commits`,
      repoName,
    });
  }

  return commits.sort(
    (a, b) => new Date(b.dateIso).getTime() - new Date(a.dateIso).getTime()
  );
}

function getMondayKey(date: Date): string {
  const utc = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = utc.getUTCDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  utc.setUTCDate(utc.getUTCDate() + diffToMonday);
  return utc.toISOString().slice(0, 10);
}

function formatShortDateLabel(isoDateKey: string, prefix = ''): string {
  const parsed = new Date(`${isoDateKey}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return isoDateKey;
  const formatted = parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
  return prefix ? `${prefix}${formatted}` : formatted;
}

export function aggregateCommitsByBucket(
  commits: GitHubCommitItem[],
  granularity: CommitGranularity
): CommitBucketPoint[] {
  if (commits.length === 0) {
    return [];
  }

  const counts = new Map<string, number>();

  for (const commit of commits) {
    const parsed = new Date(commit.dateIso);
    if (Number.isNaN(parsed.getTime())) continue;

    const key =
      granularity === 'week'
        ? getMondayKey(parsed)
        : parsed.toISOString().slice(0, 10);

    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  const sortedKeys = Array.from(counts.keys()).sort();
  return sortedKeys.map((key) => ({
    bucket: key,
    label: formatShortDateLabel(key, granularity === 'week' ? 'Wk ' : ''),
    commits: counts.get(key) ?? 0,
  }));
}

export function buildRepoStarsComparison(
  repos: GitHubRepoMetricItem[],
  scope: RepoScope,
  maxItems = 8
): GitHubRepoMetricItem[] {
  const filtered =
    scope === 'draco'
      ? repos.filter((repo) => DRACO_RELATED_NAMES.has(repo.name))
      : repos;

  const source = filtered.length > 0 ? filtered : repos;

  return [...source]
    .sort((a, b) => {
      const scoreDiff = b.stars * 3 + b.forks - (a.stars * 3 + a.forks);
      if (scoreDiff !== 0) return scoreDiff;
      return a.name.localeCompare(b.name);
    })
    .slice(0, maxItems);
}

export interface DracoMetricsSummary {
  totalRepos: number;
  totalStars: number;
  totalForks: number;
  recentCommits: number;
  latestCommitDate: string | null;
}

export function computeMetricsSummary(
  repos: GitHubRepoMetricItem[],
  commits: GitHubCommitItem[]
): DracoMetricsSummary {
  let totalStars = 0;
  let totalForks = 0;

  for (const repo of repos) {
    totalStars += repo.stars;
    totalForks += repo.forks;
  }

  return {
    totalRepos: repos.length,
    totalStars,
    totalForks,
    recentCommits: commits.length,
    latestCommitDate: commits[0]?.dateIso ?? null,
  };
}
