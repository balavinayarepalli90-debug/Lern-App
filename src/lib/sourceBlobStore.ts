/**
 * Local-only IndexedDB blob store for Grounded Source file/image previews.
 * Stores uploaded PDF/image blobs strictly on the user's device (DSGVO local-first).
 */
const DB_NAME = 'lernheft_source_blobs_v1';
const STORE_NAME = 'blobs';

export interface StoredSourceBlob {
  sourceId: string;
  fileName: string;
  mimeType: string;
  size: number;
  blob: Blob;
  savedAt: string;
}

function openBlobDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'sourceId' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open IndexedDB'));
  });
}

export async function saveSourceBlob(sourceId: string, file: File | Blob, fileName: string): Promise<void> {
  const db = await openBlobDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const record: StoredSourceBlob = {
      sourceId,
      fileName,
      mimeType: file.type || 'application/octet-stream',
      size: file.size,
      blob: file,
      savedAt: new Date().toISOString(),
    };
    tx.objectStore(STORE_NAME).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to store blob'));
  });
}

export async function getSourceBlob(sourceId: string): Promise<StoredSourceBlob | null> {
  try {
    const db = await openBlobDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(sourceId);
      req.onsuccess = () => resolve((req.result as StoredSourceBlob | undefined) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function deleteSourceBlob(sourceId: string): Promise<void> {
  try {
    const db = await openBlobDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(sourceId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore cleanup errors
  }
}

/** Wipe all locally cached source blobs (used on sign-out / full reset). */
export async function clearAllSourceBlobs(): Promise<void> {
  if (typeof indexedDB === 'undefined') return;
  await new Promise<void>((resolve) => {
    try {
      const req = indexedDB.deleteDatabase(DB_NAME);
      req.onsuccess = () => resolve();
      req.onerror = () => resolve();
      req.onblocked = () => resolve();
    } catch {
      resolve();
    }
  });
}
