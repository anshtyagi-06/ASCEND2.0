import { CalendarCheck, Clock, ListChecks } from "lucide-react";
import { ActionForm, ConfirmAction } from "@/components/forms";
import { Badge, Empty, KeyValue, Meter, Panel, SectionTitle, StatCard } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { getDailyReviews, getOverview, getStudySessions } from "@/lib/queries";
import { addStudySession, deleteDailyReview, deleteStudySession, saveDailyReview } from "@/lib/actions";
import { AreaTrend, DonutSplit } from "@/components/charts";
import { DEPT_KEYS, avg, deptName, hoursLabel, prettyDate, todayIST } from "@/lib/utils";

export const dynamic = "force-dynamic";

const REVIEW_QUESTIONS = [
  { name: "accomplished", label: "1. What did I accomplish today?", type: "textarea" as const },
  { name: "learned", label: "2. What did I learn today?", type: "textarea" as const },
  { name: "studyHours", label: "3. How many hours did I study?", type: "number" as const, step: 0.25, min: 0 },
  { name: "incomplete", label: "4. What remained incomplete?", type: "textarea" as const },
  { name: "difficulties", label: "5. What difficulties did I face?", type: "textarea" as const },
  { name: "improve", label: "6. What can I improve?", type: "textarea" as const },
  { name: "tomorrow", label: "7. What are tomorrow's priorities?", type: "textarea" as const },
  { name: "rating", label: "8. How would I rate today? (1-10)", type: "number" as const, min: 1, max: 10 },
];

