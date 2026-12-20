import React from 'react';
import { Activity, Grid, RotateCcw, Sparkles, Upload, X } from 'lucide-react';
import type { BlendMode, Clip, ClipFitMode, MediaAsset, Project, SpeedCurvePreset, VoiceChangerPreset } from '../models/types';
import { ASPECT_RATIO_PRESETS, FILTER_PRESETS } from '../engine/canvasCompositor';
import { createDefaultAdjustments, createDefaultClip, detectBeatMarkers } from '../engine/timelineEngine';

export type ActivePanelKind =
  | null
  | 'speed'
  | 'adjust'
  | 'filters'
  | 'cutout'
  | 'volume'
  | 'opacity'
  | 'motionBlur'
  | 'stabilize'
  | 'style'
  | 'stickers'
  | 'effects'
  | 'ratio'
  | 'background'
  | 'audio';

interface ClipInspectorSheetsProps {
  panel: ActivePanelKind;
  project: Project;
  mediaMap: Map<string, MediaAsset>;
  selectedClip: Clip | null;
  playhead: number;
  onClose: () => void;
  onUpdateClip: (clipId: string, patch: Partial<Clip>) => void;
  onUpdateProject: (patch: Partial<Project>) => void;
  onAddClips: (clips: Clip[]) => void;
  onTriggerMediaImport: (targetType: 'video' | 'overlay' | 'audio') => void;
  onNotify?: (message: string) => void;
}

const SPEED_CURVES: Array<{ id: SpeedCurvePreset; label: string; points: Array<{ t: number; speed: number }> }> = [
  { id: 'none', label: 'Normal', points: [{ t: 0, speed: 1 }, { t: 1, speed: 1 }] },
  { id: 'montage', label: 'Montage', points: [{ t: 0, speed: 2.2 }, { t: 0.35, speed: 0.5 }, { t: 0.75, speed: 2.0 }, { t: 1, speed: 1 }] },
  { id: 'hero', label: 'Hero Time', points: [{ t: 0, speed: 1.5 }, { t: 0.5, speed: 0.35 }, { t: 1, speed: 1.8 }] },
  { id: 'bullet', label: 'Bullet', points: [{ t: 0, speed: 3.0 }, { t: 0.3, speed: 0.4 }, { t: 0.7, speed: 0.4 }, { t: 1, speed: 2.5 }] },
  { id: 'jump-cut', label: 'Jump Cut', points: [{ t: 0, speed: 2.0 }, { t: 0.5, speed: 0.6 }, { t: 1, speed: 2.0 }] },
  { id: 'flash-in', label: 'Flash In', points: [{ t: 0, speed: 3.0 }, { t: 0.4, speed: 1.0 }, { t: 1, speed: 1.0 }] },
  { id: 'flash-out', label: 'Flash Out', points: [{ t: 0, speed: 1.0 }, { t: 0.6, speed: 1.0 }, { t: 1, speed: 3.0 }] },
];

