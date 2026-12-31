import Link from "next/link";
import { ArrowUpRight, Clock, Flame, ListChecks, Target, Timer, TrendingUp } from "lucide-react";
import TaskBoard from "@/components/task-board";
import ProgressCorePanel from "@/components/progress-core-panel";
import { AreaTrend, DonutSplit } from "@/components/charts";
import { Badge, Empty, Meter, Panel, ProgressRing, SectionTitle, StatCard, Sparkline, KeyValue } from "@/components/ui";
import { requireUser, getProfile } from "@/lib/auth";
import { getOverview, getUpcomingDeadlines, getRoadmapMonths, getSubjects } from "@/lib/queries";
import { DEPT_META, deptName, hoursLabel, monthName, nowIST, prettyDate, todayIST } from "@/lib/utils";

export const dynamic = "force-dynamic";

const MOTIVATION = [
  "Consistency compounds. One honest session today beats five imagined tomorrow.",
  "The syllabus is finite. Your attention is the only real constraint.",
  "Depth beats coverage — finish one topic properly instead of skimming five.",
  "You are not behind. You are early, if you start now.",
  "Every mock test is a diagnostic, not a verdict.",
  "Hardware or software — the discipline to build things is the same.",
  "Write the code, derive the equation, log the session. Progress is recorded.",
  "Future you is built from the next two hours.",
  "GATE 2028 is a project. Treat it like an engineer.",
  "Small steps, brutally repeated.",
  "Confidence is a byproduct of evidence. Collect evidence.",
  "You compete with yesterday's version of yourself.",
  "Clarity comes from action, not from planning the perfect plan.",
  "Protect the deep-work block. Everything else can move.",
];

