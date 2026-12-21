import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Eye,
  Heart,
  RotateCcw,
  Search,
  SplitSquareHorizontal,
  Upload,
  X,
} from 'lucide-react';
import type { Clip, MediaAsset, Project } from '../models/types';
import {
  FILTER_CATEGORIES,
  type FilterCategory,
  type FilterCompareMode,
  type FilterPreset,
  type FilterSortMode,
} from '../engine/filterTypes';
import {
  ORIGINAL_FILTER_PRESET,
  PUBLIC_FILTER_PRESETS,
  createFilterPresetFromCustomLut,
  getFilterPresetById,
} from '../engine/filterCatalog';
import {
  clampFilterIntensity,
  parseCubeLut,
  processFilterPixels,
  queryFilters,
} from '../engine/filterEngine';
import {
  loadCustomLuts,
  loadFavoriteFilterIds,
  loadRecentFilterIds,
  pushRecentFilterId,
  saveCustomLuts,
  toggleFavoriteFilterId,
  type StoredCustomLut,
} from '../engine/filterStorage';

interface FilterStudioSheetProps {
  project: Project;
  mediaMap: Map<string, MediaAsset>;
  selectedClip: Clip | null;
  compareMode: FilterCompareMode;
  onCompareModeChange: (mode: FilterCompareMode) => void;
  onUpdateClip: (clipId: string, patch: Partial<Clip>) => void;
  onUpdateProject: (patch: Partial<Project>) => void;
  onCustomLutsChange?: (presets: FilterPreset[]) => void;
  onNotify?: (message: string) => void;
}

type CategoryTab = 'All' | 'Favorites' | 'Recent' | FilterCategory;

const THUMB_W = 84;
const THUMB_H = 58;

/**
 * Generates a rich photographic sample source image (for when no clip image is decoded yet)
 * containing sky, warm skin/sunset tones, foliage greens, deep shadows, and bright highlights
 * so every filter's color grading difference is immediately visible.
 */
function paintDefaultSampleScene(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const sky = ctx.createLinearGradient(0, 0, w, h * 0.65);
  sky.addColorStop(0, '#1D4ED8');
  sky.addColorStop(0.45, '#60A5FA');
  sky.addColorStop(0.8, '#FDBA74');
  sky.addColorStop(1, '#F97316');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Sun highlight
  const sun = ctx.createRadialGradient(w * 0.72, h * 0.34, 2, w * 0.72, h * 0.34, w * 0.36);
  sun.addColorStop(0, '#FFFBEB');
  sun.addColorStop(0.3, 'rgba(253, 224, 71, 0.75)');
  sun.addColorStop(1, 'rgba(249, 115, 22, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, w, h);

  // Distant mountain silhouette
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.moveTo(0, h * 0.68);
  ctx.lineTo(w * 0.24, h * 0.42);
  ctx.lineTo(w * 0.48, h * 0.62);
  ctx.lineTo(w * 0.76, h * 0.46);
  ctx.lineTo(w, h * 0.64);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  // Foreground green foliage slope
  const ground = ctx.createLinearGradient(0, h * 0.58, 0, h);
  ground.addColorStop(0, '#15803D');
  ground.addColorStop(0.55, '#166534');
  ground.addColorStop(1, '#0F172A');
  ctx.fillStyle = ground;
  ctx.beginPath();
  ctx.moveTo(0, h * 0.7);
  ctx.quadraticCurveTo(w * 0.45, h * 0.55, w, h * 0.74);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  // Warm portrait-tone orb representing skin/midtones
  const skin = ctx.createRadialGradient(w * 0.3, h * 0.56, 2, w * 0.32, h * 0.58, h * 0.24);
  skin.addColorStop(0, '#FEE2E2');
  skin.addColorStop(0.45, '#F5B895');
  skin.addColorStop(1, '#9A3412');
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(w * 0.32, h * 0.58, h * 0.19, 0, Math.PI * 2);
  ctx.fill();
}

const FilterThumbnail: React.FC<{
  filter: FilterPreset;
  sourcePixels: Uint8ClampedArray | null;
}> = React.memo(({ filter, sourcePixels }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !sourcePixels) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const copy = new Uint8ClampedArray(sourcePixels);
    if (filter.id !== 'none') {
      processFilterPixels(copy, THUMB_W, THUMB_H, filter, 1, 7);
    }
    const img = new ImageData(copy, THUMB_W, THUMB_H);
    ctx.putImageData(img, 0, 0);
  }, [filter, sourcePixels]);

  return (
    <canvas
      ref={canvasRef}
      width={THUMB_W}
      height={THUMB_H}
      className="h-[52px] w-full rounded-lg bg-zinc-900 object-cover"
    />
  );
});

