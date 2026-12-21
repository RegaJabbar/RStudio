import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Clipboard,
  Copy,
  Diamond,
  Eye,
  EyeOff,
  Flame,
  Heart,
  Layers,
  RotateCcw,
  Search,
  Sparkles,
  SplitSquareHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import type { BlendMode, Clip, MediaAsset, Project } from '../models/types';
import { createDefaultClip } from '../engine/timelineEngine';
import {
  EFFECT_DATABASE,
  getCategoriesForSection,
  getEffectCountBySection,
  getEffectDefinition,
  queryEffects,
} from '../engine/effectCatalog';
import {
  createDefaultEffectParams,
  type EffectControlKey,
  type EffectDefinition,
  type EffectParams,
  type EffectPreviewQuality,
  type EffectSection,
} from '../engine/effectTypes';
import { applyEffectToFrame, resolveEffectParamsAtTime } from '../engine/effectsEngine';
import {
  copyEffectToClipboard,
  loadFavoriteEffectIds,
  loadRecentEffectIds,
  pushRecentEffectId,
  readEffectClipboard,
  saveEffectPreviewQuality,
  toggleFavoriteEffectId,
} from '../engine/effectStorage';

export type EffectCompareMode = 'off' | 'split' | 'before';

interface EffectsStudioSheetProps {
  project: Project;
  mediaMap: Map<string, MediaAsset>;
  selectedClip: Clip | null;
  playhead: number;
  compareMode: EffectCompareMode;
  onCompareModeChange: (mode: EffectCompareMode) => void;
  previewQuality: EffectPreviewQuality;
  onPreviewQualityChange: (q: EffectPreviewQuality) => void;
  onSelectClip: (clipId: string) => void;
  onAddClips: (clips: Clip[]) => void;
  onUpdateClip: (clipId: string, patch: Partial<Clip>) => void;
  onDeleteClip?: (clipId: string) => void;
  onNotify?: (message: string) => void;
}

type StudioTab = EffectSection | 'stack';

const THUMB_W = 88;
const THUMB_H = 56;
const BLEND_MODES: BlendMode[] = ['normal', 'screen', 'multiply', 'overlay', 'add', 'soft-light'];

function paintDefaultFxSample(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const sky = ctx.createLinearGradient(0, 0, w, h * 0.7);
  sky.addColorStop(0, '#0F172A');
  sky.addColorStop(0.45, '#1D4ED8');
  sky.addColorStop(0.85, '#FB923C');
  sky.addColorStop(1, '#FDE047');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Distant peak
  ctx.fillStyle = '#1E293B';
  ctx.beginPath();
  ctx.moveTo(0, h * 0.75);
  ctx.lineTo(w * 0.25, h * 0.44);
  ctx.lineTo(w * 0.56, h * 0.65);
  ctx.lineTo(w * 0.82, h * 0.38);
  ctx.lineTo(w, h * 0.62);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  // Foreground emerald slope
  ctx.fillStyle = '#14532D';
  ctx.beginPath();
  ctx.moveTo(0, h * 0.78);
  ctx.quadraticCurveTo(w * 0.5, h * 0.6, w, h * 0.8);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  // Stylized subject silhouette + warm rim (helps body/stroke/portrait/warp effects pop!)
  const cx = w * 0.5;
  const grad = ctx.createRadialGradient(cx, h * 0.44, 2, cx, h * 0.48, h * 0.32);
  grad.addColorStop(0, '#FEF3C7');
  grad.addColorStop(0.45, '#F5B895');
  grad.addColorStop(1, '#7C2D12');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, h * 0.38, h * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#E2E8F0';
  ctx.beginPath();
  ctx.ellipse(cx, h * 0.74, w * 0.16, h * 0.24, 0, Math.PI, Math.PI * 2);
  ctx.fill();
}

const EffectThumb: React.FC<{
  def: EffectDefinition;
  baseCanvas: HTMLCanvasElement | null;
}> = React.memo(({ def, baseCanvas }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !baseCanvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    ctx.clearRect(0, 0, THUMB_W, THUMB_H);
    ctx.drawImage(baseCanvas, 0, 0, THUMB_W, THUMB_H);
    if (def.availability !== 'requires-model') {
      applyEffectToFrame(ctx, def.id, 0.45, 3.0, THUMB_W, THUMB_H, Math.min(1.15, def.defaultIntensity || 1), {
        previewQuality: 'fast',
        suppressModelBadge: true,
      });
    }
  }, [def, baseCanvas]);

  return (
    <canvas
      ref={ref}
      width={THUMB_W}
      height={THUMB_H}
      className="h-[48px] w-full rounded-lg bg-zinc-900 object-cover"
    />
  );
});
EffectThumb.displayName = 'EffectThumb';

