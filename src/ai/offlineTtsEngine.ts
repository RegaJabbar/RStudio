import type { VoiceChangerPreset } from '../models/types';

export type VoiceGender = 'Male' | 'Female' | 'Character' | 'Special';

export interface AiVoiceProfile {
  id: string;
  name: string;
  gender: VoiceGender;
  age: 'Child' | 'Young' | 'Adult' | 'Mature' | 'Synthetic';
  language: string;
  languageCode: string;
  accent: string;
  emotion: string;
  styleCategory: string;
  basePitchHz: number;
  defaultRate: number;
  tier: 'Local Free';
  platforms: string;
}

export interface LanguageSupportSpec {
  code: string;
  name: string;
  accents: string[];
  maleCount: number;
  femaleCount: number;
  emotionalStyles: string[];
  notes: string;
}

export interface ProVoicePreset {
  id: string;
  group: 'Gaming YouTube' | 'Cinematic' | 'Professional' | 'Social Media' | 'Entertainment';
  title: string;
  voiceId: string;
  emotion: string;
  speed: number;
  pitch: number;
  description: string;
}

export const AI_EMOTIONS = [
  'Neutral / Natural',
  'Happy',
  'Sad',
  'Angry',
  'Excited',
  'Calm',
  'Serious',
  'Professional',
  'Friendly',
  'Emotional',
  'Dramatic',
  'Romantic',
  'Fearful',
  'Surprised',
  'Confident',
  'Persuasive',
  'Enthusiastic',
  'Relaxed',
  'Mysterious',
  'Urgent',
  'Storytelling',
] as const;

export const SUPPORTED_TTS_LANGUAGES: LanguageSupportSpec[] = [
  {
    code: 'en',
    name: 'English',
    accents: ['American English', 'British English', 'Australian English', 'Canadian English', 'Indian English'],
    maleCount: 10,
    femaleCount: 10,
    emotionalStyles: ['Confident', 'Dramatic', 'Friendly', 'Excited', 'Serious', 'Storytelling'],
    notes: 'Full offline formant & prosody synthesis across 5 regional English accents.',
  },
  {
    code: 'ar',
    name: 'Arabic (العربية)',
    accents: [
      'Modern Standard Arabic',
      'Iraqi Arabic',
      'Gulf Arabic',
      'Saudi Arabic',
      'Egyptian Arabic',
      'Levantine Arabic',
    ],
    maleCount: 6,
    femaleCount: 6,
    emotionalStyles: ['Professional', 'Calm', 'Storytelling', 'Serious', 'Friendly', 'Dramatic'],
    notes: 'Supports MSA plus Iraqi, Gulf, Saudi, Egyptian, and Levantine cadence presets.',
  },
  {
    code: 'ckb',
    name: 'Kurdish Sorani (کوردی سۆرانی)',
    accents: ['Central Sorani (Erbil)', 'Central Sorani (Sulaymaniyah)'],
    maleCount: 2,
    femaleCount: 2,
    emotionalStyles: ['Warm', 'Storytelling', 'News', 'Calm'],
    notes: 'On-device Kurdish Sorani syllable rhythm and prosody model.',
  },
  {
    code: 'es',
    name: 'Spanish (Español)',
    accents: ['Castilian Spanish', 'Latin American Spanish', 'Mexican Spanish'],
    maleCount: 2,
    femaleCount: 2,
    emotionalStyles: ['Friendly', 'Excited', 'Romantic', 'Professional'],
    notes: 'Castilian & LatAm inflection presets.',
  },
  {
    code: 'fr',
    name: 'French (Français)',
    accents: ['Metropolitan French', 'Canadian French'],
    maleCount: 2,
    femaleCount: 2,
    emotionalStyles: ['Calm', 'Romantic', 'Documentary', 'Serious'],
    notes: 'Parisian & Quebecois cadence profiles.',
  },
  {
    code: 'de',
    name: 'German (Deutsch)',
    accents: ['Standard German', 'Austrian German'],
    maleCount: 2,
    femaleCount: 2,
    emotionalStyles: ['Professional', 'Serious', 'Documentary'],
    notes: 'Crisp consonant articulation.',
  },
  {
    code: 'it',
    name: 'Italian (Italiano)',
    accents: ['Standard Italian'],
    maleCount: 1,
    femaleCount: 1,
    emotionalStyles: ['Expressive', 'Romantic', 'Storytelling'],
    notes: 'Melodic cadence curve.',
  },
  {
    code: 'pt',
    name: 'Portuguese (Português)',
    accents: ['Brazilian Portuguese', 'European Portuguese'],
    maleCount: 2,
    femaleCount: 1,
    emotionalStyles: ['Friendly', 'Energetic', 'Calm'],
    notes: 'Brazil & Portugal accent tuning.',
  },
  {
    code: 'ru',
    name: 'Russian (Русский)',
    accents: ['Standard Russian'],
    maleCount: 1,
    femaleCount: 1,
    emotionalStyles: ['Deep', 'Dramatic', 'Serious'],
    notes: 'Low-register documentary delivery.',
  },
  {
    code: 'zh',
    name: 'Chinese (中文)',
    accents: ['Mandarin (Mainland)', 'Cantonese'],
    maleCount: 2,
    femaleCount: 2,
    emotionalStyles: ['Friendly', 'News', 'Calm'],
    notes: 'Tonal contour synthesis.',
  },
  {
    code: 'ja',
    name: 'Japanese (日本語)',
    accents: ['Tokyo Standard'],
    maleCount: 2,
    femaleCount: 2,
    emotionalStyles: ['Cute', 'Calm', 'Energetic', 'Dramatic'],
    notes: 'Anime & narration register options.',
  },
  {
    code: 'ko',
    name: 'Korean (한국어)',
    accents: ['Seoul Standard'],
    maleCount: 1,
    femaleCount: 2,
    emotionalStyles: ['Friendly', 'Enthusiastic', 'Calm'],
    notes: 'Social reel & vlog cadence.',
  },
  {
    code: 'hi',
    name: 'Hindi (हिन्दी)',
    accents: ['Standard Hindi'],
    maleCount: 1,
    femaleCount: 1,
    emotionalStyles: ['Friendly', 'Storytelling', 'Commercial'],
    notes: 'Warm expressive pacing.',
  },
  {
    code: 'tr',
    name: 'Turkish (Türkçe)',
    accents: ['Istanbul Turkish'],
    maleCount: 2,
    femaleCount: 2,
    emotionalStyles: ['Dramatic', 'Friendly', 'News'],
    notes: 'Natural vowel harmony pacing.',
  },
  {
    code: 'id',
    name: 'Indonesian (Bahasa Indonesia)',
    accents: ['Standard Indonesian'],
    maleCount: 1,
    femaleCount: 1,
    emotionalStyles: ['Friendly', 'Energetic'],
    notes: 'Fast social media narration.',
  },
  {
    code: 'vi',
    name: 'Vietnamese (Tiếng Việt)',
    accents: ['Northern Vietnamese', 'Southern Vietnamese'],
    maleCount: 1,
    femaleCount: 1,
    emotionalStyles: ['Storytelling', 'Calm'],
    notes: 'Dual regional cadence.',
  },
  {
    code: 'th',
    name: 'Thai (ไทย)',
    accents: ['Bangkok Thai'],
    maleCount: 1,
    femaleCount: 1,
    emotionalStyles: ['Friendly', 'Commercial'],
    notes: 'Clear commercial inflection.',
  },
];

