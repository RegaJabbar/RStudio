import {
  createDefaultEffectParams,
  type EffectAvailability,
  type EffectControlKey,
  type EffectDefinition,
  type EffectMediaType,
  type EffectParams,
  type EffectPerformance,
  type EffectRendererFamily,
  type EffectSection,
  type EffectTier,
} from './effectTypes';

export interface EffectQueryOptions {
  section?: EffectSection | 'all';
  category?: string;
  query?: string;
  favoritesOnly?: boolean;
  favoriteIds?: string[];
  recentOnly?: boolean;
  recentIds?: string[];
  trendingOnly?: boolean;
  tier?: 'all' | 'free' | 'pro';
  sort?: 'featured' | 'name' | 'trending';
}

export const VIDEO_EFFECT_CATEGORIES: string[] = [
  'Trending',
  'Opening & Closing',
  'Lens',
  'Nightclub',
  'Light',
  'Retro',
  'Glitch',
  'Scan',
  'Star',
  'Distortion',
  'Spark',
  'Vlog',
  'Love',
  'Nature',
  'Butterfly',
  'Motion',
  'TV',
  'Celebrate',
  'D3D',
  'Cartoon',
  'Split',
  'Texture',
  'Halloween',
];

export const BODY_EFFECT_CATEGORIES: string[] = [
  'Clone',
  'Hallucination',
  'Stroke',
  'Hair Salon',
  'Role',
  'Glowing Lines',
  'Superpowers',
  'Portrait',
  'Mask',
  'Funny Faces',
  'Selfie',
  'Dark',
  'Background',
  'Mood',
  'Image',
];

export const PHOTO_EFFECT_CATEGORIES: string[] = [
  'AI Painting',
  'AI Photo',
  'Particle Effects',
  'Expressions',
  'Motion',
  'Split',
  'Portrait',
  'Face Swap',
  'Scene Swap',
];

export const AI_EFFECT_CATEGORIES: string[] = [
  'Trending',
  'Painting',
  'Comics',
  'Anime',
  'Portrait',
  'Fantasy',
  'Cinematic',
  'Transformation',
  'Animation',
  'Background',
];

const CATEGORY_CONTROLS: Record<EffectRendererFamily, EffectControlKey[]> = {
  pulse: ['intensity', 'speed', 'scale', 'brightness', 'glowStrength', 'blendMode', 'opacity'],
  whiplash: ['intensity', 'speed', 'direction', 'motionStrength', 'blur', 'opacity'],
  'shake-zoom': ['intensity', 'speed', 'scale', 'motionStrength', 'rotation', 'blur', 'opacity'],
  flash: ['intensity', 'speed', 'brightness', 'color', 'glowStrength', 'blendMode', 'opacity'],
  ghost: ['intensity', 'speed', 'motionStrength', 'posX', 'posY', 'blur', 'opacity'],
  hdr: ['intensity', 'contrast', 'saturation', 'brightness', 'glowStrength', 'opacity'],
  shockwave: ['intensity', 'speed', 'scale', 'posX', 'posY', 'motionStrength', 'opacity'],
  'color-shift': ['intensity', 'speed', 'saturation', 'contrast', 'color', 'blendMode', 'opacity'],
  'opening-reveal': ['intensity', 'speed', 'blur', 'brightness', 'color', 'direction', 'opacity'],
  'lens-optics': ['intensity', 'scale', 'blur', 'posX', 'posY', 'glowStrength', 'opacity'],
  anamorphic: ['intensity', 'color', 'glowStrength', 'brightness', 'rotation', 'blendMode', 'opacity'],
  bokeh: ['intensity', 'blur', 'particleDensity', 'particleSize', 'glowStrength', 'color', 'opacity'],
  'tilt-shift': ['intensity', 'blur', 'scale', 'posY', 'rotation', 'contrast', 'opacity'],
  nightclub: ['intensity', 'speed', 'color', 'glowStrength', 'brightness', 'blendMode', 'opacity'],
  'light-rays': ['intensity', 'posX', 'posY', 'direction', 'color', 'glowStrength', 'blendMode', 'opacity'],
  'light-leak': ['intensity', 'speed', 'color', 'glowStrength', 'brightness', 'blendMode', 'opacity'],
  sparkle: ['intensity', 'speed', 'particleDensity', 'particleSize', 'glowStrength', 'color', 'opacity'],
  'retro-film': ['intensity', 'contrast', 'saturation', 'brightness', 'particleDensity', 'color', 'opacity'],
  vhs: ['intensity', 'speed', 'motionStrength', 'saturation', 'color', 'particleDensity', 'opacity'],
  'crt-tv': ['intensity', 'contrast', 'color', 'scale', 'glowStrength', 'speed', 'opacity'],
  'glitch-digital': ['intensity', 'speed', 'motionStrength', 'color', 'scale', 'opacity'],
  scan: ['intensity', 'speed', 'color', 'direction', 'glowStrength', 'blendMode', 'opacity'],
  stars: ['intensity', 'speed', 'particleDensity', 'particleSize', 'color', 'glowStrength', 'opacity'],
  'distortion-warp': ['intensity', 'speed', 'scale', 'motionStrength', 'posX', 'posY', 'opacity'],
  kaleidoscope: ['intensity', 'scale', 'rotation', 'speed', 'posX', 'posY', 'opacity'],
  'mirror-split': ['intensity', 'scale', 'rotation', 'posX', 'posY', 'color', 'opacity'],
  'particle-system': ['intensity', 'speed', 'particleDensity', 'particleSize', 'color', 'glowStrength', 'blendMode', 'opacity'],
  'nature-weather': ['intensity', 'speed', 'particleDensity', 'particleSize', 'direction', 'color', 'opacity'],
  butterflies: ['intensity', 'speed', 'particleDensity', 'particleSize', 'color', 'glowStrength', 'opacity'],
  'motion-lines': ['intensity', 'speed', 'direction', 'motionStrength', 'blur', 'color', 'opacity'],
  'confetti-fireworks': ['intensity', 'speed', 'particleDensity', 'particleSize', 'color', 'glowStrength', 'opacity'],
  'd3d-transform': ['intensity', 'speed', 'scale', 'rotation', 'posX', 'posY', 'opacity'],
  'cartoon-art': ['intensity', 'contrast', 'saturation', 'brightness', 'color', 'opacity'],
  'texture-overlay': ['intensity', 'scale', 'contrast', 'particleDensity', 'blendMode', 'opacity'],
  halloween: ['intensity', 'speed', 'color', 'particleDensity', 'glowStrength', 'contrast', 'opacity'],
  'body-clone': ['intensity', 'speed', 'posX', 'posY', 'scale', 'motionStrength', 'opacity'],
  'body-stroke': ['intensity', 'speed', 'color', 'glowStrength', 'scale', 'blendMode', 'opacity'],
  'body-hallucination': ['intensity', 'speed', 'motionStrength', 'saturation', 'color', 'blur', 'opacity'],
  'body-hair': ['intensity', 'color', 'saturation', 'brightness', 'glowStrength', 'opacity'],
  'body-role': ['intensity', 'color', 'glowStrength', 'contrast', 'particleDensity', 'opacity'],
  'body-energy': ['intensity', 'speed', 'color', 'glowStrength', 'particleDensity', 'particleSize', 'opacity'],
  'body-portrait': ['intensity', 'blur', 'brightness', 'contrast', 'saturation', 'glowStrength', 'color', 'opacity'],
  'body-mask': ['intensity', 'scale', 'color', 'contrast', 'glowStrength', 'opacity'],
  'body-funny': ['intensity', 'scale', 'posX', 'posY', 'motionStrength', 'opacity'],
  'body-background': ['intensity', 'blur', 'brightness', 'contrast', 'color', 'opacity'],
  'body-mood': ['intensity', 'color', 'brightness', 'contrast', 'saturation', 'glowStrength', 'opacity'],
  'photo-motion': ['intensity', 'speed', 'scale', 'posX', 'posY', 'direction', 'motionStrength', 'opacity'],
  'photo-scene': ['intensity', 'color', 'brightness', 'contrast', 'saturation', 'glowStrength', 'opacity'],
  'ai-model': ['intensity', 'color', 'contrast', 'saturation', 'opacity'],
};

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

let seedSeq = 101;
const usedIds = new Set<string>();

interface FxSpec {
  name: string;
  desc: string;
  variant: string;
  family?: EffectRendererFamily;
  color?: string;
  params?: Partial<EffectParams>;
  controls?: EffectControlKey[];
  trending?: boolean;
  tier?: EffectTier;
  perf?: EffectPerformance;
  availability?: EffectAvailability;
  deps?: string[];
  media?: EffectMediaType;
  tags?: string[];
  id?: string;
  subcategory?: string;
  legacyGlitchKind?: string;
  downloadableAsset?: string;
}

function makeFx(
  section: EffectSection,
  category: string,
  defaultFamily: EffectRendererFamily,
  defaultType: EffectDefinition['type'],
  defaultColor: string,
  defaultMedia: EffectMediaType,
  spec: FxSpec,
  defaultPerf: EffectPerformance = 'light',
): EffectDefinition {
  const family = spec.family ?? defaultFamily;
  const baseId =
    spec.id ??
    `${section === 'video' ? 'vid' : section === 'body' ? 'body' : section === 'photo' ? 'pho' : 'ai'}-${slugify(category)}-${slugify(spec.name)}`;
  let id = baseId;
  let dup = 2;
  while (usedIds.has(id)) {
    id = `${baseId}-${dup++}`;
  }
  usedIds.add(id);

  const color = spec.color ?? defaultColor;
  const seed = seedSeq++;
  const availability = spec.availability ?? 'available';
  const defaultParams = createDefaultEffectParams({
    color,
    seed,
    ...(spec.params ?? {}),
  });

  const baseTags = [
    section,
    category.toLowerCase(),
    family,
    ...spec.name.toLowerCase().split(/\s+/),
    ...(spec.tags ?? []),
  ];

  return {
    id,
    name: spec.name,
    section,
    category,
    subcategory: spec.subcategory,
    description: spec.desc,
    type: availability === 'requires-model' ? 'ai' : defaultType,
    family,
    variant: spec.variant,
    defaultParams,
    defaultIntensity: defaultParams.intensity,
    controls: spec.controls ?? CATEGORY_CONTROLS[family],
    supportedMedia: spec.media ?? defaultMedia,
    dependencies: spec.deps ?? (availability === 'requires-model' ? ['External generative AI model pack'] : []),
    performance: spec.perf ?? defaultPerf,
    tier: spec.tier ?? 'free',
    version: '1.0.0',
    availability,
    trending: spec.trending ?? false,
    tags: Array.from(new Set(baseTags)),
    accentHex: color,
    downloadableAsset: spec.downloadableAsset,
    legacyGlitchKind: spec.legacyGlitchKind,
  };
}

function buildGroup(
  section: EffectSection,
  category: string,
  family: EffectRendererFamily,
  type: EffectDefinition['type'],
  color: string,
  media: EffectMediaType,
  specs: FxSpec[],
  perf: EffectPerformance = 'light',
): EffectDefinition[] {
  return specs.map((s) => makeFx(section, category, family, type, color, media, s, perf));
}

// Legacy 3 atmospheric overlays preserved with exact existing IDs
const LEGACY_ATMOSPHERIC: EffectDefinition[] = [
  makeFx('video', 'Light', 'light-leak', 'overlay', '#FB923C', 'both', {
    id: 'light-leak',
    name: 'Light Leak',
    desc: 'Warm cinematic film light flare sweeping softly across the frame.',
    variant: 'warm-edge',
    params: { color: '#FB923C', glowStrength: 65, intensity: 0.9 },
    trending: true,
    tags: ['flare', 'film', 'warm', 'cinema'],
  }),
  makeFx('video', 'Light', 'light-leak', 'overlay', '#FDE68A', 'both', {
    id: 'warm-bloom',
    name: 'Warm Bloom',
    desc: 'Golden soft highlight halation that wraps bright areas in warm glow.',
    variant: 'bloom',
    params: { color: '#FDE68A', glowStrength: 70, brightness: 10, intensity: 0.9 },
    tags: ['bloom', 'golden', 'glow', 'soft'],
  }),
  makeFx('video', 'Lens', 'lens-optics', 'post-process', '#475569', 'both', {
    id: 'soft-vignette',
    name: 'Soft Vignette',
    desc: 'Subtle cinematic corner falloff that centers focus on your subject.',
    variant: 'vignette-soft',
    params: { color: '#0F172A', intensity: 0.95, scale: 1.0 },
    tags: ['vignette', 'edge', 'dark', 'cinema'],
  }),
];

