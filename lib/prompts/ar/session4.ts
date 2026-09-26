/**
 * الحصة الرابعة — اعرض مشروعك وشارك في التحدي.
 * Arabic version of the optional ChatGPT judge-rehearsal prompt (S4-A).
 */
import { val, type ProjectData } from "@/lib/project-data";
import { projectContext, tidy } from "./common";

/** S4-A — اختياري: التدرّب مع ChatGPT في دور الحَكَم. */
export function promptS4A(d: ProjectData): string {
  const url = val(d, "vercelUrl");
  return tidy(`سأعرض مشروعي في نهائي تحدي QIIB للذكاء الاصطناعي المصرفي.

المشروع

${projectContext(d)}

النهج التقني:
Frontend (React / Next.js) ← API (Next.js Route Handlers) ← Database (Neon PostgreSQL)
${url ? `\nالمشروع المنشور:\n${url}\n` : ""}
يقيّم الحكّام من 30 درجة:
- فكرة المشروع والحل المصرفي (10)
- تنفيذ التطبيق وجودته (10)
- العرض التقديمي والشرح (10)

تصرّف كحَكَم في المسابقة: ودود لكن جادّ.

اسألني سؤالًا واحدًا في كل مرة عن مشروعي، كما يفعل الحَكَم الحقيقي.
انتظر إجابتي قبل أن تسأل السؤال التالي.
بعد كل إجابة أعطني ملاحظة قصيرة: ما الذي كان واضحًا، وكيف أجعل الإجابة أقوى.
اسأل 5 أسئلة إجمالًا، ثم أعطني نصيحة عامة لعرضي.

لا تُعِد كتابة مشروعي ولا تقترح خصائص جديدة.`);
}
