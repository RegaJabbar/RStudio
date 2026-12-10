import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  Blend,
  Crop,
  Diamond,
  Droplets,
  Film,
  Gauge,
  ImagePlus,
  Layers,
  Maximize2,
  Mic,
  Minimize2,
  Music,
  Palette,
  Pause,
  Play,
  Plus,
  Redo2,
  Scissors,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Sticker,
  Trash2,
  Type,
  Undo2,
  Upload,
  Volume2,
  Wand2,
} from 'lucide-react';
import type {
  Clip,
  CustomFontAsset,
  CustomTextPreset,
  FpsOption,
  MediaAsset,
  Project,
  ResolutionPreset,
} from '../models/types';
import type { TranslationDict } from '../i18n/translations';
import {
  calculateProjectDuration,
  createDefaultClip,
  deleteClip,
  formatTimecode,
  moveClip,
  reorderTrackOrder,
  splitClipAtTime,
  toggleKeyframeAtTime,
  trimClipEdges,
} from '../engine/timelineEngine';
import { importDeviceMediaFile } from '../engine/mediaImport';
import { storeMediaAsset } from '../engine/storage';
import { InteractiveCanvas } from './InteractiveCanvas';
import { MultiTrackTimeline } from './MultiTrackTimeline';
import { TextStudioSheet } from './TextStudioSheet';
import { AnimationStudioSheet } from './AnimationStudioSheet';
import { TextToAiSheet } from './TextToAiSheet';
import { ClipInspectorSheets, type ActivePanelKind } from './ClipInspectorSheets';
import { ExportModal } from './ExportModal';

interface EditorWorkspaceProps {
  project: Project;
  t: TranslationDict;
  mediaMap: Map<string, MediaAsset>;
  hapticsEnabled: boolean;
  customFonts: CustomFontAsset[];
  customPresets: CustomTextPreset[];
  onSaveProject: (project: Project) => void;
  onExitToProjects: () => void;
  onAddMediaAssets: (assets: MediaAsset[]) => void;
  onAddCustomFont: (font: CustomFontAsset) => void;
  onSaveTextPreset: (preset: CustomTextPreset) => void;
}

type StudioSheet =
  | { kind: 'none' }
  | { kind: 'text' }
  | { kind: 'animation' }
  | { kind: 'textToAi'; initialText?: string }
  | { kind: 'inspector'; panel: ActivePanelKind };

