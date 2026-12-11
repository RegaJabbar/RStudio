import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Captions,
  Download,
  Mic,
  Play,
  Plus,
  RefreshCw,
  Sliders,
  Sparkles,
  Square,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import type { Clip, MediaAsset, VoiceChangerPreset } from '../models/types';
import type { TranslationDict } from '../i18n/translations';
import {
  AI_EMOTIONS,
  AI_VOICE_LIBRARY,
  PRO_VOICE_PROFILES,
  SUPPORTED_TTS_LANGUAGES,
  encodeWavBlob,
  expandOfflineScript,
  generateOfflineScript,
  parseDialogueScript,
  rewriteOfflineScript,
  synthesizeSpeechPcmOffline,
  type AiVoiceProfile,
  type ScriptGenre,
  type VoiceGender,
} from '../ai/offlineTtsEngine';
import {
  getNativeHumanVoices,
  isAndroidNativeApp,
  saveExportBlobToDevice,
  speakNativeHumanPreview,
  stopNativeHumanPreview,
  synthesizeNativeHumanWav,
  type NativeVoiceInfo,
} from '../ai/nativeBridge';
import {
  buildWordTimings,
  createDefaultAnimation,
  createDefaultClip,
  createDefaultTextStyle,
  uid,
} from '../engine/timelineEngine';

interface TextToAiSheetProps {
  t: TranslationDict;
  playhead: number;
  initialText?: string;
  onClose: () => void;
  onAddClipsAndMedia: (clips: Clip[], mediaAssets: MediaAsset[]) => void;
}

