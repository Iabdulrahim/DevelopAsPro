/**
 * ورشة ABP الثانية — ابنِ واجهة تطبيقك. الطلبات ABP-2A (واجهة Codex) و ABP-2B (إصلاحات Codex).
 * Arabic versions of lib/prompts/en/abp2.ts (same purpose and output structure).
 */
import { abpText, getLayouts, getPages, type AbpData } from "@/lib/abp/data";
import { appName, componentName, ideaContext, layoutName, pageRoutes, pagesContext, themeContext, tidy } from "./abp-common";

/** ABP-2A — Codex: بناء الواجهة الأمامية من المخطّط والتصاميم المعتمدة. */
export function promptA2A(d: AbpData): string {
  const routes = pageRoutes(d);
  const pages = getPages(d);
  const layouts = getLayouts(d);
  const components = [...new Set(pages.flatMap((p) => layouts[p.id]?.components ?? []))].map(componentName);
  const notes = abpText(d, "designNotes");
  return tidy(`أنت تساعد متعلّمًا (عمره بين 13 و16 سنة) على بناء الواجهة الأمامية (FRONTEND) لتطبيق الويب الخاص به، "${appName(d)}"، ضمن دورة ABP.
اعمل في هذا المستودع (repository) — وهو تطبيق Next.js الخاص بالطالب.

قبل أن تبدأ
1. افحص المستودع واقرأ AGENTS.md / README.md إن وُجدا. حافظ على الإعداد الحالي.
2. إذا كان المجلد design/ موجودًا، فاقرأ design/PROJECT_BLUEPRINT.md وانظر إلى كل صورة داخل design/ — هذه هي تصاميم الواجهة المعتمدة من الطالب.

التطبيق
${ideaContext(d)}

الصفحات المطلوب بناؤها (هذه الصفحات فقط — بدون صفحات أخرى)
${pagesContext(d, { routes: true, designs: true })}

التصميم البصري
${themeContext(d)}
- طابِق صور التصميم المعتمدة بأقرب شكل ممكن: التخطيط، والمسافات، والألوان، والخطوط، والزوايا، والبطاقات، والأزرار.
${notes ? `- ملاحظات التصميم من الطالب: ${notes}` : ""}

مهمتك
ابنِ الواجهة الأمامية فقط:
- Next.js App Router + React + TypeScript، باستخدام طريقة التنسيق الموجودة في المشروع (Tailwind CSS إذا كان مثبّتًا، وإلا CSS Modules).
- مسار (route) واحد لكل صفحة: ${routes.join(", ") || "/"}. وتخطيط مشترك (layout) حتى يظهر التنقّل في كل صفحة.
- مكوّنات قابلة لإعادة الاستخدام داخل مجلد components/${components.length ? ` (مثلًا: ${components.join("، ")})` : ""}، تُستخدم في كل صفحة بدل النسخ واللصق.
- بيانات تجريبية مؤقتة (SAMPLE DATA) في ملف واحد (مثلًا lib/sample-data.ts) حتى تبدو الصفحات حقيقية. وضّح بشكل صريح أنها بيانات تجريبية — في الورشتين 3–4 ستُستبدل بقاعدة بيانات حقيقية.
- يجب أن تتفاعل الأزرار والنماذج (مثلًا إضافة عنصر إلى القائمة التجريبية في الذاكرة أو عرض رسالة).
- متجاوبة: يجب أن تعمل على الهاتف.
- سهلة الوصول (Accessible): عناصر <button> حقيقية، وتسميات (labels) لحقول الإدخال، وتباين ألوان جيد، ونص بديل (alt) للصور.

لا تفعل
- لا تُضِف قاعدة بيانات أو API routes أو تسجيل دخول أو مدفوعات أو أي خصائص غير مذكورة؛
- لا تُضِف صفحات غير مذكورة؛
- لا تُضِف مكتبات كبيرة جديدة بدون سبب واضح.

عندما تنتهي
- شغّل التطبيق (npm run dev) وأصلح أي أخطاء؛ وشغّل npm run build إن استطعت.
- اذكر الملفات التي أنشأتها واشرح البنية بكلمات بسيطة.
- أخبرني بتفاصيل التصاميم التي لم تستطع مطابقتها تمامًا.`);
}

/** ABP-2B — Codex: إصلاح الاختلافات بين الواجهة الأمامية والتصاميم المعتمدة. */
export function promptA2B(d: AbpData): string {
  return tidy(`قارنتُ تطبيقي "${appName(d)}" بتصاميم الواجهة المعتمدة (في المجلد design/ إن وُجد). أصلح هذه النقاط من فضلك:

${abpText(d, "frontendIssues") || "(اكتب الاختلافات في App Studio أولًا)"}

التصميم الذي أريده
${themeContext(d)}

الصفحات
${getPages(d)
  .map((p, i) => {
    const layout = getLayouts(d)[p.id]?.layout;
    return `${i + 1}. ${p.name}${layout ? ` — ${layoutName(layout)}` : ""}`;
  })
  .join("\n")}

القواعد
- أصلح النقاط المذكورة أعلاه فقط. لا تُضِف خصائص أو صفحات جديدة.
- استمر في استخدام المكوّنات المشتركة — أصلح المكوّن مرة واحدة بدل إصلاح كل صفحة على حدة.
- حافظ على أن تكون الواجهة متجاوبة وسهلة الوصول.
- شغّل التطبيق بعد ذلك وتأكّد أن شيئًا آخر لم يتعطّل.
- اشرح كل تغيير في جملة واحدة بسيطة.`);
}
