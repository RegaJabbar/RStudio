import { Capacitor, registerPlugin } from '@capacitor/core';

export interface NativeVoiceInfo {
  name: string;
  locale: string;
  languageName: string;
  quality: number;
  requiresNetwork: boolean;
}

interface RStudioNativePluginContract {
  getNativeVoices(): Promise<{ available: boolean; voices: NativeVoiceInfo[] }>;
  speakPreview(opts: {
    text: string;
    language?: string;
    voiceName?: string;
    rate?: number;
    pitch?: number;
  }): Promise<{ started: boolean }>;
  stopPreview(): Promise<void>;
  synthesizeToWav(opts: {
    text: string;
    language?: string;
    voiceName?: string;
    rate?: number;
    pitch?: number;
  }): Promise<{ base64: string; mimeType: string }>;
  saveFileToDownloads(opts: {
    base64: string;
    fileName: string;
    mimeType: string;
  }): Promise<{ saved: boolean; path: string; uri?: string }>;
  shareFile(opts: {
    base64: string;
    fileName: string;
    mimeType: string;
  }): Promise<{ shared: boolean }>;
  openExternalUrl(opts: { url: string }): Promise<{ opened: boolean }>;
  writeAppStateJson(opts: { key: string; json: string }): Promise<{ saved: boolean }>;
  readAppStateJson(opts: { key: string }): Promise<{ exists: boolean; json: string }>;
}

const RStudioNative = registerPlugin<RStudioNativePluginContract>('RStudioNative');

export function isAndroidNativeApp(): boolean {
  try {
    return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
  } catch {
    return false;
  }
}

export async function getNativeHumanVoices(): Promise<NativeVoiceInfo[]> {
  if (!isAndroidNativeApp()) return [];
  try {
    const res = await RStudioNative.getNativeVoices();
    return res.available && Array.isArray(res.voices) ? res.voices : [];
  } catch {
    return [];
  }
}

export async function speakNativeHumanPreview(opts: {
  text: string;
  language?: string;
  voiceName?: string;
  rate?: number;
  pitch?: number;
}): Promise<boolean> {
  if (isAndroidNativeApp()) {
    try {
      const res = await RStudioNative.speakPreview(opts);
      return Boolean(res?.started);
    } catch {
      return false;
    }
  }
  // Browser Web Speech API local OS voice preview (only uses on-device localService voices)
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
      const voices = window.speechSynthesis.getVoices();
      const targetLang = (opts.language || 'en').toLowerCase();
      const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
      const localVoices = voices.filter((v) => v.localService);
      const pool = isOffline ? localVoices : localVoices.length > 0 ? localVoices : voices;
      const matched =
        (opts.voiceName && pool.find((v) => v.name === opts.voiceName)) ||
        pool.find((v) => v.lang.toLowerCase().startsWith(targetLang));
      if (!matched && isOffline) {
        return false;
      }
      const utter = new SpeechSynthesisUtterance(opts.text);
      if (matched) utter.voice = matched;
      utter.lang = matched?.lang || opts.language || 'en-US';
      utter.rate = Math.max(0.5, Math.min(2.0, opts.rate ?? 1));
      utter.pitch = Math.max(0.5, Math.min(2.0, opts.pitch ?? 1));
      window.speechSynthesis.speak(utter);
      return true;
    } catch {
      return false;
    }
  }
  return false;
}

export async function stopNativeHumanPreview(): Promise<void> {
  if (isAndroidNativeApp()) {
    try {
      await RStudioNative.stopPreview();
    } catch {
      // ignore
    }
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

export function base64ToBlob(base64: string, mimeType = 'audio/wav'): Blob {
  const clean = base64.includes(',') ? base64.split(',')[1] : base64;
  const binary = atob(clean);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
}

export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = String(reader.result || '');
      const idx = result.indexOf(',');
      resolve(idx >= 0 ? result.slice(idx + 1) : result);
    };
    reader.onerror = () => reject(reader.error || new Error('Blob read failed'));
    reader.readAsDataURL(blob);
  });
}

