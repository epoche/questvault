/**
 * Lightweight IndexedDB storage for Chinese Mi-zi-ge blind-write canvas snapshots.
 *
 * Keeps image Data URLs strictly outside localStorage (5 MB quota) and JSON/QV1 sync codes.
 * Auto-prunes oldest snapshots beyond MAX_STORED_HANDWRITING_MEMOS and degrades gracefully
 * in private browsing, restricted sandboxes, or test environments without IndexedDB.
 */

const DB_NAME = 'questvault-handwriting-v1';
const STORE_NAME = 'snapshots';
const DB_VERSION = 1;
export const MAX_STORED_HANDWRITING_MEMOS = 120;

export interface StoredHandwritingSnapshot {
  id: string;
  dataUrl: string;
  createdAt: number;
}

const memoryFallbackCache = new Map<string, StoredHandwritingSnapshot>();

function openHandwritingDb(): Promise<IDBDatabase | null> {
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

async function pruneOldHandwritingSnapshots(
  db: IDBDatabase,
  protectedIds?: ReadonlySet<string>,
): Promise<void> {
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const metas: { id: string; createdAt: number }[] = [];
      const cursorReq = store.openCursor();
      cursorReq.onsuccess = () => {
        const cursor = cursorReq.result;
        if (cursor) {
          const val = cursor.value as Partial<StoredHandwritingSnapshot> | undefined;
          if (val && typeof val.id === 'string') {
            metas.push({
              id: val.id,
              createdAt: typeof val.createdAt === 'number' ? val.createdAt : 0,
            });
          }
          cursor.continue();
          return;
        }
        if (metas.length <= MAX_STORED_HANDWRITING_MEMOS) return;
        const excess = metas.length - MAX_STORED_HANDWRITING_MEMOS;
        const unprotected = metas
          .filter((m) => !protectedIds?.has(m.id))
          .sort((a, b) => a.createdAt - b.createdAt);
        const protectedList = metas
          .filter((m) => Boolean(protectedIds?.has(m.id)))
          .sort((a, b) => a.createdAt - b.createdAt);
        const ordered = [...unprotected, ...protectedList];
        for (const item of ordered.slice(0, excess)) {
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

export async function saveHandwritingSnapshot(
  id: string,
  dataUrl: string,
  protectedIds?: ReadonlySet<string>,
): Promise<boolean> {
  if (!id || !dataUrl || !dataUrl.startsWith('data:image/')) return false;
  const record: StoredHandwritingSnapshot = {
    id,
    dataUrl,
    createdAt: Date.now(),
  };
  memoryFallbackCache.set(id, record);
  if (memoryFallbackCache.size > MAX_STORED_HANDWRITING_MEMOS) {
    const oldest = Array.from(memoryFallbackCache.values())
      .filter((m) => !protectedIds?.has(m.id))
      .sort((a, b) => a.createdAt - b.createdAt)[0];
    if (oldest) memoryFallbackCache.delete(oldest.id);
  }

  const db = await openHandwritingDb();
  if (!db) return true;
  try {
    const saved = await new Promise<boolean>((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(record);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
        tx.onabort = () => resolve(false);
      } catch {
        resolve(false);
      }
    });
    if (saved) {
      await pruneOldHandwritingSnapshots(db, protectedIds);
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

export async function loadHandwritingSnapshot(id: string): Promise<string | null> {
  if (!id) return null;
  const cached = memoryFallbackCache.get(id);
  if (cached) return cached.dataUrl;
  const db = await openHandwritingDb();
  if (!db) return null;
  try {
    return await new Promise<string | null>((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).get(id);
        req.onsuccess = () => {
          const row = req.result as StoredHandwritingSnapshot | undefined;
          if (row && typeof row.dataUrl === 'string' && row.dataUrl.startsWith('data:image/')) {
            memoryFallbackCache.set(id, row);
            resolve(row.dataUrl);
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

export async function deleteHandwritingSnapshot(id: string): Promise<void> {
  if (!id) return;
  memoryFallbackCache.delete(id);
  const db = await openHandwritingDb();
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

/**
 * Renders a crisp warm-paper Mi-zi-ge thumbnail PNG Data URL from the child's blind-write strokes
 * (plus a tiny reference character badge in the corner) so parents can inspect real handwriting.
 */
export function renderHandwritingSnapshotDataUrl(
  strokes: readonly (readonly { x: number; y: number }[])[],
  targetChar: string,
  sourceSize = 280,
  outSize = 240,
  strokeWidth = 10,
): string | null {
  if (typeof document === 'undefined' || strokes.length === 0) return null;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = outSize;
    canvas.height = outSize;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    // Warm cream paper card background
    ctx.fillStyle = '#FFFDF8';
    ctx.fillRect(0, 0, outSize, outSize);

    // Subtle warm border
    ctx.strokeStyle = '#E5DAC8';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, outSize - 4, outSize - 4);

    // Mi-zi-ge dashed guide lines
    ctx.save();
    ctx.strokeStyle = 'rgba(217, 119, 6, 0.28)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(outSize / 2, 0);
    ctx.lineTo(outSize / 2, outSize);
    ctx.moveTo(0, outSize / 2);
    ctx.lineTo(outSize, outSize / 2);
    ctx.moveTo(0, 0);
    ctx.lineTo(outSize, outSize);
    ctx.moveTo(outSize, 0);
    ctx.lineTo(0, outSize);
    ctx.stroke();
    ctx.restore();

    // Scale and draw child's strokes in Warm Cocoa Ink
    const scale = sourceSize > 0 ? outSize / sourceSize : 1;
    for (const pts of strokes) {
      if (pts.length === 0) continue;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = Math.max(4, strokeWidth * scale);
      ctx.strokeStyle = '#4A3426';
      ctx.beginPath();
      ctx.moveTo(pts[0].x * scale, pts[0].y * scale);
      if (pts.length === 1) {
        ctx.lineTo(pts[0].x * scale + 0.5, pts[0].y * scale + 0.5);
      } else {
        for (let i = 1; i < pts.length; i += 1) {
          ctx.lineTo(pts[i].x * scale, pts[i].y * scale);
        }
      }
      ctx.stroke();
      ctx.restore();
    }

    // Corner reference seal showing the target character
    if (targetChar) {
      ctx.save();
      ctx.fillStyle = 'rgba(254, 243, 199, 0.92)';
      ctx.strokeStyle = '#D97706';
      ctx.lineWidth = 1.5;
      ctx.fillRect(outSize - 40, outSize - 40, 32, 32);
      ctx.strokeRect(outSize - 40, outSize - 40, 32, 32);
      ctx.fillStyle = '#92400E';
      ctx.font = "bold 20px 'PingFang TC', 'Noto Sans TC', serif";
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(targetChar, outSize - 24, outSize - 23);
      ctx.restore();
    }

    return canvas.toDataURL('image/png');
  } catch {
    return null;
  }
}
