import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Box,
  Camera,
  Diamond,
  Film,
  Layers,
  Move,
  Play,
  RotateCw,
  Search,
  Sparkles,
  Type,
  Wand2,
  X,
  Zap,
} from 'lucide-react';
import type { Clip, EasingType, Keyframe, Project } from '../models/types';
import type { TranslationDict } from '../i18n/translations';
import {
  ANIMATION_LIBRARY,
  ANIMATION_RECIPES,
  COMBO_GROUPS,
  GLITCH_ANIMATION_PRESETS,
  IN_GROUPS,
  OUT_GROUPS,
  type AnimationPreset,
  type AnimationRecipe,
  type AnimationType,
} from '../engine/animationLibrary';
import { uid } from '../engine/timelineEngine';
import { GlitchLabSheet } from './GlitchLabSheet';

type StudioTab =
  | 'In'
  | 'Out'
  | 'Combo'
  | 'Loop'
  | 'Camera'
  | 'Keyframes'
  | 'AI'
  | 'Glitches'
  | 'Library';

interface AnimationStudioSheetProps {
  t: TranslationDict;
  project: Project;
  clip: Clip | null;
  playhead: number;
  onClose: () => void;
  onUpdateClip: (clipId: string, patch: Partial<Clip>) => void;
  onUpdateProject: (patch: Partial<Project>) => void;
  onAddClips: (clips: Clip[]) => void;
  onNotify?: (message: string) => void;
  onPreviewClip?: () => void;
}

function getGroupIcon(group?: string, type?: AnimationType) {
  if (type === 'Camera' || type === 'Photo') return <Camera className="h-3.5 w-3.5 shrink-0 text-cyan-500" />;
  if (type === 'AI') return <Wand2 className="h-3.5 w-3.5 shrink-0 text-violet-500" />;
  if (!group) return <Sparkles className="h-3.5 w-3.5 shrink-0 text-cyan-500" />;
  const g = group.toLowerCase();
  if (g.includes('text')) return <Type className="h-3.5 w-3.5 shrink-0 text-amber-500" />;
  if (g.includes('rotation') || g.includes('flip') || g.includes('cube'))
    return <RotateCw className="h-3.5 w-3.5 shrink-0 text-violet-500" />;
  if (g.includes('directional') || g.includes('train') || g.includes('split'))
    return <Move className="h-3.5 w-3.5 shrink-0 text-emerald-500" />;
  if (g.includes('3d') || g.includes('smartphone') || g.includes('crystal'))
    return <Box className="h-3.5 w-3.5 shrink-0 text-sky-500" />;
  if (g.includes('cinematic') || g.includes('specialized'))
    return <Film className="h-3.5 w-3.5 shrink-0 text-rose-400" />;
  if (g.includes('zoom')) return <Layers className="h-3.5 w-3.5 shrink-0 text-cyan-500" />;
  return <Sparkles className="h-3.5 w-3.5 shrink-0 text-cyan-500" />;
}

