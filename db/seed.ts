import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  academicEvents,
  academicRecords,
  appMeta,
  departments,
  habits,
  notes,
  notifications,
  opportunities,
  profiles,
  projects,
  questionBank,
  roadmapItems,
  roadmapMonths,
  dsaProblems,
  subjects,
  topics,
  units,
  userSettings,
  users,
} from "@/db/schema";
import {
  ACADEMIC_EVENT_SEEDS,
  DEPARTMENTS,
  HABIT_SEEDS,
  OPPORTUNITY_SEEDS,
  PROJECT_SEEDS,
  QUESTION_SEEDS,
  ROADMAP_2027,
} from "@/lib/curriculum";
import { hashPassword, OWNER_DEFAULT_PASSWORD, OWNER_EMAIL } from "@/lib/auth";
import { addDays, todayIST } from "@/lib/utils";

const CONTENT_VERSION = "ascend-3.1.0";
let seedPromise: Promise<void> | null = null;

/** Idempotent lazy seeding — safe to call from any server component/route. */
export function ensureSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = runSeed().catch((error) => {
      seedPromise = null;
      throw error;
    });
  }
  return seedPromise;
}

function weeksInMonth(year: number, month: number): number {
  const first = new Date(Date.UTC(year, month - 1, 1));
  const offset = (first.getUTCDay() + 6) % 7;
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return Math.ceil((offset + days) / 7);
}

function dateInWeek(year: number, month: number, week: number, dayOffset: number): string {
  const first = new Date(Date.UTC(year, month - 1, 1));
  const offset = (first.getUTCDay() + 6) % 7;
  const week1Monday = Date.UTC(year, month - 1, 1 - offset);
  return new Date(week1Monday + (week - 1) * 7 * 86400000 + dayOffset * 86400000).toISOString().slice(0, 10);
}

async function seedCurriculum(userId: string) {
  for (const [deptIndex, dept] of DEPARTMENTS.entries()) {
    await db
      .insert(departments)
      .values({
        userId,
        key: dept.key,
        name: dept.name,
        description: dept.description,
        accent: dept.accent,
        sortOrder: deptIndex,
      })
      .onConflictDoNothing();

    for (const [subjectIndex, subject] of dept.subjects.entries()) {
      const [insertedSubject] = await db
        .insert(subjects)
        .values({
          userId,
          department: dept.key,
          name: subject.name,
          code: subject.code ?? "",
          category: subject.category ?? "core",
          credits: subject.credits ?? 0,
          semester: subject.semester ?? "",
          description: subject.description ?? "",
          sortOrder: subjectIndex,
        })
        .returning({ id: subjects.id });

      for (const [unitIndex, unit] of subject.units.entries()) {
        const [insertedUnit] = await db
          .insert(units)
          .values({ userId, subjectId: insertedSubject.id, name: unit.name, sortOrder: unitIndex })
          .returning({ id: units.id });

        if (unit.topics.length) {
          await db.insert(topics).values(
            unit.topics.map((name, topicIndex) => ({
              userId,
              department: dept.key,
              subjectId: insertedSubject.id,
              unitId: insertedUnit.id,
              chapterId: null,
              name,
              sortOrder: unitIndex * 100 + topicIndex,
              notes: "",
            })),
          );
        }
      }
    }
  }
}

async function seedRoadmap(userId: string) {
  const year = 2027;
  for (const plan of ROADMAP_2027) {
    await db
      .insert(roadmapMonths)
      .values({
        userId,
        year,
        month: plan.month,
        headline: plan.headline,
        objectives: plan.objectives,
        learningTargets: plan.learningTargets,
        academicTargets: plan.academicTargets,
        projectTargets: plan.projectTargets,
        milestone: plan.milestone,
      })
      .onConflictDoNothing();

    const totalWeeks = weeksInMonth(year, plan.month);
    const rows: (typeof roadmapItems.$inferInsert)[] = [];
    let counter = 0;
    for (const group of plan.focus) {
      for (const task of group.tasks) {
        const week = (counter % totalWeeks) + 1;
        const dayOffset = [0, 2, 4, 1, 3, 5][counter % 6];
        rows.push({
          userId,
          year,
          month: plan.month,
          week,
          date: dateInWeek(year, plan.month, week, dayOffset),
          department: group.department,
          subject: group.subject,
          title: task.title,
          topic: task.title,
          plannedMinutes: task.minutes ?? 60,
          priority: task.priority ?? "medium",
          status: "planned",
          sortOrder: counter,
        });
        counter += 1;
      }
    }
    if (rows.length) await db.insert(roadmapItems).values(rows);
  }
}

