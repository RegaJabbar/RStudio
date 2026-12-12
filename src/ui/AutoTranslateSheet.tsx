import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  FileText,
  Languages,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import type { Clip, CustomFontAsset, MediaAsset, Project } from '../models/types';
import {
  buildAutoTranslatedSubtitleClips,
  detectSpeechLanguage,
  extractAudioSpeechWindows,
  getDefaultSubtitleTargets,
  getLanguageDisplayName,
  getSampleSpeechLines,
  getShortLanguageTag,
  translateTextOffline,
  type SpeechLangInput,
  type SpeechSegmentInput,
  type SubtitleStylePresetId,
  type SupportedSpeechLang,
} from '../ai/offlineTranslator';
import { calculateProjectDuration, formatTimecode } from '../engine/timelineEngine';

interface AutoTranslateSheetProps {
  project: Project;
  mediaMap: Map<string, MediaAsset>;
  selectedClip: Clip | null;
  customFonts: CustomFontAsset[];
  onClose: () => void;
  onAddClips: (clips: Clip[]) => void;
  onShowToast: (msg: string) => void;
}

const ALL_LANGS: SupportedSpeechLang[] = ['en', 'ckb', 'ar'];

export const AutoTranslateSheet: React.FC<AutoTranslateSheetProps> = ({
  project,
  mediaMap,
  selectedClip,
  customFonts,
  onClose,
  onAddClips,
  onShowToast,
}) => {
  const speechClips = useMemo(
    () =>
      project.clips.filter(
        (c) => c.type === 'video' || c.type === 'audio' || c.type === 'overlay'
      ),
    [project.clips]
  );

  const [targetClipId, setTargetClipId] = useState<string>(() => {
    if (
      selectedClip &&
      (selectedClip.type === 'video' ||
        selectedClip.type === 'audio' ||
        selectedClip.type === 'overlay')
    ) {
      return selectedClip.id;
    }
    return speechClips[0]?.id || 'timeline';
  });

  const [sourceLang, setSourceLang] = useState<SpeechLangInput>('en');
  const [targetLangs, setTargetLangs] = useState<SupportedSpeechLang[]>(['ckb', 'ar']);
  const [includeOriginal, setIncludeOriginal] = useState(false);
  const [fontSize, setFontSize] = useState(30);
  const [fontFamily, setFontFamily] = useState('Plus Jakarta Sans');
  const [stylePreset, setStylePreset] = useState<SubtitleStylePresetId>('cinema');
  const [positionY, setPositionY] = useState<number>(0.3);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [showBatchPaste, setShowBatchPaste] = useState(false);
  const [batchScript, setBatchScript] = useState('');
  const [segments, setSegments] = useState<SpeechSegmentInput[]>(() =>
    getSampleSpeechLines('en', calculateProjectDuration(project.clips))
  );

  const effectiveSourceLang: SupportedSpeechLang = useMemo(() => {
    if (sourceLang !== 'auto') return sourceLang;
    const joined = segments.map((s) => s.text).join(' ');
    return detectSpeechLanguage(joined);
  }, [sourceLang, segments]);

  // Auto-update complementary target subtitle languages when user switches source speech language
  const handleChangeSourceLang = (nextSrc: SpeechLangInput) => {
    setSourceLang(nextSrc);
    const resolved =
      nextSrc === 'auto'
        ? detectSpeechLanguage(segments.map((s) => s.text).join(' '))
        : nextSrc;
    setTargetLangs(getDefaultSubtitleTargets(resolved));
  };

  useEffect(() => {
    if (sourceLang === 'auto') {
      const detected = detectSpeechLanguage(segments.map((s) => s.text).join(' '));
      setTargetLangs(getDefaultSubtitleTargets(detected));
    }
  }, [sourceLang, segments]);

  const toggleTargetLang = (lang: SupportedSpeechLang) => {
    setTargetLangs((prev) => {
      if (prev.includes(lang)) {
        return prev.length > 1 ? prev.filter((l) => l !== lang) : prev;
      }
      return [...prev, lang];
    });
  };

  const handleAnalyzeAudioSpeech = async () => {
    setIsAnalyzing(true);
    try {
      const clip = speechClips.find((c) => c.id === targetClipId);
      const asset = clip?.mediaId ? mediaMap.get(clip.mediaId) : undefined;
      const start = clip ? clip.startTime : 0;
      const dur = clip ? clip.duration : calculateProjectDuration(project.clips);
      const windows = await extractAudioSpeechWindows(asset?.blob, start, dur);

      const sampleSeed = getSampleSpeechLines(effectiveSourceLang, dur);
      setSegments((prev) =>
        windows.map((win, idx) => ({
          id: `vad_${Date.now()}_${idx}`,
          startTime: win.startTime,
          duration: win.duration,
          text:
            prev[idx]?.text ||
            sampleSeed[idx % sampleSeed.length]?.text ||
            `Speech segment ${idx + 1}`,
        }))
      );
      onShowToast(`Detected ${windows.length} speech windows offline`);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleLoadSampleDialogue = () => {
    const clip = speechClips.find((c) => c.id === targetClipId);
    const dur = clip ? clip.duration : calculateProjectDuration(project.clips);
    const baseOffset = clip ? clip.startTime : 0;
    const sample = getSampleSpeechLines(effectiveSourceLang, dur).map((s) => ({
      ...s,
      startTime: Number((baseOffset + s.startTime).toFixed(2)),
    }));
    setSegments(sample);
  };

  const handleApplyBatchScript = () => {
    const lines = batchScript
      .split(/\n+|[.!?؟]+/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) {
      onShowToast('Type or paste spoken sentences separated by new lines');
      return;
    }
    const clip = speechClips.find((c) => c.id === targetClipId);
    const totalDur = clip ? clip.duration : Math.max(lines.length * 2.6, calculateProjectDuration(project.clips));
    const baseOffset = clip ? clip.startTime : 0;
    const perSeg = Math.max(1.2, Number((totalDur / lines.length).toFixed(2)));
    setSegments(
      lines.map((line, i) => ({
        id: `batch_${Date.now()}_${i}`,
        startTime: Number((baseOffset + i * perSeg).toFixed(2)),
        duration: Number(Math.max(1.0, perSeg - 0.1).toFixed(2)),
        text: line,
      }))
    );
    setShowBatchPaste(false);
    setBatchScript('');
    onShowToast(`Split ${lines.length} spoken lines across timeline offline`);
  };

  const handleGenerateSubtitles = () => {
    const clips = buildAutoTranslatedSubtitleClips({
      segments,
      sourceLang,
      targetLangs,
      includeOriginal,
      fontSize,
      fontFamily,
      positionY,
      stylePreset,
    });
    if (clips.length === 0) {
      onShowToast('Add at least one spoken line to generate subtitles');
      return;
    }
    onAddClips(clips);
    onShowToast(`Added ${clips.length} translated subtitle clip${clips.length > 1 ? 's' : ''}`);
    onClose();
  };

  return (
    <div className="flex max-h-[43dvh] shrink-0 flex-col overflow-hidden border-t border-zinc-200 bg-white dark:border-zinc-800 dark:bg-[#141418]">
      {/* Header */}
      <div className="flex shrink-0 items-center justify-between border-b border-zinc-200 px-3 py-2 dark:border-zinc-800">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-cyan-500/15 text-cyan-600 dark:text-cyan-400">
            <Languages className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-xs font-bold text-zinc-950 dark:text-zinc-100">
              Auto Translation Subtitles
            </h3>
            <p className="text-[10px] text-zinc-500">
              Offline English · Kurdish Sorani · Arabic subtitle generator
            </p>
          </div>
        </div>
        <button
          type="button"
          aria-label="Close Auto Translation"
          onClick={onClose}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Scrollable Controls */}
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3 text-xs">
        {/* Source clip & Spoken speech language */}
        <div className="grid gap-2 sm:grid-cols-2">
          <label className="block space-y-1">
            <span className="text-[11px] font-semibold text-zinc-600 dark:text-zinc-400">
              Video / Audio Source
            </span>
            <select
              aria-label="Video or Audio Source"
              value={targetClipId}
              onChange={(e) => setTargetClipId(e.target.value)}
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-2.5 py-2 font-medium dark:border-zinc-700 dark:bg-[#09090B]"
            >
              <option value="timeline">Full Timeline ({calculateProjectDuration(project.clips).toFixed(1)}s)</option>
              {speechClips.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.duration.toFixed(1)}s)
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1">
            <span className="text-[11px] font-semibold text-zinc-600 dark:text-zinc-400">
              Video Speech Language
            </span>
            <select
              aria-label="Video Speech Language"
              value={sourceLang}
              onChange={(e) => handleChangeSourceLang(e.target.value as SpeechLangInput)}
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-2.5 py-2 font-medium dark:border-zinc-700 dark:bg-[#09090B]"
            >
              <option value="auto">
                Auto-Detect ({getShortLanguageTag(effectiveSourceLang)})
              </option>
              <option value="en">English Speech</option>
              <option value="ckb">Kurdish Sorani Speech (کوردی سۆرانی)</option>
              <option value="ar">Arabic Speech (العربية)</option>
            </select>
          </label>
        </div>

        {/* Target Subtitle Languages */}
        <div className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-2.5 dark:border-zinc-800 dark:bg-[#09090B]">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-zinc-700 dark:text-zinc-300">
              Subtitle Output Languages (Tap to select 1 or more)
            </span>
            <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] text-zinc-600 dark:text-zinc-400">
              <input
                type="checkbox"
                checked={includeOriginal}
                onChange={(e) => setIncludeOriginal(e.target.checked)}
                className="accent-cyan-500"
              />
              <span>Keep original speech line</span>
            </label>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {ALL_LANGS.map((lang) => {
              const selected = targetLangs.includes(lang);
              return (
                <button
                  key={lang}
                  type="button"
                  onClick={() => toggleTargetLang(lang)}
                  className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border px-3 py-1 font-semibold transition-colors ${
                    selected
                      ? 'border-cyan-500 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                      : 'border-zinc-200 bg-white text-zinc-600 dark:border-zinc-700 dark:bg-[#141418] dark:text-zinc-400'
                  }`}
                >
                  {selected && <Check className="h-3.5 w-3.5" />}
                  <span>{getLanguageDisplayName(lang)}</span>
                </button>
              );
            })}
          </div>

          {/* Font & Size */}
          <div className="mt-2.5 flex flex-wrap items-center gap-3 border-t border-zinc-200/80 pt-2 dark:border-zinc-800">
            <label className="flex items-center gap-1.5">
              <span className="text-[11px] text-zinc-500">Font:</span>
              <select
                aria-label="Subtitle Font"
                value={fontFamily}
                onChange={(e) => setFontFamily(e.target.value)}
                className="rounded-lg border border-zinc-200 bg-white px-2 py-1 text-[11px] dark:border-zinc-700 dark:bg-[#141418]"
              >
                <option value="Plus Jakarta Sans">Plus Jakarta Sans</option>
                <option value="Trebuchet MS">Trebuchet MS</option>
                <option value="Georgia">Georgia</option>
                {customFonts.map((cf) => (
                  <option key={cf.id} value={cf.family}>
                    {cf.name} (Custom)
                  </option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-1.5">
              <span className="text-[11px] text-zinc-500">Size {fontSize}px</span>
              <input
                type="range"
                min={20}
                max={48}
                value={fontSize}
                onChange={(e) => setFontSize(Number(e.target.value))}
                className="w-24 accent-cyan-500"
              />
            </label>
          </div>

          {/* Style Presets & Placement */}
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-200/80 pt-2 dark:border-zinc-800">
            <div className="flex flex-wrap items-center gap-1">
              {(
                [
                  ['cinema', 'Cinema Box'],
                  ['yellow', 'Creator Yellow'],
                  ['pill', 'Glass Pill'],
                  ['outline', 'Bold Outline'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setStylePreset(id)}
                  className={`rounded-lg border px-2 py-1 text-[10px] font-semibold ${
                    stylePreset === id
                      ? 'border-cyan-500 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                      : 'border-zinc-200 bg-white text-zinc-600 dark:border-zinc-700 dark:bg-[#141418] dark:text-zinc-400'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1">
              {(
                [
                  [-0.32, 'Top'],
                  [0, 'Center'],
                  [0.3, 'Bottom'],
                ] as const
              ).map(([posVal, posLabel]) => (
                <button
                  key={posLabel}
                  type="button"
                  onClick={() => setPositionY(posVal)}
                  className={`rounded-lg border px-2 py-1 text-[10px] font-semibold ${
                    Math.abs(positionY - posVal) < 0.05
                      ? 'border-violet-500 bg-violet-500/15 text-violet-700 dark:text-violet-300'
                      : 'border-zinc-200 bg-white text-zinc-600 dark:border-zinc-700 dark:bg-[#141418] dark:text-zinc-400'
                  }`}
                >
                  {posLabel}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Speech Detection & Helper Actions */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={isAnalyzing}
            onClick={handleAnalyzeAudioSpeech}
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl bg-violet-600 px-3 py-1.5 font-semibold text-white hover:bg-violet-500 disabled:opacity-60"
          >
            {isAnalyzing ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Volume2 className="h-3.5 w-3.5" />
            )}
            <span>Detect Speech Timing</span>
          </button>

          <button
            type="button"
            onClick={() => setShowBatchPaste((v) => !v)}
            className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border px-3 py-1.5 font-semibold ${
              showBatchPaste
                ? 'border-cyan-500 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                : 'border-zinc-200 bg-zinc-50 text-zinc-700 dark:border-zinc-700 dark:bg-[#222228] dark:text-zinc-200'
            }`}
          >
            <FileText className="h-3.5 w-3.5" />
            <span>Paste Full Script</span>
          </button>

          <button
            type="button"
            onClick={handleLoadSampleDialogue}
            className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-zinc-200 px-2.5 py-1.5 font-semibold text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            <Sparkles className="h-3.5 w-3.5 text-cyan-500" />
            <span>Sample Speech</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const last = segments[segments.length - 1];
              const nextStart = last
                ? Number((last.startTime + last.duration + 0.1).toFixed(2))
                : 0;
              setSegments((prev) => [
                ...prev,
                {
                  id: `seg_${Date.now()}`,
                  startTime: nextStart,
                  duration: 3,
                  text: '',
                },
              ]);
            }}
            className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-2.5 py-1.5 font-semibold text-cyan-700 dark:text-cyan-300"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Line</span>
          </button>
        </div>

        {showBatchPaste && (
          <div className="space-y-2 rounded-xl border border-cyan-500/40 bg-cyan-500/5 p-2.5">
            <p className="text-[11px] font-semibold text-cyan-700 dark:text-cyan-300">
              Paste full spoken dialogue (one sentence per line) to auto-time offline:
            </p>
            <textarea
              rows={3}
              aria-label="Paste full spoken dialogue"
              value={batchScript}
              onChange={(e) => setBatchScript(e.target.value)}
              placeholder="Welcome to my channel&#10;Today we will edit this video step by step"
              className="w-full rounded-lg border border-zinc-300 bg-white p-2 text-xs text-zinc-950 dark:border-zinc-700 dark:bg-[#09090B] dark:text-zinc-100"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowBatchPaste(false)}
                className="rounded-lg border border-zinc-300 px-2.5 py-1 font-semibold dark:border-zinc-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleApplyBatchScript}
                className="rounded-lg bg-cyan-600 px-3 py-1 font-bold text-white dark:bg-cyan-500 dark:text-zinc-950"
              >
                Split Lines Offline
              </button>
            </div>
          </div>
        )}

        {/* Editable Speech Segments + Live Offline Translation Preview */}
        <div className="space-y-2">
          {segments.map((seg, idx) => {
            const previews = targetLangs.map((dst) => ({
              lang: dst,
              text: translateTextOffline(seg.text, sourceLang, dst),
            }));
            return (
              <div
                key={seg.id}
                className="space-y-1.5 rounded-xl border border-zinc-200 bg-zinc-50 p-2.5 dark:border-zinc-800 dark:bg-[#09090B]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-mono text-[10px] text-zinc-500">
                    <span className="font-bold text-cyan-600 dark:text-cyan-400">
                      #{idx + 1}
                    </span>
                    <label className="flex items-center gap-1">
                      <span>Start</span>
                      <input
                        type="number"
                        min={0}
                        step={0.1}
                        value={seg.startTime}
                        onChange={(e) => {
                          const val = Math.max(0, Number(e.target.value) || 0);
                          setSegments((prev) =>
                            prev.map((p) => (p.id === seg.id ? { ...p, startTime: val } : p))
                          );
                        }}
                        className="w-14 rounded border border-zinc-300 bg-white px-1 py-0.5 text-center dark:border-zinc-700 dark:bg-[#141418]"
                      />
                    </label>
                    <label className="flex items-center gap-1">
                      <span>Dur</span>
                      <input
                        type="number"
                        min={0.5}
                        step={0.1}
                        value={seg.duration}
                        onChange={(e) => {
                          const val = Math.max(0.5, Number(e.target.value) || 0.5);
                          setSegments((prev) =>
                            prev.map((p) => (p.id === seg.id ? { ...p, duration: val } : p))
                          );
                        }}
                        className="w-14 rounded border border-zinc-300 bg-white px-1 py-0.5 text-center dark:border-zinc-700 dark:bg-[#141418]"
                      />
                    </label>
                    <span>({formatTimecode(seg.startTime)})</span>
                  </div>

                  {segments.length > 1 && (
                    <button
                      type="button"
                      aria-label={`Remove line ${idx + 1}`}
                      onClick={() =>
                        setSegments((prev) => prev.filter((p) => p.id !== seg.id))
                      }
                      className="rounded-lg p-1 text-rose-500 hover:bg-rose-500/15"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <input
                  type="text"
                  aria-label={`Spoken line ${idx + 1}`}
                  value={seg.text}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSegments((prev) =>
                      prev.map((p) => (p.id === seg.id ? { ...p, text: val } : p))
                    );
                  }}
                  placeholder="Enter spoken dialogue in English, Kurdish Sorani, or Arabic..."
                  className="w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs text-zinc-950 dark:border-zinc-700 dark:bg-[#141418] dark:text-zinc-100"
                />

                {seg.text.trim() && (
                  <div className="space-y-1 rounded-lg bg-zinc-200/50 px-2.5 py-1.5 dark:bg-zinc-900">
                    {previews.map((pr) => (
                      <div
                        key={pr.lang}
                        dir={pr.lang === 'ar' || pr.lang === 'ckb' ? 'rtl' : 'ltr'}
                        className="flex items-start justify-between gap-2 text-[11px]"
                      >
                        <span className="shrink-0 rounded bg-cyan-500/15 px-1.5 py-0.5 font-bold text-cyan-700 dark:text-cyan-300">
                          {getShortLanguageTag(pr.lang)}
                        </span>
                        <span className="flex-1 font-medium text-zinc-800 dark:text-zinc-200">
                          {pr.text}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Footer CTA */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-t border-zinc-200 px-3 py-2 dark:border-zinc-800">
        <span className="text-[11px] text-zinc-500">
          {segments.filter((s) => s.text.trim()).length} subtitle blocks · {targetLangs.map(getShortLanguageTag).join(' + ')}
        </span>
        <button
          type="button"
          onClick={handleGenerateSubtitles}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-cyan-600 px-4 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-cyan-500 dark:bg-cyan-500 dark:text-zinc-950"
        >
          <Languages className="h-4 w-4" />
          <span>Generate Subtitles on Timeline</span>
        </button>
      </div>
    </div>
  );
};
