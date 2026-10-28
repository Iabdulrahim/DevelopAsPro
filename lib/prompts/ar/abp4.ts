/**
 * ورشة ABP الرابعة — اجعل تطبيقك يعمل. الطلبات ABP-4P (تخطيط مسارات الـ API، ChatGPT) و ABP-4A (API routes)
 * و ABP-4B (ربط الصفحات) و ABP-4C (الخاصية الرئيسية).
 * Arabic versions of lib/prompts/en/abp4.ts (same purpose and output structure).
 */
import { API_JSON_TEMPLATE, API_LIMITS, API_METHODS, METHOD_EMOJI, type ApiMethod } from "@/lib/abp/api-plan";
import { abpText, appFeatures, getSchema, type AbpData } from "@/lib/abp/data";
import { apiContext, appName, ideaContext, pageRoutes, pagesContext, schemaContext, STUDENT_NOTE, tidy } from "./abp-common";
import { abp as t } from "@/messages/abp.ar";

/** الخاصية الرئيسية المختارة في الخطوة 4.4 (أو نص مؤقت). */
export function coreFeatureName(d: AbpData): string {
  const n = Number(abpText(d, "coreFeature"));
  return appFeatures(d)[n - 1] ?? "(اختر خاصيتك الرئيسية في الخطوة 4.4)";
}

/** بداية مشتركة لـ ABP-4P و ABP-4J: التطبيق وصفحاته وقاعدة بياناته، والمهمة. */
function routesContext(d: AbpData): string {
  return `${STUDENT_NOTE}

أخطّط الآن لمسارات الـ API (API routes) في تطبيقي "${appName(d)}". التطبيق مبني بـ Next.js وقاعدة بيانات PostgreSQL.

تطبيقي
${ideaContext(d)}

الصفحات
${pagesContext(d)}

قاعدة بياناتي (خُطِّطت بالفعل)
${schemaContext(d)}

مهمتك
اقترح أصغر مجموعة من مسارات الـ API تحتاجها خصائصي الرئيسية (عادةً من 3 إلى 8). كل مسار يقوم بمهمة واحدة.`;
}

/** ABP-4J — ChatGPT (مساعدة طارئة في الخطوة 4.2): نفس المسارات ككائن JSON صارم، يُستورد إلى بطاقات المسارات. */
export function promptA4J(d: AbpData): string {
  const tables = (getSchema(d)?.tables ?? []).map((x) => x.name).filter(Boolean);
  return tidy(`${routesContext(d)}

أجب بكائن JSON واحد فقط (ONLY one JSON object).
ضع الـ JSON داخل كتلة كود واحدة تبدأ بـ \`\`\`json وتنتهي بـ \`\`\`، حتى أضغط زر «Copy code» (نسخ الكود) في كتلة الكود وأنسخ الـ JSON فقط.
لا تكتب أي شيء خارج كتلة الكود — لا نص قبلها ولا بعدها.
داخل كتلة الكود: JSON عادي فقط — بدون Markdown، وعلامات تنصيص مزدوجة عادية (") فقط (وليس “ ” أو « »)، وبدون تعليقات، وبدون فواصل زائدة في النهاية.
استخدم هذه المفاتيح (keys) تمامًا. ضع كائنًا واحدًا لكل مسار داخل "endpoints":

${API_JSON_TEMPLATE}

مهم جدًا بخصوص اللغة:
- أبقِ أسماء المفاتيح بالإنجليزية تمامًا كما في الهيكل أعلاه، ولا تترجمها أبدًا ("endpoints" و "method" و "route" و "table" و "purpose" و "inputs" و "outputs" تبقى كما هي).
- قيم "method" و "route" و "table" تبقى بالإنجليزية دائمًا. القيم الأخرى فقط ("purpose" و "inputs" و "outputs") يمكن أن تُكتب بالعربية.

القواعد:
- "method": واحدة فقط من: ${API_METHODS.join("، ")}. GET لقراءة البيانات، POST للإنشاء، PUT لتعديل عنصر واحد، DELETE لحذف عنصر واحد.
- "route": يبدأ بـ /api/، بأحرف إنجليزية صغيرة، وبدون مسافات. لعنصر واحد استخدم [id]، مثل /api/tasks/[id]. لا تضع الطريقة (method) داخل المسار.
- "table": الاسم الدقيق للجدول الذي يعمل عليه المسار — واحد من: ${tables.length ? tables.join(", ") : "(جداولي)"}. استخدم "" إذا لم يستخدم أي جدول.
- "purpose": ماذا يفعل المسار، في جملة قصيرة واحدة.
- "inputs": ما ترسله الصفحة، مثل { title, due_date } أو "id (في المسار)". استخدم "—" إذا لم ترسل شيئًا.
- "outputs": ما يعود، مثل tasks[] أو "المهمة الجديدة".
- لا تكرّر نفس الطريقة مع نفس المسار. ${API_LIMITS.max} مسارًا كحدّ أقصى.
- استخدم قيمًا نصية عادية (بدون Markdown). لا تُضِف أي مفاتيح أخرى.`);
}

