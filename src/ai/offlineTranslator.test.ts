import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAutoTranslatedSubtitleClips,
  detectSpeechLanguage,
  getDefaultSubtitleTargets,
  translateTextOffline,
} from './offlineTranslator';

test('detectSpeechLanguage accurately separates English, Kurdish Sorani, and Arabic', () => {
  assert.equal(detectSpeechLanguage('Welcome to my channel today'), 'en');
  assert.equal(detectSpeechLanguage('بەخێربێن بۆ کەناڵەکەم و سەیری ڤیدیۆکە بکەن'), 'ckb');
  assert.equal(detectSpeechLanguage('أهلاً بكم في قناتي اليوم'), 'ar');
});

test('getDefaultSubtitleTargets returns complementary target languages', () => {
  assert.deepEqual(getDefaultSubtitleTargets('en'), ['ckb', 'ar']);
  assert.deepEqual(getDefaultSubtitleTargets('ar'), ['en', 'ckb']);
  assert.deepEqual(getDefaultSubtitleTargets('ckb'), ['en', 'ar']);
});

test('translateTextOffline translates English speech into Kurdish Sorani and Arabic offline', () => {
  const toCkb = translateTextOffline('Welcome to my channel', 'en', 'ckb');
  const toAr = translateTextOffline('Welcome to my channel', 'en', 'ar');
  assert.equal(toCkb, 'بەخێربێن بۆ کەناڵەکەم');
  assert.equal(toAr, 'أهلاً بكم في قناتي');
});

test('translateTextOffline translates Arabic speech into English and Kurdish Sorani offline', () => {
  const toEn = translateTextOffline('مرحباً شكراً على المشاهدة', 'ar', 'en');
  const toCkb = translateTextOffline('أهلاً بكم في قناتي', 'ar', 'ckb');
  assert.match(toEn.toLowerCase(), /hello/);
  assert.match(toEn.toLowerCase(), /thanks for watching/);
  assert.equal(toCkb, 'بەخێربێن بۆ کەناڵەکەم');
});

test('translateTextOffline translates Kurdish Sorani speech into English and Arabic offline', () => {
  const toEn = translateTextOffline('بەخێربێن بۆ کەناڵەکەم', 'ckb', 'en');
  const toAr = translateTextOffline('بەخێربێن بۆ کەناڵەکەم', 'ckb', 'ar');
  assert.equal(toEn, 'Welcome to my channel');
  assert.equal(toAr, 'أهلاً بكم في قناتي');
});

test('buildAutoTranslatedSubtitleClips builds dual-language subtitle clips on track_text', () => {
  const clips = buildAutoTranslatedSubtitleClips({
    segments: [{ id: 's1', startTime: 0.5, duration: 3, text: 'Welcome to my channel' }],
    sourceLang: 'en',
    targetLangs: ['ckb', 'ar'],
    includeOriginal: false,
  });

  assert.equal(clips.length, 1);
  assert.equal(clips[0].trackId, 'track_text');
  assert.equal(clips[0].type, 'text');
  assert.equal(clips[0].startTime, 0.5);
  assert.equal(clips[0].duration, 3);
  assert.ok(clips[0].textContent?.includes('بەخێربێن بۆ کەناڵەکەم'));
  assert.ok(clips[0].textContent?.includes('أهلاً بكم في قناتي'));
});