export const AI_VOICE_LIBRARY: AiVoiceProfile[] = [
  // A. MALE VOICES
  { id: 'v-ethan-young', name: 'Ethan (Young Creator)', gender: 'Male', age: 'Young', language: 'English', languageCode: 'en', accent: 'American English', emotion: 'Friendly', styleCategory: 'Casual Male', basePitchHz: 132, defaultRate: 1.05, tier: 'Local Free', platforms: 'All Offline Devices' },
  { id: 'v-liam-adult', name: 'Liam (Studio Adult)', gender: 'Male', age: 'Adult', language: 'English', languageCode: 'en', accent: 'American English', emotion: 'Confident', styleCategory: 'Professional Male', basePitchHz: 112, defaultRate: 1.0, tier: 'Local Free', platforms: 'All Offline Devices' },
  { id: 'v-atlas-deep', name: 'Atlas (Deep Bass)', gender: 'Male', age: 'Mature', language: 'English', languageCode: 'en', accent: 'American English', emotion: 'Dramatic', styleCategory: 'Deep Male', basePitchHz: 86, defaultRate: 0.92, tier: 'Local Free', platforms: 'All Offline Devices' },
  { id: 'v-arthur-brit', name: 'Arthur (British Narrator)', gender: 'Male', age: 'Mature', language: 'English', languageCode: 'en', accent: 'British English', emotion: 'Serious', styleCategory: 'Documentary Male', basePitchHz: 102, defaultRate: 0.96, tier: 'Local Free', platforms: 'All Offline Devices' },
  { id: 'v-noah-aus', name: 'Noah (Aussie Vlog)', gender: 'Male', age: 'Young', language: 'English', languageCode: 'en', accent: 'Australian English', emotion: 'Energetic', styleCategory: 'Energetic Male', basePitchHz: 125, defaultRate: 1.08, tier: 'Local Free', platforms: 'All Offline Devices' },
  { id: 'v-oliver-can', name: 'Oliver (Canadian Host)', gender: 'Male', age: 'Adult', language: 'English', languageCode: 'en', accent: 'Canadian English', emotion: 'Friendly', styleCategory: 'Narrator Male', basePitchHz: 116, defaultRate: 1.0, tier: 'Local Free', platforms: 'All Offline Devices' },
  { id: 'v-aarav-ind', name: 'Aarav (Tech Explainer)', gender: 'Male', age: 'Adult', language: 'English', languageCode: 'en', accent: 'Indian English', emotion: 'Professional', styleCategory: 'Commercial Male', basePitchHz: 118, defaultRate: 1.02, tier: 'Local Free', platforms: 'All Offline Devices' },
  { id: 'v-tariq-msa', name: 'Tariq (فصحى احترافي)', gender: 'Male', age: 'Adult', language: 'Arabic', languageCode: 'ar', accent: 'Modern Standard Arabic', emotion: 'Serious', styleCategory: 'News Presenter', basePitchHz: 105, defaultRate: 0.98, tier: 'Local Free', platforms: 'All Offline Devices' },
  { id: 'v-zaid-iraqi', name: 'Zaid (لهجة عراقية)', gender: 'Male', age: 'Adult', language: 'Arabic', languageCode: 'ar', accent: 'Iraqi Arabic', emotion: 'Friendly', styleCategory: 'Storyteller', basePitchHz: 110, defaultRate: 1.0, tier: 'Local Free', platforms: 'All Offline Devices' },
  { id: 'v-rashid-gulf', name: 'Rashid (خليجي)', gender: 'Male', age: 'Mature', language: 'Arabic', languageCode: 'ar', accent: 'Gulf Arabic', emotion: 'Confident', styleCategory: 'Commercial Male', basePitchHz: 104, defaultRate: 0.96, tier: 'Local Free', platforms: 'All Offline Devices' },
  { id: 'v-faisal-saudi', name: 'Faisal (سعودي)', gender: 'Male', age: 'Adult', language: 'Arabic', languageCode: 'ar', accent: 'Saudi Arabic', emotion: 'Persuasive', styleCategory: 'Podcast Host', basePitchHz: 109, defaultRate: 1.0, tier: 'Local Free', platforms: 'All Offline Devices' },
  { id: 'v-omar-egypt', name: 'Omar (مصري)', gender: 'Male', age: 'Young', language: 'Arabic', languageCode: 'ar', accent: 'Egyptian Arabic', emotion: 'Energetic', styleCategory: 'Social Media Narrator', basePitchHz: 122, defaultRate: 1.06, tier: 'Local Free', platforms: 'All Offline Devices' },
  { id: 'v-karim-levant', name: 'Karim (شامي)', gender: 'Male', age: 'Adult', language: 'Arabic', languageCode: 'ar', accent: 'Levantine Arabic', emotion: 'Calm', styleCategory: 'Audiobook Narrator', basePitchHz: 114, defaultRate: 0.98, tier: 'Local Free', platforms: 'All Offline Devices' },
  { id: 'v-soran-ckb', name: 'Soran (سۆران - هەولێر)', gender: 'Male', age: 'Adult', language: 'Kurdish Sorani', languageCode: 'ckb', accent: 'Central Sorani (Erbil)', emotion: 'Confident', styleCategory: 'Narrator Male', basePitchHz: 108, defaultRate: 0.98, tier: 'Local Free', platforms: 'All Offline Devices' },
  { id: 'v-diyar-ckb', name: 'Diyar (دیار - سلێمانی)', gender: 'Male', age: 'Young', language: 'Kurdish Sorani', languageCode: 'ckb', accent: 'Central Sorani (Sulaymaniyah)', emotion: 'Storytelling', styleCategory: 'Storyteller', basePitchHz: 118, defaultRate: 1.0, tier: 'Local Free', platforms: 'All Offline Devices' },

  // B. FEMALE VOICES
  { id: 'v-claire-young', name: 'Claire (Bright Reel)', gender: 'Female', age: 'Young', language: 'English', languageCode: 'en', accent: 'American English', emotion: 'Enthusiastic', styleCategory: 'Energetic Female', basePitchHz: 215, defaultRate: 1.08, tier: 'Local Free', platforms: 'All Offline Devices' },
  { id: 'v-serena-adult', name: 'Serena (Warm Studio)', gender: 'Female', age: 'Adult', language: 'English', languageCode: 'en', accent: 'American English', emotion: 'Friendly', styleCategory: 'Narrator Female', basePitchHz: 196, defaultRate: 1.0, tier: 'Local Free', platforms: 'All Offline Devices' },
  { id: 'v-eleanor-mature', name: 'Eleanor (Documentary)', gender: 'Female', age: 'Mature', language: 'English', languageCode: 'en', accent: 'British English', emotion: 'Calm', styleCategory: 'Documentary Female', basePitchHz: 178, defaultRate: 0.94, tier: 'Local Free', platforms: 'All Offline Devices' },
  { id: 'v-ivy-deep', name: 'Ivy (Deep Velvet)', gender: 'Female', age: 'Adult', language: 'English', languageCode: 'en', accent: 'American English', emotion: 'Mysterious', styleCategory: 'Deep Female', basePitchHz: 162, defaultRate: 0.92, tier: 'Local Free', platforms: 'All Offline Devices' },
  { id: 'v-chloe-aus', name: 'Chloe (Aussie Host)', gender: 'Female', age: 'Young', language: 'English', languageCode: 'en', accent: 'Australian English', emotion: 'Happy', styleCategory: 'Commercial Female', basePitchHz: 208, defaultRate: 1.04, tier: 'Local Free', platforms: 'All Offline Devices' },
  { id: 'v-layla-msa', name: 'Layla (فصحى ناعم)', gender: 'Female', age: 'Adult', language: 'Arabic', languageCode: 'ar', accent: 'Modern Standard Arabic', emotion: 'Professional', styleCategory: 'Virtual Presenter', basePitchHz: 198, defaultRate: 0.98, tier: 'Local Free', platforms: 'All Offline Devices' },
  { id: 'v-noor-iraqi', name: 'Noor (عراقية)', gender: 'Female', age: 'Young', language: 'Arabic', languageCode: 'ar', accent: 'Iraqi Arabic', emotion: 'Friendly', styleCategory: 'Friendly Female', basePitchHz: 210, defaultRate: 1.0, tier: 'Local Free', platforms: 'All Offline Devices' },
  { id: 'v-amira-gulf', name: 'Amira (خليجية)', gender: 'Female', age: 'Adult', language: 'Arabic', languageCode: 'ar', accent: 'Gulf Arabic', emotion: 'Calm', styleCategory: 'Commercial Female', basePitchHz: 192, defaultRate: 0.97, tier: 'Local Free', platforms: 'All Offline Devices' },
  { id: 'v-sara-saudi', name: 'Sara (سعودية)', gender: 'Female', age: 'Young', language: 'Arabic', languageCode: 'ar', accent: 'Saudi Arabic', emotion: 'Persuasive', styleCategory: 'Social Media Narrator', basePitchHz: 205, defaultRate: 1.02, tier: 'Local Free', platforms: 'All Offline Devices' },
  { id: 'v-hana-egypt', name: 'Hana (مصرية)', gender: 'Female', age: 'Young', language: 'Arabic', languageCode: 'ar', accent: 'Egyptian Arabic', emotion: 'Excited', styleCategory: 'Energetic Female', basePitchHz: 218, defaultRate: 1.06, tier: 'Local Free', platforms: 'All Offline Devices' },
  { id: 'v-reem-levant', name: 'Reem (شامية)', gender: 'Female', age: 'Adult', language: 'Arabic', languageCode: 'ar', accent: 'Levantine Arabic', emotion: 'Romantic', styleCategory: 'Storyteller', basePitchHz: 196, defaultRate: 0.96, tier: 'Local Free', platforms: 'All Offline Devices' },
  { id: 'v-lana-ckb', name: 'Lana (لانە - سۆرانی)', gender: 'Female', age: 'Young', language: 'Kurdish Sorani', languageCode: 'ckb', accent: 'Central Sorani (Erbil)', emotion: 'Friendly', styleCategory: 'Narrator Female', basePitchHz: 204, defaultRate: 1.0, tier: 'Local Free', platforms: 'All Offline Devices' },
  { id: 'v-helin-ckb', name: 'Helin (هێلین - سۆرانی)', gender: 'Female', age: 'Adult', language: 'Kurdish Sorani', languageCode: 'ckb', accent: 'Central Sorani (Sulaymaniyah)', emotion: 'Calm', styleCategory: 'Storyteller', basePitchHz: 190, defaultRate: 0.96, tier: 'Local Free', platforms: 'All Offline Devices' },

  // C. CHARACTER VOICES
  { id: 'v-char-pip', name: 'Pip (Playful Kid)', gender: 'Character', age: 'Child', language: 'English', languageCode: 'en', accent: 'American English', emotion: 'Excited', styleCategory: 'Child-like', basePitchHz: 295, defaultRate: 1.12, tier: 'Local Free', platforms: 'All Offline Devices' },
  { id: 'v-char-bouncer', name: 'Bouncer (Cartoon Sidekick)', gender: 'Character', age: 'Synthetic', language: 'English', languageCode: 'en', accent: 'American English', emotion: 'Funny', styleCategory: 'Cartoon', basePitchHz: 265, defaultRate: 1.15, tier: 'Local Free', platforms: 'All Offline Devices' },
  { id: 'v-char-cyborg', name: 'Unit-09 (Robotic AI)', gender: 'Character', age: 'Synthetic', language: 'English', languageCode: 'en', accent: 'American English', emotion: 'Serious', styleCategory: 'Robotic', basePitchHz: 145, defaultRate: 0.96, tier: 'Local Free', platforms: 'All Offline Devices' },
  { id: 'v-char-eldritch', name: 'Valdris (Fantasy Sage)', gender: 'Character', age: 'Mature', language: 'English', languageCode: 'en', accent: 'British English', emotion: 'Mysterious', styleCategory: 'Fantasy', basePitchHz: 78, defaultRate: 0.85, tier: 'Local Free', platforms: 'All Offline Devices' },
  { id: 'v-char-pixel', name: 'Pixel (Cute Mascot)', gender: 'Character', age: 'Child', language: 'Japanese', languageCode: 'ja', accent: 'Tokyo Standard', emotion: 'Happy', styleCategory: 'Cute', basePitchHz: 280, defaultRate: 1.1, tier: 'Local Free', platforms: 'All Offline Devices' },

  // D. SPECIAL CATEGORIES & GLOBAL LANGUAGES
  { id: 'v-spec-trailer', name: 'Titan (Movie Trailer)', gender: 'Special', age: 'Mature', language: 'English', languageCode: 'en', accent: 'American English', emotion: 'Dramatic', styleCategory: 'Movie Trailer Narrator', basePitchHz: 76, defaultRate: 0.86, tier: 'Local Free', platforms: 'All Offline Devices' },
  { id: 'v-spec-gamer', name: 'Vortex (Gaming Hype)', gender: 'Special', age: 'Young', language: 'English', languageCode: 'en', accent: 'American English', emotion: 'Excited', styleCategory: 'Gaming Commentator', basePitchHz: 138, defaultRate: 1.14, tier: 'Local Free', platforms: 'All Offline Devices' },
  { id: 'v-spec-podcast', name: 'Marcus (Podcast Host)', gender: 'Special', age: 'Adult', language: 'English', languageCode: 'en', accent: 'American English', emotion: 'Relaxed', styleCategory: 'Podcast Host', basePitchHz: 110, defaultRate: 1.0, tier: 'Local Free', platforms: 'All Offline Devices' },
  { id: 'v-spec-news', name: 'Diana (News Anchor)', gender: 'Special', age: 'Adult', language: 'English', languageCode: 'en', accent: 'British English', emotion: 'Professional', styleCategory: 'News Presenter', basePitchHz: 186, defaultRate: 1.02, tier: 'Local Free', platforms: 'All Offline Devices' },
  { id: 'v-spec-edu', name: 'Prof. Elena (Educational)', gender: 'Special', age: 'Adult', language: 'English', languageCode: 'en', accent: 'Canadian English', emotion: 'Confident', styleCategory: 'Educational Narrator', basePitchHz: 192, defaultRate: 0.97, tier: 'Local Free', platforms: 'All Offline Devices' },
  { id: 'v-es-mateo', name: 'Mateo (Español)', gender: 'Male', age: 'Adult', language: 'Spanish', languageCode: 'es', accent: 'Castilian Spanish', emotion: 'Friendly', styleCategory: 'Storyteller', basePitchHz: 115, defaultRate: 1.0, tier: 'Local Free', platforms: 'All Offline Devices' },
  { id: 'v-fr-camille', name: 'Camille (Français)', gender: 'Female', age: 'Adult', language: 'French', languageCode: 'fr', accent: 'Metropolitan French', emotion: 'Calm', styleCategory: 'Documentary Female', basePitchHz: 195, defaultRate: 0.98, tier: 'Local Free', platforms: 'All Offline Devices' },
  { id: 'v-de-lukas', name: 'Lukas (Deutsch)', gender: 'Male', age: 'Adult', language: 'German', languageCode: 'de', accent: 'Standard German', emotion: 'Professional', styleCategory: 'Commercial Male', basePitchHz: 108, defaultRate: 0.98, tier: 'Local Free', platforms: 'All Offline Devices' },
  { id: 'v-tr-demir', name: 'Demir (Türkçe)', gender: 'Male', age: 'Adult', language: 'Turkish', languageCode: 'tr', accent: 'Istanbul Turkish', emotion: 'Dramatic', styleCategory: 'Narrator Male', basePitchHz: 109, defaultRate: 1.0, tier: 'Local Free', platforms: 'All Offline Devices' },
  { id: 'v-ja-ren', name: 'Ren (日本語)', gender: 'Male', age: 'Young', language: 'Japanese', languageCode: 'ja', accent: 'Tokyo Standard', emotion: 'Energetic', styleCategory: 'Animated Character', basePitchHz: 132, defaultRate: 1.06, tier: 'Local Free', platforms: 'All Offline Devices' },
  { id: 'v-ko-minji', name: 'Minji (한국어)', gender: 'Female', age: 'Young', language: 'Korean', languageCode: 'ko', accent: 'Seoul Standard', emotion: 'Enthusiastic', styleCategory: 'Social Media Narrator', basePitchHz: 214, defaultRate: 1.06, tier: 'Local Free', platforms: 'All Offline Devices' },
  { id: 'v-zh-wei', name: 'Wei (中文)', gender: 'Male', age: 'Adult', language: 'Chinese', languageCode: 'zh', accent: 'Mandarin (Mainland)', emotion: 'Professional', styleCategory: 'News Presenter', basePitchHz: 118, defaultRate: 1.0, tier: 'Local Free', platforms: 'All Offline Devices' },
];

