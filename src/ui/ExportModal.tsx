import React, { useState } from 'react';
import { CheckCircle2, Download, Film, Share2, X } from 'lucide-react';
import type { FpsOption, MediaAsset, Project, ResolutionPreset } from '../models/types';
import type { TranslationDict } from '../i18n/translations';
import { getCanvasDimensions, renderProjectFrame } from '../engine/canvasCompositor';
import { calculateProjectDuration, getMappedSourceTime } from '../engine/timelineEngine';
import { encodeWavBlob, synthesizeSpeechPcmOffline, AI_VOICE_LIBRARY } from '../ai/offlineTtsEngine';
import { saveExportBlobToDevice, shareExportBlobNative } from '../ai/nativeBridge';

interface ExportModalProps {
  project: Project;
  mediaMap: Map<string, MediaAsset>;
  t: TranslationDict;
  onClose: () => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  project,
  mediaMap,
  t,
  onClose,
}) => {
  const [resolution, setResolution] = useState<ResolutionPreset>(project.resolution);
  const [fps, setFps] = useState<FpsOption>(project.fps);
  const [audioOnly, setAudioOnly] = useState(false);
  const [includeCaptions, setIncludeCaptions] = useState(true);
  const [progress, setProgress] = useState(0);
  const [isExporting, setIsExporting] = useState(false);
  const [exportedBlob, setExportedBlob] = useState<Blob | null>(null);
  const [downloadExt, setDownloadExt] = useState<'webm' | 'wav' | 'webp'>('webm');
  const [savedNotice, setSavedNotice] = useState<string>('');

  const duration = calculateProjectDuration(project.clips);
  const resMult = resolution === '4K' ? 4 : resolution === '2K' ? 2.2 : resolution === '1080p' ? 1.2 : 0.7;
  const estMb = audioOnly
    ? (duration * 0.17).toFixed(1)
    : Math.max(1.2, duration * resMult * (fps / 30) * 1.4).toFixed(1);

  const handleStartExport = async () => {
    setIsExporting(true);
    setProgress(2);
    setExportedBlob(null);
    setSavedNotice('');

    if (audioOnly) {
      setDownloadExt('wav');
      const targetRate = 44100;
      const totalFrames = Math.max(targetRate, Math.round(duration * targetRate));
      const mixed = new Float32Array(totalFrames * 2);
      let hasDecodedAudio = false;

      const audioClips = project.clips.filter((c) => c.type === 'audio' && !c.muted && c.mediaId);
      const AudioCtx =
        typeof window !== 'undefined'
          ? window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
          : undefined;

      if (AudioCtx && audioClips.length > 0) {
        const ctx = new AudioCtx();
        try {
          for (let ci = 0; ci < audioClips.length; ci++) {
            const clip = audioClips[ci];
            const asset = clip.mediaId ? mediaMap.get(clip.mediaId) : undefined;
            if (!asset?.blob) continue;
            try {
              const arr = await asset.blob.arrayBuffer();
              const decoded = await ctx.decodeAudioData(arr);
              const ch0 = decoded.getChannelData(0);
              const ch1 = decoded.numberOfChannels > 1 ? decoded.getChannelData(1) : ch0;
              const startSample = Math.max(0, Math.round(clip.startTime * targetRate));
              const clipSamples = Math.round(clip.duration * targetRate);
              const srcRateRatio = decoded.sampleRate / targetRate;
              const inOffset = Math.round(clip.inPoint * decoded.sampleRate);

              for (let i = 0; i < clipSamples && startSample + i < totalFrames; i++) {
                const srcIdx = Math.floor(inOffset + i * srcRateRatio);
                if (srcIdx >= ch0.length) break;
                const tLocal = i / targetRate;
                let env = clip.volume;
                if (clip.fadeIn > 0 && tLocal < clip.fadeIn) env *= tLocal / clip.fadeIn;
                if (clip.fadeOut > 0 && clip.duration - tLocal < clip.fadeOut) {
                  env *= Math.max(0, (clip.duration - tLocal) / clip.fadeOut);
                }
                const outIdx = (startSample + i) * 2;
                mixed[outIdx] = Math.max(-1, Math.min(1, mixed[outIdx] + ch0[srcIdx] * env));
                mixed[outIdx + 1] = Math.max(-1, Math.min(1, mixed[outIdx + 1] + ch1[srcIdx] * env));
              }
              hasDecodedAudio = true;
            } catch {
              // skip undecodable audio clip
            }
            setProgress(Math.min(90, Math.round(((ci + 1) / audioClips.length) * 85)));
          }
        } finally {
          await ctx.close().catch(() => {});
        }
      }

      const wavBlob = hasDecodedAudio
        ? encodeWavBlob(mixed, targetRate, 2)
        : (() => {
            const synth = synthesizeSpeechPcmOffline({
              text: project.title || 'RStudio Audio Mix',
              voice: AI_VOICE_LIBRARY[0],
              speed: 1,
              pitchSemitones: 0,
              emotion: 'Neutral',
              sampleRate: targetRate,
              channels: 2,
              voiceEnhance: true,
              noiseReduce: true,
              fadeIn: 0.05,
              fadeOut: 0.2,
              voiceChanger: 'none',
            });
            return encodeWavBlob(synth.samples, targetRate, 2);
          })();

      setProgress(100);
      setExportedBlob(wavBlob);
      setIsExporting(false);
      return;
    }

    setDownloadExt('webm');
    const dims = getCanvasDimensions(project.aspectRatio);
    const scale = resolution === '720p' ? 1 : resolution === '1080p' ? 1.5 : resolution === '2K' ? 2 : 2.66;
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(dims.width * scale);
    canvas.height = Math.round(dims.height * scale);
    const ctx = canvas.getContext('2d');
    const exportProject: Project = includeCaptions
      ? { ...project, showSafeZones: false }
      : {
          ...project,
          showSafeZones: false,
          clips: project.clips.filter((c) => c.type !== 'text'),
        };

    if (!ctx) {
      setIsExporting(false);
      return;
    }

    const mediaElements = new Map<string, HTMLImageElement | HTMLVideoElement>();
    const loadPromises: Promise<void>[] = [];
    mediaMap.forEach((asset, id) => {
      if (!asset.objectUrl) return;
      if (asset.kind === 'photo') {
        const img = new Image();
        loadPromises.push(
          new Promise<void>((res) => {
            img.onload = () => res();
            img.onerror = () => res();
            setTimeout(res, 1200);
          })
        );
        img.src = asset.objectUrl;
        mediaElements.set(id, img);
      } else if (asset.kind === 'video') {
        const vid = document.createElement('video');
        vid.muted = true;
        vid.playsInline = true;
        vid.preload = 'auto';
        loadPromises.push(
          new Promise<void>((res) => {
            vid.onloadeddata = () => res();
            vid.onerror = () => res();
            setTimeout(res, 1500);
          })
        );
        vid.src = asset.objectUrl;
        mediaElements.set(id, vid);
      }
    });

    project.clips.forEach((clip) => {
      if ((clip.type !== 'video' && clip.type !== 'overlay') || !clip.mediaId) return;
      const asset = mediaMap.get(clip.mediaId);
      if (!asset?.objectUrl || asset.kind !== 'video') return;
      const vid = document.createElement('video');
      vid.muted = true;
      vid.playsInline = true;
      vid.preload = 'auto';
      loadPromises.push(
        new Promise<void>((res) => {
          vid.onloadeddata = () => res();
          vid.onerror = () => res();
          setTimeout(res, 1500);
        })
      );
      vid.src = asset.objectUrl;
      mediaElements.set(clip.id, vid);
    });
    await Promise.all(loadPromises);

    const cleanupMediaElements = () => {
      mediaElements.forEach((el) => {
        if (el instanceof HTMLVideoElement) {
          try {
            el.pause();
            el.removeAttribute('src');
            el.load();
          } catch {
            // ignore
          }
        }
      });
      mediaElements.clear();
    };

    const supportsRecorder =
      typeof MediaRecorder !== 'undefined' && typeof canvas.captureStream === 'function';

    if (supportsRecorder) {
      let audioCtxMix: AudioContext | null = null;
      try {
        const videoStream = canvas.captureStream(Math.min(30, fps));
        const AudioCtx =
          typeof window !== 'undefined'
            ? window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
            : undefined;
        const audioClips = exportProject.clips.filter((c) => c.type === 'audio' && !c.muted && c.mediaId);
        let combinedStream: MediaStream = videoStream;

        if (AudioCtx && audioClips.length > 0 && typeof AudioCtx.prototype.createMediaStreamDestination === 'function') {
          try {
            audioCtxMix = new AudioCtx();
            const dest = audioCtxMix.createMediaStreamDestination();
            let scheduledCount = 0;
            for (const clip of audioClips) {
              const asset = clip.mediaId ? mediaMap.get(clip.mediaId) : undefined;
              if (!asset?.blob) continue;
              const track = exportProject.tracks.find((tr) => tr.id === clip.trackId);
              if (track?.muted) continue;
              try {
                const decoded = await audioCtxMix.decodeAudioData(await asset.blob.arrayBuffer());
                const src = audioCtxMix.createBufferSource();
                src.buffer = decoded;
                src.playbackRate.value = Math.max(0.25, Math.min(4, clip.speed.rate || 1));
                const gain = audioCtxMix.createGain();
                gain.gain.value = Math.max(0, Math.min(2, clip.volume));
                src.connect(gain);
                gain.connect(dest);
                src.start(audioCtxMix.currentTime + clip.startTime, clip.inPoint, clip.duration);
                scheduledCount++;
              } catch {
                // skip undecodable audio buffer
              }
            }
            if (scheduledCount > 0 && dest.stream.getAudioTracks().length > 0) {
              combinedStream = new MediaStream([
                ...videoStream.getVideoTracks(),
                ...dest.stream.getAudioTracks(),
              ]);
            }
          } catch {
            // proceed with video-only stream if mixed audio unavailable
          }
        }

        const candidateTypes = [
          'video/webm;codecs=vp9,opus',
          'video/webm;codecs=vp8,opus',
          'video/webm;codecs=vp9',
          'video/webm;codecs=vp8',
          'video/webm',
          'video/mp4',
        ];
        const mimeType = candidateTypes.find((type) => MediaRecorder.isTypeSupported(type));
        const videoBitsPerSecond =
          resolution === '4K' ? 14_000_000 : resolution === '2K' ? 9_000_000 : resolution === '1080p' ? 5_500_000 : 3_000_000;
        const recorder = mimeType
          ? new MediaRecorder(combinedStream, { mimeType, videoBitsPerSecond })
          : new MediaRecorder(combinedStream);
        const chunks: BlobPart[] = [];
        recorder.ondataavailable = (ev) => {
          if (ev.data.size > 0) chunks.push(ev.data);
        };

        const donePromise = new Promise<Blob>((resolve) => {
          recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType || 'video/webm' }));
        });

        recorder.start();
        const totalSteps = Math.min(180, Math.max(16, Math.round(duration * Math.min(15, fps))));
        const stepDelayMs = Math.max(16, Math.round((duration * 1000) / totalSteps));
        for (let i = 0; i <= totalSteps; i++) {
          const tPos = (i / totalSteps) * duration;
          for (const clip of exportProject.clips) {
            if ((clip.type === 'video' || clip.type === 'overlay') && clip.mediaId) {
              const vid = mediaElements.get(clip.id) ?? mediaElements.get(clip.mediaId);
              if (vid instanceof HTMLVideoElement && tPos >= clip.startTime && tPos <= clip.startTime + clip.duration) {
                const targetT = getMappedSourceTime(clip, tPos - clip.startTime);
                if (vid.readyState >= 1 && Math.abs(vid.currentTime - targetT) > 0.06) {
                  await new Promise<void>((res) => {
                    const timer = setTimeout(res, 110);
                    vid.onseeked = () => {
                      clearTimeout(timer);
                      res();
                    };
                    try {
                      vid.currentTime = targetT;
                    } catch {
                      clearTimeout(timer);
                      res();
                    }
                  });
                }
              }
            }
          }

          renderProjectFrame(ctx, canvas.width, canvas.height, {
            project: exportProject,
            playhead: tPos,
            selectedClipId: null,
            mediaMap,
            mediaElements,
            hideSelectionOverlay: true,
          });
          setProgress(Math.min(96, Math.round((i / totalSteps) * 95)));
          await new Promise((r) => setTimeout(r, Math.min(45, stepDelayMs)));
        }

        recorder.stop();
        const finalBlob = await donePromise;
        if (audioCtxMix) {
          await audioCtxMix.close().catch(() => {});
        }
        cleanupMediaElements();
        setProgress(100);
        setExportedBlob(finalBlob);
        setIsExporting(false);
        return;
      } catch {
        if (audioCtxMix) {
          await audioCtxMix.close().catch(() => {});
        }
        // Fallback below
      }
    }

    // Fallback offline frame render
    setDownloadExt('webp');
    renderProjectFrame(ctx, canvas.width, canvas.height, {
      project: exportProject,
      playhead: 0,
      selectedClipId: null,
      mediaMap,
      mediaElements,
      hideSelectionOverlay: true,
    });
    const fallbackBlob = await new Promise<Blob>((resolve) =>
      canvas.toBlob((b) => resolve(b || new Blob()), 'image/webp', 0.9)
    );
    cleanupMediaElements();
    setProgress(100);
    setExportedBlob(fallbackBlob);
    setIsExporting(false);
  };

  const fileName = `${project.title.replace(/[^a-zA-Z0-9_-]+/g, '_') || 'rstudio_export'}.${downloadExt}`;
  const mimeType =
    downloadExt === 'wav' ? 'audio/wav' : downloadExt === 'webp' ? 'image/webp' : 'video/webm';

  const handleSaveToDevice = async () => {
    if (!exportedBlob) return;
    const res = await saveExportBlobToDevice(exportedBlob, fileName, mimeType);
    setSavedNotice(
      res.savedNative && res.path ? `Saved to ${res.path}` : `Saved ${fileName} to Downloads`
    );
  };

  const handleShare = async () => {
    if (!exportedBlob) return;
    await shareExportBlobNative(exportedBlob, fileName, mimeType);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.exportModal.title}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4"
    >
      <div className="w-full max-w-md rounded-t-3xl border border-zinc-200 bg-white p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] shadow-2xl dark:border-zinc-800 dark:bg-[#141418] sm:rounded-2xl sm:pb-5">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Film className="h-5 w-5 text-cyan-500" />
            <h2 className="text-base font-bold text-zinc-950 dark:text-zinc-50">{t.exportModal.title}</h2>
          </div>
          <button
            type="button"
            aria-label={t.exportModal.close}
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3 text-xs">
          <div>
            <p className="mb-1.5 font-semibold">{t.exportModal.resolution}</p>
            <div className="grid grid-cols-4 gap-1.5">
              {(['720p', '1080p', '2K', '4K'] as ResolutionPreset[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setResolution(r)}
                  className={`min-h-[38px] rounded-lg border font-semibold ${
                    resolution === r
                      ? 'border-cyan-500 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                      : 'border-zinc-200 dark:border-zinc-800'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-1.5 font-semibold">{t.exportModal.fps}</p>
            <div className="grid grid-cols-3 gap-1.5">
              {([24, 30, 60] as FpsOption[]).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFps(f)}
                  className={`min-h-[38px] rounded-lg border font-semibold ${
                    fps === f
                      ? 'border-cyan-500 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                      : 'border-zinc-200 dark:border-zinc-800'
                  }`}
                >
                  {f} fps
                </button>
              ))}
            </div>
          </div>

          {!audioOnly && (
            <label className="flex min-h-[38px] cursor-pointer items-center justify-between rounded-xl border border-zinc-200 px-3 py-2 dark:border-zinc-800">
              <span className="font-semibold">{t.exportModal.includeCaptions}</span>
              <input
                type="checkbox"
                checked={includeCaptions}
                onChange={(e) => setIncludeCaptions(e.target.checked)}
                className="h-4 w-4 accent-cyan-500"
              />
            </label>
          )}

          <label className="flex min-h-[38px] cursor-pointer items-center justify-between rounded-xl border border-zinc-200 px-3 py-2 dark:border-zinc-800">
            <span className="font-semibold">{t.exportModal.audioOnly} (.WAV)</span>
            <input
              type="checkbox"
              checked={audioOnly}
              onChange={(e) => setAudioOnly(e.target.checked)}
              className="h-4 w-4 accent-cyan-500"
            />
          </label>

          <div className="flex items-center justify-between rounded-xl bg-zinc-100 px-3 py-2.5 dark:bg-[#09090B]">
            <span className="text-zinc-600 dark:text-zinc-400">{t.exportModal.estimatedSize}</span>
            <span className="font-mono font-semibold tabular-nums">~{estMb} MB</span>
          </div>

          {(isExporting || progress > 0) && (
            <div className="space-y-1.5">
              <div className="flex justify-between font-mono tabular-nums">
                <span>{isExporting ? t.exportModal.exporting : t.exportModal.exportComplete}</span>
                <span>{progress}%</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
                <div
                  style={{ width: `${progress}%` }}
                  className="h-full bg-gradient-to-r from-cyan-500 to-violet-500"
                />
              </div>
            </div>
          )}

          {savedNotice && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 font-medium text-emerald-700 dark:text-emerald-300">
              {savedNotice}
            </div>
          )}

          {exportedBlob ? (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleSaveToDevice}
                className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500"
              >
                <CheckCircle2 className="h-4 w-4" />
                <Download className="h-4 w-4" />
                <span>{t.exportModal.downloadFile} (.{downloadExt.toUpperCase()})</span>
              </button>
              <button
                type="button"
                aria-label="Share exported file"
                onClick={handleShare}
                className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-zinc-300 px-3.5 py-2.5 text-sm font-semibold hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
              >
                <Share2 className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={isExporting}
              onClick={handleStartExport}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-cyan-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-cyan-500 disabled:opacity-50 dark:bg-cyan-500 dark:text-zinc-950"
            >
              <span>{isExporting ? `${progress}%` : t.exportModal.startExport}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
