import type { Clip } from '../models/types';
import {
  buildWordTimings,
  createDefaultAnimation,
  createDefaultClip,
  createDefaultTextStyle,
} from '../engine/timelineEngine';

export type SupportedSpeechLang = 'en' | 'ckb' | 'ar';
export type SpeechLangInput = 'auto' | SupportedSpeechLang;

export interface SpeechSegmentInput {
  id: string;
  startTime: number;
  duration: number;
  text: string;
}

export interface TrilingualEntry {
  en: string;
  ckb: string;
  ar: string;
}

// Multi-word everyday, creator, gaming, vlog, tutorial & conversational phrases (100% offline)
const TRILINGUAL_PHRASES: TrilingualEntry[] = [
  { en: 'welcome to my channel', ckb: 'بەخێربێن بۆ کەناڵەکەم', ar: 'أهلاً بكم في قناتي' },
  { en: 'welcome to my video', ckb: 'بەخێربێن بۆ ڤیدیۆکەم', ar: 'أهلاً بكم في الفيديو الخاص بي' },
  { en: 'welcome to rstudio', ckb: 'بەخێربێن بۆ ئارستۆدیۆ', ar: 'أهلاً بكم في آر ستوديو' },
  { en: 'welcome everyone', ckb: 'بەخێربێن هەمووتان', ar: 'أهلاً بالجميع' },
  { en: 'how are you', ckb: 'چۆنیت', ar: 'كيف حالك' },
  { en: 'how are you doing', ckb: 'چۆنیت و چۆن دەگوزەرێیت', ar: 'كيف حالك اليوم' },
  { en: 'i am fine', ckb: 'من باشم', ar: 'أنا بخير' },
  { en: 'thank you very much', ckb: 'زۆر سوپاس', ar: 'شكراً جزيلاً' },
  { en: 'thank you', ckb: 'سوپاس', ar: 'شكراً لك' },
  { en: 'thanks for watching', ckb: 'سوپاس بۆ سەیرکردنتان', ar: 'شكراً على المشاهدة' },
  { en: 'like and subscribe', ckb: 'لایک و سەبسکرایب بکەن', ar: 'لا تنسوا الإعجاب والاشتراك' },
  { en: 'subscribe to the channel', ckb: 'سەبسکرایبی کەناڵەکە بکەن', ar: 'اشتركوا في القناة' },
  { en: 'let us start', ckb: 'با دەست پێ بکەین', ar: 'هيا لنبدأ' },
  { en: 'let us go', ckb: 'با بڕۆین', ar: 'هيا بنا' },
  { en: 'watch until the end', ckb: 'تا کۆتایی سەیری بکەن', ar: 'شاهدوا حتى النهاية' },
  { en: 'wait for the ending', ckb: 'چاوەڕێی کۆتایی بن', ar: 'انتظروا النهاية' },
  { en: 'in this video', ckb: 'لەم ڤیدیۆیەدا', ar: 'في هذا الفيديو' },
  { en: 'today we will', ckb: 'ئەمڕۆ ئێمە دەیکەین', ar: 'اليوم سوف نقوم بـ' },
  { en: 'good morning', ckb: 'بەیانیتان باش', ar: 'صباح الخير' },
  { en: 'good evening', ckb: 'ئێوارەتان باش', ar: 'مساء الخير' },
  { en: 'good night', ckb: 'شەوتان شاد', ar: 'تصبحون على خير' },
  { en: 'see you soon', ckb: 'بەم زووانە دەتانبینمەوە', ar: 'أراكم قريباً' },
  { en: 'see you in the next video', ckb: 'لە ڤیدیۆی داهاتوودا دەتانبینمەوە', ar: 'أراكم في الفيديو القادم' },
  { en: 'i love you', ckb: 'خۆشم دەوێیت', ar: 'أحبك' },
  { en: 'my friend', ckb: 'هاوڕێکەم', ar: 'صديقي' },
  { en: 'what happened', ckb: 'چی ڕوویدا', ar: 'ماذا حدث' },
  { en: 'what is this', ckb: 'ئەمە چییە', ar: 'ما هذا' },
  { en: 'where are you', ckb: 'لە کوێیت', ar: 'أين أنت' },
  { en: 'no problem', ckb: 'کێشە نییە', ar: 'لا مشكلة' },
  { en: 'step by step', ckb: 'هەنگاو بە هەنگاو', ar: 'خطوة بخطوة' },
  { en: 'easy and fast', ckb: 'ئاسان و خێرا', ar: 'سهل وسريع' },
  { en: 'without internet', ckb: 'بێ ئینتەرنێت', ar: 'بدون إنترنت' },
  { en: 'high quality', ckb: 'کوالێتی بەرز', ar: 'جودة عالية' },
  { en: 'best settings', ckb: 'باشترین ڕێکخستنەکان', ar: 'أفضل الإعدادات' },
  { en: 'new update', ckb: 'نوێکاری نوێ', ar: 'تحديث جديد' },
  { en: 'do not forget', ckb: 'لەبیر مەکەن', ar: 'لا تنسوا' },
  { en: 'write in the comments', ckb: 'لە کۆمێنت بینووسن', ar: 'اكتبوا في التعليقات' },
  { en: 'this is amazing', ckb: 'ئەمە زۆر نایابە', ar: 'هذا مذهل جداً' },
  { en: 'are you ready', ckb: 'ئایا ئامادەیت', ar: 'هل أنت مستعد' },
  { en: 'yes of course', ckb: 'بەڵێ بێگومان', ar: 'نعم بالتأكيد' },
  { en: 'i need help', ckb: 'پێویستم بە یارمەتییە', ar: 'أحتاج إلى مساعدة' },
  { en: 'on your phone', ckb: 'لەسەر مۆبایلەکەت', ar: 'على هاتفك' },
  { en: 'very important', ckb: 'زۆر گرنگە', ar: 'مهم جداً' },
  { en: 'turn on notifications', ckb: 'زەنگۆڵە چالاک بکەن', ar: 'فعّلوا جرس الإشعارات' },
  { en: 'leave a comment', ckb: 'کۆمێنتێک بنووسە', ar: 'اترك تعليقاً' },
  { en: 'share with friends', ckb: 'لەگەڵ هاوڕێکانت هاوبەشی بکە', ar: 'شارك مع الأصدقاء' },
  { en: 'best settings for mobile', ckb: 'باشترین ڕێکخستن بۆ مۆبایل', ar: 'أفضل الإعدادات للجوال' },
  { en: 'high frame rate', ckb: 'فرەیمی بەرز', ar: 'معدل إطارات مرتفع' },
  { en: 'smooth gameplay', ckb: 'یاریکردنی نەرم', ar: 'لعب سلس' },
  { en: 'good luck everyone', ckb: 'بەختێکی باش بۆ هەمووان', ar: 'حظاً موفقاً للجميع' },
  { en: 'welcome back', ckb: 'بەخێربێنەوە', ar: 'مرحباً بعودتكم' },
  { en: 'stay tuned', ckb: 'چاوەڕێ بن', ar: 'ترقبوا القادم' },
  { en: 'follow me', ckb: 'فۆڵۆم بکە', ar: 'تابعوني' },
  { en: 'download now', ckb: 'ئێستا دایبگرە', ar: 'حمّل الآن' },
  { en: 'completely free', ckb: 'بە تەواوی بێ بەرامبەر', ar: 'مجاني بالكامل' },
  { en: 'works offline', ckb: 'بێ ئینتەرنێت کاردەکات', ar: 'يعمل بدون إنترنت' },
  { en: 'look at this', ckb: 'سەیری ئەمە بکە', ar: 'انظر إلى هذا' },
  { en: 'what do you think', ckb: 'بۆچوونت چییە', ar: 'ما رأيك' },
  { en: 'tell me below', ckb: 'لە خوارەوە پێم بڵێ', ar: 'أخبرني في الأسفل' },
  { en: 'ready to play', ckb: 'ئامادەین بۆ یاری', ar: 'جاهز للعب' },
  { en: 'great job', ckb: 'ئافەرین کارێکی نایابە', ar: 'عمل رائع' },
];

