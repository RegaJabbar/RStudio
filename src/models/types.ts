export type AppLanguage = 'en' | 'ckb' | 'ar';
export type AppTheme = 'dark' | 'light';

export type AspectRatio = '9:16' | '16:9' | '1:1' | '4:5' | '4:3' | '3:4' | '21:9';
export type ResolutionPreset = '720p' | '1080p' | '2K' | '4K';
export type FpsOption = 24 | 30 | 60;
export type ClipFitMode = 'cover' | 'contain';

export type TrackType = 'video' | 'overlay' | 'text' | 'sticker' | 'effect' | 'audio';
export type ClipType = 'video' | 'photo' | 'overlay' | 'text' | 'sticker' | 'effect' | 'audio';
export type BlendMode = 'normal' | 'screen' | 'multiply' | 'overlay' | 'add' | 'soft-light';
export type EasingType = 'linear' | 'ease-in' | 'ease-out' | 'ease-in-out' | 'bounce' | 'bezier';

export interface Keyframe {
  id: string;
  timeOffset: number; // relative to clip start (seconds)
  property:
    | 'x'
    | 'y'
    | 'scaleX'
    | 'scaleY'
    | 'rotation'
    | 'opacity'
    | 'hue'
    | 'intensity'
    | 'blur'
    | 'brightness'
    | 'glowStrength'
    | 'particleDensity'
    | 'speed';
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

export type TextVisualEffect =
  | 'none'
  | 'neon'
  | 'neon-outline'
  | 'electric'
  | 'holographic'
  | 'led'
  | 'metallic-3d'
  | 'glitch'
  | 'vhs-static'
  | 'terminal-error'
  | 'cyber-prism'
  | 'retro'
  | 'outline-reveal';

export type TextRevealMode = 'normal' | 'word-by-word' | 'lyrics' | 'credits';

export interface TextStyleConfig {
  fontFamily: string;
  fontWeight: number;
  fontStyle?: 'normal' | 'italic';
  textTransform?: 'none' | 'uppercase';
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
  revealMode?: TextRevealMode;
}

export interface WordTiming {
  word: string;
  start: number; // relative to clip start
  end: number;
}

export type TransitionCategory =
  | 'basic'
  | 'camera'
  | 'slide_split'
  | 'blur_optical'
  | 'glitch'
  | 'mask_wipe'
  | 'time_motion';

export type SdfShapeVariant = 'circle' | 'diamond' | 'heart' | 'star';

export type TransitionPresetId =
  // 1. Basic
  | 'cross_dissolve'
  | 'fade_to_black'
  | 'fade_to_white'
  | 'strobe_flash'
  | 'light_leak_overlay'
  // 2. Camera
  | 'zoom_in_blur'
  | 'zoom_out_blur'
  | 'whip_pan_left'
  | 'whip_pan_right'
  | 'whip_pan_up'
  | 'whip_pan_down'
  | 'spin_3d_cw'
  | 'spin_3d_ccw'
  | 'cube_flip_3d'
  | 'camera_shake'
  // 3. Slide & Split
  | 'push_left'
  | 'push_right'
  | 'push_up'
  | 'push_down'
  | 'warp_slide'
  | 'split_horizontal'
  | 'split_vertical'
  | 'mosaic_grid_split'
  // 4. Blur & Optical
  | 'gaussian_defocus'
  | 'radial_spin_blur'
  | 'chromatic_lens_blur'
  | 'concentric_ripple'
  // 5. Glitch (All 6 requested + legacy presets)
  | 'rgb_split'
  | 'digital_band_glitch'
  | 'crt_static_noise'
  | 'pixelate_mosaic'
  | 'glitch_transition'
  | 'glitch_flash_transition'
  | 'block_dissolve_transition'
  | 'shake_glitch_transition'
  | 'datamosh_transition'
  // 6. Mask & Wipe
  | 'linear_wipe'
  | 'clock_radial_wipe'
  | 'sdf_shape_reveal'
  | 'organic_ink_mask'
  | 'page_curl'
  // 7. Time & Motion
  | 'velocity_speed_ramp'
  | 'optical_flow_morph';

export interface ClipTransitionConfig {
  presetId: TransitionPresetId;
  duration: number; // seconds, 0.1 to 2.0 (default 0.3)
  intensity: number; // float 0.0 to 1.0
  bezier: [number, number, number, number]; // [p1x, p1y, p2x, p2y]
  shapeVariant?: SdfShapeVariant; // used when presetId === 'sdf_shape_reveal'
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
  fitMode?: ClipFitMode;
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
  filterIntensity: number; // 0 to 2 (0% to 200%, default 1)
  adjust: ColorAdjustments;
  cutout: CutoutConfig;
  motionBlur: number; // 0 to 100
  stabilize: number; // 0 to 100
  speed: SpeedConfig;
  animation: ClipAnimationConfig;
  transitionIn?: ClipTransitionConfig;
  keyframes: Keyframe[];
  textContent?: string;
  textStyle?: TextStyleConfig;
  stickerKind?: string;
  effectKind?: string;
  effectIntensity?: number; // 0 to 2 (0% to 200%)
  effectEnabled?: boolean; // default true
  effectSection?: 'video' | 'body' | 'photo' | 'ai';
  effectOrder?: number; // stacking order among overlapping effect clips
  effectParams?: Partial<{
    intensity: number;
    speed: number;
    scale: number;
    blur: number;
    brightness: number;
    contrast: number;
    saturation: number;
    rotation: number;
    posX: number;
    posY: number;
    direction: number;
    color: string;
    glowStrength: number;
    particleDensity: number;
    particleSize: number;
    motionStrength: number;
    blendMode: BlendMode;
    opacity: number;
    seed: number;
  }>;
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
  defaultFitMode?: ClipFitMode;
  showSafeZones?: boolean;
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

export interface AppSettings {
  theme: AppTheme;
  language: AppLanguage;
  hapticsEnabled: boolean;
  autoSaveDrafts: boolean;
  defaultResolution: ResolutionPreset;
  defaultFps: FpsOption;
}