// =========================================================================
// PART 1: VIDEO EFFECTS (23 Categories)
// =========================================================================
const VIDEO_EFFECTS: EffectDefinition[] = [
  ...LEGACY_ATMOSPHERIC,

  // 1. Trending (12)
  ...buildGroup('video', 'Trending', 'pulse', 'motion', '#F43F5E', 'both', [
    { name: 'Throb', desc: 'Creates rhythmic pulsing and expansion.', variant: 'throb', trending: true, params: { speed: 1.25, scale: 1.15 } },
    { name: 'Whiplash', desc: 'Creates rapid directional motion and blur.', variant: 'whiplash', family: 'whiplash', color: '#38BDF8', trending: true, params: { motionStrength: 75, direction: 0 } },
    { name: 'Zoom Shake', desc: 'Adds dynamic zooming and camera shake.', variant: 'zoom-shake', family: 'shake-zoom', color: '#F59E0B', trending: true, params: { speed: 1.4, motionStrength: 70, scale: 1.15 } },
    { name: 'Flash', desc: 'Creates bright instantaneous light flashes.', variant: 'white-flash', family: 'flash', color: '#FFFFFF', trending: true, params: { speed: 1.3, brightness: 35 } },
    { name: 'Velocity', desc: 'Creates motion intensity changes with speed ramps.', variant: 'velocity', family: 'whiplash', color: '#A855F7', trending: true, params: { speed: 1.5, motionStrength: 68 } },
    { name: 'Smooth Motion', desc: 'Adds smooth directional camera movement.', variant: 'smooth-glide', family: 'whiplash', color: '#2DD4BF', params: { speed: 0.8, motionStrength: 40, blur: 15 } },
    { name: 'Ghosting', desc: 'Creates trailing duplicate images behind motion.', variant: 'trail-ghost', family: 'ghost', color: '#818CF8', trending: true, params: { motionStrength: 65, posX: 0.25 } },
    { name: 'HDR', desc: 'Enhances dynamic range and visual contrast.', variant: 'hdr-vivid', family: 'hdr', color: '#FBBF24', trending: true, params: { contrast: 38, saturation: 28, glowStrength: 35 } },
    { name: 'Jitter Blur', desc: 'Creates irregular movement and optical blur.', variant: 'jitter-blur', family: 'shake-zoom', color: '#EC4899', params: { speed: 1.7, motionStrength: 65, blur: 35 } },
    { name: 'Shockwave', desc: 'Generates expanding radial distortion waves.', variant: 'radial-ring', family: 'shockwave', color: '#22D3EE', trending: true, tier: 'pro', params: { speed: 1.1, motionStrength: 72 } },
    { name: 'Color Shift', desc: 'Shifts RGB hues dynamically across the frame.', variant: 'hue-cycle', family: 'color-shift', color: '#E879F9', params: { speed: 1.0, saturation: 35 } },
    { name: 'Pulse', desc: 'Creates rhythmic brightness and scale changes.', variant: 'bright-pulse', color: '#FB7185', params: { speed: 1.1, glowStrength: 55 } },
  ], 'light'),

  // 2. Opening & Closing (15)
  ...buildGroup('video', 'Opening & Closing', 'opening-reveal', 'overlay', '#38BDF8', 'both', [
    { name: 'Light Burst', desc: 'Creates a powerful opening light explosion.', variant: 'light-burst', color: '#FEF08A', trending: true, params: { glowStrength: 85, brightness: 25 } },
    { name: 'Flash Opening', desc: 'Produces a bright opening flash reveal.', variant: 'flash-open', family: 'flash', color: '#FFFFFF', params: { brightness: 40, speed: 1.0 } },
    { name: 'Zoom In Reveal', desc: 'Reveals footage using a rapid zoom inward.', variant: 'zoom-in-open', params: { scale: 1.35, speed: 1.0 } },
    { name: 'Zoom Out Reveal', desc: 'Reveals the scene through zooming outward.', variant: 'zoom-out-open', params: { scale: 1.3, speed: 1.0 } },
    { name: 'Fade In', desc: 'Gradually reveals the footage from black.', variant: 'fade-in', params: { color: '#000000' } },
    { name: 'Fade Out', desc: 'Gradually fades the footage to black.', variant: 'fade-out', params: { color: '#000000' } },
    { name: 'Blur Open', desc: 'Opens smoothly from soft defocus into sharp clarity.', variant: 'blur-open', params: { blur: 60 } },
    { name: 'Blur Close', desc: 'Closes gracefully from sharp clarity into soft blur.', variant: 'blur-close', params: { blur: 60 } },
    { name: 'Glitch Open', desc: 'Opens with rapid digital signal interference.', variant: 'glitch-open', family: 'glitch-digital', color: '#22D3EE', params: { motionStrength: 68 } },
    { name: 'Curtain Open', desc: 'Parts dual dark curtains horizontally to reveal.', variant: 'curtain-open', color: '#020617' },
    { name: 'Curtain Close', desc: 'Draws dual cinematic curtains together.', variant: 'curtain-close', color: '#020617' },
    { name: 'Circle Open', desc: 'Expands an iris aperture ring from the center.', variant: 'circle-open', color: '#020617' },
    { name: 'Circle Close', desc: 'Closes a classic cinema iris down to center.', variant: 'circle-close', color: '#020617' },
    { name: 'Shutter Open', desc: 'Snaps open mechanical horizontal camera shutters.', variant: 'shutter-open', color: '#0F172A' },
    { name: 'Shutter Close', desc: 'Closes crisp vertical/horizontal shutter blades.', variant: 'shutter-close', color: '#0F172A' },
  ], 'light'),

  // 3. Lens (14)
  ...buildGroup('video', 'Lens', 'lens-optics', 'warp', '#60A5FA', 'both', [
    { name: 'Fisheye', desc: 'Pronounced spherical convex lens distortion.', variant: 'fisheye', trending: true, params: { scale: 1.25 } },
    { name: 'Wide Angle', desc: 'Expands field of view with subtle edge curve.', variant: 'wide-angle', params: { scale: 1.1 } },
    { name: 'Lens Blur', desc: 'Smooth circular aperture defocus across frame.', variant: 'lens-blur', params: { blur: 42 } },
    { name: 'Radial Blur', desc: 'Circular rotational motion blur around center.', variant: 'radial-blur', params: { blur: 35, motionStrength: 60 } },
    { name: 'Zoom Blur', desc: 'Speed-lines zoom blur radiating from focal point.', variant: 'zoom-blur', trending: true, params: { blur: 40, motionStrength: 65 } },
    { name: 'Chromatic Aberration', desc: 'Splits red and cyan optical wavelengths at edges.', variant: 'chromatic-edge', color: '#06B6D4', trending: true, params: { scale: 1.2 } },
    { name: 'Lens Flare', desc: 'Projects warm optical aperture reflections and ghosts.', variant: 'lens-flare', family: 'anamorphic', color: '#FDE047', params: { glowStrength: 75 } },
    { name: 'Anamorphic Flare', desc: 'Wide cinematic horizontal blue streak flare.', variant: 'anamorphic-streak', family: 'anamorphic', color: '#38BDF8', tier: 'pro', params: { glowStrength: 80 } },
    { name: 'Depth Blur', desc: 'Blurs top and bottom planes to isolate mid-depth.', variant: 'depth-blur', family: 'tilt-shift', params: { blur: 48 } },
    { name: 'Focus Pull', desc: 'Animates smooth rack-focus between sharp and soft.', variant: 'focus-pull', params: { blur: 45, speed: 1.0 } },
    { name: 'Bokeh', desc: 'Adds soft shimmering hexagonal light orbs.', variant: 'bokeh-hex', family: 'bokeh', color: '#FDE68A', params: { particleDensity: 55, particleSize: 55, glowStrength: 70 } },
    { name: 'Prism Lens', desc: 'Splits and overlays translucent prism reflections.', variant: 'prism-split', color: '#E879F9', tier: 'pro', params: { scale: 1.1 } },
    { name: 'Tilt Shift', desc: 'Creates miniature shallow depth-of-field bands.', variant: 'tilt-shift', family: 'tilt-shift', params: { blur: 50, contrast: 15, saturation: 20 } },
    { name: 'Lens Distortion', desc: 'Organic pincushion and barrel optic warping.', variant: 'barrel-warp', params: { scale: 1.3 } },
  ], 'medium'),

  // 4. Nightclub (12)
  ...buildGroup('video', 'Nightclub', 'nightclub', 'overlay', '#EC4899', 'both', [
    { name: 'Strobe', desc: 'High-energy club strobe flashes synced in tempo.', variant: 'strobe', trending: true, color: '#FFFFFF', params: { speed: 1.6, brightness: 40 } },
    { name: 'Color Flash', desc: 'Alternating magenta, cyan, and amber club flashes.', variant: 'color-flash', color: '#F43F5E', params: { speed: 1.5, glowStrength: 70 } },
    { name: 'Disco Light', desc: 'Rotating multi-color disco beam sweeps.', variant: 'disco-beams', color: '#E879F9', params: { speed: 1.2, glowStrength: 68 } },
    { name: 'Party Light', desc: 'Rhythmic warm-to-cool concert wash illumination.', variant: 'party-wash', color: '#38BDF8', params: { speed: 1.3, glowStrength: 65 } },
    { name: 'Laser Beams', desc: 'Sharp sweeping neon club laser beams.', variant: 'laser-beams', color: '#22C55E', tier: 'pro', params: { speed: 1.4, glowStrength: 80 } },
    { name: 'Neon Pulse', desc: 'Electric magenta-cyan breathing rim glow.', variant: 'neon-pulse', color: '#06B6D4', params: { speed: 1.2, glowStrength: 75 } },
    { name: 'Club Flash', desc: 'Fast shutter flash bursts with subtle vignette.', variant: 'club-flash', color: '#FDE047', params: { speed: 1.8, brightness: 35 } },
    { name: 'Rave Strobe', desc: 'Intense rapid-fire rave contrast flicker.', variant: 'rave-strobe', color: '#A855F7', params: { speed: 2.0, contrast: 35 } },
    { name: 'Beat Flash', desc: 'Sharp rhythmic downbeat exposure boosts.', variant: 'beat-flash', color: '#FB7185', params: { speed: 1.0, brightness: 30 } },
    { name: 'UV Glow', desc: 'Deep ultraviolet club tint amplifying bright whites.', variant: 'uv-glow', color: '#7C3AED', params: { saturation: 35, contrast: 25, glowStrength: 75 } },
    { name: 'Blacklight', desc: 'Violet-indigo fluorescent nightclub ambience.', variant: 'blacklight', color: '#6366F1', params: { contrast: 32, glowStrength: 70 } },
    { name: 'Club Zoom', desc: 'Pumping bass-reactive zoom hits with edge tint.', variant: 'club-zoom', family: 'pulse', color: '#EC4899', params: { speed: 1.4, scale: 1.18, glowStrength: 50 } },
  ], 'light'),

  // 5. Light (16)
  ...buildGroup('video', 'Light', 'light-rays', 'overlay', '#FDE047', 'both', [
    { name: 'Light Rays', desc: 'Volumetric god-rays streaming from top corner.', variant: 'god-rays', color: '#FEF08A', trending: true, params: { glowStrength: 70, posX: -0.5, posY: -0.6 } },
    { name: 'Sun Rays', desc: 'Warm golden afternoon sunbeam shafts.', variant: 'sun-rays', color: '#FBBF24', params: { glowStrength: 72, posX: 0.5, posY: -0.7 } },
    { name: 'Light Leak', desc: 'Classic 35mm amber-crimson edge light leak.', variant: 'leak-edge', family: 'light-leak', color: '#FB923C', params: { glowStrength: 68 } },
    { name: 'Warm Glow', desc: 'Cozy diffused golden glow across highlights.', variant: 'warm-glow', family: 'light-leak', color: '#F59E0B', params: { glowStrength: 60, brightness: 10 } },
    { name: 'Soft Glow', desc: 'Dreamy ethereal pastel radiance.', variant: 'soft-glow', family: 'light-leak', color: '#FCE7F3', params: { glowStrength: 55, brightness: 8 } },
    { name: 'Light Beam', desc: 'Crisp diagonal spotlight beam slicing frame.', variant: 'spotlight-beam', color: '#E0F2FE', params: { glowStrength: 78, direction: 35 } },
    { name: 'Neon Glow', desc: 'Vibrant electric rim glow boosting mid-bright tones.', variant: 'neon-glow', family: 'hdr', color: '#22D3EE', params: { glowStrength: 75, saturation: 30, contrast: 20 } },
    { name: 'Sun Flare', desc: 'Bright circular starburst flare with lens halos.', variant: 'sun-flare', family: 'anamorphic', color: '#FDE047', params: { glowStrength: 80, posX: 0.35, posY: -0.45 } },
    { name: 'Golden Light', desc: 'Rich golden-hour wash with warm corner bloom.', variant: 'golden-wash', family: 'light-leak', color: '#D97706', params: { glowStrength: 62, saturation: 20 } },
    { name: 'Light Bloom', desc: 'Soft luminous halation around bright edges.', variant: 'light-bloom', family: 'light-leak', color: '#FFFBEB', params: { glowStrength: 72 } },
    { name: 'Spotlight', desc: 'Focused dramatic theatrical spotlight circle.', variant: 'spotlight', color: '#FEF9C3', params: { scale: 1.0, glowStrength: 60 } },
    { name: 'Prism Light', desc: 'Rainbow spectral refractions cascading on edges.', variant: 'prism-rainbow', family: 'anamorphic', color: '#C084FC', tier: 'pro', params: { glowStrength: 70 } },
    { name: 'Light Streak', desc: 'Fast horizontal light trail streaks.', variant: 'light-streak', family: 'anamorphic', color: '#38BDF8', params: { glowStrength: 75 } },
    { name: 'Light Burst', desc: 'Explosive central starburst rays.', variant: 'starburst', color: '#FEF08A', params: { glowStrength: 82 } },
    { name: 'Halo Glow', desc: 'Soft radiant circular halo around center frame.', variant: 'halo-glow', color: '#FDE68A', params: { glowStrength: 70 } },
    { name: 'Flash Glow', desc: 'Bright pulsing highlight glow bursts.', variant: 'flash-glow', family: 'flash', color: '#FFFFFF', params: { glowStrength: 78, speed: 1.1 } },
  ], 'light'),

  // 6. Retro (18)
  ...buildGroup('video', 'Retro', 'retro-film', 'post-process', '#D97706', 'both', [
    { name: 'VHS', desc: 'Classic analog tape tracking, chroma bleed, and noise.', variant: 'vhs-classic', family: 'vhs', trending: true, color: '#38BDF8', params: { motionStrength: 55, particleDensity: 50 } },
    { name: 'Super 8', desc: 'Authentic 8mm warm emulsion, frame flicker, and dust.', variant: 'super8', color: '#F59E0B', params: { contrast: 18, saturation: -12, particleDensity: 60 } },
    { name: 'Film Grain', desc: 'Tactile organic silver-halide celluloid grain.', variant: 'film-grain', color: '#A8A29E', params: { particleDensity: 65 } },
    { name: 'Old Film', desc: 'Sepia aged stock with flicker and vertical scratches.', variant: 'old-film', color: '#B45309', params: { saturation: -65, contrast: 22, particleDensity: 70 } },
    { name: 'Sepia', desc: 'Timeless warm brown monochrome film tone.', variant: 'sepia', color: '#92400E', params: { saturation: -80, contrast: 12 } },
    { name: 'Vintage Film', desc: 'Faded matte highlights with warm nostalgic tones.', variant: 'vintage-matte', color: '#CA8A04', params: { contrast: -10, saturation: -20, particleDensity: 45 } },
    { name: 'Retro TV', desc: 'Warm curved analog tube look with soft scanlines.', variant: 'retro-tube', family: 'crt-tv', color: '#78716C', params: { scale: 1.05 } },
    { name: '8mm Film', desc: 'Warm flickering home-movie reel with rounded frame.', variant: '8mm', color: '#D97706', params: { contrast: 20, particleDensity: 60 } },
    { name: '16mm Film', desc: 'Documentary cinema grain with muted teal-amber.', variant: '16mm', color: '#EAB308', params: { contrast: 16, saturation: -10, particleDensity: 48 } },
    { name: 'Retro Static', desc: 'Speckled monochrome analog static snow.', variant: 'retro-static', family: 'crt-tv', color: '#CBD5E1', params: { particleDensity: 75 } },
    { name: 'Analog Noise', desc: 'Multi-band analog signal chroma grain.', variant: 'analog-noise', family: 'vhs', color: '#94A3B8', params: { particleDensity: 65, motionStrength: 45 } },
    { name: 'Vintage Flicker', desc: 'Irregular shutter brightness fluctuations.', variant: 'vintage-flicker', color: '#A16207', params: { speed: 1.4, particleDensity: 50 } },
    { name: 'Retro Dust', desc: 'Floating vintage film dust specks and hairs.', variant: 'retro-dust', color: '#E7E5E4', params: { particleDensity: 70 } },
    { name: 'Film Burn', desc: 'Fiery amber-red celluloid reel edge burn.', variant: 'film-burn', family: 'light-leak', color: '#EA580C', tier: 'pro', params: { glowStrength: 78, speed: 1.1 } },
    { name: 'Camcorder', desc: '90s Handycam softness with crisp timestamp frame.', variant: 'camcorder', family: 'vhs', color: '#22C55E', params: { motionStrength: 35, particleDensity: 40 } },
    { name: 'Tape Noise', desc: 'Horizontal magnetic tape dropout bars.', variant: 'tape-noise', family: 'vhs', color: '#64748B', params: { motionStrength: 68, particleDensity: 55 } },
    { name: 'Retro Color', desc: 'Punchy 1970s faded Kodachrome palette.', variant: 'kodachrome', color: '#F97316', params: { saturation: 20, contrast: 18 } },
    { name: 'Polaroid Vintage', desc: 'Soft faded instant print border and cool shadows.', variant: 'polaroid', color: '#F5F5F4', params: { contrast: -8, saturation: -15 } },
  ], 'light'),

  // 7. Glitch (20)
  ...buildGroup('video', 'Glitch', 'glitch-digital', 'post-process', '#22D3EE', 'both', [
    { name: 'RGB Split', desc: 'Separates red, green, and blue channels horizontally.', variant: 'rgb-split', legacyGlitchKind: 'rgb-split', trending: true, color: '#22D3EE' },
    { name: 'Signal Glitch', desc: 'Random analog broadcast signal interference bands.', variant: 'signal-glitch', legacyGlitchKind: 'signal-interference', color: '#38BDF8' },
    { name: 'Data Corruption', desc: 'Corrupted macroblock offsets and digital artifacts.', variant: 'data-corrupt', legacyGlitchKind: 'data-corruption', color: '#F43F5E' },
    { name: 'Pixel Sort', desc: 'Sorts bright column pixels into striking vertical streaks.', variant: 'pixel-sort', tier: 'pro', color: '#A855F7', perf: 'medium' },
    { name: 'Block Glitch', desc: 'Displaced rectangular codec compression blocks.', variant: 'block-glitch', legacyGlitchKind: 'pixel-glitch', color: '#10B981' },
    { name: 'Screen Tear', desc: 'Horizontal V-sync tearing strips sliding off-axis.', variant: 'screen-tear', legacyGlitchKind: 'screen-tear', color: '#06B6D4' },
    { name: 'Digital Noise', desc: 'Sharp high-frequency colorful digital sensor snow.', variant: 'digital-noise', legacyGlitchKind: 'tv-static', color: '#94A3B8' },
    { name: 'Chromatic Glitch', desc: 'Animated jittering chromatic RGB edge split.', variant: 'chroma-glitch', legacyGlitchKind: 'chromatic-aberration', color: '#EC4899' },
    { name: 'VHS Glitch', desc: 'Warped tracking bands with analog tape tearing.', variant: 'vhs-glitch', legacyGlitchKind: 'vhs-glitch', color: '#60A5FA' },
    { name: 'Cyber Glitch', desc: 'Neon magenta-cyan cyberpunk interference overlay.', variant: 'cyber-glitch', legacyGlitchKind: 'cyberpunk-glitch', trending: true, color: '#E879F9' },
    { name: 'Wave Glitch', desc: 'Sinusoidal scanline warping with RGB ghost.', variant: 'wave-glitch', legacyGlitchKind: 'wave-glitch', color: '#2DD4BF' },
    { name: 'Static Glitch', desc: 'Bursts of CRT snow and horizontal sync slip.', variant: 'static-glitch', legacyGlitchKind: 'old-tv', color: '#CBD5E1' },
    { name: 'Frame Skip', desc: 'Staccato skipped-frame strobe offset.', variant: 'frame-skip', legacyGlitchKind: 'stutter-glitch', color: '#F59E0B' },
    { name: 'Corrupt Line', desc: 'Thin horizontal glitch lines slicing color channels.', variant: 'corrupt-line', color: '#EF4444' },
    { name: 'Error Screen', desc: 'Digital blue-signal error frame flicker with scan bands.', variant: 'error-screen', color: '#2563EB' },
    { name: 'Scanline Glitch', desc: 'Heavy jittering CRT scanlines and sync rolls.', variant: 'scanline-glitch', legacyGlitchKind: 'crt-glitch', color: '#14B8A6' },
    { name: 'Color Glitch', desc: 'Sudden psychedelic RGB channel swap pulses.', variant: 'color-glitch', legacyGlitchKind: 'fast-color-glitch', color: '#F472B6' },
    { name: 'Horizontal Glitch', desc: 'Sharp horizontal slice dislocations across frame.', variant: 'horiz-glitch', color: '#38BDF8' },
    { name: 'Vertical Glitch', desc: 'Vertical column jitter and signal drop streaks.', variant: 'vert-glitch', color: '#818CF8' },
    { name: 'Broken Screen', desc: 'Shattered LCD glass crack lines with RGB bleed.', variant: 'broken-screen', tier: 'pro', color: '#0EA5E9' },
  ], 'medium'),

  // 8. Scan (10)
  ...buildGroup('video', 'Scan', 'scan', 'overlay', '#10B981', 'both', [
    { name: 'Laser Scan', desc: 'Sharp glowing horizontal laser bar sweeping vertically.', variant: 'laser-scan', color: '#22C55E', trending: true },
    { name: 'Radar Scan', desc: 'Rotating circular radar sweep with range rings.', variant: 'radar-scan', color: '#10B981' },
    { name: 'Grid Scan', desc: 'Illuminated cybernetic grid sweeping across footage.', variant: 'grid-scan', color: '#06B6D4' },
    { name: 'Face Scan', desc: 'Biometric targeting brackets and fine scanlines.', variant: 'face-scan', color: '#38BDF8' },
    { name: 'Line Scan', desc: 'Multiple crisp parallel telemetry scan bars.', variant: 'line-scan', color: '#34D399' },
    { name: 'Scanner Light', desc: 'Bright flatbed optical scanner sweep with glow.', variant: 'scanner-light', color: '#E0F2FE' },
    { name: 'Digital Scan', desc: 'High-tech cyan wireframe readout sweep.', variant: 'digital-scan', color: '#22D3EE' },
    { name: 'Blue Scan', desc: 'Deep cobalt sci-fi diagnostic scanning beam.', variant: 'blue-scan', color: '#3B82F6' },
    { name: 'RGB Scan', desc: 'Sweeping red, green, and blue spectral scan bands.', variant: 'rgb-scan', color: '#E879F9' },
    { name: 'X-Ray Scan', desc: 'Inverted cyan radiographic scan bar.', variant: 'xray-scan', color: '#67E8F9', tier: 'pro' },
  ], 'light'),

  // 9. Star (10)
  ...buildGroup('video', 'Star', 'stars', 'particle', '#FDE047', 'both', [
    { name: 'Twinkle Stars', desc: 'Delicate twinkling starlight points scattered softly.', variant: 'twinkle', color: '#FEF9C3', trending: true },
    { name: 'Shooting Stars', desc: 'Diagonal streaking meteors crossing the frame.', variant: 'shooting', color: '#E0F2FE' },
    { name: 'Starfield', desc: 'Deep 3D parallax starfield drifting smoothly.', variant: 'starfield', color: '#FFFFFF' },
    { name: 'Glitter Stars', desc: 'Four-point diamond star glints over bright spots.', variant: 'glitter-star', color: '#FDE047' },
    { name: 'Star Dust', desc: 'Fine shimmering cosmic nebula dust haze.', variant: 'stardust', color: '#C084FC' },
    { name: 'Falling Stars', desc: 'Gentle cascading shower of glowing golden stars.', variant: 'falling', color: '#FBBF24' },
    { name: 'Galaxy Stars', desc: 'Swirling indigo-magenta cosmic stars and haze.', variant: 'galaxy', color: '#A855F7', tier: 'pro' },
    { name: 'Glowing Stars', desc: 'Soft oversized radiant halo stars.', variant: 'glow-star', color: '#FEF08A' },
    { name: 'Sparkling Stars', desc: 'Rapid crisp sparkle flashes in golden white.', variant: 'sparkle-star', color: '#FFFBEB' },
    { name: 'Constellation', desc: 'Geometric stars linked by delicate glowing lines.', variant: 'constellation', color: '#7DD3FC', tier: 'pro' },
  ], 'light'),

  // 10. Distortion (18)
  ...buildGroup('video', 'Distortion', 'distortion-warp', 'warp', '#A855F7', 'both', [
    { name: 'Wave', desc: 'Smooth flowing horizontal ocean-like wave warp.', variant: 'wave', trending: true },
    { name: 'Ripple', desc: 'Concentric circular ripples expanding from center.', variant: 'ripple', color: '#38BDF8' },
    { name: 'Twist', desc: 'Rotational spiral twist concentrated in frame center.', variant: 'twist' },
    { name: 'Swirl', desc: 'Deep vortex swirl twisting pixels around midpoint.', variant: 'swirl', color: '#818CF8' },
    { name: 'Liquid', desc: 'Organic flowing fluid surface refraction warp.', variant: 'liquid', color: '#06B6D4', tier: 'pro' },
    { name: 'Melt', desc: 'Surreal downward dripping vertical pixel melt.', variant: 'melt', color: '#EC4899' },
    { name: 'Warp', desc: 'High-energy curved space-time bend distortion.', variant: 'warp', color: '#A855F7' },
    { name: 'Stretch', desc: 'Elastic horizontal and vertical stretch pulse.', variant: 'stretch', color: '#F59E0B' },
    { name: 'Bulge', desc: 'Magnifying outward spherical center bulge.', variant: 'bulge', color: '#22D3EE' },
    { name: 'Pinch', desc: 'Inward gravitational pinch pulling edges to center.', variant: 'pinch', color: '#6366F1' },
    { name: 'Mirror Distortion', desc: 'Symmetrical warped reflection distortion.', variant: 'mirror-warp', color: '#14B8A6' },
    { name: 'Heat Haze', desc: 'Rising desert thermal shimmer waves.', variant: 'heat-haze', color: '#FB923C' },
    { name: 'Wobble', desc: 'Playful bouncy gelatin wobble motion.', variant: 'wobble', color: '#F472B6' },
    { name: 'Jelly', desc: 'Soft multi-frequency elastic jelly deformation.', variant: 'jelly', color: '#FB7185' },
    { name: 'Pixel Warp', desc: 'Mosaic block grid undulating in wave patterns.', variant: 'pixel-warp', color: '#34D399' },
    { name: 'Wave Mirror', desc: 'Mirrored half-frame rippling seamlessly.', variant: 'wave-mirror', color: '#2DD4BF' },
    { name: 'Vortex', desc: 'Dramatic spinning tunnel vortex suction.', variant: 'vortex', tier: 'pro', color: '#7C3AED' },
    { name: 'Elastic Warp', desc: 'Rubberized spring-like wave oscillation.', variant: 'elastic', color: '#FBBF24' },
  ], 'medium'),

  // 11. Spark (12)
  ...buildGroup('video', 'Spark', 'particle-system', 'particle', '#F97316', 'both', [
    { name: 'Sparks', desc: 'Hot flying metallic orange sparks bursting upward.', variant: 'sparks', trending: true, color: '#FB923C' },
    { name: 'Fire Sparks', desc: 'Glowing drifting embers with rising thermal swirl.', variant: 'fire-sparks', color: '#EA580C' },
    { name: 'Electric Sparks', desc: 'Jagged crackling cyan electrical arcs and sparks.', variant: 'electric', color: '#38BDF8', tier: 'pro' },
    { name: 'Golden Sparks', desc: 'Luxurious shimmering warm gold particle shower.', variant: 'gold-sparks', color: '#FBBF24' },
    { name: 'Magic Sparks', desc: 'Enchanted violet-pink swirling fairy spark trail.', variant: 'magic-sparks', color: '#E879F9' },
    { name: 'Glitter', desc: 'Fine multi-hue glittering light flecks.', variant: 'glitter', family: 'sparkle', color: '#FCE7F3' },
    { name: 'Sparkle', desc: 'Crisp four-point twinkle sparkles across frame.', variant: 'sparkle', family: 'sparkle', color: '#FEF08A' },
    { name: 'Fireflies', desc: 'Warm glowing drifting bokeh fireflies in motion.', variant: 'fireflies', color: '#A3E635' },
    { name: 'Light Particles', desc: 'Soft floating luminous atmospheric motes.', variant: 'light-motes', color: '#E0F2FE' },
    { name: 'Energy Sparks', desc: 'Charged plasma dots streaking outward.', variant: 'energy-sparks', color: '#22D3EE' },
    { name: 'Neon Sparks', desc: 'Vibrant magenta and cyan cyber sparks.', variant: 'neon-sparks', color: '#F43F5E' },
    { name: 'Glowing Dust', desc: 'Dreamy suspended amber dust particles.', variant: 'glow-dust', color: '#FDE68A' },
  ], 'light'),

  // 12. Vlog (12)
  ...buildGroup('video', 'Vlog', 'retro-film', 'post-process', '#14B8A6', 'both', [
    { name: 'Clean Film', desc: 'Balanced crisp aesthetic with subtle matte depth.', variant: 'clean-film', color: '#94A3B8', params: { contrast: 12, saturation: 8, particleDensity: 15 } },
    { name: 'Soft Focus', desc: 'Airy diffused portrait-friendly softness.', variant: 'soft-focus', family: 'lens-optics', color: '#FDE68A', params: { blur: 18, glowStrength: 35 } },
    { name: 'Warm Glow', desc: 'Inviting golden sunlight sheen for lifestyle vlogs.', variant: 'warm-vlog', family: 'light-leak', color: '#FB923C', params: { glowStrength: 45, brightness: 8 } },
    { name: 'Handheld Camera', desc: 'Natural organic handheld sway and micro-shake.', variant: 'handheld', family: 'shake-zoom', color: '#64748B', params: { speed: 0.7, motionStrength: 28 } },
    { name: 'Film Frame', desc: 'Minimalist cinema letterbox frame with edge markers.', variant: 'film-frame', color: '#18181B', params: { scale: 1.0 } },
    { name: 'Vlog Zoom', desc: 'Gentle punch-in rhythmic zoom for talking-heads.', variant: 'vlog-zoom', family: 'pulse', color: '#2DD4BF', params: { speed: 0.65, scale: 1.12 } },
    { name: 'Soft Vignette', desc: 'Feathered delicate corner shading.', variant: 'vignette-soft', family: 'lens-optics', color: '#334155' },
    { name: 'Film Grain', desc: 'Light modern fine-grain cinema texture.', variant: 'vlog-grain', color: '#A8A29E', params: { particleDensity: 32 } },
    { name: 'Daylight Glow', desc: 'Fresh crisp morning skylight lift.', variant: 'daylight', family: 'hdr', color: '#E0F2FE', params: { brightness: 12, contrast: 10, glowStrength: 35 } },
    { name: 'Subtle Shake', desc: 'Ultra-light documentary camera breathing.', variant: 'subtle-shake', family: 'shake-zoom', color: '#94A3B8', params: { speed: 0.55, motionStrength: 18 } },
    { name: 'Camera Focus', desc: 'Clean viewfinder corner brackets and focus tick.', variant: 'viewfinder', family: 'scan', color: '#F8FAFC' },
    { name: 'Minimal Flash', desc: 'Crisp subtle white transition glint.', variant: 'min-flash', family: 'flash', color: '#FFFFFF', params: { brightness: 22, speed: 0.9 } },
  ], 'light'),

  // 13. Love (10)
  ...buildGroup('video', 'Love', 'particle-system', 'particle', '#F43F5E', 'both', [
    { name: 'Floating Hearts', desc: 'Soft glowing translucent hearts rising gently.', variant: 'hearts-float', trending: true, color: '#FB7185' },
    { name: 'Heart Rain', desc: 'Playful falling cascade of crimson and pink hearts.', variant: 'hearts-rain', color: '#F43F5E' },
    { name: 'Heart Glow', desc: 'Warm rosy halo vignette pulsing like a heartbeat.', variant: 'heart-glow', family: 'pulse', color: '#FDA4AF' },
    { name: 'Pink Glow', desc: 'Dreamy blush pastel color bloom over highlights.', variant: 'pink-glow', family: 'light-leak', color: '#F472B6' },
    { name: 'Love Bokeh', desc: 'Soft heart-tinted dreamy circular bokeh orbs.', variant: 'love-bokeh', family: 'bokeh', color: '#FB7185' },
    { name: 'Romantic Light', desc: 'Golden-rose sunset flare streaming across frame.', variant: 'romantic-light', family: 'light-leak', color: '#F9A8D4' },
    { name: 'Heart Explosion', desc: 'Radial burst of glowing celebratory hearts.', variant: 'hearts-burst', color: '#E11D48', tier: 'pro' },
    { name: 'Soft Romance', desc: 'Velvety rosy mist with gentle edge softening.', variant: 'soft-romance', family: 'lens-optics', color: '#FBCFE8', params: { blur: 16 } },
    { name: 'Love Sparkle', desc: 'Shining rose-gold star sparkles and faint hearts.', variant: 'love-sparkle', family: 'sparkle', color: '#FDA4AF' },
    { name: 'Cupid Particles', desc: 'Drifting pastel heart embers and golden specks.', variant: 'cupid', color: '#EC4899' },
  ], 'light'),

  // 14. Nature (20)
  ...buildGroup('video', 'Nature', 'nature-weather', 'particle', '#38BDF8', 'both', [
    { name: 'Rain', desc: 'Realistic falling diagonal rain streaks.', variant: 'rain', trending: true, color: '#93C5FD' },
    { name: 'Heavy Rain', desc: 'Dense storm downpour with cool atmospheric mist.', variant: 'heavy-rain', color: '#60A5FA', params: { particleDensity: 85 } },
    { name: 'Snow', desc: 'Soft drifting winter snowflakes in depth layers.', variant: 'snow', trending: true, color: '#FFFFFF' },
    { name: 'Heavy Snow', desc: 'Thick swirling blizzard snow cover.', variant: 'blizzard', color: '#F8FAFC', params: { particleDensity: 90 } },
    { name: 'Fog', desc: 'Layered drifting atmospheric mist bands.', variant: 'fog', color: '#CBD5E1' },
    { name: 'Mist', desc: 'Delicate luminous morning vapor floating low.', variant: 'mist', color: '#E2E8F0' },
    { name: 'Autumn Leaves', desc: 'Drifting amber, russet, and crimson maple leaves.', variant: 'autumn-leaves', color: '#EA580C' },
    { name: 'Cherry Blossoms', desc: 'Delicate pink sakura petals swirling in breeze.', variant: 'sakura', trending: true, color: '#F9A8D4' },
    { name: 'Falling Petals', desc: 'Soft rose and cream petals drifting diagonally.', variant: 'petals', color: '#FDA4AF' },
    { name: 'Wind', desc: 'Sweeping translucent gust lines and drifting leaves.', variant: 'wind', color: '#E0F2FE' },
    { name: 'Water Drops', desc: 'Refractive rain droplets resting and sliding on glass.', variant: 'water-drops', color: '#7DD3FC', tier: 'pro' },
    { name: 'Ocean Waves', desc: 'Aquatic blue undulating caustic shimmer.', variant: 'ocean-waves', family: 'distortion-warp', color: '#0284C7' },
    { name: 'Sunlight', desc: 'Warm dappled foliage sunbeams across the shot.', variant: 'sunlight', family: 'light-rays', color: '#FDE047' },
    { name: 'Lightning', desc: 'Forked electric bolt with instantaneous bright flash.', variant: 'lightning', color: '#E0F2FE', tier: 'pro' },
    { name: 'Thunderstorm', desc: 'Heavy dark rain combined with periodic lightning.', variant: 'thunderstorm', color: '#94A3B8', tier: 'pro' },
    { name: 'Clouds', desc: 'Soft billowing overhead cloud shadows drifting.', variant: 'clouds', color: '#F1F5F9' },
    { name: 'Sandstorm', desc: 'Warm ochre wind-driven desert dust haze.', variant: 'sandstorm', color: '#D97706' },
    { name: 'Forest Mist', desc: 'Cool emerald-tinted morning woodland haze.', variant: 'forest-mist', color: '#6EE7B7' },
    { name: 'Underwater', desc: 'Submerged teal caustics, bubbles, and soft wave.', variant: 'underwater', color: '#06B6D4' },
    { name: 'Nature Glow', desc: 'Lush golden-green sunlit meadow bloom.', variant: 'nature-glow', family: 'light-leak', color: '#84CC16' },
  ], 'medium'),

  // 15. Butterfly (7)
  ...buildGroup('video', 'Butterfly', 'butterflies', 'particle', '#C084FC', 'both', [
    { name: 'Butterflies', desc: 'Graceful animated fluttering wings gliding across frame.', variant: 'butterflies-classic', trending: true, color: '#C084FC' },
    { name: 'Glowing Butterflies', desc: 'Luminous neon-edged butterflies leaving faint trails.', variant: 'butterflies-glow', color: '#38BDF8', tier: 'pro' },
    { name: 'Butterfly Swarm', desc: 'Dense dynamic flutter sweeping diagonally.', variant: 'butterflies-swarm', color: '#F472B6', params: { particleDensity: 85 } },
    { name: 'Floating Butterflies', desc: 'Slow dreamy drifting butterflies with soft wings.', variant: 'butterflies-float', color: '#A78BFA', params: { speed: 0.65 } },
    { name: 'Rainbow Butterflies', desc: 'Iridescent multi-spectrum fluttering wings.', variant: 'butterflies-rainbow', color: '#E879F9' },
    { name: 'Sparkle Butterflies', desc: 'Twinkling butterflies trailing golden stardust.', variant: 'butterflies-sparkle', color: '#FDE047' },
    { name: 'Butterfly Aura', desc: 'Winged luminous silhouettes orbiting the subject.', variant: 'butterflies-aura', color: '#67E8F9', tier: 'pro' },
  ], 'light'),

  // 16. Motion (18)
  ...buildGroup('video', 'Motion', 'motion-lines', 'motion', '#38BDF8', 'both', [
    { name: 'Motion Blur', desc: 'Directional velocity shutter blur across frame.', variant: 'motion-blur', trending: true, params: { blur: 40 } },
    { name: 'Speed Lines', desc: 'High-octane anime radial speed lines from edges.', variant: 'speed-lines', color: '#FFFFFF', trending: true },
    { name: 'Shake', desc: 'Energetic multidirectional handheld camera shake.', variant: 'shake', family: 'shake-zoom', params: { motionStrength: 58 } },
    { name: 'Horizontal Shake', desc: 'Sharp lateral left-right shock shake.', variant: 'h-shake', family: 'shake-zoom', params: { motionStrength: 62 } },
    { name: 'Vertical Shake', desc: 'Punchy up-down bass drop shake.', variant: 'v-shake', family: 'shake-zoom', params: { motionStrength: 62 } },
    { name: 'Zoom Shake', desc: 'Combined punch-in zoom hits with camera rumble.', variant: 'zoom-shake', family: 'shake-zoom', params: { scale: 1.18, motionStrength: 68 } },
    { name: 'Camera Bounce', desc: 'Smooth elastic rhythmic vertical bounce.', variant: 'bounce', family: 'shake-zoom', params: { speed: 1.1, motionStrength: 50 } },
    { name: 'Swing', desc: 'Pendulum rotational sway smoothly oscillating.', variant: 'swing', family: 'd3d-transform', params: { rotation: 8, speed: 0.9 } },
    { name: 'Pendulum', desc: 'Wide hypnotic pendulum arc tilt.', variant: 'pendulum', family: 'd3d-transform', params: { rotation: 16, speed: 0.7 } },
    { name: 'Slide Motion', desc: 'Continuous panning slide with light streak.', variant: 'slide', family: 'whiplash', params: { direction: 0, motionStrength: 55 } },
    { name: 'Whip Pan', desc: 'Fast cinematic whip pan with horizontal streak blur.', variant: 'whip-pan', family: 'whiplash', params: { motionStrength: 80, blur: 45 } },
    { name: 'Fast Zoom', desc: 'Aggressive snap zoom burst pulsing sharply.', variant: 'fast-zoom', family: 'pulse', params: { speed: 1.6, scale: 1.25 } },
    { name: 'Slow Drift', desc: 'Subtle cinematic drifting float motion.', variant: 'slow-drift', family: 'photo-motion', params: { speed: 0.5, motionStrength: 30 } },
    { name: 'Camera Sway', desc: 'Gentle oceanic horizontal and tilt sway.', variant: 'camera-sway', family: 'd3d-transform', params: { rotation: 4, speed: 0.6 } },
    { name: 'Wave Motion', desc: 'Smooth undulating camera bob rhythm.', variant: 'wave-motion', family: 'shake-zoom', params: { speed: 0.9, motionStrength: 35 } },
    { name: 'Blur Trail', desc: 'Layered translucent motion echo trailing subject.', variant: 'blur-trail', family: 'ghost', params: { motionStrength: 65, blur: 20 } },
    { name: 'Motion Echo', desc: 'Rhythmic staggered triple echo frames.', variant: 'motion-echo', family: 'ghost', params: { motionStrength: 75 } },
    { name: 'Dynamic Shake', desc: 'Complex organic multi-axis action shake.', variant: 'dynamic-shake', family: 'shake-zoom', params: { motionStrength: 74, speed: 1.5 } },
  ], 'medium'),

  // 17. TV (11)
  ...buildGroup('video', 'TV', 'crt-tv', 'post-process', '#94A3B8', 'both', [
    { name: 'TV Static', desc: 'Classic monochrome analog broadcast snow.', variant: 'tv-static', legacyGlitchKind: 'tv-static' },
    { name: 'CRT', desc: 'Curved phosphor tube mask, scanlines, and edge shade.', variant: 'crt', color: '#38BDF8', trending: true },
    { name: 'Scanlines', desc: 'Fine alternating horizontal broadcast scanlines.', variant: 'scanlines', color: '#CBD5E1' },
    { name: 'Signal Loss', desc: 'Color bar snow drop and rolling horizontal sync.', variant: 'signal-loss', color: '#EF4444' },
    { name: 'Bad Reception', desc: 'Ghosting double image with drifting static noise.', variant: 'bad-reception', color: '#94A3B8' },
    { name: 'Old TV', desc: 'Rounded vintage tube bezel with muted warm phosphor.', variant: 'old-tv', color: '#A8A29E' },
    { name: 'TV Turn On', desc: 'Expanding bright horizontal phosphor power-on line.', variant: 'tv-on', color: '#FFFFFF' },
    { name: 'TV Turn Off', desc: 'Collapsing classic CRT line-to-dot power-off.', variant: 'tv-off', color: '#FFFFFF' },
    { name: 'Antenna Noise', desc: 'Horizontal rolling snowy antenna interference.', variant: 'antenna-noise', color: '#CBD5E1' },
    { name: 'Broadcast Glitch', desc: 'Live news-style chroma tear and ticker glitch.', variant: 'broadcast-glitch', family: 'glitch-digital', color: '#38BDF8' },
    { name: 'TV Distortion', desc: 'Warped horizontal tube sync roll and hum bars.', variant: 'tv-distort', color: '#64748B' },
  ], 'light'),

  // 18. Celebrate (10)
  ...buildGroup('video', 'Celebrate', 'confetti-fireworks', 'particle', '#FBBF24', 'both', [
    { name: 'Confetti', desc: 'Tumbling colorful festive paper confetti shower.', variant: 'confetti', trending: true, color: '#F43F5E' },
    { name: 'Fireworks', desc: 'Vibrant bursting night-sky firework blooms.', variant: 'fireworks', trending: true, color: '#FBBF24', tier: 'pro' },
    { name: 'Party Sparkles', desc: 'High-energy golden and pastel sparkle bursts.', variant: 'party-sparkles', color: '#FDE047' },
    { name: 'Streamers', desc: 'Curving fluttering party ribbons drifting down.', variant: 'streamers', color: '#38BDF8' },
    { name: 'Balloons', desc: 'Glossy colorful balloons floating smoothly upward.', variant: 'balloons', color: '#EC4899' },
    { name: 'Gold Confetti', desc: 'Elegant metallic champagne gold confetti.', variant: 'gold-confetti', color: '#D97706' },
    { name: 'Celebration Glow', desc: 'Warm radiant festive bokeh ring glow.', variant: 'celebrate-glow', family: 'bokeh', color: '#FDE68A' },
    { name: 'Festival Lights', desc: 'Strung multicolored carnival light flare orbs.', variant: 'festival-lights', family: 'bokeh', color: '#FB7185' },
    { name: 'Champagne Bubbles', desc: 'Effervescent rising golden fizz bubbles.', variant: 'champagne', color: '#FEF08A' },
    { name: 'Confetti Burst', desc: 'Explosive celebratory confetti cannon blast.', variant: 'confetti-burst', color: '#A855F7' },
  ], 'light'),

  // 19. D3D (12)
  ...buildGroup('video', 'D3D', 'd3d-transform', 'warp', '#6366F1', 'both', [
    { name: '3D Rotate', desc: 'Smooth perspective tilt and horizontal card spin.', variant: '3d-rotate', trending: true },
    { name: '3D Flip', desc: 'Dynamic perspective flip revealing mirrored plane.', variant: '3d-flip' },
    { name: '3D Cube', desc: 'Pseudo-3D spinning cube projection planes.', variant: '3d-cube', tier: 'pro' },
    { name: '3D Zoom', desc: 'Deep Z-axis perspective dolly zoom push.', variant: '3d-zoom' },
    { name: '3D Parallax', desc: 'Layered foreground/background depth shift.', variant: '3d-parallax', tier: 'pro' },
    { name: '3D Tilt', desc: 'Responsive diagonal isometric perspective lean.', variant: '3d-tilt' },
    { name: '3D Swing', desc: 'Rhythmic 3D doorway perspective swing.', variant: '3d-swing' },
    { name: '3D Tunnel', desc: 'Infinite receding rectangular depth tunnel.', variant: '3d-tunnel', color: '#22D3EE', tier: 'pro' },
    { name: '3D Wave', desc: 'Rippling horizontal perspective depth strips.', variant: '3d-wave' },
    { name: '3D Floating', desc: 'Weightless hovering angled glass card frame.', variant: '3d-float' },
    { name: '3D Depth', desc: 'Strong layered edge parallax and depth shadow.', variant: '3d-depth' },
    { name: '3D Split', desc: 'Diverging angled perspective split halves.', variant: '3d-split', color: '#E879F9' },
  ], 'medium'),

  // 20. Cartoon (12)
  ...buildGroup('video', 'Cartoon', 'cartoon-art', 'post-process', '#F59E0B', 'both', [
    { name: 'Cartoon', desc: 'Bold Sobel ink outlines with quantized cel colors.', variant: 'cartoon', trending: true, color: '#F59E0B' },
    { name: 'Comic Book', desc: 'High-contrast comic ink with vibrant primary punch.', variant: 'comic-book', color: '#EF4444' },
    { name: 'Anime Style', desc: 'Crisp anime line art with smooth vivid shading.', variant: 'anime', color: '#38BDF8', tier: 'pro' },
    { name: 'Sketch', desc: 'Graphite pencil contour lines on warm paper tone.', variant: 'sketch', color: '#64748B' },
    { name: 'Pencil Drawing', desc: 'Detailed crosshatched fine-lead pencil shading.', variant: 'pencil', color: '#475569' },
    { name: 'Oil Painting', desc: 'Textured painterly brushwork color simplification.', variant: 'oil-paint', color: '#D97706', tier: 'pro' },
    { name: 'Watercolor', desc: 'Soft luminous pigment wash with delicate edge bleed.', variant: 'watercolor', color: '#2DD4BF', tier: 'pro' },
    { name: 'Halftone', desc: 'Classic retro pop-print dot-screen pattern.', variant: 'halftone', color: '#EC4899' },
    { name: 'Pop Art', desc: 'Bold saturated posterized Warhol color blocks.', variant: 'pop-art', color: '#F43F5E' },
    { name: 'Posterize', desc: 'Clean flat banded tonal step quantization.', variant: 'posterize', color: '#A855F7' },
    { name: 'Ink Outline', desc: 'Crisp stark black-and-white graphic ink linework.', variant: 'ink-outline', color: '#1E293B' },
    { name: 'Comic Dots', desc: 'Vibrant saturated cel art overlaid with halftone dots.', variant: 'comic-dots', color: '#3B82F6' },
  ], 'heavy'),

  // 21. Split (11)
  ...buildGroup('video', 'Split', 'mirror-split', 'warp', '#14B8A6', 'both', [
    { name: 'Two Split', desc: 'Clean dual mirrored/tiled split screen.', variant: 'split-2', trending: true },
    { name: 'Three Split', desc: 'Dynamic vertical triptych panel layout.', variant: 'split-3' },
    { name: 'Four Split', desc: 'Balanced 2x2 grid quad video matrix.', variant: 'split-4' },
    { name: 'Nine Split', desc: 'High-impact 3x3 mosaic nine-panel grid.', variant: 'split-9', tier: 'pro' },
    { name: 'Mirror Split', desc: 'Symmetrical book-fold mirrored reflection.', variant: 'mirror-h' },
    { name: 'Vertical Split', desc: 'Top/bottom dual horizontal band split.', variant: 'split-v' },
    { name: 'Horizontal Split', desc: 'Side-by-side clean left/right split.', variant: 'split-h' },
    { name: 'Diagonal Split', desc: 'Angled graphic split seam with accent edge.', variant: 'split-diag', color: '#22D3EE' },
    { name: 'Kaleidoscope', desc: 'Multi-fold rotating mirrored geometric prism.', variant: 'kaleidoscope', family: 'kaleidoscope', color: '#E879F9', tier: 'pro' },
    { name: 'Moving Split', desc: 'Animated sliding split panels drifting smoothly.', variant: 'split-move', color: '#38BDF8' },
    { name: 'RGB Split Screen', desc: 'Triptych panels tinted in red, green, and blue.', variant: 'split-rgb', color: '#F43F5E' },
  ], 'medium'),

  // 22. Texture (13)
  ...buildGroup('video', 'Texture', 'texture-overlay', 'overlay', '#A8A29E', 'both', [
    { name: 'Film Grain', desc: 'Fine analog grain texture blended smoothly.', variant: 'grain-fine' },
    { name: 'Dust', desc: 'Soft organic floating dust specks.', variant: 'dust' },
    { name: 'Scratches', desc: 'Fine vertical cinema reel hair scratches.', variant: 'scratches' },
    { name: 'Paper Texture', desc: 'Tactile woven cotton paper fiber overlay.', variant: 'paper', color: '#E7E5E4' },
    { name: 'Wall Texture', desc: 'Subtle matte stucco plaster surface texture.', variant: 'wall', color: '#D6D3D1' },
    { name: 'Concrete', desc: 'Raw urban concrete speckle and grit.', variant: 'concrete', color: '#78716C' },
    { name: 'Canvas', desc: 'Woven fine-art linen painting canvas weave.', variant: 'canvas', color: '#F5F5F4' },
    { name: 'Noise', desc: 'Monochrome matte sensor luminance noise.', variant: 'noise' },
    { name: 'Grunge', desc: 'Heavy distressed urban blotch and scuff edges.', variant: 'grunge', color: '#57534E', tier: 'pro' },
    { name: 'Cracks', desc: 'Delicate aged porcelain and stone fracture lines.', variant: 'cracks', color: '#44403C' },
    { name: 'Vintage Paper', desc: 'Warm aged parchment texture with edge stain.', variant: 'vintage-paper', color: '#D4B483' },
    { name: 'Crosshatch', desc: 'Fine architectural pen diagonal hatching lines.', variant: 'crosshatch', color: '#94A3B8' },
    { name: 'Film Damage', desc: 'Combined flicker, scratches, dust, and gate weave.', variant: 'film-damage', color: '#92400E', tier: 'pro' },
  ], 'light'),

  // 23. Halloween (12)
  ...buildGroup('video', 'Halloween', 'halloween', 'overlay', '#EA580C', 'both', [
    { name: 'Ghost', desc: 'Eerie translucent phantom drifting in cold mist.', variant: 'ghost', trending: true, color: '#E2E8F0' },
    { name: 'Spooky Fog', desc: 'Low swirling toxic-green and slate graveyard fog.', variant: 'spooky-fog', color: '#6EE7B7' },
    { name: 'Blood Drip', desc: 'Stylized crimson drips sliding down top edge.', variant: 'blood-drip', color: '#DC2626' },
    { name: 'Red Moon', desc: 'Large glowing blood-moon orb with dark sky wash.', variant: 'red-moon', color: '#EF4444' },
    { name: 'Bats', desc: 'Silhouetted flying bat flock swooping across sky.', variant: 'bats', color: '#0F172A' },
    { name: 'Spider Web', desc: 'Intricate glowing corner cobweb silhouettes.', variant: 'spider-web', color: '#E2E8F0' },
    { name: 'Horror Flicker', desc: 'Ominous dim shutter flicker with desaturated chill.', variant: 'horror-flicker', color: '#991B1B' },
    { name: 'Dark Glow', desc: 'Heavy shadowed vignette with amber jack-o-lantern rim.', variant: 'dark-glow', color: '#F97316' },
    { name: 'Creepy Eyes', desc: 'Glowing blinking pair of eyes hidden in dark edges.', variant: 'creepy-eyes', color: '#FACC15', tier: 'pro' },
    { name: 'Haunted Mist', desc: 'Cold indigo swirling phantom haze.', variant: 'haunted-mist', color: '#6366F1' },
    { name: 'Pumpkin Glow', desc: 'Warm flickering Halloween amber edge illumination.', variant: 'pumpkin-glow', color: '#EA580C' },
    { name: 'Horror Smoke', desc: 'Billowing dark crimson-grey dramatic smoke plumes.', variant: 'horror-smoke', color: '#7F1D1D' },
  ], 'light'),
];

