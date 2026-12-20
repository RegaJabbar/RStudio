import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ANIMATION_LIBRARY,
  COMBO_ANIMATION_PRESETS,
  COMBO_GROUPS,
  GLITCH_ANIMATION_PRESETS,
  IN_ANIMATION_PRESETS,
  IN_GROUPS,
  OUT_ANIMATION_PRESETS,
  OUT_GROUPS,
  evaluateClipAnimationTransform,
} from './animationLibrary';
import { createDefaultClip } from './timelineEngine';

test('Redesigned animation catalog includes exact counts and all subcategories', () => {
  assert.equal(IN_GROUPS.length, 7);
  assert.equal(OUT_GROUPS.length, 8);
  assert.equal(COMBO_GROUPS.length, 9);

  assert.equal(IN_ANIMATION_PRESETS.length, 70, `Expected 70 IN presets, got ${IN_ANIMATION_PRESETS.length}`);
  assert.equal(OUT_ANIMATION_PRESETS.length, 90, `Expected 90 OUT presets, got ${OUT_ANIMATION_PRESETS.length}`);
  assert.equal(COMBO_ANIMATION_PRESETS.length, 139, `Expected 139 COMBO presets, got ${COMBO_ANIMATION_PRESETS.length}`);

  // No duplicate IDs across the entire library
  const ids = new Set<string>();
  for (const preset of ANIMATION_LIBRARY) {
    assert.ok(!ids.has(preset.id), `Duplicate animation ID: ${preset.id}`);
    ids.add(preset.id);
    assert.ok(preset.name.trim().length > 0);
    assert.ok(preset.category.trim().length > 0);
    assert.ok(preset.description.trim().length > 0);
  }
});

test('All glitch animations are strictly isolated with isGlitch=true under Glitches', () => {
  for (const p of IN_ANIMATION_PRESETS) {
    assert.ok(!p.isGlitch, `Glitch preset leaked into IN: ${p.id}`);
  }
  for (const p of OUT_ANIMATION_PRESETS) {
    assert.ok(!p.isGlitch, `Glitch preset leaked into OUT: ${p.id}`);
  }
  for (const p of COMBO_ANIMATION_PRESETS) {
    assert.ok(!p.isGlitch, `Glitch preset leaked into COMBO: ${p.id}`);
  }
  assert.ok(GLITCH_ANIMATION_PRESETS.length >= 14);
  for (const g of GLITCH_ANIMATION_PRESETS) {
    assert.equal(g.isGlitch, true, `Expected isGlitch=true on ${g.id}`);
    assert.equal(g.group, 'Glitches');
  }
});

test('Every single animation evaluates finite transforms with valid ranges', () => {
  const sampleTimes = [0, 0.1, 0.3, 0.55, 1.0, 2.0, 3.65, 3.95];

  for (const preset of ANIMATION_LIBRARY) {
    const clip = createDefaultClip({
      trackId: 'track_video',
      type: preset.elements.includes('text') && preset.elements.length === 1 ? 'text' : 'video',
      name: preset.name,
      duration: 4.0,
    });
    clip.animation.inDuration = 0.8;
    clip.animation.outDuration = 0.8;
    clip.animation.comboDuration = 2.0;

    if (preset.type === 'In' || preset.type === 'Text') clip.animation.inId = preset.id;
    else if (preset.type === 'Out') clip.animation.outId = preset.id;
    else if (preset.type === 'Combo') clip.animation.comboId = preset.id;
    else if (preset.type === 'Loop') clip.animation.loopId = preset.id;
    else if (preset.type === 'Camera' || preset.type === 'Photo') clip.animation.cameraId = preset.id;
    else if (preset.type === 'AI') clip.animation.aiMotionId = preset.id;

    for (const t of sampleTimes) {
      const ev = evaluateClipAnimationTransform(clip, t);
      assert.ok(Number.isFinite(ev.offsetX) && Number.isFinite(ev.offsetY), `Bad offset for ${preset.id}@${t}`);
      assert.ok(Number.isFinite(ev.scaleX) && ev.scaleX > 0, `Bad scaleX for ${preset.id}@${t}`);
      assert.ok(Number.isFinite(ev.scaleY) && ev.scaleY > 0, `Bad scaleY for ${preset.id}@${t}`);
      assert.ok(Number.isFinite(ev.rotation), `Bad rotation for ${preset.id}@${t}`);
      assert.ok(Number.isFinite(ev.skewX) && Number.isFinite(ev.skewY), `Bad skew for ${preset.id}@${t}`);
      assert.ok(ev.opacity >= 0 && ev.opacity <= 1, `Bad opacity for ${preset.id}@${t}: ${ev.opacity}`);
      assert.ok(ev.maskProgress >= 0 && ev.maskProgress <= 1, `Bad maskProgress for ${preset.id}@${t}`);
      assert.ok(ev.splitProgress >= 0 && ev.splitProgress <= 1, `Bad splitProgress for ${preset.id}@${t}`);
    }
  }
});

test('Key geometric masks, split panels, 3D cubes, and sequential text modes activate correctly', () => {
  const mk = (patch: Partial<ReturnType<typeof createDefaultClip>['animation']>) => {
    const clip = createDefaultClip({ trackId: 'track_video', type: 'text', name: 'Test', duration: 4 });
    clip.animation = { ...clip.animation, inDuration: 0.8, outDuration: 0.8, comboDuration: 2.0, ...patch };
    return clip;
  };

  assert.equal(evaluateClipAnimationTransform(mk({ inId: 'in-diamond-zoom' }), 0.2).maskShape, 'diamond');
  assert.equal(evaluateClipAnimationTransform(mk({ inId: 'in-star-reveal' }), 0.2).maskShape, 'star');
  assert.equal(evaluateClipAnimationTransform(mk({ inId: 'in-stripe-merge' }), 0.2).splitMode, 'stripe-merge');
  assert.equal(evaluateClipAnimationTransform(mk({ inId: 'in-txt-word-by-word' }), 0.3).wordRevealMode, 'in');
  assert.equal(evaluateClipAnimationTransform(mk({ outId: 'out-txt-random-chars' }), 3.6).randomCharsOutProgress >= 0, true);
  assert.equal(evaluateClipAnimationTransform(mk({ outId: 'out-circular-scan-out' }), 3.6).maskShape, 'circular-scan');
  assert.equal(evaluateClipAnimationTransform(mk({ comboId: 'combo-cube-1' }), 1.0).splitMode, 'cube');
  assert.equal(evaluateClipAnimationTransform(mk({ comboId: 'combo-magic-cube-2' }), 1.0).splitMode, 'magic-cube');
  assert.equal(evaluateClipAnimationTransform(mk({ comboId: 'combo-revolving-checker-1' }), 1.0).splitMode, 'revolving-checker');
  assert.equal(evaluateClipAnimationTransform(mk({ comboId: 'combo-trisect-1' }), 1.0).splitMode, 'trisect');
  assert.equal(evaluateClipAnimationTransform(mk({ comboId: 'combo-3d-card-6' }), 1.0).splitMode, 'card-3d');
  assert.equal(evaluateClipAnimationTransform(mk({ comboId: 'combo-puzzle' }), 1.0).splitMode, 'puzzle');
  assert.equal(evaluateClipAnimationTransform(mk({ comboId: 'combo-blinds' }), 1.0).splitMode, 'blinds');
});
