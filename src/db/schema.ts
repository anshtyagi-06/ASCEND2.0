import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  real,
  serial,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

/* ------------------------------------------------------------------ */
/* Identity + security                                                 */
/* ------------------------------------------------------------------ */

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("sessions_user_idx").on(t.userId), uniqueIndex("sessions_token_idx").on(t.tokenHash)],
);

export const passwordResets = pgTable("password_resets", {
  id: serial("id").primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  tokenHash: text("token_hash").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  usedAt: timestamp("used_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const profiles = pgTable("profiles", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  fullName: text("full_name").notNull(),
  degree: text("degree").notNull(),
  branch: text("branch").notNull(),
  university: text("university").notNull(),
  semester: text("semester").notNull(),
  academicYear: text("academic_year").notNull(),
  primaryLanguage: text("primary_language").notNull(),
  secondaryLanguage: text("secondary_language").notNull(),
  targetExam: text("target_exam").notNull(),
  careerVision: text("career_vision").notNull(),
  careerInterests: jsonb("career_interests").$type<string[]>().default([]).notNull(),
  timezone: text("timezone").default("Asia/Kolkata").notNull(),
});

export const userSettings = pgTable("user_settings", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  soundEnabled: boolean("sound_enabled").default(false).notNull(),
  reducedMotion: boolean("reduced_motion").default(false).notNull(),
  notificationsEnabled: boolean("notifications_enabled").default(false).notNull(),
  introSeen: boolean("intro_seen").default(false).notNull(),
  pomodoroFocus: integer("pomodoro_focus").default(25).notNull(),
  pomodoroBreak: integer("pomodoro_break").default(5).notNull(),
  dailyStudyTargetMinutes: integer("daily_study_target_minutes").default(240).notNull(),
  dailyDsaTarget: integer("daily_dsa_target").default(2).notNull(),
  attendanceTarget: integer("attendance_target").default(75).notNull(),
  aiModel: text("ai_model").default("auto").notNull(),
  aiSendAcademics: boolean("ai_send_academics").default(true).notNull(),
  aiSendPrivate: boolean("ai_send_private").default(false).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

/* ------------------------------------------------------------------ */
/* Curriculum hierarchy: department → subject → unit → chapter → topic */
/* ------------------------------------------------------------------ */

export const departments = pgTable(
  "departments",
  {
    id: serial("id").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    key: text("key").notNull(),
    name: text("name").notNull(),
    description: text("description").default("").notNull(),
    accent: text("accent").default("#4285FF").notNull(),
    sortOrder: integer("sort_order").default(0).notNull(),
  },
  (t) => [uniqueIndex("departments_user_key_idx").on(t.userId, t.key)],
);

export const subjects = pgTable(
  "subjects",
  {
    id: serial("id").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    department: text("department").notNull(),
    name: text("name").notNull(),
    code: text("code").default("").notNull(),
    category: text("category").default("core").notNull(),
    credits: real("credits").default(0).notNull(),
    semester: text("semester").default("").notNull(),
    description: text("description").default("").notNull(),
    sortOrder: integer("sort_order").default(0).notNull(),
  },
  (t) => [index("subjects_user_dept_idx").on(t.userId, t.department)],
);

export const units = pgTable(
  "units",
  {
    id: serial("id").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    subjectId: integer("subject_id")
      .notNull()
      .references(() => subjects.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    sortOrder: integer("sort_order").default(0).notNull(),
  },
  (t) => [index("units_subject_idx").on(t.subjectId)],
);

export const chapters = pgTable(
  "chapters",
  {
    id: serial("id").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    unitId: integer("unit_id")
      .notNull()
      .references(() => units.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    sortOrder: integer("sort_order").default(0).notNull(),
  },
  (t) => [index("chapters_unit_idx").on(t.unitId)],
);

export const topics = pgTable(
  "topics",
  {
    id: serial("id").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    department: text("department").notNull(),
    subjectId: integer("subject_id")
      .notNull()
      .references(() => subjects.id, { onDelete: "cascade" }),
    unitId: integer("unit_id").references(() => units.id, { onDelete: "set null" }),
    chapterId: integer("chapter_id").references(() => chapters.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    stage: text("stage").default("not_started").notNull(), // not_started | learning | practiced | revised | mastered
    confidence: integer("confidence").default(0).notNull(), // 0-5
    lectureDone: boolean("lecture_done").default(false).notNull(),
    notesDone: boolean("notes_done").default(false).notNull(),
    practiceDone: boolean("practice_done").default(false).notNull(),
    pyqDone: boolean("pyq_done").default(false).notNull(),
    revisionStage: integer("revision_stage").default(0).notNull(),
    nextRevisionOn: date("next_revision_on", { mode: "string" }),
    weak: boolean("weak").default(false).notNull(),
    resourceUrl: text("resource_url").default("").notNull(),
    notes: text("notes").default("").notNull(),
    sortOrder: integer("sort_order").default(0).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("topics_user_dept_idx").on(t.userId, t.department), index("topics_subject_idx").on(t.subjectId)],
);

/* ------------------------------------------------------------------ */
/* 2027 master roadmap                                                 */
/* ------------------------------------------------------------------ */

export const roadmapMonths = pgTable(
  "roadmap_months",
  {
    id: serial("id").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    year: integer("year").default(2027).notNull(),
    month: integer("month").notNull(), // 1-12
    headline: text("headline").default("").notNull(),
    objectives: text("objectives").default("").notNull(),
    learningTargets: text("learning_targets").default("").notNull(),
    academicTargets: text("academic_targets").default("").notNull(),
    projectTargets: text("project_targets").default("").notNull(),
    milestone: text("milestone").default("").notNull(),
    reflection: text("reflection").default("").notNull(),
  },
  (t) => [uniqueIndex("roadmap_months_user_month_idx").on(t.userId, t.year, t.month)],
);

export const roadmapItems = pgTable(
  "roadmap_items",
  {
    id: serial("id").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    year: integer("year").default(2027).notNull(),
    month: integer("month").notNull(),
    week: integer("week").default(1).notNull(),
    date: date("date", { mode: "string" }),
    department: text("department").notNull(),
    subject: text("subject").default("").notNull(),
    title: text("title").notNull(),
    topic: text("topic").default("").notNull(),
    startTime: text("start_time").default("").notNull(),
    endTime: text("end_time").default("").notNull(),
    plannedMinutes: integer("planned_minutes").default(60).notNull(),
    priority: text("priority").default("medium").notNull(),
    status: text("status").default("planned").notNull(), // planned | in_progress | done | skipped
    notes: text("notes").default("").notNull(),
    resourceUrl: text("resource_url").default("").notNull(),
    sortOrder: integer("sort_order").default(0).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("roadmap_items_user_month_idx").on(t.userId, t.year, t.month), index("roadmap_items_date_idx").on(t.date)],
);

/* ------------------------------------------------------------------ */
/* Daily execution                                                     */
/* ------------------------------------------------------------------ */

export const tasks = pgTable(
  "tasks",
  {
    id: serial("id").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    department: text("department").notNull(),
    subject: text("subject").default("").notNull(),
    topic: text("topic").default("").notNull(),
    priority: text("priority").default("medium").notNull(),
    estimatedMinutes: integer("estimated_minutes").default(30).notNull(),
    dueDate: date("due_date", { mode: "string" }).notNull(),
    dueTime: text("due_time").default("").notNull(),
    status: text("status").default("pending").notNull(), // pending | in_progress | done | missed
    notes: text("notes").default("").notNull(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("tasks_user_due_idx").on(t.userId, t.dueDate)],
);

export const studySessions = pgTable(
  "study_sessions",
  {
    id: serial("id").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    department: text("department").notNull(),
    subject: text("subject").default("").notNull(),
    topic: text("topic").default("").notNull(),
    startedAt: timestamp("started_at", { withTimezone: true }).defaultNow().notNull(),
    endedAt: timestamp("ended_at", { withTimezone: true }).defaultNow().notNull(),
    durationMinutes: integer("duration_minutes").default(0).notNull(),
    productivity: integer("productivity").default(3).notNull(),
    notes: text("notes").default("").notNull(),
    day: date("day", { mode: "string" }).notNull(),
  },
  (t) => [index("study_sessions_user_day_idx").on(t.userId, t.day)],
);

export const dailyReviews = pgTable(
  "daily_reviews",
  {
    id: serial("id").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    day: date("day", { mode: "string" }).notNull(),
    accomplished: text("accomplished").default("").notNull(),
    learned: text("learned").default("").notNull(),
    studyHours: real("study_hours").default(0).notNull(),
    incomplete: text("incomplete").default("").notNull(),
    difficulties: text("difficulties").default("").notNull(),
    improve: text("improve").default("").notNull(),
    tomorrow: text("tomorrow").default("").notNull(),
    rating: integer("rating").default(0).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("daily_reviews_user_day_idx").on(t.userId, t.day)],
);

export const habits = pgTable("habits", {
  id: serial("id").primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  icon: text("icon").default("Sparkles").notNull(),
  accent: text("accent").default("#26D9FF").notNull(),
  targetPerWeek: integer("target_per_week").default(6).notNull(),
  archived: boolean("archived").default(false).notNull(),
  sortOrder: integer("sort_order").default(0).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const habitCompletions = pgTable(
  "habit_completions",
  {
    id: serial("id").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    habitId: integer("habit_id")
      .notNull()
      .references(() => habits.id, { onDelete: "cascade" }),
    day: date("day", { mode: "string" }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("habit_completions_habit_day_idx").on(t.habitId, t.day)],
);

export const pomodoroSessions = pgTable("pomodoro_sessions", {
  id: serial("id").primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  department: text("department").default("").notNull(),
  subject: text("subject").default("").notNull(),
  topic: text("topic").default("").notNull(),
  mode: text("mode").default("25/5").notNull(),
  durationMinutes: integer("duration_minutes").default(25).notNull(),
  completedAt: timestamp("completed_at", { withTimezone: true }).defaultNow().notNull(),
  day: date("day", { mode: "string" }).notNull(),
});

/* ------------------------------------------------------------------ */
/* Academics                                                           */
/* ------------------------------------------------------------------ */

export const academicRecords = pgTable(
  "academic_records",
  {
    id: serial("id").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    semester: integer("semester").notNull(),
    sgpa: real("sgpa").notNull(),
    credits: real("credits").notNull(),
    note: text("note").default("").notNull(),
  },
  (t) => [uniqueIndex("academic_records_user_sem_idx").on(t.userId, t.semester)],
);

export const attendanceRecords = pgTable(
  "attendance_records",
  {
    id: serial("id").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    subjectId: integer("subject_id")
      .notNull()
      .references(() => subjects.id, { onDelete: "cascade" }),
    attended: integer("attended").default(0).notNull(),
    conducted: integer("conducted").default(0).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("attendance_subject_idx").on(t.subjectId)],
);

export const academicEvents = pgTable("academic_events", {
  id: serial("id").primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  kind: text("kind").default("assignment").notNull(), // class | assignment | internal | practical | end_sem | project
  subject: text("subject").default("").notNull(),
  date: date("date", { mode: "string" }),
  time: text("time").default("").notNull(),
  dayOfWeek: text("day_of_week").default("").notNull(),
  notes: text("notes").default("").notNull(),
});

/* ------------------------------------------------------------------ */
/* Practice engines                                                    */
/* ------------------------------------------------------------------ */

export const questionBank = pgTable(
  "question_bank",
  {
    id: serial("id").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    category: text("category").notNull(),
    subject: text("subject").default("").notNull(),
    topic: text("topic").default("").notNull(),
    question: text("question").notNull(),
    options: jsonb("options").$type<string[]>().default([]).notNull(),
    correctIndex: integer("correct_index").default(0).notNull(),
    explanation: text("explanation").default("").notNull(),
    difficulty: text("difficulty").default("medium").notNull(),
    year: text("year").default("").notNull(),
    marks: integer("marks").default(1).notNull(),
    source: text("source").default("").notNull(),
    origin: text("origin").default("ai").notNull(), // user | ai | official
    bookmarked: boolean("bookmarked").default(false).notNull(),
    notes: text("notes").default("").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("question_bank_user_cat_idx").on(t.userId, t.category)],
);

export const mockTests = pgTable("mock_tests", {
  id: serial("id").primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  kind: text("kind").default("full").notNull(), // full | subject | topic | quiz
  takenOn: date("taken_on", { mode: "string" }).notNull(),
  score: real("score").default(0).notNull(),
  maxMarks: real("max_marks").default(100).notNull(),
  attempted: integer("attempted").default(0).notNull(),
  correct: integer("correct").default(0).notNull(),
  incorrect: integer("incorrect").default(0).notNull(),
  timeMinutes: integer("time_minutes").default(0).notNull(),
  breakdown: jsonb("breakdown").$type<{ subject: string; score: number; max: number }[]>().default([]).notNull(),
  notes: text("notes").default("").notNull(),
});

export const dsaProblems = pgTable("dsa_problems", {
  id: serial("id").primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  url: text("url").default("").notNull(),
  difficulty: text("difficulty").default("easy").notNull(),
  topic: text("topic").default("").notNull(),
  attemptedOn: date("attempted_on", { mode: "string" }),
  status: text("status").default("not_started").notNull(), // not_started | attempted | solved | needs_revision | mastered
  solution: text("solution").default("").notNull(),
  timeComplexity: text("time_complexity").default("").notNull(),
  spaceComplexity: text("space_complexity").default("").notNull(),
  reattemptOn: date("reattempt_on", { mode: "string" }),
  notes: text("notes").default("").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const revisionSchedules = pgTable(
  "revision_schedules",
  {
    id: serial("id").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    topicId: integer("topic_id")
      .notNull()
      .references(() => topics.id, { onDelete: "cascade" }),
    stage: integer("stage").default(1).notNull(),
    dueOn: date("due_on", { mode: "string" }).notNull(),
    completedOn: date("completed_on", { mode: "string" }),
  },
  (t) => [index("revision_user_due_idx").on(t.userId, t.dueOn)],
);

/* ------------------------------------------------------------------ */
/* Projects, opportunities, career                                     */
/* ------------------------------------------------------------------ */

export const projects = pgTable("projects", {
  id: serial("id").primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  objective: text("objective").default("").notNull(),
  description: text("description").default("").notNull(),
  category: text("category").default("hardware").notNull(),
  department: text("department").default("projects").notNull(),
  techStack: text("tech_stack").default("").notNull(),
  components: text("components").default("").notNull(),
  repositoryUrl: text("repository_url").default("").notNull(),
  documentation: text("documentation").default("").notNull(),
  stages: jsonb("stages").$type<{ name: string; done: boolean }[]>().default([]).notNull(),
  progress: integer("progress").default(0).notNull(),
  status: text("status").default("idea").notNull(),
  notes: text("notes").default("").notNull(),
  sortOrder: integer("sort_order").default(0).notNull(),
});

export const opportunities = pgTable("opportunities", {
  id: serial("id").primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  organization: text("organization").notNull(),
  title: text("title").notNull(),
  category: text("category").default("internship").notNull(),
  role: text("role").default("").notNull(),
  eligibility: text("eligibility").default("").notNull(),
  skills: text("skills").default("").notNull(),
  deadline: date("deadline", { mode: "string" }),
  url: text("url").default("").notNull(),
  prepNotes: text("prep_notes").default("").notNull(),
  appliedOn: date("applied_on", { mode: "string" }),
  status: text("status").default("tracking").notNull(), // tracking | preparing | applied | interview | offer | rejected | closed
  interviewNotes: text("interview_notes").default("").notNull(),
  verified: boolean("verified").default(false).notNull(),
  sortOrder: integer("sort_order").default(0).notNull(),
});

export const communicationLogs = pgTable("communication_logs", {
  id: serial("id").primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  day: date("day", { mode: "string" }).notNull(),
  topic: text("topic").notNull(),
  durationMinutes: integer("duration_minutes").default(15).notNull(),
  newVocabulary: text("new_vocabulary").default("").notNull(),
  confidence: integer("confidence").default(3).notNull(),
  mistakes: text("mistakes").default("").notNull(),
  improvement: text("improvement").default("").notNull(),
});

/* ------------------------------------------------------------------ */
/* Knowledge, journal, voice                                           */
/* ------------------------------------------------------------------ */

export const notes = pgTable("notes", {
  id: serial("id").primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  category: text("category").default("Personal Knowledge").notNull(),
  content: text("content").default("").notNull(),
  tags: text("tags").default("").notNull(),
  topicRef: text("topic_ref").default("").notNull(),
  resourceUrl: text("resource_url").default("").notNull(),
  favourite: boolean("favourite").default(false).notNull(),
  pinned: boolean("pinned").default(false).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const journalEntries = pgTable("journal_entries", {
  id: serial("id").primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  day: date("day", { mode: "string" }).notNull(),
  title: text("title").default("").notNull(),
  content: text("content").default("").notNull(),
  mood: text("mood").default("Neutral").notNull(),
  tags: text("tags").default("").notNull(),
  favourite: boolean("favourite").default(false).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const voiceRecordings = pgTable("voice_recordings", {
  id: serial("id").primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description").default("").notNull(),
  day: date("day", { mode: "string" }).notNull(),
  durationSeconds: real("duration_seconds").default(0).notNull(),
  mimeType: text("mime_type").default("audio/webm").notNull(),
  storagePath: text("storage_path").notNull(),
  sizeBytes: integer("size_bytes").default(0).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const knowledgeLinks = pgTable("knowledge_links", {
  id: serial("id").primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  source: text("source").notNull(),
  target: text("target").notNull(),
  kind: text("kind").default("related").notNull(),
});

/* ------------------------------------------------------------------ */
/* Ops: notifications, reports, audit                                   */
/* ------------------------------------------------------------------ */

export const notifications = pgTable("notifications", {
  id: serial("id").primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  body: text("body").default("").notNull(),
  kind: text("kind").default("reminder").notNull(),
  dueAt: timestamp("due_at", { withTimezone: true }),
  readAt: timestamp("read_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const monthlyReports = pgTable(
  "monthly_reports",
  {
    id: serial("id").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    year: integer("year").notNull(),
    month: integer("month").notNull(),
    summary: text("summary").default("").notNull(),
    snapshot: jsonb("snapshot").$type<Record<string, number | string>>().default({}).notNull(),
    generatedAt: timestamp("generated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("monthly_reports_user_month_idx").on(t.userId, t.year, t.month)],
);

export const activityLog = pgTable(
  "activity_log",
  {
    id: serial("id").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(),
    title: text("title").notNull(),
    detail: text("detail").default("").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("activity_user_idx").on(t.userId, t.createdAt)],
);

export const appMeta = pgTable("app_meta", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type Profile = typeof profiles.$inferSelect;
export type Settings = typeof userSettings.$inferSelect;
export type Task = typeof tasks.$inferSelect;
export type Topic = typeof topics.$inferSelect;
export type Subject = typeof subjects.$inferSelect;
export type RoadmapItem = typeof roadmapItems.$inferSelect;
export type RoadmapMonth = typeof roadmapMonths.$inferSelect;
export type Habit = typeof habits.$inferSelect;
export type Project = typeof projects.$inferSelect;
export type Opportunity = typeof opportunities.$inferSelect;
export type Question = typeof questionBank.$inferSelect;
export type MockTest = typeof mockTests.$inferSelect;
export type DsaProblem = typeof dsaProblems.$inferSelect;
export type Note = typeof notes.$inferSelect;
export type JournalEntry = typeof journalEntries.$inferSelect;
export type VoiceRecording = typeof voiceRecordings.$inferSelect;
export type Notification = typeof notifications.$inferSelect;
export type AcademicRecord = typeof academicRecords.$inferSelect;
export type StudySession = typeof studySessions.$inferSelect;
export type DailyReview = typeof dailyReviews.$inferSelect;
export type CommunicationLog = typeof communicationLogs.$inferSelect;
export type AcademicEvent = typeof academicEvents.$inferSelect;