// =========================================================================
// PART 2: BODY EFFECTS (15 Categories)
// =========================================================================
const BODY_EFFECTS: EffectDefinition[] = [
  // 1. Clone (9)
  ...buildGroup('body', 'Clone', 'body-clone', 'body', '#38BDF8', 'both', [
    { name: 'Clone', desc: 'Duplicates prominent subject silhouette side-by-side.', variant: 'clone-dual', trending: true },
    { name: 'Triple Clone', desc: 'Symmetrical trio clone echo flanking center subject.', variant: 'clone-triple' },
    { name: 'Mirror Clone', desc: 'Facing mirrored twin silhouette copy.', variant: 'clone-mirror' },
    { name: 'Echo Clone', desc: 'Staggered translucent receding silhouette trail.', variant: 'clone-echo', color: '#818CF8' },
    { name: 'Motion Clone', desc: 'Kinetic trailing copies sliding smoothly with motion.', variant: 'clone-motion', color: '#22D3EE' },
    { name: 'Walking Clone', desc: 'Stepped diagonal sequence of layered silhouette copies.', variant: 'clone-walk', tier: 'pro' },
    { name: 'Neon Clone', desc: 'Glowing cyan/magenta outlined duplicate silhouettes.', variant: 'clone-neon', color: '#E879F9', tier: 'pro' },
    { name: 'Shadow Clone', desc: 'Dark smoky flanking shadow silhouettes.', variant: 'clone-shadow', color: '#1E293B' },
    { name: 'Split Clone', desc: 'Left/right drifting clone separation effect.', variant: 'clone-split', color: '#14B8A6' },
  ], 'medium'),

  // 2. Hallucination (9)
  ...buildGroup('body', 'Hallucination', 'body-hallucination', 'body', '#E879F9', 'both', [
    { name: 'Psychedelic', desc: 'Surreal flowing rainbow hue shift around motion.', variant: 'psychedelic', trending: true },
    { name: 'Color Waves', desc: 'Rippling spectrum bands orbiting the frame.', variant: 'color-waves', color: '#A855F7' },
    { name: 'Trail Vision', desc: 'Dreamy multi-hue ghosting trails following movement.', variant: 'trail-vision', color: '#22D3EE' },
    { name: 'Mirror Vision', desc: 'Disorienting layered translucent double reflection.', variant: 'mirror-vision', color: '#EC4899' },
    { name: 'Neon Dream', desc: 'Pastel glowing neon bloom with soft chromatic edge.', variant: 'neon-dream', color: '#F472B6' },
    { name: 'Hypnotic', desc: 'Pulsing concentric spiral wave illusion.', variant: 'hypnotic', color: '#818CF8', tier: 'pro' },
    { name: 'Double Vision', desc: 'Drifting offset RGB translucent duplicate.', variant: 'double-vision', color: '#06B6D4' },
    { name: 'Chromatic Aura', desc: 'Prismatic rainbow glow expanding from bright contours.', variant: 'chroma-aura', color: '#C084FC' },
    { name: 'Blur Vision', desc: 'Pulsing dizzy radial defocus with vivid tints.', variant: 'blur-vision', color: '#F43F5E' },
  ], 'medium'),

  // 3. Stroke (10)
  ...buildGroup('body', 'Stroke', 'body-stroke', 'body', '#22D3EE', 'both', [
    { name: 'Neon Outline', desc: 'Bright electric contour edges traced with Sobel outline.', variant: 'neon-outline', trending: true, color: '#22D3EE' },
    { name: 'White Outline', desc: 'Crisp high-fashion white contour sticker edge.', variant: 'white-outline', color: '#FFFFFF' },
    { name: 'Glowing Outline', desc: 'Luminous blooming silhouette edge aura.', variant: 'glow-outline', color: '#FDE047' },
    { name: 'Fire Outline', desc: 'Animated orange-red flickering flame contour.', variant: 'fire-outline', color: '#F97316', tier: 'pro' },
    { name: 'Electric Outline', desc: 'Crackling bright blue energy arcs along edges.', variant: 'electric-outline', color: '#38BDF8', tier: 'pro' },
    { name: 'Rainbow Outline', desc: 'Flowing full-spectrum gradient contour edge.', variant: 'rainbow-outline', color: '#E879F9' },
    { name: 'Double Outline', desc: 'Offset dual-layered neon magenta and cyan contour.', variant: 'double-outline', color: '#F43F5E' },
    { name: 'Sketch Outline', desc: 'Hand-drawn graphite contour edge sketch.', variant: 'sketch-outline', color: '#475569' },
    { name: 'Laser Outline', desc: 'Razor-sharp glowing laser beam edge trace.', variant: 'laser-outline', color: '#22C55E' },
    { name: 'Color Stroke', desc: 'Bold customizable solid color contour highlight.', variant: 'color-stroke', color: '#A855F7' },
  ], 'medium'),

  // 4. Hair Salon (8)
  ...buildGroup('body', 'Hair Salon', 'body-hair', 'body', '#F472B6', 'both', [
    { name: 'Hair Color', desc: 'Tints upper-region hair highlights with custom color.', variant: 'hair-color', color: '#EC4899' },
    { name: 'Neon Hair', desc: 'Electric vivid highlight tint across upper silhouette.', variant: 'neon-hair', color: '#22D3EE', tier: 'pro' },
    { name: 'Blonde Tint', desc: 'Warm golden honey highlight lift in upper region.', variant: 'blonde', color: '#FDE047' },
    { name: 'Silver Hair', desc: 'Cool platinum silver metallic desaturation.', variant: 'silver', color: '#CBD5E1' },
    { name: 'Blue Hair', desc: 'Deep sapphire cobalt blue highlight tint.', variant: 'blue', color: '#3B82F6' },
    { name: 'Red Hair', desc: 'Rich ruby crimson auburn tint.', variant: 'red', color: '#DC2626' },
    { name: 'Rainbow Hair', desc: 'Multi-hue gradient streak across upper frame.', variant: 'rainbow', color: '#E879F9', tier: 'pro' },
    { name: 'Hair Glow', desc: 'Soft luminous crown rim-light sheen.', variant: 'glow', color: '#FEF08A' },
  ], 'light'),

  // 5. Role (8)
  ...buildGroup('body', 'Role', 'body-role', 'body', '#F59E0B', 'both', [
    { name: 'Cyberpunk', desc: 'Neon cyan-magenta futuristic edge grading and HUD.', variant: 'cyberpunk', trending: true, color: '#E879F9' },
    { name: 'Angel Wings', desc: 'Glowing translucent feathered wing halo behind subject.', variant: 'angel-wings', color: '#FEF9C3', tier: 'pro' },
    { name: 'Devil Horns', desc: 'Glowing crimson aura with stylized upper horn accents.', variant: 'devil-horns', color: '#EF4444' },
    { name: 'Superhero', desc: 'Heroic golden-blue power rim light and dynamic flare.', variant: 'superhero', color: '#3B82F6' },
    { name: 'Robot', desc: 'Metallic desaturated tone with subtle HUD scan grid.', variant: 'robot', color: '#22D3EE' },
    { name: 'Warrior', desc: 'Gritty high-contrast amber-teal cinematic battle look.', variant: 'warrior', color: '#D97706' },
    { name: 'Royal Crown', desc: 'Radiant golden floating crown gleam and warm halo.', variant: 'royal-crown', color: '#FBBF24' },
    { name: 'Fantasy Hero', desc: 'Mystical emerald-violet glow with floating motes.', variant: 'fantasy-hero', color: '#A855F7', tier: 'pro' },
  ], 'medium'),

  // 6. Glowing Lines (8)
  ...buildGroup('body', 'Glowing Lines', 'body-stroke', 'body', '#38BDF8', 'both', [
    { name: 'Neon Lines', desc: 'Crisp glowing neon contour vectors around motion.', variant: 'neon-lines', color: '#22D3EE' },
    { name: 'Energy Lines', desc: 'Vibrant pulsing electric line traces.', variant: 'energy-lines', color: '#3B82F6' },
    { name: 'Orbit Lines', desc: 'Animated glowing orbital ellipse rings circling subject.', variant: 'orbit-lines', color: '#E879F9', tier: 'pro' },
    { name: 'Light Rings', desc: 'Stacked glowing concentric halo rings.', variant: 'light-rings', color: '#FDE047' },
    { name: 'Electric Lines', desc: 'Jagged crackling contour filaments.', variant: 'electric-lines', color: '#38BDF8' },
    { name: 'Laser Lines', desc: 'Precision geometric laser beams framing subject.', variant: 'laser-lines', color: '#22C55E' },
    { name: 'Glowing Contour', desc: 'Soft multi-pass radiant body outline glow.', variant: 'glow-contour', color: '#F472B6' },
    { name: 'Spiral Lines', desc: 'Spinning luminous spiral trails enveloping frame.', variant: 'spiral-lines', color: '#A855F7', tier: 'pro' },
  ], 'medium'),

  // 7. Superpowers (12)
  ...buildGroup('body', 'Superpowers', 'body-energy', 'body', '#F97316', 'both', [
    { name: 'Lightning', desc: 'High-voltage forked electric bolts crackling outward.', variant: 'lightning', trending: true, color: '#38BDF8', tier: 'pro' },
    { name: 'Fire Aura', desc: 'Rising animated amber-orange flame aura around edges.', variant: 'fire-aura', trending: true, color: '#F97316' },
    { name: 'Energy Ball', desc: 'Glowing spinning plasma sphere pulsing with sparks.', variant: 'energy-ball', color: '#22D3EE', tier: 'pro' },
    { name: 'Power Glow', desc: 'Radiant golden super-charged rim glow and upward sparks.', variant: 'power-glow', color: '#FDE047' },
    { name: 'Laser Eyes', desc: 'Twin blazing crimson-cyan beam flares.', variant: 'laser-eyes', color: '#EF4444' },
    { name: 'Magic Aura', desc: 'Swirling arcane violet rune rings and sparkles.', variant: 'magic-aura', color: '#C084FC', tier: 'pro' },
    { name: 'Ice Power', desc: 'Frosty crystalline blue halo with drifting ice shards.', variant: 'ice-power', color: '#7DD3FC' },
    { name: 'Plasma Energy', desc: 'Pulsing magenta-violet plasma tendrils.', variant: 'plasma', color: '#E879F9' },
    { name: 'Force Field', desc: 'Translucent hexagonal energy dome shield.', variant: 'force-field', color: '#06B6D4', tier: 'pro' },
    { name: 'Shockwave', desc: 'Expanding luminous kinetic ring blast.', variant: 'super-shockwave', family: 'shockwave', color: '#38BDF8' },
    { name: 'Electric Aura', desc: 'Crackling cyan-white body contour charge.', variant: 'electric-aura', color: '#67E8F9' },
    { name: 'Super Aura', desc: 'Blazing full-frame golden aura flare with speed streaks.', variant: 'super-aura', color: '#FBBF24' },
  ], 'medium'),

  // 8. Portrait (8)
  ...buildGroup('body', 'Portrait', 'body-portrait', 'body', '#FDA4AF', 'both', [
    { name: 'Skin Smooth', desc: 'Gentle edge-preserving softness for natural portraits.', variant: 'skin-smooth', color: '#FED7AA' },
    { name: 'Soft Focus', desc: 'Creamy shallow-depth glow flattering skin tones.', variant: 'soft-focus', color: '#FCE7F3' },
    { name: 'Portrait Glow', desc: 'Warm luminous fill lifting facial highlights.', variant: 'portrait-glow', color: '#FDE68A' },
    { name: 'Dreamy Portrait', desc: 'Pastel hazy halation for romantic portraits.', variant: 'dreamy', color: '#F9A8D4' },
    { name: 'Beauty Light', desc: 'Balanced studio ring-light brightness and clarity.', variant: 'beauty-light', color: '#FFFFFF' },
    { name: 'Warm Skin', desc: 'Subtle golden-peach warmth boosting healthy tones.', variant: 'warm-skin', color: '#FB923C' },
    { name: 'Sharp Portrait', desc: 'Crisp micro-contrast definition around center focus.', variant: 'sharp-portrait', color: '#60A5FA' },
    { name: 'Studio Light', desc: 'Sculpted directional key light and soft vignette.', variant: 'studio-light', color: '#E2E8F0' },
  ], 'medium'),

  // 9. Mask (8)
  ...buildGroup('body', 'Mask', 'body-mask', 'body', '#6366F1', 'both', [
    { name: 'Cyber Mask', desc: 'Futuristic glowing visor bars and neon HUD overlay.', variant: 'cyber-mask', color: '#22D3EE' },
    { name: 'Neon Mask', desc: 'Vibrant geometric neon mask line framing.', variant: 'neon-mask', color: '#E879F9' },
    { name: 'Glitch Mask', desc: 'Pixelated digital censor strip shifting across upper center.', variant: 'glitch-mask', color: '#38BDF8' },
    { name: 'Anonymous Mask', desc: 'Stylized high-contrast monochrome mask vignette.', variant: 'anon-mask', color: '#E2E8F0' },
    { name: 'Digital Mask', desc: 'Animated LED matrix bar grid overlay.', variant: 'digital-mask', color: '#22C55E', tier: 'pro' },
    { name: 'Mirror Mask', desc: 'Reflective chrome horizontal visor band.', variant: 'mirror-mask', color: '#94A3B8' },
    { name: 'Shadow Mask', desc: 'Dramaticnoir dark upper-eye shadow band.', variant: 'shadow-mask', color: '#0F172A' },
    { name: 'Glow Mask', desc: 'Soft luminous radiant mask contour glow.', variant: 'glow-mask', color: '#FDE047' },
  ], 'light'),

  // 10. Funny Faces (10)
  ...buildGroup('body', 'Funny Faces', 'body-funny', 'warp', '#FBBF24', 'both', [
    { name: 'Big Eyes', desc: 'Dual upper-center bulge magnifying eyes playfully.', variant: 'big-eyes', trending: true },
    { name: 'Wide Face', desc: 'Horizontal elastic center stretch deformation.', variant: 'wide-face' },
    { name: 'Tall Face', desc: 'Vertical comic stretch elongating frame center.', variant: 'tall-face' },
    { name: 'Bubble Head', desc: 'Exaggerated spherical balloon bulge at center.', variant: 'bubble-head' },
    { name: 'Wave Face', desc: 'Wiggly sinusoidal wobble across middle region.', variant: 'wave-face' },
    { name: 'Stretch Face', desc: 'Pulled taffy-style asymmetric stretch.', variant: 'stretch-face' },
    { name: 'Tiny Face', desc: 'Playful inward pinch shrinking the center.', variant: 'tiny-face' },
    { name: 'Alien Face', desc: 'Pinched chin with widened forehead warp and cool tint.', variant: 'alien-face', color: '#4ADE80' },
    { name: 'Cartoon Warp', desc: 'Bouncy animated squash-and-stretch distortion.', variant: 'cartoon-warp' },
    { name: 'Fish Face', desc: 'Pinched center lips with flared outer cheek bulge.', variant: 'fish-face', color: '#38BDF8' },
  ], 'medium'),

  // 11. Selfie (7)
  ...buildGroup('body', 'Selfie', 'body-portrait', 'body', '#F472B6', 'both', [
    { name: 'Soft Selfie', desc: 'Airy clean selfie smoothness with warm highlight lift.', variant: 'soft-selfie', color: '#FCE7F3' },
    { name: 'Glow Selfie', desc: 'Radiant dewy highlight bloom for front-camera clips.', variant: 'glow-selfie', color: '#FDE68A' },
    { name: 'Warm Light', desc: 'Golden hour soft window-light glow.', variant: 'warm-selfie', color: '#FB923C' },
    { name: 'Pastel Glow', desc: 'Sweet lavender-peach pastel atmosphere.', variant: 'pastel-selfie', color: '#F9A8D4' },
    { name: 'Natural Light', desc: 'Clean bright daylight balance without harsh glare.', variant: 'natural-selfie', color: '#E0F2FE' },
    { name: 'Clean Skin', desc: 'Subtle tonal evening preserving crisp detail.', variant: 'clean-skin', color: '#FED7AA' },
    { name: 'Studio Selfie', desc: 'Refined key-light pop with soft background dim.', variant: 'studio-selfie', color: '#CBD5E1' },
  ], 'light'),

  // 12. Dark (6)
  ...buildGroup('body', 'Dark', 'body-mood', 'body', '#475569', 'both', [
    { name: 'Dark Aura', desc: 'Heavy shadowed edge crush with cold cyan rim.', variant: 'dark-aura', color: '#334155' },
    { name: 'Shadow', desc: 'Deep dramatic contrast plunging midtones into shadow.', variant: 'shadow', color: '#0F172A' },
    { name: 'Dark Mood', desc: 'Moody desaturated slate-blue cinema tone.', variant: 'dark-mood', color: '#1E293B' },
    { name: 'Noir Glow', desc: 'Classic monochrome noir with glowing silver highlights.', variant: 'noir-glow', color: '#94A3B8' },
    { name: 'Black Fog', desc: 'Drifting charcoal smoke cloud enveloping edges.', variant: 'black-fog', color: '#27272A' },
    { name: 'Dark Silhouette', desc: 'Stark dramatic backlit silhouette contrast.', variant: 'dark-silhouette', color: '#020617' },
  ], 'light'),

  // 13. Background (7)
  ...buildGroup('body', 'Background', 'body-background', 'body', '#0EA5E9', 'both', [
    { name: 'Background Blur', desc: 'Soft bokeh depth blur keeping center subject crisp.', variant: 'bg-blur', trending: true, params: { blur: 55 } },
    { name: 'Background Dim', desc: 'Darkens outer background to highlight center subject.', variant: 'bg-dim', color: '#020617' },
    { name: 'Background Glow', desc: 'Adds luminous halo ring radiating behind subject.', variant: 'bg-glow', color: '#38BDF8' },
    { name: 'Neon Background', desc: 'Washed magenta-cyan cyber glow around outer edges.', variant: 'bg-neon', color: '#E879F9', tier: 'pro' },
    { name: 'Color Background', desc: 'Replaces dark outer backdrop with smooth tinted wash.', variant: 'bg-color', color: '#6366F1' },
    { name: 'Dark Background', desc: 'Strong radial vignette plunging backdrop into black.', variant: 'bg-dark', color: '#000000' },
    { name: 'Light Background', desc: 'Bright airy studio backdrop lift around outer frame.', variant: 'bg-light', color: '#F8FAFC' },
  ], 'medium'),

  // 14. Mood (8)
  ...buildGroup('body', 'Mood', 'body-mood', 'body', '#818CF8', 'both', [
    { name: 'Dreamy', desc: 'Soft ethereal pastel haze with dreamy warmth.', variant: 'dreamy', color: '#F9A8D4' },
    { name: 'Cinematic', desc: 'Rich teal-and-amber dramatic film grading.', variant: 'cinematic', color: '#0EA5E9', trending: true },
    { name: 'Sad', desc: 'Muted desaturated rainy slate-blue atmosphere.', variant: 'sad', color: '#64748B' },
    { name: 'Warm', desc: 'Cozy inviting golden sunlight color mood.', variant: 'warm', color: '#F59E0B' },
    { name: 'Cold', desc: 'Crisp wintry arctic cyan-blue chill.', variant: 'cold', color: '#38BDF8' },
    { name: 'Mysterious', desc: 'Deep emerald-indigo twilight mystery tone.', variant: 'mysterious', color: '#4F46E5' },
    { name: 'Romantic', desc: 'Velvety rosy blush highlights with gentle glow.', variant: 'romantic', color: '#FB7185' },
    { name: 'Dramatic', desc: 'Punchy high-contrast sculptural lighting mood.', variant: 'dramatic', color: '#DC2626' },
  ], 'light'),

  // 15. Image (6)
  ...buildGroup('body', 'Image', 'cartoon-art', 'post-process', '#22D3EE', 'both', [
    { name: 'Pixelate', desc: 'Clean retro mosaic pixelation blocks across frame.', variant: 'pixelate', color: '#10B981' },
    { name: 'Sketch', desc: 'Crisp graphite edge-drawn portrait sketch.', variant: 'sketch', color: '#64748B' },
    { name: 'Glow Image', desc: 'Bright ethereal luminous highlight aura.', variant: 'glow-img', family: 'light-leak', color: '#FDE047' },
    { name: 'Duotone', desc: 'Bold two-color graphic poster tinting.', variant: 'duotone', color: '#EC4899' },
    { name: 'Posterize', desc: 'Flat graphic tonal poster bands.', variant: 'posterize', color: '#A855F7' },
    { name: 'Outline', desc: 'Clean crisp edge linework silhouette.', variant: 'ink-outline', color: '#22D3EE' },
  ], 'medium'),
];

