import type { CustomFontAsset, MediaAsset } from '../models/types';
import { uid } from './timelineEngine';

export async function importDeviceMediaFile(file: File): Promise<MediaAsset> {
  const mime = file.type || '';
  const lowerName = file.name.toLowerCase();
  const id = uid('media');
  const objectUrl = URL.createObjectURL(file);

  if (mime.startsWith('image/') || /\.(jpg|jpeg|png|webp|gif|heic)$/i.test(lowerName)) {
    const { thumb, width, height } = await createImageThumbnail(objectUrl);
    return {
      id,
      name: file.name,
      kind: 'photo',
      mimeType: mime || 'image/jpeg',
      duration: 5,
      width,
      height,
      thumbnails: thumb ? [thumb] : [],
      blob: file,
      objectUrl,
    };
  }

  if (mime.startsWith('audio/') || /\.(mp3|wav|m4a|aac|ogg|flac)$/i.test(lowerName)) {
    const { duration, waveform } = await extractAudioWaveformFast(objectUrl, file);
    return {
      id,
      name: file.name,
      kind: 'audio',
      mimeType: mime,
      duration,
      thumbnails: [],
      waveform,
      blob: file,
      objectUrl,
    };
  }

  // Instant non-blocking video metadata inspection (preload="metadata", zero frame-seek stall)
  const { duration, width, height } = await extractVideoMetadataFast(objectUrl);
  return {
    id,
    name: file.name,
    kind: 'video',
    mimeType: mime || 'video/mp4',
    duration,
    width,
    height,
    thumbnails: [],
    blob: file,
    objectUrl,
  };
}

function createImageThumbnail(url: string): Promise<{ thumb: string; width: number; height: number }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = 160;
      c.height = 90;
      const ctx = c.getContext('2d');
      let thumb = '';
      if (ctx) {
        ctx.drawImage(img, 0, 0, c.width, c.height);
        thumb = c.toDataURL('image/jpeg', 0.7);
      }
      resolve({
        thumb,
        width: img.naturalWidth || 1080,
        height: img.naturalHeight || 1920,
      });
    };
    img.onerror = () => resolve({ thumb: '', width: 1080, height: 1920 });
    img.src = url;
  });
}

function extractVideoMetadataFast(
  url: string
): Promise<{ duration: number; width: number; height: number }> {
  return new Promise((resolve) => {
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.muted = true;
    video.playsInline = true;

    let settled = false;
    const cleanup = () => {
      video.onloadedmetadata = null;
      video.onerror = null;
      try {
        video.removeAttribute('src');
        video.load();
      } catch {
        // ignore cleanup errors
      }
    };

    const finish = (res: { duration: number; width: number; height: number }) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(res);
    };

    const guardTimer = setTimeout(
      () => finish({ duration: 6, width: 1080, height: 1920 }),
      3500
    );

    video.onloadedmetadata = () => {
      clearTimeout(guardTimer);
      const duration =
        Number.isFinite(video.duration) && video.duration > 0
          ? Number(video.duration.toFixed(2))
          : 6;
      const width = video.videoWidth || 1080;
      const height = video.videoHeight || 1920;
      finish({ duration, width, height });
    };

    video.onerror = () => {
      clearTimeout(guardTimer);
      finish({ duration: 6, width: 1080, height: 1920 });
    };

    video.src = url;
  });
}

