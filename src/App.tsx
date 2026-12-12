import React, { useEffect, useMemo, useRef, useState } from 'react';
import type {
  AppSettings,
  AspectRatio,
  CustomFontAsset,
  CustomTextPreset,
  FpsOption,
  MediaAsset,
  Project,
  ResolutionPreset,
} from './models/types';
import { TRANSLATIONS, isRtlLanguage } from './i18n/translations';
import {
  collectReferencedMediaIds,
  deleteProjectAndCleanupStorage,
  hydrateAuthoritativeProjectsState,
  loadAllMediaAssets,
  loadCustomFonts,
  loadCustomTextPresets,
  loadProjects,
  loadSettings,
  pruneOrphanMediaAssets,
  saveCustomFonts,
  saveCustomTextPresets,
  saveProjects,
  saveSettings,
  storeMediaAsset,
} from './engine/storage';
import { createBlankProject, createDefaultClip, uid } from './engine/timelineEngine';
import {
  extractVideoThumbnailsAsync,
  importDeviceMediaFile,
  registerStoredCustomFont,
} from './engine/mediaImport';
import { ProjectsHub } from './ui/ProjectsHub';
import { SettingsView } from './ui/SettingsView';
import { BottomHubNav } from './ui/BottomHubNav';
import { EditorWorkspace } from './ui/EditorWorkspace';