// =========================================================================
// PART 3: PHOTO EFFECTS (9 Categories)
// =========================================================================
const PHOTO_EFFECTS: EffectDefinition[] = [
  // 1. AI Painting (7) — honestly labeled as generative model-backed
  ...buildGroup('photo', 'AI Painting', 'ai-model', 'ai', '#A855F7', 'photo', [
    { name: 'Oil Painting', desc: 'Requires an external generative painting model to synthesize realistic oil brushwork.', variant: 'ai-oil', availability: 'requires-model', tier: 'pro', deps: ['Generative Image Stylization Model'] },
    { name: 'Watercolor', desc: 'Requires an external generative model for authentic watercolor bleed synthesis.', variant: 'ai-watercolor', availability: 'requires-model', tier: 'pro', deps: ['Generative Image Stylization Model'] },
    { name: 'Acrylic', desc: 'Requires an external generative model for textured acrylic canvas painting.', variant: 'ai-acrylic', availability: 'requires-model', tier: 'pro', deps: ['Generative Image Stylization Model'] },
    { name: 'Sketch Painting', desc: 'Requires an external generative model for expressive artistic sketching.', variant: 'ai-sketch', availability: 'requires-model', deps: ['Generative Sketch Model'] },
    { name: 'Digital Painting', desc: 'Requires an external generative model for concept-art digital rendering.', variant: 'ai-digital', availability: 'requires-model', tier: 'pro', deps: ['Generative Diffusion Model'] },
    { name: 'Ink Painting', desc: 'Requires an external generative model for traditional sumi-e ink wash painting.', variant: 'ai-ink', availability: 'requires-model', deps: ['Generative Image Stylization Model'] },
    { name: 'Pastel Art', desc: 'Requires an external generative model for soft chalk pastel illustration.', variant: 'ai-pastel', availability: 'requires-model', deps: ['Generative Image Stylization Model'] },
  ], 'heavy'),

  // 2. AI Photo (7) — honestly labeled as generative model-backed
  ...buildGroup('photo', 'AI Photo', 'ai-model', 'ai', '#38BDF8', 'photo', [
    { name: 'AI Enhance', desc: 'Requires an external super-resolution / enhancement AI model.', variant: 'ai-enhance', availability: 'requires-model', trending: true, deps: ['ONNX/Server Super-Resolution Model'] },
    { name: 'AI Portrait', desc: 'Requires an external generative portrait relighting and refinement model.', variant: 'ai-portrait', availability: 'requires-model', tier: 'pro', deps: ['Generative Portrait Model'] },
    { name: 'AI Restore', desc: 'Requires an external photo restoration and scratch-inpainting model.', variant: 'ai-restore', availability: 'requires-model', tier: 'pro', deps: ['Photo Restoration Model'] },
    { name: 'AI Colorize', desc: 'Requires an external neural colorization model for monochrome photos.', variant: 'ai-colorize', availability: 'requires-model', deps: ['Neural Colorization Model'] },
    { name: 'AI Upscale', desc: 'Requires an external 4× neural upscaling model.', variant: 'ai-upscale', availability: 'requires-model', tier: 'pro', deps: ['Real-ESRGAN / Super-Res Model'] },
    { name: 'AI Cinematic', desc: 'Requires an external neural cinematic relighting and tone model.', variant: 'ai-cinematic', availability: 'requires-model', deps: ['Generative Relighting Model'] },
    { name: 'AI HDR', desc: 'Requires an external multi-exposure neural HDR reconstruction model.', variant: 'ai-hdr', availability: 'requires-model', deps: ['Neural HDR Model'] },
  ], 'heavy'),

  // 3. Particle Effects (8) — real procedural offline!
  ...buildGroup('photo', 'Particle Effects', 'particle-system', 'particle', '#FBBF24', 'photo', [
    { name: 'Floating Dust', desc: 'Warm suspended dust motes drifting across still photo.', variant: 'light-motes', color: '#FEF08A' },
    { name: 'Light Particles', desc: 'Luminous glowing bokeh orbs rising softly.', variant: 'bokeh-orb', family: 'bokeh', color: '#E0F2FE' },
    { name: 'Sparks', desc: 'Crisp warm sparks erupting gently across scene.', variant: 'sparks', color: '#FB923C' },
    { name: 'Snow', desc: 'Soft animated snowflakes turning photos into winter scenes.', variant: 'snow', family: 'nature-weather', color: '#FFFFFF' },
    { name: 'Rain', desc: 'Realistic diagonal rainfall sweeping over your photo.', variant: 'rain', family: 'nature-weather', color: '#93C5FD' },
    { name: 'Glitter', desc: 'Delicate shimmering multi-color glitter flecks.', variant: 'glitter', family: 'sparkle', color: '#F9A8D4' },
    { name: 'Magic Dust', desc: 'Enchanted violet-gold stardust particles.', variant: 'magic-sparks', color: '#C084FC' },
    { name: 'Petals', desc: 'Drifting soft pink blossom petals.', variant: 'sakura', family: 'nature-weather', color: '#FDA4AF' },
  ], 'light'),

  // 4. Expressions (6) — honestly labeled as generative face-expression model
  ...buildGroup('photo', 'Expressions', 'ai-model', 'ai', '#EC4899', 'photo', [
    { name: 'Smile', desc: 'Requires a facial landmark / generative expression model.', variant: 'expr-smile', availability: 'requires-model', deps: ['Generative Facial Expression Model'] },
    { name: 'Laugh', desc: 'Requires a facial landmark / generative expression model.', variant: 'expr-laugh', availability: 'requires-model', deps: ['Generative Facial Expression Model'] },
    { name: 'Blink', desc: 'Requires a facial landmark / generative expression model.', variant: 'expr-blink', availability: 'requires-model', deps: ['Generative Facial Expression Model'] },
    { name: 'Wink', desc: 'Requires a facial landmark / generative expression model.', variant: 'expr-wink', availability: 'requires-model', deps: ['Generative Facial Expression Model'] },
    { name: 'Surprised', desc: 'Requires a facial landmark / generative expression model.', variant: 'expr-surprised', availability: 'requires-model', deps: ['Generative Facial Expression Model'] },
    { name: 'Serious', desc: 'Requires a facial landmark / generative expression model.', variant: 'expr-serious', availability: 'requires-model', deps: ['Generative Facial Expression Model'] },
  ], 'heavy'),

  // 5. Motion (7) — real procedural offline Ken Burns & 3D parallax!
  ...buildGroup('photo', 'Motion', 'photo-motion', 'motion', '#14B8A6', 'photo', [
    { name: '3D Zoom', desc: 'Smooth cinematic Z-axis push-in bringing photos to life.', variant: '3d-zoom', trending: true },
    { name: 'Parallax Motion', desc: 'Subtle layered depth drift creating 3D photo motion.', variant: 'parallax', tier: 'pro' },
    { name: 'Pan Left', desc: 'Steady documentary pan sliding smoothly left.', variant: 'pan-left' },
    { name: 'Pan Right', desc: 'Steady documentary pan sliding smoothly right.', variant: 'pan-right' },
    { name: 'Zoom In', desc: 'Gentle Ken Burns enlargement toward focal point.', variant: 'zoom-in' },
    { name: 'Zoom Out', desc: 'Gradual reveal zoom retreating to full composition.', variant: 'zoom-out' },
    { name: 'Swing Motion', desc: 'Graceful subtle rotational sway adding life to stills.', variant: 'swing' },
  ], 'light'),

  // 6. Split (6) — real procedural offline!
  ...buildGroup('photo', 'Split', 'mirror-split', 'warp', '#06B6D4', 'photo', [
    { name: 'Two Split', desc: 'Clean dual mirrored split photo layout.', variant: 'split-2' },
    { name: 'Four Split', desc: 'Balanced 2×2 quad photo grid.', variant: 'split-4' },
    { name: 'Mirror Split', desc: 'Book-fold symmetrical mirrored photo.', variant: 'mirror-h' },
    { name: 'Diagonal Split', desc: 'Angled graphic split seam across photo.', variant: 'split-diag' },
    { name: 'Triple Split', desc: 'Stylish three-column triptych layout.', variant: 'split-3' },
    { name: 'Collage Split', desc: 'Dynamic asymmetrical multi-panel collage grid.', variant: 'split-collage', color: '#E879F9', tier: 'pro' },
  ], 'light'),

  // 7. Portrait (7) — real procedural offline!
  ...buildGroup('photo', 'Portrait', 'body-portrait', 'photo', '#FDA4AF', 'photo', [
    { name: 'Soft Glow', desc: 'Dreamy soft portrait bloom flattering skin highlights.', variant: 'soft-focus', color: '#FCE7F3' },
    { name: 'Background Blur', desc: 'Optical portrait bokeh blur around outer frame.', variant: 'bg-blur', family: 'body-background', params: { blur: 55 } },
    { name: 'Skin Smooth', desc: 'Subtle edge-preserving smoothing across portrait.', variant: 'skin-smooth', color: '#FED7AA' },
    { name: 'Studio Light', desc: 'Sculpted directional key-light portrait lift.', variant: 'studio-light', color: '#E2E8F0' },
    { name: 'Portrait Focus', desc: 'Crisp central clarity with softened peripheral vignette.', variant: 'sharp-portrait', color: '#60A5FA' },
    { name: 'Dreamy Portrait', desc: 'Pastel hazy halation romantic portrait finish.', variant: 'dreamy', color: '#F9A8D4' },
    { name: 'Beauty Glow', desc: 'Warm radiant skin glow and gentle highlight lift.', variant: 'portrait-glow', color: '#FDE68A' },
  ], 'medium'),

  // 8. Face Swap (4) — honestly labeled as generative face-swap model
  ...buildGroup('photo', 'Face Swap', 'ai-model', 'ai', '#F43F5E', 'photo', [
    { name: 'Face Replace', desc: 'Requires an external face-swapping model; unavailable offline.', variant: 'swap-replace', availability: 'requires-model', tier: 'pro', deps: ['Face Swap Neural Model'] },
    { name: 'Character Swap', desc: 'Requires an external identity-transfer model.', variant: 'swap-character', availability: 'requires-model', tier: 'pro', deps: ['Identity Transfer Model'] },
    { name: 'Age Swap', desc: 'Requires an external age-progression diffusion model.', variant: 'swap-age', availability: 'requires-model', tier: 'pro', deps: ['Age Transformation Model'] },
    { name: 'Style Swap', desc: 'Requires an external portrait style-transfer model.', variant: 'swap-style', availability: 'requires-model', deps: ['Portrait Style Transfer Model'] },
  ], 'heavy'),

  // 9. Scene Swap (7) — procedural atmospheric scene color grades + clear scope note
  ...buildGroup('photo', 'Scene Swap', 'photo-scene', 'photo', '#0EA5E9', 'photo', [
    { name: 'Studio Background', desc: 'Adds clean studio vignette backdrop lighting tone.', variant: 'scene-studio', color: '#CBD5E1' },
    { name: 'Sunset Scene', desc: 'Bathes scene in rich golden-magenta sunset atmosphere.', variant: 'scene-sunset', color: '#FB923C' },
    { name: 'City Night', desc: 'Applies neon-lit midnight indigo urban lighting wash.', variant: 'scene-city', color: '#3B82F6' },
    { name: 'Nature Scene', desc: 'Refreshes scene with sunlit emerald outdoor atmosphere.', variant: 'scene-nature', color: '#22C55E' },
    { name: 'Beach Scene', desc: 'Infuses warm tropical sand and turquoise ocean light.', variant: 'scene-beach', color: '#06B6D4' },
    { name: 'Snow Scene', desc: 'Adds crisp arctic winter tone with gentle drifting snow.', variant: 'scene-snow', color: '#E0F2FE' },
    { name: 'Neon Scene', desc: 'Transforms lighting with cyberpunk magenta-cyan glow.', variant: 'scene-neon', color: '#E879F9', tier: 'pro' },
  ], 'light'),
];

