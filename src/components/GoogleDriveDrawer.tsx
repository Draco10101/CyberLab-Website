import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import {
  Activity,
  ChevronRight,
  Edit3,
  ExternalLink,
  FilePlus2,
  FileText,
  Folder,
  FolderOpen,
  HardDrive,
  LogOut,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  clearCachedDriveToken,
  getDriveAccessToken,
  googleDriveSignIn,
  initDriveAuth,
  logoutDrive,
} from '../utils/googleDriveAuth';
import {
  buildDriveListUrl,
  buildDriveMultipartBody,
  formatDriveTimestamp,
  formatFileSize,
  isPreviewableDriveFile,
  parseDriveActivityResponse,
  parseDriveFilesResponse,
  validateNewDriveFileInput,
  type DriveActivityEntry,
  type DriveFileItem,
  type DriveFilterMode,
} from '../utils/googleDriveUtils';

export interface DriveDraftPreset {
  name: string;
  content: string;
}

interface GoogleDriveDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  variant: 'light' | 'dark';
  draftPreset?: DriveDraftPreset | null;
}

interface FolderCrumb {
  id: string | null;
  name: string;
}

type DrawerTab = 'files' | 'activity' | 'create';

type PendingMutation =
  | { kind: 'trash'; file: DriveFileItem }
  | { kind: 'rename'; file: DriveFileItem; nextName: string }
  | { kind: 'overwrite'; file: DriveFileItem; nextContent: string };