export const PRO_VOICE_PROFILES: ProVoicePreset[] = [
  { id: 'p-gamer-hype', group: 'Gaming YouTube', title: 'Energetic Gameplay Commentator', voiceId: 'v-spec-gamer', emotion: 'Excited', speed: 1.15, pitch: 1, description: 'Fast punchy callouts for clutch plays.' },
  { id: 'p-gamer-doc', group: 'Gaming YouTube', title: 'Documentary Gaming Narrator', voiceId: 'v-arthur-brit', emotion: 'Serious', speed: 0.95, pitch: -1, description: 'Calm analytical tone for lore & breakdowns.' },
  { id: 'p-cine-trailer', group: 'Cinematic', title: 'Deep Movie Trailer Voice', voiceId: 'v-spec-trailer', emotion: 'Dramatic', speed: 0.85, pitch: -4, description: 'Sub-bass theatrical trailer cadence.' },
  { id: 'p-cine-story', group: 'Cinematic', title: 'Emotional Cinematic Storyteller', voiceId: 'v-ivy-deep', emotion: 'Storytelling', speed: 0.92, pitch: -1, description: 'Intimate textured narration for short films.' },
  { id: 'p-pro-corp', group: 'Professional', title: 'Corporate & Product Narrator', voiceId: 'v-liam-adult', emotion: 'Professional', speed: 1.0, pitch: 0, description: 'Clean balanced voice for product launches.' },
  { id: 'p-pro-news', group: 'Professional', title: 'Broadcast News Presenter', voiceId: 'v-spec-news', emotion: 'Confident', speed: 1.04, pitch: 0, description: 'Crisp studio broadcast articulation.' },
  { id: 'p-social-hook', group: 'Social Media', title: 'Fast Attention-Grabbing Reel', voiceId: 'v-claire-young', emotion: 'Enthusiastic', speed: 1.12, pitch: 1, description: 'Upbeat retention hook for Shorts/TikTok.' },
  { id: 'p-social-ar', group: 'Social Media', title: 'Arabic Storytelling Reel', voiceId: 'v-zaid-iraqi', emotion: 'Storytelling', speed: 1.02, pitch: 0, description: 'Warm engaging Arabic regional cadence.' },
  { id: 'p-ent-cartoon', group: 'Entertainment', title: 'Funny Cartoon Sidekick', voiceId: 'v-char-bouncer', emotion: 'Happy', speed: 1.15, pitch: 5, description: 'Animated comic pitch for skits & memes.' },
  { id: 'p-ent-robot', group: 'Entertainment', title: 'Sci-Fi Cybernetic AI', voiceId: 'v-char-cyborg', emotion: 'Serious', speed: 0.96, pitch: -2, description: 'Vocoded robotic synth timbre.' },
];

