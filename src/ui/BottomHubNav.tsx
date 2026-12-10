import React from 'react';
import { FolderKanban, Settings } from 'lucide-react';
import type { TranslationDict } from '../i18n/translations';

interface BottomHubNavProps {
  activeTab: 'projects' | 'settings';
  onSelectTab: (tab: 'projects' | 'settings') => void;
  t: TranslationDict;
}

export const BottomHubNav: React.FC<BottomHubNavProps> = ({ activeTab, onSelectTab, t }) => {
  return (
    <nav
      aria-label="Primary Navigation"
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-zinc-200 bg-white/95 backdrop-blur-md dark:border-zinc-800 dark:bg-[#141418]/95"
    >
      <div className="mx-auto grid h-16 max-w-5xl grid-cols-2 items-center">
        <button
          type="button"
          onClick={() => onSelectTab('projects')}
          aria-current={activeTab === 'projects' ? 'page' : undefined}
          className={`flex h-full flex-col items-center justify-center gap-1 transition-colors ${
            activeTab === 'projects'
              ? 'text-cyan-600 dark:text-cyan-400'
              : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
          }`}
        >
          <FolderKanban className="h-5 w-5" />
          <span className="text-xs font-semibold">{t.tabs.projects}</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('settings')}
          aria-current={activeTab === 'settings' ? 'page' : undefined}
          className={`flex h-full flex-col items-center justify-center gap-1 transition-colors ${
            activeTab === 'settings'
              ? 'text-cyan-600 dark:text-cyan-400'
              : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
          }`}
        >
          <Settings className="h-5 w-5" />
          <span className="text-xs font-semibold">{t.tabs.settings}</span>
        </button>
      </div>
    </nav>
  );
};
