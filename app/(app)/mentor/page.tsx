import MentorChat from "@/components/mentor-chat";
import { Badge, Panel, SectionTitle, StatCard } from "@/components/ui";
import { requireUser, getProfile } from "@/lib/auth";
import { getAnalytics, getDsaProblems, getMockTests, getOverview, getProjects } from "@/lib/queries";
import { hoursLabel } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function MentorPage() {
  const user = await requireUser();
  const [overview, analytics, mocks, dsa, projects, profile] = await Promise.all([
    getOverview(user.id),
    getAnalytics(user.id),
    getMockTests(user.id),
    getDsaProblems(user.id),
    getProjects(user.id),
    getProfile(user.id),
  ]);

  const providerConfigured = Boolean(process.env.OPENAI_API_KEY || process.env.ANTHROPIC_API_KEY || process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY);
  const providerName = process.env.OPENAI_API_KEY
    ? `OpenAI (${process.env.OPENAI_MODEL ?? "gpt-4o-mini"})`
    : process.env.ANTHROPIC_API_KEY
      ? `Anthropic (${process.env.ANTHROPIC_MODEL ?? "claude-3-5-sonnet-latest"})`
      : process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY
        ? `Gemini (${process.env.GEMINI_MODEL ?? "gemini-2.0-flash"})`
        : "not configured";

  const contextPreview = [
    { label: "Student", value: `${profile?.fullName ?? "Ansh Tyagi"} · ${profile?.semester ?? "IV"} · ${profile?.branch ?? "ECE"}` },
    { label: "Target exam", value: profile?.targetExam ?? "GATE 2028" },
    { label: "Curriculum weight", value: `${overview.overallPercent}% overall` },
    { label: "GATE progress", value: `${overview.gatePercent}% · ${overview.gateTopicsStarted}/${overview.gateTopicsTotal} topics started` },
    { label: "Study time", value: `today ${hoursLabel(overview.todayMinutes)} · week ${hoursLabel(overview.weekMinutes)}` },
    { label: "Tasks", value: `${overview.completedTasks} completed · ${overview.pendingTasks} pending` },
    { label: "Habits", value: `${overview.habitStreak}d streak · ${analytics.consistency}% 30-day consistency` },
    { label: "Academics", value: `CGPA ${overview.cgpa.cgpa.toFixed(2)} (${overview.cgpa.semesters.length} SGPAs recorded)` },
    { label: "Weak topics", value: `${overview.weakTopics.length} flagged` },
    { label: "Mock tests", value: mocks.length ? `${mocks.length} recorded` : "none recorded" },
    { label: "DSA", value: `${dsa.filter((d) => d.status === "solved" || d.status === "mastered").length}/${dsa.length} solved` },
    { label: "Projects", value: `${projects.length} tracked` },
    { label: "Excluded", value: "Journal, mood, voice diary" },
  ];

  return (
    <div className="space-y-7">
      <header className="relative overflow-hidden rounded-3xl border border-white/8 bg-gradient-to-br from-graphite/80 via-midnight/70 to-void/90 p-6 sm:p-8" data-reveal>
        <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-magenta/25 blur-3xl" />
        <div className="grid-lines pointer-events-none absolute inset-0 opacity-30" />
        <p className="font-display text-[0.62rem] tracking-[0.3em] text-cyber uppercase">AI Mentor</p>
        <h1 className="mt-3 text-2xl font-semibold sm:text-3xl">
          <span className="text-gradient">A learning companion with your real data</span>
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted">
          The mentor receives a structured summary of your ASCEND records — progress, study time, tasks, mocks, weak topics, roadmap
          milestones and project status — so its advice is specific to you. Requests are proxied server-side; API keys never reach the browser.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Badge tone={providerConfigured ? "success" : "warn"}>{providerConfigured ? `Provider: ${providerName}` : "Provider key not configured"}</Badge>
          <Badge tone="cyan">Private data excluded</Badge>
          <Badge tone="violet">Server-side proxy: /api/mentor</Badge>
        </div>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Context signals" value={contextPreview.length - 1} sub="Live database facts sent with each prompt" accent="#C05BFF" />
        <StatCard label="Provider" value={providerConfigured ? "ready" : "needs key"} sub={providerConfigured ? providerName : "Set OPENAI_API_KEY / ANTHROPIC_API_KEY / GEMINI_API_KEY"} accent="#4285FF" />
        <StatCard label="Mentor capabilities" value={11} sub="Explain, plan, analyse, debug, recommend" accent="#26D9FF" />
        <StatCard label="Privacy mode" value="strict" sub="Journal, mood and voice audio never sent" accent="#8657FF" />
      </div>

      <MentorChat contextPreview={contextPreview} providerConfigured={providerConfigured} />

      <Panel>
        <SectionTitle title="What the mentor can do" subtitle="Every capability works from your real records — not from generic templates." />
        <div className="grid gap-3 text-xs text-muted sm:grid-cols-2 lg:grid-cols-3">
          {[
            "Explain technical concepts across GATE ECE subjects and C++/Python/DSA",
            "Generate practice questions that you can save directly into the question bank",
            "Review study progress and weekly consistency",
            "Recommend the next learning topics from your weak-topic flags",
            "Analyse mock tests and identify preparation gaps",
            "Generate a weekly study plan that fits your available time",
            "Help debug code and reason about complexity",
            "Suggest project improvements and portfolio next steps",
            "Answer academic questions on Semester IV subjects",
            "Draft revision schedules around spaced repetition",
            "Turn daily reviews into actionable adjustments",
          ].map((capability) => (
            <p key={capability} className="rounded-xl border border-white/8 bg-white/[0.02] px-3 py-2 leading-relaxed">
              {capability}
            </p>
          ))}
        </div>
      </Panel>
    </div>
  );
}