export const ClipInspectorSheets: React.FC<ClipInspectorSheetsProps> = ({
  panel,
  project,
  mediaMap,
  selectedClip,
  playhead,
  onClose,
  onUpdateClip,
  onUpdateProject,
  onAddClips,
  onTriggerMediaImport,
  onNotify,
}) => {
  if (!panel) return null;

  return (
    <div className="flex max-h-[40dvh] flex-col border-t border-zinc-200 bg-white dark:border-zinc-800 dark:bg-[#141418]">
      <div className="flex items-center justify-between border-b border-zinc-200 px-3 py-1.5 dark:border-zinc-800">
        <span className="text-xs font-semibold capitalize text-zinc-900 dark:text-zinc-100">
          {panel === 'motionBlur' ? 'Motion Blur' : panel}
        </span>
        <button
          type="button"
          aria-label="Close inspector"
          onClick={onClose}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3 text-xs">
        {panel === 'speed' && selectedClip && (
          <div className="space-y-3">
            <label className="flex items-center justify-between gap-3">
              <span className="font-semibold tabular-nums">Normal Speed: {selectedClip.speed.rate.toFixed(2)}x</span>
              <input
                type="range"
                min={0.2}
                max={5}
                step={0.1}
                value={selectedClip.speed.rate}
                onChange={(e) => {
                  const rate = Number(e.target.value);
                  const newDur = Math.max(0.4, Number((selectedClip.duration * (selectedClip.speed.rate / rate)).toFixed(2)));
                  onUpdateClip(selectedClip.id, {
                    duration: newDur,
                    speed: { ...selectedClip.speed, rate },
                  });
                }}
                className="w-44 accent-cyan-500"
              />
            </label>
            <p className="font-semibold">Bezier Speed Curve Presets</p>
            <div className="flex flex-wrap gap-1.5">
              {SPEED_CURVES.map((sc) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() =>
                    onUpdateClip(selectedClip.id, {
                      speed: { ...selectedClip.speed, curvePreset: sc.id, curvePoints: sc.points },
                    })
                  }
                  className={`min-h-[34px] rounded-lg border px-3 py-1.5 font-semibold ${
                    selectedClip.speed.curvePreset === sc.id
                      ? 'border-cyan-500 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                      : 'border-zinc-200 dark:border-zinc-800'
                  }`}
                >
                  {sc.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {panel === 'adjust' && selectedClip && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => onUpdateClip(selectedClip.id, { adjust: createDefaultAdjustments() })}
                className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-zinc-200 px-2.5 py-1 font-semibold text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Reset Color Grade</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateProject({
                    clips: project.clips.map((c) =>
                      c.type === 'video' || c.type === 'photo'
                        ? {
                            ...c,
                            adjust: { ...selectedClip.adjust },
                            filterId: selectedClip.filterId,
                            filterIntensity: selectedClip.filterIntensity,
                          }
                        : c
                    ),
                  })
                }
                className="inline-flex min-h-[32px] items-center gap-1 rounded-lg bg-cyan-600 px-3 py-1 font-semibold text-white hover:bg-cyan-500 dark:bg-cyan-500 dark:text-zinc-950"
              >
                <span>Apply Grade to All Video Clips</span>
              </button>
            </div>
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {(
                [
                  ['brightness', 'Brightness', -100, 100],
                  ['contrast', 'Contrast', -100, 100],
                  ['saturation', 'Saturation', -100, 100],
                  ['exposure', 'Exposure', -100, 100],
                  ['highlights', 'Highlights', -100, 100],
                  ['shadows', 'Shadows', -100, 100],
                  ['temperature', 'Temperature', -100, 100],
                  ['hue', 'Hue Shift', -180, 180],
                  ['sharpen', 'Sharpen', 0, 100],
                  ['vignette', 'Vignette', 0, 100],
                ] as const
              ).map(([key, label, min, max]) => (
                <label key={key} className="flex flex-col gap-1">
                  <span className="flex justify-between">
                    <span>{label}</span>
                    <span className="font-mono tabular-nums">{selectedClip.adjust[key]}</span>
                  </span>
                  <input
                    type="range"
                    min={min}
                    max={max}
                    value={selectedClip.adjust[key]}
                    onChange={(e) =>
                      onUpdateClip(selectedClip.id, {
                        adjust: { ...selectedClip.adjust, [key]: Number(e.target.value) },
                      })
                    }
                    className="accent-cyan-500"
                  />
                </label>
              ))}
            </div>
          </div>
        )}

        {panel === 'filters' && (() => {
          const target = selectedClip || project.clips.find((c) => c.type === 'video' || c.type === 'photo');
          return (
            <div className="space-y-3">
              {target && (
                <label className="flex items-center justify-between gap-3 rounded-xl border border-zinc-200 px-3 py-2 dark:border-zinc-800">
                  <span className="font-semibold tabular-nums">
                    Filter Intensity: {Math.round((target.filterIntensity ?? 1) * 100)}%
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={target.filterIntensity ?? 1}
                    onChange={(e) =>
                      onUpdateClip(target.id, { filterIntensity: Number(e.target.value) })
                    }
                    className="w-40 accent-cyan-500"
                  />
                </label>
              )}
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {FILTER_PRESETS.map((f) => {
                  const isActive = target?.filterId === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      disabled={!target}
                      onClick={() => target && onUpdateClip(target.id, { filterId: f.id })}
                      className={`min-h-[42px] rounded-xl border px-3 py-2 font-semibold ${
                        isActive
                          ? 'border-cyan-500 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                          : 'border-zinc-200 dark:border-zinc-800'
                      }`}
                    >
                      {f.name}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })()}

        {panel === 'cutout' && selectedClip && (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  onUpdateClip(selectedClip.id, {
                    cutout: { ...selectedClip.cutout, enabled: !selectedClip.cutout.enabled, mode: 'smart' },
                  })
                }
                className={`min-h-[40px] rounded-xl border px-3.5 py-2 font-semibold ${
                  selectedClip.cutout.enabled && selectedClip.cutout.mode === 'smart'
                    ? 'border-cyan-500 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                    : 'border-zinc-200 dark:border-zinc-800'
                }`}
              >
                AI Smart Cutout (Subject Isolation)
              </button>

              <button
                type="button"
                onClick={() =>
                  onUpdateClip(selectedClip.id, {
                    cutout: { ...selectedClip.cutout, enabled: true, mode: 'chroma' },
                  })
                }
                className={`min-h-[40px] rounded-xl border px-3.5 py-2 font-semibold ${
                  selectedClip.cutout.enabled && selectedClip.cutout.mode === 'chroma'
                    ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    : 'border-zinc-200 dark:border-zinc-800'
                }`}
              >
                Chroma Key (Green Screen)
              </button>
            </div>
            {selectedClip.cutout.enabled && selectedClip.cutout.mode === 'chroma' && (
              <div className="flex flex-wrap items-center gap-4">
                <label className="flex items-center gap-2">
                  <span>Key Color</span>
                  <input
                    type="color"
                    value={selectedClip.cutout.chromaColor}
                    onChange={(e) =>
                      onUpdateClip(selectedClip.id, {
                        cutout: { ...selectedClip.cutout, chromaColor: e.target.value },
                      })
                    }
                  />
                </label>
                <label className="flex items-center gap-2">
                  <span>Tolerance ({selectedClip.cutout.tolerance}%)</span>
                  <input
                    type="range"
                    min={5}
                    max={95}
                    value={selectedClip.cutout.tolerance}
                    onChange={(e) =>
                      onUpdateClip(selectedClip.id, {
                        cutout: { ...selectedClip.cutout, tolerance: Number(e.target.value) },
                      })
                    }
                    className="accent-emerald-500"
                  />
                </label>
              </div>
            )}
          </div>
        )}

        {(panel === 'volume' || panel === 'audio') && (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onTriggerMediaImport('audio')}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 font-semibold text-white"
              >
                <Upload className="h-3.5 w-3.5" />
                Import Local Audio
              </button>
              <button
                type="button"
                onClick={() => {
                  const audioClip =
                    selectedClip?.type === 'audio'
                      ? selectedClip
                      : project.clips.find((c) => c.type === 'audio');
                  if (!audioClip) return;
                  const realWave = audioClip.mediaId ? mediaMap.get(audioClip.mediaId)?.waveform : undefined;
                  const wave =
                    realWave && realWave.length >= 4
                      ? realWave
                      : Array.from({ length: 48 }, (_, i) =>
                          Number((0.2 + 0.78 * Math.abs(Math.sin(i * 0.55))).toFixed(2))
                        );
                  const markers = detectBeatMarkers(wave, audioClip.duration);
                  onUpdateClip(audioClip.id, { beatMarkers: markers });
                }}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3.5 py-2 font-semibold text-amber-700 dark:text-amber-300"
              >
                <Activity className="h-3.5 w-3.5" />
                Auto-Beat Sync Markers
              </button>
            </div>
            {selectedClip && (
              <div className="grid gap-3 sm:grid-cols-3">
                <label className="block">
                  <span>Volume ({Math.round(selectedClip.volume * 100)}%)</span>
                  <input
                    type="range"
                    min={0}
                    max={2}
                    step={0.05}
                    value={selectedClip.volume}
                    onChange={(e) => onUpdateClip(selectedClip.id, { volume: Number(e.target.value) })}
                    className="w-full accent-emerald-500"
                  />
                </label>
                <label className="block">
                  <span>Fade In ({selectedClip.fadeIn.toFixed(1)}s)</span>
                  <input
                    type="range"
                    min={0}
                    max={3}
                    step={0.1}
                    value={selectedClip.fadeIn}
                    onChange={(e) => onUpdateClip(selectedClip.id, { fadeIn: Number(e.target.value) })}
                    className="w-full accent-emerald-500"
                  />
                </label>
                <label className="block">
                  <span>Voice Changer</span>
                  <select
                    value={selectedClip.voiceChanger}
                    onChange={(e) =>
                      onUpdateClip(selectedClip.id, { voiceChanger: e.target.value as VoiceChangerPreset })
                    }
                    className="mt-1 w-full rounded-lg border border-zinc-300 bg-zinc-50 px-2 py-1 dark:border-zinc-700 dark:bg-[#222228]"
                  >
                    <option value="none">None</option>
                    <option value="deep">Deep</option>
                    <option value="chipmunk">Chipmunk</option>
                    <option value="robot">Robot</option>
                    <option value="radio">Radio</option>
                    <option value="echo">Echo</option>
                  </select>
                </label>
              </div>
            )}
          </div>
        )}

        {panel === 'opacity' && selectedClip && (
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span>Opacity ({Math.round(selectedClip.transform.opacity * 100)}%)</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={selectedClip.transform.opacity}
                onChange={(e) =>
                  onUpdateClip(selectedClip.id, {
                    transform: { ...selectedClip.transform, opacity: Number(e.target.value) },
                  })
                }
                className="mt-1 w-full accent-cyan-500"
              />
            </label>
            <label className="block">
              <span>Blend Mode</span>
              <select
                value={selectedClip.blendMode}
                onChange={(e) => onUpdateClip(selectedClip.id, { blendMode: e.target.value as BlendMode })}
                className="mt-1 w-full rounded-lg border border-zinc-300 bg-zinc-50 px-2 py-1.5 dark:border-zinc-700 dark:bg-[#222228]"
              >
                <option value="normal">Normal</option>
                <option value="screen">Screen</option>
                <option value="multiply">Multiply</option>
                <option value="overlay">Overlay</option>
                <option value="add">Add</option>
                <option value="soft-light">Soft Light</option>
              </select>
            </label>
          </div>
        )}

        {(panel === 'motionBlur' || panel === 'stabilize') && selectedClip && (
          <label className="block">
            <span className="font-semibold">
              {panel === 'motionBlur'
                ? `Directional Motion Blur: ${selectedClip.motionBlur}%`
                : `Optical Flow Stabilization Crop: ${selectedClip.stabilize}%`}
            </span>
            <input
              type="range"
              min={0}
              max={100}
              value={panel === 'motionBlur' ? selectedClip.motionBlur : selectedClip.stabilize}
              onChange={(e) =>
                onUpdateClip(
                  selectedClip.id,
                  panel === 'motionBlur'
                    ? { motionBlur: Number(e.target.value) }
                    : { stabilize: Number(e.target.value) }
                )
              }
              className="mt-2 w-full accent-cyan-500"
            />
          </label>
        )}

        {panel === 'style' && selectedClip && (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              { id: 'neon-style', label: 'AI Cyber Neon', filter: 'cyber-teal', blur: 10 },
              { id: 'noir-style', label: 'Cinema Noir', filter: 'noir-bw', blur: 0 },
              { id: 'vintage-style', label: '35mm Retro', filter: 'vintage-film', blur: 5 },
              { id: 'hdr-style', label: 'HDR Studio', filter: 'vivid-pop', blur: 0 },
            ].map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() =>
                  onUpdateClip(selectedClip.id, {
                    filterId: s.filter,
                    motionBlur: s.blur,
                  })
                }
                className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-zinc-200 px-3 py-2 font-semibold hover:border-violet-500 dark:border-zinc-800"
              >
                <Sparkles className="h-3.5 w-3.5 text-violet-500" />
                <span>{s.label}</span>
              </button>
            ))}
          </div>
        )}

        {panel === 'effects' && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {[
                { kind: 'light-leak', label: 'Light Leak', desc: 'Warm anamorphic lens glow' },
                { kind: 'warm-bloom', label: 'Warm Bloom', desc: 'Soft golden atmospheric haze' },
                { kind: 'soft-vignette', label: 'Soft Vignette', desc: 'Balanced cinema edge falloff' },
              ].map((ef) => (
                <button
                  key={ef.kind}
                  type="button"
                  onClick={() => {
                    onAddClips([
                      createDefaultClip({
                        trackId: 'track_effect',
                        type: 'effect',
                        name: ef.label,
                        startTime: Number(playhead.toFixed(2)),
                        duration: 3.5,
                        effectKind: ef.kind,
                        effectIntensity: 0.8,
                      }),
                    ]);
                    onNotify?.(`Added ${ef.label} effect`);
                  }}
                  className="flex min-h-[54px] flex-col items-start justify-center rounded-xl border border-zinc-200 px-3 py-2 text-left transition-colors hover:border-cyan-500 dark:border-zinc-800"
                >
                  <span className="font-semibold text-zinc-900 dark:text-zinc-100">{ef.label}</span>
                  <span className="text-[10px] text-zinc-500 dark:text-zinc-400">{ef.desc}</span>
                </button>
              ))}
            </div>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              All 50 Glitch styles are now inside Animations → Glitches and Transitions → Glitches.
            </p>
          </div>
        )}

        {panel === 'stickers' && (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              { kind: 'hud-reticle', label: 'HUD Tracking Reticle' },
              { kind: 'live-badge', label: 'REC Live Badge' },
              { kind: 'animated-chart', label: 'Animated Bar Chart' },
              { kind: 'callout-arrow', label: 'Callout Arrow' },
            ].map((st) => (
              <button
                key={st.kind}
                type="button"
                onClick={() =>
                  onAddClips([
                    createDefaultClip({
                      trackId: 'track_sticker',
                      type: 'sticker',
                      name: st.label,
                      startTime: Number(playhead.toFixed(2)),
                      duration: 3.5,
                      stickerKind: st.kind,
                    }),
                  ])
                }
                className="min-h-[42px] rounded-xl border border-zinc-200 px-3 py-2 font-semibold hover:border-amber-500 dark:border-zinc-800"
              >
                {st.label}
              </button>
            ))}
          </div>
        )}

        {panel === 'ratio' && (
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-7">
              {ASPECT_RATIO_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onUpdateProject({ aspectRatio: preset.id })}
                  className={`flex min-h-[54px] flex-col items-center justify-center gap-0.5 rounded-xl border px-2 py-1.5 font-semibold ${
                    project.aspectRatio === preset.id
                      ? 'border-cyan-500 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                      : 'border-zinc-200 dark:border-zinc-800'
                  }`}
                >
                  <span className="text-xs font-bold tabular-nums">{preset.label}</span>
                  <span className="text-[10px] font-medium text-zinc-500 dark:text-zinc-400">
                    {preset.tag}
                  </span>
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 dark:border-zinc-800 dark:bg-[#09090B]">
              <div className="flex items-center gap-1.5">
                <span className="font-semibold text-zinc-600 dark:text-zinc-400">Framing:</span>
                {(['cover', 'contain'] as ClipFitMode[]).map((mode) => {
                  const activeMode = selectedClip?.fitMode ?? project.defaultFitMode ?? 'cover';
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => {
                        if (selectedClip && (selectedClip.type === 'video' || selectedClip.type === 'photo' || selectedClip.type === 'overlay')) {
                          onUpdateClip(selectedClip.id, { fitMode: mode });
                        } else {
                          onUpdateProject({ defaultFitMode: mode });
                        }
                      }}
                      className={`min-h-[32px] rounded-lg border px-2.5 py-1 font-semibold capitalize ${
                        activeMode === mode
                          ? 'border-cyan-500 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                          : 'border-zinc-200 dark:border-zinc-700'
                      }`}
                    >
                      {mode === 'cover' ? 'Fill (Crop)' : 'Fit (Blur Fill)'}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => onUpdateProject({ showSafeZones: !project.showSafeZones })}
                className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border px-2.5 py-1 font-semibold ${
                  project.showSafeZones
                    ? 'border-cyan-500 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                    : 'border-zinc-200 dark:border-zinc-700'
                }`}
              >
                <Grid className="h-3.5 w-3.5" />
                <span>Safe Zone Guides</span>
              </button>
            </div>
          </div>
        )}

        {panel === 'background' && (
          <div className="flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-2">
              <span>Canvas Color</span>
              <input
                type="color"
                value={project.backgroundColor}
                onChange={(e) => onUpdateProject({ backgroundColor: e.target.value })}
                className="h-8 w-10 cursor-pointer rounded"
              />
            </label>
            <label className="flex items-center gap-2">
              <span>Ambient Gradient Glow ({project.backgroundBlur}%)</span>
              <input
                type="range"
                min={0}
                max={100}
                value={project.backgroundBlur}
                onChange={(e) => onUpdateProject({ backgroundBlur: Number(e.target.value) })}
                className="w-36 accent-cyan-500"
              />
            </label>
          </div>
        )}
      </div>
    </div>
  );
};