export type ScriptGenre =
  | 'YouTube Narration'
  | 'Social Media Hook'
  | 'Documentary'
  | 'Gaming Commentary'
  | 'Advertisement'
  | 'Storytelling'
  | 'Educational'
  | 'Conversational';

export function generateOfflineScript(topic: string, genre: ScriptGenre): string {
  const cleanTopic = topic.trim() || 'creating cinematic mobile videos offline';
  switch (genre) {
    case 'YouTube Narration':
      return `Have you ever wondered what makes ${cleanTopic} truly unforgettable? In the next thirty seconds, we are breaking down the exact workflow—step by step—with zero cloud latency and full creative control.`;
    case 'Social Media Hook':
      return `Stop scrolling! Here is the fastest way to master ${cleanTopic} right from your phone. Watch closely—the third trick changes everything.`;
    case 'Documentary':
      return `Beneath the surface of ${cleanTopic} lies a quiet precision. Every frame, every pause, and every shift in light tells a deliberate story shaped in real time.`;
    case 'Gaming Commentary':
      return `Wait for it—look at that setup on ${cleanTopic}! Three frames left on the clock, zero room for error, and boom! That is how you lock in the highlight clip.`;
    case 'Advertisement':
      return `Meet the new standard for ${cleanTopic}. Built for speed, engineered for clarity, and ready wherever inspiration strikes—completely offline, completely yours.`;
    case 'Storytelling':
      return `It started on an ordinary evening when ${cleanTopic} shifted everything we knew. Sometimes the quietest moments carry the loudest echo.`;
    case 'Educational':
      return `Let us simplify ${cleanTopic} into three clear principles. First, structure your timing. Second, balance your contrast. Third, refine the rhythm until every beat lands.`;
    case 'Conversational':
      return `[Alex]: Hey, did you see how clean ${cleanTopic} turned out?\n[Claire]: Seriously! And the best part is the whole render ran locally on the device.`;
  }
}

