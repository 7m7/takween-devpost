#!/usr/bin/env node
'use strict';

/**
 * تكوين — سكربت تحقق من سلامة ملفات محتوى المنصة (public/*.json)
 *
 * الغرض: طبقة أمان بعد فصل محتوى المنصة عن index.html إلى ملفات بيانات مستقلة، تُشغَّل يدوياً بعد أي
 * تعديل على أي منها، وقبل أي رفع (deploy)، للتأكد أن بنية البيانات لم تنكسر عرضاً.
 *
 * يفحص أربعة ملفات: lessons.json (المرحلة ١)، وtracks.json وlesson-icons.json وchallenges.json
 * (المرحلة ٢)، بالإضافة إلى فحوصات مرجعية عابرة بين الملفات (كل trackId في lessons.json موجود فعلاً
 * في tracks.json، مثلاً).
 *
 * الاستخدام:
 *   node scripts/verify-lessons.js                     (يفحص الأربعة من public/ الافتراضي)
 *   node scripts/verify-lessons.js path/to/lessons.json (مسار lessons.json مخصص، البقية تُشتق من نفس المجلد)
 *
 * كود الخروج: 0 عند النجاح الكامل، 1 عند وجود أي خطأ. صالح للاستخدام كبوابة قبل الرفع.
 */

const fs = require('fs');
const path = require('path');

const EXPECTED_SCREEN_ORDER = [
  'hook', 'question', 'scripture', 'application', 'quiz', 'mission', 'essay', 'close'
];

// عائلات التحديات الثابتة (CHALLENGE_FAMILIES بقيت مضمَّنة داخل index.html نفسه، لم تُفصل لأنها
// إعداد بنيوي صغير لا محتوى قابل للتحرير المتكرر؛ مكرَّرة هنا فقط للتحقق المرجعي من قيمة family).
const KNOWN_CHALLENGE_FAMILIES = ['tawhid', 'shukr', 'tawasul'];

const lessonsPath = process.argv[2]
  ? path.resolve(process.cwd(), process.argv[2])
  : path.resolve(__dirname, '..', 'public', 'lessons.json');
const contentDir = path.dirname(lessonsPath);
const tracksPath = path.join(contentDir, 'tracks.json');
const iconsPath = path.join(contentDir, 'lesson-icons.json');
const challengesPath = path.join(contentDir, 'challenges.json');

let errors = [];
let warnings = [];
function fail(msg) { errors.push(msg); }
function warn(msg) { warnings.push(msg); }

function readJson(filePath, label) {
  let raw;
  try {
    raw = fs.readFileSync(filePath, 'utf8');
  } catch (e) {
    fail(label + ': تعذّر قراءة الملف (' + filePath + '): ' + e.message);
    return null;
  }
  try {
    return JSON.parse(raw);
  } catch (e) {
    fail(label + ': الملف ليس JSON صالحاً: ' + e.message);
    return null;
  }
}

console.log('تكوين — تحقق من ملفات محتوى المنصة');
console.log('المجلد: ' + contentDir);
console.log('');

// ============================================================
// 1) lessons.json
// ============================================================
console.log('--- lessons.json ---');
const lessons = readJson(lessonsPath, 'lessons.json');
let lessonTrackIds = new Set();
let lessonIds = new Set();