FilterThumbnail.displayName = 'FilterThumbnail';

export const FilterStudioSheet: React.FC<FilterStudioSheetProps> = ({
  project,
  mediaMap,
  selectedClip,
  compareMode,
  onCompareModeChange,
  onUpdateClip,
  onUpdateProject,
  onCustomLutsChange,
  onNotify,
}) => {
  const target =
    (selectedClip && (selectedClip.type === 'video' || selectedClip.type === 'photo' || selectedClip.type === 'overlay')
      ? selectedClip
      : null) ||
    project.clips.find((c) => c.type === 'video' || c.type === 'photo' || c.type === 'overlay') ||
    null;

  const [category, setCategory] = useState<CategoryTab>('Featured');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<FilterSortMode>('featured');
  const [favorites, setFavorites] = useState<string[]>(() => loadFavoriteFilterIds());
  const [recents, setRecents] = useState<string[]>(() => loadRecentFilterIds());
  const [storedLuts, setStoredLuts] = useState<StoredCustomLut[]>(() => loadCustomLuts());
  const [sourcePixels, setSourcePixels] = useState<Uint8ClampedArray | null>(null);
  const lutInputRef = useRef<HTMLInputElement | null>(null);

  const customLutPresets = useMemo(
    () => storedLuts.map((item) => createFilterPresetFromCustomLut(item.id, item.name, item.lut)),
    [storedLuts]
  );

  useEffect(() => {
    onCustomLutsChange?.(customLutPresets);
  }, [customLutPresets, onCustomLutsChange]);

  const allAvailablePresets = useMemo(
    () => [...customLutPresets, ...PUBLIC_FILTER_PRESETS],
    [customLutPresets]
  );

  const activeFilterId = target?.filterId ?? 'none';
  const activeIntensity = clampFilterIntensity(target?.filterIntensity ?? 1);
  const activePreset = useMemo(
    () => getFilterPresetById(activeFilterId, customLutPresets),
    [activeFilterId, customLutPresets]
  );

  // Capture a single reusable 84x58 source buffer for live filter preview thumbnails
  useEffect(() => {
    let cancelled = false;
    const capture = (drawFn: (ctx: CanvasRenderingContext2D) => void) => {
      if (cancelled) return;
      const off = document.createElement('canvas');
      off.width = THUMB_W;
      off.height = THUMB_H;
      const ctx = off.getContext('2d');
      if (!ctx) return;
      drawFn(ctx);
      try {
        const data = ctx.getImageData(0, 0, THUMB_W, THUMB_H).data;
        setSourcePixels(new Uint8ClampedArray(data));
      } catch {
        const fallback = document.createElement('canvas');
        fallback.width = THUMB_W;
        fallback.height = THUMB_H;
        const fCtx = fallback.getContext('2d');
        if (fCtx) {
          paintDefaultSampleScene(fCtx, THUMB_W, THUMB_H);
          setSourcePixels(new Uint8ClampedArray(fCtx.getImageData(0, 0, THUMB_W, THUMB_H).data));
        }
      }
    };

    const asset = target?.mediaId ? mediaMap.get(target.mediaId) : undefined;
    if (asset?.objectUrl && asset.kind === 'photo') {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        capture((ctx) => {
          const scale = Math.max(THUMB_W / img.width, THUMB_H / img.height);
          const dw = img.width * scale;
          const dh = img.height * scale;
          ctx.drawImage(img, (THUMB_W - dw) / 2, (THUMB_H - dh) / 2, dw, dh);
        });
      };
      img.onerror = () => capture((ctx) => paintDefaultSampleScene(ctx, THUMB_W, THUMB_H));
      img.src = asset.objectUrl;
      return () => {
        cancelled = true;
      };
    }

    if (asset?.objectUrl && asset.kind === 'video') {
      const vid = document.createElement('video');
      vid.src = asset.objectUrl;
      vid.muted = true;
      vid.playsInline = true;
      vid.currentTime = Math.min(0.5, target?.inPoint ?? 0);
      vid.onloadeddata = () => {
        capture((ctx) => {
          const vw = vid.videoWidth || THUMB_W;
          const vh = vid.videoHeight || THUMB_H;
          const scale = Math.max(THUMB_W / vw, THUMB_H / vh);
          const dw = vw * scale;
          const dh = vh * scale;
          ctx.drawImage(vid, (THUMB_W - dw) / 2, (THUMB_H - dh) / 2, dw, dh);
        });
      };
      vid.onerror = () => capture((ctx) => paintDefaultSampleScene(ctx, THUMB_W, THUMB_H));
      return () => {
        cancelled = true;
      };
    }

    capture((ctx) => paintDefaultSampleScene(ctx, THUMB_W, THUMB_H));
    return () => {
      cancelled = true;
    };
  }, [target?.mediaId, target?.inPoint, mediaMap]);

  const filteredList = useMemo(
    () =>
      queryFilters(allAvailablePresets, {
        category,
        search,
        sort,
        favorites,
        recents,
      }),
    [allAvailablePresets, category, search, sort, favorites, recents]
  );

  const favSet = useMemo(() => new Set(favorites), [favorites]);

  const handleApplyFilter = (preset: FilterPreset) => {
    if (!target) {
      onNotify?.(`Add a video or photo clip to apply "${preset.name}"`);
      return;
    }
    const nextIntensity =
      preset.id === 'none'
        ? 1
        : activeFilterId === 'none'
          ? 1
          : activeIntensity <= 0.01
            ? 1
            : activeIntensity;
    onUpdateClip(target.id, {
      filterId: preset.id,
      filterIntensity: nextIntensity,
    });
    if (preset.id !== 'none') {
      setRecents((prev) => pushRecentFilterId(prev, preset.id));
    }
  };

  const handleToggleFavorite = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setFavorites((prev) => toggleFavoriteFilterId(prev, id));
  };

  const handleImportCubeLut = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const baseName = file.name.replace(/\.cube$/i, '').slice(0, 28) || 'Custom LUT';
      const parsed = parseCubeLut(text, baseName);
      const item: StoredCustomLut = {
        id: `custom-lut-${Date.now().toString(36)}`,
        name: parsed.name || baseName,
        lut: parsed,
        createdAt: Date.now(),
      };
      const next = [item, ...storedLuts].slice(0, 12);
      setStoredLuts(next);
      saveCustomLuts(next);
      const preset = createFilterPresetFromCustomLut(item.id, item.name, item.lut);
      if (target) {
        onUpdateClip(target.id, { filterId: preset.id, filterIntensity: 1 });
        setRecents((prev) => pushRecentFilterId(prev, preset.id));
      }
      setCategory('Pro');
      onNotify?.(`Imported LUT "${item.name}" offline`);
    } catch (err) {
      onNotify?.(err instanceof Error ? err.message : 'Failed to parse .cube LUT file.');
    }
  };

  const handleApplyToAll = () => {
    if (!target) return;
    onUpdateProject({
      clips: project.clips.map((c) =>
        c.type === 'video' || c.type === 'photo'
          ? {
              ...c,
              filterId: target.filterId,
              filterIntensity: activeIntensity,
            }
          : c
      ),
    });
    onNotify?.(`Applied "${activePreset.name}" (${Math.round(activeIntensity * 100)}%) to all clips`);
  };

  const categoryTabs: Array<{ id: CategoryTab; label: string }> = [
    { id: 'All', label: `All (${allAvailablePresets.length})` },
    { id: 'Favorites', label: `★ ${favorites.length}` },
    { id: 'Recent', label: `Recent` },
    ...FILTER_CATEGORIES.map((c) => ({ id: c as CategoryTab, label: c })),
  ];

  const showOriginalCard =
    !search.trim() && (category === 'All' || category === 'Featured');

  return (
    <div className="flex flex-col gap-2.5 text-xs">
      {/* Intensity + Compare + Reset Bar */}
      <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-2.5 dark:border-zinc-800 dark:bg-[#09090B]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-zinc-900 dark:text-zinc-100">
              Strength
            </span>
            <span className="rounded-md bg-cyan-500/15 px-1.5 py-0.5 font-mono text-[11px] font-bold tabular-nums text-cyan-700 dark:text-cyan-300">
              {Math.round(activeIntensity * 100)}%
            </span>
          </div>
          <div className="flex items-center gap-1">
            {[
              { label: '0%', val: 0 },
              { label: '100%', val: 1 },
              { label: '200%', val: 2 },
            ].map((tick) => (
              <button
                key={tick.label}
                type="button"
                disabled={!target}
                onClick={() => target && onUpdateClip(target.id, { filterIntensity: tick.val })}
                className={`min-h-[24px] rounded-md border px-1.5 text-[10px] font-semibold tabular-nums transition-colors ${
                  Math.abs(activeIntensity - tick.val) < 0.02
                    ? 'border-cyan-500 bg-cyan-500/20 text-cyan-700 dark:text-cyan-300'
                    : 'border-zinc-200 text-zinc-600 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800'
                }`}
              >
                {tick.label}
              </button>
            ))}
          </div>
        </div>

        <input
          type="range"
          aria-label="Filter Strength"
          min={0}
          max={2}
          step={0.02}
          disabled={!target}
          value={activeIntensity}
          onChange={(e) =>
            target && onUpdateClip(target.id, { filterIntensity: Number(e.target.value) })
          }
          className="mt-2 w-full accent-cyan-500"
        />

        <div className="mt-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => onCompareModeChange(compareMode === 'split' ? 'off' : 'split')}
            className={`inline-flex min-h-[28px] shrink-0 items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-semibold transition-colors ${
              compareMode === 'split'
                ? 'border-cyan-500 bg-cyan-500/20 text-cyan-700 dark:text-cyan-300'
                : 'border-zinc-200 text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800'
            }`}
          >
            <SplitSquareHorizontal className="h-3 w-3" />
            <span>Split</span>
          </button>

          <button
            type="button"
            onClick={() => onCompareModeChange(compareMode === 'before' ? 'off' : 'before')}
            className={`inline-flex min-h-[28px] shrink-0 items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-semibold transition-colors ${
              compareMode === 'before'
                ? 'border-amber-500 bg-amber-500/20 text-amber-700 dark:text-amber-300'
                : 'border-zinc-200 text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800'
            }`}
          >
            <Eye className="h-3 w-3" />
            <span>{compareMode === 'before' ? 'Original' : 'Before/After'}</span>
          </button>

          <button
            type="button"
            disabled={!target || activeFilterId === 'none'}
            onClick={() => handleApplyFilter(ORIGINAL_FILTER_PRESET)}
            className="inline-flex min-h-[28px] shrink-0 items-center gap-1 rounded-lg border border-zinc-200 px-2 py-1 text-[10px] font-semibold text-zinc-700 hover:bg-zinc-100 disabled:opacity-40 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Reset</span>
          </button>

          <button
            type="button"
            disabled={!target}
            onClick={handleApplyToAll}
            className="inline-flex min-h-[28px] shrink-0 items-center rounded-lg border border-zinc-200 px-2 py-1 text-[10px] font-semibold text-zinc-700 hover:bg-zinc-100 disabled:opacity-40 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            Apply All
          </button>

          <input
            ref={lutInputRef}
            type="file"
            accept=".cube,text/plain"
            onChange={handleImportCubeLut}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => lutInputRef.current?.click()}
            className="ml-auto inline-flex min-h-[28px] shrink-0 items-center gap-1 rounded-lg border border-violet-500/40 bg-violet-500/10 px-2 py-1 text-[10px] font-semibold text-violet-700 hover:bg-violet-500/20 dark:text-violet-300"
          >
            <Upload className="h-3 w-3" />
            <span>.CUBE LUT</span>
          </button>
        </div>
      </div>

      {/* Search & Sort */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            aria-label="Search filters"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search filters (e.g. Oppenheimer, GR绿, 90s)..."
            className="h-9 w-full rounded-xl border border-zinc-200 bg-white pl-8 pr-8 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-cyan-500 focus:outline-none dark:border-zinc-800 dark:bg-[#09090B] dark:text-zinc-100"
          />
          {search && (
            <button
              type="button"
              aria-label="Clear filter search"
              onClick={() => setSearch('')}
              className="absolute right-2 top-1/2 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-800"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>

        <select
          aria-label="Sort filters"
          value={sort}
          onChange={(e) => setSort(e.target.value as FilterSortMode)}
          className="h-9 rounded-xl border border-zinc-200 bg-white px-2 text-[11px] font-semibold text-zinc-700 focus:border-cyan-500 focus:outline-none dark:border-zinc-800 dark:bg-[#09090B] dark:text-zinc-200"
        >
          <option value="featured">Featured</option>
          <option value="name-asc">Name A–Z</option>
          <option value="name-desc">Name Z–A</option>
          <option value="category">Category</option>
          <option value="favorites">Favorites</option>
          <option value="recent">Recent</option>
        </select>
      </div>

      {/* 20 Categories + All / Favorites / Recent */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
        {categoryTabs.map((tab) => {
          const isActive = category === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategory(tab.id)}
              className={`min-h-[30px] shrink-0 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                isActive
                  ? 'border-cyan-500 bg-cyan-500/20 text-cyan-700 dark:text-cyan-300'
                  : 'border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-[#09090B] dark:text-zinc-300 dark:hover:bg-zinc-800'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Active Filter Details */}
      {target && activeFilterId !== 'none' && (
        <div className="flex items-start justify-between gap-2 rounded-xl border border-cyan-500/30 bg-cyan-500/5 px-2.5 py-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="truncate font-semibold text-zinc-900 dark:text-zinc-50">
                {activePreset.name}
              </span>
              <span className="rounded bg-zinc-200 px-1 py-0.5 font-mono text-[9px] text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
                {activePreset.id}
              </span>
              {activePreset.era && (
                <span className="rounded bg-cyan-500/15 px-1 py-0.5 text-[9px] font-semibold text-cyan-700 dark:text-cyan-300">
                  {activePreset.era}
                </span>
              )}
            </div>
            <p className="mt-0.5 text-[10px] leading-snug text-zinc-600 dark:text-zinc-400">
              {activePreset.description}
            </p>
          </div>
          <button
            type="button"
            aria-label={favSet.has(activePreset.id) ? 'Remove from favorites' : 'Add to favorites'}
            onClick={(e) => handleToggleFavorite(e, activePreset.id)}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-zinc-200 hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
          >
            <Heart
              className={`h-3.5 w-3.5 ${
                favSet.has(activePreset.id)
                  ? 'fill-rose-500 text-rose-500'
                  : 'text-zinc-500 dark:text-zinc-400'
              }`}
            />
          </button>
        </div>
      )}

      {/* Filter Notice if no visual clip */}
      {!target && (
        <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] font-medium text-amber-800 dark:text-amber-300">
          Browse all {allAvailablePresets.length} filters below. Add or select a video/photo clip to apply one.
        </p>
      )}

      {/* Live Preview Thumbnail Grid */}
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5">
        {showOriginalCard && (
          <button
            type="button"
            onClick={() => handleApplyFilter(ORIGINAL_FILTER_PRESET)}
            className={`group flex flex-col overflow-hidden rounded-xl border p-1 text-left transition-colors ${
              activeFilterId === 'none'
                ? 'border-cyan-500 bg-cyan-500/10'
                : 'border-zinc-200 bg-white hover:border-zinc-400 dark:border-zinc-800 dark:bg-[#09090B]'
            }`}
          >
            <FilterThumbnail filter={ORIGINAL_FILTER_PRESET} sourcePixels={sourcePixels} />
            <span className="mt-1 truncate px-1 text-[11px] font-semibold text-zinc-900 dark:text-zinc-100">
              Original
            </span>
            <span className="truncate px-1 pb-0.5 text-[9px] text-zinc-500">None</span>
          </button>
        )}

        {filteredList.map((f) => {
          const isActive = activeFilterId === f.id;
          const isFav = favSet.has(f.id);
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => handleApplyFilter(f)}
              title={`${f.name} (${f.id}) — ${f.description}`}
              className={`group relative flex flex-col overflow-hidden rounded-xl border p-1 text-left transition-colors ${
                isActive
                  ? 'border-cyan-500 bg-cyan-500/10 ring-1 ring-cyan-500/40'
                  : 'border-zinc-200 bg-white hover:border-zinc-400 dark:border-zinc-800 dark:bg-[#09090B] dark:hover:border-zinc-600'
              }`}
            >
              <div className="relative w-full">
                <FilterThumbnail filter={f} sourcePixels={sourcePixels} />
                <span
                  role="button"
                  tabIndex={0}
                  aria-label={isFav ? `Unfavorite ${f.name}` : `Favorite ${f.name}`}
                  onClick={(e) => handleToggleFavorite(e, f.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleToggleFavorite(e as unknown as React.MouseEvent, f.id);
                    }
                  }}
                  className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/55 backdrop-blur-xs transition-colors hover:bg-black/75"
                >
                  <Heart
                    className={`h-2.5 w-2.5 ${
                      isFav ? 'fill-rose-500 text-rose-500' : 'text-white/85'
                    }`}
                  />
                </span>
                {f.isCustomLut && (
                  <span className="absolute bottom-1 left-1 rounded bg-violet-600/90 px-1 py-0.2 font-mono text-[8px] font-bold text-white">
                    LUT
                  </span>
                )}
              </div>
              <span className="mt-1 truncate px-1 text-[11px] font-semibold text-zinc-900 dark:text-zinc-100">
                {f.name}
              </span>
              <span className="truncate px-1 pb-0.5 text-[9px] text-zinc-500 dark:text-zinc-400">
                {f.primaryCategory}
              </span>
            </button>
          );
        })}
      </div>

      {filteredList.length === 0 && !showOriginalCard && (
        <div className="rounded-xl border border-dashed border-zinc-300 p-6 text-center text-[11px] text-zinc-500 dark:border-zinc-700 dark:text-zinc-400">
          {category === 'Favorites'
            ? 'Tap the heart icon on any filter to save it here.'
            : category === 'Recent'
              ? 'Applied filters will appear here automatically.'
              : 'No filters match your search.'}
        </div>
      )}
    </div>
  );
};