export const EditorWorkspace: React.FC<EditorWorkspaceProps> = ({
  project,
  t,
  mediaMap,
  hapticsEnabled,
  customFonts,
  customPresets,
  onSaveProject,
  onExitToProjects,
  onAddMediaAssets,
  onAddCustomFont,
  onSaveTextPreset,
}) => {
  const [past, setPast] = useState<Project[]>([]);
  const [future, setFuture] = useState<Project[]>([]);
  const [playhead, setPlayhead] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [selectedClipId, setSelectedClipId] = useState<string | null>(null);
  const [activeSheet, setActiveSheet] = useState<StudioSheet>({ kind: 'none' });
  const [showExport, setShowExport] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const importTargetRef = useRef<'video' | 'overlay' | 'audio'>('video');
  const activeAudioNodesRef = useRef<HTMLAudioElement[]>([]);

  const totalDuration = useMemo(() => calculateProjectDuration(project.clips), [project.clips]);
  const selectedClip = useMemo(
    () => project.clips.find((c) => c.id === selectedClipId) || null,
    [project.clips, selectedClipId]
  );

  // Immutable commit helper with Undo/Redo stack
  const commitProject = (next: Project, recordHistory = true) => {
    if (recordHistory) {
      setPast((prev) => [...prev.slice(-29), project]);
      setFuture([]);
    }
    onSaveProject(next);
  };

  const handleUndo = () => {
    if (past.length === 0) return;
    const prev = past[past.length - 1];
    setPast((p) => p.slice(0, -1));
    setFuture((f) => [project, ...f]);
    onSaveProject(prev);
  };

  const handleRedo = () => {
    if (future.length === 0) return;
    const next = future[0];
    setFuture((f) => f.slice(1));
    setPast((p) => [...p, project]);
    onSaveProject(next);
  };

  // Playback loop
  useEffect(() => {
    if (!isPlaying) {
      activeAudioNodesRef.current.forEach((a) => a.pause());
      activeAudioNodesRef.current = [];
      return;
    }

    // Trigger local audio playback for audio/TTS clips
    project.clips.forEach((c) => {
      if (c.type !== 'audio' || c.muted || !c.mediaId) return;
      const asset = mediaMap.get(c.mediaId);
      if (!asset?.objectUrl) return;
      if (playhead >= c.startTime && playhead <= c.startTime + c.duration) {
        const audio = new Audio(asset.objectUrl);
        audio.volume = Math.min(1, c.volume);
        audio.currentTime = Math.max(0, playhead - c.startTime + c.inPoint);
        audio.play().catch(() => {});
        activeAudioNodesRef.current.push(audio);
      }
    });

    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = (now - lastTs) / 1000;
      lastTs = now;
      setPlayhead((prev) => {
        const next = prev + dt;
        if (next >= totalDuration) {
          setIsPlaying(false);
          return 0;
        }
        return next;
      });
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      activeAudioNodesRef.current.forEach((a) => a.pause());
      activeAudioNodesRef.current = [];
    };
  }, [isPlaying, totalDuration]);

  const handleTriggerImport = (target: 'video' | 'overlay' | 'audio') => {
    importTargetRef.current = target;
    if (fileInputRef.current) {
      fileInputRef.current.accept =
        target === 'audio' ? 'audio/*' : 'video/*,image/*';
      fileInputRef.current.click();
    }
  };

  const handleFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    const importedAssets: MediaAsset[] = [];
    const newClips: Clip[] = [];
    let cursor = Number(playhead.toFixed(2));

    for (const file of files) {
      const asset = await importDeviceMediaFile(file);
      await storeMediaAsset(asset);
      importedAssets.push(asset);

      const target = importTargetRef.current;
      const clipType: Clip['type'] =
        asset.kind === 'audio'
          ? 'audio'
          : target === 'overlay'
            ? 'overlay'
            : asset.kind === 'photo'
              ? 'photo'
              : 'video';
      const trackId =
        clipType === 'audio'
          ? 'track_audio'
          : clipType === 'overlay'
            ? 'track_overlay'
            : 'track_video';

      const dur = Math.max(1.5, Math.min(20, asset.duration || 5));
      newClips.push(
        createDefaultClip({
          trackId,
          type: clipType,
          name: asset.name,
          startTime: cursor,
          duration: dur,
          sourceDuration: asset.duration || dur,
          mediaId: asset.id,
        })
      );
      cursor = Number((cursor + dur).toFixed(2));
    }

    onAddMediaAssets(importedAssets);
    commitProject({
      ...project,
      clips: [...project.clips, ...newClips],
      updatedAt: Date.now(),
    });
    if (newClips[0]) setSelectedClipId(newClips[0].id);
  };

  const handleUpdateClip = (clipId: string, patch: Partial<Clip>) => {
    commitProject(
      {
        ...project,
        updatedAt: Date.now(),
        clips: project.clips.map((c) => (c.id === clipId ? { ...c, ...patch } : c)),
      },
      false
    );
  };

  const handleAddClips = (clips: Clip[]) => {
    commitProject({
      ...project,
      updatedAt: Date.now(),
      clips: [...project.clips, ...clips],
    });
    if (clips[0]) setSelectedClipId(clips[0].id);
  };

  const handleToggleKeyframe = () => {
    if (!selectedClip) return;
    const localTime = Math.max(0, Math.min(selectedClip.duration, playhead - selectedClip.startTime));
    const next = toggleKeyframeAtTime(
      project,
      selectedClip.id,
      localTime,
      'x',
      selectedClip.transform.x,
      'ease-in-out'
    );
    commitProject(next);
  };

  const hasKeyframeHere = useMemo(() => {
    if (!selectedClip) return false;
    const localTime = playhead - selectedClip.startTime;
    return selectedClip.keyframes.some((k) => Math.abs(k.timeOffset - localTime) < 0.09);
  }, [selectedClip, playhead]);

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-zinc-50 text-zinc-950 dark:bg-[#09090B] dark:text-zinc-100">
      <input
        ref={fileInputRef}
        type="file"
        multiple
        onChange={handleFilesSelected}
        className="hidden"
      />

      {/* ZONE 1: TOP NAVIGATION BAR */}
      <header className="flex h-13 shrink-0 items-center justify-between gap-2 border-b border-zinc-200 bg-white px-2.5 sm:px-3 dark:border-zinc-800 dark:bg-[#141418]">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            aria-label="Back to Projects"
            onClick={onExitToProjects}
            className="flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-xl text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-[#222228]"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="hidden min-w-0 sm:block">
            <p className="truncate text-xs font-bold">{project.title}</p>
            <p className="text-[10px] text-zinc-500">{t.editor.draftSaved}</p>
          </div>
        </div>

        {/* Resolution & FPS Dropdown */}
        <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
          <select
            aria-label="Project Resolution"
            value={project.resolution}
            onChange={(e) =>
              commitProject({ ...project, resolution: e.target.value as ResolutionPreset })
            }
            className="rounded-lg border border-zinc-200 bg-zinc-50 px-2 py-1 text-xs font-semibold dark:border-zinc-700 dark:bg-[#222228]"
          >
            <option value="720p">720p</option>
            <option value="1080p">1080p</option>
            <option value="2K">2K</option>
            <option value="4K">4K</option>
          </select>

          <select
            aria-label="Project FPS"
            value={project.fps}
            onChange={(e) =>
              commitProject({ ...project, fps: Number(e.target.value) as FpsOption })
            }
            className="rounded-lg border border-zinc-200 bg-zinc-50 px-2 py-1 text-xs font-semibold dark:border-zinc-700 dark:bg-[#222228]"
          >
            <option value={24}>24fps</option>
            <option value={30}>30fps</option>
            <option value={60}>60fps</option>
          </select>

          <button
            type="button"
            aria-label={t.editor.undo}
            disabled={past.length === 0}
            onClick={handleUndo}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-zinc-700 hover:bg-zinc-100 disabled:opacity-30 dark:text-zinc-200 dark:hover:bg-[#222228]"
          >
            <Undo2 className="h-4 w-4" />
          </button>

          <button
            type="button"
            aria-label={t.editor.redo}
            disabled={future.length === 0}
            onClick={handleRedo}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-zinc-700 hover:bg-zinc-100 disabled:opacity-30 dark:text-zinc-200 dark:hover:bg-[#222228]"
          >
            <Redo2 className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setShowExport(true)}
            className="min-h-[36px] rounded-xl bg-cyan-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-cyan-500 dark:bg-cyan-500 dark:text-zinc-950"
          >
            {t.editor.exportBtn}
          </button>
        </div>
      </header>

      {/* ZONE 2: INTERACTIVE PREVIEW CANVAS */}
      <InteractiveCanvas
        project={project}
        playhead={playhead}
        isPlaying={isPlaying}
        selectedClipId={selectedClipId}
        mediaMap={mediaMap}
        hapticsEnabled={hapticsEnabled}
        isFullscreen={isFullscreen}
        onSelectClip={setSelectedClipId}
        onUpdateClipTransform={(clipId, patch) => {
          const target = project.clips.find((c) => c.id === clipId);
          if (!target) return;
          handleUpdateClip(clipId, { transform: { ...target.transform, ...patch } });
        }}
      />

      {/* ZONE 3: MIDDLE PLAYBACK & SCRUBBING BAR */}
      <div className="flex h-11 shrink-0 items-center justify-between border-y border-zinc-200 bg-white px-3 dark:border-zinc-800 dark:bg-[#141418]">
        <div className="flex items-center gap-2 font-mono text-xs tabular-nums">
          <span className="font-semibold text-cyan-600 dark:text-cyan-400">
            {formatTimecode(playhead)}
          </span>
          <span className="text-zinc-400">/</span>
          <span className="text-zinc-500">{formatTimecode(totalDuration)}</span>
        </div>

        <button
          type="button"
          aria-label={isPlaying ? 'Pause' : 'Play'}
          onClick={() => setIsPlaying((p) => !p)}
          className="flex h-9 w-11 items-center justify-center rounded-xl bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950"
        >
          {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
        </button>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={!selectedClip || selectedClip.type === 'audio'}
            onClick={handleToggleKeyframe}
            className={`inline-flex min-h-[34px] items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold disabled:opacity-35 ${
              hasKeyframeHere
                ? 'border-amber-500 bg-amber-500/20 text-amber-600 dark:text-amber-300'
                : 'border-zinc-200 dark:border-zinc-700'
            }`}
          >
            <Diamond className="h-3.5 w-3.5" />
            <span>{hasKeyframeHere ? t.editor.keyframeRemove : t.editor.keyframeAdd}</span>
          </button>

          <button
            type="button"
            aria-label={t.editor.fullscreen}
            onClick={() => setIsFullscreen((f) => !f)}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-[#222228]"
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* ZONE 4A: MULTI-TRACK TOUCH TIMELINE */}
      <MultiTrackTimeline
        project={project}
        playhead={playhead}
        totalDuration={totalDuration}
        selectedClipId={selectedClipId}
        mediaMap={mediaMap}
        hapticsEnabled={hapticsEnabled}
        onScrub={setPlayhead}
        onSelectClip={setSelectedClipId}
        onMoveClip={(clipId, start, trackId) =>
          commitProject(moveClip(project, clipId, start, trackId), false)
        }
        onTrimClip={(clipId, start, dur) =>
          commitProject(trimClipEdges(project, clipId, start, dur), false)
        }
        onToggleTrackMute={(trackId) =>
          commitProject({
            ...project,
            tracks: project.tracks.map((tr) =>
              tr.id === trackId ? { ...tr, muted: !tr.muted } : tr
            ),
          })
        }
        onToggleTrackLock={(trackId) =>
          commitProject({
            ...project,
            tracks: project.tracks.map((tr) =>
              tr.id === trackId ? { ...tr, locked: !tr.locked } : tr
            ),
          })
        }
        onReorderTrack={(trackId, dir) => commitProject(reorderTrackOrder(project, trackId, dir))}
      />

      {/* CONTEXTUAL TOOL SHEETS */}
      {activeSheet.kind === 'text' && (
        <TextStudioSheet
          t={t}
          playhead={playhead}
          selectedTextClip={selectedClip?.type === 'text' ? selectedClip : null}
          projectDuration={totalDuration}
          customFonts={customFonts}
          customPresets={customPresets}
          onClose={() => setActiveSheet({ kind: 'none' })}
          onAddClips={handleAddClips}
          onUpdateClip={handleUpdateClip}
          onAddCustomFont={onAddCustomFont}
          onSavePreset={onSaveTextPreset}
          onOpenTtsWithText={(txt) => setActiveSheet({ kind: 'textToAi', initialText: txt })}
        />
      )}

      {activeSheet.kind === 'animation' && selectedClip && (
        <AnimationStudioSheet
          t={t}
          clip={selectedClip}
          playhead={playhead}
          onClose={() => setActiveSheet({ kind: 'none' })}
          onUpdateClip={handleUpdateClip}
        />
      )}

      {activeSheet.kind === 'textToAi' && (
        <TextToAiSheet
          t={t}
          playhead={playhead}
          initialText={activeSheet.initialText}
          onClose={() => setActiveSheet({ kind: 'none' })}
          onAddClipsAndMedia={(clips, assets) => {
            onAddMediaAssets(assets);
            handleAddClips(clips);
          }}
        />
      )}

      {activeSheet.kind === 'inspector' && (
        <ClipInspectorSheets
          panel={activeSheet.panel}
          project={project}
          mediaMap={mediaMap}
          selectedClip={selectedClip}
          playhead={playhead}
          onClose={() => setActiveSheet({ kind: 'none' })}
          onUpdateClip={handleUpdateClip}
          onUpdateProject={(patch) => commitProject({ ...project, ...patch })}
          onAddClips={handleAddClips}
          onTriggerMediaImport={handleTriggerImport}
        />
      )}

      {/* ZONE 4B: CONTEXT-AWARE BOTTOM ACTION DOCK */}
      <footer className="shrink-0 border-t border-zinc-200 bg-white px-2 py-1.5 dark:border-zinc-800 dark:bg-[#141418]">
        {selectedClip ? (
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
            <DockButton
              icon={Scissors}
              label={t.dock.split}
              onClick={() => commitProject(splitClipAtTime(project, selectedClip.id, playhead))}
            />
            <DockButton
              icon={Gauge}
              label={t.dock.speed}
              active={activeSheet.kind === 'inspector' && activeSheet.panel === 'speed'}
              onClick={() => setActiveSheet({ kind: 'inspector', panel: 'speed' })}
            />
            <DockButton
              icon={Sparkles}
              label={t.dock.animation}
              active={activeSheet.kind === 'animation'}
              onClick={() => setActiveSheet({ kind: 'animation' })}
            />
            {selectedClip.type === 'text' && (
              <DockButton
                icon={Type}
                label={t.dock.text}
                active={activeSheet.kind === 'text'}
                onClick={() => setActiveSheet({ kind: 'text' })}
              />
            )}
            <DockButton
              icon={Wand2}
              label={t.dock.style}
              active={activeSheet.kind === 'inspector' && activeSheet.panel === 'style'}
              onClick={() => setActiveSheet({ kind: 'inspector', panel: 'style' })}
            />
            <DockButton
              icon={Layers}
              label={t.dock.cutout}
              active={activeSheet.kind === 'inspector' && activeSheet.panel === 'cutout'}
              onClick={() => setActiveSheet({ kind: 'inspector', panel: 'cutout' })}
            />
            <DockButton
              icon={Volume2}
              label={t.dock.volume}
              active={activeSheet.kind === 'inspector' && activeSheet.panel === 'volume'}
              onClick={() => setActiveSheet({ kind: 'inspector', panel: 'volume' })}
            />
            <DockButton
              icon={SlidersHorizontal}
              label={t.dock.adjust}
              active={activeSheet.kind === 'inspector' && activeSheet.panel === 'adjust'}
              onClick={() => setActiveSheet({ kind: 'inspector', panel: 'adjust' })}
            />
            <DockButton
              icon={Blend}
              label={t.dock.opacity}
              active={activeSheet.kind === 'inspector' && activeSheet.panel === 'opacity'}
              onClick={() => setActiveSheet({ kind: 'inspector', panel: 'opacity' })}
            />
            <DockButton
              icon={Activity}
              label={t.dock.motionBlur}
              active={activeSheet.kind === 'inspector' && activeSheet.panel === 'motionBlur'}
              onClick={() => setActiveSheet({ kind: 'inspector', panel: 'motionBlur' })}
            />
            <DockButton
              icon={Shield}
              label={t.dock.stabilize}
              active={activeSheet.kind === 'inspector' && activeSheet.panel === 'stabilize'}
              onClick={() => setActiveSheet({ kind: 'inspector', panel: 'stabilize' })}
            />
            <DockButton
              icon={Trash2}
              label={t.dock.delete}
              danger
              onClick={() => {
                commitProject(deleteClip(project, selectedClip.id));
                setSelectedClipId(null);
                setActiveSheet({ kind: 'none' });
              }}
            />
          </div>
        ) : (
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
            <DockButton
              icon={Upload}
              label={t.dock.edit}
              onClick={() => handleTriggerImport('video')}
            />
            <DockButton
              icon={Music}
              label={t.dock.audio}
              active={activeSheet.kind === 'inspector' && activeSheet.panel === 'audio'}
              onClick={() => setActiveSheet({ kind: 'inspector', panel: 'audio' })}
            />
            <DockButton
              icon={Type}
              label={t.dock.text}
              active={activeSheet.kind === 'text'}
              onClick={() => setActiveSheet({ kind: 'text' })}
            />
            <DockButton
              icon={Mic}
              label={t.dock.textToAi}
              active={activeSheet.kind === 'textToAi'}
              onClick={() => setActiveSheet({ kind: 'textToAi' })}
            />
            <DockButton
              icon={Sticker}
              label={t.dock.stickers}
              active={activeSheet.kind === 'inspector' && activeSheet.panel === 'stickers'}
              onClick={() => setActiveSheet({ kind: 'inspector', panel: 'stickers' })}
            />
            <DockButton
              icon={ImagePlus}
              label={t.dock.overlay}
              onClick={() => handleTriggerImport('overlay')}
            />
            <DockButton
              icon={Sparkles}
              label={t.dock.effects}
              active={activeSheet.kind === 'inspector' && activeSheet.panel === 'effects'}
              onClick={() => setActiveSheet({ kind: 'inspector', panel: 'effects' })}
            />
            <DockButton
              icon={Droplets}
              label={t.dock.filters}
              active={activeSheet.kind === 'inspector' && activeSheet.panel === 'filters'}
              onClick={() => setActiveSheet({ kind: 'inspector', panel: 'filters' })}
            />
            <DockButton
              icon={Crop}
              label={t.dock.ratio}
              active={activeSheet.kind === 'inspector' && activeSheet.panel === 'ratio'}
              onClick={() => setActiveSheet({ kind: 'inspector', panel: 'ratio' })}
            />
            <DockButton
              icon={Palette}
              label={t.dock.background}
              active={activeSheet.kind === 'inspector' && activeSheet.panel === 'background'}
              onClick={() => setActiveSheet({ kind: 'inspector', panel: 'background' })}
            />
            <DockButton
              icon={Film}
              label="+ Clip"
              onClick={() => {
                handleAddClips([
                  createDefaultClip({
                    trackId: 'track_video',
                    type: 'video',
                    name: 'Studio Sample Clip',
                    startTime: totalDuration,
                    duration: 4.0,
                    syntheticKind: 'neon-city',
                  }),
                ]);
              }}
            />
          </div>
        )}
      </footer>

      {showExport && (
        <ExportModal
          project={project}
          mediaMap={mediaMap}
          t={t}
          onClose={() => setShowExport(false)}
        />
      )}
    </div>
  );
};

interface DockButtonProps {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  active?: boolean;
  danger?: boolean;
  onClick: () => void;
}

const DockButton: React.FC<DockButtonProps> = ({ icon: Icon, label, active, danger, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className={`flex min-h-[48px] min-w-[60px] shrink-0 flex-col items-center justify-center gap-1 rounded-xl px-2 py-1 transition-colors ${
      active
        ? 'bg-cyan-500/15 text-cyan-600 dark:bg-[#222228] dark:text-cyan-400'
        : danger
          ? 'text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/30'
          : 'text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-[#222228]'
    }`}
  >
    <Icon className="h-4 w-4" />
    <span className="whitespace-nowrap text-[10px] font-semibold">{label}</span>
  </button>
);
