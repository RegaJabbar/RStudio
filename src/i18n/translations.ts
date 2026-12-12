import type { AppLanguage } from '../models/types';

export function isRtlLanguage(lang: AppLanguage): boolean {
  return lang === 'ar' || lang === 'ckb';
}

export interface TranslationDict {
  appName: string;
  tabs: {
    projects: string;
    youtubeChannel: string;
    settings: string;
  };
  projects: {
    title: string;
    subtitle: string;
    newProject: string;
    createTitle: string;
    projectNamePlaceholder: string;
    aspectRatio: string;
    resolution: string;
    fps: string;
    createBtn: string;
    cancel: string;
    open: string;
    duplicate: string;
    delete: string;
    rename: string;
    emptyState: string;
    clipsCount: string;
    updated: string;
    chooseVideo: string;
    chooseVideoBtn: string;
  };
  settings: {
    title: string;
    appearance: string;
    themeLabel: string;
    darkMode: string;
    lightMode: string;
    languageSection: string;
    languageLabel: string;
    langEnglish: string;
    langKurdish: string;
    langArabic: string;
    engineSection: string;
    offlineEngineStatus: string;
    offlineEngineDesc: string;
    aboutSection: string;
    versionLabel: string;
    versionValue: string;
    createdBy: string;
    freeForYou: string;
  };
  editor: {
    draftSaved: string;
    exportBtn: string;
    undo: string;
    redo: string;
    fullscreen: string;
    keyframeAdd: string;
    keyframeRemove: string;
    snapOn: string;
    noClipSelected: string;
    timelineZoom: string;
    playhead: string;
    importMedia: string;
  };
  dock: {
    edit: string;
    audio: string;
    text: string;
    autoTranslate: string;
    textToAi: string;
    stickers: string;
    overlay: string;
    effects: string;
    filters: string;
    ratio: string;
    background: string;
    split: string;
    speed: string;
    animation: string;
    transitions: string;
    style: string;
    delete: string;
    cutout: string;
    volume: string;
    adjust: string;
    opacity: string;
    motionBlur: string;
    stabilize: string;
  };
  textSuite: {
    addText: string;
    templates: string;
    autoCaptions: string;
    autoLyrics: string;
    bilingual: string;
    customFonts: string;
    presets: string;
    styling: string;
    animations: string;
    effects: string;
    ttsDirect: string;
    savePreset: string;
    importFont: string;
    generateCaptions: string;
    generateLyrics: string;
    translateTo: string;
    curveArc: string;
    stroke: string;
    backgroundBox: string;
    shadowGlow: string;
  };
  animationSuite: {
    inAnim: string;
    outAnim: string;
    comboAnim: string;
    loopAnim: string;
    cameraAnim: string;
    keyframes: string;
    motionGraphics: string;
    aiMotion: string;
    libraryRecipes: string;
    duration: string;
    intensity: string;
    applyRecipe: string;
    clearAnim: string;
  };
  ttsSuite: {
    title: string;
    subtitle: string;
    scriptTab: string;
    voicesTab: string;
    dialogueTab: string;
    enhanceTab: string;
    libraryTab: string;
    generateSpeech: string;
    preview5s: string;
    regenerate: string;
    addToTimeline: string;
    addWithCaptions: string;
    downloadAudio: string;
    aiScriptGen: string;
    expandScript: string;
    rewriteScript: string;
    speed: string;
    pitch: string;
    emotion: string;
    language: string;
    accent: string;
    format: string;
    sampleRate: string;
    channels: string;
  };
  exportModal: {
    title: string;
    resolution: string;
    fps: string;
    format: string;
    audioOnly: string;
    includeCaptions: string;
    estimatedSize: string;
    startExport: string;
    exporting: string;
    exportComplete: string;
    downloadFile: string;
    close: string;
  };
}

