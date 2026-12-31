import { Mic } from "lucide-react";
import TopicTracker from "@/components/topic-tracker";
import { ConfirmAction, ModalForm } from "@/components/forms";
import { Badge, Empty, Meter, Panel, SectionTitle, StatCard } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { deptPercent, getAllTopics, getCommunicationLogs, getSubjects, getUnits } from "@/lib/queries";
import { groupTopicsBySubject } from "@/lib/grouping";
import { addCommunicationLog, deleteCommunicationLog } from "@/lib/actions";
import { AreaTrend } from "@/components/charts";
import { avg, prettyDate, todayIST, weekStart } from "@/lib/utils";

export const dynamic = "force-dynamic";

const PRACTICE_TOPICS = [
  "English Speaking",
  "Vocabulary",
  "Grammar",
  "Pronunciation",
  "Public Speaking",
  "Presentation Skills",
  "Interview Preparation",
  "Group Discussions",
  "Technical Communication",
];

export default async function CommunicationPage() {
  const user = await requireUser();
  const [subjects, unitRows, topics, logs] = await Promise.all([
    getSubjects(user.id),
    getUnits(user.id),
    getAllTopics(user.id),
    getCommunicationLogs(user.id),
  ]);

  const englishTopics = topics.filter((topic) => topic.department === "english");
  const groups = groupTopicsBySubject({ subjects, units: unitRows, topics: englishTopics, department: "english" });
  const today = todayIST();
  const monthPrefix = today.slice(0, 7);
  const weekStartDay = weekStart(today);

  const totalMinutes = logs.reduce((sum, log) => sum + log.durationMinutes, 0);
  const weekLogs = logs.filter((log) => log.day >= weekStartDay);
  const monthLogs = logs.filter((log) => log.day.startsWith(monthPrefix));
  const avgConfidence = logs.length ? avg(logs.map((log) => log.confidence)) : 0;
  const trend = [...logs]
    .slice(0, 14)
    .reverse()
    .map((log) => ({ day: log.day.slice(5), confidence: log.confidence }));

  return (
    <div className="space-y-7">
      <header className="relative overflow-hidden rounded-3xl border border-white/8 bg-gradient-to-br from-graphite/80 via-midnight/70 to-void/90 p-6 sm:p-8" data-reveal>
        <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-magenta/20 blur-3xl" />
        <div className="grid-lines pointer-events-none absolute inset-0 opacity-30" />
        <p className="font-display text-[0.62rem] tracking-[0.3em] text-cyber uppercase">Communication &amp; English Development</p>
        <h1 className="mt-3 text-2xl font-semibold sm:text-3xl">
          <span className="text-gradient">Speak, present, interview — deliberately</span>
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted">
          Daily practice records with date, topic, duration, new vocabulary, confidence rating, mistakes and improvement notes — plus weekly
          and monthly analytics computed from those records only.
        </p>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Practice sessions" value={logs.length} sub={`${weekLogs.length} this week · ${monthLogs.length} this month`} accent="#C05BFF" icon={<Mic className="h-4 w-4" />} />
        <StatCard label="Total practice time" value={`${Math.round(totalMinutes / 60)}h ${totalMinutes % 60}m`} sub="Sum of logged durations" accent="#4285FF" />
        <StatCard label="Average confidence" value={avgConfidence ? `${avgConfidence.toFixed(1)}/5` : "—"} sub="Self-rated across all sessions" accent="#26D9FF" />
        <StatCard label="English curriculum" value={`${deptPercent(englishTopics, "english")}%`} sub={`${englishTopics.filter((t) => t.stage !== "not_started").length}/${englishTopics.length} topics started`} accent="#8657FF" />
      </div>

      <section className="grid gap-5 lg:grid-cols-[1fr_1fr]">
        <Panel>
          <SectionTitle
            title="Daily practice log"
            subtitle="Record what you actually did today: topic, duration, new vocabulary, confidence, mistakes and one improvement."
            right={
              <ModalForm
                trigger="Log practice"
                title="Log a communication practice session"
                action={addCommunicationLog}
                submitLabel="Save session"
                fields={[
                  { name: "day", label: "Date", type: "date", defaultValue: today },
                  { name: "topic", label: "Topic", type: "select", defaultValue: "English Speaking", options: PRACTICE_TOPICS.map((t) => ({ value: t, label: t })) },
                  { name: "durationMinutes", label: "Duration (minutes)", type: "number", min: 1, defaultValue: 15 },
                  { name: "confidence", label: "Confidence (1-5)", type: "number", min: 1, max: 5, defaultValue: 3 },
                  { name: "newVocabulary", label: "New vocabulary", type: "textarea", full: true, rows: 2, placeholder: "words, phrases, collocations learned" },
                  { name: "mistakes", label: "Mistakes noticed", type: "textarea", full: true, rows: 2 },
                  { name: "improvement", label: "Improvement note", type: "textarea", full: true, rows: 2 },
                ]}
              />
            }
          />
          {logs.length === 0 ? (
            <Empty title="No practice sessions logged" hint="Speak for 15 minutes today and log it. Confidence ratings become meaningful after a week of records." />
          ) : (
            <div className="max-h-[430px] space-y-2 overflow-y-auto pr-1">
              {logs.map((log) => (
                <div key={log.id} className="rounded-xl border border-white/8 bg-white/[0.02] px-3 py-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs text-soft/90">{log.topic}</p>
                      <p className="text-[0.62rem] text-muted">
                        {prettyDate(log.day)} · {log.durationMinutes} min · confidence {log.confidence}/5
                      </p>
                    </div>
                    <ConfirmAction action={deleteCommunicationLog} payload={{ id: log.id }} confirmText="Delete this practice log?" />
                  </div>
                  {log.newVocabulary ? <p className="mt-1.5 text-[0.66rem] text-muted"><span className="text-cyber">Vocabulary:</span> {log.newVocabulary}</p> : null}
                  {log.mistakes ? <p className="mt-1 text-[0.66rem] text-muted"><span className="text-amber-300">Mistakes:</span> {log.mistakes}</p> : null}
                  {log.improvement ? <p className="mt-1 text-[0.66rem] text-muted"><span className="text-emerald-300">Improve:</span> {log.improvement}</p> : null}
                </div>
              ))}
            </div>
          )}
        </Panel>

        <div className="space-y-5">
          <Panel>
            <SectionTitle title="Confidence trend" subtitle="Last 14 logged sessions." right={<Badge tone="cyan">{logs.length} sessions</Badge>} />
            {trend.length > 1 ? (
              <AreaTrend data={trend} xKey="day" yKey="confidence" accent="#C05BFF" height={180} />
            ) : (
              <Empty title="Not enough data yet" hint="Log at least two sessions to see the confidence trend." />
            )}
          </Panel>
          <Panel>
            <SectionTitle title="Weekly & monthly analytics" />
            <div className="space-y-4">
              <div>
                <div className="mb-1 flex justify-between text-xs text-muted">
                  <span>This week</span>
                  <span className="text-soft">{weekLogs.reduce((sum, log) => sum + log.durationMinutes, 0)} min</span>
                </div>
                <Meter value={Math.min(100, weekLogs.length * 20)} accent="#26D9FF" />
              </div>
              <div>
                <div className="mb-1 flex justify-between text-xs text-muted">
                  <span>This month</span>
                  <span className="text-soft">{monthLogs.reduce((sum, log) => sum + log.durationMinutes, 0)} min</span>
                </div>
                <Meter value={Math.min(100, monthLogs.length * 5)} accent="#8657FF" />
              </div>
              <div className="hairline pt-3">
                <p className="text-[0.66rem] uppercase tracking-[0.16em] text-muted">Per-topic volume</p>
                <div className="mt-2 space-y-1.5">
                  {PRACTICE_TOPICS.map((topicName) => {
                    const list = logs.filter((log) => log.topic === topicName);
                    if (!list.length) return null;
                    return (
                      <div key={topicName} className="flex items-center justify-between gap-3 text-[0.68rem] text-muted">
                        <span>{topicName}</span>
                        <span className="text-soft">{list.length}× · {list.reduce((sum, log) => sum + log.durationMinutes, 0)} min</span>
                      </div>
                    );
                  })}
                  {logs.length === 0 ? <p className="text-[0.68rem] text-muted">No sessions logged yet.</p> : null}
                </div>
              </div>
            </div>
          </Panel>
        </div>
      </section>

      <section>
        <SectionTitle
          title="Communication curriculum"
          subtitle="English speaking, vocabulary, grammar, pronunciation, public speaking, presentations, interviews, group discussions and technical communication."
        />
        <TopicTracker groups={groups} />
      </section>
    </div>
  );
}