export async function synthesizeNativeHumanWav(opts: {
  text: string;
  language?: string;
  voiceName?: string;
  rate?: number;
  pitch?: number;
}): Promise<{ blob: Blob; duration: number; waveform: number[] } | null> {
  if (!isAndroidNativeApp()) return null;
  try {
    const res = await RStudioNative.synthesizeToWav(opts);
    if (!res?.base64) return null;
    const blob = base64ToBlob(res.base64, res.mimeType || 'audio/wav');
    const decoded = await extractWavDurationAndWaveform(blob);
    return {
      blob,
      duration: decoded.duration,
      waveform: decoded.waveform,
    };
  } catch {
    return null;
  }
}

export async function saveExportBlobToDevice(
  blob: Blob,
  fileName: string,
  mimeType: string
): Promise<{ savedNative: boolean; path?: string }> {
  if (isAndroidNativeApp()) {
    try {
      const base64 = await blobToBase64(blob);
      const res = await RStudioNative.saveFileToDownloads({ base64, fileName, mimeType });
      if (res?.saved) {
        return { savedNative: true, path: res.path };
      }
    } catch {
      // fall through to browser anchor download
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return { savedNative: false };
}

export async function shareExportBlobNative(
  blob: Blob,
  fileName: string,
  mimeType: string
): Promise<boolean> {
  if (isAndroidNativeApp()) {
    try {
      const base64 = await blobToBase64(blob);
      const res = await RStudioNative.shareFile({ base64, fileName, mimeType });
      return Boolean(res?.shared);
    } catch {
      return false;
    }
  }
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      const file = new File([blob], fileName, { type: mimeType });
      await navigator.share({ files: [file], title: fileName });
      return true;
    } catch {
      return false;
    }
  }
  return false;
}

export async function openExternalUrlNative(url: string): Promise<boolean> {
  if (isAndroidNativeApp()) {
    try {
      const res = await RStudioNative.openExternalUrl({ url });
      return Boolean(res?.opened);
    } catch {
      return false;
    }
  }
  return false;
}

export async function writeNativeAppState(key: string, json: string): Promise<boolean> {
  if (!isAndroidNativeApp()) return false;
  try {
    const res = await RStudioNative.writeAppStateJson({ key, json });
    return Boolean(res?.saved);
  } catch {
    return false;
  }
}

export async function readNativeAppState(key: string): Promise<string | null> {
  if (!isAndroidNativeApp()) return null;
  try {
    const res = await RStudioNative.readAppStateJson({ key });
    return res?.exists ? res.json : null;
  } catch {
    return null;
  }
}

async function extractWavDurationAndWaveform(
  blob: Blob
): Promise<{ duration: number; waveform: number[] }> {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) throw new Error('No AudioContext');
    const ctx = new AudioCtx();
    try {
      const arr = await blob.arrayBuffer();
      const audioBuf = await ctx.decodeAudioData(arr);
      const ch = audioBuf.getChannelData(0);
      const bars = 48;
      const step = Math.max(1, Math.floor(ch.length / bars));
      const waveform: number[] = [];
      for (let b = 0; b < bars; b++) {
        let peak = 0;
        const start = b * step;
        const end = Math.min(ch.length, start + step);
        for (let j = start; j < end; j++) {
          const abs = Math.abs(ch[j]);
          if (abs > peak) peak = abs;
        }
        waveform.push(Number(Math.min(1, Math.max(0.08, peak * 1.2)).toFixed(2)));
      }
      return {
        duration: Math.max(0.6, Number(audioBuf.duration.toFixed(2))),
        waveform,
      };
    } finally {
      await ctx.close().catch(() => {});
    }
  } catch {
    return {
      duration: 2.5,
      waveform: Array.from({ length: 48 }, (_, i) =>
        Number((0.25 + 0.65 * Math.abs(Math.sin(i * 0.45))).toFixed(2))
      ),
    };
  }
}