export default async function CommandCenterPage() {
  const user = await requireUser();
  const [overview, deadlines, profile, subjectRows, months] = await Promise.all([
    getOverview(user.id),
    getUpcomingDeadlines(user.id),
    getProfile(user.id),
    getSubjects(user.id),
    getRoadmapMonths(user.id),
  ]);

  const clock = nowIST();
  const dayOfYear = Math.floor((Date.parse(clock.date) - Date.parse(`${clock.date.slice(0, 4)}-01-01`)) / 86400000);
  const motivation = MOTIVATION[dayOfYear % MOTIVATION.length];

  const subjectNames = new Map(subjectRows.map((s) => [s.id, s.name]));
  const slices = overview.deptProgress.slice(0, 8).map((dept) => ({
    label: DEPT_META[dept.dept]?.short ?? dept.dept,
    percent: dept.percent,
    accent: DEPT_META[dept.dept]?.accent ?? "#4285FF",
  }));

  const todayDone = overview.todayTasks.filter((t) => t.status === "done").length;
  const priorities = overview.todayTasks
    .filter((t) => t.status !== "done")
    .sort((a, b) => ["high", "medium", "low"].indexOf(a.priority) - ["high", "medium", "low"].indexOf(b.priority))
    .slice(0, 3);

  const upcomingMonths = months.filter((m) => m.month >= Number(clock.date.slice(5, 7))).slice(0, 4);
  const futureTimeline = [
    { label: "GATE 2028", detail: "Target examination — full syllabus + mock cycle", accent: "#4285FF" },
    ...upcomingMonths.map((m) => ({ label: `${monthName(m.month)} 2027 — ${m.headline}`, detail: m.milestone, accent: "#8657FF" })),
    { label: "IIT M.Tech → semiconductor / GPU / software", detail: profile?.careerVision ?? "", accent: "#26D9FF" },
  ];

  const weeklyChart = overview.series.map((s) => ({ day: s.day.slice(5), minutes: s.minutes, tasks: s.tasksDone }));
  const monthlyChart = overview.last30.map((s) => ({ day: s.day.slice(5), minutes: s.minutes }));
  const distribution = overview.learningDistribution.map((d) => ({ dept: deptName(d.dept), minutes: d.minutes }));

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-3xl border border-white/8 bg-gradient-to-br from-graphite/80 via-midnight/70 to-void/90 p-6 sm:p-8" data-reveal>
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-electric/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-28 left-1/4 h-64 w-64 rounded-full bg-neon/15 blur-3xl" />
        <div className="grid-lines pointer-events-none absolute inset-0 opacity-30" />
        <div className="relative flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="font-display text-[0.62rem] tracking-[0.32em] text-cyber uppercase">
              {clock.weekday} · {prettyDate(clock.date)} · {clock.time} IST
            </p>
            <h1 className="mt-3 text-3xl font-semibold leading-tight sm:text-4xl">
              <span className="text-gradient">Welcome back, {profile?.fullName.split(" ")[0] ?? "Ansh"}.</span>
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted">{motivation}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Badge tone="blue">{profile?.degree} · {profile?.branch}</Badge>
              <Badge tone="violet">{profile?.semester} · {profile?.academicYear}</Badge>
              <Badge tone="cyan">Target: {profile?.targetExam}</Badge>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <ProgressRing value={overview.overallPercent} size={124} accent="#4285FF" label="curriculum" />
            <div className="space-y-1.5 text-xs text-muted">
              <p><span className="text-soft/90">{overview.gateTopicsStarted}/{overview.gateTopicsTotal}</span> GATE topics started</p>
              <p><span className="text-soft/90">{overview.dsaSolved}</span> DSA problems solved</p>
              <p><span className="text-soft/90">{overview.cgpa.cgpa.toFixed(2)}</span> computed CGPA</p>
              <p><span className="text-soft/90">{overview.habitStreak}</span> day habit streak</p>
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-5 lg:grid-cols-[0.95fr_1.05fr]">
        <Panel glow className="relative overflow-hidden">
          <SectionTitle
            title="Development core"
            subtitle="This 3D object is driven by your real curriculum weight across every department. Complete topics and it evolves."
          />
          <ProgressCorePanel percent={overview.overallPercent} slices={slices} height={340} />
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {overview.deptProgress.slice(0, 8).map((dept) => (
              <div key={dept.dept} className="rounded-xl border border-white/8 bg-white/[0.02] px-3 py-2">
                <p className="text-[0.58rem] uppercase tracking-[0.14em] text-muted">{deptName(dept.dept)}</p>
                <p className="mt-0.5 text-sm font-semibold" style={{ color: DEPT_META[dept.dept]?.accent }}>
                  {dept.percent}%
                </p>
                <p className="text-[0.56rem] text-muted">{dept.started}/{dept.total} started</p>
              </div>
            ))}
          </div>
        </Panel>

        <div className="space-y-5">
          <Panel>
            <SectionTitle
              title="Today's mission"
              subtitle="Plan, edit and complete tasks. Everything is stored in PostgreSQL."
              right={<Badge tone={todayDone === overview.todayTasks.length && overview.todayTasks.length > 0 ? "success" : "cyan"}>{todayDone}/{overview.todayTasks.length} done</Badge>}
            />
            <TaskBoard
              tasks={overview.allTasks.map((t) => ({
                id: t.id,
                title: t.title,
                department: t.department,
                subject: t.subject,
                topic: t.topic,
                priority: t.priority,
                estimatedMinutes: t.estimatedMinutes,
                dueDate: t.dueDate,
                dueTime: t.dueTime,
                status: t.status,
                notes: t.notes,
              }))}
              defaultDate={todayIST()}
            />
          </Panel>
        </div>
      </section>

      <section>
        <SectionTitle title="Live performance" subtitle="Every figure below is aggregated from your own records in real time." />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          <StatCard label="Study time today" value={hoursLabel(overview.todayMinutes)} sub={`Yesterday ${hoursLabel(overview.yesterdayMinutes)}`} accent="#4285FF" icon={<Clock className="h-4 w-4" />} />
          <StatCard label="This week" value={hoursLabel(overview.weekMinutes)} sub="Since Monday (IST)" accent="#26D9FF" icon={<TrendingUp className="h-4 w-4" />} />
          <StatCard label="This month" value={hoursLabel(overview.monthMinutes)} sub="Calendar month" accent="#8657FF" icon={<Timer className="h-4 w-4" />} />
          <StatCard label="Tasks completed" value={overview.completedTasks} sub={`${overview.pendingTasks} pending or overdue`} accent="#7FE6FF" icon={<ListChecks className="h-4 w-4" />} />
          <StatCard label="Habit streak" value={`${overview.habitStreak}d`} sub={`${overview.habitToday}/${overview.activeHabits.length} checked in today`} accent="#C05BFF" icon={<Flame className="h-4 w-4" />} />
          <StatCard label="GATE preparation" value={`${overview.gatePercent}%`} sub={`${overview.gateTopicsStarted}/${overview.gateTopicsTotal} topics started`} accent="#4285FF" icon={<Target className="h-4 w-4" />} />
          <StatCard label="DSA progress" value={`${overview.dsaPercent}%`} sub={`${overview.dsaSolved}/${overview.dsaTotal} LeetCode solved`} accent="#26D9FF" />
          <StatCard label="Python progress" value={`${overview.pythonPercent}%`} sub="Python curriculum weight" accent="#8657FF" />
          <StatCard label="AI / ML progress" value={`${overview.aiPercent}%`} sub="Maths → ML → deep learning" accent="#C05BFF" />
          <StatCard label="College progress" value={`${overview.collegePercent}%`} sub="Semester IV syllabus" accent="#4285FF" />
          <StatCard label="Semiconductor & hardware" value={`${overview.hardwarePercent}%`} sub="Digital, HDL, VLSI, GPU" accent="#26D9FF" />
          <StatCard label="Focus sessions" value={overview.pomodoroCount} sub={`${hoursLabel(overview.pomodoroMinutes)} in the Focus Chamber`} accent="#7FE6FF" />
        </div>
      </section>

      <section className="grid gap-5 lg:grid-cols-3">
        <Panel>
          <SectionTitle title="Yesterday vs today" />
          <div className="space-y-3">
            <div>
              <div className="mb-1 flex justify-between text-xs text-muted">
                <span>Today</span>
                <span className="text-soft">{hoursLabel(overview.todayMinutes)}</span>
              </div>
              <Meter value={Math.min(100, (overview.todayMinutes / 240) * 100)} accent="#26D9FF" />
            </div>
            <div>
              <div className="mb-1 flex justify-between text-xs text-muted">
                <span>Yesterday</span>
                <span className="text-soft">{hoursLabel(overview.yesterdayMinutes)}</span>
              </div>
              <Meter value={Math.min(100, (overview.yesterdayMinutes / 240) * 100)} accent="#8657FF" />
            </div>
            <div className="hairline pt-3">
              <KeyValue label="Today's tasks done" value={todayDone} />
              <KeyValue label="Today's review written" value={overview.todayReview ? "Yes" : "Not yet"} />
              <KeyValue label="Yesterday's review" value={overview.yesterdayReview ? `Rated ${overview.yesterdayReview.rating}/10` : "—"} />
              <KeyValue label="Mock average" value={`${Math.round(overview.mockAverage)}%`} />
            </div>
          </div>
        </Panel>

        <Panel>
          <SectionTitle title="Today's top 3 priorities" />
          {priorities.length === 0 ? (
            <Empty title="No pending priorities for today" hint="Add tasks in Today's mission to build your priority list." />
          ) : (
            <ol className="space-y-3">
              {priorities.map((task, index) => (
                <li key={task.id} className="flex gap-3 rounded-xl border border-white/8 bg-white/[0.02] px-3 py-2.5">
                  <span className="font-display text-sm text-cyber">0{index + 1}</span>
                  <div className="min-w-0">
                    <p className="text-sm text-soft/90">{task.title}</p>
                    <p className="mt-0.5 text-[0.66rem] text-muted">
                      {deptName(task.department)} · {hoursLabel(task.estimatedMinutes)} · {task.priority} priority
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </Panel>

        <Panel>
          <SectionTitle title="Weak topic radar" right={<Link href="/analytics" className="text-[0.66rem] text-cyber hover:underline">Analytics →</Link>} />
          {overview.weakTopics.length === 0 ? (
            <Empty title="No weak topics flagged yet" hint="Flag topics as weak inside GATE 2028 / curriculum trackers, or they appear automatically when confidence is 2 or lower." />
          ) : (
            <ul className="space-y-2">
              {overview.weakTopics.map((topic) => (
                <li key={topic.id} className="flex items-center justify-between gap-3 rounded-xl border border-amber-400/20 bg-amber-400/5 px-3 py-2">
                  <div className="min-w-0">
                    <p className="truncate text-xs text-soft/90">{topic.name}</p>
                    <p className="text-[0.6rem] text-muted">{subjectNames.get(topic.subjectId) ?? deptName(topic.department)} · confidence {topic.confidence}/5</p>
                  </div>
                  <Badge tone="warn">{topic.stage.replace("_", " ")}</Badge>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </section>

      <section className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
        <Panel>
          <SectionTitle title="Weekly performance" subtitle="Study minutes and completed tasks across the current week." right={<Badge tone="cyan">{hoursLabel(overview.weekMinutes)}</Badge>} />
          <AreaTrend data={weeklyChart} xKey="day" yKey="minutes" accent="#4285FF" unit=" min" height={210} />
          <div className="mt-4 grid grid-cols-7 gap-1.5">
            {overview.series.map((day) => (
              <div key={day.day} className="rounded-lg border border-white/8 bg-white/[0.02] px-2 py-1.5 text-center">
                <p className="text-[0.56rem] uppercase tracking-[0.1em] text-muted">{day.day.slice(8)}</p>
                <p className="mt-0.5 text-[0.68rem] text-soft">{hoursLabel(day.minutes)}</p>
              </div>
            ))}
          </div>
        </Panel>
        <Panel>
          <SectionTitle title="Monthly progress" subtitle="Study minutes, last 30 days." right={<Badge tone="violet">{hoursLabel(overview.monthMinutes)}</Badge>} />
          <div className="h-[120px]">
            <Sparkline points={overview.last30.map((d) => d.minutes)} accent="#8657FF" height={110} />
          </div>
          <AreaTrend data={monthlyChart} xKey="day" yKey="minutes" accent="#8657FF" unit=" min" height={130} />
        </Panel>
      </section>

      <section className="grid gap-5 lg:grid-cols-3">
        <Panel>
          <SectionTitle title="Learning distribution" subtitle="Time split by department." />
          {distribution.length === 0 ? (
            <Empty title="No study sessions logged yet" hint="Log sessions in Daily Performance or complete a Focus Chamber session." />
          ) : (
            <DonutSplit data={distribution} nameKey="dept" valueKey="minutes" />
          )}
        </Panel>

        <Panel>
          <SectionTitle title="Upcoming deadlines" />
          {deadlines.length === 0 ? (
            <Empty title="No upcoming deadlines" hint="Add tasks and academic events with future dates to populate this list." />
          ) : (
            <ul className="space-y-2">
              {deadlines.map((item) => (
                <li key={`${item.kind}-${item.label}-${item.date}`}>
                  <Link href={item.href} className="flex items-center justify-between gap-3 rounded-xl border border-white/8 bg-white/[0.02] px-3 py-2 transition-colors hover:border-cyber/40">
                    <div className="min-w-0">
                      <p className="truncate text-xs text-soft/90">{item.label}</p>
                      <p className="text-[0.6rem] uppercase tracking-[0.12em] text-muted">{item.kind}</p>
                    </div>
                    <span className="shrink-0 text-[0.66rem] text-cyber">{prettyDate(item.date)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel>
          <SectionTitle title="Recent activity" />
          {overview.activity.length === 0 ? (
            <Empty title="No activity recorded yet" hint="Completing tasks, logging sessions and saving reviews appear here." />
          ) : (
            <ol className="relative space-y-3 border-l border-white/10 pl-4">
              {overview.activity.slice(0, 8).map((entry) => (
                <li key={entry.id} className="relative">
                  <span className="absolute -left-[21px] top-1.5 h-2 w-2 rounded-full bg-cyber shadow-[0_0_10px_rgba(38,217,255,0.8)]" />
                  <p className="text-xs text-soft/90">{entry.title}</p>
                  <p className="text-[0.62rem] text-muted">
                    {entry.detail ? `${entry.detail} · ` : ""}
                    {new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }).format(entry.createdAt)}
                  </p>
                </li>
              ))}
            </ol>
          )}
        </Panel>
      </section>

      <section>
        <SectionTitle title="Future self timeline" subtitle="Your declared path and the 2027 milestones you have planned." right={<Link href="/roadmap" className="inline-flex items-center gap-1 text-[0.68rem] text-cyber hover:underline">Open roadmap <ArrowUpRight className="h-3 w-3" /></Link>} />
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {futureTimeline.map((node, index) => (
            <div key={`${node.label}-${index}`} className="glass relative overflow-hidden rounded-2xl p-4" data-reveal>
              <div className="pointer-events-none absolute -right-8 -top-10 h-24 w-24 rounded-full opacity-30 blur-2xl" style={{ background: node.accent }} />
              <p className="font-display text-[0.58rem] tracking-[0.22em] uppercase" style={{ color: node.accent }}>
                {index === 0 ? "Now → target" : `Milestone ${index}`}
              </p>
              <p className="mt-1.5 text-sm font-medium text-soft">{node.label}</p>
              <p className="mt-1 text-[0.68rem] leading-relaxed text-muted">{node.detail || "No milestone description set yet."}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
