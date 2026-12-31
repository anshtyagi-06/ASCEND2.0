import TopicTracker from "@/components/topic-tracker";
import { ActionForm, ConfirmAction, ModalForm } from "@/components/forms";
import { Badge, Empty, Meter, Panel, SectionTitle, StatCard } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { deptPercent, getAllTopics, getNotes, getProjects, getSubjects, getUnits } from "@/lib/queries";
import { groupTopicsBySubject } from "@/lib/grouping";
import { addProject, deleteProject, saveNote, toggleProjectStage } from "@/lib/actions";
import { NOTE_CATEGORIES, todayIST } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function PythonPage() {
  const user = await requireUser();
  const [subjects, unitRows, topics, projects, notes] = await Promise.all([
    getSubjects(user.id),
    getUnits(user.id),
    getAllTopics(user.id),
    getProjects(user.id),
    getNotes(user.id),
  ]);

  const pythonTopics = topics.filter((topic) => topic.department === "python");
  const groups = groupTopicsBySubject({ subjects, units: unitRows, topics: pythonTopics, department: "python" });
  const pythonProjects = projects.filter((project) => project.department === "python" || project.category === "python");
  const pythonNotes = notes.filter((note) => note.category === "Python" || note.tags.toLowerCase().includes("python"));

  return (
    <div className="space-y-7">
      <header className="relative overflow-hidden rounded-3xl border border-white/8 bg-gradient-to-br from-graphite/80 via-midnight/70 to-void/90 p-6 sm:p-8" data-reveal>
        <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-neon/25 blur-3xl" />
        <div className="grid-lines pointer-events-none absolute inset-0 opacity-30" />
        <p className="font-display text-[0.62rem] tracking-[0.3em] text-cyber uppercase">Python Laboratory</p>
        <h1 className="mt-3 text-2xl font-semibold sm:text-3xl">
          <span className="text-gradient">Your primary language, end to end</span>
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted">
          Python is your primary programming language. This lab tracks fundamentals → intermediate → advanced tooling (NumPy, Pandas,
          Matplotlib, Seaborn, SQL, JSON, REST APIs, FastAPI, Git, virtual environments), plus project-based learning with staged
          milestones and a resource library.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Badge tone="violet">{pythonTopics.length} topics</Badge>
          <Badge tone="blue">{groups.length} curriculum modules</Badge>
          <Badge tone="cyan">{pythonProjects.length} Python projects</Badge>
        </div>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Python progress" value={`${deptPercent(pythonTopics, "python")}%`} sub={`${pythonTopics.filter((t) => t.stage !== "not_started").length}/${pythonTopics.length} topics started`} accent="#8657FF" />
        <StatCard label="Topics mastered" value={pythonTopics.filter((t) => t.stage === "mastered" || t.stage === "revised").length} sub="Revised or mastered stage" accent="#26D9FF" />
        <StatCard label="Project entries" value={pythonProjects.length} sub="Project-based learning tracker" accent="#C05BFF" />
        <StatCard label="Resource notes" value={pythonNotes.length} sub="Python-tagged knowledge notes" accent="#4285FF" />
      </div>

      <section>
        <SectionTitle title="Python curriculum" subtitle="Three modules. Advance stages honestly — nothing starts as complete." />
        <TopicTracker groups={groups} />
      </section>

      <section className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
        <Panel>
          <SectionTitle
            title="Project-based learning"
            subtitle="Each project records objective, description, required skills, tools, repository, implementation stages, progress and outcome."
            right={
              <ModalForm
                trigger="Add Python project"
                title="Add a Python project"
                action={addProject}
                submitLabel="Create project"
                columns={2}
                fields={[
                  { name: "name", label: "Project title", required: true, full: true },
                  { name: "objective", label: "Objective", full: true },
                  { name: "description", label: "Description", type: "textarea", full: true },
                  { name: "category", label: "Category", type: "select", defaultValue: "python", options: ["python", "software", "data", "automation"].map((c) => ({ value: c, label: c })) },
                  { name: "department", label: "Department", type: "select", defaultValue: "python", options: ["python", "aiml", "projects", "hardware"].map((d) => ({ value: d, label: d })) },
                  { name: "techStack", label: "Required skills / tools", placeholder: "Python, Pandas, Matplotlib", full: true },
                  { name: "repositoryUrl", label: "GitHub repository", type: "url" },
                  { name: "progress", label: "Progress %", type: "number", min: 0, max: 100, defaultValue: 0 },
                  { name: "stages", label: "Implementation stages (one per line)", type: "textarea", full: true, rows: 4 },
                ]}
              />
            }
          />
          {pythonProjects.length === 0 ? (
            <Empty
              title="No Python projects yet"
              hint="Add a project with its implementation stages. Progress is derived from completed stages."
            />
          ) : (
            <div className="space-y-3">
              {pythonProjects.map((project) => (
                <div key={project.id} className="rounded-xl border border-white/8 bg-white/[0.02] px-3 py-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-soft">{project.name}</p>
                      <p className="mt-0.5 text-[0.66rem] text-muted">{project.objective || project.description || "No objective written yet."}</p>
                      {project.techStack ? <p className="mt-1 text-[0.62rem] text-cyber">Stack: {project.techStack}</p> : null}
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <Badge tone={project.progress === 100 ? "success" : project.progress > 0 ? "cyan" : "default"}>{project.progress}%</Badge>
                      <ConfirmAction action={deleteProject} payload={{ id: project.id }} confirmText={`Delete project "${project.name}"?`} />
                    </div>
                  </div>
                  <div className="mt-2">
                    <Meter value={project.progress} accent="#8657FF" />
                  </div>
                  {project.stages.length ? (
                    <div className="mt-3 space-y-1.5">
                      {project.stages.map((stage, index) => (
                        <form key={`${project.id}-${index}`} action={toggleProjectStage} className="flex items-center gap-2">
                          <input type="hidden" name="id" value={project.id} />
                          <input type="hidden" name="index" value={index} />
                          <button
                            type="submit"
                            className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border text-[0.55rem] transition-colors ${
                              stage.done ? "border-emerald-400 bg-emerald-400/25 text-emerald-300" : "border-white/20 text-transparent hover:border-cyber/60"
                            }`}
                            aria-label="Toggle stage"
                          >
                            ✓
                          </button>
                          <span className={`text-[0.68rem] ${stage.done ? "text-muted line-through" : "text-soft/85"}`}>{stage.name}</span>
                        </form>
                      ))}
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </Panel>

        <Panel>
          <SectionTitle title="Resource library" subtitle="Python notes, reference links and saved snippets." right={
            <ModalForm
              trigger="Add resource"
              title="Add a Python resource"
              action={saveNote}
              submitLabel="Save resource"
              fields={[
                { name: "title", label: "Title", required: true, full: true },
                { name: "category", label: "Category", type: "select", defaultValue: "Python", options: NOTE_CATEGORIES.map((c) => ({ value: c, label: c })) },
                { name: "tags", label: "Tags", defaultValue: "python" },
                { name: "topicRef", label: "Related topic", placeholder: "NumPy" },
                { name: "resourceUrl", label: "Resource URL", type: "url" },
                { name: "content", label: "Notes (markdown)", type: "textarea", full: true, rows: 5 },
              ]}
            />
          } />
          {pythonNotes.length === 0 ? (
            <Empty title="No Python resources saved yet" hint="Save links, snippets and explanations here. They also appear in the Knowledge Library." />
          ) : (
            <ul className="space-y-2">
              {pythonNotes.map((note) => (
                <li key={note.id} className="rounded-xl border border-white/8 bg-white/[0.02] px-3 py-2">
                  <p className="text-xs text-soft/90">{note.title}</p>
                  <p className="mt-0.5 text-[0.6rem] text-muted">{note.category}{note.topicRef ? ` · ${note.topicRef}` : ""}</p>
                  {note.resourceUrl ? (
                    <a href={note.resourceUrl} target="_blank" rel="noreferrer noopener" className="mt-1 inline-block text-[0.62rem] text-cyber hover:underline">
                      Open resource
                    </a>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
          <div className="mt-4 rounded-xl border border-white/8 bg-white/[0.02] p-3">
            <p className="text-[0.66rem] uppercase tracking-[0.16em] text-muted">Suggested practice loop</p>
            <ActionForm
              action={addProject}
              columns={1}
              submitLabel="Add starter project"
              fields={[
                { name: "name", label: "Starter project name", defaultValue: "Python data analysis mini-project", full: true },
                { name: "objective", label: "Objective", defaultValue: "Load a CSV with Pandas, clean it, produce 3 Matplotlib/Seaborn charts and a written summary." },
                { name: "stages", label: "Stages", type: "textarea", defaultValue: "Dataset selection\nPandas cleaning\nMatplotlib charts\nSeaborn styling\nWritten summary\nREADME + GitHub push", rows: 6 },
              ]}
            >
              <input type="hidden" name="category" value="python" />
              <input type="hidden" name="department" value="python" />
              <input type="hidden" name="progress" value="0" />
            </ActionForm>
          </div>
        </Panel>
      </section>

      <p className="text-[0.68rem] text-muted">
        Last reviewed {todayIST()}. All progress values derive from topic stages and completed project milestones — ASCEND never marks a
        project complete on your behalf.
      </p>
    </div>
  );
}
