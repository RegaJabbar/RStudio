import type { Clip, ClipAnimationConfig, SpeedCurvePreset } from '../models/types';

export type AnimationType = 'In' | 'Out' | 'Combo' | 'Loop' | 'Text' | 'Photo' | 'Camera' | 'MotionGFX' | 'AI';

export interface AnimationPreset {
  id: string;
  name: string;
  category: string;
  type: AnimationType;
  elements: Array<'video' | 'photo' | 'overlay' | 'text' | 'sticker'>;
  description: string;
  visualMovement: string;
  recommendedDuration: string;
  defaultDuration: number;
  bestApplication: string;
  settings: string[];
  keyframesCompatible: boolean;
}

export interface AnimationRecipe {
  id: string;
  title: string;
  category: string;
  description: string;
  inId?: string;
  inDuration?: number;
  outId?: string;
  outDuration?: number;
  comboId?: string;
  loopId?: string;
  cameraId?: string;
  aiMotionId?: string;
  speedPreset?: SpeedCurvePreset;
  instructions: string;
}

export const ANIMATION_LIBRARY: AnimationPreset[] = [
  // A. IN ANIMATIONS
  {
    id: 'in-fade-in',
    name: 'Fade In',
    category: 'Basic Entrance',
    type: 'In',
    elements: ['video', 'photo', 'overlay', 'text', 'sticker'],
    description: 'Smooth opacity ramp from 0% to 100%.',
    visualMovement: 'Gradual alpha reveal without spatial shift.',
    recommendedDuration: '0.3s - 1.2s',
    defaultDuration: 0.6,
    bestApplication: 'Documentaries, clean intros, smooth cuts',
    settings: ['Duration'],
    keyframesCompatible: true,
  },
  {
    id: 'in-zoom-in',
    name: 'Zoom In',
    category: 'Zoom Entrance',
    type: 'In',
    elements: ['video', 'photo', 'overlay', 'sticker'],
    description: 'Scales layer up smoothly from 65% to 100%.',
    visualMovement: 'Centered scale expansion with ease-out curve.',
    recommendedDuration: '0.4s - 1.0s',
    defaultDuration: 0.6,
    bestApplication: 'Social hooks, dramatic focus reveals',
    settings: ['Duration', 'Scale Origin'],
    keyframesCompatible: true,
  },
  {
    id: 'in-mini-zoom',
    name: 'Mini Zoom',
    category: 'Zoom Entrance',
    type: 'In',
    elements: ['video', 'photo', 'overlay'],
    description: 'Subtle punch-in from 118% down to 100% or 90% to 100%.',
    visualMovement: 'Gentle micro-scale settle.',
    recommendedDuration: '0.3s - 0.8s',
    defaultDuration: 0.5,
    bestApplication: 'Talking head retention cuts',
    settings: ['Duration'],
    keyframesCompatible: true,
  },
  {
    id: 'in-zoom-blur',
    name: 'Zoom In Blur',
    category: 'Blur Entrance',
    type: 'In',
    elements: ['video', 'photo', 'overlay'],
    description: 'Fast scale-in paired with directional optical blur.',
    visualMovement: 'Rapid 1.4x to 1.0x settle while blur clears.',
    recommendedDuration: '0.3s - 0.7s',
    defaultDuration: 0.45,
    bestApplication: 'Action edits, music beat drops',
    settings: ['Duration', 'Blur Amount'],
    keyframesCompatible: true,
  },
  {
    id: 'in-slide-left',
    name: 'Slide Left',
    category: 'Slide Entrance',
    type: 'In',
    elements: ['video', 'photo', 'overlay', 'text', 'sticker'],
    description: 'Enters horizontally from right edge to center.',
    visualMovement: 'Horizontal translation X: +100% -> 0%.',
    recommendedDuration: '0.3s - 0.8s',
    defaultDuration: 0.5,
    bestApplication: 'Split reveals, fast montage transitions',
    settings: ['Duration'],
    keyframesCompatible: true,
  },
  {
    id: 'in-slide-right',
    name: 'Slide Right',
    category: 'Slide Entrance',
    type: 'In',
    elements: ['video', 'photo', 'overlay', 'text', 'sticker'],
    description: 'Enters horizontally from left edge to center.',
    visualMovement: 'Horizontal translation X: -100% -> 0%.',
    recommendedDuration: '0.3s - 0.8s',
    defaultDuration: 0.5,
    bestApplication: 'Sequential card reveals',
    settings: ['Duration'],
    keyframesCompatible: true,
  },
  {
    id: 'in-slide-up',
    name: 'Slide Up',
    category: 'Slide Entrance',
    type: 'In',
    elements: ['video', 'photo', 'overlay', 'text', 'sticker'],
    description: 'Rises upward from bottom of frame.',
    visualMovement: 'Vertical translation Y: +100% -> 0%.',
    recommendedDuration: '0.3s - 0.8s',
    defaultDuration: 0.5,
    bestApplication: 'Lower thirds, mobile reel openers',
    settings: ['Duration'],
    keyframesCompatible: true,
  },
  {
    id: 'in-slide-down',
    name: 'Slide Down',
    category: 'Slide Entrance',
    type: 'In',
    elements: ['video', 'photo', 'overlay', 'text', 'sticker'],
    description: 'Drops down from top edge into place.',
    visualMovement: 'Vertical translation Y: -100% -> 0%.',
    recommendedDuration: '0.3s - 0.8s',
    defaultDuration: 0.5,
    bestApplication: 'Title headers, top banners',
    settings: ['Duration'],
    keyframesCompatible: true,
  },
  {
    id: 'in-bounce-in',
    name: 'Bounce In',
    category: 'Bounce & Elastic',
    type: 'In',
    elements: ['video', 'photo', 'overlay', 'text', 'sticker'],
    description: 'Enters with spring overshoot and bounce settle.',
    visualMovement: 'Scale 0 -> 1.15 -> 0.95 -> 1.0.',
    recommendedDuration: '0.5s - 1.0s',
    defaultDuration: 0.65,
    bestApplication: 'Stickers, product badges, upbeat reels',
    settings: ['Duration'],
    keyframesCompatible: true,
  },
  {
    id: 'in-pop-in',
    name: 'Pop In',
    category: 'Bounce & Elastic',
    type: 'In',
    elements: ['video', 'photo', 'overlay', 'text', 'sticker'],
    description: 'Snappy punch-up from tiny scale to full size.',
    visualMovement: 'Quick scale 0.2 -> 1.08 -> 1.0.',
    recommendedDuration: '0.25s - 0.6s',
    defaultDuration: 0.35,
    bestApplication: 'Gaming callouts, social captions',
    settings: ['Duration'],
    keyframesCompatible: true,
  },
  {
    id: 'in-drop-in',
    name: 'Drop In',
    category: 'Bounce & Elastic',
    type: 'In',
    elements: ['video', 'photo', 'overlay', 'text', 'sticker'],
    description: 'Heavy top-down drop with impact micro-bounce.',
    visualMovement: 'Vertical drop + scale impact compression.',
    recommendedDuration: '0.4s - 0.9s',
    defaultDuration: 0.55,
    bestApplication: 'Impactful scene titles',
    settings: ['Duration'],
    keyframesCompatible: true,
  },
  {
    id: 'in-rotate-in',
    name: 'Rotate In',
    category: 'Rotation Entrance',
    type: 'In',
    elements: ['video', 'photo', 'overlay', 'text', 'sticker'],
    description: 'Sweeps in from -45° rotation while scaling up.',
    visualMovement: 'Rotation -45° -> 0°, scale 0.6 -> 1.0.',
    recommendedDuration: '0.4s - 0.9s',
    defaultDuration: 0.6,
    bestApplication: 'Dynamic photo collages',
    settings: ['Duration'],
    keyframesCompatible: true,
  },
  {
    id: 'in-spin-in',
    name: 'Spin In',
    category: 'Rotation Entrance',
    type: 'In',
    elements: ['video', 'photo', 'overlay', 'sticker'],
    description: 'Full 360° whip spin entrance with scale settle.',
    visualMovement: 'Rotation -360° -> 0° with ease-out.',
    recommendedDuration: '0.4s - 0.9s',
    defaultDuration: 0.6,
    bestApplication: 'Fast TikTok transitions, logos',
    settings: ['Duration'],
    keyframesCompatible: true,
  },
  {
    id: 'in-flip-in',
    name: 'Flip In (3D)',
    category: '3D Entrance',
    type: 'In',
    elements: ['video', 'photo', 'overlay', 'text'],
    description: 'Simulates 3D horizontal card flip into frame.',
    visualMovement: 'ScaleX cosine sweep 0 -> 1.0.',
    recommendedDuration: '0.4s - 0.8s',
    defaultDuration: 0.55,
    bestApplication: 'Card reveals, tutorial steps',
    settings: ['Duration'],
    keyframesCompatible: true,
  },
  {
    id: 'in-swing-in',
    name: 'Swing In',
    category: 'Pendulum Entrance',
    type: 'In',
    elements: ['video', 'photo', 'overlay', 'sticker'],
    description: 'Damped pendulum swing settle.',
    visualMovement: 'Oscillating rotation +18° -> -8° -> 0°.',
    recommendedDuration: '0.5s - 1.0s',
    defaultDuration: 0.7,
    bestApplication: 'Playful overlays & stickers',
    settings: ['Duration'],
    keyframesCompatible: true,
  },
  {
    id: 'in-shake-in',
    name: 'Shake In',
    category: 'Impact Entrance',
    type: 'In',
    elements: ['video', 'photo', 'overlay', 'text'],
    description: 'Enters with high-energy horizontal camera shake.',
    visualMovement: 'Damped sinusoidal X/Y tremor.',
    recommendedDuration: '0.3s - 0.7s',
    defaultDuration: 0.45,
    bestApplication: 'Action hits, beat drops',
    settings: ['Duration'],
    keyframesCompatible: true,
  },
  {
    id: 'in-elastic-in',
    name: 'Elastic In',
    category: 'Bounce & Elastic',
    type: 'In',
    elements: ['video', 'photo', 'overlay', 'text', 'sticker'],
    description: 'Rubber-band horizontal/vertical stretch settle.',
    visualMovement: 'Asymmetric X/Y scale oscillation.',
    recommendedDuration: '0.5s - 1.0s',
    defaultDuration: 0.65,
    bestApplication: 'Pop culture edits, snappy titles',
    settings: ['Duration'],
    keyframesCompatible: true,
  },
  {
    id: 'in-wipe-in',
    name: 'Wipe In',
    category: 'Mask Wipe',
    type: 'In',
    elements: ['video', 'photo', 'overlay', 'text'],
    description: 'Clean directional clip-rect reveal from left to right.',
    visualMovement: 'Mask clip boundary sweeps 0% -> 100%.',
    recommendedDuration: '0.4s - 1.0s',
    defaultDuration: 0.6,
    bestApplication: 'Before/after comparisons, sleek intros',
    settings: ['Duration'],
    keyframesCompatible: true,
  },
  {
    id: 'in-glitch-in',
    name: 'Glitch In',
    category: 'Glitch Entrance',
    type: 'In',
    elements: ['video', 'photo', 'overlay', 'text'],
    description: 'Digital RGB jitter & slice snap-in.',
    visualMovement: 'Chromatic jitter offsets settling to crisp lock.',
    recommendedDuration: '0.3s - 0.7s',
    defaultDuration: 0.5,
    bestApplication: 'Gaming montages, cyberpunk edits',
    settings: ['Duration'],
    keyframesCompatible: true,
  },
  {
    id: 'in-flash-in',
    name: 'Flash In',
    category: 'Light & Flash',
    type: 'In',
    elements: ['video', 'photo', 'overlay', 'text'],
    description: 'White exposure flash bloom settling cleanly into view.',
    visualMovement: 'Brightness flash spike + subtle scale settle.',
    recommendedDuration: '0.3s - 0.6s',
    defaultDuration: 0.4,
    bestApplication: 'Beat sync cuts, music videos, punchy titles',
    settings: ['Duration'],
    keyframesCompatible: true,
  },

  // B. OUT ANIMATIONS
  {
    id: 'out-fade-out',
    name: 'Fade Out',
    category: 'Basic Exit',
    type: 'Out',
    elements: ['video', 'photo', 'overlay', 'text', 'sticker'],
    description: 'Smooth opacity dissolve from 100% to 0%.',
    visualMovement: 'Clean alpha fade.',
    recommendedDuration: '0.3s - 1.2s',
    defaultDuration: 0.6,
    bestApplication: 'Outros, gentle scene endings',
    settings: ['Duration'],
    keyframesCompatible: true,
  },
  {
    id: 'out-zoom-out',
    name: 'Zoom Out',
    category: 'Zoom Exit',
    type: 'Out',
    elements: ['video', 'photo', 'overlay', 'sticker'],
    description: 'Shrinks clip toward center down to 0%.',
    visualMovement: 'Scale 1.0 -> 0.4 + alpha fade.',
    recommendedDuration: '0.3s - 0.8s',
    defaultDuration: 0.5,
    bestApplication: 'Fast reel transitions',
    settings: ['Duration'],
    keyframesCompatible: true,
  },
  {
    id: 'out-slide-left',
    name: 'Slide Out Left',
    category: 'Slide Exit',
    type: 'Out',
    elements: ['video', 'photo', 'overlay', 'text', 'sticker'],
    description: 'Sweeps cleanly off the left screen edge.',
    visualMovement: 'X translation 0 -> -100%.',
    recommendedDuration: '0.3s - 0.8s',
    defaultDuration: 0.5,
    bestApplication: 'Card swipe exits',
    settings: ['Duration'],
    keyframesCompatible: true,
  },
  {
    id: 'out-slide-right',
    name: 'Slide Out Right',
    category: 'Slide Exit',
    type: 'Out',
    elements: ['video', 'photo', 'overlay', 'text', 'sticker'],
    description: 'Sweeps cleanly off the right screen edge.',
    visualMovement: 'X translation 0 -> +100%.',
    recommendedDuration: '0.3s - 0.8s',
    defaultDuration: 0.5,
    bestApplication: 'Lower third dismissals',
    settings: ['Duration'],
    keyframesCompatible: true,
  },
  {
    id: 'out-slide-up',
    name: 'Slide Out Up',
    category: 'Slide Exit',
    type: 'Out',
    elements: ['video', 'photo', 'overlay', 'text', 'sticker'],
    description: 'Exits upward past top edge.',
    visualMovement: 'Y translation 0 -> -100%.',
    recommendedDuration: '0.3s - 0.8s',
    defaultDuration: 0.5,
    bestApplication: 'Vertical reel transitions',
    settings: ['Duration'],
    keyframesCompatible: true,
  },
  {
    id: 'out-slide-down',
    name: 'Slide Out Down',
    category: 'Slide Exit',
    type: 'Out',
    elements: ['video', 'photo', 'overlay', 'text', 'sticker'],
    description: 'Drops out downward past bottom edge.',
    visualMovement: 'Y translation 0 -> +100%.',
    recommendedDuration: '0.3s - 0.8s',
    defaultDuration: 0.5,
    bestApplication: 'Popup dismissals',
    settings: ['Duration'],
    keyframesCompatible: true,
  },
  {
    id: 'out-pop-out',
    name: 'Pop Out',
    category: 'Bounce Exit',
    type: 'Out',
    elements: ['video', 'photo', 'overlay', 'text', 'sticker'],
    description: 'Anticipation bump then snappy shrink to zero.',
    visualMovement: 'Scale 1.0 -> 1.12 -> 0.',
    recommendedDuration: '0.25s - 0.6s',
    defaultDuration: 0.4,
    bestApplication: 'Sticker & badge exits',
    settings: ['Duration'],
    keyframesCompatible: true,
  },
  {
    id: 'out-spin-out',
    name: 'Spin Out',
    category: 'Rotation Exit',
    type: 'Out',
    elements: ['video', 'photo', 'overlay', 'sticker'],
    description: '360° whip spin while shrinking and fading.',
    visualMovement: 'Rotation 0° -> +360°, scale 1.0 -> 0.2.',
    recommendedDuration: '0.35s - 0.8s',
    defaultDuration: 0.5,
    bestApplication: 'High-energy cuts',
    settings: ['Duration'],
    keyframesCompatible: true,
  },
  {
    id: 'out-blur-out',
    name: 'Blur Out',
    category: 'Blur Exit',
    type: 'Out',
    elements: ['video', 'photo', 'overlay', 'text'],
    description: 'Soft optical defocus dissolve.',
    visualMovement: 'Blur 0px -> 18px + alpha 1 -> 0.',
    recommendedDuration: '0.3s - 0.9s',
    defaultDuration: 0.5,
    bestApplication: 'Dreamy transitions',
    settings: ['Duration'],
    keyframesCompatible: true,
  },
  {
    id: 'out-glitch-out',
    name: 'Glitch Out',
    category: 'Glitch Exit',
    type: 'Out',
    elements: ['video', 'photo', 'overlay', 'text'],
    description: 'Digital tear distortion fade-out.',
    visualMovement: 'Jitter slice offsets + opacity drop.',
    recommendedDuration: '0.3s - 0.7s',
    defaultDuration: 0.45,
    bestApplication: 'Tech & gaming outros',
    settings: ['Duration'],
    keyframesCompatible: true,
  },
  {
    id: 'out-flash-out',
    name: 'Light Flash Out',
    category: 'Light & Flash',
    type: 'Out',
    elements: ['video', 'photo', 'overlay'],
    description: 'Overexposure white flash burst on exit.',
    visualMovement: 'Flash bloom + alpha dissolve.',
    recommendedDuration: '0.3s - 0.6s',
    defaultDuration: 0.4,
    bestApplication: 'Action climax cuts',
    settings: ['Duration'],
    keyframesCompatible: true,
  },

  // C. COMBO ANIMATIONS
  {
    id: 'combo-pendulum-zoom',
    name: 'Pendulum Zoom',
    category: 'Combo Motion',
    type: 'Combo',
    elements: ['video', 'photo', 'overlay'],
    description: 'Swings in with rotation and zooms through mid-clip.',
    visualMovement: 'Damped tilt + continuous push zoom.',
    recommendedDuration: '0.8s - 2.0s',
    defaultDuration: 1.4,
    bestApplication: 'Photo slideshows & music edits',
    settings: ['Duration'],
    keyframesCompatible: true,
  },
  {
    id: 'combo-zoom-spin',
    name: 'Zoom & Spin',
    category: 'Combo Motion',
    type: 'Combo',
    elements: ['video', 'photo', 'overlay', 'sticker'],
    description: 'Combines whip rotation entrance with zoom-out exit.',
    visualMovement: 'Spin in -> steady -> zoom & twist out.',
    recommendedDuration: '0.8s - 1.8s',
    defaultDuration: 1.2,
    bestApplication: 'TikTok velocity edits',
    settings: ['Duration'],
    keyframesCompatible: true,
  },
  {
    id: 'combo-cube-flip',
    name: '3D Cube Flip',
    category: '3D Combo',
    type: 'Combo',
    elements: ['video', 'photo', 'overlay'],
    description: '3D perspective flip entrance & reverse flip exit.',
    visualMovement: 'Horizontal scaleX perspective sweep in and out.',
    recommendedDuration: '0.8s - 1.6s',
    defaultDuration: 1.2,
    bestApplication: 'Product carousels, comparison clips',
    settings: ['Duration'],
    keyframesCompatible: true,
  },
  {
    id: 'combo-whip-blur',
    name: 'Whip Pan Blur',
    category: 'Camera Combo',
    type: 'Combo',
    elements: ['video', 'photo', 'overlay'],
    description: 'Fast whip entrance with motion blur and whip exit.',
    visualMovement: 'Rapid horizontal slide + blur spike.',
    recommendedDuration: '0.6s - 1.4s',
    defaultDuration: 1.0,
    bestApplication: 'Travel & sports montages',
    settings: ['Duration'],
    keyframesCompatible: true,
  },
  {
    id: 'combo-distortion-wave',
    name: 'Distortion Wave',
    category: 'Elastic Combo',
    type: 'Combo',
    elements: ['video', 'photo', 'overlay', 'text'],
    description: 'Elastic squash & stretch pulse across clip lifecycle.',
    visualMovement: 'Harmonic scaleX/scaleY wave.',
    recommendedDuration: '0.8s - 1.8s',
    defaultDuration: 1.2,
    bestApplication: 'Beat-synced dance edits',
    settings: ['Duration'],
    keyframesCompatible: true,
  },

  // D. LOOP ANIMATIONS
  {
    id: 'loop-pulse',
    name: 'Pulse',
    category: 'Continuous Loop',
    type: 'Loop',
    elements: ['video', 'photo', 'overlay', 'text', 'sticker'],
    description: 'Rhythmic heartbeat scale pulse.',
    visualMovement: 'Continuous sinusoidal scale 1.0 <-> 1.08.',
    recommendedDuration: 'Continuous',
    defaultDuration: 1.0,
    bestApplication: 'Call-to-action badges, beat emphasis',
    settings: ['Loop Speed'],
    keyframesCompatible: true,
  },
  {
    id: 'loop-breathe',
    name: 'Breathe',
    category: 'Continuous Loop',
    type: 'Loop',
    elements: ['video', 'photo', 'overlay', 'text', 'sticker'],
    description: 'Calm organic scale & opacity breathing.',
    visualMovement: 'Slow sine wave 1.0 <-> 1.04.',
    recommendedDuration: 'Continuous',
    defaultDuration: 2.0,
    bestApplication: 'Ambient backgrounds, meditation reels',
    settings: ['Loop Speed'],
    keyframesCompatible: true,
  },
  {
    id: 'loop-float',
    name: 'Floating',
    category: 'Continuous Loop',
    type: 'Loop',
    elements: ['overlay', 'text', 'sticker', 'photo'],
    description: 'Weightless vertical & horizontal hover.',
    visualMovement: 'Lissajous Y/X gentle bobbing.',
    recommendedDuration: 'Continuous',
    defaultDuration: 2.0,
    bestApplication: 'Product mockups, floating HUDs',
    settings: ['Loop Speed'],
    keyframesCompatible: true,
  },
  {
    id: 'loop-shake',
    name: 'Continuous Shake',
    category: 'Continuous Loop',
    type: 'Loop',
    elements: ['video', 'photo', 'overlay', 'text', 'sticker'],
    description: 'Sustained handheld vibration tremor.',
    visualMovement: 'Rapid micro X/Y/rotation jitter.',
    recommendedDuration: 'Continuous',
    defaultDuration: 1.0,
    bestApplication: 'Action tension, alarm overlays',
    settings: ['Loop Speed'],
    keyframesCompatible: true,
  },
  {
    id: 'loop-swing',
    name: 'Swing Loop',
    category: 'Continuous Loop',
    type: 'Loop',
    elements: ['overlay', 'text', 'sticker'],
    description: 'Continuous gentle pendulum rock.',
    visualMovement: 'Rotation -6° <-> +6°.',
    recommendedDuration: 'Continuous',
    defaultDuration: 1.5,
    bestApplication: 'Hanging badges, stickers',
    settings: ['Loop Speed'],
    keyframesCompatible: true,
  },
  {
    id: 'loop-rotate',
    name: 'Continuous Spin',
    category: 'Continuous Loop',
    type: 'Loop',
    elements: ['overlay', 'sticker'],
    description: 'Constant 360° clockwise rotation.',
    visualMovement: 'Linear 0° -> 360° per cycle.',
    recommendedDuration: 'Continuous',
    defaultDuration: 2.0,
    bestApplication: 'Vinyl discs, radar HUDs, emblems',
    settings: ['Loop Speed'],
    keyframesCompatible: true,
  },
  {
    id: 'loop-flicker',
    name: 'Neon Flicker',
    category: 'Continuous Loop',
    type: 'Loop',
    elements: ['text', 'sticker', 'overlay'],
    description: 'Subtle electrical sign flicker.',
    visualMovement: 'Opacity dips at irregular harmonic intervals.',
    recommendedDuration: 'Continuous',
    defaultDuration: 1.2,
    bestApplication: 'Neon signs, cyberpunk titles',
    settings: ['Loop Speed'],
    keyframesCompatible: true,
  },

  // E. TEXT ANIMATIONS
  {
    id: 'txt-typewriter',
    name: 'Typewriter',
    category: 'Character Reveal',
    type: 'Text',
    elements: ['text'],
    description: 'Reveals characters sequentially with crisp timing.',
    visualMovement: 'Character-by-character progressive reveal.',
    recommendedDuration: '0.8s - 2.5s',
    defaultDuration: 1.4,
    bestApplication: 'Storytelling captions, coding/HUD readouts',
    settings: ['Duration'],
    keyframesCompatible: true,
  },
  {
    id: 'txt-pop-bounce',
    name: 'Pop Bounce Text',
    category: 'Kinetic Typography',
    type: 'Text',
    elements: ['text'],
    description: 'Snappy spring bounce entrance for bold hooks.',
    visualMovement: 'Scale overshoot 0.3 -> 1.15 -> 1.0.',
    recommendedDuration: '0.35s - 0.8s',
    defaultDuration: 0.5,
    bestApplication: 'Social hooks, dynamic subtitles',
    settings: ['Duration'],
    keyframesCompatible: true,
  },
  {
    id: 'txt-word-highlight',
    name: 'Word Highlight',
    category: 'Animated Captions',
    type: 'Text',
    elements: ['text'],
    description: 'Highlights each spoken word in sync with audio.',
    visualMovement: 'Active word shifts color and micro-scales.',
    recommendedDuration: 'Clip Duration',
    defaultDuration: 1.0,
    bestApplication: 'Auto-captions, lyrics, Shorts/Reels',
    settings: ['Highlight Color'],
    keyframesCompatible: true,
  },
  {
    id: 'txt-slide-reveal',
    name: 'Mask Slide Reveal',
    category: 'Mask Text Reveal',
    type: 'Text',
    elements: ['text'],
    description: 'Clean lower-third mask wipe reveal.',
    visualMovement: 'Clipped horizontal sweep + subtle tracking settle.',
    recommendedDuration: '0.4s - 1.0s',
    defaultDuration: 0.6,
    bestApplication: 'Broadcast lower thirds, interviews',
    settings: ['Duration'],
    keyframesCompatible: true,
  },
  {
    id: 'txt-fade-out',
    name: 'Text Dissolve Out',
    category: 'Text Exit',
    type: 'Text',
    elements: ['text'],
    description: 'Smooth opacity & slight upward drift exit.',
    visualMovement: 'Alpha 1 -> 0 with -8px Y drift.',
    recommendedDuration: '0.3s - 0.8s',
    defaultDuration: 0.4,
    bestApplication: 'Clean title exits',
    settings: ['Duration'],
    keyframesCompatible: true,
  },
  {
    id: 'in-blur-in',
    name: 'Blur In',
    category: 'Blur Reveal',
    type: 'Text',
    elements: ['text', 'video', 'photo', 'overlay'],
    description: 'Text transitions smoothly from soft optical blur to crisp focus.',
    visualMovement: 'Gaussian blur 18px -> 0px while opacity rises.',
    recommendedDuration: '0.4s - 1.0s',
    defaultDuration: 0.6,
    bestApplication: 'Minimalist titles, cinematic trailers',
    settings: ['Duration'],
    keyframesCompatible: true,
  },
  {
    id: 'in-flicker-in',
    name: 'Flicker In',
    category: 'Electrical Reveal',
    type: 'Text',
    elements: ['text', 'overlay', 'sticker'],
    description: 'Text flashes rapidly several times like a neon tube before locking in.',
    visualMovement: 'Multi-pulse electrical strobe settling solid.',
    recommendedDuration: '0.4s - 0.9s',
    defaultDuration: 0.6,
    bestApplication: 'Neon, Electric, Cyber & Gaming intros',
    settings: ['Duration'],
    keyframesCompatible: true,
  },
  {
    id: 'in-shatter-reveal',
    name: 'Shatter Reveal',
    category: 'Fragment Reveal',
    type: 'Text',
    elements: ['text'],
    description: 'Text reassembles cleanly from scattered geometric shards.',
    visualMovement: 'Scattered rotated slices converge onto glyph baseline.',
    recommendedDuration: '0.5s - 1.2s',
    defaultDuration: 0.75,
    bestApplication: 'Gaming intros, action trailers, kinetic hooks',
    settings: ['Duration'],
    keyframesCompatible: true,
  },
  {
    id: 'in-particle-reveal',
    name: 'Particle Reveal',
    category: 'Particle Reveal',
    type: 'Text',
    elements: ['text'],
    description: 'Text coalesces from glowing flying dust & spark particles.',
    visualMovement: 'Swarming particles condense into illuminated typography.',
    recommendedDuration: '0.6s - 1.4s',
    defaultDuration: 0.85,
    bestApplication: 'Trailers, holographic titles, music lyrics',
    settings: ['Duration'],
    keyframesCompatible: true,
  },
  {
    id: 'in-smoke-reveal',
    name: 'Smoke Reveal',
    category: 'Atmospheric Reveal',
    type: 'Text',
    elements: ['text'],
    description: 'Text emerges mystically through drifting atmospheric smoke.',
    visualMovement: 'Translucent smoke clouds clear while letters sharpen.',
    recommendedDuration: '0.7s - 1.5s',
    defaultDuration: 0.9,
    bestApplication: 'Cinematic drama, thriller titles',
    settings: ['Duration'],
    keyframesCompatible: true,
  },
  {
    id: 'in-light-sweep',
    name: 'Light Sweep In',
    category: 'Specular Reveal',
    type: 'Text',
    elements: ['text'],
    description: 'A diagonal light beam sweeps across to illuminate and reveal the letters.',
    visualMovement: 'Clip wipe + travelling bright specular beam.',
    recommendedDuration: '0.5s - 1.2s',
    defaultDuration: 0.75,
    bestApplication: 'Metallic 3D, holographic & broadcast titles',
    settings: ['Duration'],
    keyframesCompatible: true,
  },
  {
    id: 'in-mask-expansion',
    name: 'Mask Expansion',
    category: 'Mask Text Reveal',
    type: 'Text',
    elements: ['text', 'video', 'photo', 'overlay'],
    description: 'An expanding geometric mask grows outward to unveil the text.',
    visualMovement: 'Radial/rectangular mask expands smoothly 0% -> 100%.',
    recommendedDuration: '0.4s - 1.0s',
    defaultDuration: 0.65,
    bestApplication: 'Lower thirds, clean headlines, promo cards',
    settings: ['Duration'],
    keyframesCompatible: true,
  },
  {
    id: 'in-static-noise',
    name: 'Static Noise Text',
    category: 'Glitch & CRT',
    type: 'Text',
    elements: ['text', 'video', 'photo', 'overlay'],
    description: 'Adds television-style noise and interference to letters, making the title appear unstable.',
    visualMovement: 'Scanline slice tears, analog snow clipped to letters, and phosphor jitter settling crisp.',
    recommendedDuration: '0.5s - 1.4s',
    defaultDuration: 0.9,
    bestApplication: 'VHS edits, analog horror, cyberpunk titles, signal hijack intros',
    settings: ['Duration'],
    keyframesCompatible: true,
  },
  {
    id: 'in-error-text',
    name: 'Error Text Animation',
    category: 'Glitch & Error',
    type: 'Text',
    elements: ['text'],
    description: 'Reveals text with broken characters, digital interruptions, and computer-error styling.',
    visualMovement: 'Broken glyph decoding, warning brackets, fault badge, and digital dropout bursts.',
    recommendedDuration: '0.7s - 1.6s',
    defaultDuration: 1.05,
    bestApplication: 'Tech channels, coding intros, 404/system crash hooks, sci-fi HUDs',
    settings: ['Duration'],
    keyframesCompatible: true,
  },
  {
    id: 'in-rgb-glitch-text',
    name: 'RGB Glitch Text',
    category: 'Glitch & RGB',
    type: 'Text',
    elements: ['text'],
    description: 'Tri-channel cyan/magenta chromatic separation spikes inward before snapping razor sharp.',
    visualMovement: 'Horizontal RGB channel separation with damped high-frequency jitter lock.',
    recommendedDuration: '0.4s - 0.9s',
    defaultDuration: 0.65,
    bestApplication: 'YouTube intros, gaming highlights, cyberpunk titles, Reels hooks',
    settings: ['Duration'],
    keyframesCompatible: true,
  },
  {
    id: 'in-corrupted-text',
    name: 'Corrupted Text',
    category: 'Glitch & Error',
    type: 'Text',
    elements: ['text'],
    description: 'Scrambled block glyphs and data symbols decode left-to-right into crisp letters without HUD chrome.',
    visualMovement: 'Deterministic glyph scrambling settling cleanly character by character.',
    recommendedDuration: '0.6s - 1.3s',
    defaultDuration: 0.95,
    bestApplication: 'Hacker boots, sci-fi teasers, mystery reveals, tech channels',
    settings: ['Duration'],
    keyframesCompatible: true,
  },
  {
    id: 'in-sliced-text-glitch',
    name: 'Sliced Text Glitch',
    category: 'Glitch & Slice',
    type: 'Text',
    elements: ['text'],
    description: 'Splits title into 3 horizontal shear bands that slide opposite directions and slam flush.',
    visualMovement: 'Opposing top/middle/bottom horizontal mask bands snapping aligned with razor flashes.',
    recommendedDuration: '0.35s - 0.8s',
    defaultDuration: 0.55,
    bestApplication: 'Esports logos, trailer chapter hits, action openers',
    settings: ['Duration'],
    keyframesCompatible: true,
  },
  {
    id: 'in-pixel-dissolve',
    name: 'Pixel Dissolve Text',
    category: 'Particle & Pixel',
    type: 'Text',
    elements: ['text'],
    description: 'Text breaks into small square particles that disappear, scatter, or assemble to form the title.',
    visualMovement: 'Offscreen-sampled square pixel tiles fly and rotate inward to assemble into crisp letters.',
    recommendedDuration: '0.6s - 1.6s',
    defaultDuration: 0.95,
    bestApplication: 'Gaming intros, pixel-art reveals, digital transitions, futuristic reels',
    settings: ['Duration'],
    keyframesCompatible: true,
  },
  {
    id: 'out-static-noise',
    name: 'Static Noise Out',
    category: 'Glitch & CRT',
    type: 'Out',
    elements: ['text', 'video', 'photo', 'overlay'],
    description: 'Title dissolves into television snow and unstable horizontal CRT interference.',
    visualMovement: 'Increasing static grain, slice tearing, and signal loss fade-out.',
    recommendedDuration: '0.4s - 1.0s',
    defaultDuration: 0.65,
    bestApplication: 'Broadcast sign-offs, glitch transitions, cliffhanger cuts',
    settings: ['Duration'],
    keyframesCompatible: true,
  },
  {
    id: 'out-pixel-dissolve',
    name: 'Pixel Dissolve Out',
    category: 'Particle & Pixel',
    type: 'Out',
    elements: ['text'],
    description: 'Breaks letters cleanly into scattered square particles that tumble and fade away.',
    visualMovement: 'Staggered square pixel dispersion with cyan/magenta accent sparks.',
    recommendedDuration: '0.5s - 1.4s',
    defaultDuration: 0.85,
    bestApplication: 'Sci-fi outros, gaming title exits, sleek disappearances',
    settings: ['Duration'],
    keyframesCompatible: true,
  },
  {
    id: 'loop-vhs-tracking',
    name: 'CRT Interference',
    category: 'Glitch Loop',
    type: 'Loop',
    elements: ['text', 'video', 'photo', 'overlay'],
    description: 'Continuous subtle analog TV static, rolling sync bar, and unstable tracking flicker.',
    visualMovement: 'Low-amplitude scanline tear pulses + phosphor hum.',
    recommendedDuration: 'Continuous',
    defaultDuration: 1.5,
    bestApplication: 'Found footage, VHS edits, cyberpunk headers',
    settings: ['Loop Speed'],
    keyframesCompatible: true,
  },
  {
    id: 'loop-pixel-dissolve',
    name: 'Pixel Scatter Pulse',
    category: 'Glitch Loop',
    type: 'Loop',
    elements: ['text'],
    description: 'Subtle living dispersion wave where square particles gently breathe around the title.',
    visualMovement: 'Oscillating micro-scatter & crisp re-assembly.',
    recommendedDuration: 'Continuous',
    defaultDuration: 2.0,
    bestApplication: 'Music lyric videos, gaming overlays, digital art',
    settings: ['Loop Speed'],
    keyframesCompatible: true,
  },
  {
    id: 'combo-signal-overload',
    name: 'Signal Overload',
    category: 'Glitch Combo',
    type: 'Combo',
    elements: ['video', 'photo', 'overlay', 'text'],
    description: 'Layered RGB chromatic split, TV interference bursts, and flash spikes across the clip.',
    visualMovement: 'Periodic overload bursts alternating crisp hold with slice-tear surges.',
    recommendedDuration: '1.2s - 3.0s',
    defaultDuration: 2.0,
    bestApplication: 'High-impact beat drops, montage headers, gaming hooks',
    settings: ['Duration'],
    keyframesCompatible: true,
  },
  {
    id: 'combo-rgb-surge',
    name: 'RGB Surge',
    category: 'Glitch Combo',
    type: 'Combo',
    elements: ['video', 'photo', 'overlay', 'text'],
    description: 'Harmonic tri-channel chromatic aberration surge with micro-shake sync stutter.',
    visualMovement: 'Smooth oscillating RGB offset with crisp snap-backs.',
    recommendedDuration: '1.0s - 2.5s',
    defaultDuration: 1.6,
    bestApplication: 'Cyberpunk visuals, EDM edits, tech intros',
    settings: ['Duration'],
    keyframesCompatible: true,
  },

  // F. CAMERA & PHOTO ANIMATIONS
  {
    id: 'cam-dolly-in',
    name: 'Dolly In (Push)',
    category: 'Camera Movement',
    type: 'Camera',
    elements: ['video', 'photo', 'overlay'],
    description: 'Smooth optical push into the frame.',
    visualMovement: 'Continuous linear/ease scale 1.0 -> 1.18.',
    recommendedDuration: 'Full Clip',
    defaultDuration: 4.0,
    bestApplication: 'Intense dialogue, dramatic focus',
    settings: ['Intensity'],
    keyframesCompatible: true,
  },
  {
    id: 'cam-dolly-out',
    name: 'Dolly Out (Pull)',
    category: 'Camera Movement',
    type: 'Camera',
    elements: ['video', 'photo', 'overlay'],
    description: 'Gradual reveal pull-back from 1.18x to 1.0x.',
    visualMovement: 'Scale 1.18 -> 1.0.',
    recommendedDuration: 'Full Clip',
    defaultDuration: 4.0,
    bestApplication: 'Context reveals, ending shots',
    settings: ['Intensity'],
    keyframesCompatible: true,
  },
  {
    id: 'cam-ken-burns',
    name: 'Ken Burns Pan & Zoom',
    category: 'Photo & Camera',
    type: 'Photo',
    elements: ['photo', 'video'],
    description: 'Classic documentary pan + slow zoom on stills.',
    visualMovement: 'Diagonal pan combined with 1.0 -> 1.16 zoom.',
    recommendedDuration: '3.0s - 8.0s',
    defaultDuration: 5.0,
    bestApplication: 'Photo slideshows, documentaries',
    settings: ['Intensity'],
    keyframesCompatible: true,
  },
  {
    id: 'cam-handheld',
    name: 'Handheld Camera',
    category: 'Camera Movement',
    type: 'Camera',
    elements: ['video', 'photo', 'overlay'],
    description: 'Organic natural camera operator drift.',
    visualMovement: 'Low-frequency multi-axis Perlin-like sway.',
    recommendedDuration: 'Full Clip',
    defaultDuration: 4.0,
    bestApplication: 'Vlogs, documentary realism',
    settings: ['Intensity'],
    keyframesCompatible: true,
  },
  {
    id: 'cam-orbit',
    name: 'Orbit & Roll',
    category: '3D Camera',
    type: 'Camera',
    elements: ['video', 'photo', 'overlay'],
    description: 'Cinematic orbital pan with subtle horizon roll.',
    visualMovement: 'Circular X/Y path + ±4° roll.',
    recommendedDuration: 'Full Clip',
    defaultDuration: 4.0,
    bestApplication: 'Product showcases, automotive shots',
    settings: ['Intensity'],
    keyframesCompatible: true,
  },

  // G. OFFLINE AI MOTION
  {
    id: 'ai-depth-parallax',
    name: 'AI Depth Parallax (I2V)',
    category: 'AI Image-to-Video',
    type: 'AI',
    elements: ['photo', 'video'],
    description: 'On-device depth-layer parallax bringing still photos to life.',
    visualMovement: '3D foreground/background separation sweep.',
    recommendedDuration: '3.0s - 6.0s',
    defaultDuration: 4.0,
    bestApplication: 'Still photography to dynamic video',
    settings: ['AI Intensity'],
    keyframesCompatible: true,
  },
  {
    id: 'ai-auto-reframe',
    name: 'AI Auto-Reframe Track',
    category: 'AI Subject Tracking',
    type: 'AI',
    elements: ['video', 'photo'],
    description: 'Local subject-lock framing keeping focal subject centered in 9:16.',
    visualMovement: 'Smooth subject-following horizontal pan.',
    recommendedDuration: 'Full Clip',
    defaultDuration: 4.0,
    bestApplication: 'Converting 16:9 horizontal footage to 9:16 Reels',
    settings: ['AI Intensity'],
    keyframesCompatible: true,
  },
  {
    id: 'ai-lip-sync-bob',
    name: 'AI Avatar Rhythm Sync',
    category: 'AI Character Motion',
    type: 'AI',
    elements: ['photo', 'overlay', 'sticker'],
    description: 'Reactive head/avatar cadence driven by audio track energy.',
    visualMovement: 'Rhythmic micro-scale & tilt pulse synced to voice.',
    recommendedDuration: 'Full Clip',
    defaultDuration: 4.0,
    bestApplication: 'Podcast avatars, AI TTS presenters',
    settings: ['AI Intensity'],
    keyframesCompatible: true,
  },
];

