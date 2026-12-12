import React, { useEffect, useMemo, useState } from 'react';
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
  loadAllMediaAssets,
  loadCustomFonts,
  loadCustomTextPresets,
  loadProjects,
  loadSettings,
  saveCustomFonts,
  saveCustomTextPresets,
  saveProjects,
  saveSettings,
} from './engine/storage';
import { createBlankProject, uid } from './engine/timelineEngine';
import { registerStoredCustomFont } from './engine/mediaImport';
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

  // Load persisted IndexedDB media assets & custom fonts on startup
  useEffect(() => {
    loadAllMediaAssets().then((assets) => {
      if (assets.length > 0) {
        setMediaMap((prev) => {
          const next = new Map(prev);
          assets.forEach((a) => next.set(a.id, a));
          return next;
        });
      }
    });
    customFonts.forEach((f) => {
      registerStoredCustomFont(f);
    });
  }, []);

  const updateSettings = (patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveSettings(next);
      return next;
    });
  };

  const updateProjectsList = (updater: (prev: Project[]) => Project[]) => {
    setProjects((prev) => {
      const next = updater(prev);
      saveProjects(next);
      return next;
    });
  };

  const handleCreateProject = (
    title: string,
    ratio: AspectRatio,
    res: ResolutionPreset,
    fps: FpsOption
  ) => {
    const proj = createBlankProject(title, ratio, res, fps);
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

  const handleDeleteProject = (projectId: string) => {
    updateProjectsList((prev) => prev.filter((p) => p.id !== projectId));
    if (activeProjectId === projectId) setActiveProjectId(null);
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
        onExitToProjects={() => setActiveProjectId(null)}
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
