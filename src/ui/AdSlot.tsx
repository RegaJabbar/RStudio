import React, { useEffect, useRef } from 'react';
import { Megaphone } from 'lucide-react';
import type { AdSenseSettings } from '../models/types';

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

interface AdSlotProps {
  adSettings: AdSenseSettings;
  slotType: 'banner' | 'export';
  className?: string;
}

export function isValidAdSensePublisherId(pubId: string): boolean {
  return /^(ca-)?pub-\d{10,20}$/.test(pubId.trim());
}

export const AdSlot: React.FC<AdSlotProps> = ({ adSettings, slotType, className = '' }) => {
  const pushedRef = useRef(false);
  const pubId = adSettings.adsensePublisherId.trim();
  const normalizedPubId = pubId.startsWith('ca-') ? pubId : pubId ? `ca-${pubId}` : '';
  const slotId =
    slotType === 'export'
      ? adSettings.adsenseExportSlotId.trim() || adSettings.adsenseBannerSlotId.trim()
      : adSettings.adsenseBannerSlotId.trim();

  const hasValidPub = isValidAdSensePublisherId(pubId);
  const isOnline = typeof navigator !== 'undefined' ? navigator.onLine : false;
  const shouldServeLive = Boolean(adSettings.adsEnabled && hasValidPub && isOnline);

  useEffect(() => {
    if (!shouldServeLive || typeof document === 'undefined') return;

    const scriptId = 'rstudio-adsense-script';
    if (!document.getElementById(scriptId)) {
      const s = document.createElement('script');
      s.id = scriptId;
      s.async = true;
      s.crossOrigin = 'anonymous';
      s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(
        normalizedPubId
      )}`;
      document.head.appendChild(s);
    }

    if (!pushedRef.current) {
      pushedRef.current = true;
      try {
        (window.adsbygoogle = window.adsbygoogle || []).push({});
      } catch {
        // AdSense blocked or offline
      }
    }
  }, [shouldServeLive, normalizedPubId, slotId]);

  if (!adSettings.adsEnabled && !adSettings.adsTestPreview) {
    return null;
  }

  if (adSettings.adsTestPreview) {
    return (
      <div
        data-testid={`ad-slot-preview-${slotType}`}
        className={`flex items-center justify-between gap-3 rounded-xl border border-dashed border-amber-500/50 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-800 dark:text-amber-200 ${className}`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <Megaphone className="h-4 w-4 shrink-0 text-amber-500" />
          <div className="min-w-0">
            <p className="truncate font-semibold">
              Google AdSense {slotType === 'export' ? 'Export Card' : 'Banner'} Placement Preview
            </p>
            <p className="truncate text-[10px] opacity-80">
              {hasValidPub ? `Publisher: ${normalizedPubId}` : 'Connect your ca-pub- Publisher ID in Settings'}
              {slotId ? ` · Slot: ${slotId}` : ''}
            </p>
          </div>
        </div>
        <span className="shrink-0 rounded-md bg-amber-500/20 px-2 py-0.5 font-mono text-[10px] font-bold">
          AD TEST
        </span>
      </div>
    );
  }

  if (!shouldServeLive) {
    return null;
  }

  return (
    <div
      data-testid={`ad-slot-live-${slotType}`}
      className={`overflow-hidden rounded-xl border border-zinc-200/80 bg-white/80 p-1.5 text-center dark:border-zinc-800 dark:bg-[#141418] ${className}`}
    >
      <p className="mb-1 text-[9px] font-medium uppercase tracking-wider text-zinc-400">
        Sponsored
      </p>
      <ins
        className="adsbygoogle block min-h-[60px] w-full"
        style={{ display: 'block' }}
        data-ad-client={normalizedPubId}
        data-ad-slot={slotId || 'auto'}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </div>
  );
};