/** ABP-4P — ChatGPT: اقتراح مسارات الـ API كبطاقات مسارات (بنفس حقول البطاقات في الخطوة 4.2). */
export function promptA4P(d: AbpData): string {
  const tables = (getSchema(d)?.tables ?? []).map((x) => x.name).filter(Boolean);
  const l = t.api;
  const example = tables[0] || "tasks";
  return tidy(`${routesContext(d)}

اعرض كل مسار في بطاقة خاصة به: جدول Markdown صغير من عمودين، تمامًا مثل هذا المثال (نفس العناوين ونفس الترتيب):

${routeCard(1, "GET", `/api/${example}`, example, l)}

القواعد:
- ${l.method}: واحدة فقط من: ${API_METHODS.map((m) => `${METHOD_EMOJI[m]} ${m}`).join("، ")}. GET لقراءة البيانات، POST للإنشاء، PUT لتعديل عنصر واحد، DELETE لحذف عنصر واحد. ضع الدائرة الملوّنة قبل الطريقة، في عنوان البطاقة وفي سطر «${l.method}».
- ${l.route}: يبدأ بـ /api/، بأحرف إنجليزية صغيرة، وبدون مسافات. لعنصر واحد استخدم [id]، مثل /api/${example}/[id]. اكتبه ككود (بين علامتَي \`).
- ${l.table}: الاسم الدقيق للجدول الذي يعمل عليه المسار — واحد من: ${tables.length ? tables.join(", ") : "(جداولي)"}. اكتب «—» إذا لم يستخدم أي جدول.
- ${l.purpose}: جملة قصيرة واحدة.
- ${l.inputs}: مثل { title, due_date } أو «id (في المسار)». اكتب «—» إذا لم ترسل الصفحة شيئًا.
- ${l.outputs}: مثل ${example}[] أو «العنصر الجديد».
- رقّم البطاقات (${l.endpointN(1)}، ${l.endpointN(2)}، …). لا تكرّر نفس الطريقة مع نفس المسار. ${API_LIMITS.max} مسارًا كحدّ أقصى.
- الطريقة والمسار واسم الجدول تبقى بالإنجليزية دائمًا؛ باقي القيم بالعربية.
- لا تستخدم الرمز «|» داخل أي خانة.
- قبل البطاقات اكتب جملة واحدة قصيرة فقط. وبعد البطاقات لا تكتب أي شيء آخر.
- إذا طلبت تعديلات، اعرض كل البطاقات من جديد بنفس الشكل.`);
}

/** بطاقة مسار واحدة كجدول Markdown من عمودين (سطر العنوان = رقم المسار والطريقة والمسار). */
function routeCard(n: number, method: ApiMethod, route: string, table: string, l: typeof t.api): string {
  const e = METHOD_EMOJI[method];
  return `| ${l.endpointN(n)} | ${e} \`${method}\` \`${route}\` |
|---|---|
| **${l.method}** | ${e} ${method} |
| **${l.route}** | \`${route}\` |
| **${l.table}** | ${table} |
| **${l.purpose}** | (جملة قصيرة واحدة) |
| **${l.inputs}** | — |
| **${l.outputs}** | ${table}[] |`;
}

