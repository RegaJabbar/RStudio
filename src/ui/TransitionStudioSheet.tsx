import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Clock,
  Film,
  Layers,
  Play,
  Plus,
  Search,
  Sliders,
  Sparkles,
  Trash2,
  Wand2,
  X,
  Zap,
} from 'lucide-react';
import type {
  Clip,
  ClipTransitionConfig,
  Project,
  SdfShapeVariant,
  TransitionCategory,
  TransitionPresetId,
} from '../models/types';
import type { TranslationDict } from '../i18n/translations';
import {
  applyTransitionBetweenClips,
  BEZIER_CURVE_PRESETS,
  DEFAULT_TRANSITION_DURATION,
  listClipPairsOnProject,
  MAX_TRANSITION_DURATION,
  MIN_TRANSITION_DURATION,
  removeTransitionBetweenClips,
  TRANSITION_CATEGORIES,
  TRANSITION_PRESETS,
} from '../engine/transitionEngine';
import { createDefaultClip } from '../engine/timelineEngine';
import { GlitchLabSheet } from './GlitchLabSheet';

interface TransitionStudioSheetProps {
  t: TranslationDict;
  project: Project;
  selectedClip: Clip | null;
  playhead: number;
  initialFromClipId?: string;
  initialToClipId?: string;
  onClose: () => void;
  onUpdateClip: (clipId: string, patch: Partial<Clip>) => void;
  onAddClips: (clips: Clip[]) => void;
  onUpdateProject: (nextProject: Project) => void;
  onPreviewTransition: (overlapStartTime: number) => void;
  onShowToast?: (msg: string) => void;
}

const SDF_SHAPES: Array<{ id: SdfShapeVariant; label: string }> = [
  { id: 'circle', label: 'Circle' },
  { id: 'diamond', label: 'Diamond' },
  { id: 'heart', label: 'Heart' },
  { id: 'star', label: 'Star' },
];