// Core trilingual word dictionary for offline word/inflection translation
const TRILINGUAL_WORDS: TrilingualEntry[] = [
  { en: 'hello', ckb: 'سڵاو', ar: 'مرحباً' },
  { en: 'hi', ckb: 'سڵاو', ar: 'أهلاً' },
  { en: 'welcome', ckb: 'بەخێربێن', ar: 'أهلاً' },
  { en: 'goodbye', ckb: 'خواتان لەگەڵ', ar: 'مع السلامة' },
  { en: 'bye', ckb: 'خواتان لەگەڵ', ar: 'وداعاً' },
  { en: 'yes', ckb: 'بەڵێ', ar: 'نعم' },
  { en: 'no', ckb: 'نەخێر', ar: 'لا' },
  { en: 'please', ckb: 'تکایە', ar: 'من فضلك' },
  { en: 'sorry', ckb: 'ببورە', ar: 'آسف' },
  { en: 'thanks', ckb: 'سوپاس', ar: 'شكراً' },
  { en: 'thank', ckb: 'سوپاس', ar: 'شكراً' },
  { en: 'i', ckb: 'من', ar: 'أنا' },
  { en: 'me', ckb: 'من', ar: 'أنا' },
  { en: 'my', ckb: 'من', ar: 'خاصتي' },
  { en: 'we', ckb: 'ئێمە', ar: 'نحن' },
  { en: 'our', ckb: 'ئێمە', ar: 'لنا' },
  { en: 'you', ckb: 'تۆ', ar: 'أنت' },
  { en: 'your', ckb: 'تۆ', ar: 'لك' },
  { en: 'he', ckb: 'ئەو', ar: 'هو' },
  { en: 'she', ckb: 'ئەو', ar: 'هي' },
  { en: 'they', ckb: 'ئەوان', ar: 'هم' },
  { en: 'this', ckb: 'ئەمە', ar: 'هذا' },
  { en: 'that', ckb: 'ئەوە', ar: 'ذلك' },
  { en: 'here', ckb: 'لێرە', ar: 'هنا' },
  { en: 'there', ckb: 'لەوێ', ar: 'هناك' },
  { en: 'now', ckb: 'ئێستا', ar: 'الآن' },
  { en: 'today', ckb: 'ئەمڕۆ', ar: 'اليوم' },
  { en: 'tomorrow', ckb: 'سبەینێ', ar: 'غداً' },
  { en: 'yesterday', ckb: 'دوێنێ', ar: 'أمس' },
  { en: 'always', ckb: 'هەمیشە', ar: 'دائماً' },
  { en: 'never', ckb: 'هەرگیز', ar: 'أبداً' },
  { en: 'good', ckb: 'باش', ar: 'جيد' },
  { en: 'great', ckb: 'نایاب', ar: 'رائع' },
  { en: 'amazing', ckb: 'سەرسوڕهێنەر', ar: 'مذهل' },
  { en: 'awesome', ckb: 'ناوازە', ar: 'ممتاز' },
  { en: 'beautiful', ckb: 'جوان', ar: 'جميل' },
  { en: 'bad', ckb: 'خراپ', ar: 'سيء' },
  { en: 'new', ckb: 'نوێ', ar: 'جديد' },
  { en: 'old', ckb: 'کۆن', ar: 'قديم' },
  { en: 'big', ckb: 'گەورە', ar: 'كبير' },
  { en: 'small', ckb: 'بچووک', ar: 'صغير' },
  { en: 'fast', ckb: 'خێرا', ar: 'سريع' },
  { en: 'slow', ckb: 'هێواش', ar: 'بطيء' },
  { en: 'easy', ckb: 'ئاسان', ar: 'سهل' },
  { en: 'hard', ckb: 'قورس', ar: 'صعب' },
  { en: 'free', ckb: 'بەخۆڕایی', ar: 'مجاني' },
  { en: 'best', ckb: 'باشترین', ar: 'الأفضل' },
  { en: 'very', ckb: 'زۆر', ar: 'جداً' },
  { en: 'more', ckb: 'زیاتر', ar: 'أكثر' },
  { en: 'all', ckb: 'هەموو', ar: 'الكل' },
  { en: 'every', ckb: 'هەموو', ar: 'كل' },
  { en: 'one', ckb: 'یەک', ar: 'واحد' },
  { en: 'two', ckb: 'دوو', ar: 'اثنان' },
  { en: 'three', ckb: 'سێ', ar: 'ثلاثة' },
  { en: 'first', ckb: 'یەکەم', ar: 'الأول' },
  { en: 'next', ckb: 'داهاتوو', ar: 'التالي' },
  { en: 'last', ckb: 'کۆتا', ar: 'الأخير' },
  { en: 'video', ckb: 'ڤیدیۆ', ar: 'فيديو' },
  { en: 'audio', ckb: 'دەنگ', ar: 'صوت' },
  { en: 'voice', ckb: 'دەنگ', ar: 'صوت' },
  { en: 'sound', ckb: 'دەنگ', ar: 'صوت' },
  { en: 'music', ckb: 'مۆسیقا', ar: 'موسيقى' },
  { en: 'photo', ckb: 'وێنە', ar: 'صورة' },
  { en: 'image', ckb: 'وێنە', ar: 'صورة' },
  { en: 'picture', ckb: 'وێنە', ar: 'صورة' },
  { en: 'text', ckb: 'نووسین', ar: 'نص' },
  { en: 'subtitle', ckb: 'ژێرنووس', ar: 'ترجمة' },
  { en: 'subtitles', ckb: 'ژێرنووسەکان', ar: 'الترجمات' },
  { en: 'captions', ckb: 'ژێرنووسەکان', ar: 'الترجمات' },
  { en: 'language', ckb: 'زمان', ar: 'لغة' },
  { en: 'english', ckb: 'ئینگلیزی', ar: 'الإنجليزية' },
  { en: 'kurdish', ckb: 'کوردی', ar: 'الكردية' },
  { en: 'sorani', ckb: 'سۆرانی', ar: 'السورانية' },
  { en: 'arabic', ckb: 'عەرەبی', ar: 'العربية' },
  { en: 'edit', ckb: 'دەستکاری', ar: 'تعديل' },
  { en: 'editing', ckb: 'مۆنتاژ', ar: 'مونتاج' },
  { en: 'studio', ckb: 'ستۆدیۆ', ar: 'ستوديو' },
  { en: 'project', ckb: 'پڕۆژە', ar: 'مشروع' },
  { en: 'channel', ckb: 'کەناڵ', ar: 'قناة' },
  { en: 'game', ckb: 'یاری', ar: 'لعبة' },
  { en: 'gaming', ckb: 'گەیمینگ', ar: 'الألعاب' },
  { en: 'play', ckb: 'یاریکردن', ar: 'تشغيل' },
  { en: 'start', ckb: 'دەستپێکردن', ar: 'ابدأ' },
  { en: 'stop', ckb: 'وەستان', ar: 'توقف' },
  { en: 'watch', ckb: 'سەیربکە', ar: 'شاهد' },
  { en: 'listen', ckb: 'گوێبگرە', ar: 'استمع' },
  { en: 'look', ckb: 'سەیربکە', ar: 'انظر' },
  { en: 'see', ckb: 'ببینە', ar: 'انظر' },
  { en: 'show', ckb: 'پیشاندان', ar: 'عرض' },
  { en: 'make', ckb: 'دروستبکە', ar: 'اصنع' },
  { en: 'create', ckb: 'دروستکردن', ar: 'إنشاء' },
  { en: 'build', ckb: 'دروستکردن', ar: 'بناء' },
  { en: 'add', ckb: 'زیادکردن', ar: 'إضافة' },
  { en: 'remove', ckb: 'سڕینەوە', ar: 'إزالة' },
  { en: 'delete', ckb: 'سڕینەوە', ar: 'حذف' },
  { en: 'save', ckb: 'پاشەکەوتکردن', ar: 'حفظ' },
  { en: 'export', ckb: 'هەناردەکردن', ar: 'تصدير' },
  { en: 'download', ckb: 'داگرتن', ar: 'تحميل' },
  { en: 'install', ckb: 'دامەزراندن', ar: 'تثبيت' },
  { en: 'open', ckb: 'کردنەوە', ar: 'فتح' },
  { en: 'close', ckb: 'داخستن', ar: 'إغلاق' },
  { en: 'change', ckb: 'گۆڕین', ar: 'تغيير' },
  { en: 'learn', ckb: 'فێربوون', ar: 'تعلم' },
  { en: 'know', ckb: 'زانین', ar: 'معرفة' },
  { en: 'want', ckb: 'دەمەوێت', ar: 'أريد' },
  { en: 'need', ckb: 'پێویستمە', ar: 'أحتاج' },
  { en: 'like', ckb: 'حەزکردن', ar: 'أعجبني' },
  { en: 'love', ckb: 'خۆشەویستی', ar: 'حب' },
  { en: 'help', ckb: 'یارمەتی', ar: 'مساعدة' },
  { en: 'work', ckb: 'کار', ar: 'عمل' },
  { en: 'time', ckb: 'کات', ar: 'وقت' },
  { en: 'day', ckb: 'ڕۆژ', ar: 'يوم' },
  { en: 'night', ckb: 'شەو', ar: 'ليل' },
  { en: 'morning', ckb: 'بەیانی', ar: 'صباح' },
  { en: 'evening', ckb: 'ئێوارە', ar: 'مساء' },
  { en: 'world', ckb: 'جیهان', ar: 'العالم' },
  { en: 'city', ckb: 'شار', ar: 'مدينة' },
  { en: 'home', ckb: 'ماڵ', ar: 'بيت' },
  { en: 'phone', ckb: 'مۆبایل', ar: 'هاتف' },
  { en: 'mobile', ckb: 'مۆبایل', ar: 'جوال' },
  { en: 'screen', ckb: 'شاشە', ar: 'شاشة' },
  { en: 'camera', ckb: 'کامێرا', ar: 'كاميرا' },
  { en: 'story', ckb: 'چیرۆک', ar: 'قصة' },
  { en: 'future', ckb: 'داهاتوو', ar: 'المستقبل' },
  { en: 'friend', ckb: 'هاوڕێ', ar: 'صديق' },
  { en: 'friends', ckb: 'هاوڕێیان', ar: 'أصدقاء' },
  { en: 'family', ckb: 'خێزان', ar: 'عائلة' },
  { en: 'people', ckb: 'خەڵک', ar: 'الناس' },
  { en: 'everyone', ckb: 'هەمووان', ar: 'الجميع' },
  { en: 'man', ckb: 'پیاو', ar: 'رجل' },
  { en: 'woman', ckb: 'ژن', ar: 'امرأة' },
  { en: 'boy', ckb: 'کوڕ', ar: 'ولد' },
  { en: 'girl', ckb: 'کچ', ar: 'بنت' },
  { en: 'life', ckb: 'ژیان', ar: 'حياة' },
  { en: 'happy', ckb: 'دڵخۆش', ar: 'سعيد' },
  { en: 'sad', ckb: 'خەمبار', ar: 'حزين' },
  { en: 'win', ckb: 'بردنەوە', ar: 'فوز' },
  { en: 'winner', ckb: 'براوە', ar: 'فائز' },
  { en: 'level', ckb: 'ئاست', ar: 'مستوى' },
  { en: 'power', ckb: 'هێز', ar: 'قوة' },
  { en: 'speed', ckb: 'خێرایی', ar: 'سرعة' },
  { en: 'color', ckb: 'ڕەنگ', ar: 'لون' },
  { en: 'font', ckb: 'فۆنت', ar: 'خط' },
  { en: 'effect', ckb: 'کاریگەری', ar: 'تأثير' },
  { en: 'filter', ckb: 'فلتەر', ar: 'فلتر' },
  { en: 'offline', ckb: 'ئۆفلاین', ar: 'أوفلاين' },
  { en: 'app', ckb: 'ئەپ', ar: 'تطبيق' },
  { en: 'update', ckb: 'نوێکردنەوە', ar: 'تحديث' },
  { en: 'settings', ckb: 'ڕێکخستنەکان', ar: 'الإعدادات' },
  { en: 'ready', ckb: 'ئامادە', ar: 'مستعد' },
  { en: 'wait', ckb: 'چاوەڕێبە', ar: 'انتظر' },
  { en: 'finish', ckb: 'تەواوبوون', ar: 'إنهاء' },
  { en: 'end', ckb: 'کۆتایی', ar: 'نهاية' },
  { en: 'and', ckb: 'و', ar: 'و' },
  { en: 'or', ckb: 'یان', ar: 'أو' },
  { en: 'in', ckb: 'لە', ar: 'في' },
  { en: 'on', ckb: 'لەسەر', ar: 'على' },
  { en: 'to', ckb: 'بۆ', ar: 'إلى' },
  { en: 'for', ckb: 'بۆ', ar: 'لـ' },
  { en: 'from', ckb: 'لە', ar: 'من' },
  { en: 'with', ckb: 'لەگەڵ', ar: 'مع' },
  { en: 'without', ckb: 'بێ', ar: 'بدون' },
  { en: 'is', ckb: 'یە', ar: 'يكون' },
  { en: 'are', ckb: 'ن', ar: 'هم' },
  { en: 'was', ckb: 'بوو', ar: 'كان' },
  { en: 'will', ckb: 'دەبێت', ar: 'سوف' },
  { en: 'can', ckb: 'دەتوانیت', ar: 'يمكن' },
  { en: 'how', ckb: 'چۆن', ar: 'كيف' },
  { en: 'what', ckb: 'چی', ar: 'ماذا' },
  { en: 'where', ckb: 'لە کوێ', ar: 'أين' },
  { en: 'when', ckb: 'کەی', ar: 'متى' },
  { en: 'why', ckb: 'بۆچی', ar: 'لماذا' },
  { en: 'who', ckb: 'کێ', ar: 'من' },
  { en: 'here', ckb: 'لێرە', ar: 'هنا' },
  { en: 'welcome', ckb: 'بەخێربێن', ar: 'مرحباً بكم' },
  { en: 'comment', ckb: 'کۆمێنت', ar: 'تعليق' },
  { en: 'comments', ckb: 'کۆمێنتەکان', ar: 'التعليقات' },
  { en: 'share', ckb: 'هاوبەشکردن', ar: 'مشاركة' },
  { en: 'subscribe', ckb: 'سەبسکرایب', ar: 'اشتراك' },
  { en: 'follow', ckb: 'فۆڵۆ', ar: 'متابعة' },
  { en: 'moment', ckb: 'سات', ar: 'لحظة' },
  { en: 'cinematic', ckb: 'سینەمایی', ar: 'سينمائي' },
  { en: 'perfect', ckb: 'تەواو نایاب', ar: 'مثالي' },
  { en: 'clean', ckb: 'پاک', ar: 'نظيف' },
  { en: 'simple', ckb: 'سادە', ar: 'بسيط' },
  { en: 'advanced', ckb: 'پێشکەوتوو', ar: 'متقدم' },
  { en: 'full', ckb: 'تەواو', ar: 'كامل' },
  { en: 'check', ckb: 'پشکنین', ar: 'تحقق' },
  { en: 'try', ckb: 'تاقیکردنەوە', ar: 'جرب' },
  { en: 'use', ckb: 'بەکارهێنان', ar: 'استخدم' },
  { en: 'click', ckb: 'کرتە بکە', ar: 'اضغط' },
  { en: 'tap', ckb: 'دەست بدە', ar: 'انقر' },
  { en: 'drag', ckb: 'ڕابکێشە', ar: 'اسحب' },
  { en: 'move', ckb: 'بجوڵێنە', ar: 'حرّك' },
  { en: 'translate', ckb: 'وەرگێڕان', ar: 'ترجم' },
  { en: 'translation', ckb: 'وەرگێڕان', ar: 'ترجمة' },
  { en: 'mobile', ckb: 'مۆبایل', ar: 'موبايل' },
  { en: 'android', ckb: 'ئەندرۆید', ar: 'أندرويد' },
  { en: 'battery', ckb: 'پاتری', ar: 'بطارية' },
  { en: 'performance', ckb: 'کارایی', ar: 'الأداء' },
  { en: 'graphics', ckb: 'گرافیک', ar: 'الرسوميات' },
  { en: 'smooth', ckb: 'نەرم', ar: 'سلس' },
  { en: 'strong', ckb: 'بەهێز', ar: 'قوي' },
  { en: 'pro', ckb: 'پڕۆ', ar: 'احترافي' },
  { en: 'player', ckb: 'یاریزان', ar: 'لاعب' },
  { en: 'team', ckb: 'تیم', ar: 'فريق' },
  { en: 'match', ckb: 'یاری', ar: 'مباراة' },
  { en: 'score', ckb: 'خاڵ', ar: 'نتيجة' },
  { en: 'point', ckb: 'خاڵ', ar: 'نقطة' },
  { en: 'victory', ckb: 'سەرکەوتن', ar: 'انتصار' },
  { en: 'challenge', ckb: 'تەحەدا', ar: 'تحدي' },
  { en: 'tips', ckb: 'ئامۆژگارییەکان', ar: 'نصائح' },
  { en: 'guide', ckb: 'ڕێنمایی', ar: 'دليل' },
  { en: 'tutorial', ckb: 'فێرکاری', ar: 'شرح' },
  { en: 'review', ckb: 'پێداچوونەوە', ar: 'مراجعة' },
  { en: 'feature', ckb: 'تایبەتمەندی', ar: 'ميزة' },
  { en: 'features', ckb: 'تایبەتمەندییەکان', ar: 'المميزات' },
  { en: 'quality', ckb: 'کوالێتی', ar: 'جودة' },
  { en: 'resolution', ckb: 'ڕوونی', ar: 'الدقة' },
  { en: 'frame', ckb: 'فرەیم', ar: 'إطار' },
  { en: 'clip', ckb: 'کلیپ', ar: 'مقطع' },
  { en: 'music', ckb: 'مۆسیقا', ar: 'موسيقى' },
  { en: 'song', ckb: 'گۆرانی', ar: 'أغنية' },
  { en: 'light', ckb: 'ڕووناکی', ar: 'إضاءة' },
  { en: 'dark', ckb: 'تاریک', ar: 'داكن' },
  { en: 'gold', ckb: 'زێڕین', ar: 'ذهبي' },
  { en: 'night', ckb: 'شەو', ar: 'ليل' },
  { en: 'sun', ckb: 'خۆر', ar: 'شمس' },
  { en: 'moon', ckb: 'مانگ', ar: 'قمر' },
  { en: 'star', ckb: 'ئەستێرە', ar: 'نجمة' },
  { en: 'fire', ckb: 'ئاگر', ar: 'نار' },
  { en: 'water', ckb: 'ئاو', ar: 'ماء' },
  { en: 'road', ckb: 'ڕێگا', ar: 'طريق' },
  { en: 'car', ckb: 'ئۆتۆمبێل', ar: 'سيارة' },
  { en: 'house', ckb: 'خانوو', ar: 'منزل' },
  { en: 'school', ckb: 'قوتابخانە', ar: 'مدرسة' },
  { en: 'book', ckb: 'کتێب', ar: 'كتاب' },
  { en: 'money', ckb: 'پارە', ar: 'مال' },
  { en: 'free', ckb: 'خۆڕایی', ar: 'مجاني' },
  { en: 'right', ckb: 'ڕاست', ar: 'صحيح' },
  { en: 'wrong', ckb: 'هەڵە', ar: 'خطأ' },
  { en: 'top', ckb: 'سەرەوە', ar: 'أعلى' },
  { en: 'bottom', ckb: 'خوارەوە', ar: 'أسفل' },
  { en: 'left', ckb: 'چەپ', ar: 'يسار' },
  { en: 'back', ckb: 'گەڕانەوە', ar: 'رجوع' },
  { en: 'always', ckb: 'هەمیشە', ar: 'دائماً' },
  { en: 'maybe', ckb: 'لەوانەیە', ar: 'ربما' },
  { en: 'because', ckb: 'چونکە', ar: 'لأن' },
  { en: 'then', ckb: 'پاشان', ar: 'ثم' },
  { en: 'before', ckb: 'پێش', ar: 'قبل' },
  { en: 'after', ckb: 'دوای', ar: 'بعد' },
  { en: 'about', ckb: 'دەربارەی', ar: 'حول' },
  { en: 'important', ckb: 'گرنگ', ar: 'مهم' },
  { en: 'ready', ckb: 'ئامادە', ar: 'جاهز' },
  { en: 'watch', ckb: 'سەیربکە', ar: 'شاهد' },
  { en: 'listen', ckb: 'گوێبگرە', ar: 'استمع' },
  { en: 'run', ckb: 'ڕاکە', ar: 'اركض' },
  { en: 'win', ckb: 'بیبەرەوە', ar: 'اربح' },
  { en: 'go', ckb: 'بڕۆ', ar: 'اذهب' },
  { en: 'come', ckb: 'وەرە', ar: 'تعال' },
  { en: 'give', ckb: 'بدە', ar: 'أعطِ' },
  { en: 'take', ckb: 'وەربگرە', ar: 'خذ' },
  { en: 'find', ckb: 'بدۆزەرەوە', ar: 'اعثر على' },
  { en: 'keep', ckb: 'بیهێڵەرەوە', ar: 'احتفظ بـ' },
  { en: 'put', ckb: 'دایبنێ', ar: 'ضع' },
  { en: 'write', ckb: 'بینوسە', ar: 'اكتب' },
  { en: 'read', ckb: 'بیخوێنەرەوە', ar: 'اقرأ' },
  { en: 'talk', ckb: 'قسەبکە', ar: 'تحدث' },
  { en: 'speak', ckb: 'قسەبکە', ar: 'تكلم' },
];

