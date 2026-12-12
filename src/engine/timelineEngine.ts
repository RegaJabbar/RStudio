import type {
  AspectRatio,
  Clip,
  ClipAnimationConfig,
  ClipTransform,
  ColorAdjustments,
  EasingType,
  FpsOption,
  Keyframe,
  Project,
  ResolutionPreset,
  SpeedConfig,
  TextStyleConfig,
  Track,
  WordTiming,
} from '../models/types';

export function uid(prefix = 'id'): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}_${Date.now().toString(36).slice(-4)}`;
}

export function createDefaultTracks(): Track[] {
  return [
    { id: 'track_effect', type: 'effect', label: 'Effects', muted: false, locked: false, order: 0 },
    { id: 'track_sticker', type: 'sticker', label: 'Stickers', muted: false, locked: false, order: 1 },
    { id: 'track_text', type: 'text', label: 'Text & Captions', muted: false, locked: false, order: 2 },
    { id: 'track_overlay', type: 'overlay', label: 'Overlay (PiP)', muted: false, locked: false, order: 3 },
    { id: 'track_video', type: 'video', label: 'Main Video', muted: false, locked: false, order: 4 },
    { id: 'track_audio', type: 'audio', label: 'Audio & AI Voice', muted: false, locked: false, order: 5 },
  ];
}

export function createDefaultAdjustments(): ColorAdjustments {
  return {
    brightness: 0,
    contrast: 0,
    saturation: 0,
    exposure: 0,
    highlights: 0,
    shadows: 0,
    temperature: 0,
    hue: 0,
    vignette: 0,
    sharpen: 0,
  };
}

export function createDefaultAnimation(): ClipAnimationConfig {
  return {
    inId: undefined,
    inDuration: 0.6,
    outId: undefined,
    outDuration: 0.6,
    comboId: undefined,
    comboDuration: 1.5,
    loopId: undefined,
    loopSpeed: 1,
    cameraId: undefined,
    cameraIntensity: 0.6,
    aiMotionId: undefined,
    aiMotionIntensity: 0.5,
  };
}

export function createDefaultSpeed(): SpeedConfig {
  return {
    rate: 1,
    curvePreset: 'none',
    curvePoints: [
      { t: 0, speed: 1 },
      { t: 0.25, speed: 1 },
      { t: 0.5, speed: 1 },
      { t: 0.75, speed: 1 },
      { t: 1, speed: 1 },
    ],
  };
}

export function createDefaultTextStyle(): TextStyleConfig {
  return {
    fontFamily: 'Plus Jakarta Sans',
    fontWeight: 700,
    fontStyle: 'normal',
    textTransform: 'none',
    fontSize: 44,
    lineHeight: 1.2,
    letterSpacing: 0,
    color: '#FFFFFF',
    strokeWidth: 2,
    strokeColor: '#000000',
    bgColor: '#09090B',
    bgOpacity: 0,
    bgPadding: 14,
    bgRadius: 10,
    shadowOpacity: 0.65,
    shadowBlur: 12,
    shadowAngle: 135,
    shadowOffset: 4,
    shadowColor: '#000000',
    glowIntensity: 0,
    glowColor: '#06B6D4',
    curveRadius: 0,
    alignment: 'center',
    visualEffect: 'none',
    wordHighlightColor: '#22D3EE',
  };
}

export function createDefaultClip(partial: Partial<Clip> & { trackId: string; type: Clip['type']; name: string }): Clip {
  const duration = partial.duration ?? 4;
  return {
    id: partial.id ?? uid('clip'),
    trackId: partial.trackId,
    type: partial.type,
    name: partial.name,
    startTime: partial.startTime ?? 0,
    duration,
    inPoint: partial.inPoint ?? 0,
    outPoint: partial.outPoint ?? duration,
    sourceDuration: partial.sourceDuration ?? Math.max(duration, 12),
    mediaId: partial.mediaId,
    syntheticKind: partial.syntheticKind,
    accentColor: partial.accentColor,
    transform: partial.transform ?? {
      x: 0,
      y: 0,
      scaleX: 1,
      scaleY: 1,
      rotation: 0,
      opacity: 1,
    },
    blendMode: partial.blendMode ?? 'normal',
    volume: partial.volume ?? 1,
    fadeIn: partial.fadeIn ?? 0,
    fadeOut: partial.fadeOut ?? 0,
    muted: partial.muted ?? false,
    voiceEnhance: partial.voiceEnhance ?? false,
    noiseReduce: partial.noiseReduce ?? false,
    voiceChanger: partial.voiceChanger ?? 'none',
    filterId: partial.filterId ?? 'none',
    filterIntensity: partial.filterIntensity ?? 1,
    adjust: partial.adjust ?? createDefaultAdjustments(),
    cutout: partial.cutout ?? {
      enabled: false,
      mode: 'smart',
      chromaColor: '#00FF00',
      tolerance: 32,
      edgeFeather: 4,
    },
    motionBlur: partial.motionBlur ?? 0,
    stabilize: partial.stabilize ?? 0,
    speed: partial.speed ?? createDefaultSpeed(),
    animation: partial.animation ?? createDefaultAnimation(),
    keyframes: partial.keyframes ?? [],
    textContent: partial.textContent,
    textStyle: partial.textStyle,
    stickerKind: partial.stickerKind,
    effectKind: partial.effectKind,
    beatMarkers: partial.beatMarkers,
    captionsWords: partial.captionsWords,
    ttsMeta: partial.ttsMeta,
  };
}

export function calculateProjectDuration(clips: Clip[]): number {
  if (clips.length === 0) return 5;
  const maxEnd = clips.reduce((max, c) => Math.max(max, c.startTime + c.duration), 0);
  return Math.max(2, Number(maxEnd.toFixed(2)));
}

export function createBlankProject(
  title: string,
  aspectRatio: AspectRatio = '9:16',
  resolution: ResolutionPreset = '1080p',
  fps: FpsOption = 30
): Project {
  const now = Date.now();
  return {
    id: uid('proj'),
    title: title.trim() || 'Untitled Studio Edit',
    createdAt: now,
    updatedAt: now,
    aspectRatio,
    resolution,
    fps,
    backgroundColor: '#09090B',
    backgroundBlur: 0,
    tracks: createDefaultTracks(),
    clips: [],
    customFontNames: [],
  };
}

export function createSeedProjects(): Project[] {
  const now = Date.now();
  const tracks1 = createDefaultTracks();
  const seedWave = Array.from({ length: 64 }, (_, i) =>
    Number((0.25 + 0.65 * Math.abs(Math.sin(i * 0.45) * Math.cos(i * 0.19))).toFixed(2))
  );
  const beatMarkers = detectBeatMarkers(seedWave, 10);

  const proj1: Project = {
    id: 'proj_seed_reel',
    title: 'Cyber Drift Reel',
    createdAt: now - 3600_000,
    updatedAt: now - 120_000,
    aspectRatio: '9:16',
    resolution: '1080p',
    fps: 60,
    backgroundColor: '#09090B',
    backgroundBlur: 0,
    tracks: tracks1,
    customFontNames: [],
    clips: [
      createDefaultClip({
        id: 'clip_v1',
        trackId: 'track_video',
        type: 'video',
        name: 'Neon Skyline Run',
        startTime: 0,
        duration: 5.0,
        inPoint: 0,
        outPoint: 5.0,
        sourceDuration: 10,
        syntheticKind: 'neon-city',
        accentColor: '#06B6D4',
        animation: {
          ...createDefaultAnimation(),
          inId: 'in-mini-zoom',
          inDuration: 0.7,
          cameraId: 'cam-dolly-in',
          cameraIntensity: 0.55,
        },
        filterId: 'cyber-teal',
      }),
      createDefaultClip({
        id: 'clip_v2',
        trackId: 'track_video',
        type: 'video',
        name: 'Sunset Horizon Cut',
        startTime: 5.0,
        duration: 5.0,
        inPoint: 0,
        outPoint: 5.0,
        sourceDuration: 12,
        syntheticKind: 'mountain-sunset',
        accentColor: '#8B5CF6',
        animation: {
          ...createDefaultAnimation(),
          comboId: 'combo-pendulum-zoom',
          comboDuration: 1.4,
        },
        filterId: 'cinematic-warm',
      }),
      createDefaultClip({
        id: 'clip_t1',
        trackId: 'track_text',
        type: 'text',
        name: 'Title Hook',
        startTime: 0.3,
        duration: 4.0,
        inPoint: 0,
        outPoint: 4.0,
        sourceDuration: 8,
        textContent: 'OFFLINE STUDIO 60FPS',
        transform: { x: 0, y: -0.25, scaleX: 1, scaleY: 1, rotation: 0, opacity: 1 },
        textStyle: {
          ...createDefaultTextStyle(),
          fontSize: 42,
          visualEffect: 'neon',
          glowIntensity: 18,
          glowColor: '#06B6D4',
          bgOpacity: 0.55,
          bgColor: '#09090B',
        },
        animation: {
          ...createDefaultAnimation(),
          inId: 'txt-pop-bounce',
          inDuration: 0.5,
          outId: 'txt-fade-out',
          outDuration: 0.4,
        },
        captionsWords: buildWordTimings('OFFLINE STUDIO 60FPS', 4.0),
      }),
      createDefaultClip({
        id: 'clip_s1',
        trackId: 'track_sticker',
        type: 'sticker',
        name: 'HUD Frame',
        startTime: 0.5,
        duration: 4.5,
        inPoint: 0,
        outPoint: 4.5,
        sourceDuration: 10,
        stickerKind: 'hud-reticle',
        transform: { x: 0, y: 0.22, scaleX: 0.9, scaleY: 0.9, rotation: 0, opacity: 0.92 },
      }),
      createDefaultClip({
        id: 'clip_a1',
        trackId: 'track_audio',
        type: 'audio',
        name: 'Synth Pulse Beat',
        startTime: 0,
        duration: 10,
        inPoint: 0,
        outPoint: 10,
        sourceDuration: 15,
        beatMarkers,
        volume: 0.85,
        fadeIn: 0.4,
        fadeOut: 0.6,
      }),
    ],
  };

  const proj2: Project = {
    id: 'proj_seed_doc',
    title: 'Product Macro Showcase',
    createdAt: now - 86400_000,
    updatedAt: now - 7200_000,
    aspectRatio: '16:9',
    resolution: '4K',
    fps: 24,
    backgroundColor: '#09090B',
    backgroundBlur: 0,
    tracks: createDefaultTracks(),
    customFontNames: [],
    clips: [
      createDefaultClip({
        id: 'clip_doc_v1',
        trackId: 'track_video',
        type: 'photo',
        name: 'Studio Product Frame',
        startTime: 0,
        duration: 6.0,
        inPoint: 0,
        outPoint: 6.0,
        sourceDuration: 10,
        syntheticKind: 'product-showcase',
        accentColor: '#38BDF8',
        animation: {
          ...createDefaultAnimation(),
          cameraId: 'cam-ken-burns',
          cameraIntensity: 0.7,
        },
      }),
      createDefaultClip({
        id: 'clip_doc_t1',
        trackId: 'track_text',
        type: 'text',
        name: 'Lower Third Spec',
        startTime: 0.8,
        duration: 4.4,
        inPoint: 0,
        outPoint: 4.4,
        sourceDuration: 8,
        textContent: 'PRECISION OPTICS · 4K24',
        transform: { x: -0.1, y: 0.3, scaleX: 1, scaleY: 1, rotation: 0, opacity: 1 },
        textStyle: {
          ...createDefaultTextStyle(),
          fontSize: 34,
          bgOpacity: 0.78,
          bgColor: '#141418',
          strokeWidth: 0,
          templateId: 'tpl-lower-third',
        },
        animation: {
          ...createDefaultAnimation(),
          inId: 'txt-slide-reveal',
          inDuration: 0.6,
        },
      }),
    ],
  };

  return [proj1, proj2];
}

export function buildWordTimings(text: string, duration: number): WordTiming[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const step = duration / words.length;
  return words.map((word, idx) => ({
    word,
    start: Number((idx * step).toFixed(3)),
    end: Number(((idx + 1) * step).toFixed(3)),
  }));
}

export function splitClipAtTime(project: Project, clipId: string, splitTime: number): Project {
  const idx = project.clips.findIndex((c) => c.id === clipId);
  if (idx === -1) return project;
  const clip = project.clips[idx];
  const minSegment = 0.2;
  if (splitTime <= clip.startTime + minSegment || splitTime >= clip.startTime + clip.duration - minSegment) {
    return project;
  }

  const leftDur = Number((splitTime - clip.startTime).toFixed(3));
  const rightDur = Number((clip.duration - leftDur).toFixed(3));
  const splitOffsetSource = leftDur * clip.speed.rate;

  const leftClip: Clip = {
    ...clip,
    duration: leftDur,
    outPoint: Number((clip.inPoint + splitOffsetSource).toFixed(3)),
    keyframes: clip.keyframes.filter((k) => k.timeOffset <= leftDur),
  };

  const rightClip: Clip = {
    ...clip,
    id: uid('clip'),
    name: `${clip.name} (2)`,
    startTime: Number(splitTime.toFixed(3)),
    duration: rightDur,
    inPoint: Number((clip.inPoint + splitOffsetSource).toFixed(3)),
    transitionIn: undefined,
    keyframes: clip.keyframes
      .filter((k) => k.timeOffset > leftDur)
      .map((k) => ({ ...k, id: uid('kf'), timeOffset: Number((k.timeOffset - leftDur).toFixed(3)) })),
  };

  const nextClips = [...project.clips];
  nextClips.splice(idx, 1, leftClip, rightClip);
  return { ...project, clips: nextClips, updatedAt: Date.now() };
}

export function trimClipEdges(
  project: Project,
  clipId: string,
  newStartTime: number,
  newDuration: number
): Project {
  const safeDuration = Math.max(0.25, Number(newDuration.toFixed(3)));
  const safeStart = Math.max(0, Number(newStartTime.toFixed(3)));
  return {
    ...project,
    updatedAt: Date.now(),
    clips: project.clips.map((c) => {
      if (c.id !== clipId) return c;
      const deltaStart = safeStart - c.startTime;
      const nextIn = Math.max(0, Number((c.inPoint + deltaStart * c.speed.rate).toFixed(3)));
      const nextOut = Number((nextIn + safeDuration * c.speed.rate).toFixed(3));
      return {
        ...c,
        startTime: safeStart,
        duration: safeDuration,
        inPoint: nextIn,
        outPoint: nextOut,
      };
    }),
  };
}

export function moveClip(
  project: Project,
  clipId: string,
  newStartTime: number,
  newTrackId?: string
): Project {
  const safeStart = Math.max(0, Number(newStartTime.toFixed(3)));
  return {
    ...project,
    updatedAt: Date.now(),
    clips: project.clips.map((c) =>
      c.id === clipId
        ? {
            ...c,
            startTime: safeStart,
            trackId: newTrackId ?? c.trackId,
          }
        : c
    ),
  };
}

export function deleteClip(project: Project, clipId: string): Project {
  return {
    ...project,
    updatedAt: Date.now(),
    clips: project.clips.filter((c) => c.id !== clipId),
  };
}

export function duplicateClip(project: Project, clipId: string): { project: Project; newClipId: string | null } {
  const src = project.clips.find((c) => c.id === clipId);
  if (!src) return { project, newClipId: null };
  const newId = uid('clip');
  const offsetStart = Number((src.startTime + Math.min(0.4, src.duration * 0.25)).toFixed(2));
  const copy: Clip = {
    ...src,
    id: newId,
    name: `${src.name} (Copy)`,
    startTime: offsetStart,
    transform: {
      ...src.transform,
      x: src.type === 'text' || src.type === 'sticker' || src.type === 'overlay' ? Number((src.transform.x + 0.05).toFixed(3)) : src.transform.x,
      y: src.type === 'text' || src.type === 'sticker' || src.type === 'overlay' ? Number((src.transform.y + 0.05).toFixed(3)) : src.transform.y,
    },
    keyframes: src.keyframes.map((k) => ({ ...k, id: uid('kf') })),
    textStyle: src.textStyle ? { ...src.textStyle } : undefined,
    adjust: { ...src.adjust },
    cutout: { ...src.cutout },
    speed: { ...src.speed, curvePoints: [...src.speed.curvePoints] },
    animation: { ...src.animation },
    transitionIn: undefined,
  };
  return {
    newClipId: newId,
    project: {
      ...project,
      updatedAt: Date.now(),
      clips: [...project.clips, copy],
    },
  };
}

export interface VisualHitBox {
  clipId: string;
  cx: number; // normalized -0.5..0.5 relative to canvas center
  cy: number; // normalized -0.5..0.5 relative to canvas center
  halfW: number; // normalized 0..1
  halfH: number; // normalized 0..1
  rotRad?: number;
}

/**
 * Picks the topmost active visual clip under normalized pointer coordinates (nx, ny in -0.5..0.5).
 * Topmost layers (lowest track.order: effect -> sticker -> text -> overlay -> video) are tested first!
 */
export function hitTestVisualClipAtPoint(
  project: Project,
  playhead: number,
  nx: number,
  ny: number,
  renderedBoxes?: Map<string, VisualHitBox>
): Clip | null {
  const trackOrderMap = new Map<string, number>();
  project.tracks.forEach((tr) => trackOrderMap.set(tr.id, tr.order));

  const layerPriority = (clip: Clip): number => {
    if (clip.type === 'effect') return 1000 + (trackOrderMap.get(clip.trackId) ?? 0);
    return trackOrderMap.get(clip.trackId) ?? 99;
  };

  const activeTopDown = project.clips
    .filter((c) => {
      if (c.type === 'audio') return false;
      const tr = project.tracks.find((t) => t.id === c.trackId);
      if (tr?.muted) return false;
      return playhead >= c.startTime && playhead <= c.startTime + c.duration;
    })
    .sort((a, b) => layerPriority(a) - layerPriority(b));

  if (activeTopDown.length === 0) return null;

  for (const clip of activeTopDown) {
    const box = renderedBoxes?.get(clip.id);
    if (box) {
      // Transform point into clip's local unrotated space for accurate hit testing
      const dx = nx - box.cx;
      const dy = ny - box.cy;
      const cos = Math.cos(-(box.rotRad || 0));
      const sin = Math.sin(-(box.rotRad || 0));
      const lx = dx * cos - dy * sin;
      const ly = dx * sin + dy * cos;
      const pad = clip.type === 'text' || clip.type === 'sticker' ? 0.04 : 0.01;
      if (Math.abs(lx) <= box.halfW + pad && Math.abs(ly) <= box.halfH + pad) {
        return clip;
      }
    } else {
      const defaultHalfW =
        clip.type === 'text'
          ? 0.34 * Math.abs(clip.transform.scaleX)
          : clip.type === 'sticker'
            ? 0.2 * Math.abs(clip.transform.scaleX)
            : clip.type === 'overlay'
              ? 0.25 * Math.abs(clip.transform.scaleX)
              : 0.5;
      const defaultHalfH =
        clip.type === 'text'
          ? 0.14 * Math.abs(clip.transform.scaleY)
          : clip.type === 'sticker'
            ? 0.14 * Math.abs(clip.transform.scaleY)
            : clip.type === 'overlay'
              ? 0.25 * Math.abs(clip.transform.scaleY)
              : 0.5;
      if (
        Math.abs(nx - clip.transform.x) <= defaultHalfW &&
        Math.abs(ny - clip.transform.y) <= defaultHalfH
      ) {
        return clip;
      }
    }
  }

  return null;
}

export function reorderTrackOrder(project: Project, trackId: string, direction: 'up' | 'down'): Project {
  const sorted = [...project.tracks].sort((a, b) => a.order - b.order);
  const idx = sorted.findIndex((t) => t.id === trackId);
  if (idx === -1) return project;
  const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
  if (swapIdx < 0 || swapIdx >= sorted.length) return project;

  const tempOrder = sorted[idx].order;
  sorted[idx] = { ...sorted[idx], order: sorted[swapIdx].order };
  sorted[swapIdx] = { ...sorted[swapIdx], order: tempOrder };

  return {
    ...project,
    updatedAt: Date.now(),
    tracks: sorted,
  };
}

export function toggleKeyframeAtTime(
  project: Project,
  clipId: string,
  localTime: number,
  property: Keyframe['property'],
  value: number,
  easing: EasingType = 'ease-in-out'
): Project {
  const snappedTime = Number(Math.max(0, localTime).toFixed(2));
  return {
    ...project,
    updatedAt: Date.now(),
    clips: project.clips.map((c) => {
      if (c.id !== clipId) return c;
      const existing = c.keyframes.find(
        (k) => k.property === property && Math.abs(k.timeOffset - snappedTime) < 0.08
      );
      if (existing) {
        return {
          ...c,
          keyframes: c.keyframes.filter((k) => k.id !== existing.id),
        };
      }
      const nextKf: Keyframe = {
        id: uid('kf'),
        timeOffset: snappedTime,
        property,
        value,
        easing,
      };
      return {
        ...c,
        keyframes: [...c.keyframes, nextKf].sort((a, b) => a.timeOffset - b.timeOffset),
      };
    }),
  };
}

/**
 * Toggles a complete transform keyframe bundle (x, y, scaleX, scaleY, rotation, opacity)
 * at the given localTime so dragging, scaling, rotating, or fading a layer animates smoothly.
 */
export function toggleTransformKeyframeBundle(
  project: Project,
  clipId: string,
  localTime: number,
  easing: EasingType = 'ease-in-out'
): Project {
  const snappedTime = Number(Math.max(0, localTime).toFixed(2));
  const props: Array<'x' | 'y' | 'scaleX' | 'scaleY' | 'rotation' | 'opacity'> = [
    'x',
    'y',
    'scaleX',
    'scaleY',
    'rotation',
    'opacity',
  ];
  return {
    ...project,
    updatedAt: Date.now(),
    clips: project.clips.map((c) => {
      if (c.id !== clipId) return c;
      const existingAtTime = c.keyframes.filter(
        (k) => Math.abs(k.timeOffset - snappedTime) < 0.09
      );
      if (existingAtTime.length > 0) {
        const removeIds = new Set(existingAtTime.map((k) => k.id));
        return {
          ...c,
          keyframes: c.keyframes.filter((k) => !removeIds.has(k.id)),
        };
      }
      const newKfs: Keyframe[] = props.map((prop) => ({
        id: uid('kf'),
        timeOffset: snappedTime,
        property: prop,
        value: c.transform[prop],
        easing,
      }));
      return {
        ...c,
        keyframes: [...c.keyframes, ...newKfs].sort((a, b) => a.timeOffset - b.timeOffset),
      };
    }),
  };
}

export function findAdjacentKeyframeTime(
  clip: Clip,
  localTime: number,
  direction: 'prev' | 'next'
): number | null {
  if (clip.keyframes.length === 0) return null;
  const times = Array.from(
    new Set(clip.keyframes.map((k) => Number(k.timeOffset.toFixed(2))))
  ).sort((a, b) => a - b);

  if (direction === 'prev') {
    const candidates = times.filter((t) => t < localTime - 0.06);
    return candidates.length > 0 ? candidates[candidates.length - 1] : null;
  }
  const candidates = times.filter((t) => t > localTime + 0.06);
  return candidates.length > 0 ? candidates[0] : null;
}

export function applyEasing(t: number, easing: EasingType, bezier?: [number, number, number, number]): number {
  const x = Math.min(1, Math.max(0, t));
  switch (easing) {
    case 'linear':
      return x;
    case 'ease-in':
      return x * x * x;
    case 'ease-out':
      return 1 - Math.pow(1 - x, 3);
    case 'ease-in-out':
      return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    case 'bounce': {
      const n1 = 7.5625;
      const d1 = 2.75;
      if (x < 1 / d1) return n1 * x * x;
      if (x < 2 / d1) {
        const y = x - 1.5 / d1;
        return n1 * y * y + 0.75;
      }
      if (x < 2.5 / d1) {
        const y = x - 2.25 / d1;
        return n1 * y * y + 0.9375;
      }
      const y = x - 2.625 / d1;
      return n1 * y * y + 0.984375;
    }
    case 'bezier': {
      const [, y1, , y2] = bezier ?? [0.25, 0.1, 0.25, 1];
      const inv = 1 - x;
      return 3 * inv * inv * x * y1 + 3 * inv * x * x * y2 + x * x * x;
    }
    default:
      return x;
  }
}

export function interpolateClipTransformAtTime(clip: Clip, localTime: number): ClipTransform & { hueOffset: number } {
  const base: ClipTransform & { hueOffset: number } = {
    ...clip.transform,
    hueOffset: 0,
  };
  if (clip.keyframes.length === 0) return base;

  const props: Keyframe['property'][] = ['x', 'y', 'scaleX', 'scaleY', 'rotation', 'opacity', 'hue'];
  for (const prop of props) {
    const kfs = clip.keyframes
      .filter((k) => k.property === prop)
      .sort((a, b) => a.timeOffset - b.timeOffset);
    if (kfs.length === 0) continue;

    let val: number;
    if (localTime <= kfs[0].timeOffset) {
      val = kfs[0].value;
    } else if (localTime >= kfs[kfs.length - 1].timeOffset) {
      val = kfs[kfs.length - 1].value;
    } else {
      let prev = kfs[0];
      let next = kfs[kfs.length - 1];
      for (let i = 0; i < kfs.length - 1; i++) {
        if (localTime >= kfs[i].timeOffset && localTime <= kfs[i + 1].timeOffset) {
          prev = kfs[i];
          next = kfs[i + 1];
          break;
        }
      }
      const span = Math.max(0.0001, next.timeOffset - prev.timeOffset);
      const rawT = (localTime - prev.timeOffset) / span;
      const easedT = applyEasing(rawT, prev.easing, prev.bezier);
      val = prev.value + (next.value - prev.value) * easedT;
    }

    if (prop === 'hue') base.hueOffset = val;
    else base[prop] = val;
  }

  return base;
}

export function getSpeedMultiplierAtProgress(speed: SpeedConfig, progress01: number): number {
  const t = Math.min(1, Math.max(0, progress01));
  if (speed.curvePreset === 'none' || speed.curvePoints.length < 2) {
    return speed.rate;
  }
  const pts = [...speed.curvePoints].sort((a, b) => a.t - b.t);
  for (let i = 0; i < pts.length - 1; i++) {
    if (t >= pts[i].t && t <= pts[i + 1].t) {
      const span = Math.max(0.0001, pts[i + 1].t - pts[i].t);
      const local = (t - pts[i].t) / span;
      return pts[i].speed + (pts[i + 1].speed - pts[i].speed) * local;
    }
  }
  return speed.rate;
}

/**
 * Integrates variable speed curve (or constant speed.rate) over localTime [0..duration]
 * to produce the exact source media timestamp so speed-ramps move frames accurately.
 */
export function getMappedSourceTime(clip: Clip, localTime: number): number {
  const safeLocal = Math.max(0, Math.min(clip.duration, localTime));
  if (clip.duration <= 0) return clip.inPoint;
  if (clip.speed.curvePreset === 'none' || clip.speed.curvePoints.length < 2) {
    return Math.max(0, clip.inPoint + safeLocal * (clip.speed.rate || 1));
  }
  const steps = 16;
  const targetProgress = safeLocal / clip.duration;
  const dt = safeLocal / steps;
  let integrated = 0;
  for (let i = 0; i < steps; i++) {
    const pMid = ((i + 0.5) / steps) * targetProgress;
    const rateAtMid = getSpeedMultiplierAtProgress(clip.speed, pMid) * (clip.speed.rate || 1);
    integrated += rateAtMid * dt;
  }
  const maxSource = Math.max(clip.inPoint + 0.1, clip.sourceDuration || clip.inPoint + clip.duration * 4);
  return Math.max(0, Math.min(maxSource, clip.inPoint + integrated));
}

export function detectBeatMarkers(waveform: number[], duration: number): number[] {
  if (waveform.length < 3 || duration <= 0) return [];
  const avg = waveform.reduce((s, v) => s + v, 0) / waveform.length;
  const threshold = Math.min(0.95, avg * 1.22);
  const markers: number[] = [];
  const minGapSec = 0.35;
  for (let i = 1; i < waveform.length - 1; i++) {
    const v = waveform[i];
    if (v >= threshold && v >= waveform[i - 1] && v >= waveform[i + 1]) {
      const t = Number(((i / waveform.length) * duration).toFixed(2));
      if (markers.length === 0 || t - markers[markers.length - 1] >= minGapSec) {
        markers.push(t);
      }
    }
  }
  return markers;
}

const OFFLINE_PHRASE_DICTIONARY: Record<string, Record<string, string>> = {
  ar: {
    'welcome': 'أهلاً بكم',
    'studio': 'ستوديو',
    'offline': 'أوفلاين',
    'video': 'فيديو',
    'create': 'أنشئ',
    'edit': 'مونتاج',
    'today': 'اليوم',
    'amazing': 'مذهل',
    'music': 'موسيقى',
    'hello': 'مرحباً',
    'watch': 'شاهد',
    'story': 'قصة',
    'future': 'المستقبل',
    'fast': 'سريع',
    'cinematic': 'سينمائي',
  },
  ckb: {
    'welcome': 'بەخێربێن',
    'studio': 'ستۆدیۆ',
    'offline': 'ئۆفلاین',
    'video': 'ڤیدیۆ',
    'create': 'دروستبکە',
    'edit': 'مۆنتاژ',
    'today': 'ئەمڕۆ',
    'amazing': 'سەرسوڕهێنەر',
    'music': 'مۆسیقا',
    'hello': 'سڵاو',
    'watch': 'سەیربکە',
    'story': 'چیرۆک',
    'future': 'داهاتوو',
    'fast': 'خێرا',
    'cinematic': 'سینەمایی',
  },
  es: {
    'welcome': 'Bienvenidos',
    'studio': 'Estudio',
    'offline': 'Sin conexión',
    'video': 'Video',
    'create': 'Crea',
    'edit': 'Edita',
    'today': 'Hoy',
    'amazing': 'Increíble',
    'music': 'Música',
    'hello': 'Hola',
    'watch': 'Mira',
    'story': 'Historia',
    'future': 'Futuro',
    'fast': 'Rápido',
    'cinematic': 'Cinematográfico',
  },
  fr: {
    'welcome': 'Bienvenue',
    'studio': 'Studio',
    'offline': 'Hors ligne',
    'video': 'Vidéo',
    'create': 'Créer',
    'edit': 'Montage',
    'today': "Aujourd'hui",
    'amazing': 'Incroyable',
    'music': 'Musique',
    'hello': 'Bonjour',
    'watch': 'Regardez',
    'story': 'Histoire',
    'future': 'Futur',
    'fast': 'Rapide',
    'cinematic': 'Cinématique',
  },
  tr: {
    'welcome': 'Hoş geldiniz',
    'studio': 'Stüdyo',
    'offline': 'Çevrimdışı',
    'video': 'Video',
    'create': 'Oluştur',
    'edit': 'Kurgu',
    'today': 'Bugün',
    'amazing': 'Harika',
    'music': 'Müzik',
    'hello': 'Merhaba',
    'watch': 'İzle',
    'story': 'Hikaye',
    'future': 'Gelecek',
    'fast': 'Hızlı',
    'cinematic': 'Sinematik',
  },
};

export function translateCaptionOffline(text: string, targetLang: string): string {
  const dict = OFFLINE_PHRASE_DICTIONARY[targetLang];
  if (!dict) return text;
  const words = text.trim().split(/\s+/);
  let translatedHits = 0;
  const mapped = words.map((w) => {
    const clean = w.toLowerCase().replace(/[^a-z0-9]/gi, '');
    if (dict[clean]) {
      translatedHits++;
      return dict[clean];
    }
    return w;
  });
  if (translatedHits === 0) {
    const prefix =
      targetLang === 'ar'
        ? 'ترجمة:'
        : targetLang === 'ckb'
          ? 'وەرگێڕان:'
          : targetLang === 'es'
            ? 'ES:'
            : targetLang === 'fr'
              ? 'FR:'
              : 'TR:';
    return `${prefix} ${text}`;
  }
  return mapped.join(' ');
}

export function generateOfflineCaptionsFromAudio(
  audioDuration: number,
  mode: 'captions' | 'lyrics',
  sourceHint?: string
): Array<{ text: string; startTime: number; duration: number; words: WordTiming[] }> {
  const sampleLines =
    mode === 'lyrics'
      ? [
          'Neon echoes rising through the midnight sky',
          'Every frame is moving to the rhythm inside',
          'Hold the golden moment as the city lights glow',
          'Cut to the beat and let the story flow',
        ]
      : [
          'Welcome to your offline mobile editing studio',
          'Every timeline cut and transition runs on-device',
          'Zero internet needed for captions and AI voices',
          'Export crisp cinematic reels directly to storage',
        ];

  if (sourceHint && sourceHint.trim().length > 4) {
    const sentences = sourceHint
      .split(/[.!?\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (sentences.length > 0) {
      const segDur = Math.max(1.4, Math.min(4.0, audioDuration / sentences.length));
      return sentences.map((line, i) => {
        const start = Number((i * segDur).toFixed(2));
        const dur = Number(Math.min(segDur, Math.max(1.1, audioDuration - start)).toFixed(2));
        return {
          text: line,
          startTime: start,
          duration: dur,
          words: buildWordTimings(line, dur),
        };
      });
    }
  }

  const count = Math.min(sampleLines.length, Math.max(1, Math.floor(audioDuration / 2.2)));
  const segDur = Number((audioDuration / count).toFixed(2));
  return sampleLines.slice(0, count).map((line, idx) => ({
    text: line,
    startTime: Number((idx * segDur).toFixed(2)),
    duration: Math.max(1.2, Number((segDur - 0.1).toFixed(2))),
    words: buildWordTimings(line, Math.max(1.2, segDur - 0.1)),
  }));
}

export function formatTimecode(seconds: number): string {
  const s = Math.max(0, seconds);
  const mins = Math.floor(s / 60);
  const secs = Math.floor(s % 60);
  const frames = Math.floor((s % 1) * 100);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(frames).padStart(2, '0')}`;
}

export function scrollLeftToPlayheadTime(
  scrollLeft: number,
  pxPerSec: number,
  maxDuration: number
): number {
  const safeZoom = Math.max(1, pxPerSec);
  const clampedMax = Math.max(0, maxDuration);
  const raw = Math.max(0, Math.min(clampedMax, scrollLeft / safeZoom));
  return Number(raw.toFixed(2));
}

export function playheadTimeToScrollLeft(playhead: number, pxPerSec: number): number {
  return Math.max(0, playhead * Math.max(1, pxPerSec));
}

