/**
 * Lightweight IndexedDB storage for 15–60s "Little Teacher" voice teach-back memos.
 *
 * Keeps audio Blobs strictly outside localStorage (5 MB quota) and JSON/QV1 sync codes.
 * Auto-prunes oldest memos beyond MAX_STORED_VOICE_MEMOS and degrades gracefully in
 * private browsing, restricted sandboxes, or test environments without IndexedDB.
 */

const DB_NAME = 'questvault-voice-memos-v1';
const STORE_NAME = 'memos';
const DB_VERSION = 1;
export const MAX_STORED_VOICE_MEMOS = 25;

export interface StoredVoiceMemo {
  id: string;
  blob: Blob;
  durationSec: number;
  createdAt: number;
}

export function isVoiceRecordingSupported(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  return Boolean(
    navigator.mediaDevices &&
      typeof navigator.mediaDevices.getUserMedia === 'function' &&
      typeof window.MediaRecorder === 'function',
  );
}

export function pickSupportedAudioMimeType(): string | undefined {
  if (typeof window === 'undefined' || typeof window.MediaRecorder !== 'function') {
    return undefined;
  }
  const MR = window.MediaRecorder;
  if (typeof MR.isTypeSupported !== 'function') return undefined;
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
  ];
  for (const mime of candidates) {
    try {
      if (MR.isTypeSupported(mime)) return mime;
    } catch {
      // ignore
    }
  }
  return undefined;
}

function openVoiceDb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    try {
      if (typeof indexedDB === 'undefined') {
        resolve(null);
        return;
      }
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function pruneOldVoiceMemos(db: IDBDatabase): Promise<void> {
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const getAllReq = store.getAll();
      getAllReq.onsuccess = () => {
        const rows = (Array.isArray(getAllReq.result) ? getAllReq.result : []) as StoredVoiceMemo[];
        if (rows.length <= MAX_STORED_VOICE_MEMOS) return;
        const sorted = [...rows].sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0));
        const toRemove = sorted.slice(0, rows.length - MAX_STORED_VOICE_MEMOS);
        for (const item of toRemove) {
          store.delete(item.id);
        }
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
      tx.onabort = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function saveVoiceMemo(
  id: string,
  blob: Blob,
  durationSec: number,
): Promise<boolean> {
  if (!id || !blob || blob.size === 0) return false;
  const db = await openVoiceDb();
  if (!db) return false;
  try {
    const saved = await new Promise<boolean>((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        const record: StoredVoiceMemo = {
          id,
          blob,
          durationSec: Math.max(1, Math.round(durationSec)),
          createdAt: Date.now(),
        };
        store.put(record);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
        tx.onabort = () => resolve(false);
      } catch {
        resolve(false);
      }
    });
    if (saved) {
      await pruneOldVoiceMemos(db);
    }
    return saved;
  } finally {
    try {
      db.close();
    } catch {
      // ignore
    }
  }
}

export async function loadVoiceMemo(
  id: string,
): Promise<{ blob: Blob; durationSec: number } | null> {
  if (!id) return null;
  const db = await openVoiceDb();
  if (!db) return null;
  try {
    return await new Promise<{ blob: Blob; durationSec: number } | null>((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.get(id);
        req.onsuccess = () => {
          const row = req.result as StoredVoiceMemo | undefined;
          if (row && row.blob instanceof Blob) {
            resolve({ blob: row.blob, durationSec: row.durationSec || 1 });
          } else {
            resolve(null);
          }
        };
        req.onerror = () => resolve(null);
        tx.onabort = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  } finally {
    try {
      db.close();
    } catch {
      // ignore
    }
  }
}

export async function deleteVoiceMemo(id: string): Promise<void> {
  if (!id) return;
  const db = await openVoiceDb();
  if (!db) return;
  try {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
        tx.onabort = () => resolve();
      } catch {
        resolve();
      }
    });
  } finally {
    try {
      db.close();
    } catch {
      // ignore
    }
  }
}
