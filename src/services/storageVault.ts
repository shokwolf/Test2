import mammoth from 'mammoth';
import type {
  AppSettings,
  AttachmentRecord,
  CorrespondenceDirection,
  CorrespondenceRecord,
  StorageStats,
} from '../types/archive';
import {detectAttachmentKind, DIRECTION_LABELS, getLocalTodayIso} from '../utils/arabicFormats';
import {extractSearchableTextForAnyFile} from './documentReader';

const DB_NAME = 'gov_archive_vault_v1';
const DB_VERSION = 1;
const STORE_RECORDS = 'records';
const STORE_FILES = 'files';
const STORE_HANDLES = 'handles';
const STORE_SETTINGS = 'settings';

interface FileSystemDirectoryHandleWithPerms extends FileSystemDirectoryHandle {
  queryPermission?: (descriptor: {mode: 'read' | 'readwrite'}) => Promise<'granted' | 'denied' | 'prompt'>;
  requestPermission?: (descriptor: {mode: 'read' | 'readwrite'}) => Promise<'granted' | 'denied' | 'prompt'>;
}

interface StoredFileEntry {
  id: string;
  recordId: string;
  name: string;
  mimeType: string;
  blob: Blob;
}

const DEFAULT_SETTINGS: AppSettings = {
  ministryName: '',
  departmentName: '',
  defaultEmployeeName: '',
  showHijriDates: true,
  language: 'ar',
  numeralSystem: 'latn',
};

let dbInstancePromise: Promise<IDBDatabase> | null = null;

function openDB(): Promise<IDBDatabase> {
  if (dbInstancePromise) return dbInstancePromise;
  dbInstancePromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_RECORDS)) {
        db.createObjectStore(STORE_RECORDS, {keyPath: 'id'});
      }
      if (!db.objectStoreNames.contains(STORE_FILES)) {
        const fileStore = db.createObjectStore(STORE_FILES, {keyPath: 'id'});
        fileStore.createIndex('recordId', 'recordId', {unique: false});
      }
      if (!db.objectStoreNames.contains(STORE_HANDLES)) {
        db.createObjectStore(STORE_HANDLES, {keyPath: 'id'});
      }
      if (!db.objectStoreNames.contains(STORE_SETTINGS)) {
        db.createObjectStore(STORE_SETTINGS, {keyPath: 'id'});
      }
    };
    req.onsuccess = () => {
      const db = req.result;
      db.onversionchange = () => {
        db.close();
        dbInstancePromise = null;
      };
      db.onclose = () => {
        dbInstancePromise = null;
      };
      resolve(db);
    };
    req.onerror = () => {
      dbInstancePromise = null;
      reject(req.error);
    };
  });
  return dbInstancePromise;
}

function txPromise<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export function isFileSystemAccessSupported(): boolean {
  return typeof window !== 'undefined' && 'showDirectoryPicker' in window;
}

export async function getSettings(): Promise<AppSettings> {
  const db = await openDB();
  const tx = db.transaction(STORE_SETTINGS, 'readonly');
  const row = await txPromise<{id: string; data: AppSettings} | undefined>(
    tx.objectStore(STORE_SETTINGS).get('app_settings'),
  );
  return row?.data ? {...DEFAULT_SETTINGS, ...row.data} : DEFAULT_SETTINGS;
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  const db = await openDB();
  const tx = db.transaction(STORE_SETTINGS, 'readwrite');
  await txPromise(tx.objectStore(STORE_SETTINGS).put({id: 'app_settings', data: settings}));
}

export async function getAllRecords(): Promise<CorrespondenceRecord[]> {
  const db = await openDB();
  const tx = db.transaction(STORE_RECORDS, 'readonly');
  const rows = await txPromise<CorrespondenceRecord[]>(tx.objectStore(STORE_RECORDS).getAll());
  return rows.sort((a, b) => b.registrationDate.localeCompare(a.registrationDate) || b.createdAt.localeCompare(a.createdAt));
}

export async function saveRecord(record: CorrespondenceRecord): Promise<void> {
  const db = await openDB();
  const tx = db.transaction(STORE_RECORDS, 'readwrite');
  await txPromise(tx.objectStore(STORE_RECORDS).put(record));
  await syncIndexToLinkedFolder().catch(() => undefined);
}

export async function saveMultipleRecords(records: CorrespondenceRecord[]): Promise<void> {
  const db = await openDB();
  const tx = db.transaction(STORE_RECORDS, 'readwrite');
  const store = tx.objectStore(STORE_RECORDS);
  for (const r of records) {
    store.put(r);
  }
  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  await syncIndexToLinkedFolder().catch(() => undefined);
}

