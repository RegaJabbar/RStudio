import type { CustomFontAsset, MediaAsset } from '../models/types';
import { uid } from './timelineEngine';

export async function importDeviceMediaFile(file: File): Promise<MediaAsset> {
  const mime = file.type || '';
  const lowerName = file.name.toLowerCase();
  const id = uid('media');
  const objectUrl = URL.createObjectURL(file);

  if (mime.startsWith('image/') || /\.(jpg|jpeg|png|webp|gif|heic)$/i.test(lowerName)) {
    const thumb = await createImageThumbnail(objectUrl);
    return {
      id,
      name: file.name,
      kind: 'photo',
      mimeType: mime || 'image/jpeg',
      duration: 5,
      thumbnails: [thumb],
      blob: file,
      objectUrl,
    };
  }

  if (mime.startsWith('audio/') || /\.(mp3|wav|m4a|aac|ogg|flac)$/i.test(lowerName)) {
    const { duration, waveform } = await extractAudioWaveform(file);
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

  // Default video handling
  const { duration, thumbnails } = await extractVideoMetadata(objectUrl);
  return {
    id,
    name: file.name,
    kind: 'video',
    mimeType: mime || 'video/mp4',
    duration,
    thumbnails,
    blob: file,
    objectUrl,
  };
}

function createImageThumbnail(url: string): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = 160;
      c.height = 90;
      const ctx = c.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL('image/jpeg', 0.7));
      } else {
        resolve('');
      }
    };
    img.onerror = () => resolve('');
    img.src = url;
  });
}

function extractVideoMetadata(url: string): Promise<{ duration: number; thumbnails: string[] }> {
  return new Promise((resolve) => {
    const video = document.createElement('video');
    video.preload = 'auto';
    video.muted = true;
    video.playsInline = true;

    let settled = false;
    const finish = (res: { duration: number; thumbnails: string[] }) => {
      if (settled) return;
      settled = true;
      resolve(res);
    };

    const guardTimer = setTimeout(() => finish({ duration: 6, thumbnails: [] }), 12000);

    video.onloadedmetadata = async () => {
      clearTimeout(guardTimer);
      const duration = Number.isFinite(video.duration) && video.duration > 0 ? Number(video.duration.toFixed(2)) : 6;
      const thumbnails: string[] = [];
      try {
        const c = document.createElement('canvas');
        c.width = 128;
        c.height = 72;
        const ctx = c.getContext('2d');
        const stamps = [0.08, duration * 0.35, duration * 0.72];
        for (const t of stamps) {
          await new Promise<void>((res) => {
            let done = false;
            const capture = () => {
              if (done) return;
              done = true;
              if (ctx && video.videoWidth > 0) {
                ctx.drawImage(video, 0, 0, c.width, c.height);
                thumbnails.push(c.toDataURL('image/jpeg', 0.65));
              }
              res();
            };
            video.onseeked = capture;
            video.currentTime = Math.min(Math.max(0, duration - 0.05), Math.max(0, t));
            setTimeout(capture, 450);
          });
        }
      } catch {
        // ignore thumbnail seek failure
      }
      clearTimeout(guardTimer);
      finish({ duration, thumbnails });
    };

    video.onerror = () => {
      clearTimeout(guardTimer);
      finish({ duration: 6, thumbnails: [] });
    };
    video.src = url;
    video.load();
  });
}

async function extractAudioWaveform(file: File): Promise<{ duration: number; waveform: number[] }> {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) throw new Error('No AudioContext');
    const ctx = new AudioCtx();
    const arr = await file.arrayBuffer();
    const decoded = await ctx.decodeAudioData(arr);
    const channel = decoded.getChannelData(0);
    const bars = 48;
    const step = Math.max(1, Math.floor(channel.length / bars));
    const waveform: number[] = [];
    for (let i = 0; i < bars; i++) {
      let peak = 0;
      const start = i * step;
      const end = Math.min(channel.length, start + step);
      for (let j = start; j < end; j++) {
        const abs = Math.abs(channel[j]);
        if (abs > peak) peak = abs;
      }
      waveform.push(Number(Math.min(1, Math.max(0.08, peak)).toFixed(2)));
    }
    await ctx.close();
    return { duration: Number(decoded.duration.toFixed(2)), waveform };
  } catch {
    return {
      duration: 8,
      waveform: Array.from({ length: 48 }, (_, i) => Number((0.25 + 0.65 * Math.abs(Math.sin(i * 0.5))).toFixed(2))),
    };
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