export function extractVideoThumbnailsAsync(
  url: string,
  duration: number
): Promise<string[]> {
  return new Promise((resolve) => {
    const video = document.createElement('video');
    video.preload = 'auto';
    video.muted = true;
    video.playsInline = true;

    let settled = false;
    const cleanup = () => {
      video.onloadeddata = null;
      video.onseeked = null;
      video.onerror = null;
      try {
        video.removeAttribute('src');
        video.load();
      } catch {
        // ignore
      }
    };

    const finish = (thumbs: string[]) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(thumbs);
    };

    const overallGuard = setTimeout(() => finish([]), 6000);

    video.onloadeddata = async () => {
      const thumbnails: string[] = [];
      try {
        const c = document.createElement('canvas');
        c.width = 128;
        c.height = 72;
        const ctx = c.getContext('2d');
        const safeDur = Math.max(0.4, duration);
        const stamps = [0.05, safeDur * 0.28, safeDur * 0.56, safeDur * 0.84];
        for (const t of stamps) {
          await new Promise<void>((res) => {
            let done = false;
            const capture = () => {
              if (done) return;
              done = true;
              if (ctx && video.videoWidth > 0) {
                ctx.drawImage(video, 0, 0, c.width, c.height);
                thumbnails.push(c.toDataURL('image/jpeg', 0.62));
              }
              res();
            };
            video.onseeked = capture;
            video.currentTime = Math.min(Math.max(0, safeDur - 0.05), Math.max(0, t));
            setTimeout(capture, 260);
          });
        }
      } catch {
        // ignore thumbnail extraction errors
      }
      clearTimeout(overallGuard);
      finish(thumbnails);
    };

    video.onerror = () => {
      clearTimeout(overallGuard);
      finish([]);
    };

    video.src = url;
    video.load();
  });
}

async function extractAudioWaveformFast(
  objectUrl: string,
  file: File
): Promise<{ duration: number; waveform: number[] }> {
  const synthWave = Array.from({ length: 48 }, (_, i) =>
    Number((0.25 + 0.65 * Math.abs(Math.sin(i * 0.5))).toFixed(2))
  );

  // For huge audio files (>24MB), grab duration instantly via <audio preload="metadata"> without decoding full PCM
  if (file.size > 24 * 1024 * 1024) {
    const dur = await new Promise<number>((resolve) => {
      const a = new Audio();
      a.preload = 'metadata';
      const timer = setTimeout(() => resolve(8), 2500);
      a.onloadedmetadata = () => {
        clearTimeout(timer);
        resolve(Number.isFinite(a.duration) && a.duration > 0 ? Number(a.duration.toFixed(2)) : 8);
      };
      a.onerror = () => {
        clearTimeout(timer);
        resolve(8);
      };
      a.src = objectUrl;
    });
    return { duration: dur, waveform: synthWave };
  }

  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) throw new Error('No AudioContext');
    const ctx = new AudioCtx();
    const arr = await file.arrayBuffer();
    const decoded = await ctx.decodeAudioData(arr);
    const channel = decoded.getChannelData(0);
    const bars = 48;
    const step = Math.max(1, Math.floor(channel.length / bars));
    const sampleStride = Math.max(1, Math.floor(step / 128));
    const waveform: number[] = [];
    for (let i = 0; i < bars; i++) {
      let peak = 0;
      const start = i * step;
      const end = Math.min(channel.length, start + step);
      for (let j = start; j < end; j += sampleStride) {
        const abs = Math.abs(channel[j]);
        if (abs > peak) peak = abs;
      }
      waveform.push(Number(Math.min(1, Math.max(0.08, peak)).toFixed(2)));
    }
    await ctx.close();
    return { duration: Number(decoded.duration.toFixed(2)), waveform };
  } catch {
    return { duration: 8, waveform: synthWave };
  }
}

export async function importCustomFontFile(file: File): Promise<CustomFontAsset> {
  const lower = file.name.toLowerCase();
  const isFontExt = /\.(ttf|otf|woff2?|eot)$/i.test(lower);
  const isFontMime = file.type.startsWith('font/') || file.type.includes('font');
  if (!isFontExt && !isFontMime) {
    throw new Error('Please choose a valid font file (.ttf, .otf, .woff, or .woff2)');
  }

  const familyBase = file.name.replace(/\.(ttf|otf|woff2?|eot)$/i, '').replace(/[^a-zA-Z0-9_-]/g, '');
  const family = `Custom_${familyBase || 'Font'}_${Date.now().toString(36).slice(-3)}`;
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

  try {
    const face = new FontFace(family, `url(${dataUrl})`);
    await face.load();
    document.fonts.add(face);
  } catch {
    // fallback if headless browser refuses font load
  }

  return {
    id: uid('font'),
    name: file.name,
    family,
    dataUrl,
  };
}

export async function registerStoredCustomFont(font: CustomFontAsset): Promise<void> {
  try {
    const face = new FontFace(font.family, `url(${font.dataUrl})`);
    await face.load();
    document.fonts.add(face);
  } catch {
    // ignore
  }
}