export async function deleteRecord(recordId: string): Promise<void> {
  const db = await openDB();
  const tx = db.transaction([STORE_RECORDS, STORE_FILES], 'readwrite');
  tx.objectStore(STORE_RECORDS).delete(recordId);
  const fileIndex = tx.objectStore(STORE_FILES).index('recordId');
  const files = await txPromise<StoredFileEntry[]>(fileIndex.getAll(recordId));
  for (const f of files) {
    tx.objectStore(STORE_FILES).delete(f.id);
  }
  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  await syncIndexToLinkedFolder().catch(() => undefined);
}

export async function clearDemoRecords(): Promise<void> {
  const all = await getAllRecords();
  for (const rec of all) {
    if (rec.isDemo) {
      await deleteRecord(rec.id);
    }
  }
}

export async function saveAttachmentBlob(
  attachmentId: string,
  record: Pick<CorrespondenceRecord, 'id' | 'direction' | 'documentDate' | 'registryNumber'>,
  file: File | Blob,
  fileName: string,
  mimeType: string,
): Promise<{diskRelativePath?: string}> {
  const db = await openDB();
  const tx = db.transaction(STORE_FILES, 'readwrite');
  const entry: StoredFileEntry = {
    id: attachmentId,
    recordId: record.id,
    name: fileName,
    mimeType,
    blob: file,
  };
  await txPromise(tx.objectStore(STORE_FILES).put(entry));

  // Also mirror directly to linked Windows folder if permission granted
  let diskRelativePath: string | undefined;
  try {
    const dirHandle = await getSavedFolderHandle();
    if (dirHandle && (await checkFolderPermission(dirHandle, false)) === 'granted') {
      const year = (record.documentDate || getLocalTodayIso()).slice(0, 4);
      const dirLabel = DIRECTION_LABELS[record.direction];
      const safeReg = (record.registryNumber || record.id).replace(/[\\/:*?"<>|]/g, '_');
      const safeFileName = fileName.replace(/[\\/:*?"<>|]/g, '_');

      const filesDir = await dirHandle.getDirectoryHandle('files', {create: true});
      const dirTypeFolder = await filesDir.getDirectoryHandle(dirLabel, {create: true});
      const yearFolder = await dirTypeFolder.getDirectoryHandle(year, {create: true});
      const docFolder = await yearFolder.getDirectoryHandle(safeReg, {create: true});

      const fileHandle = await docFolder.getFileHandle(safeFileName, {create: true});
      const writable = await fileHandle.createWritable();
      await writable.write(file);
      await writable.close();

      diskRelativePath = `files/${dirLabel}/${year}/${safeReg}/${safeFileName}`;
    }
  } catch {
    // Non-fatal: IndexedDB still holds the blob safely
  }

  return {diskRelativePath};
}

export async function getAttachmentBlob(
  attachmentId: string,
  diskRelativePath?: string,
): Promise<Blob | null> {
  const db = await openDB();
  const tx = db.transaction(STORE_FILES, 'readonly');
  const entry = await txPromise<StoredFileEntry | undefined>(tx.objectStore(STORE_FILES).get(attachmentId));
  if (entry?.blob) {
    return entry.blob;
  }

  // Fallback: read from linked Windows folder if restored from disk index
  if (diskRelativePath) {
    try {
      const dirHandle = await getSavedFolderHandle();
      if (dirHandle && (await checkFolderPermission(dirHandle, false)) === 'granted') {
        const parts = diskRelativePath.split('/').filter(Boolean);
        let currentDir: FileSystemDirectoryHandle = dirHandle;
        for (let i = 0; i < parts.length - 1; i++) {
          currentDir = await currentDir.getDirectoryHandle(parts[i]);
        }
        const fileHandle = await currentDir.getFileHandle(parts[parts.length - 1]);
        const file = await fileHandle.getFile();
        return file;
      }
    } catch {
      return null;
    }
  }
  return null;
}

export async function deleteAttachmentBlob(attachmentId: string): Promise<void> {
  const db = await openDB();
  const tx = db.transaction(STORE_FILES, 'readwrite');
  await txPromise(tx.objectStore(STORE_FILES).delete(attachmentId));
}

export async function extractWordTextAndHtml(file: Blob): Promise<{text: string; html: string}> {
  try {
    const buffer = await file.arrayBuffer();
    const [rawResult, htmlResult] = await Promise.all([
      mammoth.extractRawText({arrayBuffer: buffer}),
      mammoth.convertToHtml({arrayBuffer: buffer}),
    ]);
    return {
      text: (rawResult.value || '').trim().slice(0, 40000),
      html: htmlResult.value || '',
    };
  } catch {
    return {text: '', html: ''};
  }
}

export async function processUploadedFile(
  file: File,
  record: Pick<CorrespondenceRecord, 'id' | 'direction' | 'documentDate' | 'registryNumber'>,
): Promise<AttachmentRecord> {
  const id = `att_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const {kind, extension} = detectAttachmentKind(file.name, file.type);

  const extractedText = await extractSearchableTextForAnyFile(file, extension, file.type);

  const {diskRelativePath} = await saveAttachmentBlob(
    id,
    record,
    file,
    file.name,
    file.type || 'application/octet-stream',
  );

  return {
    id,
    name: file.name,
    mimeType: file.type || 'application/octet-stream',
    size: file.size,
    extension,
    kind,
    extractedText: extractedText || undefined,
    diskRelativePath,
    addedAt: new Date().toISOString(),
  };
}

export async function generateNextRegistryNumber(
  direction: CorrespondenceDirection,
  year: string,
  existingRecords: CorrespondenceRecord[],
  lang: 'ar' | 'en' = 'ar',
): Promise<string> {
  const prefix =
    lang === 'en'
      ? direction === 'incoming'
        ? 'IN'
        : direction === 'outgoing'
        ? 'OUT'
        : 'INT'
      : direction === 'incoming'
      ? 'و'
      : direction === 'outgoing'
      ? 'ص'
      : 'د';
  const targetPrefix = `${prefix}-${year}-`;
  const altPrefix = `${
    direction === 'incoming' ? (lang === 'en' ? 'و' : 'IN') : direction === 'outgoing' ? (lang === 'en' ? 'ص' : 'OUT') : lang === 'en' ? 'د' : 'INT'
  }-${year}-`;
  let maxSeq = 0;
  for (const r of existingRecords) {
    for (const p of [targetPrefix, altPrefix]) {
      if (r.registryNumber.startsWith(p)) {
        const numPart = parseInt(r.registryNumber.slice(p.length), 10);
        if (!Number.isNaN(numPart) && numPart > maxSeq) {
          maxSeq = numPart;
        }
      }
    }
  }
  return `${targetPrefix}${String(maxSeq + 1).padStart(4, '0')}`;
}

// --- Windows Local Folder (File System Access API) Helpers ---

export async function getSavedFolderHandle(): Promise<FileSystemDirectoryHandleWithPerms | null> {
  const db = await openDB();
  const tx = db.transaction(STORE_HANDLES, 'readonly');
  const row = await txPromise<{id: string; handle: FileSystemDirectoryHandleWithPerms} | undefined>(
    tx.objectStore(STORE_HANDLES).get('root_dir'),
  );
  return row?.handle || null;
}

export async function checkFolderPermission(
  handle: FileSystemDirectoryHandleWithPerms | null,
  requestIfNeeded: boolean,
): Promise<'granted' | 'prompt' | 'denied' | 'none'> {
  if (!handle) return 'none';
  try {
    const opts = {mode: 'readwrite' as const};
    if (handle.queryPermission) {
      const state = await handle.queryPermission(opts);
      if (state === 'granted') return 'granted';
      if (requestIfNeeded && handle.requestPermission) {
        return await handle.requestPermission(opts);
      }
      return state;
    }
    return 'granted';
  } catch {
    return 'denied';
  }
}

export async function linkLocalWindowsFolder(): Promise<{
  folderName: string;
  syncedCount: number;
  importedCount: number;
}> {
  if (!isFileSystemAccessSupported()) {
    throw new Error('المتصفح الحالي أو وضع العرض لا يدعم الوصول المباشر للمجلدات المحلية. يوصى بفتح التطبيق كـ تطبيق ويندوز عبر Edge أو Chrome.');
  }
  const picker = window as unknown as {
    showDirectoryPicker: (options?: {mode?: 'read' | 'readwrite'; id?: string}) => Promise<FileSystemDirectoryHandleWithPerms>;
  };
  const dirHandle = await picker.showDirectoryPicker({
    mode: 'readwrite',
    id: 'gov-archive-vault',
  });

  const db = await openDB();
  const tx = db.transaction(STORE_HANDLES, 'readwrite');
  await txPromise(tx.objectStore(STORE_HANDLES).put({id: 'root_dir', handle: dirHandle}));

  // Check if archive-index.json already exists in folder
  let importedCount = 0;
  try {
    const indexFileHandle = await dirHandle.getFileHandle('archive-index.json');
    const file = await indexFileHandle.getFile();
    const raw = await file.text();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed.records) && parsed.records.length > 0) {
      const existing = await getAllRecords();
      const existingIds = new Set(existing.map((r) => r.id));
      const newOnes = parsed.records.filter((r: CorrespondenceRecord) => !existingIds.has(r.id));
      if (newOnes.length > 0) {
        await saveMultipleRecords(newOnes);
        importedCount = newOnes.length;
      }
    }
  } catch {
    // New empty folder — will write index below
  }

  // Push existing IndexedDB records & blobs to this local disk folder
  const records = await getAllRecords();
  let syncedCount = 0;
  for (const rec of records) {
    let updated = false;
    const nextAttachments: AttachmentRecord[] = [];
    for (const att of rec.attachments) {
      const blob = await getAttachmentBlob(att.id, att.diskRelativePath);
      if (blob) {
        const res = await saveAttachmentBlob(att.id, rec, blob, att.name, att.mimeType);
        if (res.diskRelativePath && res.diskRelativePath !== att.diskRelativePath) {
          updated = true;
          nextAttachments.push({...att, diskRelativePath: res.diskRelativePath});
          syncedCount++;
          continue;
        }
      }
      nextAttachments.push(att);
    }
    if (updated) {
      await saveRecord({...rec, attachments: nextAttachments});
    }
  }

  await syncIndexToLinkedFolder();

  return {
    folderName: dirHandle.name,
    syncedCount,
    importedCount,
  };
}

export async function unlinkLocalWindowsFolder(): Promise<void> {
  const db = await openDB();
  const tx = db.transaction(STORE_HANDLES, 'readwrite');
  await txPromise(tx.objectStore(STORE_HANDLES).delete('root_dir'));
}

export async function syncIndexToLinkedFolder(): Promise<boolean> {
  try {
    const dirHandle = await getSavedFolderHandle();
    if (!dirHandle) return false;
    const perm = await checkFolderPermission(dirHandle, false);
    if (perm !== 'granted') return false;

    const records = await getAllRecords();
    const indexHandle = await dirHandle.getFileHandle('archive-index.json', {create: true});
    const writable = await indexHandle.createWritable();
    await writable.write(
      JSON.stringify(
        {
          version: 1,
          exportedAt: new Date().toISOString(),
          count: records.length,
          records,
        },
        null,
        2,
      ),
    );
    await writable.close();
    return true;
  } catch {
    return false;
  }
}

export async function getStorageStats(): Promise<StorageStats> {
  const records = await getAllRecords();
  let totalFiles = 0;
  let totalAttachmentsBytes = 0;
  for (const rec of records) {
    totalFiles += rec.attachments.length;
    for (const att of rec.attachments) {
      totalAttachmentsBytes += att.size || 0;
    }
  }

  let indexedDbUsedBytes = 0;
  let indexedDbQuotaBytes = 0;
  if (navigator.storage && navigator.storage.estimate) {
    try {
      const est = await navigator.storage.estimate();
      indexedDbUsedBytes = est.usage ?? 0;
      indexedDbQuotaBytes = est.quota ?? 0;
    } catch {
      // ignore
    }
  }

  const handle = await getSavedFolderHandle();
  const perm = await checkFolderPermission(handle, false);

  return {
    indexedDbUsedBytes,
    indexedDbQuotaBytes,
    isFileSystemSupported: isFileSystemAccessSupported(),
    linkedFolderName: handle?.name || null,
    folderPermissionState: perm,
    totalRecords: records.length,
    totalFiles,
    totalAttachmentsBytes,
  };
}

export async function exportArchiveJsonBundle(): Promise<string> {
  const records = await getAllRecords();
  const settings = await getSettings();
  return JSON.stringify(
    {
      version: 1,
      exportedAt: new Date().toISOString(),
      settings,
      records,
    },
    null,
    2,
  );
}

export async function importArchiveJsonBundle(jsonText: string): Promise<number> {
  const parsed = JSON.parse(jsonText);
  if (!parsed || !Array.isArray(parsed.records)) {
    throw new Error('ملف النسخة الاحتياطية غير صالح.');
  }
  const existing = await getAllRecords();
  const existingIds = new Set(existing.map((r) => r.id));
  const today = getLocalTodayIso();
  const nowIso = new Date().toISOString();
  const incoming: CorrespondenceRecord[] = parsed.records
    .filter(
      (r: CorrespondenceRecord) =>
        r && typeof r.id === 'string' && r.id && !r.isDemo && !existingIds.has(r.id),
    )
    .map((r: CorrespondenceRecord) => ({
      ...r,
      direction: r.direction || 'incoming',
      documentKind: r.documentKind || 'official_letter',
      priority: r.priority || 'normal',
      security: r.security || 'normal',
      status: r.status || 'registered',
      actionRequired: r.actionRequired || 'for_action',
      documentDate: r.documentDate || r.registrationDate || today,
      registrationDate: r.registrationDate || r.documentDate || today,
      keywords: Array.isArray(r.keywords) ? r.keywords : [],
      attachments: Array.isArray(r.attachments) ? r.attachments : [],
      auditLog: Array.isArray(r.auditLog) ? r.auditLog : [],
      margins: Array.isArray(r.margins) ? r.margins : undefined,
      createdAt: r.createdAt || nowIso,
      updatedAt: r.updatedAt || nowIso,
      isDemo: undefined,
    }));
  if (incoming.length > 0) {
    await saveMultipleRecords(incoming);
  }
  return incoming.length;
}
