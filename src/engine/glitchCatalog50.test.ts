import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GLITCH_CATALOG_50,
  GLITCH_PARTS,
  GLITCH_PRO_COMBINATIONS,
  GLITCH_TEXT_TECH_SPECS,
  type ComboGenre,
} from './glitchCatalog50';
import { ANIMATION_LIBRARY, evaluateClipAnimationTransform } from './animationLibrary';
import { TRANSITION_MODULES, TRANSITION_PRESETS } from './transitionEngine';
import { createDefaultClip } from './timelineEngine';
import { TEXT_IN_ANIMATIONS } from './textCatalog';
import { applyGlitchEffectToFrame } from './glitchFxEngine';

test('GLITCH_CATALOG_50 contains all 50 sequential entries with all Part 9 fields and independent Veo prompts', () => {
  assert.equal(GLITCH_PARTS.length, 8);
  assert.equal(GLITCH_CATALOG_50.length, 50);

  const seenIds = new Set<string>();
  const requiredAvailability = new Set([
    'Built-in Common',
    'Manual Recreation',
    'Version/Pro-Dependent + Manual Fallback',
  ]);

  const seenPrompts = new Set<string>();
  for (let i = 0; i < GLITCH_CATALOG_50.length; i++) {
    const e = GLITCH_CATALOG_50[i];
    assert.equal(e.number, i + 1, `Entry index ${i} must have number ${i + 1}`);
    assert.ok(!seenIds.has(e.id), `Duplicate ID: ${e.id}`);
    seenIds.add(e.id);

    const textFields = [
      'name',
      'partLabel',
      'category',
      'description',
      'visualAppearance',
      'behavior',
      'direction',
      'speed',
      'intensityLevels',
      'durationRange',
      'bestUsage',
      'capcutAndroidSteps',
      'recommendedSettings',
      'soundEffects',
      'proTips',
      'commonMistakes',
      'veoPrompt',
    ] as const;

    for (const f of textFields) {
      assert.ok(typeof e[f] === 'string' && e[f].trim().length > 4, `Entry #${e.number} missing field ${f}`);
    }

    assert.ok(!seenPrompts.has(e.veoPrompt), `Entry #${e.number} must have an independent unique Veo prompt`);
    seenPrompts.add(e.veoPrompt);
    assert.ok(requiredAvailability.has(e.availability), `Entry #${e.number} has invalid availability label`);
  }

  // Exact counts: 37 effect styles + 6 transitions + 7 text animations = 50
  assert.equal(GLITCH_CATALOG_50.filter((e) => e.kind === 'effect').length, 37);
  assert.equal(GLITCH_CATALOG_50.filter((e) => e.kind === 'transition').length, 6);
  assert.equal(GLITCH_CATALOG_50.filter((e) => e.kind === 'text').length, 7);
});

test('All 6 glitch transitions exist in TRANSITION_PRESETS and TRANSITION_MODULES', () => {
  const transitionEntries = GLITCH_CATALOG_50.filter((e) => e.kind === 'transition');
  const metaIds = new Set(TRANSITION_PRESETS.map((p) => p.id));

  for (const e of transitionEntries) {
    assert.ok(e.transitionPresetId, `Transition entry #${e.number} missing transitionPresetId`);
    assert.ok(metaIds.has(e.transitionPresetId), `Transition ${e.transitionPresetId} missing in TRANSITION_PRESETS`);
    assert.equal(typeof TRANSITION_MODULES[e.transitionPresetId], 'function');
  }
});

