import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  BookmarkPlus,
  Captions,
  Check,
  Copy,
  Italic,
  Languages,
  LayoutTemplate,
  Mic,
  Play,
  Plus,
  Sparkles,
  Trash2,
  Type,
  Upload,
  Wand2,
} from 'lucide-react';
import type {
  BlendMode,
  Clip,
  CustomFontAsset,
  CustomTextPreset,
  TextRevealMode,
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
import {
  TEXT_IN_ANIMATIONS,
  TEXT_LOOP_ANIMATIONS,
  TEXT_OUT_ANIMATIONS,
  TEXT_STYLE_CARDS,
  TEXT_TEMPLATES,
  type TextTemplatePreset,
} from '../engine/textCatalog';
import { GLITCH_COMBOS, type GlitchComboPreset } from '../engine/glitchTextEngine';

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
  onDuplicateClip?: (clipId: string) => void;
  onDeleteClip: (clipId: string) => void;
  onAddCustomFont: (font: CustomFontAsset) => void;
  onDeleteCustomFont: (fontId: string) => void;
  onSavePreset: (preset: CustomTextPreset) => void;
  onOpenTtsWithText: (text: string) => void;
  onPreviewClip?: (clip: Clip) => void;
  onShowToast?: (msg: string) => void;
}

const QUICK_SWATCHES = ['#FFFFFF', '#22D3EE', '#FDE047', '#F472B6', '#A78BFA', '#34D399', '#FB923C', '#09090B'];

const BUILTIN_FONTS = [
  'Plus Jakarta Sans',
  'Georgia',
  'Courier New',
  'Impact',
  'Trebuchet MS',
  'JetBrains Mono',
];

