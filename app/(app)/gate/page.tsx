import Link from "next/link";
import { CalendarClock, CheckCircle2, ListChecks, Target } from "lucide-react";
import TopicTracker from "@/components/topic-tracker";
import QuizRunner from "@/components/quiz-runner";
import { ActionForm, ConfirmAction, ModalForm } from "@/components/forms";
import { RadarSubjects, BarSeries } from "@/components/charts";
import { Badge, Empty, Panel, ProgressRing, SectionTitle, StatCard } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { getAnalytics, getAllTopics, getMockTests, getQuestions, getRevisions, getSubjects, getUnits } from "@/lib/queries";
import { groupTopicsBySubject } from "@/lib/grouping";
import { addMockTest, completeRevision, deleteMockTest } from "@/lib/actions";
import { avg, prettyDate, todayIST } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function GatePage() {
  const user = await requireUser();
  const [subjects, unitRows, topics, revisions, mocks, analytics, questions] = await Promise.all([
    getSubjects(user.id),
    getUnits(user.id),
    getAllTopics(user.id),
    getRevisions(user.id),
    getMockTests(user.id),
    getAnalytics(user.id),
    getQuestions(user.id),
  ]);

  const today = todayIST();
  const gateTopics = topics.filter((topic) => topic.department === "gate");
  const subjectNames = new Map(subjects.map((s) => [s.id, s.name]));
  const groups = groupTopicsBySubject({ subjects, units: unitRows, topics: gateTopics, department: "gate" });

  const started = gateTopics.filter((t) => t.stage !== "not_started").length;
  const mastered = gateTopics.filter((t) => t.stage === "mastered" || t.stage === "revised").length;
  const dueRevisions = revisions.filter((r) => !r.completedOn && r.dueOn <= today);
  const upcomingRevisions = revisions.filter((r) => !r.completedOn && r.dueOn > today).slice(0, 8);
  const gateQuestions = questions.filter((q) => q.category === "GATE ECE" || q.subject);

  return (
    <div className="space-y-7">
      <header className="relative overflow-hidden rounded-3xl border border-white/8 bg-gradient-to-br from-graphite/80 via-midnight/70 to-void/90 p-6 sm:p-8" data-reveal>
        <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-electric/20 blur-3xl" />
        <div className="grid-lines pointer-events-none absolute inset-0 opacity-30" />
        <div className="relative flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="font-display text-[0.62rem] tracking-[0.3em] text-cyber uppercase">GATE 2028 laboratory</p>
            <h1 className="mt-3 text-2xl font-semibold sm:text-3xl">
              <span className="text-gradient">Complete ECE preparation system</span>
            </h1>
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted">
              Ten subjects, {gateTopics.length} tracked topics. Each topic tracks concept learning, lecture completion, notes, practice,
              previous-year style questions, revision stage, confidence and weakness — plus spaced revision schedules and mock-test analytics.
            </p>
          </div>
          <ProgressRing value={analytics.radar.length ? Math.round(avg(analytics.radar.map((r) => r.percent))) : 0} size={128} accent="#4285FF" label="GATE weight" />
        </div>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Topics started" value={`${started}/${gateTopics.length}`} sub="Click a stage badge to advance" accent="#4285FF" icon={<ListChecks className="h-4 w-4" />} />
        <StatCard label="Revised / mastered" value={mastered} sub="Stage: revised or mastered" accent="#26D9FF" icon={<CheckCircle2 className="h-4 w-4" />} />
        <StatCard label="Revisions due" value={dueRevisions.length} sub={`${upcomingRevisions.length} upcoming scheduled`} accent="#C05BFF" icon={<CalendarClock className="h-4 w-4" />} />
        <StatCard label="Mock average" value={`${Math.round(analytics.mockTrend.length ? avg(analytics.mockTrend.map((m) => m.percent)) : 0)}%`} sub={`${mocks.length} tests recorded`} accent="#8657FF" icon={<Target className="h-4 w-4" />} />
      </div>

      <section className="grid gap-5 lg:grid-cols-[1.05fr_0.95fr]">
        <Panel>
          <SectionTitle title="Subject completion radar" subtitle="Weighted completion per GATE subject — computed from topic stages only." />
          {analytics.radar.length ? <RadarSubjects data={analytics.radar} height={320} /> : <Empty title="No GATE subjects found" />}
          <div className="mt-3 flex flex-wrap gap-2">
            {analytics.radar.map((item) => (
              <span key={item.subject} className="rounded-lg border border-white/8 bg-white/[0.02] px-2.5 py-1.5 text-[0.66rem] text-muted">
                {item.subject} · <span className="text-soft">{item.percent}%</span> · {item.topics} topics{item.weak ? ` · ${item.weak} weak` : ""}
              </span>
            ))}
          </div>
        </Panel>

        <div className="space-y-5">
          <Panel>
            <SectionTitle title="Revision intelligence" subtitle="Spaced revisions are auto-scheduled at +7, +21 and +60 days when a topic reaches practised." />
            {revisions.length === 0 ? (
              <Empty title="No revisions scheduled yet" hint="Advance a topic to 'practiced' in the tracker below and ASCEND will schedule three revision rounds." />
            ) : (
              <div className="space-y-3">
                {dueRevisions.length ? (
                  <div>
                    <p className="mb-2 text-[0.62rem] uppercase tracking-[0.16em] text-amber-300">Due now</p>
                    <div className="space-y-2">
                      {dueRevisions.map((revision) => (
                        <div key={revision.id} className="flex items-center justify-between gap-3 rounded-xl border border-amber-400/25 bg-amber-400/5 px-3 py-2">
                          <div className="min-w-0">
                            <p className="truncate text-xs text-soft/90">{topics.find((t) => t.id === revision.topicId)?.name ?? "Topic"}</p>
                            <p className="text-[0.6rem] text-muted">
                              Round {revision.stage} · due {prettyDate(revision.dueOn)}
                            </p>
                          </div>
                          <form
                            action={async (formData: FormData) => {
                              "use server";
                              await completeRevision(formData);
                            }}
                          >
                            <input type="hidden" name="id" value={revision.id} />
                            <button type="submit" className="rounded-lg border border-emerald-400/40 px-2 py-1 text-[0.62rem] text-emerald-200 hover:bg-emerald-400/10">
                              Mark revised
                            </button>
                          </form>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className="rounded-xl border border-white/8 bg-white/[0.02] px-3 py-2 text-xs text-muted">No revisions due today.</p>
                )}
                {upcomingRevisions.length ? (
                  <div>
                    <p className="mb-2 text-[0.62rem] uppercase tracking-[0.16em] text-muted">Upcoming</p>
                    <ul className="space-y-1.5">
                      {upcomingRevisions.map((revision) => (
                        <li key={revision.id} className="flex items-center justify-between gap-3 text-[0.68rem] text-muted">
                          <span className="truncate">{topics.find((t) => t.id === revision.topicId)?.name ?? "Topic"}</span>
                          <span className="shrink-0">R{revision.stage} · {prettyDate(revision.dueOn)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>
            )}
          </Panel>

          <Panel>
            <SectionTitle
              title="Mock test analytics"
              right={
                <ModalForm
                  trigger="Record mock test"
                  title="Record a mock test"
                  description="Breakdown format: one subject per line as `Subject:score:max`."
                  action={addMockTest}
                  submitLabel="Save test"
                  fields={[
                    { name: "name", label: "Test name", required: true, full: true, placeholder: "GATE 2028 full-length mock 1" },
                    { name: "kind", label: "Type", type: "select", options: [
                      { value: "full", label: "Full length" },
                      { value: "subject", label: "Subject wise" },
                      { value: "topic", label: "Topic wise" },
                      { value: "quiz", label: "Quiz" },
                    ], defaultValue: "full" },
                    { name: "takenOn", label: "Date", type: "date", defaultValue: today },
                    { name: "score", label: "Score", type: "number", required: true, min: 0 },
                    { name: "maxMarks", label: "Maximum marks", type: "number", defaultValue: 100, min: 1 },
                    { name: "attempted", label: "Attempted", type: "number", min: 0 },
                    { name: "correct", label: "Correct", type: "number", min: 0 },
                    { name: "incorrect", label: "Incorrect", type: "number", min: 0 },
                    { name: "timeMinutes", label: "Time taken (min)", type: "number", min: 0 },
                    { name: "breakdown", label: "Subject breakdown", type: "textarea", full: true, placeholder: "Network Theory:18:25\nDigital Circuits:22:25" },
                    { name: "notes", label: "Mistake notes", type: "textarea", full: true },
                  ]}
                />
              }
            />
            {mocks.length === 0 ? (
              <Empty title="No mock tests recorded" hint="Record a test with subject-wise breakdown to unlock trend and weak-area analysis." />
            ) : (
              <>
                <BarSeries data={analytics.mockTrend.slice(-8)} xKey="date" yKey="percent" accent="#8657FF" unit="%" height={150} />
                <div className="mt-3 space-y-2">
                  {mocks.slice(0, 5).map((mock) => (
                    <div key={mock.id} className="rounded-xl border border-white/8 bg-white/[0.02] px-3 py-2">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-xs text-soft/90">{mock.name}</p>
                          <p className="text-[0.62rem] text-muted">
                            {prettyDate(mock.takenOn)} · {mock.score}/{mock.maxMarks} · {mock.attempted} attempted · {mock.correct} correct · {mock.incorrect} wrong · {mock.timeMinutes} min
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <Badge tone={mock.score / (mock.maxMarks || 1) >= 0.7 ? "success" : mock.score / (mock.maxMarks || 1) >= 0.4 ? "cyan" : "danger"}>
                            {Math.round((mock.score / (mock.maxMarks || 1)) * 100)}%
                          </Badge>
                          <ConfirmAction action={deleteMockTest} payload={{ id: mock.id }} confirmText="Delete this mock test record?" />
                        </div>
                      </div>
                      {mock.breakdown.length ? (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {mock.breakdown.map((row) => (
                            <span key={row.subject} className="rounded-md border border-white/8 px-2 py-0.5 text-[0.6rem] text-muted">
                              {row.subject}: {row.score}/{row.max}
                            </span>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  ))}
                </div>
              </>
            )}
          </Panel>
        </div>
      </section>

      <section>
        <SectionTitle
          title="Practice questions"
          subtitle="Random, subject-wise and timed practice using the central question bank."
          right={<Link href="/questions" className="text-[0.68rem] text-cyber hover:underline">Open full question bank →</Link>}
        />
        <QuizRunner
          questions={gateQuestions.map((q) => ({
            id: q.id,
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
            bookmarked: q.bookmarked,
          }))}
        />
      </section>

      <section>
        <SectionTitle
          title="Syllabus tracker"
          subtitle="Click a stage badge to advance: not started → learning → practised → revised → mastered. Open a topic for checklists, confidence, weak flags, notes and resources."
        />
        <TopicTracker groups={groups} />
      </section>

      <Panel>
        <SectionTitle title="Add your own mock test / revision note" />
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <p className="mb-2 text-[0.66rem] uppercase tracking-[0.16em] text-muted">Quick mock entry</p>
            <ActionForm
              action={addMockTest}
              columns={2}
              submitLabel="Add mock test"
              fields={[
                { name: "name", label: "Name", required: true, full: true },
                { name: "score", label: "Score", type: "number", required: true, min: 0 },
                { name: "maxMarks", label: "Max marks", type: "number", defaultValue: 100 },
                { name: "takenOn", label: "Date", type: "date", defaultValue: today },
                { name: "timeMinutes", label: "Minutes", type: "number", defaultValue: 180 },
              ]}
            />
          </div>
          <div className="text-xs leading-relaxed text-muted">
            <p className="mb-2 text-[0.66rem] uppercase tracking-[0.16em] text-muted">How to use this lab</p>
            <ul className="space-y-1.5">
              <li>· Work one subject at a time; mark lecture + notes only after you have actually finished them.</li>
              <li>· Confidence ≤ 2 topics automatically appear on the Weak Topic Radar in Analytics.</li>
              <li>· Mark a topic &apos;practised&apos; and ASCEND schedules revisions at +7, +21 and +60 days.</li>
              <li>· Every question in the bank is labelled user / AI-generated / official — no synthetic question is ever labelled as an official GATE paper.</li>
              <li>· {gateQuestions.length} questions are currently available for GATE practice; {subjectNames.size} subjects are loaded in the curriculum.</li>
            </ul>
          </div>
        </div>
      </Panel>
    </div>
  );
}
