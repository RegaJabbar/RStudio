import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronLeft,
  Copy,
  Layers,
  Search,
  Sparkles,
  Type,
  Wand2,
  X,
  Zap,
} from 'lucide-react';
import type { Clip, Project, TextVisualEffect, TransitionPresetId } from '../models/types';
import {
  GLITCH_CATALOG_50,
  GLITCH_PARTS,
  GLITCH_PRO_COMBINATIONS,
  GLITCH_TEXT_TECH_SPECS,
  type ComboGenre,
  type GlitchPartId,
  type GlitchProCombo,
  type GlitchStyleEntry,
} from '../engine/glitchCatalog50';
import { createDefaultClip } from '../engine/timelineEngine';
import { applyTransitionBetweenClips, listClipPairsOnProject } from '../engine/transitionEngine';

type LabTab = 'effects' | 'transitions' | 'text' | 'combos' | 'encyclopedia';

const COMBO_GENRES: ComboGenre[] = [
  'Gaming',
  'FPS',
  'Racing',
  'Fighting',
  'Horror',
  'YouTube Intros',
  'YouTube Outros',
  'Trailers',
  'Cyberpunk',
  'Music Videos',
  'Short-Form',
  'Logo Reveals',
];

const EFFECT_PARTS: Array<{ id: 'all' | GlitchPartId; label: string }> = [
  { id: 'all', label: 'All (37)' },
  { id: 'digital', label: 'Digital' },
  { id: 'tv_analog', label: 'TV / Analog' },
  { id: 'motion_shake', label: 'Motion' },
  { id: 'distortion', label: 'Distortion' },
  { id: 'flicker_flash', label: 'Flicker' },
  { id: 'advanced', label: 'Advanced' },
];

const AVAILABILITY_COLORS: Record<GlitchStyleEntry['availability'], string> = {
  'Built-in Common': 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  'Manual Recreation': 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300',
  'Version/Pro-Dependent + Manual Fallback':
    'border-fuchsia-500/40 bg-fuchsia-500/10 text-fuchsia-700 dark:text-fuchsia-300',
};

interface GlitchLabSheetProps {
  project: Project;
  selectedClip: Clip | null;
  playhead: number;
  initialTab?: LabTab;
  embedded?: boolean;
  onClose: () => void;
  onUpdateClip: (clipId: string, patch: Partial<Clip>) => void;
  onUpdateProject: (patch: Partial<Project>) => void;
  onAddClips: (clips: Clip[]) => void;
  onNotify?: (message: string) => void;
}