function getStylePreviewCss(effectId: TextVisualEffect, color = '#FFFFFF'): React.CSSProperties {
  switch (effectId) {
    case 'neon':
      return { color: '#E0F2FE', textShadow: '0 0 10px #06B6D4, 0 0 18px #22D3EE' };
    case 'neon-outline':
      return {
        color: 'transparent',
        WebkitTextStroke: '1.4px #22D3EE',
        textShadow: '0 0 10px rgba(34,211,238,0.85)',
      };
    case 'electric':
      return {
        color: '#E0F2FE',
        textShadow: '0 0 8px #38BDF8, -2px -1px 4px #7DD3FC, 2px 1px 6px #0284C7',
      };
    case 'holographic':
      return {
        backgroundImage: 'linear-gradient(110deg, #22D3EE, #A78BFA, #F472B6, #FDE047, #34D399)',
        WebkitBackgroundClip: 'text',
        color: 'transparent',
      };
    case 'led':
      return {
        color: '#FDE047',
        textShadow: '0 0 8px #F59E0B',
        letterSpacing: '0.12em',
      };
    case 'metallic-3d':
      return {
        backgroundImage: 'linear-gradient(180deg, #FFFFFF 0%, #94A3B8 55%, #F8FAFC 100%)',
        WebkitBackgroundClip: 'text',
        color: 'transparent',
        filter: 'drop-shadow(1px 2px 0px #1E293B)',
      };
    case 'glitch':
      return { color: '#FFFFFF', textShadow: '-2px 0 #06B6D4, 2px 0 #EC4899' };
    case 'vhs-static':
      return {
        color: '#F8FAFC',
        textShadow: '-1.5px 0 rgba(34,211,238,0.85), 1.5px 0 rgba(244,114,182,0.8), 0 0 8px rgba(255,255,255,0.45)',
        fontFamily: 'Courier New, monospace',
        letterSpacing: '0.08em',
      };
    case 'terminal-error':
      return {
        color: '#FEE2E2',
        textShadow: '-1.5px 0 #22D3EE, 1.5px 0 #EF4444, 0 0 10px rgba(239,68,68,0.85)',
        fontFamily: 'JetBrains Mono, monospace',
      };
    case 'cyber-prism':
      return {
        color: '#FFFFFF',
        textShadow: '-2.5px 0 #06B6D4, 2.5px 0 #EC4899, 0 -1.5px 0 #FDE047',
        letterSpacing: '0.06em',
      };
    case 'retro':
      return { color: '#FDE047', textShadow: '2px 2px 0 #D97706, 4px 4px 0 #78350F' };
    case 'outline-reveal':
      return { color: 'transparent', WebkitTextStroke: '1.3px #F4F4F5' };
    default:
      return { color };
  }
}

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
  onDuplicateClip,
  onDeleteClip,
  onAddCustomFont,
  onDeleteCustomFont,
  onSavePreset,
  onOpenTtsWithText,
  onPreviewClip,
  onShowToast,
}) => {
  const [subTab, setSubTab] = useState<
    'add' | 'templates' | 'style' | 'anim' | 'captions' | 'fonts'
  >('add');

  const [animSection, setAnimSection] = useState<'in' | 'out' | 'loop' | 'combos'>('in');
  const [templateCat, setTemplateCat] = useState<string>('All');
  const [newText, setNewText] = useState('');
  const [captionInput, setCaptionInput] = useState('');
  const [bilingualTarget, setBilingualTarget] = useState<'none' | 'ar' | 'ckb' | 'es' | 'fr' | 'tr'>('ar');
  const [presetName, setPresetName] = useState('');
  const [fontStatus, setFontStatus] = useState<{ kind: 'ok' | 'err'; msg: string } | null>(null);
  const fontFileInputRef = useRef<HTMLInputElement | null>(null);
  const editTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (selectedTextClip && subTab === 'add' && editTextareaRef.current) {
      editTextareaRef.current.focus();
    }
  }, [selectedTextClip?.id, subTab]);

  const style = selectedTextClip?.textStyle || createDefaultTextStyle();

  const templateCategories = useMemo(
    () => ['All', ...Array.from(new Set(TEXT_TEMPLATES.map((tpl) => tpl.category)))],
    []
  );

  const visibleTemplates = useMemo(
    () =>
      templateCat === 'All'
        ? TEXT_TEMPLATES
        : TEXT_TEMPLATES.filter((tpl) => tpl.category === templateCat),
    [templateCat]
  );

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
    inId?: string,
    inDur = 0.6,
    duration = 3.5,
    outId?: string,
    loopId?: string
  ) => {
    const clean = rawText.trim() || 'Tap to Edit Text';
    const baseAnim = createDefaultAnimation();
    const clip = createDefaultClip({
      trackId: 'track_text',
      type: 'text',
      name: clean.split('\n')[0].slice(0, 18),
      startTime: Number(playhead.toFixed(2)),
      duration,
      sourceDuration: Math.max(duration, 12),
      textContent: clean,
      transform: { x: 0, y: posY, scaleX: 1, scaleY: 1, rotation: 0, opacity: 1 },
      textStyle: { ...createDefaultTextStyle(), ...customStyle },
      animation: {
        ...baseAnim,
        inId: inId ?? baseAnim.inId,
        inDuration: inDur,
        outId: outId ?? baseAnim.outId,
        loopId: loopId ?? baseAnim.loopId,
      },
      captionsWords: buildWordTimings(clean, duration),
    });
    onAddClips([clip]);
    setNewText('');
    return clip;
  };

  const handleApplyTemplate = (tpl: TextTemplatePreset, mode: 'new' | 'apply-style') => {
    if (mode === 'apply-style' && selectedTextClip) {
      onUpdateClip(selectedTextClip.id, {
        textStyle: { ...createDefaultTextStyle(), ...tpl.style, templateId: tpl.id },
        transform: { ...selectedTextClip.transform, y: tpl.y ?? selectedTextClip.transform.y },
        animation: {
          ...selectedTextClip.animation,
          inId: tpl.inId ?? selectedTextClip.animation.inId,
          inDuration: tpl.inDuration ?? selectedTextClip.animation.inDuration,
          outId: tpl.outId ?? selectedTextClip.animation.outId,
          loopId: tpl.loopId ?? selectedTextClip.animation.loopId,
        },
      });
      onShowToast?.(`Applied "${tpl.name}" template to selected text`);
      return;
    }

    const created = addNewTextClip(
      tpl.sample,
      { ...tpl.style, templateId: tpl.id },
      tpl.y ?? 0,
      tpl.inId,
      tpl.inDuration ?? 0.6,
      tpl.duration ?? 3.5,
      tpl.outId,
      tpl.loopId
    );
    onShowToast?.(`Added "${tpl.name}" template`);
    if (created) {
      setSubTab('add');
    }
  };

  const handleApplyVisualEffect = (effectId: TextVisualEffect) => {
    const card = TEXT_STYLE_CARDS.find((c) => c.id === effectId);
    if (!card) return;
    if (selectedTextClip) {
      updateStyle(card.defaultPatch);
      onShowToast?.(`Style: ${card.name}`);
    } else {
      addNewTextClip(newText || card.name.toUpperCase(), card.defaultPatch);
      onShowToast?.(`Added text with ${card.name}`);
    }
  };

  const handleApplyAnimationOption = (
    animId: string | undefined,
    kind: 'in' | 'out' | 'loop'
  ) => {
    let target = selectedTextClip;
    if (!target) {
      target = addNewTextClip(newText || 'Animated Title', undefined, 0, kind === 'in' ? animId : undefined);
      setSubTab('anim');
      onShowToast?.('Added new text clip with animation');
      return;
    }
    const nextAnim = { ...target.animation };
    if (kind === 'in') nextAnim.inId = animId;
    else if (kind === 'out') nextAnim.outId = animId;
    else nextAnim.loopId = animId;

    const updatedClip = { ...target, animation: nextAnim };
    onUpdateClip(target.id, { animation: nextAnim });
    if (animId && onPreviewClip) {
      onPreviewClip(updatedClip);
    }
  };

  const handleApplyGlitchCombo = (combo: GlitchComboPreset) => {
    const duration = selectedTextClip?.duration ?? 4.0;
    const keyframes = combo.keyframesFactory(duration).map((kf) => ({ ...kf, id: uid('kf') }));
    if (!selectedTextClip) {
      const baseAnim = createDefaultAnimation();
      const created = createDefaultClip({
        trackId: 'track_text',
        type: 'text',
        name: combo.name.slice(0, 18),
        startTime: Number(playhead.toFixed(2)),
        duration,
        sourceDuration: Math.max(duration, 12),
        textContent: newText.trim() || combo.sample,
        transform: { x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 0, opacity: 1 },
        textStyle: { ...createDefaultTextStyle(), fontSize: 42, ...combo.stylePatch },
        animation: {
          ...baseAnim,
          inId: combo.inId,
          inDuration: combo.inDuration,
          outId: combo.outId,
          outDuration: combo.outDuration ?? baseAnim.outDuration,
          loopId: combo.loopId,
          loopSpeed: combo.loopSpeed ?? baseAnim.loopSpeed,
          comboId: combo.comboId,
        },
        keyframes,
        captionsWords: buildWordTimings(newText.trim() || combo.sample, duration),
      });
      onAddClips([created]);
      setNewText('');
      onShowToast?.(`Added Glitch Combo: ${combo.name}`);
      onPreviewClip?.(created);
      return;
    }

    const nextStyle = { ...style, ...combo.stylePatch };
    const nextAnim = {
      ...selectedTextClip.animation,
      inId: combo.inId,
      inDuration: combo.inDuration,
      outId: combo.outId ?? selectedTextClip.animation.outId,
      outDuration: combo.outDuration ?? selectedTextClip.animation.outDuration,
      loopId: combo.loopId,
      loopSpeed: combo.loopSpeed ?? selectedTextClip.animation.loopSpeed,
      comboId: combo.comboId,
    };
    const updatedClip: Clip = {
      ...selectedTextClip,
      textStyle: nextStyle,
      animation: nextAnim,
      keyframes,
    };
    onUpdateClip(selectedTextClip.id, {
      textStyle: nextStyle,
      animation: nextAnim,
      keyframes,
    });
    onShowToast?.(`Applied Glitch Combo: ${combo.name}`);
    onPreviewClip?.(updatedClip);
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
          bgOpacity: 0.68,
          wordHighlightColor: mode === 'lyrics' ? '#F472B6' : '#22D3EE',
          revealMode: mode === 'lyrics' ? 'lyrics' : 'normal',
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
    onShowToast?.(`Generated ${clips.length} offline ${mode}`);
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
    <div className="flex max-h-[46dvh] shrink-0 flex-col overflow-hidden border-t border-zinc-200 bg-white dark:border-zinc-800 dark:bg-[#141418]">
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
              { id: 'templates', label: `${t.textSuite.templates} (${TEXT_TEMPLATES.length})`, icon: LayoutTemplate },
              { id: 'style', label: t.textSuite.styling, icon: Sparkles },
              { id: 'anim', label: t.textSuite.animations, icon: Wand2 },
              { id: 'captions', label: t.textSuite.autoCaptions, icon: Captions },
              { id: 'fonts', label: 'Install Fonts', icon: Upload },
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

      {/* Quick Text Layer Switcher Bar */}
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
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-cyan-700 dark:text-cyan-300">
                    Editing: {selectedTextClip.name}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {onDuplicateClip && (
                      <button
                        type="button"
                        aria-label="Duplicate selected text"
                        onClick={() => onDuplicateClip(selectedTextClip.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-zinc-300 bg-white px-2 py-0.5 text-[11px] font-semibold text-zinc-700 hover:border-cyan-500 dark:border-zinc-700 dark:bg-[#09090B] dark:text-zinc-200"
                      >
                        <Copy className="h-3 w-3" />
                        <span>Duplicate</span>
                      </button>
                    )}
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
                <div className="grid gap-2 sm:grid-cols-3">
                  <textarea
                    ref={editTextareaRef}
                    rows={2}
                    aria-label="Edit selected text content"
                    value={selectedTextClip.textContent || ''}
                    onChange={(e) =>
                      onUpdateClip(selectedTextClip.id, {
                        textContent: e.target.value,
                        name: (e.target.value.split('\n')[0] || 'Text').slice(0, 18),
                        captionsWords: buildWordTimings(e.target.value, selectedTextClip.duration),
                      })
                    }
                    placeholder="Type or edit text here..."
                    className="w-full rounded-xl border border-zinc-300 bg-white p-2.5 text-sm font-medium text-zinc-950 focus:border-cyan-500 focus:outline-none sm:col-span-2 dark:border-zinc-700 dark:bg-[#09090B] dark:text-zinc-100"
                  />
                  <div className="flex flex-col justify-between gap-1.5">
                    <input
                      type="text"
                      aria-label="Secondary subline or info bar text"
                      value={style.bilingualText || ''}
                      onChange={(e) => updateStyle({ bilingualText: e.target.value || undefined })}
                      placeholder="Optional subline / Lower-Third subtitle..."
                      className="w-full rounded-xl border border-zinc-300 bg-white px-2.5 py-2 text-xs text-zinc-950 focus:border-cyan-500 focus:outline-none dark:border-zinc-700 dark:bg-[#09090B] dark:text-zinc-100"
                    />
                    <div className="flex items-center justify-between gap-1.5 text-[11px]">
                      <span className="text-zinc-500">Reveal Mode:</span>
                      <select
                        aria-label="Text Reveal Mode"
                        value={style.revealMode || 'normal'}
                        onChange={(e) => updateStyle({ revealMode: e.target.value as TextRevealMode })}
                        className="flex-1 rounded-lg border border-zinc-300 bg-white px-2 py-1 font-medium dark:border-zinc-700 dark:bg-[#09090B]"
                      >
                        <option value="normal">Standard</option>
                        <option value="word-by-word">Word-by-Word</option>
                        <option value="lyrics">Synced Lyrics</option>
                        <option value="credits">Scrolling Credits</option>
                      </select>
                    </div>
                  </div>
                </div>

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

                {/* Quick Color Swatches + Size + Duration + Placement */}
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
                  <div className="flex flex-wrap items-center gap-3 tabular-nums">
                    <label className="flex items-center gap-1.5">
                      <span className="text-[11px] font-semibold">Size {style.fontSize}</span>
                      <input
                        type="range"
                        aria-label="Quick Text Size"
                        min={14}
                        max={110}
                        value={style.fontSize}
                        onChange={(e) => updateStyle({ fontSize: Number(e.target.value) })}
                        className="w-20 accent-cyan-500"
                      />
                    </label>
                    <label className="flex items-center gap-1.5">
                      <span className="text-[11px] font-semibold">Dur {selectedTextClip.duration.toFixed(1)}s</span>
                      <input
                        type="range"
                        aria-label="Text Duration"
                        min={0.5}
                        max={20}
                        step={0.5}
                        value={selectedTextClip.duration}
                        onChange={(e) => {
                          const nextDur = Number(e.target.value);
                          onUpdateClip(selectedTextClip.id, {
                            duration: nextDur,
                            outPoint: nextDur,
                            captionsWords: buildWordTimings(selectedTextClip.textContent || '', nextDur),
                          });
                        }}
                        className="w-20 accent-violet-500"
                      />
                    </label>
                  </div>
                </div>

                {/* Quick Alignment Snap + Studio Tab Shortcuts */}
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <div className="flex flex-wrap gap-1">
                    {(
                      [
                        { label: 'Top', y: -0.32 },
                        { label: 'Center', y: 0 },
                        { label: 'Bottom', y: 0.28 },
                      ] as const
                    ).map((pos) => (
                      <button
                        key={pos.label}
                        type="button"
                        onClick={() =>
                          onUpdateClip(selectedTextClip.id, {
                            transform: { ...selectedTextClip.transform, x: 0, y: pos.y },
                          })
                        }
                        className="rounded-lg border border-zinc-200 bg-white px-2 py-1 text-[10px] font-semibold hover:border-cyan-500 dark:border-zinc-700 dark:bg-[#09090B]"
                      >
                        Snap {pos.label}
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => setSubTab('templates')}
                      className="inline-flex min-h-[32px] items-center gap-1 rounded-xl border border-zinc-300 bg-white px-2.5 py-1 font-semibold hover:border-cyan-500 dark:border-zinc-700 dark:bg-[#09090B]"
                    >
                      <LayoutTemplate className="h-3.5 w-3.5 text-cyan-500" />
                      <span>Templates</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSubTab('style')}
                      className="inline-flex min-h-[32px] items-center gap-1 rounded-xl border border-zinc-300 bg-white px-2.5 py-1 font-semibold hover:border-cyan-500 dark:border-zinc-700 dark:bg-[#09090B]"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-cyan-500" />
                      <span>FX & Style</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSubTab('anim')}
                      className="inline-flex min-h-[32px] items-center gap-1 rounded-xl border border-zinc-300 bg-white px-2.5 py-1 font-semibold hover:border-cyan-500 dark:border-zinc-700 dark:bg-[#09090B]"
                    >
                      <Wand2 className="h-3.5 w-3.5 text-violet-500" />
                      <span>Animate</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenTtsWithText(selectedTextClip.textContent || '')}
                      className="inline-flex min-h-[32px] items-center gap-1 rounded-xl border border-violet-500/40 bg-violet-500/10 px-2.5 py-1 font-semibold text-violet-700 dark:text-violet-300"
                    >
                      <Mic className="h-3.5 w-3.5" />
                      <span>{t.textSuite.ttsDirect}</span>
                    </button>
                  </div>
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
                    placeholder="Type your title, lyrics, or subtitle here..."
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
                    onClick={() => setSubTab('templates')}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-zinc-300 px-3.5 py-2 font-semibold text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
                  >
                    <LayoutTemplate className="h-4 w-4 text-cyan-500" />
                    <span>{TEXT_TEMPLATES.length} Templates</span>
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
          </div>
        )}

        {subTab === 'templates' && (
          <div className="space-y-3">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {templateCategories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setTemplateCat(cat)}
                  className={`min-h-[30px] shrink-0 rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
                    templateCat === cat
                      ? 'border-cyan-500 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                      : 'border-zinc-200 text-zinc-600 dark:border-zinc-800 dark:text-zinc-400'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {visibleTemplates.map((tpl) => {
                const eff = tpl.style.visualEffect || 'none';
                const previewStyle = getStylePreviewCss(eff, tpl.style.color || '#FFFFFF');
                const isSelectedTpl = selectedTextClip?.textStyle?.templateId === tpl.id;
                return (
                  <div
                    key={tpl.id}
                    className={`flex flex-col justify-between rounded-xl border p-2.5 transition-colors ${
                      isSelectedTpl
                        ? 'border-cyan-500 bg-cyan-500/10'
                        : 'border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-[#09090B]'
                    }`}
                  >
                    <div>
                      <div className="mb-2 flex h-12 items-center justify-center overflow-hidden rounded-lg bg-zinc-950 px-2 text-center">
                        <span
                          style={{
                            ...previewStyle,
                            fontFamily: tpl.style.fontFamily || 'inherit',
                            fontStyle: tpl.style.fontStyle || 'normal',
                            letterSpacing: tpl.style.letterSpacing ? `${Math.min(3, tpl.style.letterSpacing)}px` : undefined,
                          }}
                          className="truncate text-xs font-extrabold"
                        >
                          {tpl.sample.split('\n')[0]}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-zinc-950 dark:text-zinc-100">
                          {tpl.name}
                        </span>
                        <span className="text-[10px] font-semibold text-cyan-600 dark:text-cyan-400">
                          {tpl.category}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-zinc-600 dark:text-zinc-400">
                        {tpl.description}
                      </p>
                    </div>

                    <div className="mt-2 flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleApplyTemplate(tpl, 'new')}
                        className="flex-1 rounded-lg bg-cyan-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-cyan-500 dark:bg-cyan-500 dark:text-zinc-950"
                      >
                        + Add Template
                      </button>
                      {selectedTextClip && (
                        <button
                          type="button"
                          onClick={() => handleApplyTemplate(tpl, 'apply-style')}
                          className="rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-zinc-700 hover:border-cyan-500 dark:border-zinc-700 dark:bg-[#141418] dark:text-zinc-200"
                        >
                          Apply Style
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {subTab === 'style' && (
          <div className="space-y-3">
            {/* Visual Effects Style Gallery (includes Neon Outline, Electric Text, Holographic, LED Text) */}
            <div>
              <p className="mb-2 text-[11px] font-bold text-zinc-700 dark:text-zinc-300">
                Text Visual Styles
              </p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                {TEXT_STYLE_CARDS.map((card) => {
                  const isActive = selectedTextClip ? style.visualEffect === card.id : false;
                  return (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => handleApplyVisualEffect(card.id)}
                      className={`flex flex-col items-start justify-between rounded-xl border p-2 text-left transition-colors ${
                        isActive
                          ? 'border-cyan-500 bg-cyan-500/15'
                          : 'border-zinc-200 bg-zinc-50 hover:border-cyan-400 dark:border-zinc-800 dark:bg-[#09090B]'
                      }`}
                    >
                      <div className="mb-1.5 flex h-9 w-full items-center justify-center rounded-lg bg-zinc-950 px-1.5">
                        <span
                          style={getStylePreviewCss(card.id)}
                          className="text-sm font-black tracking-wide"
                        >
                          {card.id === 'led' ? 'LED 88' : 'STYLE'}
                        </span>
                      </div>
                      <span className="text-[11px] font-bold text-zinc-950 dark:text-zinc-100">
                        {card.name}
                      </span>
                      <span className="line-clamp-1 text-[10px] text-zinc-500">
                        {card.subtitle}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {selectedTextClip ? (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {/* Typography, Spacing & Curve */}
                <div className="space-y-2 rounded-xl border border-zinc-200 p-2.5 dark:border-zinc-800">
                  <div className="flex items-center justify-between gap-2">
                    <label className="font-semibold">Typography & Arc</label>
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
                    <span>Spacing ({style.letterSpacing}px)</span>
                    <input
                      type="range"
                      min={-4}
                      max={20}
                      step={0.5}
                      value={style.letterSpacing}
                      onChange={(e) => updateStyle({ letterSpacing: Number(e.target.value) })}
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

                {/* Colors, Stroke & Glow */}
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
                        max={36}
                        value={style.glowIntensity}
                        onChange={(e) => updateStyle({ glowIntensity: Number(e.target.value) })}
                        className="w-20 accent-violet-500"
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Opacity ({Math.round(selectedTextClip.transform.opacity * 100)}%)</span>
                    <input
                      type="range"
                      min={0.1}
                      max={1}
                      step={0.05}
                      value={selectedTextClip.transform.opacity}
                      onChange={(e) =>
                        onUpdateClip(selectedTextClip.id, {
                          transform: { ...selectedTextClip.transform, opacity: Number(e.target.value) },
                        })
                      }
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

                {/* Background Box & Detailed Shadow Controls */}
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
                    <div className="flex items-center gap-1.5">
                      <input
                        type="color"
                        value={style.shadowColor}
                        onChange={(e) => updateStyle({ shadowColor: e.target.value })}
                        className="h-6 w-8 cursor-pointer rounded bg-transparent"
                      />
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        value={style.shadowOpacity}
                        onChange={(e) => updateStyle({ shadowOpacity: Number(e.target.value) })}
                        className="w-20 accent-cyan-500"
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Shadow Blur ({style.shadowBlur}px)</span>
                    <input
                      type="range"
                      min={0}
                      max={30}
                      value={style.shadowBlur}
                      onChange={(e) => updateStyle({ shadowBlur: Number(e.target.value) })}
                      className="w-24 accent-cyan-500"
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Shadow Angle ({style.shadowAngle}°)</span>
                    <input
                      type="range"
                      min={0}
                      max={360}
                      step={5}
                      value={style.shadowAngle}
                      onChange={(e) => updateStyle({ shadowAngle: Number(e.target.value) })}
                      className="w-24 accent-cyan-500"
                    />
                  </div>
                </div>
              </div>
            ) : (
              <p className="rounded-xl border border-dashed border-zinc-300 p-3 text-center text-zinc-500 dark:border-zinc-700">
                Tap any style card above to create a styled text clip immediately, or select an existing text layer.
              </p>
            )}
          </div>
        )}

        {subTab === 'anim' && (
          <div className="space-y-3">
            {/* Segmented In / Out / Loop + Replay + Duration */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex max-w-full items-center gap-1 overflow-x-auto rounded-xl border border-zinc-200 bg-zinc-50 p-1 no-scrollbar dark:border-zinc-800 dark:bg-[#09090B]">
                {(
                  [
                    { id: 'in', label: 'In Animations' },
                    { id: 'out', label: 'Out Animations' },
                    { id: 'loop', label: 'Loop Motion' },
                    { id: 'combos', label: 'Glitch Combos' },
                  ] as const
                ).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setAnimSection(s.id)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                      animSection === s.id
                        ? 'bg-cyan-600 text-white dark:bg-cyan-500 dark:text-zinc-950'
                        : 'text-zinc-600 dark:text-zinc-400'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>

              {selectedTextClip && (
                <div className="flex items-center gap-2">
                  {animSection !== 'loop' && animSection !== 'combos' && (
                    <label className="flex items-center gap-2 tabular-nums">
                      <span className="text-[11px] font-semibold">
                        Dur (
                        {(animSection === 'in'
                          ? selectedTextClip.animation.inDuration
                          : selectedTextClip.animation.outDuration
                        ).toFixed(2)}
                        s)
                      </span>
                      <input
                        type="range"
                        min={0.2}
                        max={2.5}
                        step={0.05}
                        value={
                          animSection === 'in'
                            ? selectedTextClip.animation.inDuration
                            : selectedTextClip.animation.outDuration
                        }
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          onUpdateClip(selectedTextClip.id, {
                            animation: {
                              ...selectedTextClip.animation,
                              ...(animSection === 'in' ? { inDuration: val } : { outDuration: val }),
                            },
                          });
                        }}
                        className="w-24 accent-cyan-500"
                      />
                    </label>
                  )}
                  {onPreviewClip && (
                    <button
                      type="button"
                      onClick={() => onPreviewClip(selectedTextClip)}
                      className="inline-flex min-h-[32px] items-center gap-1 rounded-lg bg-cyan-600 px-2.5 py-1 text-[11px] font-bold text-white dark:bg-cyan-500 dark:text-zinc-950"
                    >
                      <Play className="h-3 w-3" />
                      <span>Replay</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            {animSection === 'combos' ? (
              <div className="space-y-2.5">
                <p className="text-[11px] text-zinc-600 dark:text-zinc-400">
                  One-tap creative glitch stacks combining effects, styles, In/Out/Loop motion, and keyframes together.
                </p>
                <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {GLITCH_COMBOS.map((combo) => (
                    <div
                      key={combo.id}
                      className="flex flex-col justify-between rounded-xl border border-zinc-200 bg-zinc-50 p-2.5 dark:border-zinc-800 dark:bg-[#09090B]"
                    >
                      <div>
                        <div className="mb-2 flex h-11 items-center justify-center overflow-hidden rounded-lg bg-zinc-950 px-2">
                          <span
                            style={getStylePreviewCss(combo.stylePatch.visualEffect || 'glitch')}
                            className="truncate text-xs font-black"
                          >
                            {combo.sample}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-zinc-950 dark:text-zinc-100">
                            {combo.name}
                          </span>
                          <span className="text-[10px] font-semibold text-cyan-600 dark:text-cyan-400">
                            {combo.tag}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-zinc-600 dark:text-zinc-400">
                          {combo.description}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleApplyGlitchCombo(combo)}
                        className="mt-2 inline-flex min-h-[34px] w-full items-center justify-center gap-1.5 rounded-lg bg-cyan-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-cyan-500 dark:bg-cyan-500 dark:text-zinc-950"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>{selectedTextClip ? 'Apply Glitch Combo' : '+ Add Glitch Combo'}</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                <button
                  type="button"
                  onClick={() => handleApplyAnimationOption(undefined, animSection)}
                  className={`flex min-h-[46px] flex-col items-start justify-center rounded-xl border px-3 py-1.5 text-left ${
                    selectedTextClip &&
                    ((animSection === 'in' && !selectedTextClip.animation.inId) ||
                      (animSection === 'out' && !selectedTextClip.animation.outId) ||
                      (animSection === 'loop' && !selectedTextClip.animation.loopId))
                      ? 'border-cyan-500 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                      : 'border-zinc-200 dark:border-zinc-800'
                  }`}
                >
                  <span className="font-bold">None</span>
                  <span className="text-[10px] text-zinc-500">Clear {animSection} animation</span>
                </button>

                {(animSection === 'in'
                  ? TEXT_IN_ANIMATIONS
                  : animSection === 'out'
                    ? TEXT_OUT_ANIMATIONS
                    : TEXT_LOOP_ANIMATIONS
                ).map((opt) => {
                  const currentId =
                    animSection === 'in'
                      ? selectedTextClip?.animation.inId
                      : animSection === 'out'
                        ? selectedTextClip?.animation.outId
                        : selectedTextClip?.animation.loopId;
                  const isActive = currentId === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleApplyAnimationOption(opt.id, animSection)}
                      className={`flex min-h-[46px] flex-col items-start justify-center rounded-xl border px-3 py-1.5 text-left transition-colors ${
                        isActive
                          ? 'border-cyan-500 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                          : 'border-zinc-200 bg-zinc-50 hover:border-cyan-400 dark:border-zinc-800 dark:bg-[#09090B]'
                      }`}
                    >
                      <span className="font-bold">{opt.name}</span>
                      <span className="line-clamp-1 text-[10px] text-zinc-500">{opt.subtitle}</span>
                    </button>
                  );
                })}
              </div>
            )}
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
      </div>
    </div>
  );
};