test('All 7 glitch text animations (#34-#40) have Part 10 specs and evaluate finite transforms offline', () => {
  assert.equal(GLITCH_TEXT_TECH_SPECS.length, 7);

  const animIds = new Set(ANIMATION_LIBRARY.map((a) => a.id));
  const textCatalogIds = new Set(TEXT_IN_ANIMATIONS.map((t) => t.id));

  for (let i = 0; i < GLITCH_TEXT_TECH_SPECS.length; i++) {
    const spec = GLITCH_TEXT_TECH_SPECS[i];
    assert.equal(spec.number, 34 + i);
    assert.ok(animIds.has(spec.animId), `Animation ${spec.animId} missing in ANIMATION_LIBRARY`);
    assert.ok(textCatalogIds.has(spec.animId), `Animation ${spec.animId} missing in TEXT_IN_ANIMATIONS`);

    const fields = [
      'entrance',
      'motionDistortion',
      'rgbSeparation',
      'exitBehavior',
      'shouldLoop',
      'fontsAndStyle',
      'backgroundColors',
      'musicSync',
      'capcutKeyframes',
    ] as const;
    for (const f of fields) {
      assert.ok(spec[f].trim().length > 2, `Part 10 spec #${spec.number} missing ${f}`);
    }

    const clip = createDefaultClip({
      trackId: 'track_text',
      type: 'text',
      name: spec.name,
      startTime: 0,
      duration: 2.0,
      animation: {
        inId: spec.animId,
        inDuration: 0.8,
        outDuration: 0,
        comboDuration: 0,
        loopSpeed: 1,
        cameraIntensity: 0.6,
        aiMotionIntensity: 0.5,
      },
    });

    for (const t of [0, 0.2, 0.4, 0.79, 1.2]) {
      const ev = evaluateClipAnimationTransform(clip, t);
      assert.ok(Number.isFinite(ev.offsetX) && Number.isFinite(ev.offsetY), `Finite offset for ${spec.animId}@${t}`);
      assert.ok(Number.isFinite(ev.opacity) && ev.opacity >= 0 && ev.opacity <= 1.01, `Valid opacity for ${spec.animId}@${t}`);
      assert.ok(Number.isFinite(ev.rgbSplitAmount), `Finite rgbSplitAmount for ${spec.animId}@${t}`);
      assert.ok(Number.isFinite(ev.slicedTextProgress), `Finite slicedTextProgress for ${spec.animId}@${t}`);
      assert.ok(Number.isFinite(ev.corruptedTextProgress), `Finite corruptedTextProgress for ${spec.animId}@${t}`);
    }
  }
});

test('GLITCH_PRO_COMBINATIONS has 32 unique combos covering all 12 genres with valid runtime references', () => {
  assert.ok(GLITCH_PRO_COMBINATIONS.length >= 32);

  const requiredGenres: ComboGenre[] = [
    'Gaming',
    'FPS',
    'Racing',
    'Fighting',
    'Horror',
    'YouTube Intros',
    'YouTube Outros',
    'Trailers',
    'Cyberpunk',
    'Music Videos',
    'Short-Form',
    'Logo Reveals',
  ];

  const coveredGenres = new Set<string>();
  const effectKinds = new Set(
    GLITCH_CATALOG_50.filter((e) => e.kind === 'effect').map((e) => e.effectKind)
  );
  const transitionIds = new Set(TRANSITION_PRESETS.map((p) => p.id));
  const animIds = new Set(ANIMATION_LIBRARY.map((a) => a.id));
  const comboIds = new Set<string>();

  for (const combo of GLITCH_PRO_COMBINATIONS) {
    assert.ok(!comboIds.has(combo.id), `Duplicate combo id: ${combo.id}`);
    comboIds.add(combo.id);
    coveredGenres.add(combo.genre);

    for (const num of combo.effectNumbers) {
      assert.ok(num >= 1 && num <= 50, `Combo ${combo.name} references invalid effect number ${num}`);
    }
    assert.ok(effectKinds.has(combo.primaryEffectKind), `Combo ${combo.name} invalid primaryEffectKind ${combo.primaryEffectKind}`);
    if (combo.secondaryEffectKind) {
      assert.ok(effectKinds.has(combo.secondaryEffectKind), `Combo ${combo.name} invalid secondaryEffectKind ${combo.secondaryEffectKind}`);
    }
    if (combo.transitionPresetId) {
      assert.ok(transitionIds.has(combo.transitionPresetId), `Combo ${combo.name} invalid transitionPresetId ${combo.transitionPresetId}`);
    }
    if (combo.textAnimId) {
      assert.ok(animIds.has(combo.textAnimId), `Combo ${combo.name} invalid textAnimId ${combo.textAnimId}`);
    }
  }

  for (const genre of requiredGenres) {
    assert.ok(coveredGenres.has(genre), `Missing genre in 32 combos: ${genre}`);
  }
});

test('applyGlitchEffectToFrame executes safely without DOM for all 37 effect styles', () => {
  const effectEntries = GLITCH_CATALOG_50.filter((e) => e.kind === 'effect');
  // In Node environment document is undefined, verify graceful safe no-op without throwing
  for (const entry of effectEntries) {
    const kind = entry.effectKind || entry.id;
    assert.doesNotThrow(() => {
      applyGlitchEffectToFrame({} as CanvasRenderingContext2D, kind, 0.25, 1.0, 320, 180, 0.85);
    }, `Effect ${kind} should not throw in headless Node`);
  }
});