const en: TranslationDict = {
  appName: 'RStudio',
  tabs: {
    projects: 'Projects',
    youtubeChannel: 'My YT Channel',
    settings: 'Settings',
  },
  projects: {
    title: 'Your Projects',
    subtitle: 'Local offline drafts stored directly on your device',
    newProject: 'New Project',
    createTitle: 'Create New Project',
    projectNamePlaceholder: 'Untitled Reel Edit',
    aspectRatio: 'Aspect Ratio',
    resolution: 'Resolution',
    fps: 'Frame Rate',
    createBtn: 'Create & Open',
    cancel: 'Cancel',
    open: 'Open',
    duplicate: 'Duplicate',
    delete: 'Delete',
    rename: 'Rename',
    emptyState: 'No projects yet. Tap New Project to start editing offline.',
    clipsCount: 'clips',
    updated: 'Updated',
    chooseVideo: 'Start with Video / Media (Optional)',
    chooseVideoBtn: 'Choose Video from Device',
  },
  settings: {
    title: 'Settings',
    appearance: 'Appearance',
    themeLabel: 'Interface Theme',
    darkMode: 'Dark Mode',
    lightMode: 'Light Mode',
    languageSection: 'Language & Region',
    languageLabel: 'App Language',
    langEnglish: 'English',
    langKurdish: 'کوردی سۆرانی · Sorani',
    langArabic: 'العربية (Arabic)',
    engineSection: 'Offline AI & Storage',
    offlineEngineStatus: 'Local Neural & DSP Engine Active',
    offlineEngineDesc: 'All video rendering, captions, segmentation, animations, and Text-to-AI voice synthesis run locally without internet access.',
    aboutSection: 'About',
    versionLabel: 'App Version',
    versionValue: '0.4.0',
    createdBy: 'Created by Rega Jabbar',
    freeForYou: 'Free for you',
  },
  editor: {
    draftSaved: 'Draft Saved',
    exportBtn: 'Export',
    undo: 'Undo',
    redo: 'Redo',
    fullscreen: 'Fullscreen',
    keyframeAdd: '+◆ Keyframe',
    keyframeRemove: '◆ Remove',
    snapOn: 'Snap',
    noClipSelected: 'Select a track item or pick a tool below',
    timelineZoom: 'Zoom',
    playhead: 'Playhead',
    importMedia: 'Import Media',
  },
  dock: {
    edit: 'Edit',
    audio: 'Audio',
    text: 'Text',
    autoTranslate: 'Auto Translate',
    textToAi: 'Text to AI',
    stickers: 'Stickers',
    overlay: 'Overlay',
    effects: 'Effects',
    filters: 'Filters',
    ratio: 'Ratio',
    background: 'Canvas',
    split: 'Split',
    speed: 'Speed',
    animation: 'Animation',
    transitions: 'Transitions',
    style: 'Style',
    delete: 'Delete',
    cutout: 'Cutout',
    volume: 'Volume',
    adjust: 'Adjust',
    opacity: 'Opacity',
    motionBlur: 'Motion Blur',
    stabilize: 'Stabilize',
  },
  textSuite: {
    addText: 'Add Text',
    templates: 'Templates',
    autoCaptions: 'Auto Captions',
    autoLyrics: 'Auto Lyrics',
    bilingual: 'Bilingual',
    customFonts: 'Fonts',
    presets: 'Presets',
    styling: 'Style',
    animations: 'Animations',
    effects: 'Effects',
    ttsDirect: 'Text to Speech',
    savePreset: 'Save Preset',
    importFont: 'Import .TTF / .OTF',
    generateCaptions: 'Generate Offline Captions',
    generateLyrics: 'Detect Lyrics from Audio',
    translateTo: 'Second Language',
    curveArc: 'Curve / Arc',
    stroke: 'Stroke Outline',
    backgroundBox: 'Background Box',
    shadowGlow: 'Shadow & Glow',
  },
  animationSuite: {
    inAnim: 'In',
    outAnim: 'Out',
    comboAnim: 'Combo',
    loopAnim: 'Loop',
    cameraAnim: 'Camera',
    keyframes: 'Keyframes',
    motionGraphics: 'Motion GFX',
    aiMotion: 'AI Motion',
    libraryRecipes: 'Library & Recipes',
    duration: 'Duration',
    intensity: 'Intensity',
    applyRecipe: 'Apply Recipe',
    clearAnim: 'None',
  },
  ttsSuite: {
    title: 'Text to AI Voice Studio',
    subtitle: 'Offline Neural-Formant Speech, Script AI & Dialogue',
    scriptTab: 'Script & TTS',
    voicesTab: 'Voice Library',
    dialogueTab: 'Multi-Voice',
    enhanceTab: 'Audio Tools',
    libraryTab: 'Profiles & Spec',
    generateSpeech: 'Generate Speech',
    preview5s: 'Preview 5s',
    regenerate: 'Regenerate',
    addToTimeline: 'Add to Timeline',
    addWithCaptions: 'Add + Synced Captions',
    downloadAudio: 'Download Audio',
    aiScriptGen: 'AI Write Script',
    expandScript: 'Expand',
    rewriteScript: 'Rewrite',
    speed: 'Speed',
    pitch: 'Pitch',
    emotion: 'Emotion & Style',
    language: 'Language',
    accent: 'Accent',
    format: 'Export Format',
    sampleRate: 'Sample Rate',
    channels: 'Channels',
  },
  exportModal: {
    title: 'Offline Hardware Export',
    resolution: 'Output Resolution',
    fps: 'Frame Rate',
    format: 'Container / Codec',
    audioOnly: 'Audio-Only Export',
    includeCaptions: 'Burn-in Captions & Overlays',
    estimatedSize: 'Estimated Size',
    startExport: 'Start Offline Export',
    exporting: 'Rendering Locally...',
    exportComplete: 'Render Complete',
    downloadFile: 'Save to Device',
    close: 'Close',
  },
};

