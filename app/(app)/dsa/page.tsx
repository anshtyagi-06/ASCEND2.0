import { Binary, ExternalLink, Target } from "lucide-react";
import TopicTracker from "@/components/topic-tracker";
import { ActionForm, ConfirmAction, ModalForm } from "@/components/forms";
import { Badge, Empty, Meter, Panel, SectionTitle, StatCard } from "@/components/ui";
import { requireUser, getSettings } from "@/lib/auth";
import { deptPercent, getAllTopics, getDsaProblems, getSubjects, getUnits, getTasks } from "@/lib/queries";
import { groupTopicsBySubject } from "@/lib/grouping";
import { addDsaProblem, deleteDsaProblem, updateDsaProblem } from "@/lib/actions";
import { DSA_STATUSES, prettyDate, todayIST, weekStart } from "@/lib/utils";
import { AreaTrend } from "@/components/charts";

export const dynamic = "force-dynamic";

export default async function DsaPage() {
  const user = await requireUser();
  const [subjects, unitRows, topics, problems, settings, taskRows] = await Promise.all([
    getSubjects(user.id),
    getUnits(user.id),
    getAllTopics(user.id),
    getDsaProblems(user.id),
    getSettings(user.id),
    getTasks(user.id),
  ]);

  const dsaTopics = topics.filter((topic) => topic.department === "dsa");
  const groups = groupTopicsBySubject({ subjects, units: unitRows, topics: dsaTopics, department: "dsa" });
  const today = todayIST();
  const weekStartDay = weekStart(today);

  const byDifficulty = ["easy", "medium", "hard"].map((difficulty) => {
    const list = problems.filter((p) => p.difficulty === difficulty);
    return { difficulty, total: list.length, solved: list.filter((p) => p.status === "solved" || p.status === "mastered").length };
  });
  const solvedTotal = problems.filter((p) => p.status === "solved" || p.status === "mastered").length;
  const weekSolved = problems.filter((p) => p.attemptedOn && p.attemptedOn >= weekStartDay).length;
  const todaySolved = problems.filter((p) => p.attemptedOn === today).length;
  const dailyTarget = settings?.dailyDsaTarget ?? 2;

  const weeklySeries = Array.from({ length: 7 }, (_, i) => {
    const day = new Date(Date.parse(`${weekStartDay}T00:00:00Z`) + i * 86400000).toISOString().slice(0, 10);
    return { day: day.slice(5), attempted: problems.filter((p) => p.attemptedOn === day).length };
  });

  const dsaTasks = taskRows.filter((task) => task.department === "dsa");

  return (
    <div className="space-y-7">
      <header className="relative overflow-hidden rounded-3xl border border-white/8 bg-gradient-to-br from-graphite/80 via-midnight/70 to-void/90 p-6 sm:p-8" data-reveal>
        <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-cyber/20 blur-3xl" />
        <div className="grid-lines pointer-events-none absolute inset-0 opacity-30" />
        <p className="font-display text-[0.62rem] tracking-[0.3em] text-cyber uppercase">C++ & DSA Master Lab</p>
        <h1 className="mt-3 text-2xl font-semibold sm:text-3xl">
          <span className="text-gradient">Programming workspace</span>
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted">
          C++ fundamentals plus a complete data-structures &amp; algorithms curriculum, and a LeetCode tracker with difficulty-wise counts,
          daily targets and weekly performance. Your secondary language is C++; the tracker starts from zero and records exactly what you
          have attempted.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Badge tone="cyan">{dsaTopics.length} curriculum topics</Badge>
          <Badge tone="blue">{problems.length} problems tracked</Badge>
          <Badge tone="violet">{deptPercent(dsaTopics, "dsa")}% curriculum weight complete</Badge>
        </div>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Solved / mastered" value={`${solvedTotal}/${problems.length}`} sub="LeetCode tracker status" accent="#26D9FF" icon={<Binary className="h-4 w-4" />} />
        <StatCard label="Daily target" value={`${todaySolved}/${dailyTarget}`} sub="Problems attempted today" accent="#4285FF" icon={<Target className="h-4 w-4" />} />
        <StatCard label="This week" value={weekSolved} sub="Problems attempted since Monday" accent="#8657FF" />
        <StatCard label="C++ & DSA curriculum" value={`${deptPercent(dsaTopics, "dsa")}%`} sub={`${dsaTopics.filter((t) => t.stage !== "not_started").length} topics started`} accent="#C05BFF" />
      </div>

      <section className="grid gap-5 lg:grid-cols-[1fr_1fr]">
        <Panel>
          <SectionTitle title="Difficulty breakdown" subtitle="Easy, medium and hard counts are separated so you can see where the volume really is." />
          <div className="space-y-3">
            {byDifficulty.map((row) => {
              const percent = row.total ? Math.round((row.solved / row.total) * 100) : 0;
              const accent = row.difficulty === "easy" ? "#26D9FF" : row.difficulty === "medium" ? "#F59E0B" : "#F43F5E";
              return (
                <div key={row.difficulty}>
                  <div className="mb-1 flex justify-between text-xs text-muted">
                    <span className="capitalize">{row.difficulty}</span>
                    <span className="text-soft">
                      {row.solved}/{row.total} solved
                    </span>
                  </div>
                  <Meter value={percent} accent={accent} />
                </div>
              );
            })}
          </div>
          <div className="mt-4 grid grid-cols-7 gap-1.5">
            {weeklySeries.map((day) => (
              <div key={day.day} className="rounded-lg border border-white/8 bg-white/[0.02] px-2 py-1.5 text-center">
                <p className="text-[0.56rem] text-muted">{day.day}</p>
                <p className="text-[0.7rem] text-soft">{day.attempted}</p>
              </div>
            ))}
          </div>
          <div className="mt-3">
            <AreaTrend data={weeklySeries} xKey="day" yKey="attempted" accent="#26D9FF" height={120} unit=" solved" />
          </div>
        </Panel>

        <Panel>
          <SectionTitle
            title="LeetCode tracker"
            subtitle="Title, URL, difficulty, topic, date attempted, status, solution, complexities and reattempt date."
            right={
              <ModalForm
                trigger="Add problem"
                title="Add a DSA problem"
                action={addDsaProblem}
                submitLabel="Add to tracker"
                fields={[
                  { name: "title", label: "Problem title", required: true },
                  { name: "url", label: "URL", type: "url", placeholder: "https://leetcode.com/problems/…" },
                  { name: "difficulty", label: "Difficulty", type: "select", defaultValue: "easy", options: ["easy", "medium", "hard"].map((d) => ({ value: d, label: d })) },
                  { name: "topic", label: "Topic", placeholder: "Arrays and Strings" },
                  { name: "status", label: "Status", type: "select", defaultValue: "not_started", options: DSA_STATUSES.map((s) => ({ value: s, label: s.replace("_", " ") })) },
                  { name: "attemptedOn", label: "Date attempted", type: "date" },
                  { name: "solution", label: "Solution approach", type: "textarea", full: true, rows: 4 },
                  { name: "timeComplexity", label: "Time complexity", placeholder: "O(n log n)" },
                  { name: "spaceComplexity", label: "Space complexity", placeholder: "O(1)" },
                  { name: "reattemptOn", label: "Reattempt date", type: "date" },
                  { name: "notes", label: "Notes", type: "textarea", full: true },
                ]}
              />
            }
          />
          {problems.length === 0 ? (
            <Empty title="No problems tracked" hint="Add problems manually or work through the recommended starter list." />
          ) : (
            <div className="max-h-[520px] space-y-2 overflow-y-auto pr-1">
              {problems.map((problem) => (
                <div key={problem.id} className="rounded-xl border border-white/8 bg-white/[0.02] px-3 py-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="flex items-center gap-2 truncate text-xs text-soft/90">
                        {problem.title}
                        {problem.url ? (
                          <a href={problem.url} target="_blank" rel="noreferrer noopener" className="text-cyber hover:underline" title="Open problem">
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        ) : null}
                      </p>
                      <p className="mt-0.5 text-[0.6rem] text-muted">
                        {problem.difficulty} · {problem.topic || "uncategorised"}
                        {problem.attemptedOn ? ` · attempted ${prettyDate(problem.attemptedOn)}` : ""}
                        {problem.timeComplexity ? ` · T ${problem.timeComplexity}` : ""}
                        {problem.spaceComplexity ? ` · S ${problem.spaceComplexity}` : ""}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <form
                        action={updateDsaProblem}
                        className="flex items-center gap-1.5"
                      >
                        <input type="hidden" name="id" value={problem.id} />
                        <select name="status" defaultValue={problem.status} className="field py-1 text-[0.62rem]" aria-label="Problem status">
                          {DSA_STATUSES.map((status) => (
                            <option key={status} value={status}>
                              {status.replace("_", " ")}
                            </option>
                          ))}
                        </select>
                        <input type="hidden" name="attemptedOn" value={problem.attemptedOn ?? today} />
                        <button type="submit" className="rounded-lg border border-electric/40 bg-electric/15 px-2 py-1 text-[0.62rem] text-soft hover:border-electric/70">
                          Save
                        </button>
                      </form>
                      <ConfirmAction action={deleteDsaProblem} payload={{ id: problem.id }} confirmText="Delete this problem record?" />
                    </div>
                  </div>
                  {problem.solution ? <p className="mt-1.5 line-clamp-2 text-[0.66rem] text-muted">{problem.solution}</p> : null}
                </div>
              ))}
            </div>
          )}
          <p className="mt-3 text-[0.66rem] leading-relaxed text-muted">
            Saving a status also stamps the attempted date so weekly reports stay accurate. {dsaTasks.length} DSA tasks are also planned in
            your mission board.
          </p>
        </Panel>
      </section>

      <section>
        <SectionTitle
          title="C++ & DSA curriculum"
          subtitle="C++ fundamentals (syntax → STL → complexity) followed by nine DSA areas. Click a stage badge to advance, open a topic for checklists and notes."
        />
        <TopicTracker groups={groups} />
      </section>
    </div>
  );
}