// =========================================================================
// PART 4: AI EFFECTS (10 Categories, 25 Required Individual AI Effects)
// Honestly marked `requires-model` — never faking generative AI with CSS!
// =========================================================================
const AI_MODEL_SPECS: Array<{ cat: string; spec: FxSpec }> = [
  // Trending
  { cat: 'Trending', spec: { name: 'AI Stylize', desc: 'Generative full-frame artistic restyling (requires external AI model).', variant: 'ai-stylize', trending: true, color: '#E879F9', tier: 'pro' } },
  { cat: 'Trending', spec: { name: 'AI Cyberpunk', desc: 'Generative neon cyberpunk scene transformation (requires external AI model).', variant: 'ai-cyberpunk', trending: true, color: '#22D3EE', tier: 'pro' } },
  { cat: 'Trending', spec: { name: 'AI Photo Animation', desc: 'Generative still-to-video motion synthesis (requires external AI video model).', variant: 'ai-photo-anim', trending: true, color: '#38BDF8', tier: 'pro', media: 'photo' } },

  // Painting
  { cat: 'Painting', spec: { name: 'AI Painting', desc: 'Generative fine-art painting synthesis (requires external AI model).', variant: 'ai-painting', color: '#F59E0B', tier: 'pro' } },
  { cat: 'Painting', spec: { name: 'AI Watercolor', desc: 'Generative pigment watercolor conversion (requires external AI model).', variant: 'ai-watercolor', color: '#2DD4BF' } },
  { cat: 'Painting', spec: { name: 'AI Oil Painting', desc: 'Generative impasto oil brushwork rendering (requires external AI model).', variant: 'ai-oil-painting', color: '#D97706', tier: 'pro' } },
  { cat: 'Painting', spec: { name: 'AI Sketch', desc: 'Generative fine-art charcoal & pencil sketch (requires external AI model).', variant: 'ai-sketch', color: '#94A3B8' } },

  // Comics
  { cat: 'Comics', spec: { name: 'AI Comic', desc: 'Generative comic-book panel stylization (requires external AI model).', variant: 'ai-comic', color: '#EF4444' } },
  { cat: 'Comics', spec: { name: 'AI Illustration', desc: 'Generative editorial illustration conversion (requires external AI model).', variant: 'ai-illustration', color: '#FB7185' } },
  { cat: 'Comics', spec: { name: 'AI Cartoon', desc: 'Generative 2D cartoon rendering (requires external AI model).', variant: 'ai-cartoon', color: '#FBBF24' } },
  { cat: 'Comics', spec: { name: 'AI Pixel Art', desc: 'Generative retro pixel-art sprite synthesis (requires external AI model).', variant: 'ai-pixel-art', color: '#10B981' } },

  // Anime
  { cat: 'Anime', spec: { name: 'AI Anime', desc: 'Generative Japanese anime frame conversion (requires external AI model).', variant: 'ai-anime', trending: true, color: '#60A5FA', tier: 'pro' } },
  { cat: 'Anime', spec: { name: 'AI Character', desc: 'Generative stylized character reinterpretation (requires external AI model).', variant: 'ai-character', color: '#A855F7', tier: 'pro' } },

  // Portrait
  { cat: 'Portrait', spec: { name: 'AI Portrait', desc: 'Generative studio portrait refinement (requires external AI model).', variant: 'ai-portrait', color: '#FDA4AF', tier: 'pro' } },
  { cat: 'Portrait', spec: { name: 'AI Expression', desc: 'Generative facial expression editing (requires external AI model).', variant: 'ai-expression', color: '#F472B6', tier: 'pro' } },

  // Fantasy
  { cat: 'Fantasy', spec: { name: 'AI Fantasy', desc: 'Generative mythical world & attire transformation (requires external AI model).', variant: 'ai-fantasy', color: '#C084FC', tier: 'pro' } },
  { cat: 'Fantasy', spec: { name: 'AI Superhero', desc: 'Generative heroic armor & comic aura transformation (requires external AI model).', variant: 'ai-superhero', color: '#3B82F6', tier: 'pro' } },

  // Cinematic
  { cat: 'Cinematic', spec: { name: 'AI Cinematic', desc: 'Generative film-set lighting & lens synthesis (requires external AI model).', variant: 'ai-cinematic', color: '#0EA5E9' } },
  { cat: 'Cinematic', spec: { name: 'AI Vintage Transformation', desc: 'Generative era-authentic vintage reconstruction (requires external AI model).', variant: 'ai-vintage-tx', color: '#B45309' } },

  // Transformation
  { cat: 'Transformation', spec: { name: 'AI Face Transformation', desc: 'Generative identity/style face morph (requires external AI model).', variant: 'ai-face-tx', color: '#F43F5E', tier: 'pro' } },
  { cat: 'Transformation', spec: { name: 'AI 3D Character', desc: 'Generative Pixar-style 3D character render (requires external AI model).', variant: 'ai-3d-char', trending: true, color: '#818CF8', tier: 'pro' } },

  // Animation
  { cat: 'Animation', spec: { name: 'AI Motion', desc: 'Generative frame-interpolated stylized motion (requires external AI video model).', variant: 'ai-motion', color: '#14B8A6', tier: 'pro' } },
  { cat: 'Animation', spec: { name: 'AI Character Animation', desc: 'Generative full-body character re-animation (requires external AI video model).', variant: 'ai-char-anim', color: '#A855F7', tier: 'pro' } },

  // Background
  { cat: 'Background', spec: { name: 'AI Background', desc: 'Generative intelligent background replacement (requires external AI model).', variant: 'ai-background', color: '#06B6D4', tier: 'pro' } },
  { cat: 'Background', spec: { name: 'AI Scene Transformation', desc: 'Generative full environment swap & relighting (requires external AI model).', variant: 'ai-scene-tx', color: '#6366F1', tier: 'pro' } },
];

