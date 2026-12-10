import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AI_EMOTIONS,
  AI_VOICE_LIBRARY,
  PRO_VOICE_PROFILES,
  SUPPORTED_TTS_LANGUAGES,
  expandOfflineScript,
  generateOfflineScript,
  parseDialogueScript,
  rewriteOfflineScript,
  synthesizeSpeechPcmOffline,
} from './offlineTtsEngine';

test('AI voice library covers Male, Female, Character, Special, and Arabic regional accents', () => {
  const genders = new Set(AI_VOICE_LIBRARY.map((v) => v.gender));
  assert.ok(genders.has('Male'));
  assert.ok(genders.has('Female'));
  assert.ok(genders.has('Character'));
  assert.ok(genders.has('Special'));

  const arabicSpec = SUPPORTED_TTS_LANGUAGES.find((l) => l.code === 'ar')!;
  assert.ok(arabicSpec.accents.includes('Modern Standard Arabic'));
  assert.ok(arabicSpec.accents.includes('Iraqi Arabic'));
  assert.ok(arabicSpec.accents.includes('Gulf Arabic'));
  assert.ok(arabicSpec.accents.includes('Saudi Arabic'));
  assert.ok(arabicSpec.accents.includes('Egyptian Arabic'));
  assert.ok(arabicSpec.accents.includes('Levantine Arabic'));

  assert.ok(AI_EMOTIONS.length >= 20);
  assert.ok(PRO_VOICE_PROFILES.length >= 8);
});

test('offline script generator, expander, rewriter, and dialogue parser work deterministically', () => {
  const script = generateOfflineScript('4K travel reels', 'YouTube Narration');
  assert.ok(script.includes('4K travel reels'));

  const expanded = expandOfflineScript(script);
  assert.ok(expanded.length > script.length);

  const rewritten = rewriteOfflineScript(script);
  assert.ok(rewritten.includes('sharper cut'));

  const turns = parseDialogueScript('[Alex]: Hello there.\n[Claire]: Ready to edit offline.');
  assert.equal(turns.length, 2);
  assert.equal(turns[0].speaker, 'Alex');
  assert.equal(turns[1].speaker, 'Claire');
});

test('synthesizeSpeechPcmOffline generates valid non-zero audio samples and waveform', () => {
  const res = synthesizeSpeechPcmOffline({
    text: 'Testing offline voice synthesis engine',
    voice: AI_VOICE_LIBRARY[0],
    speed: 1.0,
    pitchSemitones: 0,
    emotion: 'Confident',
    sampleRate: 22050,
    channels: 1,
    voiceEnhance: true,
    noiseReduce: true,
    fadeIn: 0.05,
    fadeOut: 0.1,
    voiceChanger: 'none',
  });

  assert.ok(res.duration > 0.5);
  assert.ok(res.samples.length > 1000);
  assert.equal(res.waveform.length, 48);
  const peak = res.samples.reduce((m, s) => Math.max(m, Math.abs(s)), 0);
  assert.ok(peak > 0.1 && peak <= 1.0);
});
