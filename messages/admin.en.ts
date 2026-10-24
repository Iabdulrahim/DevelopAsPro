/**
 * English text for the admin interface. messages/admin.ar.ts must provide the same keys
 * (enforced by the AdminMessages type).
 */
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export const admin = {
  title: "Admin dashboard",
  intro: "Manage courses, student accounts and progress for App Studio.",
  badge: "Admin",
  nav: { overview: "Overview", students: "Students" },

  stats: {
    totalStudents: "Student accounts",
    activeStudents: "Active accounts",
    enrolled: "Enrolled students",
    submitted: "Projects submitted",
  },

  courseCard: {
    students: (n: number) => plural(n, "student", "students"),
    started: (n: number) => `${n} started`,
    submitted: (n: number) => `${n} submitted`,
    avgProgress: "Average progress",
    manage: "Manage course",
    content: "View course content",
  },

  course: {
    back: "Admin dashboard",
    studentsTitle: "Enrolled students",
    studentsCount: (n: number) => plural(n, "student", "students"),
    none: "No students are enrolled in this course yet. Use “Add Students” to create their accounts.",
    addStudents: "Add Students",
    closeAdd: "Close",
    assignTitle: "Add an existing student",
    assignHint: "Already has an account (for example in another course)? Enrol them by username — no second account needed.",
    assignLabel: "Username",
    assignButton: "Enrol student",
    assigning: "Enrolling…",
    assigned: (username: string, course: string) => `${username} is now enrolled in ${course}.`,
    removedTitle: "Removed from this course",
    removedHint: "Their saved project is kept and comes back if you enrol them again.",
    columns: { student: "Student", progress: "Progress", current: "Current step", updated: "Last saved", status: "Status" },
    notStarted: "Not started",
    allDone: "All steps done",
    never: "—",
    accountInactive: "Account deactivated",
    submitted: "Submitted",
    view: "View",
  },

  bulk: {
    title: (course: string) => `Add students to ${course}`,
    intro:
      "Each filled row creates one student account and enrols it in this course. Empty rows are ignored. Write the passwords down to share with your students — they are stored securely and can't be shown again.",
    username: "Username",
    password: "Password",
    displayName: "Full name (optional)",
    rules: "Usernames: 3–40 characters (a–z, 0–9, dot, dash, underscore). Passwords: at least 6 characters.",
    row: (n: number) => `Row ${n}`,
    addRow: "Add Row",
    removeRow: "Remove Row",
    create: "Create Accounts",
    creating: "Creating accounts…",
    created: (n: number, course: string) => `${plural(n, "account", "accounts")} created and enrolled in ${course}.`,
    nothing: "Fill in at least one row (username and password).",
    fixErrors: "Nothing was created yet. Please fix the rows marked below and try again.",
    tooMany: (max: number) => `You can create up to ${max} accounts at once.`,
    raceExists: "One of these usernames was just created by someone else. Nothing was created — please check the usernames and try again.",
    errors: {
      usernameMissing: "Enter a username.",
      usernameInvalid: "Use 3–40 characters: a–z, 0–9, dot, dash or underscore.",
      passwordMissing: "Enter a password.",
      passwordShort: "The password must have at least 6 characters.",
      passwordLong: "The password is too long (200 characters max).",
      displayNameLong: "The name is too long (80 characters max).",
      duplicateInBatch: "This username appears twice in this form.",
      exists: "This username already exists. Use “Add an existing student” to enrol them.",
    },
  },

  students: {
    title: "Students",
    intro: "All student accounts, with the courses they are enrolled in.",
    search: "Search by username or name",
    searchButton: "Search",
    none: "No students found.",
    columns: { student: "Student", courses: "Courses", status: "Status", created: "Created" },
    noCourses: "No course",
    view: "Manage",
  },

  student: {
    back: "All students",
    created: (date: string) => `Account created ${date}`,
    coursesTitle: "Courses",
    enrolled: "Enrolled",
    removed: "Removed — project kept",
    notEnrolled: "Not enrolled",
    enrol: "Enrol",
    enrolAgain: "Enrol again",
    remove: "Remove from course",
    confirmRemove: (course: string) =>
      `Remove this student from ${course}? They will no longer see the course. Their saved project stays in the database and returns if you enrol them again.`,
    enrolledIn: (course: string) => `Enrolled in ${course}.`,
    removedFrom: (course: string) => `Removed from ${course}. The project data was kept.`,
    progressTitle: "Progress",
    noProject: "Not started yet",
    current: (step: string) => `Current step: ${step}`,
    steps: (done: number, total: number) => `${done} of ${total} steps`,
    submittedOn: (date: string) => `Submitted ${date}`,
    notSubmitted: "Not submitted yet",
    liveUrl: "Live app:",
    lastSaved: (date: string) => `Last saved ${date}`,
    designs: "UI designs",
    designApproved: "Approved",
    designUploaded: "Uploaded, not approved yet",
    password: {
      title: "Reset password",
      hint: "Set a new password and give it to the student. Current passwords are never shown. The student is signed out of every device.",
      label: "New password",
      repeat: "Repeat new password",
      submit: "Set new password",
      saving: "Saving…",
      mismatch: "The two passwords don't match.",
      done: "Password updated. The student must use the new password from now on.",
    },
    account: {
      title: "Account status",
      active: "Active — the student can log in.",
      inactive: "Deactivated — the student cannot log in. Their work is kept.",
      deactivate: "Deactivate account",
      activate: "Activate account",
      confirmDeactivate: "Deactivate this account? The student is signed out and can't log in until you activate it again. Nothing is deleted.",
      deactivated: "Account deactivated.",
      activated: "Account activated.",
    },
  },

  content: {
    title: (course: string) => `${course} — course content`,
    intro: "Read-only overview of what students work through. Student data is not shown here.",
    steps: (n: number) => plural(n, "step", "steps"),
    output: "Output:",
  },

  status: { active: "Active", inactive: "Deactivated" },

  errors: {
    forbidden: "Only administrators can do this.",
    unknownCourse: "Unknown course.",
    notFound: "Student not found.",
    userNotFound: (username: string) => `There is no student account with the username “${username}”.`,
    alreadyEnrolled: (username: string) => `${username} is already enrolled in this course.`,
    server: "Something went wrong. Please try again.",
  },
};

export type AdminMessages = typeof admin;
