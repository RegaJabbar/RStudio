import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AI_EFFECT_CATEGORIES,
  BODY_EFFECT_CATEGORIES,
  EFFECT_DATABASE,
  PHOTO_EFFECT_CATEGORIES,
  VIDEO_EFFECT_CATEGORIES,
  getEffectCountBySection,
  getEffectDefinition,
  queryEffects,
  registerCustomEffect,
} from './effectCatalog';
import { applyEffectPixels, resolveEffectParamsAtTime } from './effectsEngine';
import { createDefaultEffectParams } from './effectTypes';

function makeTestBuffer(w = 48, h = 36): Uint8ClampedArray {
  const buf = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      buf[i] = Math.round(((Math.sin(y * 0.55 + x * 0.15) + 1) * 0.5) * 210) + 25;
      buf[i + 1] = Math.round(((Math.cos(y * 0.42 - x * 0.2) + 1) * 0.5) * 200) + 30;
      buf[i + 2] = Math.round(((Math.sin(x * 0.35 + y * 0.3) + 1) * 0.5) * 195) + 25;
      buf[i + 3] = 255;
    }
  }
  return buf;
}

function bufferDiff(a: Uint8ClampedArray, b: Uint8ClampedArray): number {
  let total = 0;
  for (let i = 0; i < a.length; i += 4) {
    total += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]);
  }
  return total / (a.length / 4);
}

test('effect catalog covers all 4 sections and all 57 categories with unique IDs', () => {
  assert.equal(VIDEO_EFFECT_CATEGORIES.length, 23);
  assert.equal(BODY_EFFECT_CATEGORIES.length, 15);
  assert.equal(PHOTO_EFFECT_CATEGORIES.length, 9);
  assert.equal(AI_EFFECT_CATEGORIES.length, 10);

  const ids = new Set<string>();
  for (const fx of EFFECT_DATABASE) {
    assert.ok(fx.id.length > 0, `empty id for ${fx.name}`);
    assert.ok(!ids.has(fx.id), `duplicate id ${fx.id}`);
    ids.add(fx.id);
    assert.ok(fx.controls.length > 0, `missing controls for ${fx.id}`);
    assert.ok(fx.description.length > 5, `missing description for ${fx.id}`);
  }

  for (const cat of VIDEO_EFFECT_CATEGORIES) {
    assert.ok(EFFECT_DATABASE.some((e) => e.section === 'video' && e.category === cat), `empty video category: ${cat}`);
  }
  for (const cat of BODY_EFFECT_CATEGORIES) {
    assert.ok(EFFECT_DATABASE.some((e) => e.section === 'body' && e.category === cat), `empty body category: ${cat}`);
  }
  for (const cat of PHOTO_EFFECT_CATEGORIES) {
    assert.ok(EFFECT_DATABASE.some((e) => e.section === 'photo' && e.category === cat), `empty photo category: ${cat}`);
  }
  for (const cat of AI_EFFECT_CATEGORIES) {
    assert.ok(EFFECT_DATABASE.some((e) => e.section === 'ai' && e.category === cat), `empty ai category: ${cat}`);
  }

  assert.ok(getEffectCountBySection('video') >= 280, `expected >=280 video effects, got ${getEffectCountBySection('video')}`);
  assert.ok(getEffectCountBySection('body') >= 120, `expected >=120 body effects, got ${getEffectCountBySection('body')}`);
  assert.ok(getEffectCountBySection('photo') >= 55, `expected >=55 photo effects, got ${getEffectCountBySection('photo')}`);
  assert.equal(getEffectCountBySection('ai'), 25);
});

test('legacy atmospheric IDs remain directly resolvable', () => {
  for (const id of ['light-leak', 'warm-bloom', 'soft-vignette']) {
    const def = getEffectDefinition(id);
    assert.ok(def, `missing legacy effect id ${id}`);
  }
});