if (lessons !== null) {
  if (!Array.isArray(lessons)) {
    fail('lessons.json: الجذر ليس مصفوفة (array).');
  } else if (lessons.length === 0) {
    fail('lessons.json: المصفوفة فارغة.');
  } else {
    console.log('عدد الدروس: ' + lessons.length);
    const seenIds = new Map();

    lessons.forEach((lesson, idx) => {
      const where = 'lessons.json / الدرس رقم ' + (idx + 1) + (lesson && lesson.id ? ' (' + lesson.id + ')' : '');

      if (!lesson || typeof lesson !== 'object') {
        fail(where + ': ليس كائناً (object) صالحاً.');
        return;
      }

      if (!lesson.id || typeof lesson.id !== 'string') {
        fail(where + ': لا يملك id نصياً صالحاً.');
      } else if (seenIds.has(lesson.id)) {
        fail(where + ': id مكرر، ظهر أول مرة في الدرس رقم ' + (seenIds.get(lesson.id) + 1) + '.');
      } else {
        seenIds.set(lesson.id, idx);
        lessonIds.add(lesson.id);
      }

      ['trackId', 'title'].forEach(field => {
        if (!lesson[field] || typeof lesson[field] !== 'string') {
          fail(where + ': حقل "' + field + '" مفقود أو ليس نصاً.');
        }
      });
      if (lesson.trackId) lessonTrackIds.add(lesson.trackId);

      if (typeof lesson.order !== 'number') {
        fail(where + ': حقل "order" مفقود أو ليس رقماً.');
      }
      if (typeof lesson.durationMin !== 'number') {
        fail(where + ': حقل "durationMin" مفقود أو ليس رقماً.');
      }

      if (!Array.isArray(lesson.screens)) {
        fail(where + ': حقل "screens" مفقود أو ليس مصفوفة.');
        return;
      }
      const actualOrder = lesson.screens.map(s => s && s.type);
      const orderMatches = actualOrder.length === EXPECTED_SCREEN_ORDER.length
        && actualOrder.every((t, i) => t === EXPECTED_SCREEN_ORDER[i]);
      if (!orderMatches) {
        fail(
          where + ': ترتيب الشاشات غير مطابق. المتوقع: [' + EXPECTED_SCREEN_ORDER.join(', ')
          + '] — الفعلي: [' + actualOrder.join(', ') + ']'
        );
      }

      lesson.screens.forEach((screen, sIdx) => {
        const screenWhere = where + ' / شاشة ' + (sIdx + 1) + ' ("' + (screen && screen.type) + '")';
        if (!screen || typeof screen !== 'object') {
          fail(screenWhere + ': ليست كائناً صالحاً.');
          return;
        }

        if (screen.type === 'scripture') {
          if (!Array.isArray(screen.scriptures) || screen.scriptures.length === 0) {
            fail(screenWhere + ': لا تملك مصفوفة "scriptures" أو أنها فارغة.');
          } else {
            screen.scriptures.forEach((sc, scIdx) => {
              const scWhere = screenWhere + ' / استشهاد ' + (scIdx + 1);
              if (!sc || typeof sc !== 'object') {
                fail(scWhere + ': ليس كائناً صالحاً.');
                return;
              }
              if (!sc.text || typeof sc.text !== 'string' || !sc.text.trim()) {
                fail(scWhere + ': نص الاستشهاد ("text") مفقود أو فارغ.');
              }
              if (!sc.source || typeof sc.source !== 'string' || !sc.source.trim()) {
                fail(scWhere + ': لا يملك مصدراً ("source") موثّقاً.');
              }
              if (!sc.kind || typeof sc.kind !== 'string') {
                warn(scWhere + ': لا يملك تصنيف نوع ("kind").');
              }
            });
          }
        }

        if (screen.type === 'question') {
          if (!Array.isArray(screen.options) || screen.options.length < 2) {
            fail(screenWhere + ': خيارات القرار مفقودة أو أقل من اثنين.');
          } else {
            screen.options.forEach((option, oIdx) => {
              const optionWhere = screenWhere + ' / خيار ' + (oIdx + 1);
              if (!option || typeof option !== 'object') {
                fail(optionWhere + ': ليس كائناً صالحاً.');
                return;
              }
              if (!option.text || typeof option.text !== 'string' || !option.text.trim()) {
                fail(optionWhere + ': نص الخيار مفقود أو فارغ.');
              }
              if (!option.outcome || typeof option.outcome !== 'string' || !option.outcome.trim()) {
                fail(optionWhere + ': عاقبة القرار ("outcome") مفقودة أو فارغة.');
              }
              if (Object.prototype.hasOwnProperty.call(option, 'correct')) {
                fail(optionWhere + ': شاشة القرار غير مقيمة؛ احذف حقل "correct" واتركه للاختبار فقط.');
              }
            });
          }
        }

        if (screen.type === 'quiz') {
          if (typeof screen.passScore !== 'number') {
            fail(screenWhere + ': حقل "passScore" مفقود أو ليس رقماً.');
          }
          if (!Array.isArray(screen.questions) || screen.questions.length === 0) {
            fail(screenWhere + ': لا تملك مصفوفة "questions" أو أنها فارغة.');
          } else {
            screen.questions.forEach((q, qIdx) => {
              const qWhere = screenWhere + ' / سؤال ' + (qIdx + 1);
              if (!q.q || typeof q.q !== 'string') fail(qWhere + ': نص السؤال مفقود.');
              if (!Array.isArray(q.options) || q.options.length < 2) {
                fail(qWhere + ': خيارات الإجابة مفقودة أو أقل من اثنين.');
              } else if (!q.options.some(o => o && o.correct === true)) {
                fail(qWhere + ': لا يوجد خيار واحد صحيح على الأقل.');
              }
            });
          }
        }
      });
    });
  }
}
console.log('');