const AI_EFFECTS: EffectDefinition[] = AI_MODEL_SPECS.map(({ cat, spec }) =>
  makeFx(
    'ai',
    cat,
    'ai-model',
    'ai',
    spec.color ?? '#A855F7',
    spec.media ?? 'both',
    {
      ...spec,
      availability: 'requires-model',
      deps: spec.deps ?? ['External generative AI model pack (not bundled offline)'],
      downloadableAsset: spec.downloadableAsset ?? 'Optional AI Model Pack',
      perf: 'heavy',
    },
    'heavy',
  ),
);

export const EFFECT_DATABASE: EffectDefinition[] = [
  ...VIDEO_EFFECTS,
  ...BODY_EFFECTS,
  ...PHOTO_EFFECTS,
  ...AI_EFFECTS,
];

const EFFECT_MAP = new Map<string, EffectDefinition>();
for (const def of EFFECT_DATABASE) {
  EFFECT_MAP.set(def.id, def);
}

export function getEffectDefinition(id: string | undefined): EffectDefinition | undefined {
  if (!id) return undefined;
  return EFFECT_MAP.get(id);
}

export function registerCustomEffect(def: EffectDefinition): void {
  if (EFFECT_MAP.has(def.id)) {
    const idx = EFFECT_DATABASE.findIndex((x) => x.id === def.id);
    if (idx >= 0) EFFECT_DATABASE[idx] = def;
  } else {
    EFFECT_DATABASE.push(def);
  }
  EFFECT_MAP.set(def.id, def);
}

