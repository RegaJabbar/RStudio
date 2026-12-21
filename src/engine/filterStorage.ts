import type { FilterLut3D } from './filterTypes';

const FAVORITES_KEY = 'rstudio_filter_favorites_v1';
const RECENTS_KEY = 'rstudio_filter_recents_v1';
const CUSTOM_LUTS_KEY = 'rstudio_filter_custom_luts_v1';
const MAX_RECENTS = 20;

function safeGet(key: string): string | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(key: string, value: string): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(key, value);
  } catch {
    // ignore storage quota errors
  }
}

export function loadFavoriteFilterIds(): string[] {
  try {
    const raw = safeGet(FAVORITES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function saveFavoriteFilterIds(ids: string[]): void {
  safeSet(FAVORITES_KEY, JSON.stringify(Array.from(new Set(ids))));
}

export function toggleFavoriteFilterId(current: string[], id: string): string[] {
  if (!id || id === 'none') return current;
  const set = new Set(current);
  if (set.has(id)) set.delete(id);
  else set.add(id);
  const next = Array.from(set);
  saveFavoriteFilterIds(next);
  return next;
}

export function loadRecentFilterIds(): string[] {
  try {
    const raw = safeGet(RECENTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function pushRecentFilterId(current: string[], id: string): string[] {
  if (!id || id === 'none') return current;
  const next = [id, ...current.filter((x) => x !== id)].slice(0, MAX_RECENTS);
  safeSet(RECENTS_KEY, JSON.stringify(next));
  return next;
}

export interface StoredCustomLut {
  id: string;
  name: string;
  lut: FilterLut3D;
  createdAt: number;
}

export function loadCustomLuts(): StoredCustomLut[] {
  try {
    const raw = safeGet(CUSTOM_LUTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is StoredCustomLut =>
        Boolean(item) &&
        typeof item.id === 'string' &&
        typeof item.name === 'string' &&
        Boolean(item.lut) &&
        Array.isArray(item.lut.data) &&
        typeof item.lut.size === 'number'
    );
  } catch {
    return [];
  }
}

export function saveCustomLuts(luts: StoredCustomLut[]): void {
  safeSet(CUSTOM_LUTS_KEY, JSON.stringify(luts.slice(0, 12)));
}
