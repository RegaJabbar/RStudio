export type AppLanguage = 'en' | 'ckb' | 'ar';
export type AppTheme = 'dark' | 'light';

export type AspectRatio = '9:16' | '16:9' | '1:1' | '4:5';
export type ResolutionPreset = '720p' | '1080p' | '2K' | '4K';
export type FpsOption = 24 | 30 | 60;

export type TrackType = 'video' | 'overlay' | 'text' | 'sticker' | 'effect' | 'audio';
export type ClipType = 'video' | 'photo' | 'overlay' | 'text' | 'sticker' | 'effect' | 'audio';
export type BlendMode = 'normal' | 'screen' | 'multiply' | 'overlay' | 'add' | 'soft-light';
export type EasingType = 'linear' | 'ease-in' | 'ease-out' | 'ease-in-out' | 'bounce' | 'bezier';

export interface Keyframe {
  id: string;
  timeOffset: number; // relative to clip start (seconds)
  property: 'x' | 'y' | 'scaleX' | 'scaleY' | 'rotation' | 'opacity' | 'hue';
  value: number;
  easing: EasingType;
  bezier?: [number, number, number, number];
}

export interface ClipTransform {
  x: number; // normalized -1 to 1 offset from canvas center (0 = centered)
  y: number; // normalized -1 to 1 offset from canvas center (0 = centered)
  scaleX: number; // 1 = 100%
  scaleY: number; // 1 = 100%
  rotation: number; // degrees
  opacity: number; // 0 to 1
}

export interface ColorAdjustments {
  brightness: number; // -100 to 100
  contrast: number; // -100 to 100
  saturation: number; // -100 to 100
  exposure: number; // -100 to 100
  highlights: number; // -100 to 100
  shadows: number; // -100 to 100
  temperature: number; // -100 to 100
  hue: number; // -180 to 180
  vignette: number; // 0 to 100
  sharpen: number; // 0 to 100
}

export interface CutoutConfig {
  enabled: boolean;
  mode: 'smart' | 'chroma';
  chromaColor: string;
  tolerance: number; // 0 to 100
  edgeFeather: number; // 0 to 20
}

export type SpeedCurvePreset =
  | 'none'
  | 'montage'
  | 'hero'
  | 'bullet'
  | 'jump-cut'
  | 'flash-in'
  | 'flash-out'
  | 'custom';

export interface SpeedConfig {
  rate: number; // 0.1 to 10
  curvePreset: SpeedCurvePreset;
  curvePoints: Array<{ t: number; speed: number }>;
}

export interface ClipAnimationConfig {
  inId?: string;
  inDuration: number;
  outId?: string;
  outDuration: number;
  comboId?: string;
  comboDuration: number;
  loopId?: string;
  loopSpeed: number;
  cameraId?: string;
  cameraIntensity: number;
  aiMotionId?: string;
  aiMotionIntensity: number;
}

export type TextVisualEffect = 'none' | 'neon' | 'metallic-3d' | 'glitch' | 'retro' | 'outline-reveal';

export interface TextStyleConfig {
  fontFamily: string;
  fontWeight: number;
  fontSize: number;
  lineHeight: number;
  letterSpacing: number;
  color: string;
  strokeWidth: number;
  strokeColor: string;
  bgColor: string;
  bgOpacity: number;
  bgPadding: number;
  bgRadius: number;
  shadowOpacity: number;
  shadowBlur: number;
  shadowAngle: number;
  shadowOffset: number;
  shadowColor: string;
  glowIntensity: number;
  glowColor: string;
  curveRadius: number; // 0 = flat, >0 bends upward, <0 bends downward
  alignment: 'left' | 'center' | 'right';
  visualEffect: TextVisualEffect;
  wordHighlightColor: string;
  bilingualText?: string;
  templateId?: string;
}

export interface WordTiming {
  word: string;
  start: number; // relative to clip start
  end: number;
}

export type VoiceChangerPreset = 'none' | 'deep' | 'chipmunk' | 'robot' | 'radio' | 'echo' | 'megaphone';

export interface Clip {
  id: string;
  trackId: string;
  type: ClipType;
  name: string;
  startTime: number; // timeline position in seconds
  duration: number; // active trimmed duration on timeline
  inPoint: number; // source trim start
  outPoint: number; // source trim end
  sourceDuration: number;
  mediaId?: string; // indexeddb media key or local asset
  syntheticKind?: 'neon-city' | 'mountain-sunset' | 'studio-portrait' | 'abstract-wave' | 'product-showcase' | 'gaming-hud';
  accentColor?: string;
  transform: ClipTransform;
  blendMode: BlendMode;
  volume: number; // 0 to 2
  fadeIn: number; // seconds
  fadeOut: number; // seconds
  muted: boolean;
  voiceEnhance: boolean;
  noiseReduce: boolean;
  voiceChanger: VoiceChangerPreset;
  filterId: string;
  filterIntensity: number; // 0 to 1
  adjust: ColorAdjustments;
  cutout: CutoutConfig;
  motionBlur: number; // 0 to 100
  stabilize: number; // 0 to 100
  speed: SpeedConfig;
  animation: ClipAnimationConfig;
  keyframes: Keyframe[];
  textContent?: string;
  textStyle?: TextStyleConfig;
  stickerKind?: string;
  effectKind?: string;
  beatMarkers?: number[];
  captionsWords?: WordTiming[];
  ttsMeta?: {
    voiceId: string;
    language: string;
    accent: string;
    emotion: string;
    speed: number;
    pitch: number;
    scriptMode?: string;
  };
}

export interface Track {
  id: string;
  type: TrackType;
  label: string;
  muted: boolean;
  locked: boolean;
  order: number;
}

export interface Project {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  aspectRatio: AspectRatio;
  resolution: ResolutionPreset;
  fps: FpsOption;
  backgroundColor: string;
  backgroundBlur: number;
  tracks: Track[];
  clips: Clip[];
  customFontNames: string[];
}

export interface CustomTextPreset {
  id: string;
  name: string;
  style: TextStyleConfig;
}

export interface CustomFontAsset {
  id: string;
  name: string;
  family: string;
  dataUrl: string;
}

export interface MediaAsset {
  id: string;
  name: string;
  kind: 'video' | 'photo' | 'audio';
  mimeType: string;
  duration: number;
  width?: number;
  height?: number;
  thumbnails: string[]; // data URLs
  waveform?: number[]; // normalized 0..1 amplitude samples
  blob?: Blob;
  objectUrl?: string;
}

export interface AdSenseSettings {
  adsEnabled: boolean;
  adsensePublisherId: string; // e.g. ca-pub-1234567890123456
  adsenseBannerSlotId: string;
  adsenseExportSlotId: string;
  admobAppId?: string;
  adsTestPreview: boolean;
}

export interface AppSettings {
  theme: AppTheme;
  language: AppLanguage;
  hapticsEnabled: boolean;
  autoSaveDrafts: boolean;
  defaultResolution: ResolutionPreset;
  defaultFps: FpsOption;
  adSettings: AdSenseSettings;
}
