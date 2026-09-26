/**
 * الحصة الثانية — حوّل المشروع إلى تطبيق Full-Stack.
 * Arabic versions of prompts S2-A … S2-D.
 */
import { val, type ProjectData } from "@/lib/project-data";
import { bankingProblem, features, numberedFeatures, projectContext, projectName, tidy, v } from "./common";

/** S2-A — مراجعة جزأي قاعدة البيانات والـ API (محادثة ChatGPT جديدة). */
export function promptS2A(d: ProjectData): string {
  return tidy(`نبدأ الآن مرحلة الـ Backend / Full-Stack في مشروعي لتحدي QIIB للذكاء الاصطناعي المصرفي.

هذا سياق المشروع النهائي:

المشروع:
${projectName(d)}

المشكلة:
${bankingProblem(d)}

الحل:
${v(d, "solution")}

الخصائص:
${numberedFeatures(d)}

خطة المشروع:
${v(d, "projectPlan")}

تم بناء الـ Frontend بالفعل.

راجع فقط جزأي قاعدة البيانات والـ API من هذه الخطة.

النهج التقني في الدورة بسيط عن قصد:

Frontend:
React / Next.js

Backend/API:
Next.js Route Handlers

Database:
Neon PostgreSQL

الهدف ليس إدخال بنية Backend متقدمة.

ساعدني في التحقق من:

1. جداول قاعدة البيانات الضرورية فعلًا.
2. أهم الحقول في كل جدول.
3. مسارات الـ API الضرورية فعلًا.
4. كيف تستخدم كل خاصية من خصائصي الثلاث الـ APIs وقاعدة البيانات.
5. هل يمكن تبسيط أي شيء في خطة الـ Backend الأصلية.

لا تُضِف Prisma.
لا تُضِف Supabase.
لا تُضِف FastAPI.
لا تُضِف تسجيل دخول غير ضروري.
لا تُدخل تقنيات إضافية.

ناقش معي أي تغييرات محتملة قبل اعتمادها.`);
}

/** S2-B — خطة الـ Backend النهائية (نفس المحادثة). */
export function promptS2B(): string {
  return `بناءً على خطة الـ Backend التي اتفقنا عليها، أخرج الهيكل النهائي.

استخدم هذا الهيكل تمامًا (أبقِ الكلمات Method و Route بالإنجليزية):

# خطة الـ Backend النهائية

## قاعدة البيانات

### الجدول 1
الاسم:
الغرض:
الحقول:

كرّر حسب الحاجة.

## الـ APIs

لكل API:

Method:
Route:
الغرض:
المدخلات:
المخرجات:
الجدول المستخدم:

## تدفق البيانات لكل خاصية

### الخاصية 1
الخاصية:
الإجراء في الـ Frontend:
الـ API:
العملية في قاعدة البيانات:
النتيجة المُرجَعة:
ما يراه المستخدم:

### الخاصية 2
الخاصية:
الإجراء في الـ Frontend:
الـ API:
العملية في قاعدة البيانات:
النتيجة المُرجَعة:
ما يراه المستخدم:

### الخاصية 3
الخاصية:
الإجراء في الـ Frontend:
الـ API:
العملية في قاعدة البيانات:
النتيجة المُرجَعة:
ما يراه المستخدم:

## ترتيب التنفيذ
1.
2.
3.
...

اجعل كل شيء بسيطًا قدر الإمكان.

استخدم:
Next.js Route Handlers
Neon PostgreSQL

لا تكتب أي كود الآن.`;
}

/** S2-C — Codex: تنفيذ قاعدة البيانات والـ APIs. */
export function promptS2C(d: ProjectData): string {
  return tidy(`أنت تنفّذ وظائف الـ Backend / Full-Stack في تطبيقي المصرفي الموجود.

أولًا:
- افحص المستودع (repository)؛
- اقرأ AGENTS.md إن وُجد؛
- اقرأ PROGRESS.md إن وُجد؛
- افحص الـ Frontend الحالي العامل؛
- حافظ على الواجهة الحالية.

سياق المشروع

${projectContext(d)}

خطة المشروع النهائية

${v(d, "projectPlan")}

خطة الـ Backend النهائية

${v(d, "backendPlan")}

القواعد التقنية

استخدم:
- مشروع Next.js الموجود
- React للـ Frontend
- Next.js Route Handlers
- Neon PostgreSQL
- DATABASE_URL من متغيرات البيئة (environment variables)

لا تُضِف:
- Prisma
- Supabase
- FastAPI
- Backend ثانيًا منفصلًا
- حزمًا غير ضرورية

أنشئ أو أعد استخدام ملف بسيط للاتصال بقاعدة البيانات مثل:

lib/db.ts

استخدم أبسط تنفيذ صحيح لـ SQL/قاعدة البيانات.

مهمتك

1. اربط التطبيق بـ Neon PostgreSQL.
2. أنشئ بنية قاعدة البيانات المطلوبة.
3. نفّذ مسارات الـ API المطلوبة.
4. اربط الـ Frontend الحالي بالـ APIs.
5. استبدل الحفظ التجريبي بحفظ حقيقي حيث يلزم.
6. لا تُعِد تصميم الواجهة.
7. حافظ على الوظائف الموجودة في المشروع.
8. تعامل مع الأخطاء المتوقعة الأساسية بشكل لائق.
9. حدّث PROGRESS.md.

مهم:
اجعل خاصية واحدة تعمل بالكامل من البداية للنهاية أولًا، قبل محاولة تنفيذ بقية الخصائص.

تدفق البيانات المستهدف:

Frontend
← API
← Database
← رد الـ API
← العرض في الـ Frontend

شغّل التطبيق واختبره.

لا تقل إن العمل اكتمل قبل أن يعمل تدفق بيانات كامل من البداية للنهاية.`);
}

/** Returns the completed feature and the remaining ones, based on step S2.4. */
export function featureSplit(d: ProjectData): { completed: string; remaining: string[] } {
  const all = features(d);
  const idx = Number(val(d, "firstFeature")) - 1;
  if (idx < 0 || idx > 2) return { completed: "(اختر الخاصية التي أكملتها أولًا في الخطوة 4)", remaining: all };
  return { completed: all[idx], remaining: all.filter((_, i) => i !== idx) };
}

/** S2-D — Codex: إكمال الخصائص الأساسية المتبقية. */
export function promptS2D(d: ProjectData): string {
  const { completed, remaining } = featureSplit(d);
  return tidy(`أصبح أول تدفق بيانات كامل في تطبيقي يعمل الآن.

المشروع:
${projectName(d)}

الخاصية المكتملة:
${completed}

الخصائص الأساسية المتبقية:
${remaining.map((f) => `- ${f}`).join("\n")}

راجع التنفيذ الحالي قبل تعديل أي شيء.

نفّذ الخصائص الأساسية المتبقية باستخدام البنية الحالية.

القواعد:

- حافظ على الخاصية التي تعمل؛
- حافظ على الواجهة الحالية؛
- أعد استخدام اتصال قاعدة البيانات الموجود؛
- أعد استخدام نمط الـ API المعتمد مسبقًا؛
- لا تُعِد تصميم صفحات غير مرتبطة؛
- لا تُضِف خصائص منتج إضافية؛
- اختبر كل خاصية بعد تنفيذها؛
- تأكّد من أن البيانات تبقى محفوظة؛
- أصلح أخطاء التشغيل والأنواع (runtime/type errors)؛
- حدّث PROGRESS.md.

بعد التنفيذ، تحقّق من الخصائص الرئيسية الثلاث كلها.`);
}
