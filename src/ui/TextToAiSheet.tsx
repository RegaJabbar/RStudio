import React, { useMemo, useRef, useState } from 'react';
import {
  Captions,
  Download,
  Mic,
  Play,
  Plus,
  RefreshCw,
  Sliders,
  Sparkles,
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
    initialText || 'Welcome to RStudio. Every voiceover and caption runs locally on your device.'
  );
  const [scriptTopic, setScriptTopic] = useState('mobile AI video editing');
  const [scriptGenre, setScriptGenre] = useState<ScriptGenre>('YouTube Narration');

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
    '[Liam]: Did you know this entire voiceover renders offline?\n[Claire]: Yes! Zero internet required, with full multi-speaker timing.'
  );
  const [speakerAVoiceId, setSpeakerAVoiceId] = useState('v-liam-adult');
  const [speakerBVoiceId, setSpeakerBVoiceId] = useState('v-claire-young');

  // Generated artifact preview
  const [lastPreviewUrl, setLastPreviewUrl] = useState<string | null>(null);
  const [lastWaveform, setLastWaveform] = useState<number[]>([]);
  const [lastDuration, setLastDuration] = useState<number>(0);
  const [statusMessage, setStatusMessage] = useState<string>('');
  const audioElRef = useRef<HTMLAudioElement | null>(null);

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

  const runSynthesize = (customText?: string, overrideVoice?: AiVoiceProfile) => {
    const voice = overrideVoice || selectedVoice;
    const synth = synthesizeSpeechPcmOffline({
      text: customText ?? text,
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
    setLastWaveform(synth.waveform);
    setLastDuration(synth.duration);
    setStatusMessage(`Synthesized ${synth.duration}s WAV (${voice.name} · ${emotion})`);
    return { synth, blob, url, voice };
  };

  const handlePreview5s = () => {
    const { url } = runSynthesize(text.slice(0, 140));
    try {
      if (audioElRef.current) {
        audioElRef.current.pause();
      }
      const audio = new Audio(url);
      audioElRef.current = audio;
      audio.play().catch(() => {});
      setTimeout(() => audio.pause(), 5000);
    } catch {
      // headless fallback
    }
  };

  const handleDownloadWav = () => {
    const { url, voice } = runSynthesize();
    const a = document.createElement('a');
    a.href = url;
    a.download = `cutcraft_tts_${voice.id}.wav`;
    a.click();
  };

  const handleAddToTimeline = (withCaptions: boolean) => {
    const { synth, blob, url, voice } = runSynthesize();
    const mediaId = uid('tts_media');
    const mediaAsset: MediaAsset = {
      id: mediaId,
      name: `AI Voice: ${voice.name}`,
      kind: 'audio',
      mimeType: 'audio/wav',
      duration: synth.duration,
      thumbnails: [],
      waveform: synth.waveform,
      blob,
      objectUrl: url,
    };

    const audioClip = createDefaultClip({
      trackId: 'track_audio',
      type: 'audio',
      name: `TTS · ${voice.name.split(' ')[0]}`,
      startTime: Number(playhead.toFixed(2)),
      duration: synth.duration,
      sourceDuration: synth.duration,
      mediaId,
      volume: 1,
      fadeIn,
      fadeOut,
      voiceEnhance,
      noiseReduce,
      voiceChanger,
      ttsMeta: {
        voiceId: voice.id,
        language: voice.language,
        accent: voice.accent,
        emotion,
        speed,
        pitch,
        scriptMode: scriptGenre,
      },
    });

    const clipsToAdd: Clip[] = [audioClip];

    if (withCaptions) {
      const capClip = createDefaultClip({
        trackId: 'track_text',
        type: 'text',
        name: `TTS Caption`,
        startTime: Number(playhead.toFixed(2)),
        duration: synth.duration,
        sourceDuration: synth.duration,
        textContent: text.trim().slice(0, 120),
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
          inDuration: synth.duration,
        },
        captionsWords: buildWordTimings(text.trim().slice(0, 120), synth.duration),
      });
      clipsToAdd.push(capClip);
    }

    onAddClipsAndMedia(clipsToAdd, [mediaAsset]);
    setStatusMessage(
      withCaptions
        ? `Added AI audio (${synth.duration}s) + synced captions to timeline.`
        : `Added AI audio (${synth.duration}s) to timeline.`
    );
  };

  const handleGenerateDialogueTimeline = () => {
    const turns = parseDialogueScript(dialogueScript, speakerAVoiceId, speakerBVoiceId);
    if (turns.length === 0) return;

    let cursor = Number(playhead.toFixed(2));
    const clips: Clip[] = [];
    const assets: MediaAsset[] = [];

    turns.forEach((turn, idx) => {
      const voice = AI_VOICE_LIBRARY.find((v) => v.id === turn.voiceId) || selectedVoice;
      const synth = synthesizeSpeechPcmOffline({
        text: turn.text,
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
      const mediaId = uid('tts_dlg');

      assets.push({
        id: mediaId,
        name: `${turn.speaker} (${voice.name})`,
        kind: 'audio',
        mimeType: 'audio/wav',
        duration: synth.duration,
        thumbnails: [],
        waveform: synth.waveform,
        blob,
        objectUrl: url,
      });

      clips.push(
        createDefaultClip({
          trackId: 'track_audio',
          type: 'audio',
          name: `${turn.speaker} #${idx + 1}`,
          startTime: cursor,
          duration: synth.duration,
          sourceDuration: synth.duration,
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
          duration: synth.duration,
          sourceDuration: synth.duration,
          textContent: `${turn.speaker}: ${turn.text}`,
          transform: { x: 0, y: 0.28, scaleX: 1, scaleY: 1, rotation: 0, opacity: 1 },
          textStyle: {
            ...createDefaultTextStyle(),
            fontSize: 30,
            bgColor: '#09090B',
            bgOpacity: 0.72,
          },
          captionsWords: buildWordTimings(`${turn.speaker}: ${turn.text}`, synth.duration),
        })
      );

      cursor = Number((cursor + synth.duration + 0.15).toFixed(2));
    });

    onAddClipsAndMedia(clips, assets);
    setStatusMessage(`Added ${turns.length} multi-speaker dialogue clips & captions.`);
  };

  return (
    <div className="flex max-h-[60vh] flex-col border-t border-zinc-200 bg-white dark:border-zinc-800 dark:bg-[#141418]">
      {/* Header & Tabs */}
      <div className="flex items-center justify-between border-b border-zinc-200 px-3 py-2 dark:border-zinc-800">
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
                  placeholder="Topic for offline AI script..."
                  className="min-w-[160px] flex-1 rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 dark:border-zinc-700 dark:bg-[#141418]"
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
                <span>Selected Voice: {selectedVoice.name} · {selectedVoice.accent}</span>
                <span>{text.length} / 2500 chars</span>
              </div>
            </div>

            {/* Quick Voice, Emotion, Speed, Pitch Controls */}
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              <label className="block">
                <span className="mb-1 block font-medium">Voice</span>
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

            {/* Waveform Preview Strip */}
            {lastWaveform.length > 0 && (
              <div className="flex h-10 items-end gap-[2px] rounded-xl border border-zinc-200 bg-zinc-50 px-2 py-1.5 dark:border-zinc-800 dark:bg-[#09090B]">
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
                onClick={handlePreview5s}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-zinc-300 px-3.5 py-2 font-semibold hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
              >
                <Play className="h-3.5 w-3.5" />
                {t.ttsSuite.preview5s}
              </button>

              <button
                type="button"
                onClick={() => runSynthesize()}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-zinc-300 px-3.5 py-2 font-semibold hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                {t.ttsSuite.generateSpeech}
              </button>

              <button
                type="button"
                onClick={() => handleAddToTimeline(false)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-cyan-600 px-4 py-2 font-semibold text-white hover:bg-cyan-500 dark:bg-cyan-500 dark:text-zinc-950"
              >
                <Plus className="h-4 w-4" />
                {t.ttsSuite.addToTimeline}
              </button>

              <button
                type="button"
                onClick={() => handleAddToTimeline(true)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-violet-600 px-4 py-2 font-semibold text-white hover:bg-violet-500"
              >
                <Captions className="h-4 w-4" />
                {t.ttsSuite.addWithCaptions}
              </button>

              <button
                type="button"
                onClick={handleDownloadWav}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-zinc-300 px-3 py-2 font-semibold hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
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
              onClick={handleGenerateDialogueTimeline}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-violet-600 px-4 py-2 font-semibold text-white"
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
                  <option value="none">Natural (None)</option>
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
              <p className="font-semibold">Offline Audio Export Spec</p>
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