export const AnimationStudioSheet: React.FC<AnimationStudioSheetProps> = ({
  t,
  project,
  clip,
  playhead,
  onClose,
  onUpdateClip,
  onUpdateProject,
  onAddClips,
  onNotify,
  onPreviewClip,
}) => {
  // Always open on 'In' so users immediately see the complete In/Out/Combo animation catalog
  const [tab, setTab] = useState<StudioTab>('In');
  const [groupFilter, setGroupFilter] = useState<string>('All');
  const [search, setSearch] = useState('');
  const [glitchView, setGlitchView] = useState<'presets' | 'lab'>('presets');
  const [kfProp, setKfProp] = useState<Keyframe['property']>('x');
  const [kfEasing, setKfEasing] = useState<EasingType>('ease-in-out');

  const localTime = clip
    ? Math.max(0, Math.min(clip.duration, Number((playhead - clip.startTime).toFixed(2))))
    : 0;

  const activeGroups = useMemo<readonly string[]>(() => {
    if (tab === 'In') return IN_GROUPS;
    if (tab === 'Out') return OUT_GROUPS;
    if (tab === 'Combo') return COMBO_GROUPS;
    return [];
  }, [tab]);

  const handleTabChange = (nextTab: StudioTab) => {
    setTab(nextTab);
    setGroupFilter('All');
    setSearch('');
  };

  // All presets for current tab, keeping ALL glitch animations strictly under 'Glitches'
  const tabBasePresets = useMemo<AnimationPreset[]>(() => {
    if (tab === 'Glitches') return GLITCH_ANIMATION_PRESETS;
    if (tab === 'Library') {
      return ANIMATION_LIBRARY.filter((a) => !a.legacyAlias);
    }
    const targetTypes: AnimationType[] = tab === 'Camera' ? ['Camera', 'Photo'] : [tab as AnimationType];
    return ANIMATION_LIBRARY.filter(
      (a) => !a.isGlitch && !a.legacyAlias && targetTypes.includes(a.type)
    );
  }, [tab]);

  const filteredPresets = useMemo<AnimationPreset[]>(() => {
    const q = search.trim().toLowerCase();
    return tabBasePresets.filter((a) => {
      if (tab !== 'Library' && tab !== 'Glitches' && groupFilter !== 'All' && a.group !== groupFilter) {
        return false;
      }
      if (!q) return true;
      return (
        a.name.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q) ||
        (a.group ?? '').toLowerCase().includes(q) ||
        a.description.toLowerCase().includes(q)
      );
    });
  }, [tabBasePresets, tab, groupFilter, search]);

  const applyPreset = (preset: AnimationPreset) => {
    if (!clip) {
      onNotify?.(`Select a clip on the timeline to apply "${preset.name}"`);
      return;
    }
    const anim = { ...clip.animation };
    if (preset.type === 'In' || preset.type === 'Text') {
      anim.inId = preset.id;
      anim.inDuration = preset.defaultDuration;
    } else if (preset.type === 'Out') {
      anim.outId = preset.id;
      anim.outDuration = preset.defaultDuration;
    } else if (preset.type === 'Combo') {
      anim.comboId = preset.id;
      anim.comboDuration = Math.min(Math.max(0.6, clip.duration), Math.max(0.8, preset.defaultDuration));
    } else if (preset.type === 'Loop') {
      anim.loopId = preset.id;
    } else if (preset.type === 'Camera' || preset.type === 'Photo') {
      anim.cameraId = preset.id;
    } else if (preset.type === 'AI') {
      anim.aiMotionId = preset.id;
    }
    onUpdateClip(clip.id, { animation: anim });
  };

  const clearTabAnim = (targetTab: StudioTab) => {
    if (!clip) return;
    const anim = { ...clip.animation };
    if (targetTab === 'In') anim.inId = undefined;
    else if (targetTab === 'Out') anim.outId = undefined;
    else if (targetTab === 'Combo') anim.comboId = undefined;
    else if (targetTab === 'Loop') anim.loopId = undefined;
    else if (targetTab === 'Camera') anim.cameraId = undefined;
    else if (targetTab === 'AI') anim.aiMotionId = undefined;
    onUpdateClip(clip.id, { animation: anim });
  };

  const applyRecipe = (recipe: AnimationRecipe) => {
    if (!clip) {
      onNotify?.('Select a clip on the timeline first');
      return;
    }
    onUpdateClip(clip.id, {
      animation: {
        ...clip.animation,
        inId: recipe.inId,
        inDuration: recipe.inDuration ?? clip.animation.inDuration,
        outId: recipe.outId,
        outDuration: recipe.outDuration ?? clip.animation.outDuration,
        comboId: recipe.comboId,
        loopId: recipe.loopId,
        cameraId: recipe.cameraId,
        aiMotionId: recipe.aiMotionId,
      },
      speed: recipe.speedPreset
        ? {
            ...clip.speed,
            curvePreset: recipe.speedPreset,
            curvePoints: [
              { t: 0, speed: 1.8 },
              { t: 0.35, speed: 0.5 },
              { t: 0.7, speed: 2.2 },
              { t: 1, speed: 1.0 },
            ],
          }
        : clip.speed,
    });
  };

  const insertKeyframeNow = () => {
    if (!clip) return;
    const val =
      kfProp === 'hue'
        ? 45
        : kfProp === 'x' ||
            kfProp === 'y' ||
            kfProp === 'scaleX' ||
            kfProp === 'scaleY' ||
            kfProp === 'rotation' ||
            kfProp === 'opacity'
          ? clip.transform[kfProp]
          : 1;
    const nextKf: Keyframe = {
      id: uid('kf'),
      timeOffset: localTime,
      property: kfProp,
      value: val,
      easing: kfEasing,
    };
    const filtered = clip.keyframes.filter(
      (k) => !(k.property === kfProp && Math.abs(k.timeOffset - localTime) < 0.08)
    );
    onUpdateClip(clip.id, {
      keyframes: [...filtered, nextKf].sort((a, b) => a.timeOffset - b.timeOffset),
    });
  };

  const activePresetId = !clip
    ? undefined
    : tab === 'In'
      ? clip.animation.inId
      : tab === 'Out'
        ? clip.animation.outId
        : tab === 'Combo'
          ? clip.animation.comboId
          : tab === 'Loop'
            ? clip.animation.loopId
            : tab === 'Camera'
              ? clip.animation.cameraId
              : tab === 'AI'
                ? clip.animation.aiMotionId
                : undefined;

  const activePreset = useMemo(
    () => (activePresetId ? ANIMATION_LIBRARY.find((a) => a.id === activePresetId) : undefined),
    [activePresetId]
  );

  const isPresetActive = (p: AnimationPreset): boolean => {
    if (!clip) return false;
    if (p.type === 'In' || p.type === 'Text') return clip.animation.inId === p.id;
    if (p.type === 'Out') return clip.animation.outId === p.id;
    if (p.type === 'Combo') return clip.animation.comboId === p.id;
    if (p.type === 'Loop') return clip.animation.loopId === p.id;
    if (p.type === 'Camera' || p.type === 'Photo') return clip.animation.cameraId === p.id;
    if (p.type === 'AI') return clip.animation.aiMotionId === p.id;
    return false;
  };

  const inCount = useMemo(
    () => ANIMATION_LIBRARY.filter((a) => !a.isGlitch && !a.legacyAlias && a.type === 'In').length,
    []
  );
  const outCount = useMemo(
    () => ANIMATION_LIBRARY.filter((a) => !a.isGlitch && !a.legacyAlias && a.type === 'Out').length,
    []
  );
  const comboCount = useMemo(
    () => ANIMATION_LIBRARY.filter((a) => !a.isGlitch && !a.legacyAlias && a.type === 'Combo').length,
    []
  );

  return (
    <div className="flex max-h-[60dvh] flex-col overflow-hidden border-t border-zinc-200 bg-white dark:border-zinc-800 dark:bg-[#111115]">
      {/* Primary Studio Tab Strip */}
      <div className="flex shrink-0 items-center justify-between border-b border-zinc-200 px-3 py-1.5 dark:border-zinc-800">
        <div className="flex items-center gap-1 overflow-x-auto pr-2 no-scrollbar" role="tablist" aria-label="Animation categories">
          {(
            [
              { id: 'In', label: `${t.animationSuite.inAnim} (${inCount})` },
              { id: 'Out', label: `${t.animationSuite.outAnim} (${outCount})` },
              { id: 'Combo', label: `${t.animationSuite.comboAnim} (${comboCount})` },
              { id: 'Loop', label: t.animationSuite.loopAnim },
              { id: 'Camera', label: t.animationSuite.cameraAnim },
              { id: 'Keyframes', label: t.animationSuite.keyframes },
              { id: 'AI', label: t.animationSuite.aiMotion },
              { id: 'Glitches', label: t.animationSuite.glitchesAnim },
              { id: 'Library', label: t.animationSuite.libraryRecipes },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              onClick={() => handleTabChange(item.id)}
              className={`inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-lg px-2.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                tab === item.id
                  ? item.id === 'Glitches'
                    ? 'bg-fuchsia-500/15 text-fuchsia-700 dark:text-fuchsia-300'
                    : 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                  : 'text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800'
              }`}
            >
              {item.id === 'Glitches' && <Zap className="h-3.5 w-3.5" />}
              <span>{item.label}</span>
            </button>
          ))}
        </div>

        <div className="ml-2 flex shrink-0 items-center gap-1">
          {clip && onPreviewClip && (
            <button
              type="button"
              onClick={onPreviewClip}
              className="inline-flex h-8 items-center gap-1 rounded-lg bg-cyan-600 px-2.5 text-[11px] font-semibold text-white whitespace-nowrap dark:bg-cyan-500 dark:text-zinc-950"
            >
              <Play className="h-3 w-3" />
              <span>Play</span>
            </button>
          )}
          <button
            type="button"
            aria-label="Close animations"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Glitches Tab (All Glitch Animations + 50-Style Glitch Lab) */}
      {tab === 'Glitches' ? (
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="flex shrink-0 items-center justify-between border-b border-zinc-200 px-3 py-2 dark:border-zinc-800">
            <div className="flex items-center gap-1 rounded-lg bg-zinc-100 p-0.5 dark:bg-zinc-900">
              <button
                type="button"
                onClick={() => setGlitchView('presets')}
                className={`rounded-md px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap transition-colors ${
                  glitchView === 'presets'
                    ? 'bg-fuchsia-600 text-white'
                    : 'text-zinc-600 dark:text-zinc-400'
                }`}
              >
                Glitch Animations ({GLITCH_ANIMATION_PRESETS.length})
              </button>
              <button
                type="button"
                onClick={() => setGlitchView('lab')}
                className={`rounded-md px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap transition-colors ${
                  glitchView === 'lab'
                    ? 'bg-fuchsia-600 text-white'
                    : 'text-zinc-600 dark:text-zinc-400'
                }`}
              >
                50-Style Glitch Lab
              </button>
            </div>
            {!clip && (
              <span className="hidden text-[11px] text-zinc-500 sm:inline">
                Select a clip to apply directly
              </span>
            )}
          </div>

          {glitchView === 'lab' ? (
            <GlitchLabSheet
              project={project}
              selectedClip={clip}
              playhead={playhead}
              initialTab="effects"
              embedded
              onClose={onClose}
              onUpdateClip={onUpdateClip}
              onUpdateProject={onUpdateProject}
              onAddClips={onAddClips}
              onNotify={onNotify}
            />
          ) : (
            <div key="glitches-presets-body" className="min-h-0 flex-1 overflow-y-auto p-3 text-xs">
              <p className="mb-2.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                All glitch entrance, exit, loop, and combo animations are organized here. Switch to 50-Style Glitch Lab for the full encyclopedia and overlays.
              </p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                {GLITCH_ANIMATION_PRESETS.map((preset) => {
                  const active = isPresetActive(preset);
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => applyPreset(preset)}
                      className={`flex min-h-[60px] flex-col items-start justify-between rounded-xl border p-2.5 text-left transition-colors ${
                        active
                          ? 'border-fuchsia-500 bg-fuchsia-500/12 text-fuchsia-700 dark:text-fuchsia-200'
                          : 'border-zinc-200 bg-zinc-50 hover:border-fuchsia-400/70 dark:border-zinc-800 dark:bg-[#09090B]'
                      }`}
                    >
                      <span className="flex w-full items-center gap-1.5 font-semibold text-zinc-900 dark:text-zinc-100">
                        <Zap className="h-3.5 w-3.5 shrink-0 text-fuchsia-500" />
                        <span className="truncate">{preset.name}</span>
                      </span>
                      <span className="mt-1 flex w-full items-center gap-1 text-[10px] text-zinc-500 dark:text-zinc-400">
                        <span className="truncate">{preset.type}</span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{preset.category}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          {/* Subcategory filter bar & Search for In / Out / Combo */}
          {(tab === 'In' || tab === 'Out' || tab === 'Combo') && (
            <div className="shrink-0 space-y-2 border-b border-zinc-200 px-3 py-2 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={`Search ${tab} animations...`}
                    aria-label={`Search ${tab} animations`}
                    className="h-8 w-full rounded-lg border border-zinc-200 bg-zinc-50 pr-2.5 pl-8 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-cyan-500 focus:outline-none dark:border-zinc-700 dark:bg-[#09090B] dark:text-zinc-100"
                  />
                </div>
                {clip && (
                  <label className="flex shrink-0 items-center gap-2 text-[11px] font-medium text-zinc-600 dark:text-zinc-300">
                    <span className="font-mono tabular-nums">
                      {(tab === 'In'
                        ? clip.animation.inDuration
                        : tab === 'Out'
                          ? clip.animation.outDuration
                          : clip.animation.comboDuration || 1.4
                      ).toFixed(2)}
                      s
                    </span>
                    <input
                      type="range"
                      min={0.2}
                      max={tab === 'Combo' ? 4.0 : 2.5}
                      step={0.05}
                      value={
                        tab === 'In'
                          ? clip.animation.inDuration
                          : tab === 'Out'
                            ? clip.animation.outDuration
                            : clip.animation.comboDuration || 1.4
                      }
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        onUpdateClip(clip.id, {
                          animation: {
                            ...clip.animation,
                            ...(tab === 'In'
                              ? { inDuration: val }
                              : tab === 'Out'
                                ? { outDuration: val }
                                : { comboDuration: val }),
                          },
                        });
                      }}
                      className="w-24 accent-cyan-500 sm:w-32"
                    />
                  </label>
                )}
              </div>

              <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                <button
                  type="button"
                  onClick={() => setGroupFilter('All')}
                  className={`shrink-0 rounded-md px-2.5 py-1 text-[11px] font-medium whitespace-nowrap transition-colors ${
                    groupFilter === 'All'
                      ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950'
                      : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800'
                  }`}
                >
                  All ({tabBasePresets.length})
                </button>
                {activeGroups.map((grp) => {
                  const count = tabBasePresets.filter((a) => a.group === grp).length;
                  return (
                    <button
                      key={grp}
                      type="button"
                      onClick={() => setGroupFilter(grp)}
                      className={`shrink-0 rounded-md px-2.5 py-1 text-[11px] font-medium whitespace-nowrap transition-colors ${
                        groupFilter === grp
                          ? 'bg-cyan-600 text-white dark:bg-cyan-500 dark:text-zinc-950'
                          : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800'
                      }`}
                    >
                      {grp} ({count})
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Body Content */}
          <div key={`${tab}-${groupFilter}`} className="min-h-0 flex-1 overflow-y-auto p-3 text-xs">
            {!clip && tab !== 'Library' && tab !== 'Keyframes' && (
              <p className="mb-2.5 text-[11px] text-amber-600 dark:text-amber-400">
                Browse all animations below. Select a clip on the timeline to apply one.
              </p>
            )}

            {tab === 'Keyframes' ? (
              !clip ? (
                <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-zinc-300 bg-zinc-50 p-6 text-center dark:border-zinc-700 dark:bg-[#09090B]">
                  <Diamond className="h-5 w-5 text-amber-500" />
                  <p className="font-semibold text-zinc-900 dark:text-zinc-100">
                    Select a clip to edit keyframes
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={kfProp}
                      onChange={(e) => setKfProp(e.target.value as Keyframe['property'])}
                      className="rounded-lg border border-zinc-300 bg-zinc-50 px-2.5 py-1.5 dark:border-zinc-700 dark:bg-[#222228]"
                    >
                      <option value="x">Position X</option>
                      <option value="y">Position Y</option>
                      <option value="scaleX">Scale X</option>
                      <option value="scaleY">Scale Y</option>
                      <option value="rotation">Rotation</option>
                      <option value="opacity">Opacity</option>
                      <option value="hue">Color Hue</option>
                    </select>

                    <select
                      value={kfEasing}
                      onChange={(e) => setKfEasing(e.target.value as EasingType)}
                      className="rounded-lg border border-zinc-300 bg-zinc-50 px-2.5 py-1.5 dark:border-zinc-700 dark:bg-[#222228]"
                    >
                      <option value="linear">Linear</option>
                      <option value="ease-in">Ease In (Accelerate)</option>
                      <option value="ease-out">Ease Out (Decelerate)</option>
                      <option value="ease-in-out">Ease In-Out</option>
                      <option value="bounce">Bounce</option>
                      <option value="bezier">Cubic Bezier</option>
                    </select>

                    <button
                      type="button"
                      onClick={insertKeyframeNow}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-amber-500 px-3 py-1.5 font-semibold text-zinc-950"
                    >
                      <Diamond className="h-3.5 w-3.5" />
                      Add ◆ at {localTime}s
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        onUpdateClip(clip.id, {
                          keyframes: [
                            { id: uid('kf'), timeOffset: 0, property: 'scaleX', value: 1.0, easing: 'ease-in-out' },
                            { id: uid('kf'), timeOffset: 0, property: 'scaleY', value: 1.0, easing: 'ease-in-out' },
                            { id: uid('kf'), timeOffset: Number((clip.duration * 0.85).toFixed(2)), property: 'scaleX', value: 1.24, easing: 'ease-out' },
                            { id: uid('kf'), timeOffset: Number((clip.duration * 0.85).toFixed(2)), property: 'scaleY', value: 1.24, easing: 'ease-out' },
                          ],
                        });
                      }}
                      className="rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-3 py-1.5 font-semibold text-cyan-700 dark:text-cyan-300"
                    >
                      Auto Smooth Zoom Keyframes
                    </button>
                  </div>

                  {clip.keyframes.length === 0 ? (
                    <p className="text-zinc-500">
                      1. Position playhead on clip · 2. Choose property & easing curve · 3. Tap Add ◆, then move playhead and adjust layer transform.
                    </p>
                  ) : (
                    <div className="space-y-1">
                      {clip.keyframes.map((kf) => (
                        <div
                          key={kf.id}
                          className="flex items-center justify-between rounded-lg border border-zinc-200 px-2.5 py-1.5 dark:border-zinc-800"
                        >
                          <span className="font-mono tabular-nums">
                            ◆ {kf.timeOffset}s · {kf.property} = {kf.value.toFixed(2)} ({kf.easing})
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateClip(clip.id, {
                                keyframes: clip.keyframes.filter((k) => k.id !== kf.id),
                              })
                            }
                            className="text-rose-500 hover:underline"
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )
            ) : tab === 'Library' ? (
              <div className="space-y-4">
                <div>
                  <h3 className="mb-2 flex items-center gap-1.5 font-semibold text-zinc-900 dark:text-zinc-100">
                    <Film className="h-4 w-4 text-violet-500" />
                    Animation Recipes
                  </h3>
                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {ANIMATION_RECIPES.map((rec) => (
                      <div
                        key={rec.id}
                        className="flex flex-col justify-between rounded-xl border border-zinc-200 bg-zinc-50 p-2.5 dark:border-zinc-800 dark:bg-[#09090B]"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                              {rec.title}
                            </span>
                            <span className="text-[10px] text-cyan-600 dark:text-cyan-400">
                              {rec.category}
                            </span>
                          </div>
                          <p className="mt-1 text-[11px] text-zinc-600 dark:text-zinc-400">
                            {rec.instructions}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => applyRecipe(rec)}
                          className="mt-2 self-start rounded-lg bg-cyan-600 px-2.5 py-1 text-[11px] font-semibold text-white dark:bg-cyan-500 dark:text-zinc-950"
                        >
                          {t.animationSuite.applyRecipe}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <h3 className="flex items-center gap-1.5 font-semibold text-zinc-900 dark:text-zinc-100">
                      <BookOpen className="h-4 w-4 text-cyan-500" />
                      Complete Catalogue ({filteredPresets.length})
                    </h3>
                    <input
                      type="search"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Filter all presets..."
                      className="rounded-lg border border-zinc-300 bg-zinc-50 px-2.5 py-1 text-xs dark:border-zinc-700 dark:bg-[#09090B]"
                    />
                  </div>
                  <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
                    <table className="w-full text-left text-[11px]">
                      <thead className="bg-zinc-100 dark:bg-[#222228]">
                        <tr>
                          <th className="p-2">Name</th>
                          <th className="p-2">Type</th>
                          <th className="p-2">Category</th>
                          <th className="p-2">Details</th>
                          <th className="p-2">Apply</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredPresets.map((a) => (
                          <tr key={a.id} className="border-t border-zinc-200 dark:border-zinc-800">
                            <td className="p-2 font-semibold whitespace-nowrap">{a.name}</td>
                            <td className="p-2 whitespace-nowrap">{a.isGlitch ? 'Glitch' : a.type}</td>
                            <td className="p-2 whitespace-nowrap">{a.category}</td>
                            <td className="p-2 text-zinc-600 dark:text-zinc-400">{a.description}</td>
                            <td className="p-2">
                              <button
                                type="button"
                                onClick={() => applyPreset(a)}
                                className="rounded bg-cyan-600 px-2 py-0.5 font-semibold text-white"
                              >
                                Use
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {/* Active selection detail strip */}
                {activePreset && (
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 pb-2 text-[11px] dark:border-zinc-800">
                    <div className="min-w-0 flex-1">
                      <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                        {activePreset.name}
                      </span>
                      <span className="mx-1.5 text-zinc-400">·</span>
                      <span className="text-cyan-700 dark:text-cyan-400">
                        {activePreset.group ? `${activePreset.group} · ` : ''}
                        {activePreset.category}
                      </span>
                      <p className="mt-0.5 text-zinc-500 dark:text-zinc-400">
                        {activePreset.description}
                      </p>
                    </div>
                  </div>
                )}

                {(tab === 'Camera' || tab === 'AI') && clip && (
                  <label className="flex items-center gap-3 text-[11px]">
                    <span>
                      {t.animationSuite.intensity} (
                      {Math.round(
                        (tab === 'Camera'
                          ? clip.animation.cameraIntensity
                          : clip.animation.aiMotionIntensity) * 100
                      )}
                      %)
                    </span>
                    <input
                      type="range"
                      min={0.1}
                      max={1}
                      step={0.05}
                      value={
                        tab === 'Camera'
                          ? clip.animation.cameraIntensity
                          : clip.animation.aiMotionIntensity
                      }
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        onUpdateClip(clip.id, {
                          animation: {
                            ...clip.animation,
                            ...(tab === 'Camera'
                              ? { cameraIntensity: val }
                              : { aiMotionIntensity: val }),
                          },
                        });
                      }}
                      className="w-40 accent-violet-500"
                    />
                  </label>
                )}

                {/* Preset Grid */}
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                  <button
                    type="button"
                    onClick={() => clearTabAnim(tab)}
                    className={`flex min-h-[54px] items-center justify-center rounded-xl border px-2.5 py-2 font-semibold transition-colors ${
                      !activePresetId
                        ? 'border-cyan-500 bg-cyan-500/12 text-cyan-700 dark:text-cyan-300'
                        : 'border-zinc-200 text-zinc-600 dark:border-zinc-800 dark:text-zinc-400'
                    }`}
                  >
                    {t.animationSuite.clearAnim}
                  </button>

                  {filteredPresets.map((preset) => {
                    const active = isPresetActive(preset);
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => applyPreset(preset)}
                        title={preset.description}
                        className={`flex min-h-[54px] flex-col items-start justify-center rounded-xl border px-2.5 py-2 text-left transition-colors ${
                          active
                            ? 'border-cyan-500 bg-cyan-500/12 text-cyan-700 dark:text-cyan-200'
                            : 'border-zinc-200 bg-zinc-50 hover:border-cyan-400/70 dark:border-zinc-800 dark:bg-[#09090B]'
                        }`}
                      >
                        <span className="flex w-full items-center gap-1.5 font-semibold text-zinc-900 dark:text-zinc-100">
                          {getGroupIcon(preset.group, preset.type)}
                          <span className="truncate">{preset.name}</span>
                        </span>
                        <span className="mt-0.5 w-full truncate text-[10px] text-zinc-500 dark:text-zinc-400">
                          {preset.category}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {filteredPresets.length === 0 && (
                  <p className="py-6 text-center text-zinc-500">
                    No animations matched &ldquo;{search}&rdquo;. Try clearing the search or filter.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
