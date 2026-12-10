import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateProjectDuration,
  createBlankProject,
  createDefaultClip,
  detectBeatMarkers,
  duplicateClip,
  generateOfflineCaptionsFromAudio,
  hitTestVisualClipAtPoint,
  interpolateClipTransformAtTime,
  reorderTrackOrder,
  splitClipAtTime,
  toggleKeyframeAtTime,
  translateCaptionOffline,
  trimClipEdges,
} from './timelineEngine';
import { ANIMATION_LIBRARY, ANIMATION_RECIPES, evaluateClipAnimationTransform } from './animationLibrary';

test('splitClipAtTime splits clip cleanly into two segments preserving total duration', () => {
  const proj = createBlankProject('Test Edit');
  const clip = createDefaultClip({
    id: 'c1',
    trackId: 'track_video',
    type: 'video',
    name: 'Clip 1',
    startTime: 0,
    duration: 6,
  });
  proj.clips.push(clip);

  const split = splitClipAtTime(proj, 'c1', 2.5);
  assert.equal(split.clips.length, 2);
  assert.equal(split.clips[0].duration, 2.5);
  assert.equal(split.clips[1].startTime, 2.5);
  assert.equal(split.clips[1].duration, 3.5);
  assert.equal(calculateProjectDuration(split.clips), 6);
});

test('trimClipEdges enforces minimum duration and updates in/out points', () => {
  const proj = createBlankProject('Trim Edit');
  const clip = createDefaultClip({
    id: 'c1',
    trackId: 'track_video',
    type: 'video',
    name: 'Clip 1',
    startTime: 1,
    duration: 4,
  });
  proj.clips.push(clip);

  const trimmed = trimClipEdges(proj, 'c1', 2, 2.5);
  assert.equal(trimmed.clips[0].startTime, 2);
  assert.equal(trimmed.clips[0].duration, 2.5);
  assert.equal(trimmed.clips[0].inPoint, 1);
  assert.equal(trimmed.clips[0].outPoint, 3.5);
});

test('toggleKeyframeAtTime and interpolateClipTransformAtTime interpolate smoothly', () => {
  const proj = createBlankProject('Keyframe Edit');
  const clip = createDefaultClip({
    id: 'c1',
    trackId: 'track_video',
    type: 'video',
    name: 'Clip 1',
    startTime: 0,
    duration: 4,
  });
  proj.clips.push(clip);

  let next = toggleKeyframeAtTime(proj, 'c1', 0, 'x', 0, 'linear');
  next = toggleKeyframeAtTime(next, 'c1', 2, 'x', 0.4, 'linear');

  const mid = interpolateClipTransformAtTime(next.clips[0], 1);
  assert.ok(Math.abs(mid.x - 0.2) < 0.001);

  // Toggling at existing timestamp removes it
  const removed = toggleKeyframeAtTime(next, 'c1', 2, 'x', 0.4, 'linear');
  assert.equal(removed.clips[0].keyframes.length, 1);
});

test('reorderTrackOrder swaps track order properly', () => {
  const proj = createBlankProject('Reorder');
  const firstId = proj.tracks[0].id;
  const secondId = proj.tracks[1].id;
  const reordered = reorderTrackOrder(proj, firstId, 'down');
  const firstAfter = reordered.tracks.find((t) => t.id === firstId)!;
  const secondAfter = reordered.tracks.find((t) => t.id === secondId)!;
  assert.equal(firstAfter.order, 1);
  assert.equal(secondAfter.order, 0);
});

test('detectBeatMarkers, offline translation, and captions generation work offline', () => {
  const wave = [0.1, 0.9, 0.2, 0.1, 0.95, 0.15, 0.2, 0.88, 0.1];
  const markers = detectBeatMarkers(wave, 9);
  assert.ok(markers.length >= 2);

  const translatedAr = translateCaptionOffline('Welcome to studio offline', 'ar');
  assert.ok(translatedAr.includes('أهلاً بكم'));

  const translatedCkb = translateCaptionOffline('Welcome to studio offline', 'ckb');
  assert.ok(translatedCkb.includes('بەخێربێن'));

  const caps = generateOfflineCaptionsFromAudio(6, 'captions', 'First line. Second line.');
  assert.equal(caps.length, 2);
  assert.ok(caps[0].words.length >= 2);
});

test('evaluateClipAnimationTransform produces finite transforms across all presets', () => {
  assert.ok(ANIMATION_LIBRARY.length >= 40);
  assert.ok(ANIMATION_RECIPES.length >= 5);

  for (const preset of ANIMATION_LIBRARY) {
    const clip = createDefaultClip({
      trackId: 'track_video',
      type: 'video',
      name: preset.name,
      duration: 4,
    });
    if (preset.type === 'In' || preset.type === 'Text') clip.animation.inId = preset.id;
    else if (preset.type === 'Out') clip.animation.outId = preset.id;
    else if (preset.type === 'Combo') clip.animation.comboId = preset.id;
    else if (preset.type === 'Loop') clip.animation.loopId = preset.id;
    else if (preset.type === 'Camera' || preset.type === 'Photo') clip.animation.cameraId = preset.id;
    else if (preset.type === 'AI') clip.animation.aiMotionId = preset.id;

    for (const t of [0.1, 2.0, 3.85]) {
      const res = evaluateClipAnimationTransform(clip, t);
      assert.ok(Number.isFinite(res.scaleX) && Number.isFinite(res.opacity) && Number.isFinite(res.rotation));
    }
  }
});

test('hitTestVisualClipAtPoint prioritizes text/stickers over underlying video and effects, and duplicateClip clones cleanly', () => {
  const proj = createBlankProject('Hit Test');
  const video = createDefaultClip({
    id: 'v1',
    trackId: 'track_video',
    type: 'video',
    name: 'BG Video',
    startTime: 0,
    duration: 5,
  });
  const text = createDefaultClip({
    id: 't1',
    trackId: 'track_text',
    type: 'text',
    name: 'Title',
    startTime: 0,
    duration: 5,
    textContent: 'HELLO',
    transform: { x: 0, y: -0.2, scaleX: 1, scaleY: 1, rotation: 0, opacity: 1 },
  });
  const effect = createDefaultClip({
    id: 'e1',
    trackId: 'track_effect',
    type: 'effect',
    name: 'Glitch',
    startTime: 0,
    duration: 5,
  });
  proj.clips.push(video, effect, text);

  // Tapping near text hits text, NOT full-screen effect or background video
  const hitText = hitTestVisualClipAtPoint(proj, 1.0, 0, -0.2);
  assert.equal(hitText?.id, 't1');

  // Tapping far from text hits video (effect sits behind interactive priority)
  const hitBg = hitTestVisualClipAtPoint(proj, 1.0, 0, 0.35);
  assert.equal(hitBg?.id, 'v1');

  const dup = duplicateClip(proj, 't1');
  assert.equal(dup.project.clips.length, 4);
  assert.ok(dup.newClipId);
});
