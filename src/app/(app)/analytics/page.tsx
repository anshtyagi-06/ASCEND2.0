import { Activity, BrainCircuit, ChartLine, Flame, Target } from "lucide-react";
import { AreaTrend, BarSeries, DonutSplit, MultiLine, RadarSubjects } from "@/components/charts";
import { Badge, Empty, KeyValue, Meter, Panel, ProgressRing, SectionTitle, StatCard } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { getAnalytics, getOverview, getSubjects } from "@/lib/queries";
import { DEPT_META, avg, deptName, hoursLabel, prettyDate, todayIST } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AnalyticsPage() {
  const user = await requireUser();
  const [analytics, overview, subjects] = await Promise.all([getAnalytics(user.id), getOverview(user.id), getSubjects(user.id)]);
  const today = todayIST();
  const monthPrefix = today.slice(0, 7);
  const subjectNames = new Map(subjects.map((s) => [s.id, s.name]));

  const totalStudy = analytics.sessions.reduce((sum, session) => sum + session.durationMinutes, 0);
  const avgDaily = analytics.daily.length ? avg(analytics.daily.map((day) => day.minutes)) : 0;
  const bestDay = analytics.daily.reduce((best, day) => (day.minutes > best.minutes ? day : best), { day: today, minutes: 0, tasksDone: 0 });
  const activeDays = new Set(analytics.sessions.map((session) => session.day)).size;
  const tasksDone = analytics.taskRows.filter((task) => task.status === "done").length;
  const tasksPending = analytics.taskRows.filter((task) => task.status !== "done").length;
  const reviews = analytics.reviews;
  const ratedReviews = reviews.filter((review) => review.rating > 0);
  const avgRating = ratedReviews.length ? avg(ratedReviews.map((review) => review.rating)) : 0;
  const monthSessions = analytics.sessions.filter((session) => session.day.startsWith(monthPrefix));
  const monthMinutes = monthSessions.reduce((sum, session) => sum + session.durationMinutes, 0);
  const dsaSolved = analytics.topicRows.filter((topic) => topic.department === "dsa").length;
  void dsaSolved;

  const dailyReport = {
    studyMinutes: analytics.daily[analytics.daily.length - 1]?.minutes ?? 0,
    tasksDone: analytics.daily[analytics.daily.length - 1]?.tasksDone ?? 0,
    review: overview.todayReview,
    habitCheckins: overview.habitToday,
  };
  const weekMinutes = analytics.weekly[analytics.weekly.length - 1]?.minutes ?? 0;

  const departmentDonut = analytics.deptMinutes.map((entry) => ({ dept: deptName(entry.dept), minutes: entry.minutes }));
  const weeklyBars = analytics.weekly.map((week) => ({ week: week.week.slice(5), hours: Math.round((week.minutes / 60) * 10) / 10 }));

  return (
    <div className="space-y-7">
      <header className="relative overflow-hidden rounded-3xl border border-white/8 bg-gradient-to-br from-graphite/80 via-midnight/70 to-void/90 p-6 sm:p-8" data-reveal>
        <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-electric/20 blur-3xl" />
        <div className="grid-lines pointer-events-none absolute inset-0 opacity-30" />
        <p className="font-display text-[0.62rem] tracking-[0.3em] text-cyber uppercase">Analytics &amp; Intelligence</p>
        <h1 className="mt-3 text-2xl font-semibold sm:text-3xl">
          <span className="text-gradient">Your performance intelligence centre</span>
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted">
          Every chart and metric here is computed from your own records: study sessions, tasks, habits, curriculum stages, mock tests and
          daily reviews. Nothing is estimated, sampled or simulated.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Badge tone="cyan">{analytics.sessions.length} study sessions</Badge>
          <Badge tone="violet">{activeDays} active days</Badge>
          <Badge tone="blue">{hoursLabel(totalStudy)} total study time</Badge>
        </div>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Consistency score" value={`${analytics.consistency}%`} sub="Habit check-ins vs possible, last 30 days" accent="#26D9FF" icon={<Flame className="h-4 w-4" />} />
        <StatCard label="Average daily study" value={hoursLabel(Math.round(avgDaily))} sub={`Best day: ${prettyDate(bestDay.day)} (${hoursLabel(bestDay.minutes)})`} accent="#4285FF" icon={<ChartLine className="h-4 w-4" />} />
        <StatCard label="Task completion" value={`${tasksDone}/${tasksDone + tasksPending}`} sub={`${tasksPending} pending or overdue`} accent="#8657FF" icon={<Target className="h-4 w-4" />} />
        <StatCard label="Average self-rating" value={avgRating ? `${avgRating.toFixed(1)}/10` : "—"} sub={`${ratedReviews.length} daily reviews written`} accent="#C05BFF" icon={<Activity className="h-4 w-4" />} />
      </div>

      <section className="grid gap-5 lg:grid-cols-3">
        <Panel className="lg:col-span-2">
          <SectionTitle title="Study minutes — last 14 days" subtitle="Daily aggregated minutes from logged sessions and Focus Chamber blocks." />
          <AreaTrend data={analytics.daily.map((day) => ({ day: day.day.slice(5), minutes: day.minutes }))} xKey="day" yKey="minutes" accent="#4285FF" height={220} unit=" min" />
        </Panel>
        <Panel>
          <SectionTitle title="Consistency score" subtitle="Completed habit check-ins divided by possible check-ins over the last 30 days." />
          <div className="flex flex-col items-center gap-3 py-4">
            <ProgressRing value={analytics.consistency} size={150} accent="#26D9FF" trackAccent="#8657FF" label="30-day" />
            <p className="text-center text-[0.68rem] leading-relaxed text-muted">
              {analytics.consistency >= 80
                ? "Excellent consistency — the system is becoming automatic."
                : analytics.consistency >= 50
                  ? "Solid rhythm. Pick two keystone habits and protect them daily."
                  : "Consistency is the current bottleneck. Reduce the number of habits and win the daily minimum."}
            </p>
          </div>
        </Panel>
      </section>

      <section className="grid gap-5 lg:grid-cols-2">
        <Panel>
          <SectionTitle title="Weekly study trend" subtitle="Last 8 weeks, hours per week." />
          <BarSeries data={weeklyBars} xKey="week" yKey="hours" accent="#26D9FF" height={220} unit=" h" />
        </Panel>
        <Panel>
          <SectionTitle title="Learning distribution" subtitle="Where your study time actually went." />
          {departmentDonut.length ? <DonutSplit data={departmentDonut} nameKey="dept" valueKey="minutes" height={250} /> : <Empty title="No study sessions yet" />}
        </Panel>
      </section>

      <section className="grid gap-5 lg:grid-cols-[1fr_1fr]">
        <Panel>
          <SectionTitle title="GATE subject radar" subtitle="Weighted completion per subject, plus weak-topic counts." />
          {analytics.radar.length ? <RadarSubjects data={analytics.radar} height={330} /> : <Empty title="No GATE subjects found" />}
        </Panel>
        <Panel>
          <SectionTitle title="Weak topic radar" subtitle="Flagged weak, or confidence ≤ 2 after starting." />
          {overview.weakTopics.length === 0 ? (
            <Empty title="No weak topics flagged" hint="Flag topics in the curriculum trackers, or lower their confidence rating to surface them here." />
          ) : (
            <div className="space-y-2">
              {overview.weakTopics.map((topic) => (
                <div key={topic.id} className="rounded-xl border border-amber-400/25 bg-amber-400/5 px-3 py-2">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-xs text-soft/90">{topic.name}</p>
                    <Badge tone="warn">confidence {topic.confidence}/5</Badge>
                  </div>
                  <p className="mt-1 text-[0.62rem] text-muted">
                    {subjectNames.get(topic.subjectId) ?? deptName(topic.department)} · stage {topic.stage.replace("_", " ")}
                  </p>
                  <div className="mt-1.5">
                    <Meter value={(topic.confidence / 5) * 100} accent="#F59E0B" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </section>

      <section className="grid gap-5 lg:grid-cols-3">
        <Panel>
          <SectionTitle title="DSA by difficulty" />
          <div className="space-y-3">
            {analytics.dsaByDifficulty.map((row) => (
              <div key={row.difficulty}>
                <div className="mb-1 flex justify-between text-xs text-muted">
                  <span className="capitalize">{row.difficulty}</span>
                  <span className="text-soft">
                    {row.solved}/{row.total}
                  </span>
                </div>
                <Meter value={row.total ? (row.solved / row.total) * 100 : 0} accent={row.difficulty === "easy" ? "#26D9FF" : row.difficulty === "medium" ? "#F59E0B" : "#F43F5E"} />
              </div>
            ))}
          </div>
          <p className="mt-3 text-[0.66rem] text-muted">
            Tracked problems: {analytics.dsaByDifficulty.reduce((sum, row) => sum + row.total, 0)}. Add problems in the C++ &amp; DSA lab.
          </p>
        </Panel>

        <Panel>
          <SectionTitle title="Mock test trend" subtitle="Percentage score per recorded test." />
          {analytics.mockTrend.length ? (
            <BarSeries data={analytics.mockTrend.slice(-8)} xKey="date" yKey="percent" accent="#8657FF" height={180} unit="%" />
          ) : (
            <Empty title="No mock tests recorded" hint="Record tests from GATE 2028 or save a quiz session from the Question Bank." />
          )}
        </Panel>

        <Panel>
          <SectionTitle title="Focus & habits" />
          <KeyValue label="Focus sessions completed" value={analytics.pomodoros} />
          <KeyValue label="Active habits tracked" value={analytics.habitRows.length} />
          <KeyValue label="Habit check-ins" value={analytics.completions.length} />
          <KeyValue label="Current streak" value={`${overview.habitStreak} days`} />
          <KeyValue label="Communication sessions" value={analytics.communication.length} />
          <KeyValue label="DSA problems solved" value={overview.dsaSolved} />
        </Panel>
      </section>

      <section className="grid gap-5 lg:grid-cols-2">
        <Panel>
          <SectionTitle title="Daily report" subtitle={`Snapshot for ${prettyDate(today)}`} />
          <KeyValue label="Study time today" value={hoursLabel(dailyReport.studyMinutes)} />
          <KeyValue label="Tasks completed today" value={dailyReport.tasksDone} />
          <KeyValue label="Habit check-ins today" value={`${dailyReport.habitCheckins}/${overview.activeHabits.length}`} />
          <KeyValue label="Daily review" value={dailyReport.review ? `Rated ${dailyReport.review.rating}/10` : "Not written"} />
          <KeyValue label="Revisions due" value={overview.dueRevisions.length} />
        </Panel>
        <Panel>
          <SectionTitle title="Weekly & monthly report" />
          <KeyValue label="Study time this week" value={hoursLabel(weekMinutes)} />
          <KeyValue label="Study time this month" value={hoursLabel(monthMinutes)} />
          <KeyValue label="Sessions this month" value={monthSessions.length} />
          <KeyValue label="Curriculum weight" value={`${overview.overallPercent}%`} />
          <KeyValue label="Computed CGPA" value={overview.cgpa.cgpa.toFixed(2)} />
        </Panel>
      </section>

      <section>
        <SectionTitle title="Study time vs task completion" subtitle="Two independent signals — the gap between them is where planning and execution separate." />
        <Panel>
          <MultiLine
            data={analytics.daily.map((day) => ({ day: day.day.slice(5), minutes: day.minutes, tasks: day.tasksDone * 30 }))}
            xKey="day"
            series={[
              { key: "minutes", label: "Study minutes", accent: "#4285FF" },
              { key: "tasks", label: "Tasks × 30 min", accent: "#26D9FF" },
            ]}
            height={240}
          />
          <p className="mt-2 text-[0.66rem] text-muted">Tasks are scaled by 30 minutes only so both series are visible on one axis.</p>
        </Panel>
      </section>

      <section>
        <SectionTitle title="Department summary" subtitle="Weighted curriculum completion per department." />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {overview.deptProgress.map((dept) => (
            <div key={dept.dept} className="glass rounded-2xl p-4" data-reveal>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs uppercase tracking-[0.16em] text-muted">{deptName(dept.dept)}</p>
                  <p className="mt-1 text-2xl font-semibold" style={{ color: DEPT_META[dept.dept]?.accent }}>
                    {dept.percent}%
                  </p>
                </div>
                <BrainCircuit className="h-4 w-4" style={{ color: DEPT_META[dept.dept]?.accent }} />
              </div>
              <div className="mt-3">
                <Meter value={dept.percent} accent={DEPT_META[dept.dept]?.accent ?? "#4285FF"} />
              </div>
              <p className="mt-2 text-[0.62rem] text-muted">
                {dept.started}/{dept.total} started · {dept.mastered} revised or mastered{dept.weak ? ` · ${dept.weak} weak` : ""}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
