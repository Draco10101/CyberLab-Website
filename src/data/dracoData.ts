export interface DracoRepoDefinition {
  id: 'draco-cyber-lab-app' | 'github-dracos-version';
  owner: string;
  repo: string;
  title: string;
  role: string;
  fallbackDescription: string;
  expectedStack: string[];
  workflowNotes: string[];
  fallbackTree: Array<{
    name: string;
    type: 'dir' | 'file';
    summary: string;
  }>;
}

export const DRACO_OWNER = 'juanclauded1998100210';

export const DRACO_REPOSITORIES: DracoRepoDefinition[] = [
  {
    id: 'draco-cyber-lab-app',
    owner: DRACO_OWNER,
    repo: 'Draco-Cyber-Lab-App',
    title: 'Draco-Cyber-Lab-App',
    role: 'Primary Cybersecurity & Private Security Lab Application',
    fallbackDescription: 'Draco10101 Cyber Lab and Private Security',
    expectedStack: ['TypeScript', 'React', 'Vite', 'Security Lab UI'],
    workflowNotes: [
      'Structured TypeScript + Vite frontend architecture under src/ and public/',
      'Designed for security lab exercises, private security tooling, and modular workflows',
      'Supports direct local build and preview via standard Node.js / Vite scripts',
    ],
    fallbackTree: [
      { name: 'public/', type: 'dir', summary: 'Static assets and public web manifest resources' },
      { name: 'src/', type: 'dir', summary: 'Application views, cyber lab modules, and TypeScript logic' },
      { name: 'tsconfig.json', type: 'file', summary: 'TypeScript compiler configuration' },
      { name: 'vite.config.ts', type: 'file', summary: 'Vite bundler and dev server configuration' },
    ],
  },
  {
    id: 'github-dracos-version',
    owner: DRACO_OWNER,
    repo: 'Github-Dracos-Version',
    title: 'Github-Dracos-Version',
    role: 'Versioned Dracos Release & Environment Configuration Repository',
    fallbackDescription:
      'Versioned Dracos release tracking, environment builds, and private distribution snapshots by juanclauded1998100210.',
    expectedStack: ['Git Versioning', 'Release Snapshots', 'Dracos Build Config'],
    workflowNotes: [
      'Currently configured as a private or unindexed GitHub repository (requires authenticated collaborator access to clone)',
      'Tracks versioned Dracos environment releases alongside Draco-Cyber-Lab-App',
      'Use SSH keys or authenticated GitHub CLI (`gh auth login`) when pulling or inspecting commits locally',
    ],
    fallbackTree: [
      { name: 'Private Repository', type: 'dir', summary: 'Directory listing requires authenticated GitHub access' },
    ],
  },
];
