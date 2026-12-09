import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAdvisorSystemInstruction,
  buildGitCloneCommand,
  buildSiteSearch,
  createReferenceCode,
  formatIsoDateShort,
  hasValidationErrors,
  normalizeGitHubRepoPayload,
  parseSiteFromSearch,
  validateAdvisorPrompt,
  validateInquiryForm,
} from './portalLogic';

test('parseSiteFromSearch defaults to rocks and recognizes draco', () => {
  assert.equal(parseSiteFromSearch(''), 'rocks');
  assert.equal(parseSiteFromSearch('?site=rocks'), 'rocks');
  assert.equal(parseSiteFromSearch('?site=draco'), 'draco');
  assert.equal(parseSiteFromSearch('site=draco&ref=nav'), 'draco');
  assert.equal(parseSiteFromSearch('?site=unknown'), 'rocks');
  assert.equal(buildSiteSearch('draco'), '?site=draco');
});

test('validateInquiryForm catches missing name, invalid email, short phone, and short message', () => {
  const invalid = validateInquiryForm({
    name: 'A',
    company: '',
    email: 'not-an-email',
    phone: '123',
    inquiryType: 'Repairs & Troubleshooting',
    message: 'Help',
  });

  assert.equal(hasValidationErrors(invalid), true);
  assert.ok(invalid.name);
  assert.ok(invalid.email);
  assert.ok(invalid.phone);
  assert.ok(invalid.message);

  const valid = validateInquiryForm({
    name: 'Thabo Mokoena',
    company: 'Kalahari Logistics',
    email: 'thabo@kalahari.co.za',
    phone: '+27 68 043 4952',
    inquiryType: 'Commercial Credit Account',
    message: 'We would like to apply for a monthly corporate IT support and hardware credit account.',
  });

  assert.equal(hasValidationErrors(valid), false);
});

test('createReferenceCode formats sequential reference codes', () => {
  assert.equal(createReferenceCode(1), 'RC-2011');
  assert.equal(createReferenceCode(14), 'RC-2024');
});

test('buildGitCloneCommand constructs clean HTTPS, SSH, and GH CLI commands', () => {
  const httpsCmd = buildGitCloneCommand({
    owner: 'juanclauded1998100210',
    repo: 'Draco-Cyber-Lab-App',
    protocol: 'https',
    branch: 'main',
    directory: '',
    includeInstall: false,
  });
  assert.equal(
    httpsCmd,
    'git clone https://github.com/juanclauded1998100210/Draco-Cyber-Lab-App.git'
  );

  const sshBranchInstall = buildGitCloneCommand({
    owner: 'juanclauded1998100210',
    repo: 'Github-Dracos-Version',
    protocol: 'ssh',
    branch: 'release-v2',
    directory: 'dracos-local',
    includeInstall: true,
  });
  assert.equal(
    sshBranchInstall,
    'git clone git@github.com:juanclauded1998100210/Github-Dracos-Version.git --branch release-v2 dracos-local && cd dracos-local && npm install'
  );

  const ghCmd = buildGitCloneCommand({
    owner: 'juanclauded1998100210',
    repo: 'Draco-Cyber-Lab-App',
    protocol: 'gh',
    branch: 'main',
    directory: 'cyber-lab',
    includeInstall: true,
  });
  assert.equal(
    ghCmd,
    'gh repo clone juanclauded1998100210/Draco-Cyber-Lab-App && cd cyber-lab && npm install'
  );
});

test('normalizeGitHubRepoPayload handles public payload and private 404 fallback', () => {
  const live = normalizeGitHubRepoPayload(
    'Draco-Cyber-Lab-App',
    'juanclauded1998100210',
    {
      name: 'Draco-Cyber-Lab-App',
      full_name: 'juanclauded1998100210/Draco-Cyber-Lab-App',
      description: 'Draco10101 Cyber Lab and Private Security',
      html_url: 'https://github.com/juanclauded1998100210/Draco-Cyber-Lab-App',
      private: false,
      default_branch: 'main',
      language: 'TypeScript',
      stargazers_count: 3,
      forks_count: 1,
      open_issues_count: 0,
      updated_at: '2026-11-20T12:00:00Z',
    },
    'Fallback description'
  );

  assert.equal(live.visibility, 'public');
  assert.equal(live.language, 'TypeScript');
  assert.equal(live.stars, 3);
  assert.match(formatIsoDateShort(live.updatedAt), /2026/);

  const fallback = normalizeGitHubRepoPayload(
    'Github-Dracos-Version',
    'juanclauded1998100210',
    null,
    'Private or restricted version release repository.'
  );

  assert.equal(fallback.visibility, 'private-or-unindexed');
  assert.equal(fallback.description, 'Private or restricted version release repository.');
  assert.equal(formatIsoDateShort(fallback.updatedAt), 'Not publicly indexed');
});

test('validateAdvisorPrompt and buildAdvisorSystemInstruction validate input and tailor context', () => {
  assert.ok(validateAdvisorPrompt('   '));
  assert.ok(validateAdvisorPrompt('a'.repeat(2001)));
  assert.equal(validateAdvisorPrompt('Explain how AI works in a few words'), null);

  assert.match(buildAdvisorSystemInstruction('rocks'), /Rocks Computers/);
  assert.match(buildAdvisorSystemInstruction('rocks'), /Kuruman/);
  assert.match(buildAdvisorSystemInstruction('draco'), /Draco-Cyber-Lab-App/);
  assert.match(buildAdvisorSystemInstruction('draco'), /Github-Dracos-Version/);
});