export default function App() {
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [projects, setProjects] = useState<Project[]>(() => loadProjects());
  const [hubTab, setHubTab] = useState<'projects' | 'settings'>('projects');
  const [activeProjectId, setActiveProjectId] = useState<string | null>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') {
        const list = loadProjects();
        return list[0]?.id ?? null;
      }
    }
    return null;
  });

  const [mediaMap, setMediaMap] = useState<Map<string, MediaAsset>>(() => new Map());
  const [customFonts, setCustomFonts] = useState<CustomFontAsset[]>(() => loadCustomFonts());
  const [customPresets, setCustomPresets] = useState<CustomTextPreset[]>(() => loadCustomTextPresets());
  const projectsRef = useRef(projects);
  projectsRef.current = projects;
  const hasUserMutatedRef = useRef(false);

  const t = TRANSLATIONS[settings.language];
  const isRtl = isRtlLanguage(settings.language);

  // Sync Dark/Light theme and RTL/LTR direction on document root
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.dir = isRtl ? 'rtl' : 'ltr';
    root.lang = settings.language;
  }, [settings.theme, settings.language, isRtl]);

  // Load persisted IndexedDB media assets, reconcile authoritative projects state, & load custom fonts
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const reconciled = await hydrateAuthoritativeProjectsState();
      if (!cancelled && reconciled && !hasUserMutatedRef.current) {
        setProjects(reconciled);
        setActiveProjectId((curr) =>
          curr && reconciled.some((p) => p.id === curr) ? curr : null
        );
      }
      const assets = await loadAllMediaAssets();
      if (!cancelled && assets.length > 0) {
        setMediaMap((prev) => {
          const next = new Map(prev);
          assets.forEach((a) => next.set(a.id, a));
          return next;
        });
      }
    })();
    customFonts.forEach((f) => {
      registerStoredCustomFont(f);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const updateSettings = (patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveSettings(next);
      return next;
    });
  };

  const updateProjectsList = (updater: (prev: Project[]) => Project[]) => {
    hasUserMutatedRef.current = true;
    setProjects((prev) => {
      const next = updater(prev);
      projectsRef.current = next;
      saveProjects(next);
      return next;
    });
  };

  const handleCreateProject = async (
    title: string,
    ratio: AspectRatio,
    res: ResolutionPreset,
    fps: FpsOption,
    initialFiles?: File[]
  ) => {
    const proj = createBlankProject(title, ratio, res, fps);

    if (initialFiles && initialFiles.length > 0) {
      const importedAssets = await Promise.all(initialFiles.map((f) => importDeviceMediaFile(f)));
      let cursor = 0;
      const initialClips = importedAssets.map((asset) => {
        const clipType =
          asset.kind === 'audio' ? 'audio' : asset.kind === 'photo' ? 'photo' : 'video';
        const trackId = clipType === 'audio' ? 'track_audio' : 'track_video';
        const dur = Math.max(0.5, Number((asset.duration || 5).toFixed(2)));
        const clip = createDefaultClip({
          trackId,
          type: clipType,
          name: asset.name,
          startTime: cursor,
          duration: dur,
          sourceDuration: asset.duration || dur,
          mediaId: asset.id,
        });
        cursor = Number((cursor + dur).toFixed(2));
        return clip;
      });

      proj.clips = initialClips;

      setMediaMap((prev) => {
        const next = new Map(prev);
        importedAssets.forEach((a) => next.set(a.id, a));
        return next;
      });

      importedAssets.forEach((asset) => {
        void storeMediaAsset(asset);
        if (asset.kind === 'video' && asset.objectUrl) {
          void extractVideoThumbnailsAsync(asset.objectUrl, asset.duration).then((thumbnails) => {
            if (thumbnails.length > 0) {
              const updated = { ...asset, thumbnails };
              setMediaMap((prev) => {
                const next = new Map(prev);
                next.set(asset.id, updated);
                return next;
              });
              void storeMediaAsset(updated);
            }
          });
        }
      });
    }

    updateProjectsList((prev) => [proj, ...prev]);
    setActiveProjectId(proj.id);
  };

  const handleDuplicateProject = (projectId: string) => {
    const found = projects.find((p) => p.id === projectId);
    if (!found) return;
    const copy: Project = {
      ...found,
      id: uid('proj'),
      title: `${found.title} (Copy)`,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    updateProjectsList((prev) => [copy, ...prev]);
  };

  const cleanupUnreferencedMediaInMemory = (remainingProjects: Project[]) => {
    const referencedIds = collectReferencedMediaIds(remainingProjects);
    setMediaMap((prev) => {
      let changed = false;
      const next = new Map<string, MediaAsset>();
      prev.forEach((asset, id) => {
        if (referencedIds.has(id)) {
          next.set(id, asset);
        } else {
          changed = true;
          if (asset.objectUrl) {
            try {
              URL.revokeObjectURL(asset.objectUrl);
            } catch {
              // ignore
            }
          }
        }
      });
      return changed ? next : prev;
    });
  };

  const handleDeleteProject = (projectId: string) => {
    hasUserMutatedRef.current = true;
    const remaining = projectsRef.current.filter((p) => p.id !== projectId);
    projectsRef.current = remaining;
    setProjects(remaining);
    if (activeProjectId === projectId) setActiveProjectId(null);
    cleanupUnreferencedMediaInMemory(remaining);
    void deleteProjectAndCleanupStorage(projectId, remaining);
  };

  const handleRenameProject = (projectId: string, newTitle: string) => {
    updateProjectsList((prev) =>
      prev.map((p) => (p.id === projectId ? { ...p, title: newTitle, updatedAt: Date.now() } : p))
    );
  };

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) || null,
    [projects, activeProjectId]
  );

  if (activeProject) {
    return (
      <EditorWorkspace
        project={activeProject}
        t={t}
        mediaMap={mediaMap}
        hapticsEnabled={settings.hapticsEnabled}
        customFonts={customFonts}
        customPresets={customPresets}
        onSaveProject={(updated) =>
          updateProjectsList((prev) => prev.map((p) => (p.id === updated.id ? updated : p)))
        }
        onExitToProjects={() => {
          setActiveProjectId(null);
          cleanupUnreferencedMediaInMemory(projectsRef.current);
          void pruneOrphanMediaAssets(projectsRef.current);
        }}
        onAddMediaAssets={(assets) =>
          setMediaMap((prev) => {
            const next = new Map(prev);
            assets.forEach((a) => next.set(a.id, a));
            return next;
          })
        }
        onUpdateMediaAsset={(assetId, patch) =>
          setMediaMap((prev) => {
            const existing = prev.get(assetId);
            if (!existing) return prev;
            const next = new Map(prev);
            next.set(assetId, { ...existing, ...patch });
            return next;
          })
        }
        onAddCustomFont={(font) => {
          setCustomFonts((prev) => {
            const next = [...prev, font];
            saveCustomFonts(next);
            return next;
          });
        }}
        onDeleteCustomFont={(fontId) => {
          setCustomFonts((prev) => {
            const next = prev.filter((f) => f.id !== fontId);
            saveCustomFonts(next);
            return next;
          });
        }}
        onSaveTextPreset={(preset) => {
          setCustomPresets((prev) => {
            const next = [...prev, preset];
            saveCustomTextPresets(next);
            return next;
          });
        }}
      />
    );
  }

  return (
    <div className="min-h-dvh bg-zinc-50 text-zinc-950 dark:bg-[#09090B] dark:text-zinc-100">
      <header className="sticky top-0 z-30 border-b border-zinc-200 bg-white/90 px-4 pb-3 pt-[calc(0.75rem+env(safe-area-inset-top,0px))] backdrop-blur-md dark:border-zinc-800 dark:bg-[#141418]/90 sm:px-6">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <img
              src="/assets/aistudio/rstudio_icon_ffa1204c.jpeg"
              alt="RStudio icon"
              className="h-8 w-8 rounded-lg object-cover shadow-sm"
            />
            <span className="text-base font-bold tracking-tight whitespace-nowrap">
              {t.appName}
            </span>
          </div>
        </div>
      </header>

      <main>
        {hubTab === 'projects' ? (
          <ProjectsHub
            projects={projects}
            t={t}
            defaultResolution={settings.defaultResolution}
            defaultFps={settings.defaultFps}
            onOpenProject={(id) => setActiveProjectId(id)}
            onCreateProject={handleCreateProject}
            onDuplicateProject={handleDuplicateProject}
            onDeleteProject={handleDeleteProject}
            onRenameProject={handleRenameProject}
          />
        ) : (
          <SettingsView settings={settings} t={t} onUpdateSettings={updateSettings} />
        )}
      </main>

      <BottomHubNav activeTab={hubTab} onSelectTab={setHubTab} t={t} />
    </div>
  );
}