// ============================================================
// 2) tracks.json
// ============================================================
console.log('--- tracks.json ---');
const tracks = readJson(tracksPath, 'tracks.json');
let trackIds = new Set();

if (tracks !== null) {
  if (!Array.isArray(tracks)) {
    fail('tracks.json: الجذر ليس مصفوفة (array).');
  } else if (tracks.length === 0) {
    fail('tracks.json: المصفوفة فارغة.');
  } else {
    console.log('عدد المسارات: ' + tracks.length);
    const seenTrackIds = new Map();
    tracks.forEach((track, idx) => {
      const where = 'tracks.json / مسار رقم ' + (idx + 1) + (track && track.id ? ' (' + track.id + ')' : '');
      if (!track || typeof track !== 'object') {
        fail(where + ': ليس كائناً صالحاً.');
        return;
      }
      if (!track.id || typeof track.id !== 'string') {
        fail(where + ': لا يملك id نصياً صالحاً.');
      } else if (seenTrackIds.has(track.id)) {
        fail(where + ': id مكرر، ظهر أول مرة في المسار رقم ' + (seenTrackIds.get(track.id) + 1) + '.');
      } else {
        seenTrackIds.set(track.id, idx);
        trackIds.add(track.id);
      }
      ['title', 'subtitle', 'badge', 'badgeColor', 'lightColor', 'phIcon', 'icon'].forEach(field => {
        if (!track[field] || typeof track[field] !== 'string') {
          fail(where + ': حقل "' + field + '" مفقود أو ليس نصاً.');
        }
      });
    });
  }
}
console.log('');

// ============================================================
// 3) lesson-icons.json
// ============================================================
console.log('--- lesson-icons.json ---');
const lessonIcons = readJson(iconsPath, 'lesson-icons.json');

if (lessonIcons !== null) {
  if (typeof lessonIcons !== 'object' || Array.isArray(lessonIcons)) {
    fail('lesson-icons.json: الجذر ليس كائناً (object).');
  } else {
    const keys = Object.keys(lessonIcons);
    console.log('عدد الأيقونات: ' + keys.length);
    keys.forEach(key => {
      const val = lessonIcons[key];
      if (!val || typeof val !== 'string' || !val.trim()) {
        fail('lesson-icons.json / "' + key + '": القيمة مفقودة أو ليست نصاً.');
      } else if (!/^<svg[\s>]/.test(val.trim())) {
        warn('lesson-icons.json / "' + key + '": القيمة لا تبدأ بوسم <svg> (تأكد أنها SVG صالح).');
      }
    });
    // مرجعي: كل درس في lessons.json من الأفضل أن يملك أيقونة (ليس إلزامياً، الكود له بديل احتياطي)
    if (lessonIds.size > 0) {
      lessonIds.forEach(id => {
        if (!(id in lessonIcons)) {
          warn('lesson-icons.json: لا توجد أيقونة للدرس "' + id + '" (الواجهة تستخدم بديلاً احتياطياً، لا كسر، لكن يُستحسن إضافتها).');
        }
      });
    }
  }
}
console.log('');

