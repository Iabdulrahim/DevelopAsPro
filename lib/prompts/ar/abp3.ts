/**
 * ورشة ABP الثالثة — صمّم قاعدة بياناتك واربطها. الطلبات ABP-3A (ChatGPT) و ABP-3B (Codex).
 * Arabic versions of lib/prompts/en/abp3.ts (same purpose and output structure).
 * Table/field names stay lowercase English snake_case.
 */
import { abpText, getPages, type AbpData } from "@/lib/abp/data";
import { appName, ideaContext, schemaContext, schemaSql, STUDENT_NOTE, tidy } from "./abp-common";

/** ABP-3A — ChatGPT: تحديد البيانات التي يجب أن يتذكّرها التطبيق. */
export function promptA3A(d: AbpData): string {
  const pages = getPages(d);
  return tidy(`${STUDENT_NOTE}

أخطّط الآن لقاعدة البيانات (DATABASE) الخاصة بتطبيقي. ساعدني على معرفة البيانات التي يحتاجها — بدون تعقيد.

تطبيقي
${ideaContext(d)}

الصفحات
${pages.length ? pages.map((p, i) => `${i + 1}. ${p.name} — ${p.purpose}`).join("\n") : "(لم تُخطَّط بعد)"}

أفكاري الأولى
- المعلومات التي يجب أن يتذكّرها التطبيق: ${abpText(d, "dataRemember") || "(لست متأكدًا بعد)"}
- السجلات التي ينشئها المستخدمون: ${abpText(d, "dataRecords") || "(لست متأكدًا بعد)"}
- ما يجب أن يبقى موجودًا بعد تحديث الصفحة: ${abpText(d, "dataPersist") || "(لست متأكدًا بعد)"}

من فضلك:
1. اشرح في 2–3 جمل بسيطة ما هو الجدول (table) والحقل (field) والمفتاح الأساسي (primary key)، مستخدمًا تطبيقي كمثال.
2. اقترح أصغر مجموعة من الجداول يحتاجها تطبيقي (عادةً 1–3)، لكل جدول حقوله ونوع بسيط لكل حقل (نص، عدد صحيح، عدد عشري، نعم/لا، تاريخ ووقت، ID).
3. حدّد المفتاح الأساسي لكل جدول (عادةً "id") وأي علاقة واحد إلى متعدد (one-to-many) بين الجداول (مثلًا: قائمة واحدة لديها عدة مهام ← tasks.list_id).
4. استخدم أسماء إنجليزية بأحرف صغيرة بصيغة lowercase_snake_case للجداول والحقول (مثل tasks و due_date)، حتى لو كنا نتحدث بالعربية.
5. أخبرني بما لا يجب تخزينه الآن (أشياء تجعل المشروع كبيرًا جدًا).

لا تكتب أي كود. سأبني الجداول بنفسي في App Studio.`);
}

/** ABP-3B — Codex: إنشاء الجداول في Neon PostgreSQL وربط التطبيق. */
export function promptA3B(d: AbpData): string {
  return tidy(`أنت تساعد متعلّمًا على ربط تطبيقه "${appName(d)}" بقاعدة بيانات Neon PostgreSQL ضمن دورة ABP.
اعمل في هذا المستودع (repository) — وهو تطبيق Next.js الخاص بالطالب. افحصه أولًا وحافظ على عمل الواجهة الأمامية الحالية.

التطبيق
${ideaContext(d)}

خطة قاعدة البيانات (صمّمها الطالب)
${schemaContext(d)}

SQL المقترح
\`\`\`sql
${schemaSql(d)}
\`\`\`

مهمتك
1. أنشأ الطالب مشروع Neon ووضع رابط الاتصال (connection string) في .env.local باسم DATABASE_URL. لا تطبعه ولا تسجّله في السجلات (logs) ولا تضعه في commit أبدًا. تأكّد أن ملفات .env* موجودة في .gitignore، وأضِف ملف .env.example بقيمة مؤقتة (placeholder).
2. أضِف أداة مساعدة صغيرة واحدة لقاعدة البيانات (مثلًا lib/db.ts) تستخدم عميل PostgreSQL بسيطًا لـ Neon (مثل الحزمة "postgres" أو "@neondatabase/serverless"). استخدم الاستعلامات ذات المعاملات (parameterised queries) فقط — لا تبنِ SQL من مدخلات المستخدم بدمج النصوص أبدًا.
3. احفظ الـ SQL أعلاه في db/schema.sql (أصلح أي مشكلات واضحة واشرحها)، وأضِف سكربت (مثلًا "npm run db:setup") يشغّله على DATABASE_URL. اجعله آمنًا لإعادة التشغيل (CREATE TABLE IF NOT EXISTS).
4. شغّل السكربت حتى تُنشأ الجداول، ثم أدخِل صفًّا تجريبيًا واحدًا واقرأه مرة أخرى لإثبات أن الاتصال يعمل. وأرِني كيف أتحقّق من الجداول في لوحة تحكّم Neon (Neon console).
5. لا تغيّر الصفحات الآن ولا تبنِ API routes الآن — هذا في الورشة 4.

القواعد
- التزم بالخطة: نفس الجداول ونفس الحقول. إذا كان لا بد من تغيير شيء، فاشرح السبب بكلمات بسيطة.
- بدون ORM (بدون Prisma)، وبدون Supabase، وبدون خادم Backend إضافي.
- اشرح ما فعلته في خطوات قصيرة يستطيع المبتدئ اتباعها.`);
}
