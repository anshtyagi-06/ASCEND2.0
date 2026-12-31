import { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { profiles, userSettings } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { getOverview, getAnalytics, getMockTests, getDsaProblems, getProjects, getRoadmapMonths } from "@/lib/queries";
import { hoursLabel, todayIST } from "@/lib/utils";

export const dynamic = "force-dynamic";

type ChatMessage = { role: "user" | "assistant"; content: string };

const SYSTEM_PROMPT = `You are ASCEND, the personal AI mentor inside Ansh Tyagi's command center.
You coach a second-year B.Tech Electronics & Communication Engineering student at SRM University Delhi-NCR, Uttar Pradesh.
Profile: primary language Python, secondary C++, target exam GATE 2028, career path B.Tech ECE → GATE 2028 → IIT M.Tech → semiconductor / GPU / software engineering → NVIDIA aspiration.
Be concrete, structured and honest. Use the supplied real data. Never invent achievements, scores or dates that are not in the data. If data is missing, say so and propose how to collect it.
Keep answers focused: short paragraphs, numbered steps or bullet lists where useful. Show formulas when explaining engineering concepts.`;

async function buildContext(userId: string): Promise<{ text: string; facts: Record<string, string | number> }> {
  const [overview, analytics, mocks, dsa, projects, roadmapMonths, profileRows, settingsRows] = await Promise.all([
    getOverview(userId),
    getAnalytics(userId),
    getMockTests(userId),
    getDsaProblems(userId),
    getProjects(userId),
    getRoadmapMonths(userId),
    db.select().from(profiles).where(eq(profiles.userId, userId)).limit(1),
    db.select().from(userSettings).where(eq(userSettings.userId, userId)).limit(1),
  ]);

  const profile = profileRows[0];
  const settings = settingsRows[0];
  const includePrivate = settings?.aiSendPrivate ?? false;
  void includePrivate; // private journal/mood/voice data is never included

  const lines: string[] = [];
  lines.push(`Date (IST): ${todayIST()}`);
  lines.push(`Student: ${profile?.fullName ?? "Ansh Tyagi"} — ${profile?.degree ?? "B.Tech"}, ${profile?.branch ?? "ECE"} (${profile?.semester ?? "IV Semester"}), ${profile?.university ?? "SRM University Delhi-NCR"}`);
  lines.push(`Target exam: ${profile?.targetExam ?? "GATE 2028"}. Career vision: ${profile?.careerVision ?? ""}`);
  lines.push("");
  lines.push("## Learning progress (from ASCEND database)");
  for (const d of overview.deptProgress) lines.push(`- ${d.dept}: ${d.percent}% weighted progress, ${d.started}/${d.total} topics started, ${d.weak} flagged weak`);
  lines.push("");
  lines.push("## Study time");
  lines.push(`- Today: ${hoursLabel(overview.todayMinutes)} (yesterday ${hoursLabel(overview.yesterdayMinutes)})`);
  lines.push(`- This week: ${hoursLabel(overview.weekMinutes)}; this month: ${hoursLabel(overview.monthMinutes)}`);
  lines.push(`- Focus sessions completed: ${overview.pomodoroCount}`);
  lines.push("");
  lines.push("## Tasks & habits");
  lines.push(`- Tasks completed: ${overview.completedTasks}; pending/due: ${overview.pendingTasks}`);
  lines.push(`- Today's planned tasks: ${overview.todayTasks.map((t) => `${t.title} [${t.department}, ${t.priority}, ${t.status}]`).join("; ") || "none"}`);
  lines.push(`- Habit streak: ${overview.habitStreak} days; habit check-ins today: ${overview.habitToday}/${overview.activeHabits.length}`);
  lines.push(`- Habit consistency (30d): ${analytics.consistency}%`);
  lines.push("");
  lines.push("## Academics");
  lines.push(`- Semester SGPAs: ${overview.cgpa.semesters.map((s) => `Sem ${s.semester}: ${s.sgpa}`).join(", ") || "none recorded"}`);
  lines.push(`- Computed CGPA: ${overview.cgpa.cgpa} (credit weighting ${overview.cgpa.creditsKnown ? "from recorded credits" : "equal weights — credits not provided"})`);
  lines.push("");
  lines.push("## GATE subject completion (weighted)");
  for (const r of analytics.radar) lines.push(`- ${r.subject}: ${r.percent}% (${r.topics} topics, ${r.weak} weak)`);
  lines.push("");
  lines.push("## Weak topics flagged");
  lines.push(overview.weakTopics.length ? overview.weakTopics.map((t) => `- ${t.name} (confidence ${t.confidence}/5, stage ${t.stage})`).join("\n") : "- none flagged yet");
  lines.push("");
  lines.push("## Mock tests");
  lines.push(mocks.length ? mocks.slice(0, 6).map((m) => `- ${m.takenOn} ${m.name}: ${m.score}/${m.maxMarks} (${m.attempted} attempted, ${m.correct} correct, ${m.incorrect} wrong, ${m.timeMinutes} min)`).join("\n") : "- none recorded yet");
  lines.push("");
  lines.push("## DSA tracker");
  lines.push(`- Problems tracked: ${dsa.length}; solved/mastered: ${dsa.filter((d) => d.status === "solved" || d.status === "mastered").length}`);
  lines.push(`- Difficulty split: ${analytics.dsaByDifficulty.map((d) => `${d.difficulty} ${d.solved}/${d.total}`).join(", ")}`);
  lines.push("");
  lines.push("## Projects");
  lines.push(projects.length ? projects.map((p) => `- ${p.name}: ${p.status}, ${p.progress}% complete`).join("\n") : "- none");
  lines.push("");
  lines.push("## 2027 roadmap months");
  lines.push(roadmapMonths.map((m) => `- Month ${m.month}: ${m.headline}`).join("\n") || "- not planned yet");
  lines.push("");
  lines.push("## Privacy note");
  lines.push("Personal journal entries, mood records and voice diary contents are excluded from this context by design.");

  return {
    text: lines.join("\n"),
    facts: {
      cgpa: overview.cgpa.cgpa,
      gatePercent: overview.gatePercent,
      weekMinutes: overview.weekMinutes,
      consistency: analytics.consistency,
      weakTopics: overview.weakTopics.length,
    },
  };
}

async function callOpenAI(apiKey: string, messages: ChatMessage[], system: string): Promise<string> {
  const model = process.env.OPENAI_MODEL ?? "gpt-4o-mini";
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model,
      messages: [{ role: "system", content: system }, ...messages],
      temperature: 0.4,
      max_tokens: 900,
    }),
  });
  if (!response.ok) throw new Error(`OpenAI error ${response.status}: ${(await response.text()).slice(0, 300)}`);
  const data = (await response.json()) as { choices?: { message?: { content?: string } }[] };
  return data.choices?.[0]?.message?.content ?? "";
}