// ============================================================
// 4) challenges.json
// ============================================================
console.log('--- challenges.json ---');
const challenges = readJson(challengesPath, 'challenges.json');

if (challenges !== null) {
  if (!Array.isArray(challenges)) {
    fail('challenges.json: الجذر ليس مصفوفة (array).');
  } else if (challenges.length === 0) {
    fail('challenges.json: المصفوفة فارغة.');
  } else {
    console.log('عدد التحديات: ' + challenges.length);
    const seenChallengeIds = new Map();
    challenges.forEach((ch, idx) => {
      const where = 'challenges.json / تحدٍّ رقم ' + (idx + 1) + (ch && ch.id ? ' (' + ch.id + ')' : '');
      if (!ch || typeof ch !== 'object') {
        fail(where + ': ليس كائناً صالحاً.');
        return;
      }
      if (!ch.id || typeof ch.id !== 'string') {
        fail(where + ': لا يملك id نصياً صالحاً.');
      } else if (seenChallengeIds.has(ch.id)) {
        fail(where + ': id مكرر، ظهر أول مرة في التحدي رقم ' + (seenChallengeIds.get(ch.id) + 1) + '.');
      } else {
        seenChallengeIds.set(ch.id, idx);
      }
      if (!ch.family || !KNOWN_CHALLENGE_FAMILIES.includes(ch.family)) {
        fail(where + ': حقل "family" مفقود أو غير معروف (المتوقع: ' + KNOWN_CHALLENGE_FAMILIES.join('، ') + ').');
      }
      if (!ch.title || typeof ch.title !== 'string' || !ch.title.trim()) {
        fail(where + ': حقل "title" مفقود أو فارغ.');
      }
      if (!ch.founding || typeof ch.founding !== 'object') {
        fail(where + ': حقل "founding" مفقود أو ليس كائناً.');
      } else if (!ch.founding.text || typeof ch.founding.text !== 'string' || !ch.founding.text.trim()) {
        fail(where + ': حقل "founding.text" مفقود أو فارغ.');
      }
      if (!ch.mission || typeof ch.mission !== 'string' || !ch.mission.trim()) {
        fail(where + ': حقل "mission" مفقود أو فارغ.');
      }
      if (!ch.question || typeof ch.question !== 'string' || !ch.question.trim()) {
        fail(where + ': حقل "question" مفقود أو فارغ.');
      }
    });
  }
}
console.log('');

// ============================================================
// 5) فحوصات مرجعية عابرة بين الملفات
// ============================================================
console.log('--- فحوصات مرجعية بين الملفات ---');
if (lessonTrackIds.size > 0 && trackIds.size > 0) {
  lessonTrackIds.forEach(tid => {
    if (!trackIds.has(tid)) {
      fail('مرجعي: trackId "' + tid + '" مستخدم في lessons.json لكن لا يوجد مسار بهذا id في tracks.json.');
    }
  });
  console.log('تحقّق أن كل trackId في lessons.json موجود في tracks.json: تم.');
}
console.log('');

// === الملخص ===
console.log('— النتيجة —');
console.log('تحذيرات: ' + warnings.length);
warnings.forEach(w => console.log('  ⚠ ' + w));
console.log('أخطاء: ' + errors.length);
errors.forEach(e => console.log('  ✗ ' + e));
console.log('');

if (errors.length === 0) {
  console.log('✓ كل ملفات المحتوى سليمة البنية: lessons.json (8 شاشات بالترتيب، عاقبة لكل خيار قرار، مصدر لكل استشهاد، passScore، معرّفات فريدة)، tracks.json، lesson-icons.json، challenges.json، والفحوصات المرجعية بينها.');
  process.exit(0);
} else {
  console.error('✗ فشل التحقق. راجع الأخطاء أعلاه قبل أي رفع.');
  process.exit(1);
}
