import React, { useMemo, useState } from 'react';
import { BookOpen, Camera, Diamond, Film, Play, Sparkles, Wand2, X } from 'lucide-react';
import type { Clip, EasingType, Keyframe } from '../models/types';
import type { TranslationDict } from '../i18n/translations';
import {
  ANIMATION_LIBRARY,
  ANIMATION_RECIPES,
  type AnimationRecipe,
  type AnimationType,
} from '../engine/animationLibrary';
import { uid } from '../engine/timelineEngine';

interface AnimationStudioSheetProps {
  t: TranslationDict;
  clip: Clip;
  playhead: number;
  onClose: () => void;
  onUpdateClip: (clipId: string, patch: Partial<Clip>) => void;
  onPreviewClip?: () => void;
}

export const AnimationStudioSheet: React.FC<AnimationStudioSheetProps> = ({
  t,
  clip,
  playhead,
  onClose,
  onUpdateClip,
  onPreviewClip,
}) => {
  const [tab, setTab] = useState<
    'In' | 'Out' | 'Combo' | 'Loop' | 'Camera' | 'Keyframes' | 'AI' | 'Library'
  >('In');
  const [search, setSearch] = useState('');
  const [kfProp, setKfProp] = useState<Keyframe['property']>('x');
  const [kfEasing, setKfEasing] = useState<EasingType>('ease-in-out');

  const localTime = Math.max(0, Math.min(clip.duration, Number((playhead - clip.startTime).toFixed(2))));

  const filteredByTab = useMemo(() => {
    if (tab === 'Library') {
      const q = search.trim().toLowerCase();
      return q
        ? ANIMATION_LIBRARY.filter(
            (a) =>
              a.name.toLowerCase().includes(q) ||
              a.category.toLowerCase().includes(q) ||
              a.type.toLowerCase().includes(q) ||
              a.bestApplication.toLowerCase().includes(q)
          )
        : ANIMATION_LIBRARY;
    }
    const targetTypes: AnimationType[] =
      tab === 'Camera'
        ? ['Camera', 'Photo']
        : tab === 'In' && clip.type === 'text'
          ? ['In', 'Text']
          : [tab as AnimationType];
    return ANIMATION_LIBRARY.filter((a) => targetTypes.includes(a.type));
  }, [tab, search, clip.type]);

  const applyPresetId = (id: string | undefined, type: AnimationType) => {
    const anim = { ...clip.animation };
    if (type === 'In' || type === 'Text') anim.inId = id;
    else if (type === 'Out') anim.outId = id;
    else if (type === 'Combo') anim.comboId = id;
    else if (type === 'Loop') anim.loopId = id;
    else if (type === 'Camera' || type === 'Photo') anim.cameraId = id;
    else if (type === 'AI') anim.aiMotionId = id;
    onUpdateClip(clip.id, { animation: anim });
  };

  const applyRecipe = (recipe: AnimationRecipe) => {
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
    const val = kfProp === 'hue' ? 45 : clip.transform[kfProp];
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

  const activePresetId =
    tab === 'In'
      ? clip.animation.inId
      : tab === 'Out'
        ? clip.animation.outId
        : tab === 'Combo'
          ? clip.animation.comboId
          : tab === 'Loop'
            ? clip.animation.loopId
            : tab === 'Camera'
              ? clip.animation.cameraId
              : clip.animation.aiMotionId;

  return (
    <div className="flex max-h-[44dvh] flex-col border-t border-zinc-200 bg-white dark:border-zinc-800 dark:bg-[#141418]">
      {/* Tab Strip */}
      <div className="flex items-center justify-between border-b border-zinc-200 px-3 py-1.5 dark:border-zinc-800">
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
          {(
            [
              { id: 'In', label: t.animationSuite.inAnim },
              { id: 'Out', label: t.animationSuite.outAnim },
              { id: 'Combo', label: t.animationSuite.comboAnim },
              { id: 'Loop', label: t.animationSuite.loopAnim },
              { id: 'Camera', label: t.animationSuite.cameraAnim },
              { id: 'Keyframes', label: t.animationSuite.keyframes },
              { id: 'AI', label: t.animationSuite.aiMotion },
              { id: 'Library', label: t.animationSuite.libraryRecipes },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`min-h-[34px] shrink-0 rounded-lg px-2.5 text-xs font-semibold whitespace-nowrap ${
                tab === item.id
                  ? 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                  : 'text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className="ml-2 flex shrink-0 items-center gap-1">
          {onPreviewClip && (
            <button
              type="button"
              onClick={onPreviewClip}
              className="inline-flex h-8 items-center gap-1 rounded-lg bg-cyan-600 px-2.5 text-[11px] font-semibold text-white dark:bg-cyan-500 dark:text-zinc-950"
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

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-3 text-xs">
        {tab === 'Keyframes' ? (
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
                  // Professional smooth pan + zoom keyframe example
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
        ) : tab === 'Library' ? (
          <div className="space-y-4">
            {/* Professional Recipes */}
            <div>
              <h3 className="mb-2 flex items-center gap-1.5 font-semibold text-zinc-900 dark:text-zinc-100">
                <Film className="h-4 w-4 text-violet-500" />
                Professional Animation Recipes
              </h3>
              <div className="grid gap-2 sm:grid-cols-2">
                {ANIMATION_RECIPES.map((rec) => (
                  <div
                    key={rec.id}
                    className="flex flex-col justify-between rounded-xl border border-zinc-200 bg-zinc-50 p-2.5 dark:border-zinc-800 dark:bg-[#09090B]"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-zinc-900 dark:text-zinc-100">{rec.title}</span>
                        <span className="text-[10px] text-cyan-600 dark:text-cyan-400">{rec.category}</span>
                      </div>
                      <p className="mt-1 text-[11px] text-zinc-600 dark:text-zinc-400">{rec.instructions}</p>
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

            {/* Complete Animation Catalogue Table */}
            <div>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <h3 className="flex items-center gap-1.5 font-semibold text-zinc-900 dark:text-zinc-100">
                  <BookOpen className="h-4 w-4 text-cyan-500" />
                  Complete Animation Catalogue ({filteredByTab.length})
                </h3>
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter presets..."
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
                      <th className="p-2">Visual Movement</th>
                      <th className="p-2">Rec. Duration</th>
                      <th className="p-2">Apply</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredByTab.map((a) => (
                      <tr key={a.id} className="border-t border-zinc-200 dark:border-zinc-800">
                        <td className="p-2 font-semibold">{a.name}</td>
                        <td className="p-2">{a.type}</td>
                        <td className="p-2">{a.category}</td>
                        <td className="p-2 text-zinc-600 dark:text-zinc-400">{a.visualMovement}</td>
                        <td className="p-2 font-mono tabular-nums">{a.recommendedDuration}</td>
                        <td className="p-2">
                          <button
                            type="button"
                            onClick={() => applyPresetId(a.id, a.type)}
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
            {/* Intensity / Duration Controls */}
            {(tab === 'In' || tab === 'Out') && (
              <label className="flex items-center gap-3">
                <span>
                  {t.animationSuite.duration} (
                  {(tab === 'In' ? clip.animation.inDuration : clip.animation.outDuration).toFixed(2)}s)
                </span>
                <input
                  type="range"
                  min={0.2}
                  max={2.5}
                  step={0.05}
                  value={tab === 'In' ? clip.animation.inDuration : clip.animation.outDuration}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    onUpdateClip(clip.id, {
                      animation: {
                        ...clip.animation,
                        ...(tab === 'In' ? { inDuration: val } : { outDuration: val }),
                      },
                    });
                  }}
                  className="w-40 accent-cyan-500"
                />
              </label>
            )}
            {(tab === 'Camera' || tab === 'AI') && (
              <label className="flex items-center gap-3">
                <span>
                  {t.animationSuite.intensity} (
                  {Math.round(
                    (tab === 'Camera' ? clip.animation.cameraIntensity : clip.animation.aiMotionIntensity) * 100
                  )}
                  %)
                </span>
                <input
                  type="range"
                  min={0.1}
                  max={1}
                  step={0.05}
                  value={tab === 'Camera' ? clip.animation.cameraIntensity : clip.animation.aiMotionIntensity}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    onUpdateClip(clip.id, {
                      animation: {
                        ...clip.animation,
                        ...(tab === 'Camera' ? { cameraIntensity: val } : { aiMotionIntensity: val }),
                      },
                    });
                  }}
                  className="w-40 accent-violet-500"
                />
              </label>
            )}

            {/* Presets Grid */}
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-5">
              <button
                type="button"
                onClick={() => applyPresetId(undefined, tab as AnimationType)}
                className={`min-h-[42px] rounded-xl border px-2.5 py-2 font-semibold ${
                  !activePresetId
                    ? 'border-cyan-500 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                    : 'border-zinc-200 dark:border-zinc-800'
                }`}
              >
                {t.animationSuite.clearAnim}
              </button>
              {filteredByTab.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPresetId(preset.id, preset.type)}
                  className={`flex min-h-[42px] flex-col items-start justify-center rounded-xl border px-2.5 py-1.5 text-left transition-colors ${
                    activePresetId === preset.id
                      ? 'border-cyan-500 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                      : 'border-zinc-200 bg-zinc-50 hover:border-cyan-400 dark:border-zinc-800 dark:bg-[#09090B]'
                  }`}
                >
                  <span className="flex w-full items-center gap-1 font-semibold">
                    {preset.type === 'Camera' && <Camera className="h-3 w-3 shrink-0 text-cyan-500" />}
                    {preset.type === 'AI' && <Wand2 className="h-3 w-3 shrink-0 text-violet-500" />}
                    {preset.type === 'Combo' && <Sparkles className="h-3 w-3 shrink-0 text-amber-500" />}
                    <span className="truncate">{preset.name}</span>
                  </span>
                  <span className="truncate text-[10px] text-zinc-500">{preset.category}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