test('generative AI effects are honestly flagged requires-model and do not fake pixel edits', () => {
  const aiEffects = EFFECT_DATABASE.filter((e) => e.section === 'ai');
  assert.equal(aiEffects.length, 25);
  for (const fx of aiEffects) {
    assert.equal(fx.availability, 'requires-model');
    assert.ok(fx.dependencies.length > 0);
  }
  const orig = makeTestBuffer(32, 24);
  const copy = new Uint8ClampedArray(orig);
  applyEffectPixels(copy, 32, 24, aiEffects[0], aiEffects[0].defaultParams, 0.5);
  assert.equal(bufferDiff(orig, copy), 0, 'AI model effect should leave pixels untouched offline');
});

test('procedural pixel effects guarantee 0% identity, 100% change, and stronger 200% output', () => {
  const sampleIds = [
    'vid-distortion-wave',
    'vid-lens-fisheye',
    'vid-cartoon-cartoon',
    'vid-glitch-pixel-sort',
    'vid-retro-sepia',
    'vid-trending-hdr',
    'body-stroke-neon-outline',
    'body-background-background-blur',
    'body-funny-faces-big-eyes',
    'body-mood-cinematic',
  ];
  const orig = makeTestBuffer(48, 36);
  for (const id of sampleIds) {
    const def = getEffectDefinition(id);
    assert.ok(def, `missing sample id ${id}`);

    const at0 = new Uint8ClampedArray(orig);
    applyEffectPixels(at0, 48, 36, def, createDefaultEffectParams({ ...def.defaultParams, intensity: 0 }), 0.6);
    assert.equal(bufferDiff(orig, at0), 0, `${id} at 0% must be exact identity`);

    const at100 = new Uint8ClampedArray(orig);
    applyEffectPixels(at100, 48, 36, def, createDefaultEffectParams({ ...def.defaultParams, intensity: 1 }), 0.6);
    const d100 = bufferDiff(orig, at100);
    assert.ok(d100 > 1.0, `${id} at 100% must meaningfully alter pixels (got ${d100})`);

    const at200 = new Uint8ClampedArray(orig);
    applyEffectPixels(at200, 48, 36, def, createDefaultEffectParams({ ...def.defaultParams, intensity: 2 }), 0.6);
    const d200 = bufferDiff(orig, at200);
    assert.ok(d200 >= d100 * 0.99, `${id} at 200% (${d200}) should be >= 100% (${d100})`);

    for (let i = 0; i < at200.length; i++) {
      assert.ok(Number.isFinite(at200[i]) && at200[i] >= 0 && at200[i] <= 255);
    }
  }
});

test('keyframe interpolation handles intensity linear and custom cubic-bezier easing', () => {
  const def = getEffectDefinition('vid-trending-hdr')!;
  const resolved = resolveEffectParamsAtTime(
    {
      effectIntensity: 1,
      effectParams: {},
      transform: { x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 0, opacity: 1 },
      keyframes: [
        { id: 'k1', timeOffset: 0, property: 'intensity', value: 0, easing: 'bezier', bezier: [0.25, 0.1, 0.25, 1] },
        { id: 'k2', timeOffset: 2, property: 'intensity', value: 2, easing: 'linear' },
      ],
    },
    def,
    1.0,
  );
  assert.ok(resolved.intensity > 1.2 && resolved.intensity < 1.9, `expected ease bezier >1.2, got ${resolved.intensity}`);
});

test('search queries across all sections & categories and registerCustomEffect works', () => {
  const matches = queryEffects({ section: 'video', category: 'Trending', query: 'angel wings' });
  assert.ok(matches.some((m) => m.name === 'Angel Wings' && m.section === 'body'));

  const customId = 'custom-test-prism';
  registerCustomEffect({
    ...getEffectDefinition('vid-lens-fisheye')!,
    id: customId,
    name: 'Custom Test Prism',
  });
  assert.equal(getEffectDefinition(customId)?.name, 'Custom Test Prism');
});
