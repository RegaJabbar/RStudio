import React, { useEffect, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  BookmarkPlus,
  Captions,
  Check,
  Italic,
  Languages,
  Mic,
  Music,
  Plus,
  Sparkles,
  Trash2,
  Type,
  Upload,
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
  textClips: Clip[];
  projectDuration: number;
  customFonts: CustomFontAsset[];
  customPresets: CustomTextPreset[];
  onClose: () => void;
  onSelectClip: (clipId: string) => void;
  onAddClips: (clips: Clip[]) => void;
  onUpdateClip: (clipId: string, patch: Partial<Clip>, recordHistory?: boolean) => void;
  onDeleteClip: (clipId: string) => void;
  onAddCustomFont: (font: CustomFontAsset) => void;
  onDeleteCustomFont: (fontId: string) => void;
  onSavePreset: (preset: CustomTextPreset) => void;
  onOpenTtsWithText: (text: string) => void;
  onShowToast?: (msg: string) => void;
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
  textClips,
  projectDuration,
  customFonts,
  customPresets,
  onClose,
  onSelectClip,
  onAddClips,
  onUpdateClip,
  onDeleteClip,
  onAddCustomFont,
  onDeleteCustomFont,
  onSavePreset,
  onOpenTtsWithText,
  onShowToast,
}) => {
  const [subTab, setSubTab] = useState<
    'add' | 'style' | 'templates' | 'captions' | 'anim' | 'fonts'
  >('add');

  const [newText, setNewText] = useState('');
  const [captionInput, setCaptionInput] = useState('');
  const [bilingualTarget, setBilingualTarget] = useState<'none' | 'ar' | 'ckb' | 'es' | 'fr' | 'tr'>('ar');
  const [presetName, setPresetName] = useState('');
  const [fontStatus, setFontStatus] = useState<{ kind: 'ok' | 'err'; msg: string } | null>(null);
  const fontFileInputRef = useRef<HTMLInputElement | null>(null);
  const editTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (!selectedTextClip && (subTab === 'style' || subTab === 'anim')) {
      setSubTab('add');
    }
  }, [selectedTextClip, subTab]);

  // Auto-focus live text editor when opening or selecting a text layer
  useEffect(() => {
    if (selectedTextClip && subTab === 'add' && editTextareaRef.current) {
      editTextareaRef.current.focus();
    }
  }, [selectedTextClip?.id, subTab]);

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
    const clean = rawText.trim() || 'Tap to Edit Text';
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
    setNewText('');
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
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    try {
      let lastFont: CustomFontAsset | null = null;
      for (const file of files) {
        const asset = await importCustomFontFile(file);
        onAddCustomFont(asset);
        lastFont = asset;
      }
      if (lastFont) {
        if (selectedTextClip) {
          updateStyle({ fontFamily: lastFont.family });
          setFontStatus({ kind: 'ok', msg: `Installed & applied "${lastFont.name}"` });
        } else {
          setFontStatus({ kind: 'ok', msg: `Installed "${lastFont.name}" — tap Apply or Add Text` });
        }
        onShowToast?.(`Installed font: ${lastFont.name}`);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not install font file';
      setFontStatus({ kind: 'err', msg });
      onShowToast?.(msg);
    }
  };

  return (
    <div className="flex max-h-[43dvh] shrink-0 flex-col overflow-hidden border-t border-zinc-200 bg-white dark:border-zinc-800 dark:bg-[#141418]">
      {/* Hidden font file picker shared by inline shortcut & Fonts tab */}
      <input
        ref={fontFileInputRef}
        type="file"
        multiple
        accept=".ttf,.otf,.woff,.woff2,font/*,application/font-sfnt,application/x-font-ttf,application/font-woff,*/*"
        onChange={handleFontUpload}
        className="hidden"
      />

      {/* Top Sheet Header */}
      <div className="flex shrink-0 items-center justify-between border-b border-zinc-200 px-3 py-1.5 dark:border-zinc-800">
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
          {(
            [
              { id: 'add', label: selectedTextClip ? 'Edit Text' : t.textSuite.addText, icon: Type },
              { id: 'style', label: t.textSuite.styling, icon: Sparkles },
              { id: 'fonts', label: 'Install Fonts', icon: Upload },
              { id: 'templates', label: t.textSuite.templates, icon: Plus },
              { id: 'captions', label: t.textSuite.autoCaptions, icon: Captions },
              { id: 'anim', label: t.textSuite.animations, icon: Music },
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

      {/* Quick Text Layer Switcher Bar (makes jumping between added texts effortless) */}
      {textClips.length > 0 && (
        <div className="flex shrink-0 items-center gap-1.5 overflow-x-auto border-b border-zinc-100 bg-zinc-50/70 px-3 py-1.5 text-[11px] no-scrollbar dark:border-zinc-800/80 dark:bg-[#09090B]/60">
          <span className="shrink-0 font-semibold text-zinc-500">Layers:</span>
          {textClips.map((tc, i) => {
            const isSel = selectedTextClip?.id === tc.id;
            return (
              <button
                key={tc.id}
                type="button"
                onClick={() => onSelectClip(tc.id)}
                className={`max-w-[140px] shrink-0 truncate rounded-lg border px-2 py-0.5 font-semibold transition-colors ${
                  isSel
                    ? 'border-cyan-500 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                    : 'border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400 dark:border-zinc-700 dark:bg-[#141418] dark:text-zinc-300'
                }`}
              >
                {i + 1}. {tc.textContent || tc.name}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => addNewTextClip(newText || 'New Title')}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-cyan-600 px-2 py-0.5 font-bold text-white hover:bg-cyan-500 dark:bg-cyan-500 dark:text-zinc-950"
          >
            <Plus className="h-3 w-3" />
            <span>New</span>
          </button>
        </div>
      )}

      {/* Scrollable Body */}
      <div className="min-h-0 flex-1 overflow-y-auto p-3 text-xs">
        {subTab === 'add' && (
          <div className="space-y-3">
            {selectedTextClip ? (
              <div className="space-y-2.5 rounded-xl border border-cyan-500/35 bg-cyan-500/5 p-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-cyan-700 dark:text-cyan-300">
                    Editing: {selectedTextClip.name}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="hidden text-[10px] text-zinc-500 sm:inline">
                      Drag on preview to move anywhere
                    </span>
                    <button
                      type="button"
                      aria-label="Delete selected text"
                      onClick={() => onDeleteClip(selectedTextClip.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 px-2 py-0.5 text-[11px] font-semibold text-rose-500 hover:bg-rose-500/10"
                    >
                      <Trash2 className="h-3 w-3" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>

                {/* Live Inline Text Editor */}
                <textarea
                  ref={editTextareaRef}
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
                  placeholder="Type or edit text here..."
                  className="w-full rounded-xl border border-zinc-300 bg-white p-2.5 text-sm font-medium text-zinc-950 focus:border-cyan-500 focus:outline-none dark:border-zinc-700 dark:bg-[#09090B] dark:text-zinc-100"
                />

                {/* Instant Font + Bold/Italic/Caps + Alignment Row */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <select
                    aria-label="Quick Font Family"
                    value={style.fontFamily}
                    onChange={(e) => updateStyle({ fontFamily: e.target.value })}
                    className="min-h-[34px] max-w-[155px] rounded-lg border border-zinc-300 bg-white px-2 py-1 text-xs font-medium dark:border-zinc-700 dark:bg-[#09090B]"
                  >
                    {BUILTIN_FONTS.map((f) => (
                      <option key={f} value={f}>{f}</option>
                    ))}
                    {customFonts.map((cf) => (
                      <option key={cf.id} value={cf.family}>{cf.name} (Installed)</option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => fontFileInputRef.current?.click()}
                    className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-2.5 py-1 text-[11px] font-semibold text-cyan-700 hover:bg-cyan-500/20 dark:text-cyan-300"
                  >
                    <Upload className="h-3 w-3" />
                    <span>+ Font</span>
                  </button>

                  <button
                    type="button"
                    aria-label="Toggle Bold"
                    onClick={() => updateStyle({ fontWeight: style.fontWeight >= 700 ? 400 : 800 })}
                    className={`flex h-[34px] w-[34px] items-center justify-center rounded-lg border ${
                      style.fontWeight >= 700
                        ? 'border-cyan-500 bg-cyan-500/20 text-cyan-700 dark:text-cyan-300'
                        : 'border-zinc-300 bg-white dark:border-zinc-700 dark:bg-[#09090B]'
                    }`}
                  >
                    <Bold className="h-3.5 w-3.5" />
                  </button>

                  <button
                    type="button"
                    aria-label="Toggle Italic"
                    onClick={() =>
                      updateStyle({ fontStyle: style.fontStyle === 'italic' ? 'normal' : 'italic' })
                    }
                    className={`flex h-[34px] w-[34px] items-center justify-center rounded-lg border ${
                      style.fontStyle === 'italic'
                        ? 'border-cyan-500 bg-cyan-500/20 text-cyan-700 dark:text-cyan-300'
                        : 'border-zinc-300 bg-white dark:border-zinc-700 dark:bg-[#09090B]'
                    }`}
                  >
                    <Italic className="h-3.5 w-3.5" />
                  </button>

                  <button
                    type="button"
                    aria-label="Toggle Uppercase"
                    onClick={() =>
                      updateStyle({
                        textTransform: style.textTransform === 'uppercase' ? 'none' : 'uppercase',
                      })
                    }
                    className={`flex h-[34px] items-center justify-center rounded-lg border px-2 text-[11px] font-bold ${
                      style.textTransform === 'uppercase'
                        ? 'border-cyan-500 bg-cyan-500/20 text-cyan-700 dark:text-cyan-300'
                        : 'border-zinc-300 bg-white dark:border-zinc-700 dark:bg-[#09090B]'
                    }`}
                  >
                    AA
                  </button>

                  <div className="flex items-center overflow-hidden rounded-lg border border-zinc-300 dark:border-zinc-700">
                    {(
                      [
                        { id: 'left', icon: AlignLeft },
                        { id: 'center', icon: AlignCenter },
                        { id: 'right', icon: AlignRight },
                      ] as const
                    ).map((al) => {
                      const AlIcon = al.icon;
                      return (
                        <button
                          key={al.id}
                          type="button"
                          aria-label={`Align ${al.id}`}
                          onClick={() => updateStyle({ alignment: al.id })}
                          className={`flex h-[32px] w-[30px] items-center justify-center ${
                            style.alignment === al.id
                              ? 'bg-cyan-500/20 text-cyan-700 dark:text-cyan-300'
                              : 'bg-white dark:bg-[#09090B]'
                          }`}
                        >
                          <AlIcon className="h-3.5 w-3.5" />
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Quick Color Swatches + Custom Color + Size */}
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
                          style.color.toUpperCase() === hex ? 'scale-110 border-cyan-400' : 'border-zinc-400/50'
                        }`}
                      />
                    ))}
                    <input
                      type="color"
                      aria-label="Custom Text Color"
                      value={style.color}
                      onChange={(e) => updateStyle({ color: e.target.value })}
                      className="h-6 w-7 cursor-pointer rounded border border-zinc-400/50 bg-transparent"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-semibold">Size {style.fontSize}</span>
                    <input
                      type="range"
                      aria-label="Quick Text Size"
                      min={14}
                      max={110}
                      value={style.fontSize}
                      onChange={(e) => updateStyle({ fontSize: Number(e.target.value) })}
                      className="w-24 accent-cyan-500"
                    />
                  </div>
                </div>

                {/* Quick Jump Actions */}
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSubTab('style')}
                    className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-zinc-300 bg-white px-3 py-1 font-semibold hover:border-cyan-500 dark:border-zinc-700 dark:bg-[#09090B]"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-cyan-500" />
                    <span>Box, Stroke & FX</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubTab('fonts')}
                    className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-zinc-300 bg-white px-3 py-1 font-semibold hover:border-cyan-500 dark:border-zinc-700 dark:bg-[#09090B]"
                  >
                    <Upload className="h-3.5 w-3.5 text-cyan-500" />
                    <span>Install Custom Font</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenTtsWithText(selectedTextClip.textContent || '')}
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border border-violet-500/40 bg-violet-500/10 px-3 py-1 font-semibold text-violet-700 dark:text-violet-300"
                  >
                    <Mic className="h-3.5 w-3.5" />
                    {t.textSuite.ttsDirect}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                <label className="block font-medium text-zinc-700 dark:text-zinc-300">
                  Type New Text
                  <textarea
                    rows={2}
                    aria-label="New text content"
                    value={newText}
                    onChange={(e) => setNewText(e.target.value)}
                    placeholder="Type your title or subtitle here..."
                    className="mt-1.5 w-full rounded-xl border border-zinc-300 bg-zinc-50 p-2.5 text-sm text-zinc-950 focus:border-cyan-500 focus:outline-none dark:border-zinc-700 dark:bg-[#09090B] dark:text-zinc-100"
                  />
                </label>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => addNewTextClip(newText || 'Main Title')}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-cyan-600 px-4 py-2 font-semibold text-white hover:bg-cyan-500 dark:bg-cyan-500 dark:text-zinc-950"
                  >
                    <Plus className="h-4 w-4" />
                    {t.textSuite.addText}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      addNewTextClip(
                        newText || 'Subtitle line',
                        { fontSize: 32, bgOpacity: 0.72, bgColor: '#09090B', strokeWidth: 0 },
                        0.28
                      )
                    }
                    className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-3.5 py-2 font-semibold text-cyan-700 dark:text-cyan-300"
                  >
                    <Plus className="h-4 w-4" />
                    <span>+ Subtitle</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubTab('fonts')}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-zinc-300 px-3.5 py-2 font-semibold text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
                  >
                    <Upload className="h-4 w-4 text-cyan-500" />
                    <span>Install Font</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenTtsWithText(newText || 'Hello from RStudio')}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-violet-500/40 bg-violet-500/10 px-4 py-2 font-semibold text-violet-700 hover:bg-violet-500/20 dark:text-violet-300"
                  >
                    <Mic className="h-4 w-4" />
                    {t.textSuite.ttsDirect}
                  </button>
                </div>
              </div>
            )}

            {/* Quick 1-tap Presets Row */}
            <div>
              <p className="mb-1.5 text-[11px] font-semibold text-zinc-500">Quick Add Preset Styles</p>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => addNewTextClip('Main Title', { fontSize: 48, fontWeight: 800 }, 0)}
                  className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-1 font-semibold hover:border-cyan-500 dark:border-zinc-800 dark:bg-[#09090B]"
                >
                  <Plus className="h-3.5 w-3.5 text-cyan-500" />
                  <span>+ Big Title</span>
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
                  className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-violet-500/40 bg-violet-500/10 px-3 py-1 font-semibold text-violet-700 dark:text-violet-300"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>+ Neon Tag</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {subTab === 'style' && (
          selectedTextClip ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {/* Typography, Spacing & Curve */}
              <div className="space-y-2 rounded-xl border border-zinc-200 p-2.5 dark:border-zinc-800">
                <div className="flex items-center justify-between gap-2">
                  <label className="font-semibold">Font Family</label>
                  <button
                    type="button"
                    onClick={() => fontFileInputRef.current?.click()}
                    className="inline-flex items-center gap-1 rounded-md bg-cyan-500/15 px-2 py-0.5 text-[10px] font-bold text-cyan-700 dark:text-cyan-300"
                  >
                    <Upload className="h-3 w-3" />
                    <span>+ Install Font</span>
                  </button>
                </div>
                <select
                  aria-label="Style Font Family"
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
                    min={14}
                    max={110}
                    value={style.fontSize}
                    onChange={(e) => updateStyle({ fontSize: Number(e.target.value) })}
                    className="w-28 accent-cyan-500"
                  />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span>Line Height ({style.lineHeight.toFixed(1)})</span>
                  <input
                    type="range"
                    min={0.9}
                    max={2.2}
                    step={0.1}
                    value={style.lineHeight}
                    onChange={(e) => updateStyle({ lineHeight: Number(e.target.value) })}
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

              {/* Colors, Stroke & Visual FX */}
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
                      max={10}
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
                <div className="flex items-center justify-between">
                  <span>Glow ({style.glowIntensity})</span>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      value={style.glowColor}
                      onChange={(e) => updateStyle({ glowColor: e.target.value })}
                      className="h-6 w-8 cursor-pointer rounded bg-transparent"
                    />
                    <input
                      type="range"
                      min={0}
                      max={32}
                      value={style.glowIntensity}
                      onChange={(e) => updateStyle({ glowIntensity: Number(e.target.value) })}
                      className="w-20 accent-violet-500"
                    />
                  </div>
                </div>
              </div>

              {/* Background Box, Corner Radius, Shadow & Blend */}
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
                  <span>Box Radius ({style.bgRadius}px)</span>
                  <input
                    type="range"
                    min={0}
                    max={32}
                    value={style.bgRadius}
                    onChange={(e) => updateStyle({ bgRadius: Number(e.target.value) })}
                    className="w-24 accent-cyan-500"
                  />
                </div>
                <div className="flex items-center justify-between">
                  <span>Shadow ({Math.round(style.shadowOpacity * 100)}%)</span>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={style.shadowOpacity}
                    onChange={(e) => updateStyle({ shadowOpacity: Number(e.target.value) })}
                    className="w-24 accent-cyan-500"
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

        {subTab === 'fonts' && (
          <div className="grid gap-4 sm:grid-cols-2">
            {/* Custom Font Installer */}
            <div className="space-y-2.5 rounded-xl border border-zinc-200 p-3 dark:border-zinc-800">
              <div>
                <p className="font-bold text-zinc-950 dark:text-zinc-100">Install Your Own Font</p>
                <p className="text-[11px] text-zinc-500">
                  Import .TTF, .OTF, .WOFF, or .WOFF2 font files offline from your device storage.
                </p>
              </div>
              <button
                type="button"
                onClick={() => fontFileInputRef.current?.click()}
                className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl bg-cyan-600 px-4 py-2 font-bold text-white shadow-sm hover:bg-cyan-500 dark:bg-cyan-500 dark:text-zinc-950"
              >
                <Upload className="h-4 w-4" />
                <span>Install Font (.TTF / .OTF / .WOFF)</span>
              </button>

              {fontStatus && (
                <p
                  className={`rounded-lg px-2.5 py-1.5 text-[11px] font-medium ${
                    fontStatus.kind === 'ok'
                      ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                      : 'bg-rose-500/15 text-rose-600 dark:text-rose-300'
                  }`}
                >
                  {fontStatus.msg}
                </p>
              )}

              <div className="space-y-1.5">
                {customFonts.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-zinc-300 p-2.5 text-[11px] text-zinc-500 dark:border-zinc-700">
                    No custom fonts installed yet. Tap the button above to install your favorite font.
                  </p>
                ) : (
                  customFonts.map((f) => {
                    const isApplied = selectedTextClip && style.fontFamily === f.family;
                    return (
                      <div
                        key={f.id}
                        className={`flex items-center justify-between gap-2 rounded-xl border p-2 ${
                          isApplied
                            ? 'border-cyan-500 bg-cyan-500/10'
                            : 'border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-[#09090B]'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-semibold text-zinc-900 dark:text-zinc-100">
                            {f.name}
                          </p>
                          <p
                            style={{ fontFamily: `"${f.family}", system-ui, sans-serif` }}
                            className="truncate text-sm text-zinc-600 dark:text-zinc-300"
                          >
                            Abc 123 · سڵاو · مرحبا
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              if (selectedTextClip) {
                                updateStyle({ fontFamily: f.family });
                                setFontStatus({ kind: 'ok', msg: `Applied "${f.name}" to text` });
                              } else {
                                addNewTextClip('Custom Font Text', { fontFamily: f.family });
                                setFontStatus({ kind: 'ok', msg: `Created text with "${f.name}"` });
                              }
                            }}
                            className="rounded-lg bg-cyan-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-cyan-500 dark:bg-cyan-500 dark:text-zinc-950"
                          >
                            {isApplied ? 'Active' : 'Apply'}
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete font ${f.name}`}
                            onClick={() => onDeleteCustomFont(f.id)}
                            className="flex h-7 w-7 items-center justify-center rounded-lg text-rose-500 hover:bg-rose-500/15"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Saved Presets */}
            <div className="space-y-2 rounded-xl border border-zinc-200 p-3 dark:border-zinc-800">
              <p className="font-semibold">{t.textSuite.presets}</p>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={presetName}
                  onChange={(e) => setPresetName(e.target.value)}
                  placeholder="Preset name..."
                  className="w-0 min-w-0 flex-1 rounded-lg border border-zinc-300 bg-zinc-50 px-2.5 py-1.5 dark:border-zinc-700 dark:bg-[#09090B]"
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
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-cyan-600 px-3 py-1.5 font-semibold text-white disabled:opacity-40"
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
      </div>
    </div>
  );
};