interface SliderRowProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (v: number) => void;
}

const SliderRow: React.FC<SliderRowProps> = ({ label, value, min, max, step = 1, unit = '', onChange }) => (
  <label className="flex flex-col gap-0.5 text-[10px]">
    <div className="flex items-center justify-between text-zinc-500 dark:text-zinc-400">
      <span className="font-semibold">{label}</span>
      <span className="font-mono text-zinc-800 dark:text-zinc-200">
        {Number.isInteger(step) ? Math.round(value) : value.toFixed(1)}
        {unit}
      </span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="h-1.5 w-full cursor-pointer accent-cyan-500"
    />
  </label>
);

export const EffectsStudioSheet: React.FC<EffectsStudioSheetProps> = ({
  project,
  mediaMap,
  selectedClip,
  playhead,
  compareMode,
  onCompareModeChange,
  previewQuality,
  onPreviewQualityChange,
  onSelectClip,
  onAddClips,
  onUpdateClip,
  onDeleteClip,
  onNotify,
}) => {
  const [tab, setTab] = useState<StudioTab>('video');
  const [category, setCategory] = useState<string>('All');
  const [query, setQuery] = useState('');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [recentOnly, setRecentOnly] = useState(false);
  const [trendingOnly, setTrendingOnly] = useState(false);
  const [tier, setTier] = useState<'all' | 'free' | 'pro'>('all');
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => loadFavoriteEffectIds());
  const [recentIds, setRecentIds] = useState<string[]>(() => loadRecentEffectIds());
  const [clipboardReady, setClipboardReady] = useState<boolean>(() => Boolean(readEffectClipboard()));
  const [baseCanvas, setBaseCanvas] = useState<HTMLCanvasElement | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);

  const effectClips = useMemo(
    () =>
      project.clips
        .filter((c) => c.type === 'effect')
        .sort((a, b) => (a.effectOrder ?? 0) - (b.effectOrder ?? 0) || a.startTime - b.startTime),
    [project.clips],
  );

  const activeEffectClip = selectedClip && selectedClip.type === 'effect' ? selectedClip : null;
  const activeEffectDef = activeEffectClip ? getEffectDefinition(activeEffectClip.effectKind) : undefined;

  const projectTotalDuration = useMemo(() => {
    const mediaEnd = project.clips
      .filter((c) => c.type !== 'effect')
      .reduce((m, c) => Math.max(m, c.startTime + c.duration), 0);
    return Math.max(3, mediaEnd || 5);
  }, [project.clips]);

  // Build reusable sample thumbnail base from active photo/video poster or rich default scene
  useEffect(() => {
    const off = document.createElement('canvas');
    off.width = THUMB_W;
    off.height = THUMB_H;
    const ctx = off.getContext('2d');
    if (!ctx) return;
    paintDefaultFxSample(ctx, THUMB_W, THUMB_H);

    const mediaClip = project.clips.find((c) => (c.type === 'photo' || c.type === 'video') && c.mediaId);
    const asset = mediaClip?.mediaId ? mediaMap.get(mediaClip.mediaId) : undefined;
    if (asset && asset.kind === 'photo' && asset.objectUrl) {
      const img = new Image();
      img.onload = () => {
        ctx.clearRect(0, 0, THUMB_W, THUMB_H);
        const s = Math.max(THUMB_W / img.width, THUMB_H / img.height);
        const dw = img.width * s;
        const dh = img.height * s;
        ctx.drawImage(img, (THUMB_W - dw) * 0.5, (THUMB_H - dh) * 0.5, dw, dh);
        const cloned = document.createElement('canvas');
        cloned.width = THUMB_W;
        cloned.height = THUMB_H;
        cloned.getContext('2d')?.drawImage(off, 0, 0);
        setBaseCanvas(cloned);
      };
      img.onerror = () => setBaseCanvas(off);
      img.src = asset.objectUrl;
      return;
    }
    setBaseCanvas(off);
  }, [project.clips, mediaMap]);

  const sectionCounts = useMemo(
    () => ({
      video: getEffectCountBySection('video'),
      body: getEffectCountBySection('body'),
      photo: getEffectCountBySection('photo'),
      ai: getEffectCountBySection('ai'),
    }),
    [],
  );

  const categories = useMemo(() => {
    if (tab === 'stack') return [];
    return ['All', ...getCategoriesForSection(tab)];
  }, [tab]);

  const filteredEffects = useMemo(() => {
    if (tab === 'stack') return [];
    return queryEffects({
      section: tab,
      category,
      query,
      favoritesOnly,
      favoriteIds,
      recentOnly,
      recentIds,
      trendingOnly,
      tier,
      sort: 'featured',
    });
  }, [tab, category, query, favoritesOnly, favoriteIds, recentOnly, recentIds, trendingOnly, tier]);

  const handleApplyEffect = (def: EffectDefinition) => {
    const nextOrder = effectClips.reduce((m, c) => Math.max(m, c.effectOrder ?? 0), 0) + 1;
    const dur = def.section === 'photo' ? Math.min(5, projectTotalDuration) : 3.5;
    const newClip = createDefaultClip({
      trackId: 'track_effect',
      type: 'effect',
      name: def.name,
      startTime: Number(playhead.toFixed(2)),
      duration: Number(dur.toFixed(2)),
      effectKind: def.id,
      effectIntensity: def.defaultIntensity,
      effectEnabled: true,
      effectSection: def.section,
      effectOrder: nextOrder,
      effectParams: { ...def.defaultParams },
    });
    onAddClips([newClip]);
    onSelectClip(newClip.id);
    setRecentIds((cur) => pushRecentEffectId(cur, def.id));
    // Scroll inspector container back to top so context-sensitive controls are immediately visible
    requestAnimationFrame(() => {
      const scroller = rootRef.current?.closest('.overflow-y-auto');
      if (scroller && typeof scroller.scrollTo === 'function') {
        scroller.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
    if (def.availability === 'requires-model') {
      onNotify?.(`${def.name} requires an external AI model (marked on timeline)`);
    } else {
      onNotify?.(`Added ${def.name} effect`);
    }
  };

  const handleToggleFav = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setFavoriteIds((cur) => toggleFavoriteEffectId(cur, id));
  };

  const handleUpdateParam = <K extends keyof EffectParams>(key: K, value: EffectParams[K]) => {
    if (!activeEffectClip || !activeEffectDef) return;
    const nextParams = {
      ...activeEffectDef.defaultParams,
      ...(activeEffectClip.effectParams ?? {}),
      [key]: value,
    };
    const patch: Partial<Clip> = { effectParams: nextParams };
    if (key === 'intensity') {
      patch.effectIntensity = Math.max(0, Math.min(2, Number(value)));
    }
    onUpdateClip(activeEffectClip.id, patch);
  };

  const handleAddIntensityKeyframe = () => {
    if (!activeEffectClip || !activeEffectDef) return;
    const localT = Math.max(0, Math.min(activeEffectClip.duration, playhead - activeEffectClip.startTime));
    const resolved = resolveEffectParamsAtTime(activeEffectClip, activeEffectDef, localT);
    const existing = (activeEffectClip.keyframes ?? []).filter(
      (k) => !(k.property === 'intensity' && Math.abs(k.timeOffset - localT) < 0.08),
    );
    existing.push({
      id: `kf_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      timeOffset: Number(localT.toFixed(2)),
      property: 'intensity',
      value: Number(resolved.intensity.toFixed(2)),
      easing: 'ease-in-out',
    });
    onUpdateClip(activeEffectClip.id, { keyframes: existing });
    onNotify?.(`Keyframe at ${localT.toFixed(1)}s (${Math.round(resolved.intensity * 100)}%)`);
  };

  const handleCopyEffect = (clip: Clip) => {
    copyEffectToClipboard({
      effectKind: clip.effectKind ?? 'light-leak',
      effectIntensity: clip.effectIntensity ?? 1,
      effectParams: clip.effectParams,
      effectSection: clip.effectSection,
      name: clip.name,
      duration: clip.duration,
    });
    setClipboardReady(true);
    onNotify?.(`Copied ${clip.name}`);
  };

  const handlePasteEffect = () => {
    const payload = readEffectClipboard();
    if (!payload) return;
    const nextOrder = effectClips.reduce((m, c) => Math.max(m, c.effectOrder ?? 0), 0) + 1;
    const pasted = createDefaultClip({
      trackId: 'track_effect',
      type: 'effect',
      name: `${payload.name}`,
      startTime: Number(playhead.toFixed(2)),
      duration: payload.duration,
      effectKind: payload.effectKind,
      effectIntensity: payload.effectIntensity,
      effectEnabled: true,
      effectSection: payload.effectSection,
      effectOrder: nextOrder,
      effectParams: payload.effectParams ? { ...payload.effectParams } : undefined,
    });
    onAddClips([pasted]);
    onSelectClip(pasted.id);
    onNotify?.(`Pasted ${payload.name}`);
  };

  const handleDuplicateClip = (clip: Clip) => {
    const nextOrder = effectClips.reduce((m, c) => Math.max(m, c.effectOrder ?? 0), 0) + 1;
    const dup = createDefaultClip({
      trackId: 'track_effect',
      type: 'effect',
      name: `${clip.name} Copy`,
      startTime: Number(clip.startTime.toFixed(2)),
      duration: clip.duration,
      effectKind: clip.effectKind,
      effectIntensity: clip.effectIntensity ?? 1,
      effectEnabled: true,
      effectSection: clip.effectSection,
      effectOrder: nextOrder,
      effectParams: clip.effectParams ? { ...clip.effectParams } : undefined,
    });
    onAddClips([dup]);
    onSelectClip(dup.id);
    onNotify?.(`Duplicated ${clip.name}`);
  };

  const handleReorder = (idx: number, delta: -1 | 1) => {
    const swapIdx = idx + delta;
    if (swapIdx < 0 || swapIdx >= effectClips.length) return;
    const a = effectClips[idx];
    const b = effectClips[swapIdx];
    const orderA = a.effectOrder ?? idx;
    const orderB = b.effectOrder ?? swapIdx;
    onUpdateClip(a.id, { effectOrder: orderB === orderA ? swapIdx : orderB });
    onUpdateClip(b.id, { effectOrder: orderB === orderA ? idx : orderA });
  };

  const handleQualityChange = (q: EffectPreviewQuality) => {
    saveEffectPreviewQuality(q);
    onPreviewQualityChange(q);
  };

  const activeParams = useMemo(() => {
    if (!activeEffectClip || !activeEffectDef) return null;
    return createDefaultEffectParams({
      ...activeEffectDef.defaultParams,
      ...(activeEffectClip.effectParams ?? {}),
      intensity: activeEffectClip.effectIntensity ?? activeEffectDef.defaultIntensity,
    });
  }, [activeEffectClip, activeEffectDef]);

  const controlsSet = useMemo(() => new Set<EffectControlKey>(activeEffectDef?.controls ?? []), [activeEffectDef]);

  return (
    <div ref={rootRef} className="space-y-2.5 text-[11px]">
      {/* Section Tabs */}
      <div className="no-scrollbar flex items-center gap-1 overflow-x-auto pb-0.5">
        {(
          [
            { id: 'video', label: `Video (${sectionCounts.video})` },
            { id: 'body', label: `Body (${sectionCounts.body})` },
            { id: 'photo', label: `Photo (${sectionCounts.photo})` },
            { id: 'ai', label: `AI (${sectionCounts.ai})` },
            { id: 'stack', label: `Stack (${effectClips.length})` },
          ] as Array<{ id: StudioTab; label: string }>
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setTab(item.id);
              setCategory('All');
            }}
            className={`flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-bold transition-colors ${
              tab === item.id
                ? 'border-cyan-500 bg-cyan-500/15 text-cyan-600 dark:text-cyan-300'
                : 'border-zinc-200 bg-zinc-50 text-zinc-600 hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400'
            }`}
          >
            {item.id === 'stack' && <Layers className="h-3 w-3" />}
            {item.id === 'ai' && <Sparkles className="h-3 w-3" />}
            <span>{item.label}</span>
          </button>
        ))}
      </div>

      {/* Selected Effect Context-Sensitive Control Panel */}
      {activeEffectClip && activeEffectDef && activeParams && tab !== 'stack' && (
        <div className="space-y-2 rounded-xl border border-cyan-500/40 bg-cyan-500/5 p-2.5 dark:bg-zinc-900/90">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <div className="flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: activeEffectDef.accentHex }}
              />
              <span className="text-[11px] font-bold text-zinc-900 dark:text-zinc-100">
                {activeEffectDef.name}
              </span>
              {activeEffectDef.availability === 'requires-model' && (
                <span className="rounded bg-violet-500/20 px-1.5 py-0.5 text-[9px] font-bold text-violet-600 dark:text-violet-300">
                  Model Req.
                </span>
              )}
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                title={activeEffectClip.effectEnabled === false ? 'Enable effect' : 'Disable effect'}
                onClick={() =>
                  onUpdateClip(activeEffectClip.id, { effectEnabled: activeEffectClip.effectEnabled === false })
                }
                className="rounded-lg border border-zinc-200 p-1 text-zinc-600 hover:border-cyan-500 dark:border-zinc-700 dark:text-zinc-300"
              >
                {activeEffectClip.effectEnabled === false ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                title="Add Intensity Keyframe"
                onClick={handleAddIntensityKeyframe}
                className="flex items-center gap-0.5 rounded-lg border border-zinc-200 px-1.5 py-1 text-[9px] font-bold text-amber-600 hover:border-amber-500 dark:border-zinc-700 dark:text-amber-300"
              >
                <Diamond className="h-3 w-3" />
                <span>KF</span>
              </button>
              <button
                type="button"
                title="Apply to full video"
                onClick={() => {
                  onUpdateClip(activeEffectClip.id, { startTime: 0, duration: projectTotalDuration });
                  onNotify?.(`Extended ${activeEffectDef.name} across full video`);
                }}
                className="rounded-lg border border-zinc-200 px-1.5 py-1 text-[9px] font-bold text-zinc-700 hover:border-cyan-500 dark:border-zinc-700 dark:text-zinc-200"
              >
                Full
              </button>
              <button
                type="button"
                title="Copy effect"
                onClick={() => handleCopyEffect(activeEffectClip)}
                className="rounded-lg border border-zinc-200 p-1 text-zinc-600 hover:border-cyan-500 dark:border-zinc-700 dark:text-zinc-300"
              >
                <Copy className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                title="Reset effect parameters"
                onClick={() =>
                  onUpdateClip(activeEffectClip.id, {
                    effectIntensity: activeEffectDef.defaultIntensity,
                    effectParams: { ...activeEffectDef.defaultParams },
                  })
                }
                className="rounded-lg border border-zinc-200 p-1 text-zinc-600 hover:border-cyan-500 dark:border-zinc-700 dark:text-zinc-300"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
              {onDeleteClip && (
                <button
                  type="button"
                  title="Delete effect"
                  onClick={() => onDeleteClip(activeEffectClip.id)}
                  className="rounded-lg border border-zinc-200 p-1 text-rose-500 hover:border-rose-500 dark:border-zinc-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {activeEffectDef.availability === 'requires-model' && (
            <p className="rounded-lg bg-violet-500/10 px-2 py-1 text-[10px] text-violet-700 dark:text-violet-300">
              {activeEffectDef.dependencies.join(', ')}. Offline preview keeps original media unaltered.
            </p>
          )}

          {/* Context-sensitive slider grid */}
          <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 sm:grid-cols-3">
            {controlsSet.has('intensity') && (
              <SliderRow
                label="Intensity"
                value={activeParams.intensity * 100}
                min={0}
                max={200}
                unit="%"
                onChange={(v) => handleUpdateParam('intensity', v / 100)}
              />
            )}
            {controlsSet.has('speed') && (
              <SliderRow
                label="Speed"
                value={activeParams.speed * 100}
                min={0}
                max={200}
                unit="%"
                onChange={(v) => handleUpdateParam('speed', v / 100)}
              />
            )}
            {controlsSet.has('scale') && (
              <SliderRow
                label="Scale"
                value={activeParams.scale * 100}
                min={0}
                max={200}
                unit="%"
                onChange={(v) => handleUpdateParam('scale', v / 100)}
              />
            )}
            {controlsSet.has('blur') && (
              <SliderRow
                label="Blur"
                value={activeParams.blur}
                min={0}
                max={100}
                onChange={(v) => handleUpdateParam('blur', v)}
              />
            )}
            {controlsSet.has('brightness') && (
              <SliderRow
                label="Brightness"
                value={activeParams.brightness}
                min={-100}
                max={100}
                onChange={(v) => handleUpdateParam('brightness', v)}
              />
            )}
            {controlsSet.has('contrast') && (
              <SliderRow
                label="Contrast"
                value={activeParams.contrast}
                min={-100}
                max={100}
                onChange={(v) => handleUpdateParam('contrast', v)}
              />
            )}
            {controlsSet.has('saturation') && (
              <SliderRow
                label="Saturation"
                value={activeParams.saturation}
                min={-100}
                max={100}
                onChange={(v) => handleUpdateParam('saturation', v)}
              />
            )}
            {controlsSet.has('glowStrength') && (
              <SliderRow
                label="Glow"
                value={activeParams.glowStrength}
                min={0}
                max={100}
                onChange={(v) => handleUpdateParam('glowStrength', v)}
              />
            )}
            {controlsSet.has('motionStrength') && (
              <SliderRow
                label="Motion"
                value={activeParams.motionStrength}
                min={0}
                max={100}
                onChange={(v) => handleUpdateParam('motionStrength', v)}
              />
            )}
            {controlsSet.has('particleDensity') && (
              <SliderRow
                label="Density"
                value={activeParams.particleDensity}
                min={0}
                max={100}
                onChange={(v) => handleUpdateParam('particleDensity', v)}
              />
            )}
            {controlsSet.has('particleSize') && (
              <SliderRow
                label="Size"
                value={activeParams.particleSize}
                min={0}
                max={100}
                onChange={(v) => handleUpdateParam('particleSize', v)}
              />
            )}
            {controlsSet.has('rotation') && (
              <SliderRow
                label="Rotation"
                value={activeParams.rotation}
                min={-360}
                max={360}
                unit="°"
                onChange={(v) => handleUpdateParam('rotation', v)}
              />
            )}
            {controlsSet.has('direction') && (
              <SliderRow
                label="Direction"
                value={activeParams.direction}
                min={0}
                max={360}
                unit="°"
                onChange={(v) => handleUpdateParam('direction', v)}
              />
            )}
            {controlsSet.has('posX') && (
              <SliderRow
                label="Pos X"
                value={activeParams.posX * 100}
                min={-100}
                max={100}
                unit="%"
                onChange={(v) => handleUpdateParam('posX', v / 100)}
              />
            )}
            {controlsSet.has('posY') && (
              <SliderRow
                label="Pos Y"
                value={activeParams.posY * 100}
                min={-100}
                max={100}
                unit="%"
                onChange={(v) => handleUpdateParam('posY', v / 100)}
              />
            )}
            {controlsSet.has('opacity') && (
              <SliderRow
                label="Opacity"
                value={activeParams.opacity * 100}
                min={0}
                max={100}
                unit="%"
                onChange={(v) => handleUpdateParam('opacity', v / 100)}
              />
            )}
            <SliderRow
              label="Duration"
              value={activeEffectClip.duration}
              min={0.5}
              max={Math.max(10, projectTotalDuration)}
              step={0.1}
              unit="s"
              onChange={(v) => onUpdateClip(activeEffectClip.id, { duration: v })}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            {controlsSet.has('color') && (
              <label className="flex items-center gap-1.5 text-[10px] font-semibold text-zinc-600 dark:text-zinc-300">
                <span>Color</span>
                <input
                  type="color"
                  value={activeParams.color}
                  onChange={(e) => handleUpdateParam('color', e.target.value)}
                  className="h-5 w-7 cursor-pointer rounded border border-zinc-300 bg-transparent p-0 dark:border-zinc-700"
                />
              </label>
            )}
            {controlsSet.has('blendMode') && (
              <label className="flex items-center gap-1 text-[10px] font-semibold text-zinc-600 dark:text-zinc-300">
                <span>Blend</span>
                <select
                  value={activeParams.blendMode}
                  onChange={(e) => handleUpdateParam('blendMode', e.target.value as BlendMode)}
                  className="rounded border border-zinc-300 bg-white px-1.5 py-0.5 text-[10px] dark:border-zinc-700 dark:bg-zinc-900"
                >
                  {BLEND_MODES.map((bm) => (
                    <option key={bm} value={bm}>
                      {bm}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
        </div>
      )}

      {/* STACK MANAGER TAB */}
      {tab === 'stack' ? (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-zinc-500 dark:text-zinc-400">
              Active Effect Stack ({effectClips.length}) · Top renders first
            </span>
            {clipboardReady && (
              <button
                type="button"
                onClick={handlePasteEffect}
                className="flex items-center gap-1 rounded-lg border border-cyan-500/60 bg-cyan-500/10 px-2 py-1 text-[10px] font-bold text-cyan-600 dark:text-cyan-300"
              >
                <Clipboard className="h-3 w-3" />
                <span>Paste</span>
              </button>
            )}
          </div>
          {effectClips.length === 0 ? (
            <p className="rounded-xl border border-dashed border-zinc-300 px-3 py-5 text-center text-[11px] text-zinc-500 dark:border-zinc-700">
              No effects applied yet. Pick any effect from Video, Body, Photo, or AI.
            </p>
          ) : (
            <div className="space-y-1.5">
              {effectClips.map((c, idx) => {
                const def = getEffectDefinition(c.effectKind);
                const enabled = c.effectEnabled !== false;
                const isSelected = selectedClip?.id === c.id;
                return (
                  <div
                    key={c.id}
                    onClick={() => onSelectClip(c.id)}
                    className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl border px-2.5 py-2 transition-colors ${
                      isSelected
                        ? 'border-cyan-500 bg-cyan-500/10'
                        : 'border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900'
                    } ${enabled ? '' : 'opacity-55'}`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: def?.accentHex ?? '#22D3EE' }}
                        />
                        <span className="truncate font-bold text-zinc-900 dark:text-zinc-100">{c.name}</span>
                        <span className="text-[9px] font-mono text-zinc-500">
                          {Math.round((c.effectIntensity ?? 1) * 100)}%
                        </span>
                      </div>
                      <div className="text-[9px] text-zinc-500">
                        {c.startTime.toFixed(1)}s–{(c.startTime + c.duration).toFixed(1)}s
                        {def ? ` · ${def.category}` : ''}
                      </div>
                    </div>
                    <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => onUpdateClip(c.id, { effectEnabled: !enabled })}
                        className="rounded p-1 hover:bg-zinc-200 dark:hover:bg-zinc-800"
                        title={enabled ? 'Disable' : 'Enable'}
                      >
                        {enabled ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                      </button>
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleReorder(idx, -1)}
                        className="rounded p-1 hover:bg-zinc-200 disabled:opacity-30 dark:hover:bg-zinc-800"
                        title="Move earlier"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === effectClips.length - 1}
                        onClick={() => handleReorder(idx, 1)}
                        className="rounded p-1 hover:bg-zinc-200 disabled:opacity-30 dark:hover:bg-zinc-800"
                        title="Move later"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopyEffect(c)}
                        className="rounded p-1 hover:bg-zinc-200 dark:hover:bg-zinc-800"
                        title="Copy"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDuplicateClip(c)}
                        className="rounded px-1 text-[9px] font-bold hover:bg-zinc-200 dark:hover:bg-zinc-800"
                        title="Duplicate"
                      >
                        +1
                      </button>
                      {onDeleteClip && (
                        <button
                          type="button"
                          onClick={() => onDeleteClip(c.id)}
                          className="rounded p-1 text-rose-500 hover:bg-rose-500/15"
                          title="Delete"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <>
          {/* Search + Compare + Quality Row */}
          <div className="flex items-center gap-1.5">
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Search ${EFFECT_DATABASE.length} effects...`}
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 py-1.5 pr-7 pl-7 text-[11px] outline-none focus:border-cyan-500 dark:border-zinc-800 dark:bg-zinc-900"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="absolute top-1/2 right-2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => onCompareModeChange(compareMode === 'split' ? 'off' : 'split')}
              className={`flex shrink-0 items-center gap-1 rounded-xl border px-2 py-1.5 text-[10px] font-bold ${
                compareMode === 'split'
                  ? 'border-cyan-500 bg-cyan-500/15 text-cyan-600 dark:text-cyan-300'
                  : 'border-zinc-200 bg-zinc-50 text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300'
              }`}
              title="Split Compare"
            >
              <SplitSquareHorizontal className="h-3.5 w-3.5" />
              <span>Split</span>
            </button>
            <button
              type="button"
              onClick={() => onCompareModeChange(compareMode === 'before' ? 'off' : 'before')}
              className={`flex shrink-0 items-center gap-1 rounded-xl border px-2 py-1.5 text-[10px] font-bold ${
                compareMode === 'before'
                  ? 'border-amber-500 bg-amber-500/15 text-amber-600 dark:text-amber-300'
                  : 'border-zinc-200 bg-zinc-50 text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300'
              }`}
              title="Before / After"
            >
              <Eye className="h-3.5 w-3.5" />
              <span>Before</span>
            </button>
          </div>

          {/* Utility filter chips (single horizontal scroll row — phone friendly) */}
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto">
            <button
              type="button"
              onClick={() => setTrendingOnly((v) => !v)}
              className={`flex shrink-0 items-center gap-0.5 rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                trendingOnly
                  ? 'border-rose-500 bg-rose-500/15 text-rose-600 dark:text-rose-300'
                  : 'border-zinc-200 text-zinc-600 dark:border-zinc-800 dark:text-zinc-400'
              }`}
            >
              <Flame className="h-3 w-3" />
              <span>Trending</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setFavoritesOnly((v) => !v);
                setRecentOnly(false);
              }}
              className={`flex shrink-0 items-center gap-0.5 rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                favoritesOnly
                  ? 'border-pink-500 bg-pink-500/15 text-pink-600 dark:text-pink-300'
                  : 'border-zinc-200 text-zinc-600 dark:border-zinc-800 dark:text-zinc-400'
              }`}
            >
              <Heart className="h-3 w-3" />
              <span>Favs ({favoriteIds.length})</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setRecentOnly((v) => !v);
                setFavoritesOnly(false);
              }}
              className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                recentOnly
                  ? 'border-cyan-500 bg-cyan-500/15 text-cyan-600 dark:text-cyan-300'
                  : 'border-zinc-200 text-zinc-600 dark:border-zinc-800 dark:text-zinc-400'
              }`}
            >
              Recent
            </button>
            <button
              type="button"
              onClick={() => setTier((t) => (t === 'all' ? 'free' : t === 'free' ? 'pro' : 'all'))}
              className="shrink-0 rounded-full border border-zinc-200 px-2 py-0.5 text-[10px] font-bold text-zinc-600 dark:border-zinc-800 dark:text-zinc-400"
            >
              Tier: {tier === 'all' ? 'All' : tier === 'free' ? 'Free' : 'Pro'}
            </button>
            <button
              type="button"
              onClick={() =>
                handleQualityChange(
                  previewQuality === 'high' ? 'balanced' : previewQuality === 'balanced' ? 'fast' : 'high',
                )
              }
              className="shrink-0 rounded-full border border-zinc-200 px-2 py-0.5 text-[10px] font-bold text-zinc-600 dark:border-zinc-800 dark:text-zinc-400"
            >
              Q: {previewQuality === 'high' ? 'High' : previewQuality === 'balanced' ? 'Bal' : 'Fast'}
            </button>
            {clipboardReady && (
              <button
                type="button"
                onClick={handlePasteEffect}
                className="flex shrink-0 items-center gap-0.5 rounded-full border border-cyan-500/50 px-2 py-0.5 text-[10px] font-bold text-cyan-600 dark:text-cyan-300"
              >
                <Clipboard className="h-3 w-3" />
                <span>Paste</span>
              </button>
            )}
          </div>

          {/* Category pills */}
          {!query.trim() && (
            <div className="no-scrollbar flex items-center gap-1 overflow-x-auto pb-0.5">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold transition-colors ${
                    category === cat
                      ? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900'
                      : 'border-zinc-200 bg-white text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}

          {/* Honest notice inside AI section */}
          {tab === 'ai' && (
            <p className="rounded-lg bg-violet-500/10 px-2.5 py-1.5 text-[10px] text-violet-700 dark:text-violet-300">
              Generative AI effects require an external AI model pack and are labeled honestly so offline preview never fakes AI output.
            </p>
          )}

          {/* Effect Grid with live procedural canvas thumbnails */}
          {filteredEffects.length === 0 ? (
            <p className="py-5 text-center text-[11px] text-zinc-500">No matching effects found.</p>
          ) : (
            <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4 md:grid-cols-5">
              {filteredEffects.map((def) => {
                const isFav = favoriteIds.includes(def.id);
                const isActive = activeEffectDef?.id === def.id;
                const needsModel = def.availability === 'requires-model';
                return (
                  <button
                    key={def.id}
                    type="button"
                    onClick={() => handleApplyEffect(def)}
                    title={def.description}
                    className={`group relative flex flex-col overflow-hidden rounded-xl border p-1 text-left transition-all ${
                      isActive
                        ? 'border-cyan-500 ring-1 ring-cyan-500'
                        : 'border-zinc-200 bg-white hover:border-cyan-500/70 dark:border-zinc-800 dark:bg-zinc-900'
                    }`}
                  >
                    <div className="relative w-full">
                      <EffectThumb def={def} baseCanvas={baseCanvas} />
                      <span
                        onClick={(e) => handleToggleFav(def.id, e)}
                        className="absolute top-1 right-1 rounded-full bg-black/50 p-0.5 text-white hover:bg-black/75"
                      >
                        <Heart className={`h-2.5 w-2.5 ${isFav ? 'fill-pink-500 text-pink-500' : ''}`} />
                      </span>
                      {def.tier === 'pro' && (
                        <span className="absolute top-1 left-1 rounded bg-amber-500/90 px-1 text-[8px] font-black text-black">
                          PRO
                        </span>
                      )}
                      {needsModel && (
                        <span className="absolute bottom-1 left-1 rounded bg-violet-600/90 px-1 text-[7px] font-bold text-white">
                          MODEL
                        </span>
                      )}
                      {def.trending && !needsModel && (
                        <span className="absolute bottom-1 left-1 rounded bg-rose-500/90 px-1 text-[7px] font-bold text-white">
                          HOT
                        </span>
                      )}
                    </div>
                    <span className="mt-1 truncate px-0.5 text-[10px] font-semibold text-zinc-900 dark:text-zinc-100">
                      {def.name}
                    </span>
                    <span className="truncate px-0.5 text-[8px] text-zinc-500 dark:text-zinc-400">
                      {def.category}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
};
