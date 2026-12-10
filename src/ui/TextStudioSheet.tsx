import React, { useEffect, useRef, useState } from 'react';
import {
  BookmarkPlus,
  Captions,
  Check,
  Languages,
  Mic,
  Music,
  Plus,
  Sparkles,
  Type,
  Upload,
  X,
} from 'lucide-react';
import type {
  BlendMode,
  Clip,
  CustomFontAsset,
  CustomTextPreset,
  TextStyleConfig,
  TextVisualEffect,
} from '../models/types';
import type { TranslationDict } from '../i18n/translations';
import {
  buildWordTimings,
  createDefaultAnimation,
  createDefaultClip,
  createDefaultTextStyle,
  generateOfflineCaptionsFromAudio,
  translateCaptionOffline,
  uid,
} from '../engine/timelineEngine';
import { importCustomFontFile } from '../engine/mediaImport';

interface TextStudioSheetProps {
  t: TranslationDict;
  playhead: number;
  selectedTextClip: Clip | null;
  projectDuration: number;
  customFonts: CustomFontAsset[];
  customPresets: CustomTextPreset[];
  onClose: () => void;
  onAddClips: (clips: Clip[]) => void;
  onUpdateClip: (clipId: string, patch: Partial<Clip>, recordHistory?: boolean) => void;
  onAddCustomFont: (font: CustomFontAsset) => void;
  onSavePreset: (preset: CustomTextPreset) => void;
  onOpenTtsWithText: (text: string) => void;
}

const TEXT_TEMPLATES: Array<{
  id: string;
  name: string;
  category: string;
  sample: string;
  style: Partial<TextStyleConfig>;
  y?: number;
  inId?: string;
}> = [
  {
    id: 'tpl-title-hook',
    name: 'Bold Hook Card',
    category: 'Social Hook',
    sample: 'WAIT FOR THE ENDING',
    style: { fontSize: 46, fontWeight: 800, color: '#FFFFFF', bgColor: '#06B6D4', bgOpacity: 0.9, bgRadius: 12, strokeWidth: 0 },
    y: -0.22,
    inId: 'txt-pop-bounce',
  },
  {
    id: 'tpl-lower-third',
    name: 'Broadcast Lower Third',
    category: 'Lower Third',
    sample: 'REGA JABBAR · DIRECTOR',
    style: { fontSize: 30, fontWeight: 700, color: '#F8FAFC', bgColor: '#141418', bgOpacity: 0.85, bgRadius: 6, strokeWidth: 0 },
    y: 0.3,
    inId: 'txt-slide-reveal',
  },
  {
    id: 'tpl-neon-badge',
    name: 'Cyber Neon Badge',
    category: 'Badge',
    sample: 'RSTUDIO 60FPS',
    style: { fontSize: 38, fontWeight: 800, color: '#22D3EE', visualEffect: 'neon', glowIntensity: 20, glowColor: '#06B6D4', strokeWidth: 1.5, strokeColor: '#083344' },
    y: 0,
    inId: 'in-glitch-in',
  },
  {
    id: 'tpl-kinetic-doc',
    name: 'Documentary Minimal',
    category: 'Title Card',
    sample: 'CHAPTER ONE: ORIGINS',
    style: { fontSize: 34, fontWeight: 600, letterSpacing: 4, color: '#F4F4F5', strokeWidth: 0, bgOpacity: 0 },
    y: 0,
    inId: 'txt-typewriter',
  },
  {
    id: 'tpl-retro-pop',
    name: 'Retro Comic Pop',
    category: 'Kinetic',
    sample: 'LEVEL UP!',
    style: { fontSize: 52, fontWeight: 900, color: '#FDE047', visualEffect: 'retro', strokeWidth: 3, strokeColor: '#09090B', curveRadius: 35 },
    y: -0.1,
    inId: 'in-elastic-in',
  },
];

const QUICK_SWATCHES = ['#FFFFFF', '#22D3EE', '#FDE047', '#F472B6', '#A78BFA', '#34D399', '#FB923C', '#09090B'];

const BUILTIN_FONTS = [
  'Plus Jakarta Sans',
  'Georgia',
  'Courier New',
  'Impact',
  'Trebuchet MS',
  'JetBrains Mono',
];

