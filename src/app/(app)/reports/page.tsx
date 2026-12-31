import { FileText } from "lucide-react";
import { ConfirmAction, ModalForm } from "@/components/forms";
import { Badge, Empty, KeyValue, Panel, SectionTitle, StatCard } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { getAnalytics, getMonthlyReports, getOverview } from "@/lib/queries";
import { deleteMonthlyReport, generateMonthlyReport } from "@/lib/actions";
import { hoursLabel, monthName, prettyDate, todayIST } from "@/lib/utils";

export const dynamic = "force-dynamic";

const MONTH_OPTIONS = Array.from({ length: 12 }, (_, index) => ({
  value: String(index + 1),
  label: monthName(index + 1),
}));

export default async function ReportsPage() {
  const user = await requireUser();
  const [overview, analytics, reports] = await Promise.all([getOverview(user.id), getAnalytics(user.id), getMonthlyReports(user.id)]);
  const today = todayIST();
  const currentYear = Number(today.slice(0, 4));

  const totalStudy = analytics.sessions.reduce((sum, session) => sum + session.durationMinutes, 0);
  const totalSessions = analytics.sessions.length;
  const tasksDone = overview.completedTasks;
  const topicsStarted = analytics.topicRows.filter((topic) => topic.stage !== "not_started").length;
  const topicsMastered = analytics.topicRows.filter((topic) => topic.stage === "mastered" || topic.stage === "revised").length;
  const ratedReviews = analytics.reviews.filter((review) => review.rating > 0);
  const avgRating = ratedReviews.length ? ratedReviews.reduce((sum, review) => sum + review.rating, 0) / ratedReviews.length : 0;

  const yearOptions = [currentYear, currentYear - 1, 2027, 2028].filter((year, index, list) => list.indexOf(year) === index);

  return (
    <div className="space-y-7">
      <header className="relative overflow-hidden rounded-3xl border border-white/8 bg-gradient-to-br from-graphite/80 via-midnight/70 to-void/90 p-6 sm:p-8" data-reveal>
        <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-neon/25 blur-3xl" />
        <div className="grid-lines pointer-events-none absolute inset-0 opacity-30" />
        <p className="font-display text-[0.62rem] tracking-[0.3em] text-cyber uppercase">Monthly &amp; Yearly Reports</p>
        <h1 className="mt-3 text-2xl font-semibold sm:text-3xl">
          <span className="text-gradient">Monthly Ansh Report</span>
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted">
          Generate a snapshot for any month: study hours, tasks completed, habit consistency, topics advanced, DSA problems solved, review
          ratings and mock averages — all computed from the database at generation time and stored so you can compare months later.
        </p>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Saved reports" value={reports.length} sub="Generated monthly snapshots" accent="#C05BFF" icon={<FileText className="h-4 w-4" />} />
        <StatCard label="Lifetime study time" value={hoursLabel(totalStudy)} sub={`${totalSessions} sessions logged`} accent="#4285FF" />
        <StatCard label="Topics advanced" value={`${topicsStarted}`} sub={`${topicsMastered} revised or mastered`} accent="#26D9FF" />
        <StatCard label="Tasks completed" value={tasksDone} sub={`Average day rating ${avgRating ? avgRating.toFixed(1) : "—"}/10`} accent="#8657FF" />
      </div>

      <section className="grid gap-5 lg:grid-cols-[0.9fr_1.1fr]">
        <Panel>
          <SectionTitle
            title="Generate a report"
            subtitle="Pick a month and ASCEND computes the snapshot from real records."
            right={
              <ModalForm
                trigger="Generate report"
                title="Generate monthly report"
                action={generateMonthlyReport}
                submitLabel="Generate snapshot"
                fields={[
                  { name: "year", label: "Year", type: "select", defaultValue: String(currentYear), options: yearOptions.map((year) => ({ value: String(year), label: String(year) })) },
                  { name: "month", label: "Month", type: "select", defaultValue: today.slice(5, 7), options: MONTH_OPTIONS },
                ]}
              />
            }
          />
          <div className="space-y-2 text-xs leading-relaxed text-muted">
            <p>A report stores these metrics:</p>
            <ul className="space-y-1">
              <li>· Study minutes and session count for the month</li>
              <li>· Tasks completed, habit check-ins and habit consistency</li>
              <li>· Curriculum topics started and DSA problems solved in that month</li>
              <li>· Average daily review rating and number of reviews written</li>
              <li>· Mock test count and average percentage</li>
              <li>· Per-department study minutes</li>
            </ul>
            <p className="pt-2">Reports are upserted per month, so regenerating refreshes the numbers with the latest data.</p>
          </div>
        </Panel>

        <Panel>
          <SectionTitle title="Yearly summary" subtitle={`Everything recorded so far in ${currentYear} (all-time totals shown when no dated data exists).`} />
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <KeyValue label="Total study time" value={hoursLabel(totalStudy)} />
              <KeyValue label="Study sessions" value={totalSessions} />
              <KeyValue label="Tasks completed" value={tasksDone} />
            </div>
            <div>
              <KeyValue label="Topics started" value={topicsStarted} />
              <KeyValue label="Topics mastered" value={topicsMastered} />
              <KeyValue label="Daily reviews" value={ratedReviews.length} />
            </div>
          </div>
          <div className="mt-4">
            <SectionTitle title="Department totals" />
            <div className="space-y-1.5">
              {overview.learningDistribution.length === 0 ? (
                <p className="text-xs text-muted">No study sessions logged yet.</p>
              ) : (
                overview.learningDistribution.map((entry) => (
                  <div key={entry.dept} className="flex items-center justify-between gap-3 text-xs text-muted">
                    <span>{entry.dept}</span>
                    <span className="text-soft">{hoursLabel(entry.minutes)}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </Panel>
      </section>

      <section>
        <SectionTitle title="Saved monthly reports" subtitle="Each snapshot keeps the exact numbers computed at generation time." />
        {reports.length === 0 ? (
          <Empty title="No monthly reports yet" hint="Generate your first report at the end of the month — or right now to capture the current month's baseline." />
        ) : (
          <div className="space-y-4">
            {reports.map((report) => (
              <article key={report.id} className="glass rounded-2xl p-5" data-reveal>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-semibold text-soft">
                      {monthName(report.month)} {report.year}
                    </h3>
                    <p className="mt-1 text-[0.66rem] text-muted">Generated {prettyDate(report.generatedAt.toISOString().slice(0, 10))}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone="cyan">{hoursLabel(Number(report.snapshot.studyMinutes ?? 0))} studied</Badge>
                    <ConfirmAction action={deleteMonthlyReport} payload={{ id: report.id }} confirmText="Delete this monthly report?" />
                  </div>
                </div>
                <p className="mt-3 text-xs leading-relaxed text-muted">{report.summary}</p>
                <div className="mt-4 grid gap-2 sm:grid-cols-3 lg:grid-cols-4">
                  {Object.entries(report.snapshot)
                    .filter(([key]) => !key.startsWith("minutes_"))
                    .map(([key, value]) => (
                      <div key={key} className="rounded-xl border border-white/8 bg-white/[0.02] px-3 py-2">
                        <p className="text-[0.58rem] uppercase tracking-[0.12em] text-muted">{key.replace(/([A-Z])/g, " $1").toLowerCase()}</p>
                        <p className="mt-0.5 text-sm font-semibold text-soft">{typeof value === "number" ? Math.round(value * 100) / 100 : value}</p>
                      </div>
                    ))}
                </div>
                {Object.keys(report.snapshot).some((key) => key.startsWith("minutes_")) ? (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {Object.entries(report.snapshot)
                      .filter(([key]) => key.startsWith("minutes_"))
                      .map(([key, value]) => (
                        <span key={key} className="rounded-lg border border-white/8 px-2 py-1 text-[0.62rem] text-muted">
                          {key.replace("minutes_", "")}: {hoursLabel(Number(value))}
                        </span>
                      ))}
                  </div>
                ) : null}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