export const ANIMATION_RECIPES: AnimationRecipe[] = [
  {
    id: 'recipe-yt-intro',
    title: 'Cinematic YouTube Intro',
    category: 'YouTube & Storytelling',
    description: 'Dramatic slow push-in with clean fade reveal and smooth exit.',
    inId: 'in-fade-in',
    inDuration: 0.7,
    cameraId: 'cam-dolly-in',
    outId: 'out-fade-out',
    outDuration: 0.5,
    instructions: 'Apply Fade In (0.7s) + Camera Dolly In (full clip) + Fade Out (0.5s). Pair with wide lower-third text.',
  },
  {
    id: 'recipe-gaming-montage',
    title: 'Gaming Montage Impact',
    category: 'Gaming',
    description: 'High-energy glitch entrance, velocity speed ramp, and flash cut.',
    inId: 'in-glitch-in',
    inDuration: 0.4,
    comboId: 'combo-whip-blur',
    outId: 'out-flash-out',
    outDuration: 0.3,
    speedPreset: 'montage',
    instructions: 'Use Glitch In (0.4s) + Montage Speed Curve + Light Flash Out (0.3s) aligned on beat markers.',
  },
  {
    id: 'recipe-product-showcase',
    title: 'Product Macro Presentation',
    category: 'Commercial',
    description: '3D perspective orbit combined with AI depth parallax.',
    inId: 'in-mini-zoom',
    inDuration: 0.5,
    cameraId: 'cam-orbit',
    aiMotionId: 'ai-depth-parallax',
    instructions: 'Combine Mini Zoom (0.5s) + Orbit Camera + AI Depth Parallax at 60% intensity.',
  },
  {
    id: 'recipe-photo-slideshow',
    title: 'Cinematic Photo Slideshow',
    category: 'Photography',
    description: 'Timeless Ken Burns movement with blur-in and dissolve.',
    inId: 'in-zoom-blur',
    inDuration: 0.45,
    cameraId: 'cam-ken-burns',
    outId: 'out-blur-out',
    outDuration: 0.5,
    instructions: 'Set photo clip to 4.5s, apply Zoom In Blur + Ken Burns + Blur Out.',
  },
  {
    id: 'recipe-tiktok-viral',
    title: 'TikTok / Reels Velocity Hook',
    category: 'Social Media',
    description: 'Attention-grabbing bounce entrance with bullet speed ramp.',
    inId: 'in-pop-in',
    inDuration: 0.35,
    loopId: 'loop-pulse',
    speedPreset: 'bullet',
    instructions: 'Apply Pop In (0.35s) on hook clip + Bullet speed curve + Word Highlight auto-captions.',
  },
  {
    id: 'recipe-logo-reveal',
    title: '3D Logo Reveal & Outro',
    category: 'Branding',
    description: 'Clean 3D flip entrance with floating loop.',
    inId: 'in-flip-in',
    inDuration: 0.6,
    loopId: 'loop-float',
    outId: 'out-zoom-out',
    outDuration: 0.45,
    instructions: 'Apply 3D Flip In (0.6s) + Floating Loop + Zoom Out (0.45s) on PNG logo overlay.',
  },
  {
    id: 'recipe-signal-hijack',
    title: 'Signal Hijack (Static Glitch Combo)',
    category: 'Glitch Combos',
    description: 'TV static reveal layered with CRT tracking interference and pixel dissolve exit.',
    inId: 'in-static-noise',
    inDuration: 0.9,
    loopId: 'loop-vhs-tracking',
    outId: 'out-pixel-dissolve',
    outDuration: 0.7,
    instructions: 'Stacks Static Noise In (0.9s) + CRT Interference Loop + Pixel Dissolve Out (0.7s). Best with VHS Static style.',
  },
  {
    id: 'recipe-system-crash',
    title: 'System Crash 404 (Error Combo)',
    category: 'Glitch Combos',
    description: 'Computer-error character decode with neon flicker and glitch tear exit.',
    inId: 'in-error-text',
    inDuration: 1.05,
    loopId: 'loop-flicker',
    outId: 'out-glitch-out',
    outDuration: 0.5,
    instructions: 'Combines Error Text Animation (1.05s) + Neon Flicker + Glitch Out. Pairs with System Error style.',
  },
  {
    id: 'recipe-cyber-overload',
    title: 'Cyber Overload (RGB Surge Combo)',
    category: 'Glitch Combos',
    description: 'Glitch entrance paired with Signal Overload bursts, speed ramp, and static loss exit.',
    inId: 'in-glitch-in',
    inDuration: 0.55,
    comboId: 'combo-signal-overload',
    outId: 'out-static-noise',
    outDuration: 0.65,
    speedPreset: 'montage',
    instructions: 'Combines Glitch In + Signal Overload Combo + Static Noise Out + Montage speed curve.',
  },
];

