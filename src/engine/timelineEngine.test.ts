import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateProjectDuration,
  createBlankProject,
  createDefaultClip,
  detectBeatMarkers,
  duplicateClip,
  findAdjacentKeyframeTime,
  generateOfflineCaptionsFromAudio,
  getMappedSourceTime,
  hitTestVisualClipAtPoint,
  interpolateClipTransformAtTime,
  playheadTimeToScrollLeft,
  reorderTrackOrder,
  scrollLeftToPlayheadTime,
  splitClipAtTime,
  toggleKeyframeAtTime,
  toggleTransformKeyframeBundle,
  translateCaptionOffline,
  trimClipEdges,
} from './timelineEngine';
import { ANIMATION_LIBRARY, ANIMATION_RECIPES, evaluateClipAnimationTransform } from './animationLibrary';
import { ASPECT_RATIO_PRESETS, getCanvasDimensions } from './canvasCompositor';
import { TEXT_IN_ANIMATIONS, TEXT_STYLE_CARDS, TEXT_TEMPLATES } from './textCatalog';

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

test('toggleTransformKeyframeBundle, findAdjacentKeyframeTime, and getMappedSourceTime work accurately', () => {
  const proj = createBlankProject('Advanced Motion');
  const clip = createDefaultClip({
    id: 'v2',
    trackId: 'track_video',
    type: 'video',
    name: 'Speed Clip',
    startTime: 0,
    duration: 4,
    inPoint: 1,
    sourceDuration: 12,
    speed: {
      rate: 1,
      curvePreset: 'flash-in',
      curvePoints: [
        { t: 0, speed: 2 },
        { t: 1, speed: 0.5 },
      ],
    },
  });
  proj.clips.push(clip);

  let updated = toggleTransformKeyframeBundle(proj, 'v2', 0.5, 'ease-out');
  assert.equal(updated.clips[0].keyframes.length, 6);

  updated = {
    ...updated,
    clips: updated.clips.map((c) =>
      c.id === 'v2' ? { ...c, transform: { ...c.transform, scaleX: 1.5, rotation: 30 } } : c
    ),
  };
  updated = toggleTransformKeyframeBundle(updated, 'v2', 2.5, 'ease-in-out');
  assert.equal(updated.clips[0].keyframes.length, 12);

  assert.equal(findAdjacentKeyframeTime(updated.clips[0], 0.5, 'next'), 2.5);
  assert.equal(findAdjacentKeyframeTime(updated.clips[0], 2.5, 'prev'), 0.5);

  const midTransform = interpolateClipTransformAtTime(updated.clips[0], 1.5);
  assert.ok(midTransform.scaleX > 1.1 && midTransform.scaleX < 1.49);

  // Removing bundle at 0.5 removes all 6 channels at that timestamp
  const removed = toggleTransformKeyframeBundle(updated, 'v2', 0.5, 'ease-out');
  assert.equal(removed.clips[0].keyframes.length, 6);

  const srcStart = getMappedSourceTime(clip, 0);
  const srcMid = getMappedSourceTime(clip, 2);
  const srcEnd = getMappedSourceTime(clip, 4);
  assert.equal(srcStart, 1);
  assert.ok(srcMid > srcStart && srcEnd > srcMid);
});

test('getCanvasDimensions supports all 7 aspect ratio presets', () => {
  assert.equal(ASPECT_RATIO_PRESETS.length, 7);
  assert.deepEqual(getCanvasDimensions('9:16'), { width: 540, height: 960 });
  assert.deepEqual(getCanvasDimensions('16:9'), { width: 960, height: 540 });
  assert.deepEqual(getCanvasDimensions('1:1'), { width: 720, height: 720 });
  assert.deepEqual(getCanvasDimensions('4:5'), { width: 640, height: 800 });
  assert.deepEqual(getCanvasDimensions('4:3'), { width: 800, height: 600 });
  assert.deepEqual(getCanvasDimensions('3:4'), { width: 600, height: 800 });
  assert.deepEqual(getCanvasDimensions('21:9'), { width: 1008, height: 432 });
});

test('scrollLeftToPlayheadTime and playheadTimeToScrollLeft map CapCut center-pointer scrolling accurately', () => {
  assert.equal(scrollLeftToPlayheadTime(0, 50, 12), 0);
  assert.equal(scrollLeftToPlayheadTime(250, 50, 12), 5);
  assert.equal(scrollLeftToPlayheadTime(9999, 50, 12), 12);
  assert.equal(scrollLeftToPlayheadTime(-40, 50, 12), 0);

  assert.equal(playheadTimeToScrollLeft(0, 50), 0);
  assert.equal(playheadTimeToScrollLeft(4.5, 60), 270);
});

test('textCatalog includes all 10 templates, 4 new styles, and 12 text animations with valid evaluation', () => {
  const requiredTemplates = [
    'Gaming Intro',
    'Subtitle Pop-up',
    'Word-by-Word Captions',
    'Lyrics Animation',
    'Minimalist Titles',
    'Cinematic Trailer Titles',
    'Retro Text',
    'News Headlines',
    'Lower Thirds',
    'Scrolling Credits',
  ];
  requiredTemplates.forEach((name) => {
    assert.ok(TEXT_TEMPLATES.some((t) => t.name === name), `Missing template: ${name}`);
  });

  const requiredStyles = ['Neon Outline', 'Electric Text', 'Holographic', 'LED Text'];
  requiredStyles.forEach((name) => {
    assert.ok(TEXT_STYLE_CARDS.some((s) => s.name === name), `Missing style: ${name}`);
  });

  const requiredAnims = [
    'in-rotate-in',
    'in-flip-in',
    'txt-typewriter',
    'in-blur-in',
    'in-flicker-in',
    'in-flash-in',
    'in-glitch-in',
    'in-shatter-reveal',
    'in-particle-reveal',
    'in-smoke-reveal',
    'in-light-sweep',
    'in-mask-expansion',
  ];

  for (const id of requiredAnims) {
    assert.ok(TEXT_IN_ANIMATIONS.some((a) => a.id === id), `Missing text anim option: ${id}`);
    const clip = createDefaultClip({
      trackId: 'track_text',
      type: 'text',
      name: id,
      duration: 3,
      animation: {
        inId: id,
        inDuration: 0.8,
        outDuration: 0.5,
        comboDuration: 1.2,
        loopSpeed: 1,
        cameraIntensity: 0.5,
        aiMotionIntensity: 0.5,
      },
    });
    const early = evaluateClipAnimationTransform(clip, 0.25);
    const done = evaluateClipAnimationTransform(clip, 1.5);
    assert.ok(Number.isFinite(early.opacity) && Number.isFinite(done.opacity));
    if (id === 'in-blur-in') assert.ok(early.blur > 1 && done.blur === 0);
    if (id === 'in-shatter-reveal') assert.ok(early.shatterProgress < 1 && done.shatterProgress === 1);
    if (id === 'in-particle-reveal') assert.ok(early.particleProgress < 1 && done.particleProgress === 1);
    if (id === 'in-smoke-reveal') assert.ok(early.smokeProgress < 1 && done.smokeProgress === 1);
    if (id === 'in-light-sweep') assert.ok(early.lightSweepProgress > 0 && done.lightSweepProgress === -1);
    if (id === 'in-mask-expansion') assert.ok(early.maskExpandProgress < 1 && done.maskExpandProgress === 1);
  }
});