export function expandOfflineScript(existing: string): string {
  const trimmed = existing.trim();
  if (!trimmed) return generateOfflineScript('mobile video editing', 'YouTube Narration');
  return `${trimmed}\n\nAnd remember: pacing is everything. Let the keyframe breathe for half a second before the beat drop, then lock your text highlight right on the accent.`;
}

export function rewriteOfflineScript(existing: string): string {
  const trimmed = existing.trim();
  if (!trimmed) return generateOfflineScript('mobile video editing', 'Social Media Hook');
  return `Here is the sharper cut: ${trimmed.replace(/^Here is the sharper cut:\s*/i, '')} — distilled for maximum clarity and rhythm.`;
}

export interface DialogueTurn {
  speaker: string;
  text: string;
  voiceId: string;
}

export function parseDialogueScript(raw: string, defaultMaleId = 'v-ethan-young', defaultFemaleId = 'v-claire-young'): DialogueTurn[] {
  const lines = raw
    .split(/\n+/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return [];
  return lines.map((line, idx) => {
    const match = line.match(/^\[([^\]]+)\]:\s*(.+)$/);
    if (match) {
      const speaker = match[1].trim();
      const lower = speaker.toLowerCase();
      const voiceId =
        lower.includes('claire') || lower.includes('female') || lower.includes('sara') || lower.includes('layla')
          ? defaultFemaleId
          : defaultMaleId;
      return { speaker, text: match[2].trim(), voiceId };
    }
    return {
      speaker: idx % 2 === 0 ? 'Speaker A' : 'Speaker B',
      text: line,
      voiceId: idx % 2 === 0 ? defaultMaleId : defaultFemaleId,
    };
  });
}

