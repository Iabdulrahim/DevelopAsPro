/** Arabic text for the admin interface — same keys as messages/admin.en.ts (enforced by AdminMessages). */
import type { AdminMessages } from "./admin.en";

/** Arabic count forms: 1 (واحد), 2 (مثنى), 3–10 (جمع), 11–99 (مفرد منصوب), 100+ (مفرد مجرور). */
type CountForms = { one: string; two: string; few: string; many: string; hundred: string };

const count = (n: number, f: CountForms) => {
  if (n === 1) return f.one;
  if (n === 2) return f.two;
  const r = n % 100;
  if (r >= 3 && r <= 10) return `${n} ${f.few}`;
  if (r >= 11) return `${n} ${f.many}`;
  if (n === 0) return `${n} ${f.few}`;
  return `${n} ${f.hundred}`;
};

const STUDENTS: CountForms = { one: "طالب واحد", two: "طالبان", few: "طلاب", many: "طالبًا", hundred: "طالب" };
/** Genitive/accusative forms (after "تم إنشاء"). */
const ACCOUNTS_OBJ: CountForms = { one: "حساب واحد", two: "حسابين", few: "حسابات", many: "حسابًا", hundred: "حساب" };
const STEPS: CountForms = { one: "خطوة واحدة", two: "خطوتان", few: "خطوات", many: "خطوة", hundred: "خطوة" };
/** Noun only after an explicit number ("من 12 خطوة"). */
const stepNoun = (n: number) => {
  const r = n % 100;
  return r >= 3 && r <= 10 ? "خطوات" : "خطوة";
};