const ckb: TranslationDict = {
  appName: 'RStudio',
  tabs: {
    projects: 'پڕۆژەکان',
    youtubeChannel: 'My YT Channel',
    settings: 'ڕێکخستنەکان',
  },
  projects: {
    title: 'پڕۆژەکانت',
    subtitle: 'ڕەشنووسە ناوخۆییەکان لەسەر ئامێرەکەت پارێزراون',
    newProject: 'پڕۆژەی نوێ',
    createTitle: 'دروستکردنی پڕۆژەی نوێ',
    projectNamePlaceholder: 'ناونیشانی ڤیدیۆی نوێ',
    aspectRatio: 'ڕێژەی شاشە',
    resolution: 'ڕوونی',
    fps: 'فرەیم لە چرکەیەکدا',
    createBtn: 'دروستکردن و کردنەوە',
    cancel: 'پاشگەزبوونەوە',
    open: 'کردنەوە',
    duplicate: 'لەبەرگرتنەوە',
    delete: 'سڕینەوە',
    rename: 'ناوگۆڕین',
    emptyState: 'هێشتا هیچ پڕۆژەیەک نییە. کرتە لە پڕۆژەی نوێ بکە.',
    clipsCount: 'کلیپ',
    updated: 'نوێکراوەتەوە',
    chooseVideo: 'دەستپێکردن بە ڤیدیۆ / میدیا (بژاردەیی)',
    chooseVideoBtn: 'هەڵبژاردنی ڤیدیۆ لە ئامێرەکە',
  },
  settings: {
    title: 'ڕێکخستنەکان',
    appearance: 'ڕووکار',
    themeLabel: 'دۆخی ڕووکار',
    darkMode: 'دۆخی تاریک',
    lightMode: 'دۆخی ڕووناک',
    languageSection: 'زمان و هەرێم',
    languageLabel: 'زمانی ئەپ',
    langEnglish: 'English',
    langKurdish: 'کوردی سۆرانی',
    langArabic: 'العربية',
    engineSection: 'هێزی زیرەکی دەستکردی ئۆفلاین',
    offlineEngineStatus: 'بزوێنەری ناوخۆیی ئۆفلاین چالاکە',
    offlineEngineDesc: 'هەموو مۆنتاژ، ژێرنووس، بڕین، ئەنیمەیشن و دەنگسازی زیرەک بە تەواوی بێ ئینتەرنێت کاردەکەن.',
    aboutSection: 'دەربارە',
    versionLabel: 'وەشانی ئەپ',
    versionValue: '0.4.0',
    createdBy: 'Created by Rega Jabbar',
    freeForYou: 'Free for you',
  },
  editor: {
    draftSaved: 'ڕەشنووس پاشەکەوت کرا',
    exportBtn: 'هەناردەکردن',
    undo: 'گەڕانەوە',
    redo: 'پێشەوە',
    fullscreen: 'پڕشاشە',
    keyframeAdd: '+◆ کیفرەیم',
    keyframeRemove: '◆ سڕینەوە',
    snapOn: 'لکاندن',
    noClipSelected: 'کلیپێک هەڵبژێرە یان ئامرازێک لە خوارەوە بکەرەوە',
    timelineZoom: 'زوم',
    playhead: 'هێڵی کات',
    importMedia: 'هێنانی میدیا',
  },
  dock: {
    edit: 'دەستکاری',
    audio: 'دەنگ',
    text: 'نووسین',
    autoTranslate: 'وەرگێڕانی خۆکار',
    textToAi: 'دەق بۆ زیرەکی دەنگ',
    stickers: 'ستیکەر',
    overlay: 'چینە سەروو',
    effects: 'کاریگەری',
    filters: 'فلتەر',
    ratio: 'قەبارە',
    background: 'پاشبنەما',
    split: 'لەتکردن',
    speed: 'خێرایی',
    animation: 'ئەنیمەیشن',
    transitions: 'گواستنەوەکان',
    style: 'شێواز',
    delete: 'سڕینەوە',
    cutout: 'بڕینی پاشبنەما',
    volume: 'قەبارەی دەنگ',
    adjust: 'ڕەنگ و ڕووناکی',
    opacity: 'ڕۆشنایی',
    motionBlur: 'تەڵخی جوڵە',
    stabilize: 'جێگیرکردن',
  },
  textSuite: {
    addText: 'نووسینی نوێ',
    templates: 'قاڵبەکان',
    autoCaptions: 'ژێرنووسی خۆکار',
    autoLyrics: 'تێکستی گۆرانی',
    bilingual: 'دوو زمان',
    customFonts: 'فۆنتەکان',
    presets: 'شێوازە پاشەکەوتکراوەکان',
    styling: 'ڕازاندنەوە',
    animations: 'ئەنیمەیشن',
    effects: 'کاریگەری',
    ttsDirect: 'دەق بۆ دەنگ',
    savePreset: 'پاشەکەوتکردنی شێواز',
    importFont: 'هێنانی .TTF / .OTF',
    generateCaptions: 'دروستکردنی ژێرنووسی ئۆفلاین',
    generateLyrics: 'دۆزینەوەی گۆرانی لە دەنگ',
    translateTo: 'زمانی دووەم',
    curveArc: 'چەمانەوە',
    stroke: 'چوارچێوەی پیت',
    backgroundBox: 'سندووقی پاشبنەما',
    shadowGlow: 'سێبەر و درەوشانەوە',
  },
  animationSuite: {
    inAnim: 'هاتن',
    outAnim: 'چوون',
    comboAnim: 'کۆمبۆ',
    loopAnim: 'دووبارە',
    cameraAnim: 'کامێرا',
    keyframes: 'کیفرەیم',
    motionGraphics: 'مۆشن گرافیک',
    aiMotion: 'جوڵەی AI',
    libraryRecipes: 'کتێبخانە و ڕێچکەکان',
    duration: 'ماوە',
    intensity: 'توندێتی',
    applyRecipe: 'جێبەجێکردن',
    clearAnim: 'هیچ',
  },
  ttsSuite: {
    title: 'ستۆدیۆی دەنگسازی AI',
    subtitle: 'دەنگی ئۆفلاین، نووسینی سکریپت و گفتوگۆ',
    scriptTab: 'سکریپت و دەنگ',
    voicesTab: 'کتێبخانەی دەنگ',
    dialogueTab: 'فرە دەنگ',
    enhanceTab: 'ئامرازەکانی دەنگ',
    libraryTab: 'پڕۆفایلەکان',
    generateSpeech: 'دروستکردنی دەنگ',
    preview5s: 'پێشبینینی ٥ چرکە',
    regenerate: 'دروستکردنەوە',
    addToTimeline: 'زیادکردن بۆ تایملاین',
    addWithCaptions: 'زیادکردن + ژێرنووس',
    downloadAudio: 'داگرتنی دەنگ',
    aiScriptGen: 'نووسینی سکریپتی AI',
    expandScript: 'درێژکردنەوە',
    rewriteScript: 'داڕشتنەوە',
    speed: 'خێرایی',
    pitch: 'تۆنی دەنگ',
    emotion: 'هەست و شێواز',
    language: 'زمان',
    accent: 'شێوەزار',
    format: 'جۆری فایل',
    sampleRate: 'خێرایی نموونە',
    channels: 'کەناڵ',
  },
  exportModal: {
    title: 'هەناردەکردنی ئۆفلاین',
    resolution: 'ڕوونی دەرچوون',
    fps: 'فرەیم',
    format: 'فۆرمات',
    audioOnly: 'تەنها دەنگ',
    includeCaptions: 'لکاندنی ژێرنووس و چینەکان',
    estimatedSize: 'قەبارەی خەمڵێندراو',
    startExport: 'دەستپێکردنی هەناردەکردن',
    exporting: 'لە پرۆسەدایە لەسەر ئامێر...',
    exportComplete: 'تەواوبوو',
    downloadFile: 'پاشەکەوتکردن لە ئامێر',
    close: 'داخستن',
  },
};