export const TextToAiSheet: React.FC<TextToAiSheetProps> = ({
  t,
  playhead,
  initialText,
  onClose,
  onAddClipsAndMedia,
}) => {
  const [tab, setTab] = useState<'script' | 'voices' | 'dialogue' | 'enhance' | 'profiles'>('script');

  // Script & TTS state
  const [text, setText] = useState(
    initialText || 'Welcome to RStudio. Your voiceover sounds natural and runs on your device.'
  );
  const [scriptTopic, setScriptTopic] = useState('mobile AI video editing');
  const [scriptGenre, setScriptGenre] = useState<ScriptGenre>('YouTube Narration');

  // Native Android / Browser human voices
  const [nativeVoices, setNativeVoices] = useState<NativeVoiceInfo[]>([]);
  const [selectedNativeVoiceName, setSelectedNativeVoiceName] = useState<string>('');

  // Voice selection & filters
  const [selectedVoiceId, setSelectedVoiceId] = useState<string>('v-liam-adult');
  const [langFilter, setLangFilter] = useState<string>('all');
  const [genderFilter, setGenderFilter] = useState<'all' | VoiceGender>('all');
  const [accentFilter, setAccentFilter] = useState<string>('all');

  // Prosody & Audio Settings
  const [emotion, setEmotion] = useState<string>('Confident');
  const [speed, setSpeed] = useState<number>(1.0);
  const [pitch, setPitch] = useState<number>(0);
  const [sampleRate, setSampleRate] = useState<22050 | 44100 | 48000>(44100);
  const [channels, setChannels] = useState<1 | 2>(1);
  const [voiceEnhance, setVoiceEnhance] = useState<boolean>(true);
  const [noiseReduce, setNoiseReduce] = useState<boolean>(true);
  const [fadeIn, setFadeIn] = useState<number>(0.05);
  const [fadeOut, setFadeOut] = useState<number>(0.15);
  const [voiceChanger, setVoiceChanger] = useState<VoiceChangerPreset>('none');

  // Dialogue state
  const [dialogueScript, setDialogueScript] = useState(
    '[Liam]: Did you know this entire voiceover renders on your phone?\n[Claire]: Yes! Clear human voices with full multi-speaker timing.'
  );
  const [speakerAVoiceId, setSpeakerAVoiceId] = useState('v-liam-adult');
  const [speakerBVoiceId, setSpeakerBVoiceId] = useState('v-claire-young');

  // Generated artifact preview
  const [lastPreviewUrl, setLastPreviewUrl] = useState<string | null>(null);
  const [lastPreviewBlob, setLastPreviewBlob] = useState<Blob | null>(null);
  const [lastWaveform, setLastWaveform] = useState<number[]>([]);
  const [lastDuration, setLastDuration] = useState<number>(0);
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [isBusy, setIsBusy] = useState<boolean>(false);
  const audioElRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    let mounted = true;
    const loadVoices = async () => {
      if (isAndroidNativeApp()) {
        const list = await getNativeHumanVoices();
        const offlineList = list.filter((v) => !v.requiresNetwork);
        const usable = offlineList.length > 0 ? offlineList : list;
        if (mounted && usable.length > 0) {
          setNativeVoices(usable);
          const best = usable.find((v) => v.locale.toLowerCase().startsWith('en')) || usable[0];
          if (best) setSelectedNativeVoiceName(best.name);
        }
      } else if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        const mapBrowserVoices = () => {
          const all = window.speechSynthesis.getVoices();
          const localOnly = all.filter((v) => v.localService);
          const vList = (localOnly.length > 0 ? localOnly : all).map((v) => ({
            name: v.name,
            locale: v.lang || 'en-US',
            languageName: v.lang || 'English',
            quality: v.localService ? 400 : 300,
            requiresNetwork: !v.localService,
          }));
          if (mounted && vList.length > 0) {
            setNativeVoices(vList);
          }
        };
        mapBrowserVoices();
        window.speechSynthesis.onvoiceschanged = mapBrowserVoices;
      }
    };
    loadVoices();
    return () => {
      mounted = false;
      stopNativeHumanPreview();
    };
  }, []);

  const selectedVoice: AiVoiceProfile = useMemo(
    () => AI_VOICE_LIBRARY.find((v) => v.id === selectedVoiceId) || AI_VOICE_LIBRARY[0],
    [selectedVoiceId]
  );

  const availableAccents = useMemo(() => {
    const set = new Set<string>();
    AI_VOICE_LIBRARY.forEach((v) => {
      if (langFilter === 'all' || v.languageCode === langFilter) set.add(v.accent);
    });
    return Array.from(set);
  }, [langFilter]);

  const filteredVoices = useMemo(() => {
    return AI_VOICE_LIBRARY.filter((v) => {
      if (langFilter !== 'all' && v.languageCode !== langFilter) return false;
      if (genderFilter !== 'all' && v.gender !== genderFilter) return false;
      if (accentFilter !== 'all' && v.accent !== accentFilter) return false;
      return true;
    });
  }, [langFilter, genderFilter, accentFilter]);

  const matchedNativeVoiceName = useMemo(() => {
    if (selectedNativeVoiceName) return selectedNativeVoiceName;
    const found = nativeVoices.find((nv) =>
      nv.locale.toLowerCase().startsWith(selectedVoice.languageCode.toLowerCase())
    );
    return found?.name || '';
  }, [selectedNativeVoiceName, nativeVoices, selectedVoice.languageCode]);

  const synthesizeBestAudio = async (
    customText?: string,
    overrideVoice?: AiVoiceProfile
  ): Promise<{
    blob: Blob;
    url: string;
    duration: number;
    waveform: number[];
    voice: AiVoiceProfile;
    usedHumanNative: boolean;
  }> => {
    const voice = overrideVoice || selectedVoice;
    const cleanText = (customText ?? text).trim() || 'RStudio Voiceover';
    const pitchMult = Math.max(0.5, Math.min(2.0, Math.pow(2, pitch / 12)));

    // 1. Prefer real on-device Android Human TTS WAV synthesis when running in Android APK
    if (isAndroidNativeApp() && voiceChanger === 'none') {
      const nativeRes = await synthesizeNativeHumanWav({
        text: cleanText,
        language: voice.languageCode,
        voiceName: matchedNativeVoiceName,
        rate: speed,
        pitch: pitchMult,
      });
      if (nativeRes) {
        const url = URL.createObjectURL(nativeRes.blob);
        setLastPreviewUrl(url);
        setLastPreviewBlob(nativeRes.blob);
        setLastWaveform(nativeRes.waveform);
        setLastDuration(nativeRes.duration);
        setStatusMessage(
          `Human Voice Ready: ${nativeRes.duration}s WAV (${matchedNativeVoiceName || voice.name})`
        );
        return {
          blob: nativeRes.blob,
          url,
          duration: nativeRes.duration,
          waveform: nativeRes.waveform,
          voice,
          usedHumanNative: true,
        };
      }
    }

    // 2. Fallback smooth offline formant synthesizer (and Web voice effects)
    const synth = synthesizeSpeechPcmOffline({
      text: cleanText,
      voice,
      speed,
      pitchSemitones: pitch,
      emotion,
      sampleRate,
      channels,
      voiceEnhance,
      noiseReduce,
      fadeIn,
      fadeOut,
      voiceChanger,
    });
    const blob = encodeWavBlob(synth.samples, synth.sampleRate, synth.channels);
    const url = URL.createObjectURL(blob);
    setLastPreviewUrl(url);
    setLastPreviewBlob(blob);
    setLastWaveform(synth.waveform);
    setLastDuration(synth.duration);
    setStatusMessage(`Synthesized ${synth.duration}s WAV (${voice.name} · ${emotion})`);
    return {
      blob,
      url,
      duration: synth.duration,
      waveform: synth.waveform,
      voice,
      usedHumanNative: false,
    };
  };

  const handlePreview5s = async () => {
    setIsBusy(true);
    try {
      const pitchMult = Math.max(0.5, Math.min(2.0, Math.pow(2, pitch / 12)));
      const snippet = text.trim().slice(0, 180) || 'Welcome to RStudio.';
      const spokeNative = await speakNativeHumanPreview({
        text: snippet,
        language: selectedVoice.languageCode,
        voiceName: matchedNativeVoiceName,
        rate: speed,
        pitch: pitchMult,
      });

      if (spokeNative) {
        setStatusMessage(
          `Playing natural human voice preview (${matchedNativeVoiceName || selectedVoice.language})...`
        );
        return;
      }

      const res = await synthesizeBestAudio(snippet);
      if (audioElRef.current) {
        audioElRef.current.pause();
      }
      const audio = new Audio(res.url);
      audioElRef.current = audio;
      audio.play().catch(() => {});
      setTimeout(() => audio.pause(), 5000);
    } finally {
      setIsBusy(false);
    }
  };

  const handleStopPreview = async () => {
    await stopNativeHumanPreview();
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current = null;
    }
    setStatusMessage('Preview stopped.');
  };

  const handleDownloadWav = async () => {
    setIsBusy(true);
    try {
      const res =
        lastPreviewBlob && lastPreviewUrl
          ? { blob: lastPreviewBlob, url: lastPreviewUrl, voice: selectedVoice }
          : await synthesizeBestAudio();
      const fileName = `rstudio_voice_${res.voice.id}.wav`;
      const saved = await saveExportBlobToDevice(res.blob, fileName, 'audio/wav');
      setStatusMessage(
        saved.savedNative && saved.path
          ? `Saved human voice WAV to ${saved.path}`
          : `Downloaded ${fileName}`
      );
    } finally {
      setIsBusy(false);
    }
  };

  const handleAddToTimeline = async (withCaptions: boolean) => {
    setIsBusy(true);
    try {
      const res = await synthesizeBestAudio();
      const mediaId = uid('tts_media');
      const mediaAsset: MediaAsset = {
        id: mediaId,
        name: `AI Voice: ${res.voice.name}`,
        kind: 'audio',
        mimeType: 'audio/wav',
        duration: res.duration,
        thumbnails: [],
        waveform: res.waveform,
        blob: res.blob,
        objectUrl: res.url,
      };

      const audioClip = createDefaultClip({
        trackId: 'track_audio',
        type: 'audio',
        name: `Voice · ${res.voice.name.split(' ')[0]}`,
        startTime: Number(playhead.toFixed(2)),
        duration: res.duration,
        sourceDuration: res.duration,
        mediaId,
        volume: 1,
        fadeIn,
        fadeOut,
        voiceEnhance,
        noiseReduce,
        voiceChanger,
        ttsMeta: {
          voiceId: res.voice.id,
          language: res.voice.language,
          accent: res.voice.accent,
          emotion,
          speed,
          pitch,
          scriptMode: scriptGenre,
        },
      });

      const clipsToAdd: Clip[] = [audioClip];

      if (withCaptions) {
        const capText = text.trim().slice(0, 120) || 'Voiceover';
        const capClip = createDefaultClip({
          trackId: 'track_text',
          type: 'text',
          name: `Voice Caption`,
          startTime: Number(playhead.toFixed(2)),
          duration: res.duration,
          sourceDuration: res.duration,
          textContent: capText,
          transform: { x: 0, y: 0.28, scaleX: 1, scaleY: 1, rotation: 0, opacity: 1 },
          textStyle: {
            ...createDefaultTextStyle(),
            fontSize: 32,
            bgColor: '#09090B',
            bgOpacity: 0.72,
            wordHighlightColor: '#22D3EE',
          },
          animation: {
            ...createDefaultAnimation(),
            inId: 'txt-word-highlight',
            inDuration: res.duration,
          },
          captionsWords: buildWordTimings(capText, res.duration),
        });
        clipsToAdd.push(capClip);
      }

      onAddClipsAndMedia(clipsToAdd, [mediaAsset]);
      setStatusMessage(
        withCaptions
          ? `Added ${res.usedHumanNative ? 'human ' : ''}voice (${res.duration}s) + synced captions to timeline.`
          : `Added ${res.usedHumanNative ? 'human ' : ''}voice (${res.duration}s) to timeline.`
      );
    } finally {
      setIsBusy(false);
    }
  };

  const handleGenerateDialogueTimeline = async () => {
    const turns = parseDialogueScript(dialogueScript, speakerAVoiceId, speakerBVoiceId);
    if (turns.length === 0) return;

    setIsBusy(true);
    try {
      let cursor = Number(playhead.toFixed(2));
      const clips: Clip[] = [];
      const assets: MediaAsset[] = [];

      for (let idx = 0; idx < turns.length; idx++) {
        const turn = turns[idx];
        const voice = AI_VOICE_LIBRARY.find((v) => v.id === turn.voiceId) || selectedVoice;
        const synthRes = await synthesizeBestAudio(turn.text, voice);
        const mediaId = uid('tts_dlg');

        assets.push({
          id: mediaId,
          name: `${turn.speaker} (${voice.name})`,
          kind: 'audio',
          mimeType: 'audio/wav',
          duration: synthRes.duration,
          thumbnails: [],
          waveform: synthRes.waveform,
          blob: synthRes.blob,
          objectUrl: synthRes.url,
        });

        clips.push(
          createDefaultClip({
            trackId: 'track_audio',
            type: 'audio',
            name: `${turn.speaker} #${idx + 1}`,
            startTime: cursor,
            duration: synthRes.duration,
            sourceDuration: synthRes.duration,
            mediaId,
            voiceEnhance,
            noiseReduce,
            voiceChanger,
          }),
          createDefaultClip({
            trackId: 'track_text',
            type: 'text',
            name: `${turn.speaker} Line`,
            startTime: cursor,
            duration: synthRes.duration,
            sourceDuration: synthRes.duration,
            textContent: `${turn.speaker}: ${turn.text}`,
            transform: { x: 0, y: 0.28, scaleX: 1, scaleY: 1, rotation: 0, opacity: 1 },
            textStyle: {
              ...createDefaultTextStyle(),
              fontSize: 30,
              bgColor: '#09090B',
              bgOpacity: 0.72,
            },
            captionsWords: buildWordTimings(`${turn.speaker}: ${turn.text}`, synthRes.duration),
          })
        );

        cursor = Number((cursor + synthRes.duration + 0.15).toFixed(2));
      }

      onAddClipsAndMedia(clips, assets);
      setStatusMessage(`Added ${turns.length} multi-speaker dialogue clips & captions.`);
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div className="flex max-h-[48dvh] flex-col border-t border-zinc-200 bg-white dark:border-zinc-800 dark:bg-[#141418]">
      {/* Header & Tabs */}
      <div className="flex items-center justify-between border-b border-zinc-200 px-3 py-1.5 dark:border-zinc-800">
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
          {(
            [
              { id: 'script', label: t.ttsSuite.scriptTab, icon: Mic },
              { id: 'voices', label: `${t.ttsSuite.voicesTab} (${AI_VOICE_LIBRARY.length})`, icon: Volume2 },
              { id: 'dialogue', label: t.ttsSuite.dialogueTab, icon: Users },
              { id: 'enhance', label: t.ttsSuite.enhanceTab, icon: Sliders },
              { id: 'profiles', label: t.ttsSuite.libraryTab, icon: Sparkles },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold whitespace-nowrap ${
                  tab === item.id
                    ? 'bg-violet-500/15 text-violet-700 dark:text-violet-300'
                    : 'text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
        <button
          type="button"
          aria-label="Close Text to AI"
          onClick={onClose}
          className="ml-2 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-3 text-xs">
        {statusMessage && (
          <div className="mb-3 rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-3 py-2 font-medium text-cyan-800 dark:text-cyan-200">
            {statusMessage}
          </div>
        )}

        {tab === 'script' && (
          <div className="space-y-3">
            {/* Offline AI Script Writer */}
            <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-2.5 dark:border-zinc-800 dark:bg-[#09090B]">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={scriptTopic}
                  onChange={(e) => setScriptTopic(e.target.value)}
                  placeholder="Topic for AI script..."
                  className="min-w-[140px] flex-1 rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 dark:border-zinc-700 dark:bg-[#141418]"
                />
                <select
                  value={scriptGenre}
                  onChange={(e) => setScriptGenre(e.target.value as ScriptGenre)}
                  className="rounded-lg border border-zinc-300 bg-white px-2 py-1.5 dark:border-zinc-700 dark:bg-[#141418]"
                >
                  {(
                    [
                      'YouTube Narration',
                      'Social Media Hook',
                      'Documentary',
                      'Gaming Commentary',
                      'Advertisement',
                      'Storytelling',
                      'Educational',
                      'Conversational',
                    ] as ScriptGenre[]
                  ).map((g) => (
                    <option key={g} value={g}>{g}</option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setText(generateOfflineScript(scriptTopic, scriptGenre))}
                  className="inline-flex items-center gap-1 rounded-lg bg-violet-600 px-3 py-1.5 font-semibold text-white"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {t.ttsSuite.aiScriptGen}
                </button>
                <button
                  type="button"
                  onClick={() => setText((prev) => expandOfflineScript(prev))}
                  className="rounded-lg border border-zinc-300 px-2.5 py-1.5 font-medium dark:border-zinc-700"
                >
                  {t.ttsSuite.expandScript}
                </button>
                <button
                  type="button"
                  onClick={() => setText((prev) => rewriteOfflineScript(prev))}
                  className="rounded-lg border border-zinc-300 px-2.5 py-1.5 font-medium dark:border-zinc-700"
                >
                  {t.ttsSuite.rewriteScript}
                </button>
              </div>

              <textarea
                rows={3}
                aria-label="Text to speech script"
                value={text}
                onChange={(e) => setText(e.target.value)}
                maxLength={2500}
                className="w-full rounded-xl border border-zinc-300 bg-white p-2.5 text-sm text-zinc-950 dark:border-zinc-700 dark:bg-[#141418] dark:text-zinc-100"
              />
              <div className="mt-1 flex justify-between text-[10px] text-zinc-500 tabular-nums">
                <span>
                  {nativeVoices.length > 0
                    ? `Device Human Voice Engine Active (${nativeVoices.length} voices)`
                    : `Selected Voice: ${selectedVoice.name}`}
                </span>
                <span>{text.length} / 2500 chars</span>
              </div>
            </div>

            {/* Quick Voice, Human Device Voice, Emotion, Speed, Pitch Controls */}
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              {nativeVoices.length > 0 && (
                <label className="block">
                  <span className="mb-1 block font-medium text-emerald-600 dark:text-emerald-400">
                    Human Voice Engine
                  </span>
                  <select
                    value={selectedNativeVoiceName}
                    onChange={(e) => setSelectedNativeVoiceName(e.target.value)}
                    className="w-full rounded-lg border border-emerald-500/40 bg-zinc-50 px-2 py-1.5 dark:bg-[#222228]"
                  >
                    <option value="">Auto Match Locale ({selectedVoice.languageCode})</option>
                    {nativeVoices.map((nv) => (
                      <option key={nv.name} value={nv.name}>
                        {nv.locale} · {nv.name}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              <label className="block">
                <span className="mb-1 block font-medium">Voice Profile</span>
                <select
                  value={selectedVoiceId}
                  onChange={(e) => setSelectedVoiceId(e.target.value)}
                  className="w-full rounded-lg border border-zinc-300 bg-zinc-50 px-2 py-1.5 dark:border-zinc-700 dark:bg-[#222228]"
                >
                  {AI_VOICE_LIBRARY.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name} ({v.language} · {v.accent})
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="mb-1 block font-medium">{t.ttsSuite.emotion}</span>
                <select
                  value={emotion}
                  onChange={(e) => setEmotion(e.target.value)}
                  className="w-full rounded-lg border border-zinc-300 bg-zinc-50 px-2 py-1.5 dark:border-zinc-700 dark:bg-[#222228]"
                >
                  {AI_EMOTIONS.map((em) => (
                    <option key={em} value={em}>{em}</option>
                  ))}
                </select>
              </label>

              <div className="grid grid-cols-2 gap-2">
                <label className="block">
                  <span className="mb-1 block font-medium tabular-nums">
                    {t.ttsSuite.speed}: {speed.toFixed(2)}x
                  </span>
                  <input
                    type="range"
                    min={0.5}
                    max={2.0}
                    step={0.05}
                    value={speed}
                    onChange={(e) => setSpeed(Number(e.target.value))}
                    className="w-full accent-cyan-500"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block font-medium tabular-nums">
                    {t.ttsSuite.pitch}: {pitch > 0 ? `+${pitch}` : pitch} st
                  </span>
                  <input
                    type="range"
                    min={-12}
                    max={12}
                    step={1}
                    value={pitch}
                    onChange={(e) => setPitch(Number(e.target.value))}
                    className="w-full accent-violet-500"
                  />
                </label>
              </div>
            </div>

            {/* Waveform Preview Strip */}
            {lastWaveform.length > 0 && (
              <div className="flex h-9 items-end gap-[2px] rounded-xl border border-zinc-200 bg-zinc-50 px-2 py-1 dark:border-zinc-800 dark:bg-[#09090B]">
                {lastWaveform.map((amp, i) => (
                  <div
                    key={i}
                    style={{ height: `${Math.max(12, amp * 100)}%` }}
                    className="flex-1 rounded-full bg-cyan-500/80"
                  />
                ))}
                <span className="ml-2 self-center font-mono text-[10px] text-zinc-500 tabular-nums">
                  {lastDuration}s
                </span>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={isBusy}
                onClick={handlePreview5s}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-zinc-300 px-3 py-1.5 font-semibold hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
              >
                <Play className="h-3.5 w-3.5" />
                {t.ttsSuite.preview5s}
              </button>

              <button
                type="button"
                onClick={handleStopPreview}
                aria-label="Stop preview"
                className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-zinc-300 px-2.5 py-1.5 font-semibold hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
              >
                <Square className="h-3 w-3" />
              </button>

              <button
                type="button"
                disabled={isBusy}
                onClick={() => synthesizeBestAudio()}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-zinc-300 px-3 py-1.5 font-semibold hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                {t.ttsSuite.generateSpeech}
              </button>

              <button
                type="button"
                disabled={isBusy}
                onClick={() => handleAddToTimeline(false)}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-cyan-600 px-3.5 py-1.5 font-semibold text-white hover:bg-cyan-500 disabled:opacity-50 dark:bg-cyan-500 dark:text-zinc-950"
              >
                <Plus className="h-4 w-4" />
                {t.ttsSuite.addToTimeline}
              </button>

              <button
                type="button"
                disabled={isBusy}
                onClick={() => handleAddToTimeline(true)}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-violet-600 px-3.5 py-1.5 font-semibold text-white hover:bg-violet-500 disabled:opacity-50"
              >
                <Captions className="h-4 w-4" />
                {t.ttsSuite.addWithCaptions}
              </button>

              <button
                type="button"
                disabled={isBusy}
                onClick={handleDownloadWav}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-zinc-300 px-3 py-1.5 font-semibold hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
              >
                <Download className="h-3.5 w-3.5" />
                {t.ttsSuite.downloadAudio}
              </button>
            </div>
          </div>
        )}

        {tab === 'voices' && (
          <div className="space-y-3">
            {/* Filters */}
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filter by language"
                value={langFilter}
                onChange={(e) => {
                  setLangFilter(e.target.value);
                  setAccentFilter('all');
                }}
                className="rounded-lg border border-zinc-300 bg-zinc-50 px-2.5 py-1.5 dark:border-zinc-700 dark:bg-[#222228]"
              >
                <option value="all">All Languages ({SUPPORTED_TTS_LANGUAGES.length})</option>
                {SUPPORTED_TTS_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>{l.name}</option>
                ))}
              </select>

              <select
                aria-label="Filter by gender or category"
                value={genderFilter}
                onChange={(e) => setGenderFilter(e.target.value as 'all' | VoiceGender)}
                className="rounded-lg border border-zinc-300 bg-zinc-50 px-2.5 py-1.5 dark:border-zinc-700 dark:bg-[#222228]"
              >
                <option value="all">All Categories</option>
                <option value="Male">Male Voices</option>
                <option value="Female">Female Voices</option>
                <option value="Character">Character Voices</option>
                <option value="Special">Special Categories</option>
              </select>

              <select
                aria-label="Filter by accent"
                value={accentFilter}
                onChange={(e) => setAccentFilter(e.target.value)}
                className="rounded-lg border border-zinc-300 bg-zinc-50 px-2.5 py-1.5 dark:border-zinc-700 dark:bg-[#222228]"
              >
                <option value="all">All Accents</option>
                {availableAccents.map((acc) => (
                  <option key={acc} value={acc}>{acc}</option>
                ))}
              </select>
            </div>

            <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
              <table className="w-full text-left text-[11px]">
                <thead className="bg-zinc-100 dark:bg-[#222228]">
                  <tr>
                    <th className="p-2">Voice Name</th>
                    <th className="p-2">Category</th>
                    <th className="p-2">Language</th>
                    <th className="p-2">Accent</th>
                    <th className="p-2">Emotion</th>
                    <th className="p-2">Select</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredVoices.map((v) => (
                    <tr
                      key={v.id}
                      className={`border-t border-zinc-200 dark:border-zinc-800 ${
                        selectedVoiceId === v.id ? 'bg-cyan-500/10' : ''
                      }`}
                    >
                      <td className="p-2 font-semibold">{v.name}</td>
                      <td className="p-2">{v.gender} · {v.styleCategory}</td>
                      <td className="p-2">{v.language}</td>
                      <td className="p-2">{v.accent}</td>
                      <td className="p-2">{v.emotion}</td>
                      <td className="p-2">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedVoiceId(v.id);
                            setEmotion(v.emotion);
                            setSpeed(v.defaultRate);
                            setTab('script');
                          }}
                          className="rounded bg-cyan-600 px-2.5 py-1 font-semibold text-white"
                        >
                          Use
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'dialogue' && (
          <div className="space-y-3">
            <p className="text-zinc-600 dark:text-zinc-400">
              Format lines as <span className="font-mono">[Speaker]: Dialogue</span> to generate sequential multi-speaker audio and synced captions.
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block font-medium">Speaker A Voice</span>
                <select
                  value={speakerAVoiceId}
                  onChange={(e) => setSpeakerAVoiceId(e.target.value)}
                  className="w-full rounded-lg border border-zinc-300 bg-zinc-50 px-2 py-1.5 dark:border-zinc-700 dark:bg-[#222228]"
                >
                  {AI_VOICE_LIBRARY.map((v) => (
                    <option key={v.id} value={v.id}>{v.name}</option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="mb-1 block font-medium">Speaker B Voice</span>
                <select
                  value={speakerBVoiceId}
                  onChange={(e) => setSpeakerBVoiceId(e.target.value)}
                  className="w-full rounded-lg border border-zinc-300 bg-zinc-50 px-2 py-1.5 dark:border-zinc-700 dark:bg-[#222228]"
                >
                  {AI_VOICE_LIBRARY.map((v) => (
                    <option key={v.id} value={v.id}>{v.name}</option>
                  ))}
                </select>
              </label>
            </div>
            <textarea
              rows={4}
              value={dialogueScript}
              onChange={(e) => setDialogueScript(e.target.value)}
              className="w-full rounded-xl border border-zinc-300 bg-zinc-50 p-2.5 font-mono text-xs dark:border-zinc-700 dark:bg-[#09090B]"
            />
            <button
              type="button"
              disabled={isBusy}
              onClick={handleGenerateDialogueTimeline}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-violet-600 px-4 py-2 font-semibold text-white disabled:opacity-50"
            >
              <Users className="h-4 w-4" />
              Synthesize Multi-Voice Dialogue to Timeline
            </button>
          </div>
        )}

        {tab === 'enhance' && (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-2 rounded-xl border border-zinc-200 p-3 dark:border-zinc-800">
              <p className="font-semibold">Audio Enhancement & DSP</p>
              <label className="flex items-center justify-between">
                <span>Voice Enhancement</span>
                <input
                  type="checkbox"
                  checked={voiceEnhance}
                  onChange={(e) => setVoiceEnhance(e.target.checked)}
                  className="h-4 w-4 accent-cyan-500"
                />
              </label>
              <label className="flex items-center justify-between">
                <span>Noise Reduction</span>
                <input
                  type="checkbox"
                  checked={noiseReduce}
                  onChange={(e) => setNoiseReduce(e.target.checked)}
                  className="h-4 w-4 accent-cyan-500"
                />
              </label>
              <label className="block">
                <span>Voice Changer</span>
                <select
                  value={voiceChanger}
                  onChange={(e) => setVoiceChanger(e.target.value as VoiceChangerPreset)}
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-zinc-50 px-2 py-1.5 dark:border-zinc-700 dark:bg-[#222228]"
                >
                  <option value="none">Natural Human (None)</option>
                  <option value="deep">Deep Bass</option>
                  <option value="chipmunk">High / Chipmunk</option>
                  <option value="robot">Robotic</option>
                  <option value="radio">Vintage Radio</option>
                  <option value="echo">Hall Echo</option>
                  <option value="megaphone">Megaphone</option>
                </select>
              </label>
            </div>

            <div className="space-y-2 rounded-xl border border-zinc-200 p-3 dark:border-zinc-800">
              <p className="font-semibold">Fades & Envelope</p>
              <label className="block">
                <span>Fade In ({fadeIn.toFixed(2)}s)</span>
                <input
                  type="range"
                  min={0}
                  max={1.5}
                  step={0.05}
                  value={fadeIn}
                  onChange={(e) => setFadeIn(Number(e.target.value))}
                  className="w-full accent-cyan-500"
                />
              </label>
              <label className="block">
                <span>Fade Out ({fadeOut.toFixed(2)}s)</span>
                <input
                  type="range"
                  min={0}
                  max={1.5}
                  step={0.05}
                  value={fadeOut}
                  onChange={(e) => setFadeOut(Number(e.target.value))}
                  className="w-full accent-cyan-500"
                />
              </label>
            </div>

            <div className="space-y-2 rounded-xl border border-zinc-200 p-3 dark:border-zinc-800">
              <p className="font-semibold">Audio Export Spec</p>
              <label className="block">
                <span>{t.ttsSuite.sampleRate}</span>
                <select
                  value={sampleRate}
                  onChange={(e) => setSampleRate(Number(e.target.value) as 22050 | 44100 | 48000)}
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-zinc-50 px-2 py-1.5 dark:border-zinc-700 dark:bg-[#222228]"
                >
                  <option value={22050}>22,050 Hz</option>
                  <option value={44100}>44,100 Hz (CD Quality)</option>
                  <option value={48000}>48,000 Hz (Broadcast)</option>
                </select>
              </label>
              <label className="block">
                <span>{t.ttsSuite.channels}</span>
                <select
                  value={channels}
                  onChange={(e) => setChannels(Number(e.target.value) as 1 | 2)}
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-zinc-50 px-2 py-1.5 dark:border-zinc-700 dark:bg-[#222228]"
                >
                  <option value={1}>Mono (16-bit PCM WAV)</option>
                  <option value={2}>Stereo (16-bit PCM WAV)</option>
                </select>
              </label>
            </div>
          </div>
        )}

        {tab === 'profiles' && (
          <div className="space-y-4">
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {PRO_VOICE_PROFILES.map((prof) => (
                <div
                  key={prof.id}
                  className="flex flex-col justify-between rounded-xl border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-[#09090B]"
                >
                  <div>
                    <span className="text-[10px] font-semibold text-violet-500">{prof.group}</span>
                    <h4 className="mt-0.5 font-semibold text-zinc-900 dark:text-zinc-100">{prof.title}</h4>
                    <p className="mt-1 text-[11px] text-zinc-600 dark:text-zinc-400">{prof.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedVoiceId(prof.voiceId);
                      setEmotion(prof.emotion);
                      setSpeed(prof.speed);
                      setPitch(prof.pitch);
                      setTab('script');
                    }}
                    className="mt-2 self-start rounded-lg bg-cyan-600 px-2.5 py-1 text-[11px] font-semibold text-white"
                  >
                    Load Profile
                  </button>
                </div>
              ))}
            </div>

            <div className="rounded-xl border border-zinc-200 p-3 dark:border-zinc-800">
              <h4 className="mb-2 font-semibold">Supported Languages & Regional Accents ({SUPPORTED_TTS_LANGUAGES.length})</h4>
              <div className="grid gap-2 sm:grid-cols-2">
                {SUPPORTED_TTS_LANGUAGES.map((l) => (
                  <div key={l.code} className="rounded-lg border border-zinc-200/80 p-2 dark:border-zinc-800">
                    <p className="font-semibold">{l.name}</p>
                    <p className="text-[11px] text-zinc-500">{l.accents.join(' · ')}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
