import type {
  AppSettings,
  CustomFontAsset,
  CustomTextPreset,
  MediaAsset,
  Project,
} from '../models/types';
import { createSeedProjects } from './timelineEngine';

const PROJECTS_KEY = 'cutcraft_projects_v1';
const SETTINGS_KEY = 'cutcraft_settings_v1';
const TEXT_PRESETS_KEY = 'cutcraft_text_presets_v1';
const CUSTOM_FONTS_KEY = 'cutcraft_custom_fonts_v1';
const DB_NAME = 'CutCraftOfflineMediaDB';
const MEDIA_STORE = 'media_blobs';

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  language: 'en',
  hapticsEnabled: true,
  autoSaveDrafts: true,
  defaultResolution: '1080p',
  defaultFps: 30,
  adSettings: {
    adsEnabled: false,
    adsensePublisherId: '',
    adsenseBannerSlotId: '',
    adsenseExportSlotId: '',
    admobAppId: '',
    adsTestPreview: false,
  },
};

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      adSettings: {
        ...DEFAULT_SETTINGS.adSettings,
        ...(parsed.adSettings || {}),
      },
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore quota errors
  }
}

export function loadProjects(): Project[] {
  try {
    const raw = localStorage.getItem(PROJECTS_KEY);
    if (!raw) {
      const seeds = createSeedProjects();
      saveProjects(seeds);
      return seeds;
    }
    const parsed = JSON.parse(raw) as Project[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      const seeds = createSeedProjects();
      saveProjects(seeds);
      return seeds;
    }
    return parsed;
  } catch {
    return createSeedProjects();
  }
}

export function saveProjects(projects: Project[]): void {
  try {
    localStorage.setItem(PROJECTS_KEY, JSON.stringify(projects));
  } catch {
    // ignore storage errors
  }
}

export function loadCustomTextPresets(): CustomTextPreset[] {
  try {
    const raw = localStorage.getItem(TEXT_PRESETS_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as CustomTextPreset[];
  } catch {
    return [];
  }
}

export function saveCustomTextPresets(presets: CustomTextPreset[]): void {
  try {
    localStorage.setItem(TEXT_PRESETS_KEY, JSON.stringify(presets));
  } catch {
    // ignore
  }
}

export function loadCustomFonts(): CustomFontAsset[] {
  try {
    const raw = localStorage.getItem(CUSTOM_FONTS_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as CustomFontAsset[];
  } catch {
    return [];
  }
}

export function saveCustomFonts(fonts: CustomFontAsset[]): void {
  try {
    localStorage.setItem(CUSTOM_FONTS_KEY, JSON.stringify(fonts));
  } catch {
    // ignore
  }
}

function openMediaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(MEDIA_STORE)) {
        db.createObjectStore(MEDIA_STORE, { keyPath: 'id' });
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