function normalizeToken(raw: string, lang: SupportedSpeechLang): string {
  const cleaned = raw
    .trim()
    .replace(/[.,!?؟،؛:"'()[\]{}«»]/g, '')
    .replace(/[\u064B-\u065F\u0670]/g, ''); // strip Arabic diacritics
  return lang === 'en' ? cleaned.toLowerCase() : cleaned;
}

// Build fast lookup maps per source->target pair
const phraseMaps = new Map<string, Map<string, string>>();
const wordMaps = new Map<string, Map<string, string>>();

function buildLookupKey(src: SupportedSpeechLang, dst: SupportedSpeechLang): string {
  return `${src}->${dst}`;
}

function initDictionaries() {
  if (phraseMaps.size > 0) return;
  const langs: SupportedSpeechLang[] = ['en', 'ckb', 'ar'];
  for (const s of langs) {
    for (const d of langs) {
      if (s === d) continue;
      const key = buildLookupKey(s, d);
      const pMap = new Map<string, string>();
      const wMap = new Map<string, string>();
      for (const entry of TRILINGUAL_PHRASES) {
        const srcNorm = entry[s].split(/\s+/).map((w) => normalizeToken(w, s)).filter(Boolean).join(' ');
        if (srcNorm && !pMap.has(srcNorm)) {
          pMap.set(srcNorm, entry[d]);
        }
      }
      for (const entry of TRILINGUAL_WORDS) {
        const srcNorm = normalizeToken(entry[s], s);
        if (srcNorm && !wMap.has(srcNorm)) {
          wMap.set(srcNorm, entry[d]);
        }
      }
      phraseMaps.set(key, pMap);
      wordMaps.set(key, wMap);
    }
  }
}

initDictionaries();

/**
 * Detects whether text is English, Kurdish Sorani, or Arabic completely offline.
 */
export function detectSpeechLanguage(text: string): SupportedSpeechLang {
  const sample = text.trim();
  if (!sample) return 'en';

  // Unique Kurdish Sorani characters in Arabic script
  if (/[گژڤپچڕڵۆێەھ]/.test(sample)) {
    return 'ckb';
  }

  // Common Sorani phrases/words that may be typed using standard Arabic letters
  if (/(سلاو|چونیت|سوپاس|زور|باشم|ڤیدیۆ|مۆنتاژ|خوشم|بەخێربێن|کوردی|ستۆدیۆ)/i.test(sample)) {
    return 'ckb';
  }

  // Arabic script characters
  if (/[\u0600-\u06FF]/.test(sample)) {
    return 'ar';
  }

  return 'en';
}

/**
 * Picks the 2 complementary target languages based on the spoken source language:
 * - English speech -> Kurdish Sorani & Arabic
 * - Arabic speech -> English & Kurdish Sorani
 * - Kurdish Sorani speech -> English & Arabic
 */
export function getDefaultSubtitleTargets(sourceLang: SupportedSpeechLang): SupportedSpeechLang[] {
  if (sourceLang === 'en') return ['ckb', 'ar'];
  if (sourceLang === 'ar') return ['en', 'ckb'];
  return ['en', 'ar'];
}

export function getLanguageDisplayName(lang: SupportedSpeechLang): string {
  if (lang === 'en') return 'English';
  if (lang === 'ckb') return 'Kurdish Sorani (کوردی سۆرانی)';
  return 'Arabic (العربية)';
}

export function getShortLanguageTag(lang: SupportedSpeechLang): string {
  if (lang === 'en') return 'EN';
  if (lang === 'ckb') return 'کوردی';
  return 'عربي';
}

function lookupSingleWord(
  rawWord: string,
  src: SupportedSpeechLang,
  dst: SupportedSpeechLang,
  wMap: Map<string, string>
): string | null {
  const norm = normalizeToken(rawWord, src);
  if (!norm) return null;
  if (wMap.has(norm)) return wMap.get(norm)!;

  // Light offline morphological fallback matching
  if (src === 'en') {
    const stems = [
      norm.replace(/(ing|ed|es|s)$/i, ''),
      norm.replace(/'s$/i, ''),
      norm.replace(/ies$/i, 'y'),
    ];
    for (const s of stems) {
      if (s && wMap.has(s)) return wMap.get(s)!;
    }
  } else if (src === 'ar') {
    const noAl = norm.replace(/^(ال|وال|بال|لل)/, '');
    if (noAl !== norm && wMap.has(noAl)) return wMap.get(noAl)!;
    const noConj = norm.replace(/^[وفب]/, '');
    if (noConj !== norm && wMap.has(noConj)) return wMap.get(noConj)!;
  } else if (src === 'ckb') {
    const stripped = norm.replace(/(ەکان|ەکانم|ەکەم|ەدا|ە|م|ت|ن|ی)$/, '');
    if (stripped && wMap.has(stripped)) return wMap.get(stripped)!;
  }

  return null;
}

/**
 * Translates text 100% offline across English <-> Kurdish Sorani <-> Arabic.
 * Performs greedy longest-phrase matching followed by morphological word lookup.
 */
export function translateTextOffline(
  text: string,
  sourceInput: SpeechLangInput,
  targetLang: SupportedSpeechLang
): string {
  const clean = text.trim();
  if (!clean) return '';

  const srcLang = sourceInput === 'auto' ? detectSpeechLanguage(clean) : sourceInput;
  if (srcLang === targetLang) return clean;

  const key = buildLookupKey(srcLang, targetLang);
  const pMap = phraseMaps.get(key) ?? new Map<string, string>();
  const wMap = wordMaps.get(key) ?? new Map<string, string>();

  const rawTokens = clean.split(/\s+/).filter(Boolean);
  const normTokens = rawTokens.map((tok) => normalizeToken(tok, srcLang));
  const output: string[] = [];

  let i = 0;
  while (i < rawTokens.length) {
    let matchedPhrase = false;

    // Try 6-word down to 2-word spans
    const maxSpan = Math.min(6, rawTokens.length - i);
    for (let span = maxSpan; span >= 2; span--) {
      const candidate = normTokens.slice(i, i + span).filter(Boolean).join(' ');
      if (pMap.has(candidate)) {
        output.push(pMap.get(candidate)!);
        i += span;
        matchedPhrase = true;
        break;
      }
    }

    if (matchedPhrase) continue;

    const singleHit = lookupSingleWord(rawTokens[i], srcLang, targetLang, wMap);
    output.push(singleHit ?? rawTokens[i]);
    i += 1;
  }

  let joined = output.join(' ').replace(/\s+/g, ' ').trim();
  if (targetLang === 'en' && joined.length > 0) {
    joined = joined.charAt(0).toUpperCase() + joined.slice(1);
  }
  return joined;
}

/**
 * Generates sample spoken lines in the selected language when no manual transcript is provided yet.
 */
export function getSampleSpeechLines(
  lang: SupportedSpeechLang,
  totalDuration: number
): SpeechSegmentInput[] {
  const bank: Record<SupportedSpeechLang, string[]> = {
    en: [
      'Welcome to my channel',
      'Today we will edit this video step by step',
      'Easy and fast without internet',
      'Watch until the end and subscribe',
    ],
    ar: [
      'أهلاً بكم في قناتي',
      'اليوم سوف نعدل هذا الفيديو خطوة بخطوة',
      'سهل وسريع بدون إنترنت',
      'شاهدوا حتى النهاية واشتركوا في القناة',
    ],
    ckb: [
      'بەخێربێن بۆ کەناڵەکەم',
      'ئەمڕۆ مۆنتاژی ئەم ڤیدیۆیە دەکەین هەنگاو بە هەنگاو',
      'ئاسان و خێرا بێ ئینتەرنێت',
      'تا کۆتایی سەیری بکەن و لایک و سەبسکرایب بکەن',
    ],
  };

  const lines = bank[lang];
  const safeDur = Math.max(4, totalDuration);
  const segDur = Number(Math.max(1.8, Math.min(4.2, safeDur / lines.length)).toFixed(2));
  return lines.map((line, idx) => {
    const startTime = Number((idx * segDur).toFixed(2));
    const remaining = Math.max(1.2, Number((safeDur - startTime).toFixed(2)));
    return {
      id: `seg_${idx + 1}`,
      startTime,
      duration: Math.min(segDur - 0.1, remaining),
      text: line,
    };
  });
}

/**
 * Detects spoken speech timing windows directly on-device from an audio/video Blob
 * using RMS amplitude voice-activity segmentation.
 */
export async function extractAudioSpeechWindows(
  blob: Blob | undefined,
  clipStartTime: number,
  clipDuration: number
): Promise<Array<{ startTime: number; duration: number }>> {
  const safeDuration = Math.max(2, clipDuration);
  const fallbackWindows = () => {
    const count = Math.min(8, Math.max(2, Math.round(safeDuration / 3.5)));
    const step = Number((safeDuration / count).toFixed(2));
    return Array.from({ length: count }, (_, i) => ({
      startTime: Number((clipStartTime + i * step).toFixed(2)),
      duration: Number(Math.max(1.2, step - 0.12).toFixed(2)),
    }));
  };

  if (!blob || typeof window === 'undefined') {
    return fallbackWindows();
  }

  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return fallbackWindows();

    const ctx = new AudioCtx();
    const arr = await blob.arrayBuffer();
    const decoded = await ctx.decodeAudioData(arr);
    const channel = decoded.getChannelData(0);
    const sampleRate = decoded.sampleRate || 44100;
    const frameSec = 0.12;
    const frameSamples = Math.max(1, Math.floor(sampleRate * frameSec));
    const totalFrames = Math.floor(channel.length / frameSamples);

    const rmsValues: number[] = [];
    let maxRms = 0;
    for (let f = 0; f < totalFrames; f++) {
      let sum = 0;
      const offset = f * frameSamples;
      for (let s = 0; s < frameSamples; s++) {
        const v = channel[offset + s];
        sum += v * v;
      }
      const rms = Math.sqrt(sum / frameSamples);
      rmsValues.push(rms);
      if (rms > maxRms) maxRms = rms;
    }

    await ctx.close();

    if (maxRms < 0.005 || rmsValues.length === 0) {
      return fallbackWindows();
    }

    const threshold = maxRms * 0.16;
    const windows: Array<{ startTime: number; duration: number }> = [];
    let activeStart: number | null = null;
    let silenceFrames = 0;

    for (let f = 0; f < rmsValues.length; f++) {
      const t = f * frameSec;
      if (t > safeDuration) break;

      if (rmsValues[f] >= threshold) {
        if (activeStart === null) activeStart = t;
        silenceFrames = 0;
      } else if (activeStart !== null) {
        silenceFrames++;
        if (silenceFrames >= 3) {
          const endT = Math.max(activeStart + 1.0, (f - silenceFrames + 1) * frameSec);
          windows.push({
            startTime: Number((clipStartTime + activeStart).toFixed(2)),
            duration: Number(Math.min(4.8, endT - activeStart).toFixed(2)),
          });
          activeStart = null;
          silenceFrames = 0;
        }
      }
    }

    if (activeStart !== null) {
      const endT = Math.min(safeDuration, activeStart + 4.2);
      windows.push({
        startTime: Number((clipStartTime + activeStart).toFixed(2)),
        duration: Number(Math.max(1.0, endT - activeStart).toFixed(2)),
      });
    }

    return windows.length > 0 ? windows : fallbackWindows();
  } catch {
    return fallbackWindows();
  }
}

export type SubtitleStylePresetId = 'cinema' | 'yellow' | 'pill' | 'outline';

export interface BuildSubtitleClipsOptions {
  segments: SpeechSegmentInput[];
  sourceLang: SpeechLangInput;
  targetLangs: SupportedSpeechLang[];
  includeOriginal?: boolean;
  fontSize?: number;
  fontFamily?: string;
  positionY?: number;
  stylePreset?: SubtitleStylePresetId;
}

/**
 * Builds editable, timed subtitle Clip items for the timeline track_text.
 */
export function buildAutoTranslatedSubtitleClips(opts: BuildSubtitleClipsOptions): Clip[] {
  const {
    segments,
    sourceLang,
    targetLangs,
    includeOriginal = false,
    fontSize = 30,
    fontFamily = 'Plus Jakarta Sans',
    positionY = 0.3,
    stylePreset = 'cinema',
  } = opts;

  const presetLook =
    stylePreset === 'yellow'
      ? { color: '#FACC15', bgColor: '#09090B', bgOpacity: 0.45, strokeWidth: 3, bgRadius: 8 }
      : stylePreset === 'pill'
        ? { color: '#FFFFFF', bgColor: '#0E7490', bgOpacity: 0.88, strokeWidth: 0, bgRadius: 18 }
        : stylePreset === 'outline'
          ? { color: '#FFFFFF', bgColor: '#09090B', bgOpacity: 0, strokeWidth: 4, bgRadius: 0 }
          : { color: '#FFFFFF', bgColor: '#09090B', bgOpacity: 0.78, strokeWidth: 1, bgRadius: 10 };

  return segments
    .filter((s) => s.text.trim().length > 0)
    .map((seg, idx) => {
      const resolvedSrc =
        sourceLang === 'auto' ? detectSpeechLanguage(seg.text) : sourceLang;
      const lines: string[] = [];

      if (includeOriginal) {
        lines.push(seg.text.trim());
      }

      targetLangs.forEach((dst) => {
        const translated = translateTextOffline(seg.text, resolvedSrc, dst);
        if (translated && !lines.includes(translated)) {
          lines.push(translated);
        }
      });

      if (lines.length === 0) {
        lines.push(seg.text.trim());
      }

      const fullContent = lines.join('\n');
      const dur = Math.max(0.8, Number(seg.duration.toFixed(2)));

      return createDefaultClip({
        trackId: 'track_text',
        type: 'text',
        name: `Sub ${idx + 1}: ${lines[0].slice(0, 14)}`,
        startTime: Math.max(0, Number(seg.startTime.toFixed(2))),
        duration: dur,
        textContent: fullContent,
        transform: {
          x: 0,
          y: positionY,
          scaleX: 1,
          scaleY: 1,
          rotation: 0,
          opacity: 1,
        },
        textStyle: {
          ...createDefaultTextStyle(),
          fontFamily,
          fontSize,
          fontWeight: 700,
          color: presetLook.color,
          bgColor: presetLook.bgColor,
          bgOpacity: presetLook.bgOpacity,
          bgPadding: 14,
          bgRadius: presetLook.bgRadius,
          strokeWidth: presetLook.strokeWidth,
          strokeColor: '#000000',
          alignment: 'center',
          wordHighlightColor: '#22D3EE',
        },
        animation: createDefaultAnimation(),
        captionsWords: buildWordTimings(lines[0], dur),
      });
    });
}