async function callAnthropic(apiKey: string, messages: ChatMessage[], system: string): Promise<string> {
  const model = process.env.ANTHROPIC_MODEL ?? "claude-3-5-sonnet-latest";
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({ model, system, max_tokens: 900, messages, temperature: 0.4 }),
  });
  if (!response.ok) throw new Error(`Anthropic error ${response.status}: ${(await response.text()).slice(0, 300)}`);
  const data = (await response.json()) as { content?: { text?: string }[] };
  return data.content?.map((part) => part.text ?? "").join("") ?? "";
}

async function callGemini(apiKey: string, messages: ChatMessage[], system: string): Promise<string> {
  const model = process.env.GEMINI_MODEL ?? "gemini-2.0-flash";
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: messages.map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] })),
      generationConfig: { temperature: 0.4, maxOutputTokens: 900 },
    }),
  });
  if (!response.ok) throw new Error(`Gemini error ${response.status}: ${(await response.text()).slice(0, 300)}`);
  const data = (await response.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
  return data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ ok: false, error: "unauthenticated" }, { status: 401 });

  let body: { messages?: ChatMessage[] };
  try {
    body = (await request.json()) as { messages?: ChatMessage[] };
  } catch {
    return Response.json({ ok: false, error: "invalid_body" }, { status: 400 });
  }
  const messages = (body.messages ?? []).filter((m) => m.content && m.content.trim().length > 0).slice(-10);
  if (!messages.length) return Response.json({ ok: false, error: "empty" }, { status: 400 });

  const { text: context, facts } = await buildContext(user.id);
  const system = `${SYSTEM_PROMPT}\n\n# Live ASCEND context (real database records)\n${context}`;

  const openai = process.env.OPENAI_API_KEY;
  const anthropic = process.env.ANTHROPIC_API_KEY;
  const gemini = process.env.GEMINI_API_KEY ?? process.env.GOOGLE_API_KEY;

  if (!openai && !anthropic && !gemini) {
    return Response.json({
      ok: false,
      reason: "not_configured",
      message:
        "No AI provider key is configured. Add OPENAI_API_KEY, ANTHROPIC_API_KEY or GEMINI_API_KEY to the environment and restart ASCEND. The mentor context below is real and will be sent to the provider once a key exists.",
      context: context.slice(0, 4000),
      facts,
    });
  }

  try {
    const reply = openai
      ? await callOpenAI(openai, messages, system)
      : anthropic
        ? await callAnthropic(anthropic, messages, system)
        : await callGemini(gemini as string, messages, system);
    return Response.json({ ok: true, reply, facts, provider: openai ? "openai" : anthropic ? "anthropic" : "gemini" });
  } catch (error) {
    return Response.json({
      ok: false,
      error: "provider_error",
      message: error instanceof Error ? error.message : "Unknown provider error",
      context: context.slice(0, 4000),
      facts,
    });
  }
}