const ar: TranslationDict = {
  appName: 'RStudio',
  tabs: {
    projects: 'المشاريع',
    youtubeChannel: 'My YT Channel',
    settings: 'الإعدادات',
  },
  projects: {
    title: 'مشاريعك',
    subtitle: 'مسودات محلية محفوظة مباشرة على جهازك بدون إنترنت',
    newProject: 'مشروع جديد',
    createTitle: 'إنشاء مشروع جديد',
    projectNamePlaceholder: 'مونتاج فيديو جديد',
    aspectRatio: 'نسبة العرض',
    resolution: 'الدقة',
    fps: 'معدل الإطارات',
    createBtn: 'إنشاء وفتح',
    cancel: 'إلغاء',
    open: 'فتح',
    duplicate: 'تكرار',
    delete: 'حذف',
    rename: 'إعادة تسمية',
    emptyState: 'لا توجد مشاريع بعد. اضغط على مشروع جديد للبدء.',
    clipsCount: 'مقاطع',
    updated: 'محدّث',
    chooseVideo: 'البدء بفيديو / وسائط (اختياري)',
    chooseVideoBtn: 'اختر فيديو من الجهاز',
  },
  settings: {
    title: 'الإعدادات',
    appearance: 'المظهر',
    themeLabel: 'سمة الواجهة',
    darkMode: 'الوضع الداكن',
    lightMode: 'الوضع الفاتح',
    languageSection: 'اللغة والمنطقة',
    languageLabel: 'لغة التطبيق',
    langEnglish: 'English',
    langKurdish: 'کوردی سۆرانی',
    langArabic: 'العربية',
    engineSection: 'محرك الذكاء الاصطناعي المحلي',
    offlineEngineStatus: 'محرك الذكاء الاصطناعي الأوفلاين نشط',
    offlineEngineDesc: 'تعمل جميع عمليات المعالجة والترجمة وعزل الخلفية والحركة وتحويل النص إلى كلام محلياً بالكامل بدون إنترنت.',
    aboutSection: 'حول التطبيق',
    versionLabel: 'إصدار التطبيق',
    versionValue: '0.4.0',
    createdBy: 'Created by Rega Jabbar',
    freeForYou: 'Free for you',
  },
  editor: {
    draftSaved: 'تم حفظ المسودة',
    exportBtn: 'تصدير',
    undo: 'تراجع',
    redo: 'إعادة',
    fullscreen: 'ملء الشاشة',
    keyframeAdd: '+◆ إطار مفتاحي',
    keyframeRemove: '◆ إزالة',
    snapOn: 'التقاط',
    noClipSelected: 'اختر مقطعاً أو أداة من الشريط السفلي',
    timelineZoom: 'تكبير',
    playhead: 'مؤشر التشغيل',
    importMedia: 'استيراد وسائط',
  },
  dock: {
    edit: 'تعديل',
    audio: 'الصوت',
    text: 'النص',
    autoTranslate: 'ترجمة تلقائية',
    textToAi: 'تحويل النص بالذكاء',
    stickers: 'ملصقات',
    overlay: 'تراكب',
    effects: 'مؤثرات',
    filters: 'فلاتر',
    ratio: 'الأبعاد',
    background: 'الخلفية',
    split: 'تقسيم',
    speed: 'السرعة',
    animation: 'الرسوم المتحركة',
    transitions: 'الانتقالات',
    style: 'النمط',
    delete: 'حذف',
    cutout: 'قطع الخلفية',
    volume: 'مستوى الصوت',
    adjust: 'ضبط الألوان',
    opacity: 'الشفافية',
    motionBlur: 'ضبابية الحركة',
    stabilize: 'تثبيت',
  },
  textSuite: {
    addText: 'إضافة نص',
    templates: 'القوالب',
    autoCaptions: 'ترجمة تلقائية',
    autoLyrics: 'كلمات تلقائية',
    bilingual: 'ثنائي اللغة',
    customFonts: 'الخطوط',
    presets: 'إعدادات مسبقة',
    styling: 'التنسيق',
    animations: 'الحركة',
    effects: 'المؤثرات',
    ttsDirect: 'تحويل النص لكلام',
    savePreset: 'حفظ كقالب',
    importFont: 'استيراد خط .TTF / .OTF',
    generateCaptions: 'توليد ترجمة أوفلاين',
    generateLyrics: 'استخراج الكلمات من الصوت',
    translateTo: 'اللغة الثانية',
    curveArc: 'انحناء النص',
    stroke: 'حدود النص',
    backgroundBox: 'صندوق الخلفية',
    shadowGlow: 'الظل والتوهج',
  },
  animationSuite: {
    inAnim: 'دخول',
    outAnim: 'خروج',
    comboAnim: 'كومبو',
    loopAnim: 'تكرار',
    cameraAnim: 'كاميرا',
    keyframes: 'إطارات مفتاحية',
    motionGraphics: 'موشن جرافيك',
    aiMotion: 'حركة ذكية',
    libraryRecipes: 'المكتبة والوصفات',
    duration: 'المدة',
    intensity: 'القوة',
    applyRecipe: 'تطبيق الوصفة',
    clearAnim: 'بدون',
  },
  ttsSuite: {
    title: 'استوديو الصوت الذكي (Text to AI)',
    subtitle: 'توليد صوت محلي أوفلاين، كتابة نصوص وحوار متعدد',
    scriptTab: 'النص والتوليد',
    voicesTab: 'مكتبة الأصوات',
    dialogueTab: 'حوار متعدد',
    enhanceTab: 'تحسين الصوت',
    libraryTab: 'الملفات والمواصفات',
    generateSpeech: 'توليد الصوت',
    preview5s: 'معاينة ٥ ثوانٍ',
    regenerate: 'إعادة التوليد',
    addToTimeline: 'إضافة إلى المسار',
    addWithCaptions: 'إضافة + ترجمة متزامنة',
    downloadAudio: 'تحميل الصوت',
    aiScriptGen: 'كتابة نص بالذكاء',
    expandScript: 'توسيع النص',
    rewriteScript: 'إعادة صياغة',
    speed: 'السرعة',
    pitch: 'طبقة الصوت',
    emotion: 'النبرة والشعور',
    language: 'اللغة',
    accent: 'اللهجة',
    format: 'صيغة التصدير',
    sampleRate: 'معدل العينة',
    channels: 'القنوات',
  },
  exportModal: {
    title: 'تصدير محلي سريع',
    resolution: 'دقة التصدير',
    fps: 'معدل الإطارات',
    format: 'الصيغة',
    audioOnly: 'صوت فقط',
    includeCaptions: 'دمج النصوص والطبقات',
    estimatedSize: 'الحجم المتوقع',
    startExport: 'بدء التصدير أوفلاين',
    exporting: 'جارٍ التصيير محلياً...',
    exportComplete: 'اكتمل التصدير',
    downloadFile: 'حفظ على الجهاز',
    close: 'إغلاق',
  },
};

export const TRANSLATIONS: Record<AppLanguage, TranslationDict> = {
  en,
  ckb,
  ar,
};