export function GoogleDriveDrawer({
  isOpen,
  onClose,
  variant,
  draftPreset,
}: GoogleDriveDrawerProps) {
  const isDark = variant === 'dark';

  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(() => getDriveAccessToken());
  const [needsAuth, setNeedsAuth] = useState<boolean>(() => !getDriveAccessToken());
  const [isSigningIn, setIsSigningIn] = useState(false);

  const [activeTab, setActiveTab] = useState<DrawerTab>('files');
  const [filterMode, setFilterMode] = useState<DriveFilterMode>('all');
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [folderStack, setFolderStack] = useState<FolderCrumb[]>([
    { id: null, name: 'My Drive' },
  ]);

  const [files, setFiles] = useState<DriveFileItem[]>([]);
  const [activities, setActivities] = useState<DriveActivityEntry[]>([]);
  const [isLoadingFiles, setIsLoadingFiles] = useState(false);
  const [isLoadingActivity, setIsLoadingActivity] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Preview / Edit selected file
  const [previewFile, setPreviewFile] = useState<DriveFileItem | null>(null);
  const [previewContent, setPreviewContent] = useState<string>('');
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);
  const [editRenameValue, setEditRenameValue] = useState('');
  const [editBodyValue, setEditBodyValue] = useState('');
  const [isEditingBody, setIsEditingBody] = useState(false);

  // New file form
  const [newFileName, setNewFileName] = useState('');
  const [newFileContent, setNewFileContent] = useState('');
  const [isSavingFile, setIsSavingFile] = useState(false);

  // Explicit confirmation modal for any destructive or mutating Drive operation
  const [pendingMutation, setPendingMutation] = useState<PendingMutation | null>(null);
  const [isMutating, setIsMutating] = useState(false);

  const currentFolder = folderStack[folderStack.length - 1];

  useEffect(() => {
    const unsubscribe = initDriveAuth(
      (authedUser, accessToken) => {
        setUser(authedUser);
        setToken(accessToken);
        setNeedsAuth(false);
      },
      () => {
        setToken(null);
        setNeedsAuth(true);
      }
    );
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (draftPreset) {
      setNewFileName(draftPreset.name);
      setNewFileContent(draftPreset.content);
      setActiveTab('create');
      setErrorMessage(null);
    }
  }, [draftPreset]);

  const handleUnauthorized = useCallback(() => {
    clearCachedDriveToken();
    setToken(null);
    setNeedsAuth(true);
    setErrorMessage('Your Google Drive session expired. Please sign in with Google again.');
  }, []);

  const fetchFiles = useCallback(async () => {
    const activeToken = getDriveAccessToken() ?? token;
    if (!activeToken) {
      setNeedsAuth(true);
      return;
    }

    setIsLoadingFiles(true);
    setErrorMessage(null);

    try {
      const url = buildDriveListUrl({
        searchQuery: appliedSearch,
        folderId: currentFolder.id,
        filterMode,
        pageSize: 30,
      });

      const response = await fetch(url, {
        headers: { Authorization: `Bearer ${activeToken}` },
      });

      if (response.status === 401) {
        handleUnauthorized();
        return;
      }

      const payload = (await response.json()) as { error?: { message?: string } };
      if (!response.ok) {
        setErrorMessage(
          payload.error?.message || `Unable to list Google Drive files (${response.status}).`
        );
        return;
      }

      setFiles(parseDriveFilesResponse(payload));
    } catch {
      setErrorMessage('Network error while contacting Google Drive.');
    } finally {
      setIsLoadingFiles(false);
    }
  }, [appliedSearch, currentFolder.id, filterMode, handleUnauthorized, token]);

  const fetchActivity = useCallback(async () => {
    const activeToken = getDriveAccessToken() ?? token;
    if (!activeToken) {
      setNeedsAuth(true);
      return;
    }

    setIsLoadingActivity(true);
    setErrorMessage(null);

    try {
      const response = await fetch('https://driveactivity.googleapis.com/v2/activity:query', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${activeToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ pageSize: 15 }),
      });

      if (response.status === 401) {
        handleUnauthorized();
        return;
      }

      const payload = (await response.json()) as { error?: { message?: string } };
      if (!response.ok) {
        setErrorMessage(
          payload.error?.message || `Unable to load Drive activity (${response.status}).`
        );
        return;
      }

      setActivities(parseDriveActivityResponse(payload));
    } catch {
      setErrorMessage('Network error while fetching Google Drive activity.');
    } finally {
      setIsLoadingActivity(false);
    }
  }, [handleUnauthorized, token]);

  useEffect(() => {
    if (!isOpen || needsAuth || !token) return;
    if (activeTab === 'files') {
      void fetchFiles();
    } else if (activeTab === 'activity') {
      void fetchActivity();
    }
  }, [activeTab, fetchActivity, fetchFiles, isOpen, needsAuth, token]);

  const handleLogin = async () => {
    setIsSigningIn(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const result = await googleDriveSignIn();
      if (result) {
        setUser(result.user);
        setToken(result.accessToken);
        setNeedsAuth(false);
        setStatusMessage('Connected to Google Drive.');
      }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Google sign-in was cancelled or blocked.';
      setErrorMessage(message);
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await logoutDrive();
    setUser(null);
    setToken(null);
    setNeedsAuth(true);
    setFiles([]);
    setActivities([]);
    setPreviewFile(null);
    setStatusMessage('Signed out from Google Drive.');
  };

  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAppliedSearch(searchInput.trim());
  };

  const handleOpenFolder = (folder: DriveFileItem) => {
    setAppliedSearch('');
    setSearchInput('');
    setPreviewFile(null);
    setFolderStack((prev) => [...prev, { id: folder.id, name: folder.name }]);
  };

  const handleCrumbClick = (index: number) => {
    setAppliedSearch('');
    setSearchInput('');
    setPreviewFile(null);
    setFolderStack((prev) => prev.slice(0, index + 1));
  };

  const handleOpenPreview = async (file: DriveFileItem) => {
    const activeToken = getDriveAccessToken() ?? token;
    if (!activeToken) {
      setNeedsAuth(true);
      return;
    }

    setPreviewFile(file);
    setEditRenameValue(file.name);
    setIsEditingBody(false);
    setPreviewContent('');
    setErrorMessage(null);

    if (!isPreviewableDriveFile(file.mimeType)) {
      return;
    }

    setIsLoadingPreview(true);
    try {
      let url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(file.id)}?alt=media`;
      if (file.mimeType === 'application/vnd.google-apps.document') {
        url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(file.id)}/export?mimeType=text/plain`;
      } else if (file.mimeType === 'application/vnd.google-apps.spreadsheet') {
        url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(file.id)}/export?mimeType=text/csv`;
      }

      const response = await fetch(url, {
        headers: { Authorization: `Bearer ${activeToken}` },
      });

      if (response.status === 401) {
        handleUnauthorized();
        return;
      }

      if (!response.ok) {
        setPreviewContent('Preview unavailable for this file.');
        return;
      }

      const text = await response.text();
      const trimmedText = text.slice(0, 12000);
      setPreviewContent(trimmedText);
      setEditBodyValue(trimmedText);
    } catch {
      setPreviewContent('Unable to read file contents.');
    } finally {
      setIsLoadingPreview(false);
    }
  };

  const handleCreateNote = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validationError = validateNewDriveFileInput(newFileName, newFileContent);
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    const activeToken = getDriveAccessToken() ?? token;
    if (!activeToken) {
      setNeedsAuth(true);
      return;
    }

    setIsSavingFile(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const boundary = `drive_boundary_${Date.now()}`;
      const metadata: { name: string; mimeType: string; parents?: string[] } = {
        name: newFileName.trim(),
        mimeType: 'text/plain',
      };
      if (currentFolder.id) {
        metadata.parents = [currentFolder.id];
      }

      const body = buildDriveMultipartBody(boundary, metadata, newFileContent);
      const response = await fetch(
        'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${activeToken}`,
            'Content-Type': `multipart/related; boundary=${boundary}`,
          },
          body,
        }
      );

      if (response.status === 401) {
        handleUnauthorized();
        return;
      }

      const payload = (await response.json()) as { name?: string; error?: { message?: string } };
      if (!response.ok) {
        setErrorMessage(payload.error?.message || 'Failed to save file to Google Drive.');
        return;
      }

      setStatusMessage(`Saved "${payload.name || newFileName.trim()}" to Google Drive.`);
      setNewFileName('');
      setNewFileContent('');
      setActiveTab('files');
      await fetchFiles();
    } catch {
      setErrorMessage('Network error while saving file to Google Drive.');
    } finally {
      setIsSavingFile(false);
    }
  };

  const handleUploadLocalFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files?.[0];
    event.target.value = '';
    if (!selected) return;

    const activeToken = getDriveAccessToken() ?? token;
    if (!activeToken) {
      setNeedsAuth(true);
      return;
    }

    setIsSavingFile(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const formData = new FormData();
      const metadata: { name: string; parents?: string[] } = { name: selected.name };
      if (currentFolder.id) {
        metadata.parents = [currentFolder.id];
      }
      formData.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
      formData.append('file', selected);

      const response = await fetch(
        'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name',
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${activeToken}` },
          body: formData,
        }
      );

      if (response.status === 401) {
        handleUnauthorized();
        return;
      }

      const payload = (await response.json()) as { name?: string; error?: { message?: string } };
      if (!response.ok) {
        setErrorMessage(payload.error?.message || 'File upload to Google Drive failed.');
        return;
      }

      setStatusMessage(`Uploaded "${payload.name || selected.name}" to Google Drive.`);
      setActiveTab('files');
      await fetchFiles();
    } catch {
      setErrorMessage('Network error while uploading file.');
    } finally {
      setIsSavingFile(false);
    }
  };

  const handleConfirmMutation = async () => {
    if (!pendingMutation) return;
    const activeToken = getDriveAccessToken() ?? token;
    if (!activeToken) {
      setPendingMutation(null);
      setNeedsAuth(true);
      return;
    }

    setIsMutating(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      if (pendingMutation.kind === 'trash') {
        const res = await fetch(
          `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(pendingMutation.file.id)}`,
          {
            method: 'PATCH',
            headers: {
              Authorization: `Bearer ${activeToken}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ trashed: true }),
          }
        );

        if (res.status === 401) {
          handleUnauthorized();
          return;
        }
        if (!res.ok) {
          setErrorMessage('Failed to move file to Google Drive Trash.');
          return;
        }
        setStatusMessage(`Moved "${pendingMutation.file.name}" to Google Drive Trash.`);
        if (previewFile?.id === pendingMutation.file.id) {
          setPreviewFile(null);
        }
      } else if (pendingMutation.kind === 'rename') {
        const res = await fetch(
          `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(pendingMutation.file.id)}`,
          {
            method: 'PATCH',
            headers: {
              Authorization: `Bearer ${activeToken}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ name: pendingMutation.nextName }),
          }
        );

        if (res.status === 401) {
          handleUnauthorized();
          return;
        }
        if (!res.ok) {
          setErrorMessage('Failed to rename Google Drive file.');
          return;
        }
        setStatusMessage(`Renamed file to "${pendingMutation.nextName}".`);
        if (previewFile?.id === pendingMutation.file.id) {
          setPreviewFile({ ...pendingMutation.file, name: pendingMutation.nextName });
        }
      } else if (pendingMutation.kind === 'overwrite') {
        const res = await fetch(
          `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(
            pendingMutation.file.id
          )}?uploadType=media`,
          {
            method: 'PATCH',
            headers: {
              Authorization: `Bearer ${activeToken}`,
              'Content-Type': 'text/plain; charset=UTF-8',
            },
            body: pendingMutation.nextContent,
          }
        );

        if (res.status === 401) {
          handleUnauthorized();
          return;
        }
        if (!res.ok) {
          setErrorMessage('Failed to update file contents in Google Drive.');
          return;
        }
        setStatusMessage(`Updated contents of "${pendingMutation.file.name}".`);
        setPreviewContent(pendingMutation.nextContent);
        setIsEditingBody(false);
      }

      setPendingMutation(null);
      await fetchFiles();
    } catch {
      setErrorMessage('Network error while updating Google Drive.');
    } finally {
      setIsMutating(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drive-drawer-title"
    >
      <div
        className={`relative flex h-full w-full max-w-2xl flex-col overflow-hidden border-l shadow-2xl ${
          isDark
            ? 'border-slate-800 bg-slate-950 text-slate-100'
            : 'border-slate-200 bg-white text-slate-900'
        }`}
      >
        {/* Header */}
        <div
          className={`flex items-center justify-between gap-4 border-b px-5 py-4 ${
            isDark ? 'border-slate-800 bg-slate-900/70' : 'border-slate-200 bg-slate-50'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${
                isDark
                  ? 'border-slate-700 bg-slate-900 text-sky-400'
                  : 'border-slate-200 bg-white text-blue-700'
              }`}
            >
              <HardDrive className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 id="drive-drawer-title" className="truncate text-base font-bold">
                Google Drive Workspace
              </h2>
              <p className={`truncate text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                {user?.email ? `Signed in as ${user.email}` : 'Browse, save, and organize Drive files'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!needsAuth && token && (
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                  isDark
                    ? 'border-slate-700 text-slate-300 hover:bg-slate-800'
                    : 'border-slate-300 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                Sign out
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Google Drive panel"
              className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors ${
                isDark
                  ? 'border-slate-800 text-slate-300 hover:bg-slate-800'
                  : 'border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Status & Error Banners */}
        {(statusMessage || errorMessage) && (
          <div className="space-y-2 border-b border-slate-200/15 px-5 py-3">
            {statusMessage && (
              <p
                role="status"
                className={`rounded-lg border px-3.5 py-2 text-xs font-medium ${
                  isDark
                    ? 'border-emerald-900/70 bg-emerald-950/60 text-emerald-200'
                    : 'border-emerald-200 bg-emerald-50 text-emerald-800'
                }`}
              >
                {statusMessage}
              </p>
            )}
            {errorMessage && (
              <p
                role="alert"
                className={`rounded-lg border px-3.5 py-2 text-xs font-medium ${
                  isDark
                    ? 'border-red-900/70 bg-red-950/60 text-red-200'
                    : 'border-red-200 bg-red-50 text-red-800'
                }`}
              >
                {errorMessage}
              </p>
            )}
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {needsAuth || !token ? (
            <div
              className={`mx-auto my-6 max-w-md rounded-xl border p-6 text-center ${
                isDark ? 'border-slate-800 bg-slate-900/80' : 'border-slate-200 bg-slate-50'
              }`}
            >
              <div
                className={`mx-auto flex h-12 w-12 items-center justify-center rounded-xl border ${
                  isDark
                    ? 'border-slate-700 bg-slate-950 text-sky-400'
                    : 'border-slate-200 bg-white text-blue-700'
                }`}
              >
                <HardDrive className="h-6 w-6" aria-hidden="true" />
              </div>
              <h3 className="mt-4 text-lg font-bold">Connect Your Google Drive</h3>
              <p className={`mt-2 text-sm leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                Sign in with Google to browse folders, view recent Drive activity, preview
                documents, upload local files, and save Rocks Computers or Draco Cyber Lab reports
                directly to your Drive.
              </p>

              <div className="mt-6 flex justify-center">
                <button
                  type="button"
                  onClick={() => void handleLogin()}
                  disabled={isSigningIn}
                  data-testid="google-signin-button"
                  className="gsi-material-button inline-flex h-10 items-center justify-center rounded-full border border-[#747775] bg-white px-4 text-sm font-medium text-[#1f1f1f] shadow-xs transition-colors hover:bg-[#f8f9fa] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-60"
                >
                  <span className="gsi-material-button-state" />
                  <span className="gsi-material-button-content-wrapper flex items-center gap-3">
                    <span className="gsi-material-button-icon h-5 w-5 shrink-0">
                      <svg
                        version="1.1"
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 48 48"
                        className="block h-5 w-5"
                        aria-hidden="true"
                      >
                        <path
                          fill="#EA4335"
                          d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                        />
                        <path
                          fill="#4285F4"
                          d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                        />
                        <path
                          fill="#34A853"
                          d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                        />
                        <path fill="none" d="M0 0h48v48H0z" />
                      </svg>
                    </span>
                    <span className="gsi-material-button-contents">
                      {isSigningIn ? 'Signing in...' : 'Sign in with Google'}
                    </span>
                    <span className="hidden">Sign in with Google</span>
                  </span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Primary Drawer Tabs */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div
                  role="tablist"
                  aria-label="Google Drive Workspace Sections"
                  className={`inline-flex rounded-lg border p-1 ${
                    isDark ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-slate-100'
                  }`}
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'files'}
                    onClick={() => setActiveTab('files')}
                    className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                      activeTab === 'files'
                        ? isDark
                          ? 'bg-sky-500 text-slate-950'
                          : 'bg-white text-slate-900 shadow-xs'
                        : isDark
                        ? 'text-slate-400 hover:text-slate-100'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
                    Files
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'activity'}
                    onClick={() => setActiveTab('activity')}
                    className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                      activeTab === 'activity'
                        ? isDark
                          ? 'bg-sky-500 text-slate-950'
                          : 'bg-white text-slate-900 shadow-xs'
                        : isDark
                        ? 'text-slate-400 hover:text-slate-100'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Activity className="h-3.5 w-3.5" aria-hidden="true" />
                    Recent Activity
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'create'}
                    onClick={() => setActiveTab('create')}
                    className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                      activeTab === 'create'
                        ? isDark
                          ? 'bg-sky-500 text-slate-950'
                          : 'bg-white text-slate-900 shadow-xs'
                        : isDark
                        ? 'text-slate-400 hover:text-slate-100'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <FilePlus2 className="h-3.5 w-3.5" aria-hidden="true" />
                    New / Upload
                  </button>
                </div>

                {activeTab !== 'create' && (
                  <button
                    type="button"
                    onClick={() =>
                      void (activeTab === 'files' ? fetchFiles() : fetchActivity())
                    }
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      isDark
                        ? 'border-slate-800 bg-slate-900 text-slate-200 hover:bg-slate-800'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${
                        isLoadingFiles || isLoadingActivity ? 'animate-spin' : ''
                      }`}
                      aria-hidden="true"
                    />
                    Refresh
                  </button>
                )}
              </div>

              {/* FILES TAB */}
              {activeTab === 'files' && (
                <div className="space-y-4">
                  {/* Search & Filter Controls */}
                  <form onSubmit={handleSearchSubmit} className="flex flex-col gap-2 sm:flex-row">
                    <div className="relative flex-1">
                      <Search
                        className={`pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 ${
                          isDark ? 'text-slate-500' : 'text-slate-400'
                        }`}
                        aria-hidden="true"
                      />
                      <input
                        type="search"
                        value={searchInput}
                        onChange={(e) => setSearchInput(e.target.value)}
                        aria-label="Search Google Drive files"
                        placeholder="Search file names in Google Drive..."
                        className={`w-full rounded-lg border py-2 pl-9 pr-3 text-sm focus:outline-none ${
                          isDark
                            ? 'border-slate-800 bg-slate-900 text-white placeholder:text-slate-500 focus:border-sky-500'
                            : 'border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:border-blue-700'
                        }`}
                      />
                    </div>
                    <button
                      type="submit"
                      className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
                        isDark
                          ? 'bg-sky-500 text-slate-950 hover:bg-sky-400'
                          : 'bg-blue-700 text-white hover:bg-blue-800'
                      }`}
                    >
                      Search
                    </button>
                  </form>

                  {/* Breadcrumbs + Type Filters */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <nav aria-label="Folder breadcrumbs" className="flex flex-wrap items-center gap-1 text-xs">
                      {folderStack.map((crumb, idx) => (
                        <span key={`${crumb.id ?? 'root'}-${idx}`} className="inline-flex items-center gap-1">
                          {idx > 0 && <ChevronRight className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />}
                          <button
                            type="button"
                            onClick={() => handleCrumbClick(idx)}
                            className={`font-semibold hover:underline ${
                              idx === folderStack.length - 1
                                ? isDark
                                  ? 'text-sky-400'
                                  : 'text-blue-700'
                                : isDark
                                ? 'text-slate-400'
                                : 'text-slate-600'
                            }`}
                          >
                            {crumb.name}
                          </button>
                        </span>
                      ))}
                    </nav>

                    <div className="flex items-center gap-1.5">
                      {(
                        [
                          { id: 'all', label: 'All' },
                          { id: 'folders', label: 'Folders' },
                          { id: 'documents', label: 'Docs & PDFs' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setFilterMode(opt.id)}
                          className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                            filterMode === opt.id
                              ? isDark
                                ? 'border-sky-500 bg-sky-500/20 text-sky-300'
                                : 'border-blue-700 bg-blue-50 text-blue-800'
                              : isDark
                              ? 'border-slate-800 text-slate-400 hover:text-slate-200'
                              : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* File List */}
                  <div
                    className={`divide-y rounded-xl border ${
                      isDark
                        ? 'divide-slate-800 border-slate-800 bg-slate-900/50'
                        : 'divide-slate-200 border-slate-200 bg-white'
                    }`}
                  >
                    {isLoadingFiles ? (
                      <div className="p-6 text-center text-xs text-slate-400">
                        Loading Google Drive files...
                      </div>
                    ) : files.length === 0 ? (
                      <div className="p-6 text-center text-xs text-slate-400">
                        No matching files found in this view.
                      </div>
                    ) : (
                      files.map((file) => (
                        <div
                          key={file.id}
                          className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                        >
                          <div className="flex min-w-0 flex-1 items-center gap-3">
                            {file.isFolder ? (
                              <Folder
                                className={`h-4 w-4 shrink-0 ${
                                  isDark ? 'text-sky-400' : 'text-blue-700'
                                }`}
                                aria-hidden="true"
                              />
                            ) : (
                              <FileText
                                className={`h-4 w-4 shrink-0 ${
                                  isDark ? 'text-slate-400' : 'text-slate-500'
                                }`}
                                aria-hidden="true"
                              />
                            )}
                            <div className="min-w-0">
                              {file.isFolder ? (
                                <button
                                  type="button"
                                  onClick={() => handleOpenFolder(file)}
                                  className="block max-w-full truncate text-left text-sm font-semibold hover:underline"
                                >
                                  {file.name}
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => void handleOpenPreview(file)}
                                  className="block max-w-full truncate text-left text-sm font-semibold hover:underline"
                                >
                                  {file.name}
                                </button>
                              )}
                              <p
                                className={`mt-0.5 text-[11px] tabular-nums ${
                                  isDark ? 'text-slate-400' : 'text-slate-500'
                                }`}
                              >
                                {file.kindLabel} · {formatFileSize(file.sizeBytes)} ·{' '}
                                {formatDriveTimestamp(file.modifiedTime)}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {file.webViewLink && (
                              <a
                                href={file.webViewLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`Open ${file.name} in Google Drive`}
                                className={`inline-flex h-8 w-8 items-center justify-center rounded-md border ${
                                  isDark
                                    ? 'border-slate-800 text-slate-300 hover:bg-slate-800'
                                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                                }`}
                              >
                                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() => void handleOpenPreview(file)}
                              aria-label={`Inspect or rename ${file.name}`}
                              className={`inline-flex h-8 w-8 items-center justify-center rounded-md border ${
                                isDark
                                  ? 'border-slate-800 text-slate-300 hover:bg-slate-800'
                                  : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                              }`}
                            >
                              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setPendingMutation({ kind: 'trash', file })}
                              aria-label={`Move ${file.name} to Trash`}
                              className={`inline-flex h-8 w-8 items-center justify-center rounded-md border ${
                                isDark
                                  ? 'border-slate-800 text-red-400 hover:bg-red-950/60'
                                  : 'border-slate-200 text-red-600 hover:bg-red-50'
                              }`}
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  {/* File Inspector / Preview / Edit Card */}
                  {previewFile && (
                    <div
                      className={`rounded-xl border p-4 ${
                        isDark
                          ? 'border-slate-800 bg-slate-900/70'
                          : 'border-slate-200 bg-slate-50'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/15 pb-3">
                        <h3 className="text-sm font-bold">{previewFile.name}</h3>
                        <button
                          type="button"
                          onClick={() => setPreviewFile(null)}
                          className="text-xs font-medium text-slate-400 hover:underline"
                        >
                          Close Preview
                        </button>
                      </div>

                      {/* Rename Controls (requires explicit confirmation modal) */}
                      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                        <input
                          type="text"
                          value={editRenameValue}
                          onChange={(e) => setEditRenameValue(e.target.value)}
                          aria-label="Rename Google Drive file"
                          className={`flex-1 rounded-lg border px-3 py-1.5 text-xs focus:outline-none ${
                            isDark
                              ? 'border-slate-700 bg-slate-950 text-white'
                              : 'border-slate-300 bg-white text-slate-900'
                          }`}
                        />
                        <button
                          type="button"
                          disabled={
                            !editRenameValue.trim() || editRenameValue.trim() === previewFile.name
                          }
                          onClick={() =>
                            setPendingMutation({
                              kind: 'rename',
                              file: previewFile,
                              nextName: editRenameValue.trim(),
                            })
                          }
                          className={`rounded-lg px-3 py-1.5 text-xs font-semibold disabled:opacity-50 ${
                            isDark
                              ? 'bg-sky-500 text-slate-950 hover:bg-sky-400'
                              : 'bg-blue-700 text-white hover:bg-blue-800'
                          }`}
                        >
                          Rename File
                        </button>
                      </div>

                      {/* Content Preview / Edit */}
                      {isPreviewableDriveFile(previewFile.mimeType) && (
                        <div className="mt-4">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-slate-400">
                              Content Preview
                            </span>
                            {previewFile.mimeType.startsWith('text/') && (
                              <button
                                type="button"
                                onClick={() => setIsEditingBody((prev) => !prev)}
                                className={`text-xs font-semibold ${
                                  isDark ? 'text-sky-400' : 'text-blue-700'
                                } hover:underline`}
                              >
                                {isEditingBody ? 'Cancel Edit' : 'Edit Text Content'}
                              </button>
                            )}
                          </div>

                          {isLoadingPreview ? (
                            <p className="mt-2 text-xs text-slate-400">Loading content...</p>
                          ) : isEditingBody ? (
                            <div className="mt-2 space-y-2">
                              <textarea
                                rows={6}
                                value={editBodyValue}
                                onChange={(e) => setEditBodyValue(e.target.value)}
                                className={`w-full rounded-lg border p-3 font-mono text-xs focus:outline-none ${
                                  isDark
                                    ? 'border-slate-700 bg-slate-950 text-white'
                                    : 'border-slate-300 bg-white text-slate-900'
                                }`}
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  setPendingMutation({
                                    kind: 'overwrite',
                                    file: previewFile,
                                    nextContent: editBodyValue,
                                  })
                                }
                                className={`rounded-lg px-3.5 py-2 text-xs font-semibold ${
                                  isDark
                                    ? 'bg-sky-500 text-slate-950 hover:bg-sky-400'
                                    : 'bg-blue-700 text-white hover:bg-blue-800'
                                }`}
                              >
                                Save Updated Content
                              </button>
                            </div>
                          ) : (
                            <pre
                              className={`mt-2 max-h-56 overflow-auto whitespace-pre-wrap rounded-lg border p-3 font-mono text-xs ${
                                isDark
                                  ? 'border-slate-800 bg-slate-950 text-slate-200'
                                  : 'border-slate-200 bg-white text-slate-800'
                              }`}
                            >
                              {previewContent || '(Empty file)'}
                            </pre>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* ACTIVITY TAB */}
              {activeTab === 'activity' && (
                <div
                  className={`divide-y rounded-xl border ${
                    isDark
                      ? 'divide-slate-800 border-slate-800 bg-slate-900/50'
                      : 'divide-slate-200 border-slate-200 bg-white'
                  }`}
                >
                  {isLoadingActivity ? (
                    <div className="p-6 text-center text-xs text-slate-400">
                      Loading recent Drive activity...
                    </div>
                  ) : activities.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-400">
                      No recent Google Drive activity found.
                    </div>
                  ) : (
                    activities.map((entry, idx) => (
                      <div key={`${entry.targetTitle}-${idx}`} className="px-4 py-3">
                        <p className="text-sm font-semibold">
                          {entry.actionLabel}:{' '}
                          <span className={isDark ? 'text-sky-400' : 'text-blue-700'}>
                            {entry.targetTitle}
                          </span>
                        </p>
                        <p
                          className={`mt-0.5 text-xs ${
                            isDark ? 'text-slate-400' : 'text-slate-500'
                          }`}
                        >
                          {entry.actorLabel} · {formatDriveTimestamp(entry.timestamp)}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* CREATE / UPLOAD TAB */}
              {activeTab === 'create' && (
                <div className="space-y-6">
                  <form
                    onSubmit={(e) => void handleCreateNote(e)}
                    noValidate
                    className={`space-y-4 rounded-xl border p-5 ${
                      isDark
                        ? 'border-slate-800 bg-slate-900/50'
                        : 'border-slate-200 bg-slate-50'
                    }`}
                  >
                    <div>
                      <h3 className="text-sm font-bold">Create Document in {currentFolder.name}</h3>
                      <p className={`mt-1 text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                        Save diagnostic notes, IT reports, or repository commands directly into
                        your Google Drive.
                      </p>
                    </div>

                    <div>
                      <label htmlFor="drive-new-name" className="block text-xs font-semibold">
                        File Name *
                      </label>
                      <input
                        id="drive-new-name"
                        type="text"
                        value={newFileName}
                        onChange={(e) => setNewFileName(e.target.value)}
                        placeholder="e.g. rocks-computers-audit-notes.txt"
                        className={`mt-1.5 w-full rounded-lg border px-3 py-2 text-sm focus:outline-none ${
                          isDark
                            ? 'border-slate-700 bg-slate-950 text-white focus:border-sky-500'
                            : 'border-slate-300 bg-white text-slate-900 focus:border-blue-700'
                        }`}
                      />
                    </div>

                    <div>
                      <label htmlFor="drive-new-content" className="block text-xs font-semibold">
                        Document Content *
                      </label>
                      <textarea
                        id="drive-new-content"
                        rows={7}
                        value={newFileContent}
                        onChange={(e) => setNewFileContent(e.target.value)}
                        placeholder="Enter report details, hardware inventory, or lab notes..."
                        className={`mt-1.5 w-full rounded-lg border px-3 py-2 font-mono text-xs focus:outline-none ${
                          isDark
                            ? 'border-slate-700 bg-slate-950 text-white focus:border-sky-500'
                            : 'border-slate-300 bg-white text-slate-900 focus:border-blue-700'
                        }`}
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={isSavingFile}
                      className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold disabled:opacity-60 ${
                        isDark
                          ? 'bg-sky-500 text-slate-950 hover:bg-sky-400'
                          : 'bg-blue-700 text-white hover:bg-blue-800'
                      }`}
                    >
                      <FilePlus2 className="h-3.5 w-3.5" aria-hidden="true" />
                      {isSavingFile ? 'Saving to Drive...' : 'Save Document to Drive'}
                    </button>
                  </form>

                  <div
                    className={`rounded-xl border p-5 ${
                      isDark
                        ? 'border-slate-800 bg-slate-900/50'
                        : 'border-slate-200 bg-slate-50'
                    }`}
                  >
                    <h3 className="text-sm font-bold">Upload Local File</h3>
                    <p className={`mt-1 text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                      Upload a local PDF, image, spreadsheet, or archive into{' '}
                      <span className="font-semibold">{currentFolder.name}</span>.
                    </p>
                    <label
                      className={`mt-4 inline-flex cursor-pointer items-center gap-2 rounded-lg border px-4 py-2 text-xs font-semibold transition-colors ${
                        isDark
                          ? 'border-slate-700 bg-slate-950 text-slate-200 hover:bg-slate-800'
                          : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-100'
                      }`}
                    >
                      <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                      Choose File to Upload
                      <input
                        type="file"
                        className="hidden"
                        disabled={isSavingFile}
                        onChange={(e) => void handleUploadLocalFile(e)}
                      />
                    </label>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Explicit User Confirmation Modal for Destructive / Mutating Operations */}
        {pendingMutation && (
          <div
            className="absolute inset-0 z-10 flex items-center justify-center bg-slate-950/75 p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="drive-confirm-title"
          >
            <div
              className={`w-full max-w-md rounded-xl border p-6 shadow-xl ${
                isDark
                  ? 'border-slate-700 bg-slate-900 text-slate-100'
                  : 'border-slate-200 bg-white text-slate-900'
              }`}
            >
              <h3 id="drive-confirm-title" className="text-base font-bold">
                {pendingMutation.kind === 'trash'
                  ? 'Move File to Google Drive Trash?'
                  : pendingMutation.kind === 'rename'
                  ? 'Confirm File Rename?'
                  : 'Confirm File Content Update?'}
              </h3>
              <p className={`mt-2 text-sm leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                {pendingMutation.kind === 'trash'
                  ? `Are you sure you want to move "${pendingMutation.file.name}" to your Google Drive Trash?`
                  : pendingMutation.kind === 'rename'
                  ? `Rename "${pendingMutation.file.name}" to "${pendingMutation.nextName}" in Google Drive?`
                  : `Overwrite the contents of "${pendingMutation.file.name}" in Google Drive with your edited text?`}
              </p>

              <div className="mt-6 flex items-center justify-end gap-3">
                <button
                  type="button"
                  disabled={isMutating}
                  onClick={() => setPendingMutation(null)}
                  className={`rounded-lg border px-4 py-2 text-xs font-semibold ${
                    isDark
                      ? 'border-slate-700 text-slate-200 hover:bg-slate-800'
                      : 'border-slate-300 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isMutating}
                  onClick={() => void handleConfirmMutation()}
                  className={`rounded-lg px-4 py-2 text-xs font-semibold disabled:opacity-60 ${
                    pendingMutation.kind === 'trash'
                      ? 'bg-red-600 text-white hover:bg-red-700'
                      : isDark
                      ? 'bg-sky-500 text-slate-950 hover:bg-sky-400'
                      : 'bg-blue-700 text-white hover:bg-blue-800'
                  }`}
                >
                  {isMutating
                    ? 'Applying...'
                    : pendingMutation.kind === 'trash'
                    ? 'Confirm Move to Trash'
                    : 'Confirm Update'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