export const admin: AdminMessages = {
  title: "لوحة الإدارة",
  intro: "أدِر الدورات وحسابات الطلاب وتقدّمهم في App Studio.",
  badge: "الإدارة",
  nav: { overview: "نظرة عامة", students: "الطلاب" },

  stats: {
    totalStudents: "حسابات الطلاب",
    activeStudents: "الحسابات المفعّلة",
    enrolled: "الطلاب المسجّلون",
    submitted: "المشاريع المسلَّمة",
  },

  courseCard: {
    students: (n) => count(n, STUDENTS),
    started: (n) => `بدأ العمل: ${n}`,
    submitted: (n) => `سلّم المشروع: ${n}`,
    avgProgress: "متوسط التقدّم",
    manage: "إدارة الدورة",
    content: "عرض محتوى الدورة",
  },

  course: {
    back: "لوحة الإدارة",
    studentsTitle: "الطلاب المسجّلون",
    studentsCount: (n) => count(n, STUDENTS),
    none: "لا يوجد طلاب مسجّلون في هذه الدورة بعد. استخدم «إضافة طلاب» لإنشاء حساباتهم.",
    addStudents: "إضافة طلاب",
    closeAdd: "إغلاق",
    assignTitle: "إضافة طالب لديه حساب",
    assignHint: "هل لدى الطالب حساب بالفعل (مثلًا في دورة أخرى)؟ سجّله باسم المستخدم — لا حاجة إلى حساب ثانٍ.",
    assignLabel: "اسم المستخدم",
    assignButton: "تسجيل الطالب",
    assigning: "جارٍ التسجيل…",
    assigned: (username, course) => `تم تسجيل ${username} في ${course}.`,
    removedTitle: "أُزيلوا من هذه الدورة",
    removedHint: "مشروعهم المحفوظ باقٍ، ويعود إذا سجّلتهم مرة أخرى.",
    columns: { student: "الطالب", progress: "التقدّم", current: "الخطوة الحالية", updated: "آخر حفظ", status: "الحالة" },
    notStarted: "لم يبدأ",
    allDone: "اكتملت جميع الخطوات",
    never: "—",
    accountInactive: "الحساب معطّل",
    submitted: "تم التسليم",
    view: "عرض",
  },

  bulk: {
    title: (course) => `إضافة طلاب إلى ${course}`,
    intro:
      "كل صف مكتمل يُنشئ حساب طالب واحدًا ويسجّله في هذه الدورة. الصفوف الفارغة تُتجاهل. دوّن كلمات المرور لتعطيها لطلابك — فهي تُحفظ بشكل آمن ولا يمكن عرضها مرة أخرى.",
    username: "اسم المستخدم",
    password: "كلمة المرور",
    displayName: "الاسم الكامل (اختياري)",
    rules: "أسماء المستخدمين: من 3 إلى 40 حرفًا (a–z، 0–9، النقطة، الشرطة، الشرطة السفلية). كلمات المرور: 6 أحرف على الأقل.",
    row: (n) => `الصف ${n}`,
    addRow: "إضافة صف",
    removeRow: "حذف الصف",
    create: "إنشاء الحسابات",
    creating: "جارٍ إنشاء الحسابات…",
    created: (n, course) =>
      n === 1
        ? `تم إنشاء حساب واحد وتسجيله في ${course}.`
        : `تم إنشاء ${count(n, ACCOUNTS_OBJ)} وتسجيلها في ${course}.`,
    nothing: "املأ صفًا واحدًا على الأقل (اسم المستخدم وكلمة المرور).",
    fixErrors: "لم يُنشأ أي حساب بعد. الرجاء تصحيح الصفوف المحدّدة أدناه ثم المحاولة مرة أخرى.",
    tooMany: (max) => `يمكنك إنشاء ${count(max, ACCOUNTS_OBJ)} كحد أقصى في المرة الواحدة.`,
    raceExists: "أحد أسماء المستخدمين هذه أنشأه شخص آخر للتو. لم يُنشأ أي حساب — الرجاء التحقق من أسماء المستخدمين والمحاولة مرة أخرى.",
    errors: {
      usernameMissing: "أدخل اسم المستخدم.",
      usernameInvalid: "استخدم من 3 إلى 40 حرفًا: a–z، 0–9، النقطة، الشرطة أو الشرطة السفلية.",
      passwordMissing: "أدخل كلمة المرور.",
      passwordShort: "يجب أن تتكوّن كلمة المرور من 6 أحرف على الأقل.",
      passwordLong: "كلمة المرور طويلة جدًا (200 حرف كحد أقصى).",
      displayNameLong: "الاسم طويل جدًا (80 حرفًا كحد أقصى).",
      duplicateInBatch: "اسم المستخدم هذا مكرّر في هذا النموذج.",
      exists: "اسم المستخدم هذا موجود بالفعل. استخدم «إضافة طالب لديه حساب» لتسجيله.",
    },
  },

  students: {
    title: "الطلاب",
    intro: "جميع حسابات الطلاب، مع الدورات المسجّلين فيها.",
    search: "ابحث باسم المستخدم أو الاسم",
    searchButton: "بحث",
    none: "لم يُعثر على أي طالب.",
    columns: { student: "الطالب", courses: "الدورات", status: "الحالة", created: "تاريخ الإنشاء" },
    noCourses: "لا توجد دورة",
    view: "إدارة",
  },

  student: {
    back: "جميع الطلاب",
    created: (date) => `أُنشئ الحساب في ${date}`,
    coursesTitle: "الدورات",
    enrolled: "مسجّل",
    removed: "أُزيل — المشروع محفوظ",
    notEnrolled: "غير مسجّل",
    enrol: "تسجيل",
    enrolAgain: "إعادة التسجيل",
    remove: "إزالة من الدورة",
    confirmRemove: (course) =>
      `هل تريد إزالة هذا الطالب من ${course}؟ لن يرى الدورة بعد الآن. يبقى مشروعه المحفوظ في قاعدة البيانات ويعود إذا سجّلته مرة أخرى.`,
    enrolledIn: (course) => `تم التسجيل في ${course}.`,
    removedFrom: (course) => `تمت الإزالة من ${course}. بيانات المشروع محفوظة.`,
    progressTitle: "التقدّم",
    noProject: "لم يبدأ بعد",
    current: (step) => `الخطوة الحالية: ${step}`,
    steps: (done, total) => `${done} من ${total} ${stepNoun(total)}`,
    submittedOn: (date) => `تم التسليم في ${date}`,
    notSubmitted: "لم يُسلَّم بعد",
    liveUrl: "التطبيق المنشور:",
    lastSaved: (date) => `آخر حفظ ${date}`,
    designs: "تصاميم الواجهة (UI)",
    designApproved: "معتمد",
    designUploaded: "مرفوع، لم يُعتمد بعد",
    password: {
      title: "إعادة تعيين كلمة المرور",
      hint: "عيّن كلمة مرور جديدة وأعطها للطالب. لا تُعرض كلمات المرور الحالية أبدًا. سيُسجَّل خروج الطالب من جميع الأجهزة.",
      label: "كلمة المرور الجديدة",
      repeat: "أعد إدخال كلمة المرور الجديدة",
      submit: "تعيين كلمة المرور الجديدة",
      saving: "جارٍ الحفظ…",
      mismatch: "كلمتا المرور غير متطابقتين.",
      done: "تم تحديث كلمة المرور. يجب على الطالب استخدام كلمة المرور الجديدة من الآن فصاعدًا.",
    },
    account: {
      title: "حالة الحساب",
      active: "مفعّل — يستطيع الطالب تسجيل الدخول.",
      inactive: "معطّل — لا يستطيع الطالب تسجيل الدخول. عمله محفوظ.",
      deactivate: "تعطيل الحساب",
      activate: "تفعيل الحساب",
      confirmDeactivate: "هل تريد تعطيل هذا الحساب؟ سيُسجَّل خروج الطالب ولن يستطيع تسجيل الدخول حتى تفعّله مرة أخرى. لن يُحذف أي شيء.",
      deactivated: "تم تعطيل الحساب.",
      activated: "تم تفعيل الحساب.",
    },
  },

  content: {
    title: (course) => `${course} — محتوى الدورة`,
    intro: "نظرة عامة للقراءة فقط على ما يعمل عليه الطلاب. لا تظهر بيانات الطلاب هنا.",
    steps: (n) => count(n, STEPS),
    output: "المخرجات:",
  },

  status: { active: "مفعّل", inactive: "معطّل" },

  errors: {
    forbidden: "هذا الإجراء متاح للمسؤولين فقط.",
    unknownCourse: "دورة غير معروفة.",
    notFound: "لم يُعثر على الطالب.",
    userNotFound: (username) => `لا يوجد حساب طالب باسم المستخدم «${username}».`,
    alreadyEnrolled: (username) => `${username} مسجّل بالفعل في هذه الدورة.`,
    server: "حدث خطأ ما. الرجاء المحاولة مرة أخرى.",
  },
};
