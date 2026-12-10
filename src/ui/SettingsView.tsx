import React, { useState } from 'react';
import { CheckCircle2, Globe, Info, Megaphone, Moon, ShieldCheck, Smartphone, Sun } from 'lucide-react';
import type { AppLanguage, AppSettings, AppTheme } from '../models/types';
import type { TranslationDict } from '../i18n/translations';
import { PWAInstallButton } from './PWAInstallButton';
import { isValidAdSensePublisherId } from './AdSlot';

interface SettingsViewProps {
  settings: AppSettings;
  t: TranslationDict;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ settings, t, onUpdateSettings }) => {
  const [adSavedToast, setAdSavedToast] = useState(false);

  const setTheme = (theme: AppTheme) => onUpdateSettings({ theme });
  const setLanguage = (language: AppLanguage) => onUpdateSettings({ language });

  const ad = settings.adSettings;
  const pubValid = isValidAdSensePublisherId(ad.adsensePublisherId);

  const updateAd = (patch: Partial<AppSettings['adSettings']>) => {
    onUpdateSettings({
      adSettings: {
        ...ad,
        ...patch,
      },
    });
  };

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-28 pt-5 sm:px-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50 sm:text-3xl">
          {t.settings.title}
        </h1>
      </div>

      <div className="space-y-5">
        {/* Theme Section */}
        <section className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-[#141418]">
          <div className="mb-3 flex items-center gap-2">
            <Sun className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
            <h2 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
              {t.settings.appearance}
            </h2>
          </div>
          <p className="mb-3 text-xs text-zinc-600 dark:text-zinc-400">{t.settings.themeLabel}</p>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setTheme('dark')}
              aria-pressed={settings.theme === 'dark'}
              className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors ${
                settings.theme === 'dark'
                  ? 'border-cyan-500 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                  : 'border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-[#222228] dark:text-zinc-300'
              }`}
            >
              <Moon className="h-4 w-4" />
              <span>{t.settings.darkMode}</span>
            </button>
            <button
              type="button"
              onClick={() => setTheme('light')}
              aria-pressed={settings.theme === 'light'}
              className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors ${
                settings.theme === 'light'
                  ? 'border-cyan-600 bg-cyan-50 text-cyan-800 dark:text-cyan-200'
                  : 'border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-[#222228] dark:text-zinc-300'
              }`}
            >
              <Sun className="h-4 w-4" />
              <span>{t.settings.lightMode}</span>
            </button>
          </div>
        </section>

        {/* Language Switcher */}
        <section className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-[#141418]">
          <div className="mb-3 flex items-center gap-2">
            <Globe className="h-4 w-4 text-violet-600 dark:text-violet-400" />
            <h2 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
              {t.settings.languageSection}
            </h2>
          </div>
          <p className="mb-3 text-xs text-zinc-600 dark:text-zinc-400">{t.settings.languageLabel}</p>
          <div className="grid gap-2 sm:grid-cols-3">
            {(
              [
                { code: 'en', label: t.settings.langEnglish },
                { code: 'ckb', label: t.settings.langKurdish },
                { code: 'ar', label: t.settings.langArabic },
              ] as Array<{ code: AppLanguage; label: string }>
            ).map((item) => (
              <button
                key={item.code}
                type="button"
                onClick={() => setLanguage(item.code)}
                aria-pressed={settings.language === item.code}
                className={`flex min-h-[48px] items-center justify-center rounded-xl border px-3 py-2 text-sm font-semibold transition-colors ${
                  settings.language === item.code
                    ? 'border-violet-500 bg-violet-500/15 text-violet-700 dark:text-violet-300'
                    : 'border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-[#222228] dark:text-zinc-300'
                }`}
              >
                <span className="truncate">{item.label}</span>
              </button>
            ))}
          </div>
        </section>

        {/* Google AdSense Monetization Connection */}
        <section className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-[#141418]">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Megaphone className="h-4 w-4 text-amber-500" />
              <h2 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                {t.settings.adsSection}
              </h2>
            </div>
            {pubValid && ad.adsEnabled && (
              <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="h-3 w-3" />
                Connected
              </span>
            )}
          </div>
          <p className="mb-3 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
            {t.settings.adsDesc}
          </p>

          <div className="space-y-3 text-xs">
            <label className="flex min-h-[40px] cursor-pointer items-center justify-between gap-3">
              <span className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
                {t.settings.enableAds}
              </span>
              <input
                type="checkbox"
                checked={ad.adsEnabled}
                onChange={(e) => updateAd({ adsEnabled: e.target.checked })}
                className="h-5 w-5 accent-amber-500"
              />
            </label>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block font-medium text-zinc-700 dark:text-zinc-300">
                  {t.settings.publisherId}
                </span>
                <input
                  type="text"
                  value={ad.adsensePublisherId}
                  onChange={(e) => updateAd({ adsensePublisherId: e.target.value })}
                  placeholder="ca-pub-1234567890123456"
                  className="w-full rounded-xl border border-zinc-300 bg-zinc-50 px-3 py-2 font-mono text-xs text-zinc-950 dark:border-zinc-700 dark:bg-[#09090B] dark:text-zinc-100"
                />
              </label>

              <label className="block">
                <span className="mb-1 block font-medium text-zinc-700 dark:text-zinc-300">
                  {t.settings.bannerSlotId}
                </span>
                <input
                  type="text"
                  value={ad.adsenseBannerSlotId}
                  onChange={(e) => updateAd({ adsenseBannerSlotId: e.target.value })}
                  placeholder="1234567890"
                  className="w-full rounded-xl border border-zinc-300 bg-zinc-50 px-3 py-2 font-mono text-xs text-zinc-950 dark:border-zinc-700 dark:bg-[#09090B] dark:text-zinc-100"
                />
              </label>

              <label className="block">
                <span className="mb-1 block font-medium text-zinc-700 dark:text-zinc-300">
                  {t.settings.exportSlotId}
                </span>
                <input
                  type="text"
                  value={ad.adsenseExportSlotId}
                  onChange={(e) => updateAd({ adsenseExportSlotId: e.target.value })}
                  placeholder="0987654321"
                  className="w-full rounded-xl border border-zinc-300 bg-zinc-50 px-3 py-2 font-mono text-xs text-zinc-950 dark:border-zinc-700 dark:bg-[#09090B] dark:text-zinc-100"
                />
              </label>

              <label className="flex min-h-[40px] cursor-pointer items-center justify-between gap-2 self-end rounded-xl border border-zinc-200 px-3 py-2 dark:border-zinc-800">
                <span className="font-medium text-zinc-800 dark:text-zinc-200">
                  {t.settings.adsTestPreview}
                </span>
                <input
                  type="checkbox"
                  checked={ad.adsTestPreview}
                  onChange={(e) => updateAd({ adsTestPreview: e.target.checked })}
                  className="h-4 w-4 accent-amber-500"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <span className="text-[11px] text-zinc-500">
                Ads load automatically only when online; video editing works offline anytime.
              </span>
              <button
                type="button"
                onClick={() => {
                  updateAd({ adsEnabled: true });
                  setAdSavedToast(true);
                  setTimeout(() => setAdSavedToast(false), 2500);
                }}
                className="min-h-[38px] rounded-xl bg-amber-500 px-4 py-1.5 font-semibold text-zinc-950 hover:bg-amber-400"
              >
                {t.settings.saveAdsBtn}
              </button>
            </div>

            {adSavedToast && (
              <p className="font-medium text-emerald-600 dark:text-emerald-400">
                Google AdSense settings saved!
              </p>
            )}
          </div>
        </section>

        {/* Engine & Preferences */}
        <section className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-[#141418]">
          <div className="mb-3 flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <h2 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
              {t.settings.engineSection}
            </h2>
          </div>
          <div className="mb-4 rounded-xl border border-zinc-200 bg-zinc-50 p-3.5 dark:border-zinc-800 dark:bg-[#09090B]">
            <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
              {t.settings.offlineEngineStatus}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
              {t.settings.offlineEngineDesc}
            </p>
          </div>

          <div className="space-y-3">
            <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-3">
              <span className="flex items-center gap-2 text-sm text-zinc-800 dark:text-zinc-200">
                <Smartphone className="h-4 w-4 text-zinc-500" />
                {t.settings.haptics}
              </span>
              <input
                type="checkbox"
                checked={settings.hapticsEnabled}
                onChange={(e) => onUpdateSettings({ hapticsEnabled: e.target.checked })}
                className="h-5 w-5 accent-cyan-500"
              />
            </label>

            <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-3">
              <span className="text-sm text-zinc-800 dark:text-zinc-200">{t.settings.autoSave}</span>
              <input
                type="checkbox"
                checked={settings.autoSaveDrafts}
                onChange={(e) => onUpdateSettings({ autoSaveDrafts: e.target.checked })}
                className="h-5 w-5 accent-cyan-500"
              />
            </label>
          </div>
        </section>

        {/* About & Credits */}
        <section className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-[#141418]">
          <div className="mb-3 flex items-center gap-2">
            <Info className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
            <h2 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
              {t.settings.aboutSection}
            </h2>
          </div>
          <div className="space-y-2 text-sm">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-2 dark:border-zinc-800">
              <span className="text-zinc-600 dark:text-zinc-400">{t.settings.versionLabel}</span>
              <span className="font-mono font-semibold text-zinc-950 dark:text-zinc-100 tabular-nums">
                {t.settings.versionValue}
              </span>
            </div>
            <div className="flex flex-col items-center pt-3 text-center">
              <img
                src="/assets/aistudio/rstudio_icon_ffa1204c.jpeg"
                alt="RStudio"
                className="mb-2.5 h-12 w-12 rounded-xl object-cover shadow-sm"
              />
              <p className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                {t.settings.createdBy}
              </p>
              <p className="mt-1 text-xs font-medium text-cyan-600 dark:text-cyan-400">
                {t.settings.freeForYou}
              </p>
              <div className="mt-4 w-full">
                <PWAInstallButton />
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
