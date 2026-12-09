export type DriveFilterMode = 'all' | 'folders' | 'documents';

export interface DriveFileItem {
  id: string;
  name: string;
  mimeType: string;
  kindLabel: string;
  isFolder: boolean;
  sizeBytes: number | null;
  modifiedTime: string | null;
  webViewLink: string | null;
  ownerName: string | null;
}

export interface DriveActivityEntry {
  timestamp: string | null;
  actionLabel: string;
  targetTitle: string;
  actorLabel: string;
}

export interface DriveListQueryOptions {
  searchQuery?: string;
  folderId?: string | null;
  filterMode?: DriveFilterMode;
  pageSize?: number;
}

export function escapeDriveQueryLiteral(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

export function buildDriveListUrl(options: DriveListQueryOptions = {}): string {
  const { searchQuery = '', folderId = null, filterMode = 'all', pageSize = 25 } = options;

  const clauses: string[] = ['trashed = false'];
  const trimmedSearch = searchQuery.trim();

  if (trimmedSearch) {
    clauses.push(`name contains '${escapeDriveQueryLiteral(trimmedSearch)}'`);
  } else if (folderId) {
    clauses.push(`'${escapeDriveQueryLiteral(folderId)}' in parents`);
  } else if (filterMode === 'all') {
    clauses.push(`'root' in parents`);
  }

  if (filterMode === 'folders') {
    clauses.push(`mimeType = 'application/vnd.google-apps.folder'`);
  } else if (filterMode === 'documents') {
    clauses.push(
      `(mimeType = 'application/vnd.google-apps.document' or mimeType = 'application/vnd.google-apps.spreadsheet' or mimeType = 'application/vnd.google-apps.presentation' or mimeType = 'application/pdf' or mimeType contains 'text/')`
    );
  }

  const params = new URLSearchParams({
    q: clauses.join(' and '),
    pageSize: String(Math.max(1, Math.min(pageSize, 100))),
    orderBy: 'folder,modifiedTime desc',
    fields:
      'files(id,name,mimeType,size,modifiedTime,webViewLink,owners(displayName,emailAddress))',
  });

  return `https://www.googleapis.com/drive/v3/files?${params.toString()}`;
}

export function getMimeCategory(mimeType: string): string {
  switch (mimeType) {
    case 'application/vnd.google-apps.folder':
      return 'Folder';
    case 'application/vnd.google-apps.document':
      return 'Google Doc';
    case 'application/vnd.google-apps.spreadsheet':
      return 'Google Sheet';
    case 'application/vnd.google-apps.presentation':
      return 'Google Slides';
    case 'application/vnd.google-apps.form':
      return 'Google Form';
    case 'application/pdf':
      return 'PDF';
    case 'application/json':
      return 'JSON';
    case 'text/markdown':
      return 'Markdown';
    case 'text/plain':
      return 'Text File';
    default:
      if (mimeType.startsWith('image/')) return 'Image';
      if (mimeType.startsWith('text/')) return 'Text / Code';
      return 'File';
  }
}

export function formatFileSize(bytes: number | null): string {
  if (bytes === null || Number.isNaN(bytes) || bytes < 0) {
    return '—';
  }
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  if (mb < 1024) return `${mb.toFixed(1)} MB`;
  return `${(mb / 1024).toFixed(2)} GB`;
}

export function formatDriveTimestamp(isoString: string | null): string {
  if (!isoString) return 'Unknown';
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return 'Unknown';
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function normalizeDriveFile(raw: Record<string, unknown>): DriveFileItem {
  const mimeType =
    typeof raw.mimeType === 'string' && raw.mimeType ? raw.mimeType : 'application/octet-stream';
  const parsedSize =
    typeof raw.size === 'string' || typeof raw.size === 'number' ? Number(raw.size) : NaN;
  const ownersRaw = Array.isArray(raw.owners) ? (raw.owners as Array<Record<string, unknown>>) : [];
  const firstOwner = ownersRaw[0];
  const ownerName =
    firstOwner && typeof firstOwner.displayName === 'string'
      ? firstOwner.displayName
      : firstOwner && typeof firstOwner.emailAddress === 'string'
      ? firstOwner.emailAddress
      : null;

  return {
    id: typeof raw.id === 'string' ? raw.id : '',
    name: typeof raw.name === 'string' && raw.name ? raw.name : 'Untitled file',
    mimeType,
    kindLabel: getMimeCategory(mimeType),
    isFolder: mimeType === 'application/vnd.google-apps.folder',
    sizeBytes: Number.isFinite(parsedSize) ? parsedSize : null,
    modifiedTime: typeof raw.modifiedTime === 'string' ? raw.modifiedTime : null,
    webViewLink: typeof raw.webViewLink === 'string' ? raw.webViewLink : null,
    ownerName,
  };
}

export function parseDriveFilesResponse(payload: unknown): DriveFileItem[] {
  if (!payload || typeof payload !== 'object') return [];
  const files = (payload as { files?: unknown }).files;
  if (!Array.isArray(files)) return [];
  return files
    .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
    .map(normalizeDriveFile)
    .filter((item) => item.id.length > 0);
}

export function parseDriveActivityResponse(payload: unknown): DriveActivityEntry[] {
  if (!payload || typeof payload !== 'object') return [];
  const activities = (payload as { activities?: unknown }).activities;
  if (!Array.isArray(activities)) return [];

  return activities.slice(0, 15).map((entry) => {
    const obj = (entry && typeof entry === 'object' ? entry : {}) as Record<string, unknown>;
    const timestamp =
      typeof obj.timestamp === 'string'
        ? obj.timestamp
        : obj.timeRange && typeof (obj.timeRange as Record<string, unknown>).endTime === 'string'
        ? ((obj.timeRange as Record<string, unknown>).endTime as string)
        : null;

    const primaryAction = (obj.primaryActionDetail ?? {}) as Record<string, unknown>;
    const actionKey = Object.keys(primaryAction)[0] ?? 'activity';
    const actionLabelMap: Record<string, string> = {
      create: 'Created',
      edit: 'Edited',
      move: 'Moved',
      rename: 'Renamed',
      delete: 'Deleted',
      restore: 'Restored',
      permissionChange: 'Updated sharing',
      comment: 'Commented',
    };

    const targets = Array.isArray(obj.targets) ? (obj.targets as Array<Record<string, unknown>>) : [];
    const firstTarget = targets[0] ?? {};
    const driveItem = (firstTarget.driveItem ?? {}) as Record<string, unknown>;
    const targetTitle =
      typeof driveItem.title === 'string' && driveItem.title ? driveItem.title : 'Drive item';

    const actors = Array.isArray(obj.actors) ? (obj.actors as Array<Record<string, unknown>>) : [];
    const firstActor = actors[0] ?? {};
    const userObj = (firstActor.user ?? {}) as Record<string, unknown>;
    const actorLabel = userObj.knownUser ? 'Authorized user' : 'Collaborator';

    return {
      timestamp,
      actionLabel: actionLabelMap[actionKey] ?? 'Updated',
      targetTitle,
      actorLabel,
    };
  });
}

export function validateNewDriveFileInput(name: string, content: string): string | null {
  const trimmedName = name.trim();
  if (!trimmedName) {
    return 'Please enter a file name before saving to Google Drive.';
  }
  if (trimmedName.length > 180) {
    return 'File name must be 180 characters or fewer.';
  }
  if (!content.trim()) {
    return 'Please enter file content before creating a document.';
  }
  return null;
}

export function buildDriveMultipartBody(
  boundary: string,
  metadata: { name: string; mimeType: string; parents?: string[] },
  content: string,
  contentType = 'text/plain; charset=UTF-8'
): string {
  return [
    `--${boundary}`,
    'Content-Type: application/json; charset=UTF-8',
    '',
    JSON.stringify(metadata),
    `--${boundary}`,
    `Content-Type: ${contentType}`,
    '',
    content,
    `--${boundary}--`,
  ].join('\r\n');
}

export function isPreviewableDriveFile(mimeType: string): boolean {
  return (
    mimeType === 'application/vnd.google-apps.document' ||
    mimeType === 'application/vnd.google-apps.spreadsheet' ||
    mimeType.startsWith('text/') ||
    mimeType === 'application/json'
  );
}
