/**
 * ورشة ABP الخامسة — أنهِ تطبيقك وأطلقه. الطلبات ABP-5A (إصلاح وتحسين) و ABP-5B (النشر)
 * و ABP-5C (التدرّب على العرض)، إضافةً إلى ملف README لحزمة مشروع Codex.
 * Arabic versions of lib/prompts/en/abp5.ts (same purpose and output structure).
 */
import { abpText, appFeatures, getFeatureStatus, getIdea, getPages, getSchema, type AbpData } from "@/lib/abp/data";
import { ABP_CHECKLISTS } from "@/lib/abp/course";
import { abp as t } from "@/messages/abp.ar";
import { appName, ideaContext, STUDENT_NOTE, tidy } from "./abp-common";

const lines = (text: string) =>
  text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => `- ${l.replace(/^[-*•]\s*/, "")}`)
    .join("\n") || "- (لم يُكتب شيء)";

/** Feature status id → Arabic word (unknown ids are shown as saved). */
const statusWord = (id: string | undefined) => (id ? ((t.verify.states as Record<string, string>)[id] ?? id) : "?");

/** ABP-5A — Codex: إصلاح الأخطاء والتحسين بناءً على ملاحظات اختبار الطالب. */
export function promptA5A(d: AbpData): string {
  const failed = ABP_CHECKLISTS.selfTest.filter((id) => !(d.selfTest ?? []).includes(id)).map((id) => t.checklists.selfTest[id]);
  return tidy(`اختبرتُ تطبيقي "${appName(d)}". ساعدني من فضلك على إصلاحه وتحسينه.

التطبيق
${ideaContext(d)}

فحوصات الاختبار الذاتي التي لم تنجح
${failed.length ? failed.map((f) => `- ${f}`).join("\n") : "- (نجحت كل الفحوصات)"}
${abpText(d, "selfTestNotes") ? `ملاحظات: ${abpText(d, "selfTestNotes")}` : ""}

الأخطاء (أشياء تتعطّل)
${lines(abpText(d, "testBugs"))}

أجزاء مربكة
${lines(abpText(d, "testConfusing"))}

وظائف ناقصة
${lines(abpText(d, "testMissing"))}

تحسينات
${lines(abpText(d, "testImprovements"))}

${abpText(d, "remainingIssues") ? `مشكلات معروفة متبقية\n${lines(abpText(d, "remainingIssues"))}` : ""}

القواعد
- اعمل بهذا الترتيب: 1) الأخطاء، 2) الأجزاء المربكة، 3) الأجزاء الناقصة الصغيرة، 4) التحسينات الصغيرة.
- إذا كان شيء ما أكبر من الوقت المتبقي، فقل ذلك واقترح نسخة أصغر منه.
- لا تُعِد تصميم التطبيق ولا تُضِف صفحات جديدة.
- بعد كل إصلاح، شغّل التطبيق وتأكّد أن الخصائص الرئيسية ما زالت تعمل.
- في النهاية، أعطني قائمة قصيرة بما غيّرته وكيف أختبره.`);
}

/** ABP-5B — Codex: تجهيز المشروع لـ Vercel. */
export function promptA5B(d: AbpData): string {
  return tidy(`أريد نشر تطبيقي "${appName(d)}" على Vercel. جهّز المشروع من فضلك:

1. شغّل npm run build وأصلح كل خطأ وتحذير قد يعطّل النشر.
2. تأكّد أنه لا يوجد أي سرّ (secret) في الكود أو في git: يجب أن يأتي DATABASE_URL من process.env فقط. تأكّد أن .gitignore يحتوي على .env*، واحتفظ بملف .env.example بقيم مؤقتة (placeholders) فقط.
3. تأكّد أن الاتصال بقاعدة البيانات يعمل على Vercel (رابط اتصال Neon مع sslmode=require).
4. تأكّد أن سكربتات package.json (build و start) هي السكربتات المعتادة لـ Next.js.
5. أخبرني بالضبط ما هي متغيّرات البيئة (Environment Variables) التي يجب أن أضيفها في Vercel (الأسماء فقط — لا القيم أبدًا).
6. اشرح بكلمات بسيطة خطوات رفع المشروع إلى GitHub واستيراده في Vercel.`);
}

/** ABP-5C — ChatGPT: التدرّب على العرض النهائي. */
export function promptA5C(d: AbpData): string {
  const pages = getPages(d);
  const schema = getSchema(d);
  const status = getFeatureStatus(d);
  return tidy(`${STUDENT_NOTE}

سأعرض تطبيقي في الحصة الأخيرة من دورة ABP. من فضلك تصرّف كعضو لجنة تحكيم ودود وساعدني على التدرّب.

تطبيقي
${ideaContext(d)}

الصفحات: ${pages.map((p) => p.name).join("، ") || "(لا يوجد)"}
جداول قاعدة البيانات: ${schema?.tables.map((tb) => tb.name).join(", ") || "(لا يوجد)"}
حالة الخصائص: ${appFeatures(d).map((f, i) => `${f} (${statusWord(status[String(i + 1)])})`).join("؛ ") || "(لا يوجد)"}
التطبيق المباشر: ${abpText(d, "liveUrl") || "(لم يُنشر بعد)"}

من فضلك:
1. اطرح عليّ 6 أسئلة، سؤالًا واحدًا في كل مرة، كما يفعل عضو لجنة التحكيم (المشكلة، والمستخدمون، وقرارات التصميم، وكيف تنتقل البيانات، وما كان صعبًا، وما سأضيفه لاحقًا).
2. بعد كل إجابة، أعطني نصيحة قصيرة واحدة لأجعل إجابتي أوضح.
3. في النهاية، ساعدني على كتابة عرض تقديمي مدته 60 ثانية لـ ${getIdea(d)?.appName || "تطبيقي"}.`);
}

/** README.md داخل حزمة مشروع Codex (ملف ZIP). */
export function packageReadme(d: AbpData, files: { designs: string[] }): string {
  return tidy(`# ${appName(d)} — حزمة مشروع Codex

أنشأها App Studio (ABP — ابنِ تطبيقك الخاص) من قراراتك المحفوظة.

## ماذا يوجد بداخلها
- design/PROJECT_BLUEPRINT.md — كل ما قرّرته (الفكرة، والصفحات، والتخطيطات، والألوان، وقاعدة البيانات، والـ API، والحالة).
- design/project-blueprint.json — المخطّط نفسه كبيانات منظّمة.
- design/prompts/ — طلبات Codex لكل ورشة (انسخها إلى Codex بالترتيب).
- design/schema.sql — الـ SQL المقترح لقاعدة بيانات Neon الخاصة بك.
${files.designs.length ? files.designs.map((f) => `- ${f} — تصميم واجهة معتمد`).join("\n") : "- (لا توجد صور تصميم معتمدة بعد)"}

## كيف تستخدمها
1. فُكّ ضغط هذه الحزمة داخل المجلد الرئيسي لمشروع تطبيقك أنت (حتى يظهر لديك مجلد design/).
2. افتح المشروع في VS Code وافتح Codex.
3. الصق الطلب الخاص بالورشة التي أنت فيها (ابدأ بـ design/prompts/01-frontend.md).
4. لا تضع كلمات المرور أو روابط الاتصال (connection strings) في هذا المجلد أبدًا — مكانها فقط في .env.local وفي Vercel.`);
}
