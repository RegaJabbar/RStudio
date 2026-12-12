import React from 'react';
import { FolderKanban, Settings, Youtube } from 'lucide-react';
import type { TranslationDict } from '../i18n/translations';
import { isAndroidNativeApp, openExternalUrlNative } from '../ai/nativeBridge';

const YT_CHANNEL_URL = 'https://www.youtube.com/@iMobileGaming';

interface BottomHubNavProps {
  activeTab: 'projects' | 'settings';
  onSelectTab: (tab: 'projects' | 'settings') => void;
  t: TranslationDict;
}

export const BottomHubNav: React.FC<BottomHubNavProps> = ({ activeTab, onSelectTab, t }) => {
  const handleChannelClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (isAndroidNativeApp()) {
      e.preventDefault();
      openExternalUrlNative(YT_CHANNEL_URL);
    }
  };

  return (
    <nav
      aria-label="Primary Navigation"
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-zinc-200 bg-white/95 pb-safe backdrop-blur-md dark:border-zinc-800 dark:bg-[#141418]/95"
    >
      <div className="mx-auto grid h-16 max-w-5xl grid-cols-3 items-center">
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

        <a
          href={YT_CHANNEL_URL}
          target="_blank"
          rel="noopener noreferrer"
          onClick={handleChannelClick}
          aria-label="My YT Channel"
          className="flex h-full flex-col items-center justify-center gap-1 text-rose-600 transition-colors hover:text-rose-500 dark:text-rose-400 dark:hover:text-rose-300"
        >
          <Youtube className="h-5 w-5" />
          <span className="text-xs font-semibold whitespace-nowrap">{t.tabs.youtubeChannel}</span>
        </a>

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
