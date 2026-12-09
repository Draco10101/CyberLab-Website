import test from 'node:test';
import assert from 'node:assert/strict';
import {
  aggregateCommitsByBucket,
  buildRepoStarsComparison,
  computeMetricsSummary,
  parseGitHubCommitsResponse,
  parseGitHubReposResponse,
} from './dracoMetrics';

test('parseGitHubReposResponse normalizes valid entries and ignores malformed items', () => {
  const parsed = parseGitHubReposResponse(
    [
      {
        name: 'Draco-Cyber-Lab-App',
        full_name: 'juanclauded1998100210/Draco-Cyber-Lab-App',
        stargazers_count: 1,
        forks_count: 3,
        open_issues_count: 0,
        language: 'TypeScript',
        updated_at: '2026-12-05T01:17:26Z',
        private: false,
      },
      null,
      { bad: true },
    ],
    'juanclauded1998100210'
  );

  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].stars, 1);
  assert.equal(parsed[0].forks, 3);
  assert.equal(parsed[0].language, 'TypeScript');
});

test('parseGitHubCommitsResponse parses commits and sorts newest first', () => {
  const commits = parseGitHubCommitsResponse(
    [
      {
        sha: '1111111abcdef',
        commit: {
          message: 'chore: initial setup\n\nmore text',
          author: { name: 'Juan', date: '2026-11-28T10:00:00Z' },
        },
      },
      {
        sha: '2222222abcdef',
        commit: {
          message: 'feat(dashboard): implement global search functionality',
          author: { name: 'Juan', date: '2026-12-04T13:30:08Z' },
        },
      },
    ],
    'Draco-Cyber-Lab-App',
    'juanclauded1998100210'
  );

  assert.equal(commits.length, 2);
  assert.equal(commits[0].sha, '2222222');
  assert.equal(commits[0].message, 'feat(dashboard): implement global search functionality');
  assert.equal(commits[1].message, 'chore: initial setup');
});

test('aggregateCommitsByBucket groups chronologically by day and week', () => {
  const commits = [
    {
      sha: 'aaa1111',
      message: 'First',
      authorName: 'Juan',
      dateIso: '2026-12-01T09:00:00Z',
      htmlUrl: '#',
      repoName: 'Draco-Cyber-Lab-App',
    },
    {
      sha: 'bbb2222',
      message: 'Second',
      authorName: 'Juan',
      dateIso: '2026-12-01T14:00:00Z',
      htmlUrl: '#',
      repoName: 'Draco-Cyber-Lab-App',
    },
    {
      sha: 'ccc3333',
      message: 'Third',
      authorName: 'Juan',
      dateIso: '2026-12-04T13:30:00Z',
      htmlUrl: '#',
      repoName: 'Draco-Cyber-Lab-App',
    },
  ];

  const byDay = aggregateCommitsByBucket(commits, 'day');
  assert.equal(byDay.length, 2);
  assert.equal(byDay[0].bucket, '2026-12-01');
  assert.equal(byDay[0].commits, 2);
  assert.equal(byDay[1].bucket, '2026-12-04');
  assert.equal(byDay[1].commits, 1);

  const byWeek = aggregateCommitsByBucket(commits, 'week');
  assert.equal(byWeek.length, 1);
  assert.equal(byWeek[0].bucket, '2026-11-30');
  assert.equal(byWeek[0].commits, 3);
});

test('buildRepoStarsComparison filters draco scope and sorts by stars/forks', () => {
  const repos = parseGitHubReposResponse(
    [
      { name: 'ai-coders-library', stargazers_count: 0, forks_count: 0 },
      { name: 'Draco-Cyber-Lab-App', stargazers_count: 1, forks_count: 3 },
      { name: 'Rocks-Computers-Inc', stargazers_count: 1, forks_count: 1 },
      { name: 'Draco10101', stargazers_count: 0, forks_count: 1 },
    ],
    'juanclauded1998100210'
  );

  const dracoScope = buildRepoStarsComparison(repos, 'draco');
  assert.equal(dracoScope.length, 3);
  assert.equal(dracoScope[0].name, 'Draco-Cyber-Lab-App');
  assert.equal(dracoScope[1].name, 'Rocks-Computers-Inc');

  const allScope = buildRepoStarsComparison(repos, 'all');
  assert.equal(allScope.length, 4);

  const summary = computeMetricsSummary(dracoScope, []);
  assert.equal(summary.totalRepos, 3);
  assert.equal(summary.totalStars, 2);
  assert.equal(summary.totalForks, 5);
});
