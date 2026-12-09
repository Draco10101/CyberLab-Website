export type SiteId = 'rocks' | 'draco';

export type InquiryType =
  | 'Repairs & Troubleshooting'
  | 'Managed IT Services'
  | 'Hardware & Networking Quote'
  | 'Commercial Credit Account';

export interface InquiryFormInput {
  name: string;
  company: string;
  email: string;
  phone: string;
  inquiryType: InquiryType;
  message: string;
}

export interface InquiryValidationErrors {
  name?: string;
  email?: string;
  phone?: string;
  message?: string;
}

export interface SubmittedInquiry extends InquiryFormInput {
  id: string;
  submittedAt: string;
  referenceCode: string;
}

export type SystemTierId = 'home-office' | 'small-business' | 'gaming' | 'corporate';

export interface SystemBuildSpec {
  id: SystemTierId;
  label: string;
  audience: string;
  processor: string;
  motherboard: string;
  memory: string;
  storage: string;
  warranty: string;
  supportModel: string;
}

export type CloneProtocol = 'https' | 'ssh' | 'gh';

export interface CloneBuilderOptions {
  owner: string;
  repo: string;
  protocol: CloneProtocol;
  branch: string;
  directory: string;
  includeInstall: boolean;
}

export interface RepoLiveSummary {
  name: string;
  fullName: string;
  description: string;
  htmlUrl: string;
  visibility: 'public' | 'private-or-unindexed';
  defaultBranch: string;
  language: string | null;
  stars: number;
  forks: number;
  openIssues: number;
  updatedAt: string | null;
}

export function parseSiteFromSearch(search: string): SiteId {
  const params = new URLSearchParams(search.startsWith('?') ? search : `?${search}`);
  const raw = params.get('site');
  if (raw === 'draco') {
    return 'draco';
  }
  return 'rocks';
}

export function buildSiteSearch(site: SiteId): string {
  return `?site=${site}`;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_DIGITS_REGEX = /\d/g;

export function validateInquiryForm(input: InquiryFormInput): InquiryValidationErrors {
  const errors: InquiryValidationErrors = {};

  if (!input.name.trim() || input.name.trim().length < 2) {
    errors.name = 'Please enter your full name or contact person.';
  }

  const trimmedEmail = input.email.trim();
  if (!trimmedEmail || !EMAIL_REGEX.test(trimmedEmail)) {
    errors.email = 'Please enter a valid email address.';
  }

  const trimmedPhone = input.phone.trim();
  if (trimmedPhone) {
    const digitCount = (trimmedPhone.match(PHONE_DIGITS_REGEX) || []).length;
    if (digitCount < 7) {
      errors.phone = 'Please enter at least 7 digits for a contact phone number.';
    }
  }

  if (!input.message.trim() || input.message.trim().length < 10) {
    errors.message = 'Please describe your hardware, IT support, or credit account request (at least 10 characters).';
  }

  return errors;
}

export function hasValidationErrors(errors: InquiryValidationErrors): boolean {
  return Object.keys(errors).length > 0;
}

export function createReferenceCode(seedIndex: number): string {
  const normalized = Math.max(1, seedIndex);
  return `RC-${String(2010 + normalized).padStart(4, '0')}`;
}

export function buildGitCloneCommand(options: CloneBuilderOptions): string {
  const owner = options.owner.trim() || 'juanclauded1998100210';
  const repo = options.repo.trim() || 'Draco-Cyber-Lab-App';
  const branch = options.branch.trim();
  const safeDirectory = options.directory
    .trim()
    .replace(/[^a-zA-Z0-9._-]/g, '');

  let baseCmd = '';
  if (options.protocol === 'ssh') {
    baseCmd = `git clone git@github.com:${owner}/${repo}.git`;
  } else if (options.protocol === 'gh') {
    baseCmd = `gh repo clone ${owner}/${repo}`;
  } else {
    baseCmd = `git clone https://github.com/${owner}/${repo}.git`;
  }

  if (options.protocol !== 'gh' && branch && branch !== 'main') {
    baseCmd += ` --branch ${branch.replace(/[^a-zA-Z0-9._/-]/g, '')}`;
  }

  const targetDir = safeDirectory || repo;
  if (safeDirectory && safeDirectory !== repo && options.protocol !== 'gh') {
    baseCmd += ` ${safeDirectory}`;
  }

  if (options.includeInstall) {
    return `${baseCmd} && cd ${targetDir} && npm install`;
  }

  return baseCmd;
}

export function normalizeGitHubRepoPayload(
  repoName: string,
  owner: string,
  payload: Record<string, unknown> | null,
  fallbackDescription: string
): RepoLiveSummary {
  const fullName = `${owner}/${repoName}`;
  const htmlUrl = `https://github.com/${fullName}`;

  if (!payload || typeof payload.name !== 'string') {
    return {
      name: repoName,
      fullName,
      description: fallbackDescription,
      htmlUrl,
      visibility: 'private-or-unindexed',
      defaultBranch: 'main',
      language: null,
      stars: 0,
      forks: 0,
      openIssues: 0,
      updatedAt: null,
    };
  }

  return {
    name: payload.name,
    fullName: typeof payload.full_name === 'string' ? payload.full_name : fullName,
    description:
      typeof payload.description === 'string' && payload.description.trim().length > 0
        ? payload.description.trim()
        : fallbackDescription,
    htmlUrl: typeof payload.html_url === 'string' ? payload.html_url : htmlUrl,
    visibility: payload.private === true ? 'private-or-unindexed' : 'public',
    defaultBranch: typeof payload.default_branch === 'string' ? payload.default_branch : 'main',
    language: typeof payload.language === 'string' ? payload.language : null,
    stars: typeof payload.stargazers_count === 'number' ? payload.stargazers_count : 0,
    forks: typeof payload.forks_count === 'number' ? payload.forks_count : 0,
    openIssues: typeof payload.open_issues_count === 'number' ? payload.open_issues_count : 0,
    updatedAt: typeof payload.updated_at === 'string' ? payload.updated_at : null,
  };
}

export function formatIsoDateShort(iso: string | null): string {
  if (!iso) {
    return 'Not publicly indexed';
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return 'Unknown';
  }
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function validateAdvisorPrompt(prompt: string): string | null {
  const trimmed = prompt.trim();
  if (!trimmed) {
    return 'Please enter a question or technical prompt before submitting.';
  }
  if (trimmed.length > 2000) {
    return 'Prompt is too long. Please keep your question under 2,000 characters.';
  }
  return null;
}

export function buildAdvisorSystemInstruction(site: SiteId): string {
  if (site === 'draco') {
    return [
      'You are a concise technical guide for the Draco Cyber Lab portal maintained by GitHub user juanclauded1998100210.',
      'The portal covers two repositories: Draco-Cyber-Lab-App (public TypeScript/React/Vite security lab app) and Github-Dracos-Version (versioned release repository).',
      'Give direct, accurate, plain-language engineering answers without hype or filler.',
    ].join(' ');
  }

  return [
    'You are a practical technical support advisor for Rocks Computers (RC), established in 2010 in Kuruman, Northern Cape, South Africa (34 Bear Street).',
    'Core capabilities include desktop/laptop repairs (screens, keyboards, virus/malware removal, OS upgrades, freezing/reboots/no power/no display/BSOD), setups & upgrades, structured networking, System Manager 24-hour Managed IT, POS & lab setups, and custom PCs built with Gigabyte, Seagate, Intel, and Corsair components (1- to 2-year warranty) plus commercial credit accounts.',
    'Keep recommendations concise, actionable, and grounded in Rocks Computers offerings.',
  ].join(' ');
}