export interface EvaluatedAnimTransform {
  offsetX: number; // normalized canvas fraction
  offsetY: number;
  scaleX: number;
  scaleY: number;
  rotation: number; // degrees
  opacity: number; // 0..1
  blur: number; // px
  clipPercent: number; // 0..1 horizontal reveal
  glitchOffset: number; // px
  flashAlpha: number; // 0..1 white flash overlay
  typewriterRatio: number; // 0..1
  shatterProgress: number; // 0..1 (1 = assembled)
  particleProgress: number; // 0..1 (1 = settled)
  smokeProgress: number; // 0..1 (1 = smoke cleared)
  lightSweepProgress: number; // -1 = inactive, 0..1 = sweep position
  maskExpandProgress: number; // 0..1 (1 = full)
  staticNoiseIntensity: number; // 0..1 TV noise & interference strength
  errorTextProgress: number; // -1 = inactive, 0..1 broken-char decode progress (with HUD)
  corruptedTextProgress: number; // -1 = inactive, 0..1 broken-char decode (no error badge)
  slicedTextProgress: number; // -1 = inactive, 0..1 3-band horizontal slice shear settle
  pixelDissolveAmount: number; // 0 = crisp assembled text, 1 = completely dissolved particles
  rgbSplitAmount: number; // 0..1 extra RGB chromatic aberration surge
}

