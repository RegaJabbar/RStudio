import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyTransitionBetweenClips,
  DEFAULT_TRANSITION_DURATION,
  evaluateCubicBezier,
  evaluateSdfShape,
  findActiveClipTransitionOverlap,
  listClipPairsOnProject,
  MAX_TRANSITION_DURATION,
  MIN_TRANSITION_DURATION,
  mirroredRepeatCoord,
  removeTransitionBetweenClips,
  TRANSITION_MODULES,
  TRANSITION_PRESETS,
} from './transitionEngine';
import { createBlankProject, createDefaultClip } from './timelineEngine';
import type { TransitionPresetId } from '../models/types';

const EXPECTED_PRESETS: TransitionPresetId[] = [
  // Basic
  'cross_dissolve',
  'fade_to_black',
  'fade_to_white',
  'strobe_flash',
  'light_leak_overlay',
  // Camera
  'zoom_in_blur',
  'zoom_out_blur',
  'whip_pan_left',
  'whip_pan_right',
  'whip_pan_up',
  'whip_pan_down',
  'spin_3d_cw',
  'spin_3d_ccw',
  'cube_flip_3d',
  'camera_shake',
  // Slide & Split
  'push_left',
  'push_right',
  'push_up',
  'push_down',
  'warp_slide',
  'split_horizontal',
  'split_vertical',
  'mosaic_grid_split',
  // Blur & Optical
  'gaussian_defocus',
  'radial_spin_blur',
  'chromatic_lens_blur',
  'concentric_ripple',
  // Glitch
  'rgb_split',
  'digital_band_glitch',
  'crt_static_noise',
  'pixelate_mosaic',
  'glitch_transition',
  'glitch_flash_transition',
  'block_dissolve_transition',
  'shake_glitch_transition',
  'datamosh_transition',
  // Mask & Wipe
  'linear_wipe',
  'clock_radial_wipe',
  'sdf_shape_reveal',
  'organic_ink_mask',
  'page_curl',
  // Time & Motion
  'velocity_speed_ramp',
  'optical_flow_morph',
];

test('All 43 transition presets are registered in TRANSITION_PRESETS and TRANSITION_MODULES', () => {
  assert.equal(EXPECTED_PRESETS.length, 43);
  assert.equal(TRANSITION_PRESETS.length, 43);

  const metaIds = new Set(TRANSITION_PRESETS.map((p) => p.id));
  for (const id of EXPECTED_PRESETS) {
    assert.ok(metaIds.has(id), `Missing preset metadata for ${id}`);
    assert.equal(typeof TRANSITION_MODULES[id], 'function', `Missing transition module function for ${id}`);
  }
});

test('Cubic-bezier solver respects endpoints, linearity, and overshoot curves', () => {
  assert.equal(evaluateCubicBezier(0, 0.42, 0, 0.58, 1), 0);
  assert.equal(evaluateCubicBezier(1, 0.42, 0, 0.58, 1), 1);

  const linearMid = evaluateCubicBezier(0.5, 0, 0, 1, 1);
  assert.ok(Math.abs(linearMid - 0.5) < 1e-5);

  const easeMid = evaluateCubicBezier(0.5, 0.42, 0, 0.58, 1);
  assert.ok(Math.abs(easeMid - 0.5) < 0.02);

  // Snappy ease-out reaches > 0.7 by t = 0.4
  const snappyEarly = evaluateCubicBezier(0.4, 0.16, 1.0, 0.3, 1.0);
  assert.ok(snappyEarly > 0.7);
});

test('MIRRORED_REPEAT wraps coordinates continuously across integer boundaries without gaps', () => {
  assert.ok(Math.abs(mirroredRepeatCoord(0) - 0) < 1e-6);
  assert.ok(Math.abs(mirroredRepeatCoord(1) - 1) < 1e-6);
  assert.ok(Math.abs(mirroredRepeatCoord(0.25) - 0.25) < 1e-6);
  assert.ok(Math.abs(mirroredRepeatCoord(-0.25) - 0.25) < 1e-6);
  assert.ok(Math.abs(mirroredRepeatCoord(1.25) - 0.75) < 1e-6);
  assert.ok(Math.abs(mirroredRepeatCoord(2.25) - 0.25) < 1e-6);
  assert.ok(Math.abs(mirroredRepeatCoord(-1.25) - 0.75) < 1e-6);
});

test('SDF shapes evaluate negative inside center and positive outside perimeter', () => {
  for (const shape of ['circle', 'diamond', 'heart', 'star'] as const) {
    assert.ok(evaluateSdfShape(0, 0, shape) < 0, `${shape} center should be inside (< 0)`);
    assert.ok(evaluateSdfShape(1.5, 1.5, shape) > 0, `${shape} corner should be outside (> 0)`);
  }
});

test('applyTransitionBetweenClips creates default 0.3s overlap, clamps 0.1s–2.0s, and tracks playhead progress', () => {
  const proj = createBlankProject('Transition Test');
  const clipA = createDefaultClip({ id: 'clipA', trackId: 'track_video', type: 'video', name: 'A', startTime: 0, duration: 5.0 });
  const clipB = createDefaultClip({ id: 'clipB', trackId: 'track_video', type: 'video', name: 'B', startTime: 5.0, duration: 5.0 });
  proj.clips = [clipA, clipB];

  // Default 0.3s overlap
  const withDefault = applyTransitionBetweenClips(proj, 'clipA', 'clipB', { presetId: 'rgb_split' });
  const bAfter = withDefault.clips.find((c) => c.id === 'clipB')!;
  assert.equal(bAfter.transitionIn?.presetId, 'rgb_split');
  assert.equal(bAfter.transitionIn?.duration, DEFAULT_TRANSITION_DURATION);
  assert.ok(Math.abs(bAfter.startTime - 4.7) < 0.001);

  // Midpoint overlap progress should resolve smoothly
  const overlapMid = findActiveClipTransitionOverlap(withDefault.clips, 4.85);
  assert.ok(overlapMid !== null);
  assert.equal(overlapMid.fromClip.id, 'clipA');
  assert.equal(overlapMid.toClip.id, 'clipB');
  assert.ok(Math.abs(overlapMid.rawProgress - 0.5) < 0.01);

  // Duration clamping bounds 0.1s..2.0s
  const withMax = applyTransitionBetweenClips(withDefault, 'clipA', 'clipB', { duration: 4.5 });
  assert.equal(withMax.clips.find((c) => c.id === 'clipB')?.transitionIn?.duration, MAX_TRANSITION_DURATION);

  const withMin = applyTransitionBetweenClips(withMax, 'clipA', 'clipB', { duration: 0.01 });
  assert.equal(withMin.clips.find((c) => c.id === 'clipB')?.transitionIn?.duration, MIN_TRANSITION_DURATION);

  // Pair listing detects overlap and active transition
  const pairs = listClipPairsOnProject(withMin);
  assert.equal(pairs.length, 1);
  assert.ok(Math.abs(pairs[0].overlapSeconds - 0.1) < 0.001);

  // Remove transition restores adjacent boundary cleanly
  const removed = removeTransitionBetweenClips(withMin, 'clipB' === 'clipB' ? 'clipA' : 'clipA', 'clipB');
  const bRestored = removed.clips.find((c) => c.id === 'clipB')!;
  assert.equal(bRestored.transitionIn, undefined);
  assert.ok(Math.abs(bRestored.startTime - 5.0) < 0.001);
});
