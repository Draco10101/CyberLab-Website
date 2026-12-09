import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDriveListUrl,
  buildDriveMultipartBody,
  formatFileSize,
  getMimeCategory,
  isPreviewableDriveFile,
  parseDriveActivityResponse,
  parseDriveFilesResponse,
  validateNewDriveFileInput,
} from './googleDriveUtils';

test('buildDriveListUrl scopes root folder and escapes search terms safely', () => {
  const defaultUrl = buildDriveListUrl();
  assert.match(defaultUrl, /trashed\+%3D\+false/);
  assert.match(defaultUrl, /%27root%27\+in\+parents/);

  const searchUrl = buildDriveListUrl({ searchQuery: "Client's Notes", filterMode: 'documents' });
  assert.match(searchUrl, /Client%5C%27s\+Notes/);
  assert.match(searchUrl, /application%2Fpdf/);
  assert.doesNotMatch(searchUrl, /%27root%27\+in\+parents/);

  const folderUrl = buildDriveListUrl({ folderId: 'folder-abc', filterMode: 'folders' });
  assert.match(folderUrl, /%27folder-abc%27\+in\+parents/);
  assert.match(folderUrl, /application%2Fvnd\.google-apps\.folder/);
});

test('parseDriveFilesResponse normalizes valid Drive file objects and ignores invalid entries', () => {
  const files = parseDriveFilesResponse({
    files: [
      {
        id: '123',
        name: 'Kuruman Audit.docx',
        mimeType: 'application/vnd.google-apps.document',
        modifiedTime: '2026-12-01T10:30:00Z',
        webViewLink: 'https://docs.google.com/document/d/123',
        owners: [{ displayName: 'Juan-Claude' }],
      },
      {
        id: '456',
        name: 'Lab Backups',
        mimeType: 'application/vnd.google-apps.folder',
      },
      {
        name: 'Missing ID should be filtered out',
      },
    ],
  });

  assert.equal(files.length, 2);
  assert.equal(files[0].kindLabel, 'Google Doc');
  assert.equal(files[0].isFolder, false);
  assert.equal(files[0].ownerName, 'Juan-Claude');
  assert.equal(files[1].kindLabel, 'Folder');
  assert.equal(files[1].isFolder, true);
});

test('parseDriveActivityResponse extracts readable activity entries', () => {
  const entries = parseDriveActivityResponse({
    activities: [
      {
        timestamp: '2026-12-08T12:00:00Z',
        primaryActionDetail: { edit: {} },
        targets: [{ driveItem: { title: 'Rocks SLA Report.txt' } }],
        actors: [{ user: { knownUser: { personName: 'people/1' } } }],
      },
    ],
  });

  assert.equal(entries.length, 1);
  assert.equal(entries[0].actionLabel, 'Edited');
  assert.equal(entries[0].targetTitle, 'Rocks SLA Report.txt');
  assert.equal(entries[0].actorLabel, 'Authorized user');
});

test('formatFileSize, getMimeCategory, and validation behave deterministically', () => {
  assert.equal(formatFileSize(null), '—');
  assert.equal(formatFileSize(512), '512 B');
  assert.equal(formatFileSize(2048), '2.0 KB');
  assert.equal(getMimeCategory('application/pdf'), 'PDF');
  assert.equal(isPreviewableDriveFile('text/plain'), true);
  assert.equal(isPreviewableDriveFile('application/pdf'), false);

  assert.match(validateNewDriveFileInput('', 'hello') ?? '', /file name/i);
  assert.match(validateNewDriveFileInput('notes.txt', '   ') ?? '', /content/i);
  assert.equal(validateNewDriveFileInput('notes.txt', 'Valid note'), null);

  const multipart = buildDriveMultipartBody(
    'BOUNDARY_123',
    { name: 'notes.txt', mimeType: 'text/plain', parents: ['root'] },
    'Hello Drive'
  );
  assert.match(multipart, /--BOUNDARY_123/);
  assert.match(multipart, /"name":"notes.txt"/);
  assert.match(multipart, /Hello Drive/);
});