export function evaluateClipAnimationTransform(
  clip: Clip,
  localTime: number
): EvaluatedAnimTransform {
  const anim: ClipAnimationConfig = clip.animation;
  const dur = Math.max(0.1, clip.duration);
  const t = Math.min(dur, Math.max(0, localTime));

  const res: EvaluatedAnimTransform = {
    offsetX: 0,
    offsetY: 0,
    scaleX: 1,
    scaleY: 1,
    rotation: 0,
    opacity: 1,
    blur: 0,
    clipPercent: 1,
    glitchOffset: 0,
    flashAlpha: 0,
    typewriterRatio: 1,
    shatterProgress: 1,
    particleProgress: 1,
    smokeProgress: 1,
    lightSweepProgress: -1,
    maskExpandProgress: 1,
    staticNoiseIntensity: 0,
    errorTextProgress: -1,
    corruptedTextProgress: -1,
    slicedTextProgress: -1,
    pixelDissolveAmount: 0,
    rgbSplitAmount: 0,
  };

  // 1. IN ANIMATION
  if (anim.inId && anim.inDuration > 0 && t < anim.inDuration) {
    const p = Math.min(1, t / Math.max(0.05, anim.inDuration));
    const easeOut = 1 - Math.pow(1 - p, 3);
    switch (anim.inId) {
      case 'in-fade-in':
        res.opacity *= 0.12 + 0.88 * p;
        break;
      case 'in-zoom-in':
        res.scaleX *= 0.68 + 0.32 * easeOut;
        res.scaleY *= 0.68 + 0.32 * easeOut;
        res.opacity *= Math.min(1, 0.35 + p * 1.4);
        break;
      case 'in-mini-zoom':
        res.scaleX *= 1.18 - 0.18 * easeOut;
        res.scaleY *= 1.18 - 0.18 * easeOut;
        break;
      case 'in-zoom-blur':
        res.scaleX *= 1.38 - 0.38 * easeOut;
        res.scaleY *= 1.38 - 0.38 * easeOut;
        res.blur += (1 - easeOut) * 14;
        break;
      case 'in-slide-left':
        res.offsetX += (1 - easeOut) * 0.9;
        break;
      case 'in-slide-right':
        res.offsetX -= (1 - easeOut) * 0.9;
        break;
      case 'in-slide-up':
        res.offsetY += (1 - easeOut) * 0.9;
        break;
      case 'in-slide-down':
        res.offsetY -= (1 - easeOut) * 0.9;
        break;
      case 'in-bounce-in':
      case 'txt-pop-bounce': {
        const s = p < 0.6 ? (p / 0.6) * 1.14 : 1.14 - ((p - 0.6) / 0.4) * 0.14;
        res.scaleX *= Math.max(0.1, s);
        res.scaleY *= Math.max(0.1, s);
        res.opacity *= Math.min(1, p * 2.5);
        break;
      }
      case 'in-pop-in': {
        const s = 0.25 + 0.75 * easeOut + Math.sin(p * Math.PI) * 0.12;
        res.scaleX *= s;
        res.scaleY *= s;
        break;
      }
      case 'in-drop-in':
        res.offsetY -= (1 - easeOut) * 0.85;
        res.scaleY *= 1 + (1 - p) * 0.15;
        break;
      case 'in-rotate-in':
        res.rotation += (1 - easeOut) * -45;
        res.scaleX *= 0.6 + 0.4 * easeOut;
        res.scaleY *= 0.6 + 0.4 * easeOut;
        break;
      case 'in-spin-in':
        res.rotation += (1 - easeOut) * -360;
        res.scaleX *= 0.4 + 0.6 * easeOut;
        res.scaleY *= 0.4 + 0.6 * easeOut;
        break;
      case 'in-flip-in':
        res.scaleX *= Math.max(0.05, Math.sin(p * (Math.PI / 2)));
        break;
      case 'in-swing-in':
        res.rotation += Math.sin(p * Math.PI * 2.5) * (1 - p) * 22;
        break;
      case 'in-shake-in':
        res.offsetX += Math.sin(p * Math.PI * 8) * (1 - p) * 0.06;
        res.offsetY += Math.cos(p * Math.PI * 6) * (1 - p) * 0.04;
        break;
      case 'in-elastic-in':
        res.scaleX *= 1 + Math.sin(p * Math.PI * 3) * (1 - p) * 0.35;
        res.scaleY *= 1 - Math.sin(p * Math.PI * 3) * (1 - p) * 0.25;
        break;
      case 'in-wipe-in':
      case 'txt-slide-reveal':
        res.clipPercent = Math.max(0.02, easeOut);
        break;
      case 'in-glitch-in':
        res.glitchOffset += (1 - p) * Math.sin(p * 42) * 18;
        res.opacity *= p > 0.15 ? 1 : 0.4;
        break;
      case 'in-flash-in':
        res.flashAlpha += Math.max(0, 1 - p * 1.4) * 0.92;
        res.scaleX *= 1.12 - 0.12 * easeOut;
        res.scaleY *= 1.12 - 0.12 * easeOut;
        break;
      case 'in-blur-in':
        res.blur += (1 - easeOut) * 18;
        res.opacity *= Math.min(1, 0.2 + p * 0.95);
        res.scaleX *= 1.06 - 0.06 * easeOut;
        res.scaleY *= 1.06 - 0.06 * easeOut;
        break;
      case 'in-flicker-in': {
        // Multi-pulse electrical tube strike before locking solid after 78%
        const flicker =
          p < 0.78
            ? Math.sin(p * 42) > 0.05
              ? 0.95
              : 0.12
            : 1;
        res.opacity *= flicker;
        res.glitchOffset += p < 0.65 ? Math.sin(p * 55) * 3 : 0;
        break;
      }
      case 'in-shatter-reveal':
        res.shatterProgress = easeOut;
        res.opacity *= Math.min(1, 0.25 + p * 1.2);
        break;
      case 'in-particle-reveal':
        res.particleProgress = easeOut;
        res.opacity *= Math.min(1, 0.15 + p * 1.1);
        break;
      case 'in-smoke-reveal':
        res.smokeProgress = easeOut;
        res.blur += (1 - easeOut) * 9;
        res.opacity *= Math.min(1, 0.12 + p * 1.05);
        break;
      case 'in-light-sweep':
        res.lightSweepProgress = easeOut;
        res.clipPercent = Math.min(1, Math.max(0.05, easeOut * 1.05));
        break;
      case 'in-mask-expansion':
        res.maskExpandProgress = Math.max(0.03, easeOut);
        break;
      case 'in-static-noise': {
        // High TV snow & CRT instability tapering cleanly into sharp signal lock
        const decay = Math.pow(1 - p, 1.35);
        res.staticNoiseIntensity = Math.max(res.staticNoiseIntensity, Math.min(1, decay * 1.12));
        res.glitchOffset += decay * Math.sin(p * 68) * 14;
        res.rgbSplitAmount = Math.max(res.rgbSplitAmount, decay * 0.72);
        res.opacity *= p < 0.14 ? (Math.sin(p * 95) > 0 ? 0.92 : 0.38) : 1;
        break;
      }
      case 'in-error-text': {
        res.errorTextProgress = p;
        // Brief digital interruption stutter shifts during decode
        const stutter = Math.sin(p * 52) * Math.cos(p * 19);
        if (Math.abs(stutter) > 0.78 && p < 0.76) {
          res.offsetX += stutter * 0.018;
          res.glitchOffset += stutter * 14;
          res.rgbSplitAmount = Math.max(res.rgbSplitAmount, 0.85);
        }
        res.opacity *= p < 0.12 ? 0.55 + p * 3.5 : 1;
        break;
      }
      case 'in-rgb-glitch-text': {
        const decay = Math.pow(1 - p, 1.3);
        const snap = Math.sin(p * 64) * Math.cos(p * 23);
        res.rgbSplitAmount = Math.max(res.rgbSplitAmount, Math.min(1, 0.25 + decay * 1.15));
        res.glitchOffset += decay * snap * 22;
        res.offsetX += decay * snap * 0.012;
        res.scaleX *= 1 + decay * 0.08;
        res.opacity *= p < 0.08 ? 0.55 + p * 5 : 1;
        break;
      }
      case 'in-corrupted-text': {
        res.corruptedTextProgress = p;
        const burst = Math.sin(p * 48) * Math.cos(p * 17);
        if (Math.abs(burst) > 0.72 && p < 0.78) {
          res.rgbSplitAmount = Math.max(res.rgbSplitAmount, 0.55);
          res.glitchOffset += burst * 9;
        }
        res.opacity *= p < 0.1 ? 0.5 + p * 5 : 1;
        break;
      }
      case 'in-sliced-text-glitch': {
        res.slicedTextProgress = p;
        const decay = Math.pow(1 - p, 1.5);
        res.rgbSplitAmount = Math.max(res.rgbSplitAmount, decay * 0.65);
        res.scaleX *= 1.08 - 0.08 * easeOut;
        res.opacity *= p < 0.1 ? 0.4 + p * 6 : 1;
        break;
      }
      case 'in-pixel-dissolve':
        // Starts fully scattered (1.0) and smoothly assembles into crisp text (0.0)
        res.pixelDissolveAmount = Math.max(res.pixelDissolveAmount, Math.pow(1 - p, 1.45));
        break;
      case 'txt-typewriter':
        res.typewriterRatio = Math.max(0.05, p);
        break;
    }
  }

  // 2. OUT ANIMATION
  const outStart = Math.max(0, dur - anim.outDuration);
  if (anim.outId && anim.outDuration > 0 && t > outStart) {
    const p = Math.min(1, (t - outStart) / Math.max(0.05, anim.outDuration));
    const easeIn = p * p * p;
    switch (anim.outId) {
      case 'out-fade-out':
      case 'txt-fade-out':
        res.opacity *= 1 - p;
        if (anim.outId === 'txt-fade-out') res.offsetY -= p * 0.04;
        break;
      case 'out-zoom-out':
        res.scaleX *= 1 - 0.65 * easeIn;
        res.scaleY *= 1 - 0.65 * easeIn;
        res.opacity *= 1 - p;
        break;
      case 'out-slide-left':
        res.offsetX -= easeIn * 0.95;
        break;
      case 'out-slide-right':
        res.offsetX += easeIn * 0.95;
        break;
      case 'out-slide-up':
        res.offsetY -= easeIn * 0.95;
        break;
      case 'out-slide-down':
        res.offsetY += easeIn * 0.95;
        break;
      case 'out-pop-out': {
        const s = p < 0.3 ? 1 + (p / 0.3) * 0.12 : Math.max(0, 1.12 * (1 - (p - 0.3) / 0.7));
        res.scaleX *= s;
        res.scaleY *= s;
        break;
      }
      case 'out-spin-out':
        res.rotation += easeIn * 360;
        res.scaleX *= 1 - 0.7 * easeIn;
        res.scaleY *= 1 - 0.7 * easeIn;
        res.opacity *= 1 - p;
        break;
      case 'out-blur-out':
        res.blur += p * 18;
        res.opacity *= 1 - p;
        break;
      case 'out-glitch-out':
        res.glitchOffset += p * Math.sin(p * 45) * 22;
        res.opacity *= 1 - p;
        break;
      case 'out-flash-out':
        res.flashAlpha += p * 0.9;
        res.opacity *= 1 - p * 0.6;
        break;
      case 'out-static-noise':
        res.staticNoiseIntensity = Math.max(res.staticNoiseIntensity, Math.min(1, p * 1.15));
        res.glitchOffset += p * Math.sin(p * 62) * 18;
        res.rgbSplitAmount = Math.max(res.rgbSplitAmount, p * 0.85);
        res.opacity *= 1 - Math.pow(p, 2.2) * 0.92;
        break;
      case 'out-pixel-dissolve':
        res.pixelDissolveAmount = Math.max(res.pixelDissolveAmount, Math.pow(p, 1.15));
        break;
    }
  }

  // 3. COMBO ANIMATION
  if (anim.comboId) {
    const p = t / dur;
    switch (anim.comboId) {
      case 'combo-pendulum-zoom':
        res.scaleX *= 1 + 0.15 * Math.sin(p * Math.PI);
        res.scaleY *= 1 + 0.15 * Math.sin(p * Math.PI);
        res.rotation += Math.sin(p * Math.PI * 2) * 8;
        break;
      case 'combo-zoom-spin':
        if (p < 0.25) res.rotation -= (1 - p / 0.25) * 180;
        if (p > 0.75) res.rotation += ((p - 0.75) / 0.25) * 180;
        res.scaleX *= 1 + Math.sin(p * Math.PI) * 0.2;
        res.scaleY *= 1 + Math.sin(p * Math.PI) * 0.2;
        break;
      case 'combo-cube-flip': {
        const edge = p < 0.2 ? p / 0.2 : p > 0.8 ? (1 - p) / 0.2 : 1;
        res.scaleX *= Math.max(0.08, edge);
        break;
      }
      case 'combo-whip-blur':
        if (p < 0.2) {
          res.offsetX += (1 - p / 0.2) * 0.5;
          res.blur += (1 - p / 0.2) * 10;
        } else if (p > 0.8) {
          const ep = (p - 0.8) / 0.2;
          res.offsetX -= ep * 0.5;
          res.blur += ep * 10;
        }
        break;
      case 'combo-distortion-wave':
        res.scaleX *= 1 + Math.sin(p * Math.PI * 4) * 0.08;
        res.scaleY *= 1 - Math.sin(p * Math.PI * 4) * 0.08;
        break;
      case 'combo-signal-overload': {
        // Periodic high-energy glitch bursts interspersed with clean sharp holds
        const burst = Math.sin(p * Math.PI * 6);
        const active = burst > 0.58 ? (burst - 0.58) / 0.42 : 0;
        if (active > 0) {
          res.staticNoiseIntensity = Math.max(res.staticNoiseIntensity, active * 0.78);
          res.rgbSplitAmount = Math.max(res.rgbSplitAmount, active * 0.95);
          res.glitchOffset += Math.sin(t * 70) * 16 * active;
          res.flashAlpha += active > 0.82 ? (active - 0.82) * 1.8 : 0;
          res.scaleX *= 1 + active * 0.05;
        }
        break;
      }
      case 'combo-rgb-surge': {
        const wave = Math.abs(Math.sin(p * Math.PI * 4));
        const surge = wave > 0.55 ? (wave - 0.55) / 0.45 : 0;
        res.rgbSplitAmount = Math.max(res.rgbSplitAmount, surge * 0.9);
        res.glitchOffset += Math.sin(t * 44) * 9 * surge;
        res.offsetX += Math.sin(t * 28) * 0.008 * surge;
        break;
      }
    }
  }

  // 4. LOOP ANIMATION
  if (anim.loopId) {
    const phase = t * anim.loopSpeed * Math.PI * 2;
    switch (anim.loopId) {
      case 'loop-pulse': {
        const s = 1 + Math.sin(phase) * 0.06;
        res.scaleX *= s;
        res.scaleY *= s;
        break;
      }
      case 'loop-breathe': {
        const s = 1 + Math.sin(phase * 0.5) * 0.04;
        res.scaleX *= s;
        res.scaleY *= s;
        res.opacity *= 0.92 + 0.08 * Math.cos(phase * 0.5);
        break;
      }
      case 'loop-float':
        res.offsetY += Math.sin(phase * 0.6) * 0.025;
        res.offsetX += Math.cos(phase * 0.4) * 0.015;
        break;
      case 'loop-shake':
        res.offsetX += Math.sin(phase * 3.1) * 0.014;
        res.offsetY += Math.cos(phase * 2.7) * 0.014;
        res.rotation += Math.sin(phase * 2.3) * 1.2;
        break;
      case 'loop-swing':
        res.rotation += Math.sin(phase * 0.7) * 6;
        break;
      case 'loop-rotate':
        res.rotation += (t * anim.loopSpeed * 120) % 360;
        break;
      case 'loop-flicker':
        res.opacity *= Math.sin(phase * 4.5) > -0.7 ? 1 : 0.45;
        break;
      case 'loop-vhs-tracking': {
        const trackPulse = Math.pow(Math.max(0, Math.sin(phase * 0.9)), 4);
        res.staticNoiseIntensity = Math.max(res.staticNoiseIntensity, 0.22 + trackPulse * 0.46);
        res.rgbSplitAmount = Math.max(res.rgbSplitAmount, 0.16 + trackPulse * 0.35);
        res.glitchOffset += trackPulse * Math.sin(t * 48) * 8;
        break;
      }
      case 'loop-pixel-dissolve': {
        const pulse = Math.pow(Math.max(0, Math.sin(phase * 0.55)), 3);
        res.pixelDissolveAmount = Math.max(res.pixelDissolveAmount, pulse * 0.42);
        break;
      }
    }
  }

  // 5. CAMERA & AI MOTION
  const pClip = t / dur;
  const camK = anim.cameraIntensity ?? 0.6;
  switch (anim.cameraId) {
    case 'cam-dolly-in': {
      const s = 1 + pClip * 0.22 * camK;
      res.scaleX *= s;
      res.scaleY *= s;
      break;
    }
    case 'cam-dolly-out': {
      const s = 1 + (1 - pClip) * 0.22 * camK;
      res.scaleX *= s;
      res.scaleY *= s;
      break;
    }
    case 'cam-ken-burns': {
      const s = 1 + pClip * 0.2 * camK;
      res.scaleX *= s;
      res.scaleY *= s;
      res.offsetX += (pClip - 0.5) * 0.08 * camK;
      res.offsetY += (pClip - 0.5) * 0.05 * camK;
      break;
    }
    case 'cam-handheld':
      res.offsetX += Math.sin(t * 2.1) * 0.012 * camK;
      res.offsetY += Math.cos(t * 1.7) * 0.012 * camK;
      res.rotation += Math.sin(t * 1.3) * 1.1 * camK;
      break;
    case 'cam-orbit':
      res.offsetX += Math.sin(pClip * Math.PI * 2) * 0.03 * camK;
      res.rotation += Math.sin(pClip * Math.PI * 2) * 3.5 * camK;
      res.scaleX *= 1.08;
      res.scaleY *= 1.08;
      break;
  }

  const aiK = anim.aiMotionIntensity ?? 0.5;
  switch (anim.aiMotionId) {
    case 'ai-depth-parallax': {
      const s = 1.06 + Math.sin(pClip * Math.PI) * 0.12 * aiK;
      res.scaleX *= s;
      res.scaleY *= s;
      res.offsetX += Math.sin(pClip * Math.PI * 1.5) * 0.03 * aiK;
      break;
    }
    case 'ai-auto-reframe':
      res.offsetX += Math.sin(pClip * Math.PI) * 0.04 * aiK;
      res.scaleX *= 1.12;
      res.scaleY *= 1.12;
      break;
    case 'ai-lip-sync-bob':
      res.offsetY += Math.abs(Math.sin(t * 9)) * -0.012 * aiK;
      res.scaleY *= 1 + Math.abs(Math.sin(t * 9)) * 0.02 * aiK;
      break;
  }

  return res;
}