export function getCategoriesForSection(section: EffectSection): string[] {
  if (section === 'video') return VIDEO_EFFECT_CATEGORIES;
  if (section === 'body') return BODY_EFFECT_CATEGORIES;
  if (section === 'photo') return PHOTO_EFFECT_CATEGORIES;
  return AI_EFFECT_CATEGORIES;
}

export function getEffectCountBySection(section: EffectSection): number {
  return EFFECT_DATABASE.filter((e) => e.section === section).length;
}

export function queryEffects(opts: EffectQueryOptions): EffectDefinition[] {
  const q = (opts.query ?? '').trim().toLowerCase();
  const favSet = new Set(opts.favoriteIds ?? []);
  const recentOrder = new Map<string, number>();
  (opts.recentIds ?? []).forEach((id, idx) => recentOrder.set(id, idx));

  let list = EFFECT_DATABASE.slice();

  // When searching across the catalog, ignore category restriction so users always find matches
  if (opts.section && opts.section !== 'all' && !q) {
    list = list.filter((e) => e.section === opts.section);
  }

  if (opts.category && opts.category !== 'All' && !q && !opts.favoritesOnly && !opts.recentOnly && !opts.trendingOnly) {
    list = list.filter((e) => e.category === opts.category);
  }

  if (opts.favoritesOnly) {
    list = list.filter((e) => favSet.has(e.id));
  }
  if (opts.recentOnly) {
    list = list.filter((e) => recentOrder.has(e.id));
  }
  if (opts.trendingOnly) {
    list = list.filter((e) => e.trending);
  }
  if (opts.tier && opts.tier !== 'all') {
    list = list.filter((e) => e.tier === opts.tier);
  }

  if (q) {
    list = list.filter(
      (e) =>
        e.name.toLowerCase().includes(q) ||
        e.category.toLowerCase().includes(q) ||
        e.description.toLowerCase().includes(q) ||
        e.tags.some((t) => t.includes(q)),
    );
  }

  if (opts.recentOnly) {
    list.sort((a, b) => (recentOrder.get(a.id) ?? 9999) - (recentOrder.get(b.id) ?? 9999));
  } else if (opts.sort === 'name') {
    list.sort((a, b) => a.name.localeCompare(b.name));
  } else if (opts.sort === 'trending') {
    list.sort((a, b) => Number(Boolean(b.trending)) - Number(Boolean(a.trending)) || a.name.localeCompare(b.name));
  }

  return list;
}
