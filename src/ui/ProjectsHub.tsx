import React, { useMemo, useRef, useState } from 'react';
import { Copy, Film, FolderOpen, Pencil, Plus, Search, Trash2, Upload, Check, X } from 'lucide-react';
import type { AspectRatio, FpsOption, Project, ResolutionPreset } from '../models/types';
import type { TranslationDict } from '../i18n/translations';
import { calculateProjectDuration, formatTimecode } from '../engine/timelineEngine';
import { ASPECT_RATIO_PRESETS } from '../engine/canvasCompositor';

interface ProjectsHubProps {
  projects: Project[];
  t: TranslationDict;
  defaultResolution: ResolutionPreset;
  defaultFps: FpsOption;
  onOpenProject: (projectId: string) => void;
  onCreateProject: (
    title: string,
    ratio: AspectRatio,
    res: ResolutionPreset,
    fps: FpsOption,
    initialFiles?: File[]
  ) => Promise<void> | void;
  onDuplicateProject: (projectId: string) => void;
  onDeleteProject: (projectId: string) => void;
  onRenameProject: (projectId: string, newTitle: string) => void;
}

export const ProjectsHub: React.FC<ProjectsHubProps> = ({
  projects,
  t,
  defaultResolution,
  defaultFps,
  onOpenProject,
  onCreateProject,
  onDuplicateProject,
  onDeleteProject,
  onRenameProject,
}) => {
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState('');
  const [ratio, setRatio] = useState<AspectRatio>('9:16');
  const [resolution, setResolution] = useState<ResolutionPreset>(defaultResolution);
  const [fps, setFps] = useState<FpsOption>(defaultFps);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'updated' | 'name'>('updated');
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [isCreating, setIsCreating] = useState(false);
  const createMediaInputRef = useRef<HTMLInputElement | null>(null);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...projects]
      .filter((p) => (!q ? true : p.title.toLowerCase().includes(q) || p.aspectRatio.includes(q)))
      .sort((a, b) =>
        sortBy === 'name' ? a.title.localeCompare(b.title) : b.updatedAt - a.updatedAt
      );
  }, [projects, searchQuery, sortBy]);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isCreating) return;
    setIsCreating(true);
    try {
      await onCreateProject(
        title || t.projects.projectNamePlaceholder,
        ratio,
        resolution,
        fps,
        selectedFiles.length > 0 ? selectedFiles : undefined
      );
      setTitle('');
      setSelectedFiles([]);
      setShowCreate(false);
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-28 pt-5 sm:px-6">
      {/* Header Row */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50 sm:text-3xl">
            {t.projects.title}
          </h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">{t.projects.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate(true)}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-cyan-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-cyan-500 active:scale-[0.98] dark:bg-cyan-500 dark:text-zinc-950 dark:hover:bg-cyan-400"
        >
          <Plus className="h-4 w-4" />
          <span className="whitespace-nowrap">{t.projects.newProject}</span>
        </button>
      </div>

      {/* Search & Sort Strip */}
      {projects.length > 0 && (
        <div className="mb-5 flex flex-wrap items-center gap-2.5">
          <div className="relative min-w-[180px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              aria-label="Search projects"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search projects..."
              className="min-h-[40px] w-full rounded-xl border border-zinc-200 bg-white pl-9 pr-3 text-sm text-zinc-950 outline-none focus:border-cyan-500 dark:border-zinc-800 dark:bg-[#141418] dark:text-zinc-100"
            />
          </div>
          <select
            aria-label="Sort projects"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'updated' | 'name')}
            className="min-h-[40px] rounded-xl border border-zinc-200 bg-white px-3 text-xs font-semibold text-zinc-800 dark:border-zinc-800 dark:bg-[#141418] dark:text-zinc-200"
          >
            <option value="updated">Sort: Recent</option>
            <option value="name">Sort: Name</option>
          </select>
        </div>
      )}

      {/* Create Project Sheet/Card */}
      {showCreate && (
        <form
          onSubmit={handleCreateSubmit}
          className="mb-6 rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-[#141418]"
        >
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-zinc-950 dark:text-zinc-50">
              {t.projects.createTitle}
            </h2>
            <button
              type="button"
              aria-label={t.projects.cancel}
              onClick={() => setShowCreate(false)}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="sm:col-span-2 lg:col-span-4">
              <label
                htmlFor="new-project-title"
                className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                {t.projects.projectNamePlaceholder}
              </label>
              <input
                id="new-project-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={t.projects.projectNamePlaceholder}
                className="w-full rounded-xl border border-zinc-300 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-950 outline-none focus:border-cyan-500 dark:border-zinc-700 dark:bg-[#09090B] dark:text-zinc-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                {t.projects.aspectRatio}
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {ASPECT_RATIO_PRESETS.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setRatio(r.id)}
                    className={`min-h-[38px] rounded-lg border text-xs font-semibold transition-colors ${
                      ratio === r.id
                        ? 'border-cyan-500 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                        : 'border-zinc-200 bg-zinc-50 text-zinc-700 dark:border-zinc-800 dark:bg-[#222228] dark:text-zinc-300'
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="new-project-res"
                className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                {t.projects.resolution}
              </label>
              <select
                id="new-project-res"
                value={resolution}
                onChange={(e) => setResolution(e.target.value as ResolutionPreset)}
                className="min-h-[40px] w-full rounded-lg border border-zinc-300 bg-zinc-50 px-3 text-sm text-zinc-950 dark:border-zinc-700 dark:bg-[#222228] dark:text-zinc-100"
              >
                <option value="720p">720p HD</option>
                <option value="1080p">1080p Full HD</option>
                <option value="2K">2K QHD</option>
                <option value="4K">4K Ultra HD</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="new-project-fps"
                className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                {t.projects.fps}
              </label>
              <select
                id="new-project-fps"
                value={fps}
                onChange={(e) => setFps(Number(e.target.value) as FpsOption)}
                className="min-h-[40px] w-full rounded-lg border border-zinc-300 bg-zinc-50 px-3 text-sm text-zinc-950 dark:border-zinc-700 dark:bg-[#222228] dark:text-zinc-100"
              >
                <option value={24}>24 fps (Cinema)</option>
                <option value={30}>30 fps (Standard)</option>
                <option value={60}>60 fps (Smooth)</option>
              </select>
            </div>

            <div className="sm:col-span-2 lg:col-span-4">
              <label className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                {t.projects.chooseVideo}
              </label>
              <input
                ref={createMediaInputRef}
                type="file"
                multiple
                accept="video/*,image/*,.mp4,.mov,.webm,.mkv,.jpg,.jpeg,.png,.webp"
                onChange={(e) => {
                  const files = Array.from(e.target.files || []);
                  e.target.value = '';
                  if (files.length > 0) {
                    setSelectedFiles((prev) => [...prev, ...files]);
                    if (!title.trim()) {
                      setTitle(files[0].name.replace(/\.[^.]+$/, ''));
                    }
                  }
                }}
                className="hidden"
              />
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => createMediaInputRef.current?.click()}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-dashed border-cyan-500/60 bg-cyan-500/5 px-4 py-2 text-xs font-semibold text-cyan-700 hover:bg-cyan-500/15 dark:text-cyan-300"
                >
                  <Upload className="h-4 w-4" />
                  <span>
                    {selectedFiles.length > 0
                      ? `+ Add More Media (${selectedFiles.length} chosen)`
                      : t.projects.chooseVideoBtn}
                  </span>
                </button>
                {selectedFiles.map((f, idx) => (
                  <div
                    key={`${f.name}_${idx}`}
                    className="inline-flex max-w-[230px] items-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs dark:border-zinc-700 dark:bg-[#09090B]"
                  >
                    <Film className="h-3.5 w-3.5 shrink-0 text-cyan-500" />
                    <span className="truncate font-medium text-zinc-800 dark:text-zinc-200">
                      {f.name}
                    </span>
                    <button
                      type="button"
                      aria-label={`Remove ${f.name}`}
                      onClick={() =>
                        setSelectedFiles((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="rounded p-0.5 text-zinc-500 hover:text-rose-500"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-4">
              <button
                type="submit"
                disabled={isCreating}
                className="min-h-[44px] flex-1 rounded-xl bg-cyan-600 px-4 py-2 text-sm font-semibold text-white hover:bg-cyan-500 disabled:opacity-60 dark:bg-cyan-500 dark:text-zinc-950"
              >
                {isCreating ? 'Preparing Media...' : t.projects.createBtn}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Projects List */}
      {filteredProjects.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 bg-white/70 p-12 text-center dark:border-zinc-800 dark:bg-[#141418]">
          <Film className="mx-auto mb-3 h-10 w-10 text-zinc-400" />
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            {projects.length === 0 ? t.projects.emptyState : 'No matching projects found.'}
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredProjects.map((proj) => {
            const totalDur = calculateProjectDuration(proj.clips);
            const isRenaming = editingId === proj.id;

            return (
              <article
                key={proj.id}
                className="flex flex-col justify-between rounded-2xl border border-zinc-200 bg-white p-4 transition-colors hover:border-cyan-500/50 dark:border-zinc-800 dark:bg-[#141418]"
              >
                <div>
                  {/* Visual Preview Thumbnail Banner */}
                  <button
                    type="button"
                    onClick={() => onOpenProject(proj.id)}
                    aria-label={`${t.projects.open} ${proj.title}`}
                    className="group relative mb-3.5 flex h-36 w-full items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-zinc-900 via-[#161829] to-zinc-950 text-left"
                  >
                    <div
                      className="flex items-center justify-center rounded-lg border border-white/15 bg-gradient-to-tr from-cyan-500/20 to-violet-500/25 shadow-inner transition-transform duration-200 group-hover:scale-105"
                      style={{
                        width: proj.aspectRatio === '16:9' ? '128px' : proj.aspectRatio === '1:1' ? '88px' : '64px',
                        height: proj.aspectRatio === '16:9' ? '72px' : proj.aspectRatio === '1:1' ? '88px' : '110px',
                      }}
                    >
                      <Film className="h-6 w-6 text-cyan-300" />
                    </div>
                    <span className="absolute bottom-2.5 right-2.5 rounded-md bg-black/75 px-2 py-0.5 font-mono text-[11px] font-medium text-zinc-100 tabular-nums">
                      {formatTimecode(totalDur)}
                    </span>
                  </button>

                  {isRenaming ? (
                    <div className="mb-2 flex items-center gap-1.5">
                      <input
                        type="text"
                        value={editingTitle}
                        onChange={(e) => setEditingTitle(e.target.value)}
                        aria-label={t.projects.rename}
                        className="min-w-0 flex-1 rounded-lg border border-cyan-500 bg-zinc-50 px-2.5 py-1.5 text-sm text-zinc-950 dark:bg-[#09090B] dark:text-zinc-100"
                        autoFocus
                      />
                      <button
                        type="button"
                        aria-label="Save name"
                        onClick={() => {
                          if (editingTitle.trim()) onRenameProject(proj.id, editingTitle.trim());
                          setEditingId(null);
                        }}
                        className="flex h-9 w-9 items-center justify-center rounded-lg bg-cyan-600 text-white"
                      >
                        <Check className="h-4 w-4" />
                      </button>
                    </div>
                  ) : (
                    <h2 className="truncate text-base font-semibold text-zinc-950 dark:text-zinc-50">
                      {proj.title}
                    </h2>
                  )}

                  {/* Clean unboxed metadata (zero-pill discipline) */}
                  <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
                    <span>{proj.aspectRatio}</span>
                    <span aria-hidden="true">·</span>
                    <span>{proj.resolution}</span>
                    <span aria-hidden="true">·</span>
                    <span>{proj.fps}fps</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {proj.clips.length} {t.projects.clipsCount}
                    </span>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-zinc-100 pt-3 dark:border-zinc-800/80">
                  <button
                    type="button"
                    onClick={() => onOpenProject(proj.id)}
                    className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-zinc-900 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-zinc-800 dark:bg-[#222228] dark:text-cyan-300 dark:hover:bg-zinc-700"
                  >
                    <FolderOpen className="h-3.5 w-3.5" />
                    <span className="whitespace-nowrap">{t.projects.open}</span>
                  </button>

                  <button
                    type="button"
                    aria-label={`${t.projects.rename} ${proj.title}`}
                    onClick={() => {
                      setEditingId(proj.id);
                      setEditingTitle(proj.title);
                    }}
                    className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-zinc-200 text-zinc-600 hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-800"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    aria-label={`${t.projects.duplicate} ${proj.title}`}
                    onClick={() => onDuplicateProject(proj.id)}
                    className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-zinc-200 text-zinc-600 hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-800"
                  >
                    <Copy className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    aria-label={`${t.projects.delete} ${proj.title}`}
                    onClick={() => onDeleteProject(proj.id)}
                    className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-zinc-200 text-rose-600 hover:bg-rose-50 dark:border-zinc-800 dark:text-rose-400 dark:hover:bg-rose-950/40"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