export default async function DailyPage() {
  const user = await requireUser();
  const today = todayIST();
  const [overview, sessions, reviews] = await Promise.all([getOverview(user.id), getStudySessions(user.id), getDailyReviews(user.id)]);

  const todayReview = reviews.find((review) => review.day === today);
  const ratedReviews = reviews.filter((review) => review.rating > 0);
  const avgRating = ratedReviews.length ? avg(ratedReviews.map((review) => review.rating)) : 0;
  const avgProductivity = sessions.length ? avg(sessions.map((session) => session.productivity)) : 0;
  const dailySeries = Array.from({ length: 14 }, (_, i) => {
    const day = new Date(Date.parse(`${today}T00:00:00Z`) - (13 - i) * 86400000).toISOString().slice(0, 10);
    return {
      day: day.slice(5),
      minutes: sessions.filter((session) => session.day === day).reduce((sum, session) => sum + session.durationMinutes, 0),
    };
  });
  const deptMinutes = Object.entries(
    sessions.reduce<Record<string, number>>((acc, session) => {
      acc[session.department] = (acc[session.department] ?? 0) + session.durationMinutes;
      return acc;
    }, {}),
  ).map(([dept, minutes]) => ({ dept: deptName(dept), minutes }));

  return (
    <div className="space-y-7">
      <header className="relative overflow-hidden rounded-3xl border border-white/8 bg-gradient-to-br from-graphite/80 via-midnight/70 to-void/90 p-6 sm:p-8" data-reveal>
        <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-electric/20 blur-3xl" />
        <p className="font-display text-[0.62rem] tracking-[0.3em] text-cyber uppercase">Daily Performance &amp; Self-Reflection</p>
        <h1 className="mt-3 text-2xl font-semibold sm:text-3xl">
          <span className="text-gradient">Log the work. Question the day.</span>
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted">
          Study sessions across seven departments, an eight-question daily review, and a visual reflection timeline. Every number here is
          computed from your own entries — no estimates, no invented hours.
        </p>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Study time today" value={hoursLabel(overview.todayMinutes)} sub={`Yesterday ${hoursLabel(overview.yesterdayMinutes)}`} accent="#4285FF" icon={<Clock className="h-4 w-4" />} />
        <StatCard label="Sessions logged" value={sessions.length} sub={`Average productivity ${avgProductivity ? avgProductivity.toFixed(1) : "—"}/5`} accent="#26D9FF" icon={<ListChecks className="h-4 w-4" />} />
        <StatCard label="Daily reviews" value={reviews.length} sub={`Average self-rating ${avgRating ? avgRating.toFixed(1) : "—"}/10`} accent="#8657FF" icon={<CalendarCheck className="h-4 w-4" />} />
        <StatCard label="This month" value={hoursLabel(overview.monthMinutes)} sub={`${hoursLabel(overview.weekMinutes)} this week`} accent="#C05BFF" />
      </div>

      <section className="grid gap-5 lg:grid-cols-[0.95fr_1.05fr]">
        <Panel>
          <SectionTitle title="Study session tracker" subtitle="Department, subject, topic, start/end time, duration, productivity and notes. Duration is summed automatically." />
          <ActionForm
            action={addStudySession}
            columns={2}
            submitLabel="Log study session"
            fields={[
              { name: "day", label: "Date", type: "date", defaultValue: today },
              { name: "department", label: "Department", type: "select", defaultValue: "gate", options: DEPT_KEYS.map((key) => ({ value: key, label: deptName(key) })) },
              { name: "subject", label: "Subject" },
              { name: "topic", label: "Topic" },
              { name: "startTime", label: "Start time", type: "time", defaultValue: "18:00" },
              { name: "endTime", label: "End time", type: "time", defaultValue: "19:00" },
              { name: "durationMinutes", label: "Duration (minutes)", type: "number", min: 5, defaultValue: 60, required: true },
              { name: "productivity", label: "Productivity (1-5)", type: "number", min: 1, max: 5, defaultValue: 3 },
              { name: "notes", label: "Notes", type: "textarea", full: true, rows: 2 },
            ]}
          />
          <div className="mt-5 max-h-[300px] space-y-2 overflow-y-auto pr-1">
            {sessions.length === 0 ? (
              <Empty title="No sessions logged yet" hint="Log your first study block above or complete a Focus Chamber session." />
            ) : (
              sessions.slice(0, 24).map((session) => (
                <div key={session.id} className="flex items-center justify-between gap-3 rounded-xl border border-white/8 bg-white/[0.02] px-3 py-2">
                  <div className="min-w-0">
                    <p className="truncate text-xs text-soft/90">
                      {deptName(session.department)}
                      {session.subject ? ` · ${session.subject}` : ""}
                      {session.topic ? ` · ${session.topic}` : ""}
                    </p>
                    <p className="text-[0.6rem] text-muted">
                      {prettyDate(session.day)} · {session.durationMinutes} min · productivity {session.productivity}/5
                      {session.notes ? ` · ${session.notes}` : ""}
                    </p>
                  </div>
                  <ConfirmAction action={deleteStudySession} payload={{ id: session.id }} confirmText="Delete this study session?" />
                </div>
              ))
            )}
          </div>
        </Panel>

        <div className="space-y-5">
          <Panel>
            <SectionTitle title="Daily review — eight questions" subtitle={today} right={todayReview ? <Badge tone="success">Saved</Badge> : <Badge tone="warn">Not written</Badge>} />
            <div className="rounded-2xl border border-white/8 bg-white/[0.02] p-4">
              <ActionForm
                action={saveDailyReview}
                columns={1}
                submitLabel="Save today's review"
                fields={REVIEW_QUESTIONS.map((question) => ({
                  ...question,
                  defaultValue: todayReview ? (todayReview[question.name as keyof typeof todayReview] as string | number) : undefined,
                }))}
              >
                <input type="hidden" name="day" value={today} />
              </ActionForm>
            </div>
          </Panel>
        </div>
      </section>

      <section className="grid gap-5 lg:grid-cols-3">
        <Panel className="lg:col-span-2">
          <SectionTitle title="Study time — last 14 days" subtitle="Minutes per day, computed from logged sessions." />
          <AreaTrend data={dailySeries} xKey="day" yKey="minutes" accent="#26D9FF" height={200} unit=" min" />
          <div className="mt-3 grid grid-cols-7 gap-1.5">
            {dailySeries.slice(-7).map((day) => (
              <div key={day.day} className="rounded-lg border border-white/8 bg-white/[0.02] px-2 py-1.5 text-center">
                <p className="text-[0.56rem] text-muted">{day.day}</p>
                <p className="text-[0.68rem] text-soft">{day.minutes}m</p>
              </div>
            ))}
          </div>
        </Panel>
        <Panel>
          <SectionTitle title="Department split" />
          {deptMinutes.length ? <DonutSplit data={deptMinutes} nameKey="dept" valueKey="minutes" height={240} /> : <Empty title="No study data yet" />}
        </Panel>
      </section>

      <section>
        <SectionTitle title="Reflection timeline" subtitle="Every saved review, newest first, with the rating you gave the day." />
        {reviews.length === 0 ? (
          <Empty title="No reviews yet" hint="Write today's review above. The timeline grows as you reflect." />
        ) : (
          <div className="space-y-3">
            {reviews.slice(0, 14).map((review) => (
              <div key={review.id} className="glass rounded-2xl p-4" data-reveal>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="font-display text-xs tracking-[0.18em] text-cyber uppercase">{prettyDate(review.day)}</span>
                    {review.rating ? <Badge tone={review.rating >= 8 ? "success" : review.rating >= 5 ? "cyan" : "warn"}>{review.rating}/10</Badge> : null}
                  </div>
                  <ConfirmAction action={deleteDailyReview} payload={{ id: review.id }} confirmText="Delete this daily review?" />
                </div>
                <div className="mt-3 grid gap-3 text-xs sm:grid-cols-2">
                  {review.accomplished ? <p><span className="text-soft/80">Accomplished:</span> <span className="text-muted">{review.accomplished}</span></p> : null}
                  {review.learned ? <p><span className="text-soft/80">Learned:</span> <span className="text-muted">{review.learned}</span></p> : null}
                  {review.incomplete ? <p><span className="text-soft/80">Incomplete:</span> <span className="text-muted">{review.incomplete}</span></p> : null}
                  {review.difficulties ? <p><span className="text-soft/80">Difficulties:</span> <span className="text-muted">{review.difficulties}</span></p> : null}
                  {review.improve ? <p><span className="text-soft/80">Improve:</span> <span className="text-muted">{review.improve}</span></p> : null}
                  {review.tomorrow ? <p><span className="text-soft/80">Tomorrow:</span> <span className="text-muted">{review.tomorrow}</span></p> : null}
                </div>
                <div className="mt-3">
                  <Meter value={(review.rating / 10) * 100} accent="#8657FF" />
                </div>
                <div className="mt-2">
                  <KeyValue label="Reported study hours" value={`${review.studyHours}h`} />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