async function seedWorkspaceForUser(userId: string, fullName: string): Promise<void> {
  await db
    .insert(profiles)
    .values({
      userId,
      fullName,
      degree: "Bachelor of Technology",
      branch: "Electronics and Communication Engineering",
      university: "SRM University Delhi-NCR, Uttar Pradesh",
      semester: "IV Semester",
      academicYear: "Second year",
      primaryLanguage: "Python",
      secondaryLanguage: "C++",
      targetExam: "GATE 2028",
      careerVision:
        "B.Tech ECE → GATE 2028 → IIT M.Tech → advanced technical skills → semiconductor / GPU / software engineering opportunities → NVIDIA career aspiration.",
      careerInterests: [
        "ASIC Engineering",
        "Semiconductor Engineering",
        "VLSI Design",
        "FPGA Engineering",
        "Embedded Systems",
        "GPU Engineering",
        "NVIDIA",
        "Software Development",
        "Artificial Intelligence",
        "Machine Learning",
        "Computer Science",
      ],
    })
    .onConflictDoNothing();

  await db.insert(userSettings).values({ userId }).onConflictDoNothing();

  const existingSubjects = await db.select({ id: subjects.id }).from(subjects).where(eq(subjects.userId, userId)).limit(1);
  if (!existingSubjects.length) await seedCurriculum(userId);

  const existingRoadmap = await db.select({ id: roadmapMonths.id }).from(roadmapMonths).where(eq(roadmapMonths.userId, userId)).limit(1);
  if (!existingRoadmap.length) await seedRoadmap(userId);

  const existingHabits = await db.select({ id: habits.id }).from(habits).where(eq(habits.userId, userId)).limit(1);
  if (!existingHabits.length) {
    await db.insert(habits).values(
      HABIT_SEEDS.map((habit, index) => ({
        userId,
        name: habit.name,
        icon: habit.icon,
        accent: habit.accent,
        targetPerWeek: habit.targetPerWeek,
        sortOrder: index,
      })),
    );
  }

  const existingProjects = await db.select({ id: projects.id }).from(projects).where(eq(projects.userId, userId)).limit(1);
  if (!existingProjects.length) {
    await db.insert(projects).values(
      PROJECT_SEEDS.map((project, index) => ({
        userId,
        name: project.name,
        objective: project.objective,
        description: project.description,
        category: project.category,
        department: project.department,
        techStack: project.techStack,
        components: project.components,
        stages: project.stages,
        progress: 0,
        status: project.status,
        sortOrder: index,
      })),
    );
  }

  const existingOpportunities = await db.select({ id: opportunities.id }).from(opportunities).where(eq(opportunities.userId, userId)).limit(1);
  if (!existingOpportunities.length) {
    await db.insert(opportunities).values(
      OPPORTUNITY_SEEDS.map((item, index) => ({
        userId,
        organization: item.organization,
        title: item.title,
        category: item.category,
        role: item.role,
        eligibility: item.eligibility,
        skills: item.skills,
        url: item.url,
        prepNotes: item.prepNotes,
        status: item.status,
        verified: false,
        sortOrder: index,
      })),
    );
  }

  const existingRecords = await db.select({ id: academicRecords.id }).from(academicRecords).where(eq(academicRecords.userId, userId)).limit(1);
  if (!existingRecords.length) {
    await db.insert(academicRecords).values([
      { userId, semester: 1, sgpa: 6.5, credits: 0, note: "Confirmed SGPA. Semester credit structure not provided." },
      { userId, semester: 2, sgpa: 6.8, credits: 0, note: "Confirmed SGPA. Semester credit structure not provided." },
      { userId, semester: 3, sgpa: 7.9, credits: 0, note: "Confirmed SGPA. Semester credit structure not provided." },
    ]);
  }

  const existingEvents = await db.select({ id: academicEvents.id }).from(academicEvents).where(eq(academicEvents.userId, userId)).limit(1);
  if (!existingEvents.length) {
    await db.insert(academicEvents).values(
      ACADEMIC_EVENT_SEEDS.map((event) => ({
        userId,
        title: event.title,
        kind: event.kind,
        subject: event.subject,
        dayOfWeek: event.dayOfWeek,
        time: event.time,
        notes: event.notes,
      })),
    );
  }

  const existingQuestions = await db.select({ id: questionBank.id }).from(questionBank).where(eq(questionBank.userId, userId)).limit(1);
  if (!existingQuestions.length) {
    await db.insert(questionBank).values(
      QUESTION_SEEDS.map((q) => ({
        userId,
        category: q.category,
        subject: q.subject,
        topic: q.topic,
        question: q.question,
        options: q.options,
        correctIndex: q.correctIndex,
        explanation: q.explanation,
        difficulty: q.difficulty,
        marks: q.marks,
        origin: q.origin,
        source: q.source,
      })),
    );
  }

  const existingDsa = await db.select({ id: dsaProblems.id }).from(dsaProblems).where(eq(dsaProblems.userId, userId)).limit(1);
  if (!existingDsa.length) {
    const starter: [string, string, string, string][] = [
      ["Two Sum", "two-sum", "easy", "Arrays and Strings"],
      ["Maximum Subarray", "maximum-subarray", "medium", "Arrays and Strings"],
      ["Product of Array Except Self", "product-of-array-except-self", "medium", "Arrays and Strings"],
      ["Longest Substring Without Repeating Characters", "longest-substring-without-repeating-characters", "medium", "Arrays and Strings"],
      ["Valid Palindrome", "valid-palindrome", "easy", "Arrays and Strings"],
      ["Binary Search", "binary-search", "easy", "Searching and Sorting"],
      ["Valid Parentheses", "valid-parentheses", "easy", "Stacks and Queues"],
      ["Contains Duplicate", "contains-duplicate", "easy", "Hashing"],
      ["Reverse Linked List", "reverse-linked-list", "easy", "Linked Lists"],
      ["Merge Two Sorted Lists", "merge-two-sorted-lists", "easy", "Linked Lists"],
      ["Maximum Depth of Binary Tree", "maximum-depth-of-binary-tree", "easy", "Trees"],
      ["Number of Islands", "number-of-islands", "medium", "Graphs"],
      ["Climbing Stairs", "climbing-stairs", "easy", "Advanced Algorithms"],
      ["Coin Change", "coin-change", "medium", "Advanced Algorithms"],
    ];
    await db.insert(dsaProblems).values(
      starter.map(([title, slug, difficulty, topic]) => ({
        userId,
        title,
        url: `https://leetcode.com/problems/${slug}/`,
        difficulty,
        topic,
        status: "not_started",
        notes: "Recommended starter problem — not attempted yet.",
      })),
    );
  }

  const existingNotes = await db.select({ id: notes.id }).from(notes).where(eq(notes.userId, userId)).limit(1);
  if (!existingNotes.length) {
    await db.insert(notes).values([
      {
        userId,
        title: "ASCEND 3.0 — operating manual",
        category: "Personal Knowledge",
        tags: "ascend, system, workflow",
        pinned: true,
        content: [
          "## What ASCEND is",
          "ASCEND 3.0 is your personal operating system. Every number you see is computed from records you create — nothing is simulated.",
          "",
          "## Core loop",
          "- **Plan** in Master Roadmap (2027) and GATE 2028.",
          "- **Execute** with Today's Mission, the Focus Chamber timer and study sessions.",
          "- **Reflect** in Daily Performance (eight questions) and the Personal Journal.",
          "- **Analyse** in Analytics & Intelligence to find weak topics.",
          "- **Iterate** by editing the roadmap and revising what the analytics flags.",
          "",
          "## Shortcuts",
          "- `Ctrl + K` opens the command palette (search + actions).",
          "- `Ctrl + B` collapses or expands the navigation rail.",
          "",
          "## Data ownership",
          "Journal entries, mood records and voice recordings are stored privately and are **never** sent to the AI Mentor unless you explicitly enable that in Settings.",
        ].join("\n"),
      },
      {
        userId,
        title: "GATE 2028 preparation framework",
        category: "GATE Notes",
        tags: "gate, strategy, revision",
        content: [
          "## Stage 1 — Concept learning",
          "One subject at a time. Watch/read the concept, then mark lecture + notes in the GATE tracker. Confidence below 3 means the topic is not finished.",
          "",
          "## Stage 2 — Practice",
          "After each unit, solve practice sets and mark 'practice done'. Log weak topics so the Weak Topic Radar can surface them.",
          "",
          "## Stage 3 — PYQ-style practice",
          "Attempt previous-year style questions under time pressure. Record results in Mock Test Analytics.",
          "",
          "## Stage 4 — Spaced revision",
          "Revise at +7, +21 and +60 days. ASCEND schedules these automatically when you advance a topic.",
          "",
          "## Cadence",
          "- Weekly: one subject-wise test.",
          "- Fortnightly: one full-length mock from September 2027.",
          "- Monthly: recompute the weak-topic list from analytics and rebuild the next month's roadmap.",
        ].join("\n"),
      },
    ]);
  }

  const existingTaskNotes = await db.select({ id: notifications.id }).from(notifications).where(eq(notifications.userId, userId)).limit(1);
  if (!existingTaskNotes.length) {
    await db.insert(notifications).values([
      {
        userId,
        title: "ASCEND 3.0 initialised",
        body: "Your command center is online. Start by planning today's mission, then log your first study session.",
        kind: "system",
      },
      {
        userId,
        title: "ISRO START 2027 — record",
        body: "Announced to start 15 February 2027 (Moon-related space science online training). Verify dates on the official ISRO portal before the deadline.",
        kind: "deadline",
        dueAt: new Date("2027-02-15T03:30:00Z"),
      },
    ]);
  }

  await db
    .insert(appMeta)
    .values({ key: "content_version", value: CONTENT_VERSION })
    .onConflictDoUpdate({ target: appMeta.key, set: { value: CONTENT_VERSION, updatedAt: new Date() } });

  // Seed three planning tasks for today so the mission board is immediately usable.
  const today = todayIST();
  const { tasks } = await import("@/db/schema");
  const existingToday = await db
    .select({ id: tasks.id })
    .from(tasks)
    .where(and(eq(tasks.userId, userId), eq(tasks.dueDate, today)))
    .limit(1);
  if (!existingToday.length) {
    await db.insert(tasks).values([
      {
        userId,
        title: "GATE — Linear Algebra: matrices, rank & eigenvalues",
        department: "gate",
        subject: "Engineering Mathematics",
        topic: "Linear Algebra",
        priority: "high",
        estimatedMinutes: 90,
        dueDate: today,
        status: "pending",
        notes: "Editable planning task created by ASCEND on first run.",
      },
      {
        userId,
        title: "C++ — STL containers practice (vector, map, set)",
        department: "dsa",
        subject: "C++ Fundamentals",
        topic: "STL",
        priority: "medium",
        estimatedMinutes: 60,
        dueDate: today,
        status: "pending",
        notes: "Editable planning task created by ASCEND on first run.",
      },
      {
        userId,
        title: "Python — lists, tuples, sets & dictionaries drills",
        department: "python",
        subject: "Python Fundamentals",
        topic: "Dictionaries",
        priority: "medium",
        estimatedMinutes: 45,
        dueDate: addDays(today, 1),
        status: "pending",
        notes: "Editable planning task created by ASCEND on first run.",
      },
    ]);
  }
}