export const GlitchLabSheet: React.FC<GlitchLabSheetProps> = ({
  project,
  selectedClip,
  playhead,
  initialTab = 'effects',
  embedded = false,
  onClose,
  onUpdateClip,
  onUpdateProject,
  onAddClips,
  onNotify,
}) => {
  const [tab, setTab] = useState<LabTab>(initialTab);
  const [partFilter, setPartFilter] = useState<'all' | GlitchPartId>('all');
  const [genreFilter, setGenreFilter] = useState<'All' | ComboGenre>('All');
  const [query, setQuery] = useState('');
  const [detailEntry, setDetailEntry] = useState<GlitchStyleEntry | null>(null);
  const [showTextMatrix, setShowTextMatrix] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const notify = (msg: string) => {
    onNotify?.(msg);
  };

  const normalizedQuery = query.trim().toLowerCase();

  const effectEntries = useMemo(() => {
    return GLITCH_CATALOG_50.filter((e) => {
      if (e.kind !== 'effect') return false;
      if (partFilter !== 'all' && e.part !== partFilter) return false;
      if (!normalizedQuery) return true;
      return (
        e.name.toLowerCase().includes(normalizedQuery) ||
        e.partLabel.toLowerCase().includes(normalizedQuery) ||
        e.description.toLowerCase().includes(normalizedQuery) ||
        String(e.number) === normalizedQuery
      );
    });
  }, [partFilter, normalizedQuery]);

  const transitionEntries = useMemo(
    () =>
      GLITCH_CATALOG_50.filter(
        (e) =>
          e.kind === 'transition' &&
          (!normalizedQuery ||
            e.name.toLowerCase().includes(normalizedQuery) ||
            e.description.toLowerCase().includes(normalizedQuery))
      ),
    [normalizedQuery]
  );

  const textEntries = useMemo(
    () =>
      GLITCH_CATALOG_50.filter(
        (e) =>
          e.kind === 'text' &&
          (!normalizedQuery ||
            e.name.toLowerCase().includes(normalizedQuery) ||
            e.description.toLowerCase().includes(normalizedQuery))
      ),
    [normalizedQuery]
  );

  const filteredCombos = useMemo(() => {
    return GLITCH_PRO_COMBINATIONS.filter((c) => {
      if (genreFilter !== 'All' && c.genre !== genreFilter) return false;
      if (!normalizedQuery) return true;
      return (
        c.name.toLowerCase().includes(normalizedQuery) ||
        c.genre.toLowerCase().includes(normalizedQuery) ||
        c.bestApplication.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [genreFilter, normalizedQuery]);

  const encyclopediaEntries = useMemo(() => {
    return GLITCH_CATALOG_50.filter((e) => {
      if (!normalizedQuery) return true;
      return (
        e.name.toLowerCase().includes(normalizedQuery) ||
        e.category.toLowerCase().includes(normalizedQuery) ||
        e.partLabel.toLowerCase().includes(normalizedQuery) ||
        e.bestUsage.toLowerCase().includes(normalizedQuery) ||
        String(e.number) === normalizedQuery
      );
    });
  }, [normalizedQuery]);

  const applyEffectClip = (entry: GlitchStyleEntry) => {
    const start = Number(playhead.toFixed(2));
    const clip = createDefaultClip({
      trackId: 'track_effect',
      type: 'effect',
      name: `#${entry.number} ${entry.name}`,
      startTime: start,
      duration: Math.max(0.4, Math.min(4.0, entry.defaultDuration * 2.2)),
      effectKind: entry.effectKind || entry.id,
      effectIntensity: entry.defaultIntensity,
    });
    onAddClips([clip]);
    notify(`Applied ${entry.name} (${Math.round(entry.defaultIntensity * 100)}%)`);
  };

  const applyTransitionPreset = (presetId: TransitionPresetId, label: string, duration = 0.35, intensity = 0.9) => {
    const pairs = listClipPairsOnProject(project);
    if (pairs.length > 0) {
      const target = pairs[0];
      const next = applyTransitionBetweenClips(project, target.fromClip.id, target.toClip.id, {
        presetId,
        duration,
        intensity,
      });
      onUpdateProject({ clips: next.clips });
      notify(`Applied ${label} between clips`);
      return;
    }

    const fallbackClip =
      selectedClip && (selectedClip.type === 'video' || selectedClip.type === 'photo' || selectedClip.type === 'overlay')
        ? selectedClip
        : project.clips.find((c) => c.type === 'video' || c.type === 'photo');

    if (fallbackClip) {
      onUpdateClip(fallbackClip.id, {
        transitionIn: {
          presetId,
          duration,
          intensity,
          bezier: [0.42, 0, 0.58, 1],
        },
      });
      notify(`Set ${label} on ${fallbackClip.name}`);
    } else {
      notify('Add a video clip first to apply transitions');
    }
  };

  const applyTextPreset = (entry: GlitchStyleEntry, sampleOverride?: string) => {
    const start = Number(playhead.toFixed(2));
    const visualEffect = (entry.textVisualEffect || 'glitch') as TextVisualEffect;
    const isError = entry.textAnimId === 'in-error-text';
    const isStatic = entry.textAnimId === 'in-static-noise';
    const clip = createDefaultClip({
      trackId: 'track_text',
      type: 'text',
      name: `#${entry.number} ${entry.name}`,
      startTime: start,
      duration: Math.max(2.0, entry.defaultDuration + 1.4),
      textContent:
        sampleOverride ||
        (isError
          ? 'SYSTEM ERROR 404'
          : isStatic
            ? 'SIGNAL LOST'
            : entry.textAnimId === 'in-sliced-text-glitch'
              ? 'SLICE IMPACT'
              : entry.textAnimId === 'in-corrupted-text'
                ? 'DATA CORRUPTED'
                : entry.textAnimId === 'in-pixel-dissolve'
                  ? 'PIXEL REALITY'
                  : 'GLITCH MODE'),
      textStyle: {
        fontSize: 44,
        fontWeight: 900,
        fontFamily: isError || isStatic ? 'JetBrains Mono' : 'Impact',
        color: isError ? '#FEE2E2' : '#FFFFFF',
        bgColor: '#09090B',
        bgOpacity: isError || isStatic ? 0.72 : 0.18,
        bgPadding: 14,
        bgRadius: 6,
        strokeWidth: isError ? 0 : 1.5,
        strokeColor: '#083344',
        shadowColor: 'rgba(0,0,0,0.8)',
        shadowOpacity: 0.75,
        shadowBlur: 12,
        shadowOffset: 4,
        shadowAngle: 135,
        glowIntensity: 18,
        glowColor: isError ? '#EF4444' : isStatic ? '#22D3EE' : '#EC4899',
        letterSpacing: 2.5,
        lineHeight: 1.15,
        alignment: 'center',
        textTransform: 'uppercase',
        fontStyle: 'normal',
        curveRadius: 0,
        visualEffect,
        revealMode: 'normal',
        wordHighlightColor: '#22D3EE',
      },
      animation: {
        inId: entry.textAnimId || 'in-rgb-glitch-text',
        inDuration: Math.max(0.45, entry.defaultDuration),
        outId: entry.textAnimId === 'in-pixel-dissolve' ? 'out-pixel-dissolve' : 'out-glitch-out',
        outDuration: 0.45,
        comboDuration: 0,
        loopId: isStatic ? 'loop-vhs-tracking' : undefined,
        loopSpeed: 1,
        cameraIntensity: 0.6,
        aiMotionIntensity: 0.5,
      },
    });
    onAddClips([clip]);
    notify(`Added ${entry.name} title`);
  };

  const applyComboStack = (combo: GlitchProCombo) => {
    const start = Number(playhead.toFixed(2));
    const toAdd: Clip[] = [];
    toAdd.push(
      createDefaultClip({
        trackId: 'track_effect',
        type: 'effect',
        name: `${combo.name} · Primary`,
        startTime: start,
        duration: Math.max(0.6, combo.duration),
        effectKind: combo.primaryEffectKind,
        effectIntensity: combo.intensityValue,
      })
    );
    if (combo.secondaryEffectKind) {
      toAdd.push(
        createDefaultClip({
          trackId: 'track_effect',
          type: 'effect',
          name: `${combo.name} · Layer 2`,
          startTime: Number((start + 0.12).toFixed(2)),
          duration: Math.max(0.5, combo.duration * 0.78),
          effectKind: combo.secondaryEffectKind,
          effectIntensity: Number(Math.max(0.45, combo.intensityValue * 0.75).toFixed(2)),
        })
      );
    }
    if (combo.textAnimId) {
      const textEntry = GLITCH_CATALOG_50.find((e) => e.textAnimId === combo.textAnimId);
      if (textEntry) {
        toAdd.push(
          createDefaultClip({
            trackId: 'track_text',
            type: 'text',
            name: `${combo.name} · Title`,
            startTime: start,
            duration: Math.max(1.8, combo.duration),
            textContent: combo.textSample || combo.name.toUpperCase(),
            textStyle: {
              fontSize: 44,
              fontWeight: 900,
              fontFamily: combo.textAnimId === 'in-error-text' ? 'JetBrains Mono' : 'Impact',
              color: combo.textAnimId === 'in-error-text' ? '#FEE2E2' : '#FFFFFF',
              bgColor: '#09090B',
              bgOpacity: combo.textAnimId === 'in-error-text' ? 0.78 : 0.15,
              bgPadding: 14,
              bgRadius: 6,
              strokeWidth: combo.textAnimId === 'in-error-text' ? 0 : 1.5,
              strokeColor: '#083344',
              shadowColor: 'rgba(0,0,0,0.8)',
              shadowOpacity: 0.75,
              shadowBlur: 12,
              shadowOffset: 4,
              shadowAngle: 135,
              glowIntensity: 18,
              glowColor: combo.textAnimId === 'in-error-text' ? '#EF4444' : '#22D3EE',
              letterSpacing: 2.5,
              lineHeight: 1.15,
              alignment: 'center',
              textTransform: 'uppercase',
              fontStyle: 'normal',
              curveRadius: 0,
              visualEffect: ((textEntry.textVisualEffect || 'cyber-prism') as TextVisualEffect),
              revealMode: 'normal',
              wordHighlightColor: '#22D3EE',
            },
            animation: {
              inId: combo.textAnimId,
              inDuration: Math.max(0.45, Math.min(1.0, combo.duration * 0.5)),
              outId: 'out-glitch-out',
              outDuration: 0.4,
              comboDuration: 0,
              loopSpeed: 1,
              cameraIntensity: 0.6,
              aiMotionIntensity: 0.5,
            },
          })
        );
      }
    }
    onAddClips(toAdd);
    if (combo.transitionPresetId) {
      applyTransitionPreset(combo.transitionPresetId, combo.name, 0.35, combo.intensityValue);
    }
    notify(`Stacked "${combo.name}" (${toAdd.length} offline layers)`);
  };

  const applyCatalogEntry = (entry: GlitchStyleEntry) => {
    if (entry.kind === 'effect') {
      applyEffectClip(entry);
    } else if (entry.kind === 'transition' && entry.transitionPresetId) {
      applyTransitionPreset(entry.transitionPresetId, entry.name, entry.defaultDuration, entry.defaultIntensity);
    } else if (entry.kind === 'text') {
      applyTextPreset(entry);
    }
  };

  const handleCopyPrompt = async (entry: GlitchStyleEntry) => {
    try {
      await navigator.clipboard.writeText(entry.veoPrompt);
      setCopiedId(entry.id);
      notify(`Copied Veo prompt for #${entry.number} ${entry.name}`);
      window.setTimeout(() => setCopiedId((prev) => (prev === entry.id ? null : prev)), 1600);
    } catch {
      notify('Select and copy prompt text directly (clipboard unavailable)');
    }
  };

  return (
    <div
      className={
        embedded
          ? 'flex min-h-0 flex-1 flex-col bg-white dark:bg-[#111116]'
          : 'flex max-h-[54dvh] flex-col border-t border-zinc-200 bg-white dark:border-zinc-800 dark:bg-[#111116]'
      }
    >
      {/* Header */}
      {!embedded && (
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-zinc-200 px-3 py-1.5 dark:border-zinc-800">
          <div className="flex min-w-0 items-center gap-2">
            <Zap className="h-4 w-4 shrink-0 text-fuchsia-500" />
            <span className="truncate text-xs font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
              50-Style Glitch Lab · 100% Offline
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Glitch Lab"
            className="flex min-h-[30px] min-w-[30px] shrink-0 items-center justify-center rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Primary Tabs */}
      <div className="flex max-w-full shrink-0 items-center gap-1 overflow-x-auto border-b border-zinc-200 px-2.5 py-1.5 no-scrollbar dark:border-zinc-800">
        {(
          [
            { id: 'effects', label: 'Effects (37)', icon: Sparkles },
            { id: 'transitions', label: 'Transitions (6)', icon: Wand2 },
            { id: 'text', label: 'Text FX (7)', icon: Type },
            { id: 'combos', label: '32 Combos', icon: Layers },
            { id: 'encyclopedia', label: 'Encyclopedia (50)', icon: BookOpen },
          ] as Array<{ id: LabTab; label: string; icon: React.FC<{ className?: string }> }>
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id && !detailEntry;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setDetailEntry(null);
                setShowTextMatrix(false);
                setTab(item.id);
              }}
              className={`inline-flex min-h-[32px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                active
                  ? 'border-fuchsia-500 bg-fuchsia-500/15 text-fuchsia-700 dark:text-fuchsia-300'
                  : 'border-zinc-200 text-zinc-600 hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-800/70'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Selected Effect Intensity Quick Slider */}
      {!detailEntry && selectedClip?.type === 'effect' && (
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-zinc-200 bg-fuchsia-500/5 px-3 py-1.5 text-[11px] dark:border-zinc-800">
          <span className="truncate font-semibold text-fuchsia-700 dark:text-fuchsia-300">
            Selected: {selectedClip.name}
          </span>
          <label className="flex shrink-0 items-center gap-2 font-medium text-zinc-700 dark:text-zinc-200">
            <span className="tabular-nums">
              {Math.round((selectedClip.effectIntensity ?? selectedClip.transform.opacity ?? 0.85) * 100)}%
            </span>
            <input
              type="range"
              min={0.1}
              max={1}
              step={0.05}
              value={selectedClip.effectIntensity ?? selectedClip.transform.opacity ?? 0.85}
              onChange={(e) =>
                onUpdateClip(selectedClip.id, { effectIntensity: Number(e.target.value) })
              }
              className="w-28 accent-fuchsia-500"
            />
          </label>
        </div>
      )}

      {/* Search + Contextual Filter Chips */}
      {!detailEntry && !showTextMatrix && (
        <div className="shrink-0 space-y-1.5 border-b border-zinc-200 px-3 py-2 dark:border-zinc-800">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search ${tab === 'combos' ? '32 combinations' : '50 glitch styles, #number, genre'}...`}
              className="h-8 w-full rounded-lg border border-zinc-200 bg-zinc-50 pl-8 pr-3 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-fuchsia-500 focus:outline-none dark:border-zinc-700 dark:bg-[#09090B] dark:text-zinc-100"
            />
          </div>

          {tab === 'effects' && (
            <div className="flex max-w-full items-center gap-1 overflow-x-auto no-scrollbar">
              {EFFECT_PARTS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPartFilter(p.id)}
                  className={`min-h-[26px] shrink-0 whitespace-nowrap rounded-md border px-2 py-0.5 text-[10px] font-semibold ${
                    partFilter === p.id
                      ? 'border-cyan-500 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                      : 'border-zinc-200 text-zinc-600 dark:border-zinc-800 dark:text-zinc-400'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          )}

          {tab === 'combos' && (
            <div className="flex max-w-full items-center gap-1 overflow-x-auto no-scrollbar">
              {(['All', ...COMBO_GENRES] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGenreFilter(g)}
                  className={`min-h-[26px] shrink-0 whitespace-nowrap rounded-md border px-2 py-0.5 text-[10px] font-semibold ${
                    genreFilter === g
                      ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                      : 'border-zinc-200 text-zinc-600 dark:border-zinc-800 dark:text-zinc-400'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Main Scrollable Content */}
      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-2.5 text-xs">
        {/* Detail Drawer for any of the 50 Styles */}
        {detailEntry ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setDetailEntry(null)}
                className="inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-zinc-200 px-2 py-1 text-[11px] font-semibold dark:border-zinc-700"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Back
              </button>
              <button
                type="button"
                onClick={() => applyCatalogEntry(detailEntry)}
                className="inline-flex min-h-[32px] items-center gap-1.5 rounded-lg bg-fuchsia-600 px-3 py-1 text-[11px] font-bold text-white hover:bg-fuchsia-500"
              >
                <Zap className="h-3.5 w-3.5" />
                Apply #{detailEntry.number} in RStudio
              </button>
            </div>

            <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-[#09090B]">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[11px] font-bold text-fuchsia-500">
                  #{String(detailEntry.number).padStart(2, '0')}
                </span>
                <h3 className="text-sm font-bold text-zinc-900 dark:text-white">{detailEntry.name}</h3>
                <span
                  className={`rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${AVAILABILITY_COLORS[detailEntry.availability]}`}
                >
                  {detailEntry.availability}
                </span>
              </div>
              <p className="mt-1 text-[11px] text-zinc-600 dark:text-zinc-400">
                {detailEntry.partLabel} · {detailEntry.category}
              </p>
            </div>

            {/* Part 12: Independent Veo Prompt */}
            <div className="rounded-xl border border-cyan-500/35 bg-cyan-500/5 p-3">
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-cyan-700 dark:text-cyan-300">
                  Google AI / Veo Video Prompt
                </span>
                <button
                  type="button"
                  onClick={() => handleCopyPrompt(detailEntry)}
                  className="inline-flex min-h-[28px] items-center gap-1 rounded-md border border-cyan-500/40 bg-cyan-500/15 px-2 py-0.5 text-[10px] font-semibold text-cyan-700 dark:text-cyan-200"
                >
                  {copiedId === detailEntry.id ? (
                    <>
                      <Check className="h-3 w-3" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" /> Copy Veo Prompt
                    </>
                  )}
                </button>
              </div>
              <p className="select-text text-[11px] leading-relaxed text-zinc-700 dark:text-zinc-200">
                {detailEntry.veoPrompt}
              </p>
            </div>

            {/* All 15 Part 9 Technical Fields */}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {[
                { label: 'Detailed Description', value: detailEntry.description },
                { label: 'Visual Appearance', value: detailEntry.visualAppearance },
                { label: 'Animation Behavior (Start → Mid → End)', value: detailEntry.behavior },
                { label: 'Movement Direction', value: detailEntry.direction },
                { label: 'Speed', value: detailEntry.speed },
                { label: 'Intensity (Subtle / Moderate / Aggressive)', value: detailEntry.intensityLevels },
                { label: 'Recommended Duration', value: detailEntry.durationRange },
                { label: 'Best Usage', value: detailEntry.bestUsage },
                { label: 'CapCut Android Recreation Steps', value: detailEntry.capcutAndroidSteps },
                { label: 'Recommended Settings', value: detailEntry.recommendedSettings },
                { label: 'Sound Effects (SFX)', value: detailEntry.soundEffects },
                { label: 'Professional Tips', value: detailEntry.proTips },
                { label: 'Common Mistakes to Avoid', value: detailEntry.commonMistakes },
              ].map((field) => (
                <div
                  key={field.label}
                  className="rounded-lg border border-zinc-200 p-2.5 dark:border-zinc-800 dark:bg-[#16161C]"
                >
                  <div className="text-[10px] font-bold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                    {field.label}
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-zinc-800 dark:text-zinc-200">
                    {field.value}
                  </p>
                </div>
              ))}
            </div>
          </div>
        ) : showTextMatrix ? (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setShowTextMatrix(false)}
                className="inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-zinc-200 px-2 py-1 text-[11px] font-semibold dark:border-zinc-700"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Back to Text FX
              </button>
              <span className="text-[11px] font-bold text-cyan-600 dark:text-cyan-400">
                Part 10 · 7 Glitch Text Specifications
              </span>
            </div>
            <div className="space-y-2">
              {GLITCH_TEXT_TECH_SPECS.map((spec) => (
                <div
                  key={spec.number}
                  className="rounded-xl border border-zinc-200 bg-zinc-50 p-2.5 dark:border-zinc-800 dark:bg-[#09090B]"
                >
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-zinc-900 dark:text-white">
                      #{spec.number} {spec.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const match = GLITCH_CATALOG_50.find((e) => e.number === spec.number);
                        if (match) applyTextPreset(match);
                      }}
                      className="rounded-md bg-cyan-600 px-2 py-0.5 text-[10px] font-bold text-white hover:bg-cyan-500"
                    >
                      Add Title
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-1.5 text-[10px] text-zinc-600 sm:grid-cols-2 dark:text-zinc-300">
                    <div><strong>Entrance:</strong> {spec.entrance}</div>
                    <div><strong>Motion:</strong> {spec.motionDistortion}</div>
                    <div><strong>RGB Split:</strong> {spec.rgbSeparation}</div>
                    <div><strong>Exit:</strong> {spec.exitBehavior}</div>
                    <div><strong>Loop:</strong> {spec.shouldLoop}</div>
                    <div><strong>Font/Style:</strong> {spec.fontsAndStyle}</div>
                    <div><strong>Background:</strong> {spec.backgroundColors}</div>
                    <div><strong>Music Sync:</strong> {spec.musicSync}</div>
                    <div className="sm:col-span-2"><strong>CapCut Keyframes:</strong> {spec.capcutKeyframes}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : tab === 'effects' ? (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
            {effectEntries.map((entry) => (
              <div
                key={entry.id}
                className="flex flex-col justify-between gap-2 rounded-xl border border-zinc-200 bg-zinc-50 p-2 dark:border-zinc-800 dark:bg-[#17171E]"
              >
                <div>
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-mono text-[10px] font-bold text-fuchsia-500">
                      #{String(entry.number).padStart(2, '0')}
                    </span>
                    <span className="truncate text-[9px] font-medium text-zinc-400">
                      {GLITCH_PARTS.find((p) => p.id === entry.part)?.shortLabel}
                    </span>
                  </div>
                  <div className="mt-0.5 text-[11px] font-bold leading-snug text-zinc-900 dark:text-zinc-100">
                    {entry.name}
                  </div>
                  <p className="mt-0.5 line-clamp-2 text-[10px] text-zinc-500 dark:text-zinc-400">
                    {entry.description}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => applyEffectClip(entry)}
                    className="min-h-[28px] flex-1 rounded-lg bg-fuchsia-600 px-2 py-1 text-[10px] font-bold text-white hover:bg-fuchsia-500"
                  >
                    Apply
                  </button>
                  <button
                    type="button"
                    aria-label={`Details for ${entry.name}`}
                    onClick={() => setDetailEntry(entry)}
                    className="flex min-h-[28px] min-w-[28px] items-center justify-center rounded-lg border border-zinc-200 hover:bg-zinc-200 dark:border-zinc-700 dark:hover:bg-zinc-800"
                  >
                    <BookOpen className="h-3.5 w-3.5 text-zinc-500 dark:text-zinc-300" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : tab === 'transitions' ? (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3">
            {transitionEntries.map((entry) => (
              <div
                key={entry.id}
                className="flex flex-col justify-between gap-2 rounded-xl border border-zinc-200 bg-zinc-50 p-2.5 dark:border-zinc-800 dark:bg-[#17171E]"
              >
                <div>
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-mono text-[10px] font-bold text-cyan-500">#{entry.number}</span>
                    <span className="text-[10px] text-zinc-400 tabular-nums">
                      {entry.defaultDuration.toFixed(2)}s
                    </span>
                  </div>
                  <div className="mt-0.5 text-xs font-bold text-zinc-900 dark:text-white">{entry.name}</div>
                  <p className="mt-1 line-clamp-2 text-[10px] text-zinc-500 dark:text-zinc-400">
                    {entry.description}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      entry.transitionPresetId &&
                      applyTransitionPreset(
                        entry.transitionPresetId,
                        entry.name,
                        entry.defaultDuration,
                        entry.defaultIntensity
                      )
                    }
                    className="min-h-[30px] flex-1 rounded-lg bg-cyan-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-cyan-500"
                  >
                    Apply Transition
                  </button>
                  <button
                    type="button"
                    aria-label={`Details for ${entry.name}`}
                    onClick={() => setDetailEntry(entry)}
                    className="flex min-h-[30px] min-w-[30px] items-center justify-center rounded-lg border border-zinc-200 dark:border-zinc-700"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : tab === 'text' ? (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-zinc-600 dark:text-zinc-300">
                All 7 Glitch Text Animations (#34–#40)
              </span>
              <button
                type="button"
                onClick={() => setShowTextMatrix(true)}
                className="inline-flex min-h-[28px] items-center gap-1 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-2.5 py-1 text-[10px] font-bold text-cyan-700 dark:text-cyan-300"
              >
                <BookOpen className="h-3 w-3" />
                Part 10 Tech Matrix
              </button>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3">
              {textEntries.map((entry) => (
                <div
                  key={entry.id}
                  className="flex flex-col justify-between gap-2 rounded-xl border border-zinc-200 bg-zinc-50 p-2.5 dark:border-zinc-800 dark:bg-[#17171E]"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] font-bold text-amber-500">#{entry.number}</span>
                      <span className="text-[10px] text-zinc-400">{entry.durationRange}</span>
                    </div>
                    <div className="mt-0.5 text-xs font-bold text-zinc-900 dark:text-white">{entry.name}</div>
                    <p className="mt-1 line-clamp-2 text-[10px] text-zinc-500 dark:text-zinc-400">
                      {entry.description}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => applyTextPreset(entry)}
                      className="min-h-[30px] flex-1 rounded-lg bg-amber-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-amber-500"
                    >
                      Add Title
                    </button>
                    <button
                      type="button"
                      aria-label={`Details for ${entry.name}`}
                      onClick={() => setDetailEntry(entry)}
                      className="flex min-h-[30px] min-w-[30px] items-center justify-center rounded-lg border border-zinc-200 dark:border-zinc-700"
                    >
                      <BookOpen className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : tab === 'combos' ? (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {filteredCombos.map((combo) => (
              <div
                key={combo.id}
                className="flex flex-col justify-between gap-2 rounded-xl border border-zinc-200 bg-zinc-50 p-2.5 dark:border-zinc-800 dark:bg-[#17171E]"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <span className="font-mono text-[10px] font-bold text-amber-500">
                      #{String(combo.number).padStart(2, '0')} · {combo.genre}
                    </span>
                    <span className="rounded bg-zinc-200 px-1.5 py-0.5 text-[9px] font-bold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                      {combo.intensity} · {combo.duration}s
                    </span>
                  </div>
                  <div className="mt-1 text-xs font-bold text-zinc-900 dark:text-white">{combo.name}</div>
                  <div className="mt-1 text-[10px] font-medium text-cyan-600 dark:text-cyan-300">
                    Stack: {combo.effectOrderLabels.join(' → ')}
                  </div>
                  <p className="mt-1 text-[10px] text-zinc-500 dark:text-zinc-400">
                    {combo.transitionBehavior} · <strong>SFX:</strong> {combo.soundDesign}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => applyComboStack(combo)}
                  className="min-h-[30px] w-full rounded-lg bg-gradient-to-r from-fuchsia-600 to-cyan-600 px-3 py-1 text-[11px] font-bold text-white hover:opacity-95"
                >
                  Apply Stack
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-1.5">
            {encyclopediaEntries.map((entry) => (
              <button
                key={entry.id}
                type="button"
                onClick={() => setDetailEntry(entry)}
                className="flex w-full items-center justify-between gap-2 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-left hover:border-fuchsia-500 dark:border-zinc-800 dark:bg-[#17171E]"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-mono text-[10px] font-bold text-fuchsia-500">
                      #{String(entry.number).padStart(2, '0')}
                    </span>
                    <span className="truncate text-xs font-bold text-zinc-900 dark:text-white">
                      {entry.name}
                    </span>
                    <span
                      className={`rounded border px-1 py-0.5 text-[9px] font-semibold ${AVAILABILITY_COLORS[entry.availability]}`}
                    >
                      {entry.availability === 'Version/Pro-Dependent + Manual Fallback'
                        ? 'Version/Pro'
                        : entry.availability}
                    </span>
                  </div>
                  <div className="mt-0.5 truncate text-[10px] text-zinc-500 dark:text-zinc-400">
                    {entry.partLabel} · {entry.bestUsage}
                  </div>
                </div>
                <span className="shrink-0 text-[10px] font-semibold text-cyan-600 dark:text-cyan-400">
                  15 Fields + Veo →
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
