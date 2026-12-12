import type {
  AppSettings,
  CustomFontAsset,
  CustomTextPreset,
  MediaAsset,
  Project,
} from '../models/types';
import { readNativeAppState, writeNativeAppState } from '../ai/nativeBridge';
import { createSeedProjects } from './timelineEngine';

const PROJECTS_KEY = 'cutcraft_projects_v1';
const DELETED_PROJECTS_KEY = 'cutcraft_deleted_project_ids_v1';
const SEEDED_KEY = 'cutcraft_projects_seeded_v1';
const PROJECTS_STATE_META_KEY = 'cutcraft_projects_meta_v1';
const NATIVE_STATE_KEY = 'projects_state_v1';

const SETTINGS_KEY = 'cutcraft_settings_v1';
const TEXT_PRESETS_KEY = 'cutcraft_text_presets_v1';
const CUSTOM_FONTS_KEY = 'cutcraft_custom_fonts_v1';

const DB_NAME = 'CutCraftOfflineMediaDB';
const DB_VERSION = 2;
const MEDIA_STORE = 'media_blobs';
const APP_STATE_STORE = 'app_state';

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  language: 'en',
  hapticsEnabled: true,
  autoSaveDrafts: true,
  defaultResolution: '1080p',
  defaultFps: 30,
};

interface PersistedProjectsEnvelope {
  projects: Project[];
  deletedIds: string[];
  seeded: boolean;
  updatedAt: number;
}

function safeLocalGet(key: string): string | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeLocalSet(key: string, value: string): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(key, value);
  } catch {
    // ignore quota errors; IndexedDB + native file still persist full state
  }
}

