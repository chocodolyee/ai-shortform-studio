// CHALKIP v2.14 — IndexedDB Media & MiriCanvas-Style Workspace + Persistent Local Account Engine
// Preserves full binary Blobs (MP4 videos & high-res photos) across page reloads (F5) and browser restarts,
// and dual-persists user account profile + PRO license key so version updates never lose user state.

const DB_NAME = 'chalkip_workspace_db_v1';
const DB_VERSION = 1;
const ACCOUNT_LS_KEY = 'chalkip_account_profile_v1';

let dbPromise = null;

function openWorkspaceDb() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB 미지원 환경'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('media')) {
        db.createObjectStore('media', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('projects')) {
        const store = db.createObjectStore('projects', { keyPath: 'id' });
        store.createIndex('savedAt', 'savedAt', { unique: false });
      }
      if (!db.objectStoreNames.contains('account')) {
        db.createObjectStore('account', { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => {
      dbPromise = null;
      reject(req.error || new Error('IndexedDB 열기 실패'));
    };
  });
  return dbPromise;
}

function runTx(storeName, mode, fn) {
  return openWorkspaceDb().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, mode);
        const store = tx.objectStore(storeName);
        let reqResult;
        try {
          reqResult = fn(store, tx);
        } catch (err) {
          reject(err);
          return;
        }
        tx.oncomplete = () => resolve(reqResult?.result !== undefined ? reqResult.result : reqResult);
        tx.onerror = () => reject(tx.error || new Error(`IndexedDB 트랜잭션 오류 (${storeName})`));
      })
  );
}

/**
 * Converts a data: URL to a binary Blob so high-res images are stored cleanly in IndexedDB.
 */
export function dataUrlToBlob(dataUrl) {
  const str = String(dataUrl || '');
  if (!str.startsWith('data:')) return null;
  const commaIdx = str.indexOf(',');
  if (commaIdx === -1) return null;
  const meta = str.slice(0, commaIdx);
  const b64 = str.slice(commaIdx + 1);
  const mimeMatch = meta.match(/data:([^;]+)/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
  try {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new Blob([bytes], { type: mime });
  } catch {
    return null;
  }
}

export async function putMediaBlob(assetId, blobOrFile, name = '', mimeType = '') {
  if (!assetId || !blobOrFile) return false;
  try {
    const mime = mimeType || blobOrFile.type || 'application/octet-stream';
    await runTx('media', 'readwrite', (store) =>
      store.put({
        id: String(assetId),
        name: String(name || blobOrFile.name || assetId),
        mimeType: mime,
        size: Number(blobOrFile.size || 0),
        blob: blobOrFile,
        updatedAt: Date.now(),
      })
    );
    return true;
  } catch (err) {
    console.warn('IndexedDB putMediaBlob warning:', err);
    return false;
  }
}

export async function getMediaBlobRecord(assetId) {
  if (!assetId) return null;
  try {
    return await runTx('media', 'readonly', (store) => store.get(String(assetId)));
  } catch {
    return null;
  }
}

export async function saveWorkspaceProjectRecord(record) {
  if (!record || !record.id) return false;
  try {
    await runTx('projects', 'readwrite', (store) =>
      store.put({
        ...record,
        savedAt: record.savedAt || Date.now(),
      })
    );
    return true;
  } catch (err) {
    console.warn('IndexedDB saveWorkspaceProjectRecord warning:', err);
    return false;
  }
}

export async function getWorkspaceProjectRecord(projectId) {
  if (!projectId) return null;
  try {
    return await runTx('projects', 'readonly', (store) => store.get(String(projectId)));
  } catch {
    return null;
  }
}

export async function listWorkspaceProjects() {
  try {
    const all = await runTx('projects', 'readonly', (store) => store.getAll());
    return (Array.isArray(all) ? all : []).sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));
  } catch {
    return [];
  }
}

export async function deleteWorkspaceProjectRecord(projectId) {
  if (!projectId) return false;
  try {
    await runTx('projects', 'readwrite', (store) => store.delete(String(projectId)));
    return true;
  } catch {
    return false;
  }
}

/**
 * Account Profile Persistence (localStorage + IndexedDB dual storage).
 * Keeps nickname, email/ID, license key, brand defaults, and saved ending CTA phrases safe across updates.
 */
export function loadLocalAccountSync() {
  const fallback = {
    id: 'owner_profile',
    nickname: '',
    accountId: '',
    brandName: '',
    igHandle: '',
    licenseKey: '',
    autoRestoreOnLoad: false,
    endingPresets: [
      '저장해 두고 필요할 때 바로 꺼내 보세요 📌',
      '프로필 링크에서 지금 바로 확인하세요 👉',
      '평생 간직할 우리의 소중한 기록 ✨',
      '도움이 되셨다면 좋아요·팔로우 꾹 눌러주세요 ❤️',
    ],
    updatedAt: 0,
  };
  try {
    const raw = localStorage.getItem(ACCOUNT_LS_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return {
      ...fallback,
      ...parsed,
      endingPresets: Array.isArray(parsed?.endingPresets) && parsed.endingPresets.length
        ? parsed.endingPresets
        : fallback.endingPresets,
    };
  } catch {
    return fallback;
  }
}

export async function loadAccountProfileFromDb() {
  const local = loadLocalAccountSync();
  try {
    const idbRec = await runTx('account', 'readonly', (store) => store.get('owner_profile'));
    if (idbRec && (idbRec.updatedAt || 0) >= (local.updatedAt || 0)) {
      const merged = {
        ...local,
        ...idbRec,
        licenseKey: idbRec.licenseKey || local.licenseKey || '',
        endingPresets:
          Array.isArray(idbRec.endingPresets) && idbRec.endingPresets.length
            ? idbRec.endingPresets
            : local.endingPresets,
      };
      try {
        localStorage.setItem(ACCOUNT_LS_KEY, JSON.stringify(merged));
      } catch {}
      return merged;
    }
    if (local.updatedAt > 0) {
      await runTx('account', 'readwrite', (store) => store.put(local)).catch(() => {});
    }
    return local;
  } catch {
    return local;
  }
}

export async function saveAccountProfile(patch = {}) {
  const cur = loadLocalAccountSync();
  const next = {
    ...cur,
    ...patch,
    id: 'owner_profile',
    updatedAt: Date.now(),
  };
  try {
    localStorage.setItem(ACCOUNT_LS_KEY, JSON.stringify(next));
  } catch {}
  try {
    await runTx('account', 'readwrite', (store) => store.put(next));
  } catch {}
  return next;
}
