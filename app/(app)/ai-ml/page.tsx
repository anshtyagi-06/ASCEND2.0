import TopicTracker from "@/components/topic-tracker";
import { ActionForm, ConfirmAction, ModalForm } from "@/components/forms";
import { Badge, Empty, Meter, Panel, SectionTitle, StatCard } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { deptPercent, getAllTopics, getNotes, getProjects, getSubjects, getUnits } from "@/lib/queries";
import { groupTopicsBySubject } from "@/lib/grouping";
import { addProject, deleteProject, saveNote, toggleProjectStage, updateProject } from "@/lib/actions";
import { NOTE_CATEGORIES } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AiMlPage() {
  const user = await requireUser();
  const [subjects, unitRows, topics, projects, notes] = await Promise.all([
    getSubjects(user.id),
    getUnits(user.id),
    getAllTopics(user.id),
    getProjects(user.id),
    getNotes(user.id),
  ]);

  const aiTopics = topics.filter((topic) => topic.department === "aiml");
  const groups = groupTopicsBySubject({ subjects, units: unitRows, topics: aiTopics, department: "aiml" });
  const aiProjects = projects.filter((project) => project.department === "aiml" || project.category === "aiml");
  const aiNotes = notes.filter((note) => note.category === "AI/ML" || note.tags.toLowerCase().includes("ml"));

  return (
    <div className="space-y-7">
      <header className="relative overflow-hidden rounded-3xl border border-white/8 bg-gradient-to-br from-graphite/80 via-midnight/70 to-void/90 p-6 sm:p-8" data-reveal>
        <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-magenta/25 blur-3xl" />
        <div className="grid-lines pointer-events-none absolute inset-0 opacity-30" />
        <p className="font-display text-[0.62rem] tracking-[0.3em] text-cyber uppercase">AI &amp; Machine Learning Universe</p>
        <h1 className="mt-3 text-2xl font-semibold sm:text-3xl">
          <span className="text-gradient">Mathematics → ML → deep learning → modern AI</span>
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted">
          Tracked from beginner level upward. Four modules: mathematics foundations, core machine learning, deep learning and the modern AI
          stack (PyTorch, TensorFlow, Hugging Face, LLMs, embeddings, vector databases, RAG, agents, deployment). Experiments, datasets,
          models and evaluation results are managed in the AI project tracker below.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Badge tone="magenta">{aiTopics.length} topics</Badge>
          <Badge tone="blue">{aiProjects.length} AI/ML projects</Badge>
          <Badge tone="cyan">{aiNotes.length} saved resources</Badge>
        </div>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="AI/ML progress" value={`${deptPercent(aiTopics, "aiml")}%`} sub={`${aiTopics.filter((t) => t.stage !== "not_started").length}/${aiTopics.length} topics started`} accent="#C05BFF" />
        <StatCard label="Deep learning topics" value={aiTopics.filter((t) => ["Neural Networks", "CNN", "RNN", "Transformers"].includes(t.name) && t.stage !== "not_started").length} sub="Neural networks, CNN, RNN, transformers started" accent="#8657FF" />
        <StatCard label="Modern AI topics" value={aiTopics.filter((t) => ["LLMs", "Retrieval-Augmented Generation", "AI Agents", "Model Deployment"].includes(t.name) && t.stage !== "not_started").length} sub="LLMs, RAG, agents, deployment started" accent="#26D9FF" />
        <StatCard label="Experiment entries" value={aiProjects.length} sub="Datasets, models and evaluation results" accent="#4285FF" />
      </div>

      <section>
        <SectionTitle title="AI/ML curriculum" subtitle="Four modules, 31 topics. Advance a stage only when the concept is genuinely finished." />
        <TopicTracker groups={groups} />
      </section>

      <section className="grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
        <Panel>
          <SectionTitle
            title="AI project & experiment tracker"
            subtitle="Record datasets, models, evaluation results, GitHub links and deployment status for every experiment."
            right={
              <ModalForm
                trigger="New experiment"
                title="Add an AI/ML project or experiment"
                action={addProject}
                submitLabel="Create entry"
                fields={[
                  { name: "name", label: "Experiment / project name", required: true, full: true },
                  { name: "objective", label: "Objective / hypothesis", full: true },
                  { name: "description", label: "Dataset, model and evaluation notes", type: "textarea", full: true, rows: 3 },
                  { name: "category", label: "Category", type: "select", defaultValue: "aiml", options: ["aiml", "research"].map((c) => ({ value: c, label: c })) },
                  { name: "department", label: "Department", type: "select", defaultValue: "aiml", options: ["aiml", "python", "projects"].map((d) => ({ value: d, label: d })) },
                  { name: "techStack", label: "Frameworks / tools", placeholder: "scikit-learn, PyTorch, Weights & Biases", full: true },
                  { name: "repositoryUrl", label: "GitHub repository", type: "url" },
                  { name: "progress", label: "Progress %", type: "number", min: 0, max: 100, defaultValue: 0 },
                  { name: "status", label: "Deployment status", type: "select", defaultValue: "experiment", options: ["idea", "experiment", "training", "evaluating", "deployed", "archived"].map((s) => ({ value: s, label: s })) },
                  { name: "stages", label: "Stages (one per line)", type: "textarea", full: true, rows: 4, placeholder: "Dataset collection\nBaseline model\nEvaluation metrics\nError analysis\nDeployment" },
                ]}
              />
            }
          />
          {aiProjects.length === 0 ? (
            <Empty title="No AI/ML experiments logged yet" hint="Add your first experiment with stages such as dataset → baseline → evaluation → deployment." />
          ) : (
            <div className="space-y-3">
              {aiProjects.map((project) => (
                <div key={project.id} className="rounded-xl border border-white/8 bg-white/[0.02] px-3 py-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-soft">{project.name}</p>
                      <p className="mt-0.5 text-[0.66rem] text-muted">{project.objective || "No objective written yet."}</p>
                      {project.techStack ? <p className="mt-1 text-[0.62rem] text-cyber">Stack: {project.techStack}</p> : null}
                      {project.repositoryUrl ? (
                        <a href={project.repositoryUrl} target="_blank" rel="noreferrer noopener" className="mt-1 inline-block text-[0.62rem] text-cyber hover:underline">
                          Repository
                        </a>
                      ) : null}
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-2">
                      <Badge tone={project.progress === 100 ? "success" : project.progress > 0 ? "cyan" : "default"}>{project.progress}%</Badge>
                      <Badge tone="violet">{project.status}</Badge>
                      <ConfirmAction action={deleteProject} payload={{ id: project.id }} confirmText={`Delete "${project.name}"?`} />
                    </div>
                  </div>
                  <div className="mt-2">
                    <Meter value={project.progress} accent="#C05BFF" />
                  </div>
                  {project.stages.length ? (
                    <div className="mt-3 space-y-1.5">
                      {project.stages.map((stage, index) => (
                        <form key={`${project.id}-${index}`} action={toggleProjectStage} className="flex items-center gap-2">
                          <input type="hidden" name="id" value={project.id} />
                          <input type="hidden" name="index" value={index} />
                          <button
                            type="submit"
                            className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border text-[0.55rem] ${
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
                  <details className="mt-3">
                    <summary className="cursor-pointer text-[0.66rem] text-cyber">Edit experiment details</summary>
                    <div className="mt-2">
                      <ActionForm
                        action={updateProject}
                        columns={2}
                        submitLabel="Save experiment"
                        fields={[
                          { name: "id", label: "", type: "number", defaultValue: project.id },
                          { name: "name", label: "Name", defaultValue: project.name },
                          { name: "objective", label: "Objective", defaultValue: project.objective, full: true },
                          { name: "description", label: "Dataset / model / evaluation", type: "textarea", defaultValue: project.description, full: true },
                          { name: "techStack", label: "Tools", defaultValue: project.techStack },
                          { name: "repositoryUrl", label: "Repository", type: "url", defaultValue: project.repositoryUrl },
                          { name: "progress", label: "Progress %", type: "number", defaultValue: project.progress, min: 0, max: 100 },
                          { name: "status", label: "Status", type: "select", defaultValue: project.status, options: ["idea", "experiment", "training", "evaluating", "deployed", "archived"].map((s) => ({ value: s, label: s })) },
                          { name: "notes", label: "Evaluation results / notes", type: "textarea", full: true, defaultValue: project.notes },
                        ]}
                      />
                    </div>
                  </details>
                </div>
              ))}
            </div>
          )}
        </Panel>

        <Panel>
          <SectionTitle
            title="Learning resources"
            right={
              <ModalForm
                trigger="Add resource"
                title="Save an AI/ML resource"
                action={saveNote}
                submitLabel="Save resource"
                fields={[
                  { name: "title", label: "Title", required: true, full: true },
                  { name: "category", label: "Category", type: "select", defaultValue: "AI/ML", options: NOTE_CATEGORIES.map((c) => ({ value: c, label: c })) },
                  { name: "topicRef", label: "Related topic", placeholder: "Backpropagation" },
                  { name: "tags", label: "Tags", defaultValue: "ai, ml" },
                  { name: "resourceUrl", label: "URL", type: "url" },
                  { name: "content", label: "Notes (markdown)", type: "textarea", full: true, rows: 5 },
                ]}
              />
            }
          />
          {aiNotes.length === 0 ? (
            <Empty title="No AI/ML resources yet" hint="Save paper links, intuition notes and derivations you want to revisit." />
          ) : (
            <ul className="space-y-2">
              {aiNotes.map((note) => (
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
          <div className="mt-4 rounded-xl border border-white/8 bg-white/[0.02] p-3 text-[0.68rem] leading-relaxed text-muted">
            <p className="mb-1.5 text-[0.62rem] uppercase tracking-[0.16em] text-muted">Honest starting point</p>
            Every AI/ML topic begins at “not started”. Nothing here claims prior mastery — the numbers only move when you advance a topic or
            complete an experiment stage.
          </div>
        </Panel>
      </section>
    </div>
  );
}