export const TextStudioSheet: React.FC<TextStudioSheetProps> = ({
  t,
  playhead,
  selectedTextClip,
  projectDuration,
  customFonts,
  customPresets,
  onClose,
  onAddClips,
  onUpdateClip,
  onAddCustomFont,
  onSavePreset,
  onOpenTtsWithText,
}) => {
  const [subTab, setSubTab] = useState<
    'add' | 'templates' | 'captions' | 'style' | 'anim' | 'fonts'
  >('add');

  const [newText, setNewText] = useState('Tap to Edit Text');
  const [captionInput, setCaptionInput] = useState('');
  const [bilingualTarget, setBilingualTarget] = useState<'none' | 'ar' | 'ckb' | 'es' | 'fr' | 'tr'>('ar');
  const [presetName, setPresetName] = useState('');
  const fontFileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!selectedTextClip && (subTab === 'style' || subTab === 'anim')) {
      setSubTab('add');
    }
  }, [selectedTextClip, subTab]);

  const style = selectedTextClip?.textStyle || createDefaultTextStyle();

  const updateStyle = (patch: Partial<TextStyleConfig>) => {
    if (!selectedTextClip) return;
    onUpdateClip(selectedTextClip.id, {
      textStyle: { ...style, ...patch },
    });
  };

  const addNewTextClip = (
    rawText: string,
    customStyle?: Partial<TextStyleConfig>,
    posY = 0,
    inId?: string
  ) => {
    const clean = rawText.trim() || 'New Title';
    const clip = createDefaultClip({
      trackId: 'track_text',
      type: 'text',
      name: clean.slice(0, 18),
      startTime: Number(playhead.toFixed(2)),
      duration: 3.5,
      textContent: clean,
      transform: { x: 0, y: posY, scaleX: 1, scaleY: 1, rotation: 0, opacity: 1 },
      textStyle: { ...createDefaultTextStyle(), ...customStyle },
      animation: inId ? { ...createDefaultAnimation(), inId, inDuration: 0.5 } : createDefaultAnimation(),
      captionsWords: buildWordTimings(clean, 3.5),
    });
    onAddClips([clip]);
  };

  const handleApplyTemplate = (tpl: (typeof TEXT_TEMPLATES)[number]) => {
    addNewTextClip(tpl.sample, { ...tpl.style, templateId: tpl.id }, tpl.y ?? 0, tpl.inId);
  };

  const handleGenerateCaptions = (mode: 'captions' | 'lyrics') => {
    const blocks = generateOfflineCaptionsFromAudio(Math.max(4, projectDuration), mode, captionInput);
    const clips = blocks.map((b, i) =>
      createDefaultClip({
        trackId: 'track_text',
        type: 'text',
        name: `${mode === 'lyrics' ? 'Lyric' : 'Caption'} ${i + 1}`,
        startTime: b.startTime,
        duration: b.duration,
        textContent: b.text,
        transform: { x: 0, y: 0.28, scaleX: 1, scaleY: 1, rotation: 0, opacity: 1 },
        textStyle: {
          ...createDefaultTextStyle(),
          fontSize: 32,
          bgColor: '#09090B',
          bgOpacity: 0.65,
          wordHighlightColor: mode === 'lyrics' ? '#F472B6' : '#22D3EE',
          bilingualText: bilingualTarget !== 'none' ? translateCaptionOffline(b.text, bilingualTarget) : undefined,
        },
        animation: {
          ...createDefaultAnimation(),
          inId: 'txt-word-highlight',
          inDuration: b.duration,
        },
        captionsWords: b.words,
      })
    );
    onAddClips(clips);
  };

  const handleFontUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const asset = await importCustomFontFile(file);
    onAddCustomFont(asset);
    if (selectedTextClip) {
      updateStyle({ fontFamily: asset.family });
    }
  };

  return (
    <div className="flex max-h-[44dvh] flex-col border-t border-zinc-200 bg-white dark:border-zinc-800 dark:bg-[#141418]">
      {/* Top Sheet Header */}
      <div className="flex items-center justify-between border-b border-zinc-200 px-3 py-1.5 dark:border-zinc-800">
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
          {(
            [
              { id: 'add', label: t.textSuite.addText, icon: Plus },
              { id: 'style', label: t.textSuite.styling, icon: Type },
              { id: 'templates', label: t.textSuite.templates, icon: Sparkles },
              { id: 'captions', label: t.textSuite.autoCaptions, icon: Captions },
              { id: 'anim', label: t.textSuite.animations, icon: Music },
              { id: 'fonts', label: `${t.textSuite.customFonts} & ${t.textSuite.presets}`, icon: Upload },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubTab(tab.id)}
                className={`inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors ${
                  subTab === tab.id
                    ? 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                    : 'text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span className="whitespace-nowrap">{tab.label}</span>
              </button>
            );
          })}
        </div>
        <button
          type="button"
          aria-label="Done editing text"
          onClick={onClose}
          className="ml-2 inline-flex h-8 shrink-0 items-center gap-1 rounded-lg bg-zinc-100 px-2.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-200"
        >
          <Check className="h-3.5 w-3.5 text-cyan-500" />
          <span>Done</span>
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto p-3 text-xs">
        {subTab === 'add' && (
          <div className="space-y-3">
            {/* Instant 1-Tap Text Presets */}
            <div>
              <p className="mb-1.5 text-[11px] font-semibold text-zinc-500">1-Tap Add Text Layer (Drag freely on screen)</p>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => addNewTextClip(newText || 'Main Title', { fontSize: 48, fontWeight: 800 }, 0)}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-xl bg-cyan-600 px-3 py-1.5 font-semibold text-white hover:bg-cyan-500 dark:bg-cyan-500 dark:text-zinc-950"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>+ Add Title</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    addNewTextClip(
                      'Your subtitle here',
                      { fontSize: 32, bgOpacity: 0.72, bgColor: '#09090B', strokeWidth: 0 },
                      0.28
                    )
                  }
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-3 py-1.5 font-semibold text-cyan-700 dark:text-cyan-300"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>+ Subtitle</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    addNewTextClip(
                      'NEON HIGHLIGHT',
                      { fontSize: 42, visualEffect: 'neon', glowIntensity: 18, glowColor: '#06B6D4', color: '#22D3EE' },
                      0
                    )
                  }
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-violet-500/40 bg-violet-500/10 px-3 py-1.5 font-semibold text-violet-700 dark:text-violet-300"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>+ Neon Tag</span>
                </button>
              </div>
            </div>

            {selectedTextClip ? (
              <div className="space-y-2.5 rounded-xl border border-cyan-500/35 bg-cyan-500/5 p-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-cyan-700 dark:text-cyan-300">
                    Editing Selected Text: {selectedTextClip.name}
                  </span>
                  <span className="text-[10px] text-zinc-500">Drag on preview to move anywhere</span>
                </div>
                <textarea
                  rows={2}
                  aria-label="Edit selected text content"
                  value={selectedTextClip.textContent || ''}
                  onChange={(e) =>
                    onUpdateClip(selectedTextClip.id, {
                      textContent: e.target.value,
                      name: (e.target.value || 'Text').slice(0, 18),
                      captionsWords: buildWordTimings(e.target.value, selectedTextClip.duration),
                    })
                  }
                  className="w-full rounded-xl border border-zinc-300 bg-white p-2.5 text-sm text-zinc-950 dark:border-zinc-700 dark:bg-[#09090B] dark:text-zinc-100"
                />
                {/* Quick Color Swatches + Size */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    {QUICK_SWATCHES.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        aria-label={`Text color ${hex}`}
                        onClick={() => updateStyle({ color: hex })}
                        style={{ backgroundColor: hex }}
                        className={`h-6 w-6 rounded-full border-2 ${
                          style.color.toUpperCase() === hex ? 'border-cyan-400 scale-110' : 'border-zinc-400/50'
                        }`}
                      />
                    ))}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-medium">Size {style.fontSize}</span>
                    <input
                      type="range"
                      min={18}
                      max={90}
                      value={style.fontSize}
                      onChange={(e) => updateStyle({ fontSize: Number(e.target.value) })}
                      className="w-24 accent-cyan-500"
                    />
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenTtsWithText(selectedTextClip.textContent || newText)}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-violet-500/40 bg-violet-500/10 px-3 py-1.5 font-semibold text-violet-700 dark:text-violet-300"
                  >
                    <Mic className="h-3.5 w-3.5" />
                    {t.textSuite.ttsDirect}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                <label className="block font-medium text-zinc-700 dark:text-zinc-300">
                  Custom Text Content
                  <textarea
                    rows={2}
                    aria-label="New text content"
                    value={newText}
                    onChange={(e) => setNewText(e.target.value)}
                    placeholder="Type your text here..."
                    className="mt-1.5 w-full rounded-xl border border-zinc-300 bg-zinc-50 p-2.5 text-sm text-zinc-950 dark:border-zinc-700 dark:bg-[#09090B] dark:text-zinc-100"
                  />
                </label>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => addNewTextClip(newText)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-cyan-600 px-4 py-2 font-semibold text-white hover:bg-cyan-500 dark:bg-cyan-500 dark:text-zinc-950"
                  >
                    <Plus className="h-4 w-4" />
                    {t.textSuite.addText}
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenTtsWithText(newText)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-violet-500/40 bg-violet-500/10 px-4 py-2 font-semibold text-violet-700 hover:bg-violet-500/20 dark:text-violet-300"
                  >
                    <Mic className="h-4 w-4" />
                    {t.textSuite.ttsDirect}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {subTab === 'templates' && (
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {TEXT_TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => handleApplyTemplate(tpl)}
                className="flex flex-col items-start justify-between rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-left transition-colors hover:border-cyan-500 dark:border-zinc-800 dark:bg-[#09090B]"
              >
                <span className="text-[11px] font-medium text-cyan-600 dark:text-cyan-400">
                  {tpl.category}
                </span>
                <span className="mt-1 text-sm font-bold text-zinc-950 dark:text-zinc-100">
                  {tpl.name}
                </span>
                <span className="mt-1 truncate text-[11px] text-zinc-500">{tpl.sample}</span>
              </button>
            ))}
          </div>
        )}

        {subTab === 'captions' && (
          <div className="space-y-3">
            <p className="text-zinc-600 dark:text-zinc-400">
              Generate offline timed captions or synced music lyrics with optional second-language translation.
            </p>
            <textarea
              rows={2}
              value={captionInput}
              onChange={(e) => setCaptionInput(e.target.value)}
              placeholder="Optional: paste spoken dialogue or lyrics to auto-time across clips."
              className="w-full rounded-xl border border-zinc-300 bg-zinc-50 p-2.5 text-xs text-zinc-950 dark:border-zinc-700 dark:bg-[#09090B] dark:text-zinc-100"
            />
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-1.5 text-zinc-700 dark:text-zinc-300">
                <Languages className="h-4 w-4 text-violet-500" />
                <span>{t.textSuite.translateTo}:</span>
                <select
                  value={bilingualTarget}
                  onChange={(e) => setBilingualTarget(e.target.value as typeof bilingualTarget)}
                  className="rounded-lg border border-zinc-300 bg-zinc-50 px-2 py-1.5 dark:border-zinc-700 dark:bg-[#222228]"
                >
                  <option value="none">Single Language</option>
                  <option value="ar">Arabic (العربية)</option>
                  <option value="ckb">Kurdish Sorani (کوردی)</option>
                  <option value="es">Spanish</option>
                  <option value="fr">French</option>
                  <option value="tr">Turkish</option>
                </select>
              </label>

              <button
                type="button"
                onClick={() => handleGenerateCaptions('captions')}
                className="min-h-[38px] rounded-xl bg-cyan-600 px-3.5 py-2 font-semibold text-white dark:bg-cyan-500 dark:text-zinc-950"
              >
                {t.textSuite.generateCaptions}
              </button>
              <button
                type="button"
                onClick={() => handleGenerateCaptions('lyrics')}
                className="min-h-[38px] rounded-xl bg-violet-600 px-3.5 py-2 font-semibold text-white dark:bg-violet-500"
              >
                {t.textSuite.generateLyrics}
              </button>
            </div>
          </div>
        )}

        {subTab === 'style' && (
          selectedTextClip ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {/* Font & Size */}
              <div className="space-y-2 rounded-xl border border-zinc-200 p-2.5 dark:border-zinc-800">
                <label className="block font-semibold">Font Family</label>
                <select
                  value={style.fontFamily}
                  onChange={(e) => updateStyle({ fontFamily: e.target.value })}
                  className="w-full rounded-lg border border-zinc-300 bg-zinc-50 px-2 py-1.5 dark:border-zinc-700 dark:bg-[#222228]"
                >
                  {BUILTIN_FONTS.map((f) => (
                    <option key={f} value={f}>{f}</option>
                  ))}
                  {customFonts.map((cf) => (
                    <option key={cf.id} value={cf.family}>{cf.name} (Custom)</option>
                  ))}
                </select>
                <div className="flex items-center justify-between gap-2">
                  <span>Size ({style.fontSize}px)</span>
                  <input
                    type="range"
                    min={16}
                    max={96}
                    value={style.fontSize}
                    onChange={(e) => updateStyle({ fontSize: Number(e.target.value) })}
                    className="w-28 accent-cyan-500"
                  />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span>{t.textSuite.curveArc} ({style.curveRadius})</span>
                  <input
                    type="range"
                    min={-80}
                    max={80}
                    value={style.curveRadius}
                    onChange={(e) => updateStyle({ curveRadius: Number(e.target.value) })}
                    className="w-28 accent-cyan-500"
                  />
                </div>
              </div>

              {/* Colors & Stroke */}
              <div className="space-y-2 rounded-xl border border-zinc-200 p-2.5 dark:border-zinc-800">
                <div className="flex items-center justify-between">
                  <span className="font-semibold">Text Color</span>
                  <input
                    type="color"
                    value={style.color}
                    onChange={(e) => updateStyle({ color: e.target.value })}
                    className="h-7 w-10 cursor-pointer rounded border-0 bg-transparent"
                  />
                </div>
                <div className="flex items-center justify-between">
                  <span>{t.textSuite.stroke} ({style.strokeWidth}px)</span>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      value={style.strokeColor}
                      onChange={(e) => updateStyle({ strokeColor: e.target.value })}
                      className="h-6 w-8 cursor-pointer rounded bg-transparent"
                    />
                    <input
                      type="range"
                      min={0}
                      max={8}
                      step={0.5}
                      value={style.strokeWidth}
                      onChange={(e) => updateStyle({ strokeWidth: Number(e.target.value) })}
                      className="w-20 accent-cyan-500"
                    />
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span>Visual Effect</span>
                  <select
                    value={style.visualEffect}
                    onChange={(e) => updateStyle({ visualEffect: e.target.value as TextVisualEffect })}
                    className="rounded-lg border border-zinc-300 bg-zinc-50 px-2 py-1 dark:border-zinc-700 dark:bg-[#222228]"
                  >
                    <option value="none">Clean</option>
                    <option value="neon">Neon Glow</option>
                    <option value="metallic-3d">Metallic 3D</option>
                    <option value="glitch">RGB Glitch</option>
                    <option value="retro">Retro Shadow</option>
                    <option value="outline-reveal">Outline Only</option>
                  </select>
                </div>
              </div>

              {/* Background Box, Shadow & Blend */}
              <div className="space-y-2 rounded-xl border border-zinc-200 p-2.5 dark:border-zinc-800">
                <div className="flex items-center justify-between">
                  <span className="font-semibold">{t.textSuite.backgroundBox}</span>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      value={style.bgColor}
                      onChange={(e) => updateStyle({ bgColor: e.target.value })}
                      className="h-6 w-8 cursor-pointer rounded bg-transparent"
                    />
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={style.bgOpacity}
                      onChange={(e) => updateStyle({ bgOpacity: Number(e.target.value) })}
                      className="w-20 accent-cyan-500"
                    />
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span>Glow ({style.glowIntensity})</span>
                  <input
                    type="range"
                    min={0}
                    max={32}
                    value={style.glowIntensity}
                    onChange={(e) => updateStyle({ glowIntensity: Number(e.target.value) })}
                    className="w-24 accent-violet-500"
                  />
                </div>
                <div className="flex items-center justify-between">
                  <span>Blend Mode</span>
                  <select
                    value={selectedTextClip.blendMode}
                    onChange={(e) => onUpdateClip(selectedTextClip.id, { blendMode: e.target.value as BlendMode })}
                    className="rounded-lg border border-zinc-300 bg-zinc-50 px-2 py-1 dark:border-zinc-700 dark:bg-[#222228]"
                  >
                    <option value="normal">Normal</option>
                    <option value="screen">Screen</option>
                    <option value="overlay">Overlay</option>
                    <option value="add">Add / Lighten</option>
                    <option value="multiply">Multiply</option>
                  </select>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-zinc-300 p-3 dark:border-zinc-700">
              <p className="text-zinc-500">Add or select a text clip first to customize fonts & styling.</p>
              <button
                type="button"
                onClick={() => addNewTextClip('New Studio Title')}
                className="inline-flex items-center gap-1 rounded-xl bg-cyan-600 px-3 py-1.5 font-semibold text-white"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Text Now
              </button>
            </div>
          )
        )}

        {subTab === 'anim' && (
          selectedTextClip ? (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  { id: 'txt-typewriter', label: 'Typewriter' },
                  { id: 'txt-pop-bounce', label: 'Pop Bounce' },
                  { id: 'txt-word-highlight', label: 'Word Highlight' },
                  { id: 'txt-slide-reveal', label: 'Mask Slide' },
                  { id: 'in-glitch-in', label: 'Glitch In' },
                  { id: 'in-elastic-in', label: 'Elastic In' },
                  { id: 'in-fade-in', label: 'Fade In' },
                  { id: '', label: 'None' },
                ].map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() =>
                      onUpdateClip(selectedTextClip.id, {
                        animation: {
                          ...selectedTextClip.animation,
                          inId: opt.id || undefined,
                        },
                      })
                    }
                    className={`min-h-[36px] rounded-xl border px-3 py-1.5 font-semibold ${
                      (selectedTextClip.animation.inId || '') === opt.id
                        ? 'border-cyan-500 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                        : 'border-zinc-200 dark:border-zinc-800'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <label className="flex items-center gap-3">
                <span>In Duration ({selectedTextClip.animation.inDuration.toFixed(2)}s)</span>
                <input
                  type="range"
                  min={0.2}
                  max={2.5}
                  step={0.05}
                  value={selectedTextClip.animation.inDuration}
                  onChange={(e) =>
                    onUpdateClip(selectedTextClip.id, {
                      animation: { ...selectedTextClip.animation, inDuration: Number(e.target.value) },
                    })
                  }
                  className="w-40 accent-cyan-500"
                />
              </label>
            </div>
          ) : (
            <p className="text-zinc-500">Select a text clip to apply text animations.</p>
          )
        )}

        {subTab === 'fonts' && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2 rounded-xl border border-zinc-200 p-3 dark:border-zinc-800">
              <p className="font-semibold">{t.textSuite.customFonts}</p>
              <input
                ref={fontFileInputRef}
                type="file"
                accept=".ttf,.otf,.woff,.woff2"
                onChange={handleFontUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fontFileInputRef.current?.click()}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-zinc-900 px-3.5 py-2 font-semibold text-white dark:bg-[#222228] dark:text-cyan-300"
              >
                <Upload className="h-3.5 w-3.5" />
                {t.textSuite.importFont}
              </button>
              <div className="space-y-1">
                {customFonts.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => selectedTextClip && updateStyle({ fontFamily: f.family })}
                    className="block w-full rounded-lg border border-zinc-200 px-2.5 py-1.5 text-left hover:border-cyan-500 dark:border-zinc-800"
                  >
                    {f.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 rounded-xl border border-zinc-200 p-3 dark:border-zinc-800">
              <p className="font-semibold">{t.textSuite.presets}</p>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={presetName}
                  onChange={(e) => setPresetName(e.target.value)}
                  placeholder="Preset name..."
                  className="min-w-0 flex-1 rounded-lg border border-zinc-300 bg-zinc-50 px-2.5 py-1.5 dark:border-zinc-700 dark:bg-[#09090B]"
                />
                <button
                  type="button"
                  disabled={!selectedTextClip}
                  onClick={() => {
                    if (!selectedTextClip) return;
                    onSavePreset({
                      id: uid('preset'),
                      name: presetName.trim() || `Preset ${customPresets.length + 1}`,
                      style,
                    });
                    setPresetName('');
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-cyan-600 px-3 py-1.5 font-semibold text-white disabled:opacity-40"
                >
                  <BookmarkPlus className="h-3.5 w-3.5" />
                  Save
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {customPresets.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => selectedTextClip && updateStyle(p.style)}
                    className="rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1 hover:border-cyan-500 dark:border-zinc-800 dark:bg-[#09090B]"
                  >
                    {p.name}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