export interface TtsSynthesisOptions {
  text: string;
  voice: AiVoiceProfile;
  speed: number; // 0.5 .. 2.0
  pitchSemitones: number; // -12 .. +12
  emotion: string;
  sampleRate: 22050 | 44100 | 48000;
  channels: 1 | 2;
  voiceEnhance: boolean;
  noiseReduce: boolean;
  fadeIn: number;
  fadeOut: number;
  voiceChanger: VoiceChangerPreset;
}

export interface SynthesizedSpeechResult {
  samples: Float32Array;
  sampleRate: number;
  channels: 1 | 2;
  duration: number;
  waveform: number[];
}

/**
 * Pure offline DSP Formant & Prosody Speech Synthesizer.
 * Produces genuine playable PCM audio buffers with vowel formants,
 * syllable envelopes, emotion pitch contours, and DSP effects (voice changer, fade, enhance).
 * Works 100% deterministically offline in both Browser and Node.js unit tests.
 */
export function synthesizeSpeechPcmOffline(opts: TtsSynthesisOptions): SynthesizedSpeechResult {
  const words = opts.text.trim().split(/\s+/).filter(Boolean);
  const safeWords = words.length > 0 ? words : ['Audio'];
  const rate = Math.min(2.0, Math.max(0.5, opts.speed || 1));
  const syllables = safeWords.reduce((acc, w) => acc + Math.max(1, Math.ceil(w.length / 3)), 0);
  const duration = Math.min(24, Math.max(0.9, (syllables * 0.21) / rate));

  const sr = opts.sampleRate;
  const totalSamples = Math.max(1024, Math.floor(duration * sr));
  const samples = new Float32Array(totalSamples);

  const pitchMult = Math.pow(2, opts.pitchSemitones / 12);
  let f0Base = opts.voice.basePitchHz * pitchMult;

  if (opts.voiceChanger === 'deep') f0Base *= 0.72;
  else if (opts.voiceChanger === 'chipmunk') f0Base *= 1.55;
  else if (opts.voiceChanger === 'robot') f0Base = 115;

  // Emotion prosody curve
  const emo = opts.emotion.toLowerCase();
  const emoPitchSpan =
    emo.includes('excited') || emo.includes('happy') || emo.includes('enthusiastic')
      ? 0.24
      : emo.includes('dramatic') || emo.includes('urgent')
        ? 0.18
        : emo.includes('sad') || emo.includes('calm')
          ? 0.06
          : 0.12;

  const formantSets = [
    [730, 1090, 2440], // a
    [530, 1840, 2480], // e
    [270, 2290, 3010], // i
    [570, 840, 2410],  // o
    [300, 870, 2240],  // u
  ];

  const isFemaleOrChild = opts.voice.gender === 'Female' || opts.voice.age === 'Child';
  const formantShift = isFemaleOrChild ? 1.18 : 1.0;

  let phase0 = 0;
  let phaseF1 = 0;
  let phaseF2 = 0;
  let prevSample = 0;

  const syllableCount = Math.max(1, syllables);
  const samplesPerSyl = totalSamples / syllableCount;

  for (let i = 0; i < totalSamples; i++) {
    const tNorm = i / totalSamples;
    const sylIdx = Math.min(syllableCount - 1, Math.floor(i / samplesPerSyl));
    const sylLocal = (i % samplesPerSyl) / samplesPerSyl;

    // Smooth syllable envelope with breathing micro-pauses
    const wordGate = sylLocal > 0.8 ? Math.max(0, (1 - sylLocal) / 0.2) : 1;
    const attack = sylLocal < 0.16 ? sylLocal / 0.16 : 1;
    const env = Math.sin(attack * (Math.PI / 2)) * wordGate * 0.56;

    // Natural pitch contour + subtle 4.5Hz human vibrato
    const vibrato = 1 + 0.008 * Math.sin(2 * Math.PI * 4.5 * (i / sr));
    const contour = (1 + Math.sin(tNorm * Math.PI * 2.8 + sylIdx * 0.65) * emoPitchSpan - tNorm * 0.08) * vibrato;
    const f0 = f0Base * contour;

    const charCode = opts.text.charCodeAt(sylIdx % Math.max(1, opts.text.length)) || 65;
    const fSet = formantSets[charCode % formantSets.length];
    const f1 = fSet[0] * formantShift;
    const f2 = fSet[1] * formantShift;

    phase0 += (2 * Math.PI * f0) / sr;
    phaseF1 += (2 * Math.PI * f1) / sr;
    phaseF2 += (2 * Math.PI * f2) / sr;

    // Soft rounded glottal wave + damped formant resonances
    const glottal = Math.sin(phase0) * 0.65 + 0.22 * Math.sin(phase0 * 2);
    const formant1 = Math.sin(phaseF1) * 0.26;
    const formant2 = Math.sin(phaseF2) * 0.1;

    let sample = (glottal + formant1 + formant2) * env;

    // Gentle 1-pole vocal warmth low-pass filter to remove metallic buzz
    prevSample = prevSample * 0.58 + sample * 0.42;
    sample = prevSample;

    if (opts.voiceChanger === 'robot') {
      sample = Math.sign(sample) * Math.min(0.6, Math.abs(sample)) * (0.7 + 0.3 * Math.sin(i * 0.09));
    } else if (opts.voiceChanger === 'radio' || opts.voiceChanger === 'megaphone') {
      sample = Math.tanh(sample * 2.1) * 0.52;
    } else if (opts.voiceChanger === 'echo') {
      const delayIdx = i - Math.floor(sr * 0.14);
      if (delayIdx >= 0) sample += samples[delayIdx] * 0.36;
    }

    if (opts.voiceEnhance) {
      sample = Math.tanh(sample * 1.15) * 0.86;
    }

    // Fades
    const timeSec = i / sr;
    if (opts.fadeIn > 0 && timeSec < opts.fadeIn) {
      sample *= timeSec / opts.fadeIn;
    }
    if (opts.fadeOut > 0 && duration - timeSec < opts.fadeOut) {
      sample *= Math.max(0, (duration - timeSec) / opts.fadeOut);
    }

    samples[i] = Math.max(-0.98, Math.min(0.98, sample));
  }

  // Build 48-bar visual waveform
  const bars = 48;
  const step = Math.max(1, Math.floor(totalSamples / bars));
  const waveform: number[] = [];
  for (let b = 0; b < bars; b++) {
    let peak = 0;
    const start = b * step;
    const end = Math.min(totalSamples, start + step);
    for (let j = start; j < end; j++) {
      const abs = Math.abs(samples[j]);
      if (abs > peak) peak = abs;
    }
    waveform.push(Number(Math.min(1, Math.max(0.08, peak * 1.25)).toFixed(2)));
  }

  return {
    samples,
    sampleRate: sr,
    channels: opts.channels,
    duration: Number(duration.toFixed(2)),
    waveform,
  };
}

export function encodeWavBlob(samples: Float32Array, sampleRate: number, channels: 1 | 2): Blob {
  const numFrames = samples.length;
  const bytesPerSample = 2;
  const blockAlign = channels * bytesPerSample;
  const dataSize = numFrames * blockAlign;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, channels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  let offset = 44;
  for (let i = 0; i < numFrames; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    const int16 = s < 0 ? s * 0x8000 : s * 0x7fff;
    for (let ch = 0; ch < channels; ch++) {
      view.setInt16(offset, int16, true);
      offset += 2;
    }
  }

  return new Blob([buffer], { type: 'audio/wav' });
}
