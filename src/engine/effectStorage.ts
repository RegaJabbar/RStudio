import type { EffectParams, EffectPreviewQuality } from './effectTypes';

const FAV_KEY = 'rstudio_fx_favorites_v1';
const RECENT_KEY = 'rstudio_fx_recents_v1';
const QUALITY_KEY = 'rstudio_fx_preview_quality_v1';
const MAX_RECENTS = 24;

function safeGet(k: string): string | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage.getItem(k) : null;
  } catch {
    return null;
  }
}

function safeSet(k: string, v: string): void {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(k, v);
  } catch {
    // ignore quota errors
  }
}

export function loadFavoriteEffectIds(): string[] {
  try {
    const raw = safeGet(FAV_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function toggleFavoriteEffectId(current: string[], id: string): string[] {
  const set = new Set(current);
  if (set.has(id)) set.delete(id);
  else set.add(id);
  const next = Array.from(set);
  safeSet(FAV_KEY, JSON.stringify(next));
  return next;
}

export function loadRecentEffectIds(): string[] {
  try {
    const raw = safeGet(RECENT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function pushRecentEffectId(current: string[], id: string): string[] {
  const next = [id, ...current.filter((x) => x !== id)].slice(0, MAX_RECENTS);
  safeSet(RECENT_KEY, JSON.stringify(next));
  return next;
}

export function loadEffectPreviewQuality(): EffectPreviewQuality {
  const raw = safeGet(QUALITY_KEY);
  if (raw === 'high' || raw === 'balanced' || raw === 'fast') return raw;
  return 'balanced';
}

export function saveEffectPreviewQuality(q: EffectPreviewQuality): void {
  safeSet(QUALITY_KEY, q);
}

export interface EffectClipboardPayload {
  effectKind: string;
  effectIntensity: number;
  effectParams?: Partial<EffectParams>;
  effectSection?: 'video' | 'body' | 'photo' | 'ai';
  name: string;
  duration: number;
}

let inMemoryClipboard: EffectClipboardPayload | null = null;

export function copyEffectToClipboard(payload: EffectClipboardPayload): void {
  inMemoryClipboard = { ...payload, effectParams: payload.effectParams ? { ...payload.effectParams } : undefined };
}

export function readEffectClipboard(): EffectClipboardPayload | null {
  return inMemoryClipboard ? { ...inMemoryClipboard } : null;
}