async function runSeed(): Promise<void> {
  const [meta] = await db.select().from(appMeta).where(eq(appMeta.key, "content_version")).limit(1);
  if (meta?.value === CONTENT_VERSION) return;

  let [user] = await db.select().from(users).where(eq(users.email, OWNER_EMAIL)).limit(1);
  if (!user) {
    [user] = await db
      .insert(users)
      .values({ email: OWNER_EMAIL, name: "Ansh Tyagi", passwordHash: hashPassword(OWNER_DEFAULT_PASSWORD) })
      .returning();
  }

  await seedWorkspaceForUser(user.id, "Ansh Tyagi");
}

export type ProvisionedWorkspace =
  | { ok: true; user: { id: string; email: string; name: string } }
  | { ok: false; reason: "exists" };

/**
 * Create a fully independent, fully populated workspace for a new sign-up.
 * The account is removed again if provisioning fails, so a half-empty account
 * can never strand its owner at the login screen.
 */
export async function provisionWorkspace({
  email,
  password,
  fullName,
}: {
  email: string;
  password: string;
  fullName: string;
}): Promise<ProvisionedWorkspace> {
  const normalizedEmail = email.trim().toLowerCase();
  const safeName = fullName.trim() || normalizedEmail.split("@")[0] || "ASCEND Owner";

  const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, normalizedEmail)).limit(1);
  if (existing) return { ok: false, reason: "exists" };

  const inserted = await db
    .insert(users)
    .values({ email: normalizedEmail, name: safeName, passwordHash: hashPassword(password) })
    .onConflictDoNothing()
    .returning({ id: users.id, email: users.email, name: users.name });

  const user = inserted[0];
  if (!user) return { ok: false, reason: "exists" };

  try {
    await seedWorkspaceForUser(user.id, safeName);
    return { ok: true, user };
  } catch (error) {
    await db.delete(users).where(eq(users.id, user.id));
    throw error;
  }
}