export function loadDeletedProjectIds(): string[] {
  try {
    const raw = safeLocalGet(DELETED_PROJECTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function saveDeletedProjectIdsLocal(ids: Iterable<string>): void {
  const unique = Array.from(new Set(ids));
  safeLocalSet(DELETED_PROJECTS_KEY, JSON.stringify(unique));
}

function loadStateMetaUpdatedAt(): number {
  try {
    const raw = safeLocalGet(PROJECTS_STATE_META_KEY);
    if (!raw) return 0;
    const parsed = JSON.parse(raw) as { updatedAt?: number };
    return typeof parsed?.updatedAt === 'number' ? parsed.updatedAt : 0;
  } catch {
    return 0;
  }
}

function saveStateMetaUpdatedAt(updatedAt: number): void {
  safeLocalSet(PROJECTS_STATE_META_KEY, JSON.stringify({ updatedAt }));
}

export function collectReferencedMediaIds(projects: Project[]): Set<string> {
  const ids = new Set<string>();
  for (const project of projects) {
    for (const clip of project.clips) {
      if (clip.mediaId) {
        ids.add(clip.mediaId);
      }
    }
  }
  return ids;
}

export function getOrphanMediaAssetIds(
  projects: Project[],
  storedIds: Iterable<string>
): string[] {
  const referenced = collectReferencedMediaIds(projects);
  const orphans: string[] = [];
  for (const id of storedIds) {
    if (!referenced.has(id)) {
      orphans.push(id);
    }
  }
  return orphans;
}

export function filterDeletedProjects(
  projects: Project[],
  deletedIds: Iterable<string>
): Project[] {
  const deletedSet = new Set(deletedIds);
  if (deletedSet.size === 0) return projects;
  return projects.filter((p) => !deletedSet.has(p.id));
}

export function loadSettings(): AppSettings {
  try {
    const raw = safeLocalGet(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  safeLocalSet(SETTINGS_KEY, JSON.stringify(settings));
}

export function loadProjects(): Project[] {
  try {
    const deletedIds = loadDeletedProjectIds();
    const raw = safeLocalGet(PROJECTS_KEY);
    const alreadySeeded = safeLocalGet(SEEDED_KEY) === '1' || deletedIds.length > 0;

    if (raw === null) {
      if (alreadySeeded) {
        return [];
      }
      const seeds = createSeedProjects();
      safeLocalSet(SEEDED_KEY, '1');
      safeLocalSet(PROJECTS_KEY, JSON.stringify(seeds));
      saveStateMetaUpdatedAt(Date.now());
      return seeds;
    }

    const parsed = JSON.parse(raw) as Project[];
    if (!Array.isArray(parsed)) {
      if (alreadySeeded) return [];
      const seeds = createSeedProjects();
      safeLocalSet(SEEDED_KEY, '1');
      safeLocalSet(PROJECTS_KEY, JSON.stringify(seeds));
      saveStateMetaUpdatedAt(Date.now());
      return seeds;
    }

    safeLocalSet(SEEDED_KEY, '1');
    return filterDeletedProjects(parsed, deletedIds);
  } catch {
    return [];
  }
}

function buildEnvelope(
  projects: Project[],
  deletedIds: string[],
  updatedAt = Date.now()
): PersistedProjectsEnvelope {
  const cleanDeleted = Array.from(new Set(deletedIds));
  return {
    projects: filterDeletedProjects(projects, cleanDeleted),
    deletedIds: cleanDeleted,
    seeded: true,
    updatedAt,
  };
}

function writeEnvelopeLocal(env: PersistedProjectsEnvelope): void {
  safeLocalSet(SEEDED_KEY, '1');
  saveDeletedProjectIdsLocal(env.deletedIds);
  saveStateMetaUpdatedAt(env.updatedAt);
  safeLocalSet(PROJECTS_KEY, JSON.stringify(env.projects));
}

async function writeEnvelopeIndexedDb(env: PersistedProjectsEnvelope): Promise<void> {
  try {
    const db = await openMediaDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(APP_STATE_STORE, 'readwrite');
      const store = tx.objectStore(APP_STATE_STORE);
      store.put({ key: NATIVE_STATE_KEY, value: env });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore if IndexedDB unavailable
  }
}

async function readEnvelopeIndexedDb(): Promise<PersistedProjectsEnvelope | null> {
  try {
    const db = await openMediaDb();
    return await new Promise<PersistedProjectsEnvelope | null>((resolve, reject) => {
      const tx = db.transaction(APP_STATE_STORE, 'readonly');
      const store = tx.objectStore(APP_STATE_STORE);
      const req = store.get(NATIVE_STATE_KEY);
      req.onsuccess = () => {
        const rec = req.result as { key: string; value?: PersistedProjectsEnvelope } | undefined;
        resolve(rec?.value ?? null);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

let storageQueue: Promise<unknown> = Promise.resolve();

function enqueueStorageTask<T>(task: () => Promise<T>): Promise<T> {
  const next = storageQueue.then(task, task);
  storageQueue = next.catch(() => undefined);
  return next;
}

async function persistEnvelopeAllStores(env: PersistedProjectsEnvelope): Promise<void> {
  writeEnvelopeLocal(env);
  await Promise.all([
    writeEnvelopeIndexedDb(env),
    writeNativeAppState(NATIVE_STATE_KEY, JSON.stringify(env)),
  ]);
}

export function saveProjects(projects: Project[]): void {
  const deletedIds = loadDeletedProjectIds();
  const env = buildEnvelope(projects, deletedIds, Date.now());
  writeEnvelopeLocal(env);
  void enqueueStorageTask(async () => {
    const latestDeleted = Array.from(new Set([...env.deletedIds, ...loadDeletedProjectIds()]));
    const cleanEnv = buildEnvelope(env.projects, latestDeleted, env.updatedAt);
    await persistEnvelopeAllStores(cleanEnv);
  });
}

export async function deleteProjectAndCleanupStorage(
  deletedProjectId: string,
  remainingProjects: Project[]
): Promise<void> {
  const immediateDeletedIds = Array.from(new Set([...loadDeletedProjectIds(), deletedProjectId]));
  const immediateEnv = buildEnvelope(remainingProjects, immediateDeletedIds, Date.now());
  writeEnvelopeLocal(immediateEnv);

  return enqueueStorageTask(async () => {
    const latestDeleted = Array.from(
      new Set([...immediateEnv.deletedIds, ...loadDeletedProjectIds()])
    );
    const cleanEnv = buildEnvelope(immediateEnv.projects, latestDeleted, immediateEnv.updatedAt);
    await persistEnvelopeAllStores(cleanEnv);
    await pruneOrphanMediaAssets(cleanEnv.projects);
  });
}

export async function hydrateAuthoritativeProjectsState(): Promise<Project[] | null> {
  return enqueueStorageTask(async () => {
    const localDeleted = loadDeletedProjectIds();
    const localProjectsRaw = safeLocalGet(PROJECTS_KEY);
    let localProjects: Project[] = [];
    if (localProjectsRaw) {
      try {
        const parsed = JSON.parse(localProjectsRaw);
        if (Array.isArray(parsed)) localProjects = parsed;
      } catch {
        localProjects = [];
      }
    }
    const localEnv: PersistedProjectsEnvelope | null =
      localProjectsRaw !== null || localDeleted.length > 0 || safeLocalGet(SEEDED_KEY) === '1'
        ? {
            projects: localProjects,
            deletedIds: localDeleted,
            seeded: true,
            updatedAt: loadStateMetaUpdatedAt(),
          }
        : null;

    const [idbEnv, nativeRaw] = await Promise.all([
      readEnvelopeIndexedDb(),
      readNativeAppState(NATIVE_STATE_KEY),
    ]);

    let nativeEnv: PersistedProjectsEnvelope | null = null;
    if (nativeRaw) {
      try {
        const parsed = JSON.parse(nativeRaw) as PersistedProjectsEnvelope;
        if (parsed && Array.isArray(parsed.projects)) {
          nativeEnv = parsed;
        }
      } catch {
        nativeEnv = null;
      }
    }

    const candidates = [nativeEnv, idbEnv, localEnv].filter(
      (c): c is PersistedProjectsEnvelope => Boolean(c)
    );
    if (candidates.length === 0) return null;

    // Union tombstones across ALL storage layers plus any tombstones added during async reads
    const allDeleted = new Set<string>(loadDeletedProjectIds());
    for (const c of candidates) {
      for (const id of c.deletedIds ?? []) {
        allDeleted.add(id);
      }
    }

    // Pick the candidate with the newest authoritative write timestamp
    const best = candidates.reduce((acc, cur) =>
      (cur.updatedAt || 0) >= (acc.updatedAt || 0) ? cur : acc
    );

    const mergedProjects = filterDeletedProjects(best.projects, allDeleted);
    const finalEnv = buildEnvelope(
      mergedProjects,
      Array.from(allDeleted),
      best.updatedAt || Date.now()
    );

    await persistEnvelopeAllStores(finalEnv);
    await pruneOrphanMediaAssets(finalEnv.projects);
    return finalEnv.projects;
  });
}

export function loadCustomTextPresets(): CustomTextPreset[] {
  try {
    const raw = safeLocalGet(TEXT_PRESETS_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as CustomTextPreset[];
  } catch {
    return [];
  }
}

export function saveCustomTextPresets(presets: CustomTextPreset[]): void {
  safeLocalSet(TEXT_PRESETS_KEY, JSON.stringify(presets));
}

export function loadCustomFonts(): CustomFontAsset[] {
  try {
    const raw = safeLocalGet(CUSTOM_FONTS_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as CustomFontAsset[];
  } catch {
    return [];
  }
}

export function saveCustomFonts(fonts: CustomFontAsset[]): void {
  safeLocalSet(CUSTOM_FONTS_KEY, JSON.stringify(fonts));
}

function openMediaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(MEDIA_STORE)) {
        db.createObjectStore(MEDIA_STORE, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(APP_STATE_STORE)) {
        db.createObjectStore(APP_STATE_STORE, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function storeMediaAsset(asset: MediaAsset): Promise<void> {
  try {
    const db = await openMediaDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(MEDIA_STORE, 'readwrite');
      const store = tx.objectStore(MEDIA_STORE);
      const { objectUrl: _omit, ...storable } = asset;
      store.put(storable);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // memory-only fallback if IndexedDB unavailable
  }
}

export async function loadAllMediaAssets(): Promise<MediaAsset[]> {
  try {
    const db = await openMediaDb();
    return await new Promise<MediaAsset[]>((resolve, reject) => {
      const tx = db.transaction(MEDIA_STORE, 'readonly');
      const store = tx.objectStore(MEDIA_STORE);
      const req = store.getAll();
      req.onsuccess = () => {
        const items = (req.result as MediaAsset[]).map((item) => ({
          ...item,
          objectUrl: item.blob ? URL.createObjectURL(item.blob) : undefined,
        }));
        resolve(items);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function deleteMediaAssets(assetIds: string[]): Promise<void> {
  if (assetIds.length === 0) return;
  try {
    const db = await openMediaDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(MEDIA_STORE, 'readwrite');
      const store = tx.objectStore(MEDIA_STORE);
      for (const id of assetIds) {
        store.delete(id);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
}

export async function pruneOrphanMediaAssets(activeProjects: Project[]): Promise<string[]> {
  try {
    const db = await openMediaDb();
    const keys = await new Promise<string[]>((resolve, reject) => {
      const tx = db.transaction(MEDIA_STORE, 'readonly');
      const store = tx.objectStore(MEDIA_STORE);
      const req = store.getAllKeys();
      req.onsuccess = () => resolve((req.result as IDBValidKey[]).map((k) => String(k)));
      req.onerror = () => reject(req.error);
    });

    if (activeProjects.length === 0) {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(MEDIA_STORE, 'readwrite');
        tx.objectStore(MEDIA_STORE).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      return keys;
    }

    const orphans = getOrphanMediaAssetIds(activeProjects, keys);
    if (orphans.length > 0) {
      await deleteMediaAssets(orphans);
    }
    return orphans;
  } catch {
    return [];
  }
}

export function triggerHapticTick(enabled: boolean): void {
  if (!enabled) return;
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(8);
    } catch {
      // ignore
    }
  }
}