/** ABP-4A — Codex: Next.js Route Handlers واستعلامات قاعدة البيانات لخطة الـ API. */
export function promptA4A(d: AbpData): string {
  return tidy(`أنت تساعد متعلّمًا على بناء الـ BACKEND لتطبيقه "${appName(d)}" ضمن دورة ABP.
اعمل في هذا المستودع (repository). افحصه أولًا: الواجهة الأمامية موجودة بالفعل، و lib/db.ts (أو ملف مشابه) يتصل بالفعل بـ Neon PostgreSQL.

التطبيق
${ideaContext(d)}

قاعدة البيانات (أُنشئت بالفعل)
${schemaContext(d)}

خطة الـ API (صمّمها الطالب)
${apiContext(d)}

مهمتك
نفّذ كل مسار في خطة الـ API باستخدام Next.js Route Handlers (app/api/.../route.ts):
- استخدم أداة قاعدة البيانات المساعدة الموجودة واستعلامات SQL ذات المعاملات (parameterised) فقط.
- تحقّق من مدخلات كل طلب POST / PUT (الحقول المطلوبة، والأنواع، والطول). أرجِع 400 مع رسالة قصيرة وودّية عندما تكون المدخلات خاطئة.
- أرجِع 404 عندما لا يكون العنصر موجودًا، و 500 مع رسالة ودّية إذا فشل شيء غير متوقّع (سجّل الخطأ الحقيقي على الخادم فقط).
- أرجِع JSON. اجعل كل مسار صغيرًا وسهل القراءة.
- لا تُضِف تسجيل دخول (authentication) أو ORM أو Backend آخر. ولا تغيّر الصفحات الآن.

عندما تنتهي
- اختبر كل مسار (مثلًا بالمتصفح لطلبات GET، وبـ fetch صغير أو curl للباقي) وأرِني النتائج.
- اشرح بكلمات بسيطة ماذا يفعل كل مسار.`);
}

/** ABP-4B — Codex: ربط الصفحات بالـ API بدل البيانات التجريبية. */
export function promptA4B(d: AbpData): string {
  return tidy(`الآن اربط صفحات تطبيقي "${appName(d)}" بمسارات الـ API، حتى يستخدم التطبيق قاعدة البيانات الحقيقية بدل البيانات التجريبية.

الصفحات
${pagesContext(d, { routes: true })}

مسارات الـ API
${apiContext(d)}

مهمتك
- استبدل البيانات التجريبية بطلبات إلى مسارات الـ API (fetch). حمّل البيانات عند فتح الصفحة، وحدّث القائمة بعد الإضافة أو التعديل أو الحذف.
- اعرض حالة تحميل (loading) أثناء تحميل البيانات، ورسالة واضحة وودّية عندما يفشل الطلب.
- عطّل الزر أثناء تنفيذ طلبه حتى لا يُرسَل مرتين.
- حافظ على التصميم كما هو تمامًا. احذف ملف البيانات التجريبية فقط عندما لا يستخدمه أي شيء.
- المسارات في التطبيق: ${pageRoutes(d).join(", ") || "/"}.

عندما تنتهي
- شغّل التطبيق، وأنشئ عنصرًا، وحدّث الصفحة، وتأكّد أنه ما زال موجودًا.
- أخبرني أي الخصائص تستخدم الآن بيانات حقيقية وما الذي ما زال ناقصًا.`);
}

/** ABP-4C — Codex: إكمال الخاصية الرئيسية من البداية إلى النهاية أولًا. */
export function promptA4C(d: AbpData): string {
  return tidy(`لنجعل خاصية واحدة في تطبيقي "${appName(d)}" تعمل بالكامل قبل أي شيء آخر.

الخاصية الرئيسية
${coreFeatureName(d)}

التطبيق
${ideaContext(d)}

مسارات الـ API المرتبطة
${apiContext(d)}

قاعدة البيانات
${schemaContext(d)}

اجعل هذه الخاصية تعمل من البداية إلى النهاية (end-to-end):
إجراء المستخدم في الصفحة ← مسار الـ API ← قاعدة البيانات ← استجابة الـ API ← الصفحة تعرض النتيجة ← البيانات ما زالت موجودة بعد تحديث الصفحة.

القواعد:
- ركّز على هذه الخاصية فقط. لا تبدأ بخصائص أخرى.
- أصلح أي شيء ناقص في الصفحة أو في مسار الـ API أو في الاستعلام.
- تعامل مع المدخلات الفارغة والأخطاء برسائل ودّية.
- اختبرها خطوة بخطوة وأخبرني بالضبط كيف أختبرها بنفسي.`);
}