export const TransitionStudioSheet: React.FC<TransitionStudioSheetProps> = ({
  t,
  project,
  selectedClip,
  playhead,
  initialFromClipId,
  initialToClipId,
  onClose,
  onUpdateClip,
  onAddClips,
  onUpdateProject,
  onPreviewTransition,
  onShowToast,
}) => {
  const pairs = useMemo(() => listClipPairsOnProject(project), [project]);

  const defaultPair = useMemo(() => {
    if (initialFromClipId && initialToClipId) {
      const exact = pairs.find(
        (p) => p.fromClip.id === initialFromClipId && p.toClip.id === initialToClipId
      );
      if (exact) return exact;
    }
    return pairs[0] ?? null;
  }, [pairs, initialFromClipId, initialToClipId]);

  const [selectedPairKey, setSelectedPairKey] = useState<string>(
    defaultPair ? `${defaultPair.fromClip.id}::${defaultPair.toClip.id}` : ''
  );
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'glitches_lab' | TransitionCategory>('all');
  const [search, setSearch] = useState('');

  const activePair = useMemo(() => {
    const found = pairs.find((p) => `${p.fromClip.id}::${p.toClip.id}` === selectedPairKey);
    return found ?? pairs[0] ?? null;
  }, [pairs, selectedPairKey]);

  const currentConfig: ClipTransitionConfig | null = activePair?.transition ?? null;

  const filteredPresets = useMemo(() => {
    if (categoryFilter === 'glitches_lab') return [];
    const q = search.trim().toLowerCase();
    return TRANSITION_PRESETS.filter((p) => {
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) ||
        p.categoryLabel.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
      );
    });
  }, [categoryFilter, search]);

  const handleApplyPreset = (presetId: TransitionPresetId) => {
    if (!activePair) return;
    const meta = TRANSITION_PRESETS.find((p) => p.id === presetId) ?? TRANSITION_PRESETS[0];
    const nextProj = applyTransitionBetweenClips(
      project,
      activePair.fromClip.id,
      activePair.toClip.id,
      {
        presetId,
        duration: currentConfig?.duration ?? DEFAULT_TRANSITION_DURATION,
        intensity: currentConfig?.intensity ?? meta.defaultIntensity,
        bezier: meta.defaultBezier,
        shapeVariant:
          presetId === 'sdf_shape_reveal'
            ? (currentConfig?.shapeVariant ?? 'circle')
            : undefined,
      }
    );
    onUpdateProject(nextProj);
    onShowToast?.(`Applied ${meta.name}`);
  };

  const handleUpdateConfig = (patch: Partial<ClipTransitionConfig>) => {
    if (!activePair) return;
    const presetId = patch.presetId ?? currentConfig?.presetId ?? 'cross_dissolve';
    const nextProj = applyTransitionBetweenClips(
      project,
      activePair.fromClip.id,
      activePair.toClip.id,
      {
        presetId,
        duration: patch.duration ?? currentConfig?.duration ?? DEFAULT_TRANSITION_DURATION,
        intensity: patch.intensity ?? currentConfig?.intensity ?? 0.85,
        bezier: patch.bezier ?? currentConfig?.bezier ?? [0.42, 0.0, 0.58, 1.0],
        shapeVariant: patch.shapeVariant ?? currentConfig?.shapeVariant,
      }
    );
    onUpdateProject(nextProj);
  };

  const handleRemoveTransition = () => {
    if (!activePair) return;
    const nextProj = removeTransitionBetweenClips(
      project,
      activePair.fromClip.id,
      activePair.toClip.id
    );
    onUpdateProject(nextProj);
    onShowToast?.('Transition removed');
  };

  const handleApplyToAllCuts = () => {
    if (pairs.length === 0) return;
    const config: ClipTransitionConfig = currentConfig ?? {
      presetId: 'cross_dissolve',
      duration: DEFAULT_TRANSITION_DURATION,
      intensity: 0.85,
      bezier: [0.42, 0.0, 0.58, 1.0],
    };
    let nextProj = project;
    for (const pair of pairs) {
      nextProj = applyTransitionBetweenClips(
        nextProj,
        pair.fromClip.id,
        pair.toClip.id,
        config
      );
    }
    onUpdateProject(nextProj);
    onShowToast?.(`Applied ${config.presetId.replace(/_/g, ' ')} to all ${pairs.length} cuts`);
  };

  const handlePreview = () => {
    if (!activePair) return;
    const overlapStart = Math.max(0, activePair.toClip.startTime - 0.15);
    onPreviewTransition(overlapStart);
  };

  const handleAddSecondSampleClip = () => {
    const mainClips = project.clips
      .filter((c) => c.trackId === 'track_video' && c.type !== 'audio')
      .sort((a, b) => a.startTime - b.startTime);
    const lastEnd =
      mainClips.length > 0
        ? mainClips[mainClips.length - 1].startTime + mainClips[mainClips.length - 1].duration
        : 0;
    const nextClip: Clip = createDefaultClip({
      trackId: 'track_video',
      type: 'video',
      name: 'Sunset Horizon Clip',
      startTime: Number(lastEnd.toFixed(2)),
      duration: 4.0,
      syntheticKind: mainClips.length % 2 === 0 ? 'neon-city' : 'mountain-sunset',
      accentColor: '#8B5CF6',
    });
    const nextProj: Project = {
      ...project,
      updatedAt: Date.now(),
      clips: [...project.clips, nextClip],
    };
    onUpdateProject(nextProj);
    if (mainClips.length > 0) {
      setSelectedPairKey(`${mainClips[mainClips.length - 1].id}::${nextClip.id}`);
    }
    onShowToast?.('Added 2nd video clip on Main track');
  };

  const activeCategoryIcon = (cat: TransitionCategory) => {
    switch (cat) {
      case 'basic':
        return <Layers className="h-3.5 w-3.5" />;
      case 'camera':
        return <Film className="h-3.5 w-3.5" />;
      case 'slide_split':
        return <ArrowLeftRight className="h-3.5 w-3.5" />;
      case 'blur_optical':
        return <Sparkles className="h-3.5 w-3.5" />;
      case 'glitch':
        return <Zap className="h-3.5 w-3.5" />;
      case 'mask_wipe':
        return <Wand2 className="h-3.5 w-3.5" />;
      case 'time_motion':
        return <Clock className="h-3.5 w-3.5" />;
    }
  };

  return (
    <div
      role="dialog"
      aria-label={t.dock.transitions}
      className="fixed inset-x-0 bottom-0 z-40 flex max-h-[68dvh] flex-col rounded-t-3xl border-t border-zinc-200 bg-white pb-safe shadow-2xl dark:border-zinc-800 dark:bg-[#141418]"
    >
      {/* Sheet Header */}
      <div className="flex shrink-0 items-center justify-between border-b border-zinc-200 px-4 py-2.5 dark:border-zinc-800">
        <div className="flex items-center gap-2">
          <ArrowLeftRight className="h-4 w-4 text-cyan-500" />
          <h3 className="text-sm font-bold text-zinc-950 dark:text-zinc-50">
            {t.dock.transitions}
          </h3>
          <span className="rounded-md bg-cyan-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-cyan-600 dark:text-cyan-300">
            {TRANSITION_PRESETS.length} Presets
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {activePair && categoryFilter !== 'glitches_lab' && (
            <button
              type="button"
              onClick={handlePreview}
              className="inline-flex min-h-[32px] items-center gap-1 rounded-lg bg-cyan-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-cyan-500 dark:bg-cyan-500 dark:text-zinc-950"
            >
              <Play className="h-3.5 w-3.5" />
              <span>Preview</span>
            </button>
          )}
          <button
            type="button"
            aria-label="Close Transitions studio"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Category Filter Pills + Search */}
      <div className="shrink-0 space-y-2 border-b border-zinc-200 px-3 py-2 dark:border-zinc-800">
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            className={`shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
              categoryFilter === 'all'
                ? 'bg-cyan-600 text-white dark:bg-cyan-500 dark:text-zinc-950'
                : 'bg-zinc-100 text-zinc-700 dark:bg-[#222228] dark:text-zinc-300'
            }`}
          >
            All ({TRANSITION_PRESETS.length})
          </button>
          <button
            type="button"
            onClick={() => setCategoryFilter('glitches_lab')}
            className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
              categoryFilter === 'glitches_lab'
                ? 'bg-fuchsia-600 text-white dark:bg-fuchsia-500 dark:text-white'
                : 'bg-fuchsia-500/10 text-fuchsia-700 hover:bg-fuchsia-500/20 dark:text-fuchsia-300'
            }`}
          >
            <Zap className="h-3 w-3" />
            <span>Glitches</span>
          </button>
          {TRANSITION_CATEGORIES.filter((cat) => cat.id !== 'glitch').map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategoryFilter(cat.id)}
              className={`shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                categoryFilter === cat.id
                  ? 'bg-cyan-600 text-white dark:bg-cyan-500 dark:text-zinc-950'
                  : 'bg-zinc-100 text-zinc-700 dark:bg-[#222228] dark:text-zinc-300'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Pair Picker + Search */}
        {categoryFilter !== 'glitches_lab' && (
        <div className="flex flex-wrap items-center gap-2">
          {pairs.length > 0 && (
            <select
              aria-label="Select clip transition pair"
              value={activePair ? `${activePair.fromClip.id}::${activePair.toClip.id}` : ''}
              onChange={(e) => setSelectedPairKey(e.target.value)}
              className="min-h-[34px] max-w-[220px] flex-1 truncate rounded-lg border border-zinc-200 bg-zinc-50 px-2 text-xs font-semibold dark:border-zinc-700 dark:bg-[#09090B]"
            >
              {pairs.map((p, idx) => (
                <option key={`${p.fromClip.id}::${p.toClip.id}`} value={`${p.fromClip.id}::${p.toClip.id}`}>
                  #{idx + 1}: {p.fromClip.name} → {p.toClip.name}
                </option>
              ))}
            </select>
          )}
          <div className="relative flex-1 min-w-[140px]">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search ${TRANSITION_PRESETS.length} transitions...`}
              className="h-8 w-full rounded-lg border border-zinc-200 bg-zinc-50 pl-8 pr-2.5 text-xs outline-none focus:border-cyan-500 dark:border-zinc-700 dark:bg-[#09090B]"
            />
          </div>
        </div>
        )}
      </div>

      {/* Main Content */}
      {categoryFilter === 'glitches_lab' ? (
        <GlitchLabSheet
          project={project}
          selectedClip={selectedClip}
          playhead={playhead}
          initialTab="transitions"
          embedded
          onClose={onClose}
          onUpdateClip={onUpdateClip}
          onUpdateProject={(patch) => onUpdateProject({ ...project, ...patch })}
          onAddClips={onAddClips}
          onNotify={onShowToast}
        />
      ) : (
      <div className="flex-1 space-y-3 overflow-y-auto p-3 text-xs">
        {!activePair ? (
          <div className="flex flex-col items-center justify-center gap-2.5 rounded-2xl border border-dashed border-zinc-300 bg-zinc-50 p-6 text-center dark:border-zinc-700 dark:bg-[#09090B]">
            <ArrowLeftRight className="h-6 w-6 text-cyan-500" />
            <p className="font-semibold text-zinc-900 dark:text-zinc-100">
              Need 2 adjacent or overlapping clips to add a transition
            </p>
            <p className="text-[11px] text-zinc-500">
              Add another video or photo clip next to your existing clip on the Main Video track, then tap the ⇄ junction badge or pick a preset here.
            </p>
            <button
              type="button"
              onClick={handleAddSecondSampleClip}
              className="mt-1 inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-cyan-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-cyan-500 dark:bg-cyan-500 dark:text-zinc-950"
            >
              <Plus className="h-4 w-4" />
              <span>Add 2nd Video Clip</span>
            </button>
          </div>
        ) : (
          <>
            {/* Active Transition Parameters: Duration (0.1s–2.0s), Intensity, Bezier Curve, SDF Shape */}
            <div className="space-y-2.5 rounded-xl border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-[#09090B]">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 font-semibold text-zinc-900 dark:text-zinc-100">
                  <Sliders className="h-3.5 w-3.5 text-cyan-500" />
                  <span>
                    {currentConfig
                      ? TRANSITION_PRESETS.find((p) => p.id === currentConfig.presetId)?.name ||
                        currentConfig.presetId
                      : 'Select any preset below (Default: 0.3s overlap)'}
                  </span>
                </div>
                {pairs.length > 1 && (
                  <button
                    type="button"
                    onClick={handleApplyToAllCuts}
                    className="rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-2.5 py-1 text-[11px] font-semibold text-cyan-700 hover:bg-cyan-500/20 dark:text-cyan-300"
                  >
                    Apply to All ({pairs.length})
                  </button>
                )}
                {currentConfig && (
                  <button
                    type="button"
                    onClick={handleRemoveTransition}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-rose-500 hover:bg-rose-500/15"
                  >
                    <Trash2 className="h-3 w-3" />
                    <span>Remove</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {/* Duration Slider 0.1s - 2.0s */}
                <label className="block space-y-1">
                  <div className="flex justify-between font-medium">
                    <span>Overlap Duration</span>
                    <span className="font-mono text-cyan-600 dark:text-cyan-400">
                      {(currentConfig?.duration ?? DEFAULT_TRANSITION_DURATION).toFixed(2)}s
                    </span>
                  </div>
                  <input
                    type="range"
                    aria-label="Transition Overlap Duration"
                    min={MIN_TRANSITION_DURATION}
                    max={MAX_TRANSITION_DURATION}
                    step={0.05}
                    value={currentConfig?.duration ?? DEFAULT_TRANSITION_DURATION}
                    onChange={(e) => handleUpdateConfig({ duration: Number(e.target.value) })}
                    className="w-full accent-cyan-500"
                  />
                  <div className="flex items-center gap-1 pt-0.5">
                    {[0.2, 0.3, 0.5, 0.8, 1.2].map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => handleUpdateConfig({ duration: d })}
                        className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                          Math.abs((currentConfig?.duration ?? DEFAULT_TRANSITION_DURATION) - d) < 0.03
                            ? 'border-cyan-500 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                            : 'border-zinc-200 text-zinc-500 dark:border-zinc-700'
                        }`}
                      >
                        {d}s
                      </button>
                    ))}
                  </div>
                </label>

                {/* Intensity Slider 0.0 - 1.0 */}
                <label className="block space-y-1">
                  <div className="flex justify-between font-medium">
                    <span>Intensity</span>
                    <span className="font-mono text-violet-600 dark:text-violet-400">
                      {Math.round((currentConfig?.intensity ?? 0.85) * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    aria-label="Transition Intensity"
                    min={0}
                    max={1}
                    step={0.05}
                    value={currentConfig?.intensity ?? 0.85}
                    onChange={(e) => handleUpdateConfig({ intensity: Number(e.target.value) })}
                    className="w-full accent-violet-500"
                  />
                </label>
              </div>

              {/* Cubic-Bezier Easing Curve Presets */}
              <div>
                <p className="mb-1 text-[11px] font-semibold text-zinc-600 dark:text-zinc-400">
                  Cubic-Bezier Easing Curve
                </p>
                <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                  {BEZIER_CURVE_PRESETS.map((curve) => {
                    const active =
                      currentConfig &&
                      JSON.stringify(currentConfig.bezier) === JSON.stringify(curve.bezier);
                    return (
                      <button
                        key={curve.id}
                        type="button"
                        onClick={() => handleUpdateConfig({ bezier: curve.bezier })}
                        className={`shrink-0 rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
                          active
                            ? 'border-cyan-500 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                            : 'border-zinc-200 dark:border-zinc-700'
                        }`}
                      >
                        {curve.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* SDF Shape Variant selector when sdf_shape_reveal is active */}
              {currentConfig?.presetId === 'sdf_shape_reveal' && (
                <div>
                  <p className="mb-1 text-[11px] font-semibold text-zinc-600 dark:text-zinc-400">
                    SDF Shape Reveal Mask
                  </p>
                  <div className="grid grid-cols-4 gap-1.5">
                    {SDF_SHAPES.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => handleUpdateConfig({ shapeVariant: s.id })}
                        className={`min-h-[34px] rounded-lg border text-[11px] font-semibold ${
                          (currentConfig.shapeVariant ?? 'circle') === s.id
                            ? 'border-cyan-500 bg-cyan-500/20 text-cyan-700 dark:text-cyan-300'
                            : 'border-zinc-200 dark:border-zinc-700'
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Preset Cards Grid */}
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {filteredPresets.map((preset) => {
                const isSelected = currentConfig?.presetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    data-testid={`transition-preset-${preset.id}`}
                    onClick={() => handleApplyPreset(preset.id)}
                    className={`flex flex-col justify-between rounded-xl border p-2.5 text-left transition-colors ${
                      isSelected
                        ? 'border-cyan-500 bg-cyan-500/15 ring-1 ring-cyan-400'
                        : 'border-zinc-200 bg-white hover:border-cyan-400 dark:border-zinc-800 dark:bg-[#09090B]'
                    }`}
                  >
                    <div className="mb-1 flex items-center justify-between gap-1">
                      <span className="inline-flex items-center gap-1 rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] font-semibold text-zinc-600 dark:bg-[#1C1C22] dark:text-zinc-400">
                        {activeCategoryIcon(preset.category)}
                        <span>{preset.categoryLabel}</span>
                      </span>
                      <span className="font-mono text-[10px] text-zinc-400">
                        {preset.defaultDuration}s
                      </span>
                    </div>
                    <p className="font-bold text-zinc-900 dark:text-zinc-100">{preset.name}</p>
                    <p className="mt-0.5 line-clamp-2 text-[10px] text-zinc-500 dark:text-zinc-400">
                      {preset.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>
      )}
    </div>
  );
};
