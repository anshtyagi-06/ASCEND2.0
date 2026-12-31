import TopicTracker from "@/components/topic-tracker";
import { ActionForm, ConfirmAction, ModalForm } from "@/components/forms";
import { Badge, Empty, Meter, Panel, SectionTitle, StatCard } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { deptPercent, getAllTopics, getProjects, getSubjects, getUnits } from "@/lib/queries";
import { groupTopicsBySubject } from "@/lib/grouping";
import { addProject, deleteProject, toggleProjectStage, updateProject } from "@/lib/actions";

export const dynamic = "force-dynamic";

const STATUS_TONE: Record<string, string> = {
  idea: "default",
  planning: "blue",
  in_progress: "cyan",
  completed: "success",
  archived: "warn",
};

export default async function HardwarePage() {
  const user = await requireUser();
  const [subjects, unitRows, topics, projects] = await Promise.all([
    getSubjects(user.id),
    getUnits(user.id),
    getAllTopics(user.id),
    getProjects(user.id),
  ]);

  const hardwareTopics = topics.filter((topic) => topic.department === "hardware");
  const groups = groupTopicsBySubject({ subjects, units: unitRows, topics: hardwareTopics, department: "hardware" });
  const hardwareProjects = projects.filter((project) => project.department === "hardware" || project.category === "hardware");
  const totalStages = hardwareProjects.reduce((sum, project) => sum + project.stages.length, 0);
  const doneStages = hardwareProjects.reduce((sum, project) => sum + project.stages.filter((stage) => stage.done).length, 0);

  return (
    <div className="space-y-7">
      <header className="relative overflow-hidden rounded-3xl border border-white/8 bg-gradient-to-br from-graphite/80 via-midnight/70 to-void/90 p-6 sm:p-8" data-reveal>
        <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-cyber/20 blur-3xl" />
        <div className="grid-lines pointer-events-none absolute inset-0 opacity-30" />
        <p className="font-display text-[0.62rem] tracking-[0.3em] text-cyber uppercase">Semiconductor &amp; Hardware Engineering Lab</p>
        <h1 className="mt-3 text-2xl font-semibold sm:text-3xl">
          <span className="text-gradient">Digital → HDL → VLSI → GPU → embedded</span>
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted">
          The hardware track for an ECE student targeting ASIC, VLSI, FPGA, embedded and GPU engineering. Six sections — digital electronics,
          HDL, digital design, VLSI, embedded systems and GPU engineering — plus a hardware project archive with documentation, wiring notes
          and development progress.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Badge tone="cyan">{hardwareTopics.length} topics</Badge>
          <Badge tone="blue">{hardwareProjects.length} hardware projects</Badge>
          <Badge tone="violet">{doneStages}/{totalStages} milestones complete</Badge>
        </div>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Hardware curriculum" value={`${deptPercent(hardwareTopics, "hardware")}%`} sub={`${hardwareTopics.filter((t) => t.stage !== "not_started").length}/${hardwareTopics.length} topics started`} accent="#26D9FF" />
        <StatCard label="VLSI topics started" value={hardwareTopics.filter((t) => ["CMOS Fundamentals", "MOSFET Technology", "ASIC Design Flow", "Physical Design", "Verification", "FPGA Implementation"].includes(t.name) && t.stage !== "not_started").length} sub="of 7 VLSI topics" accent="#4285FF" />
        <StatCard label="HDL topics started" value={hardwareTopics.filter((t) => ["Verilog", "SystemVerilog", "VHDL", "Testbenches", "RTL Design", "Simulation"].includes(t.name) && t.stage !== "not_started").length} sub="of 6 HDL topics" accent="#8657FF" />
        <StatCard label="Project milestones done" value={`${doneStages}/${totalStages}`} sub="Across the hardware archive" accent="#C05BFF" />
      </div>

      <section>
        <SectionTitle
          title="Hardware project archive"
          subtitle="Known project: Hardware-Based Pattern Recognition System. Ideation: Multilevel Password Lock, Digital Memory Game, Digital Temperature Monitoring System. Nothing is marked complete until you confirm it."
          right={
            <ModalForm
              trigger="Add hardware project"
              title="Add a hardware project"
              action={addProject}
              submitLabel="Create project"
              fields={[
                { name: "name", label: "Project name", required: true, full: true },
                { name: "objective", label: "Objective", full: true },
                { name: "description", label: "Description", type: "textarea", full: true, rows: 3 },
                { name: "category", label: "Category", type: "select", defaultValue: "hardware", options: ["hardware", "fpga", "embedded", "vlsi"].map((c) => ({ value: c, label: c })) },
                { name: "department", label: "Department", type: "select", defaultValue: "hardware", options: ["hardware", "projects"].map((d) => ({ value: d, label: d })) },
                { name: "techStack", label: "Tech / tools", placeholder: "Embedded C, Verilog, LTspice", full: true },
                { name: "components", label: "Components", type: "textarea", full: true, rows: 2 },
                { name: "repositoryUrl", label: "Repository / docs link", type: "url" },
                { name: "progress", label: "Progress %", type: "number", min: 0, max: 100, defaultValue: 0 },
                { name: "status", label: "Status", type: "select", defaultValue: "idea", options: ["idea", "planning", "in_progress", "completed", "archived"].map((s) => ({ value: s, label: s })) },
                { name: "stages", label: "Development stages (one per line)", type: "textarea", full: true, rows: 4 },
              ]}
            />
          }
        />
        {hardwareProjects.length === 0 ? (
          <Empty title="No hardware projects yet" hint="Add the Hardware-Based Pattern Recognition System to begin tracking components and stages." />
        ) : (
          <div className="grid gap-4 xl:grid-cols-2">
            {hardwareProjects.map((project) => (
              <div key={project.id} className="glass rounded-2xl p-5" data-reveal>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-base font-semibold text-soft">{project.name}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-muted">{project.objective}</p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-2">
                    <Badge tone={STATUS_TONE[project.status] ?? "default"}>{project.status.replace("_", " ")}</Badge>
                    <span className="text-xs text-cyber">{project.progress}%</span>
                  </div>
                </div>

                <div className="mt-3">
                  <Meter value={project.progress} accent="#26D9FF" />
                </div>

                <p className="mt-3 text-xs leading-relaxed text-muted">{project.description}</p>

                <div className="mt-3 grid gap-2 text-[0.68rem]">
                  {project.components ? (
                    <p className="rounded-xl border border-white/8 bg-white/[0.02] px-3 py-2 text-muted">
                      <span className="text-soft/80">Components:</span> {project.components}
                    </p>
                  ) : null}
                  {project.techStack ? (
                    <p className="rounded-xl border border-white/8 bg-white/[0.02] px-3 py-2 text-muted">
                      <span className="text-soft/80">Stack:</span> {project.techStack}
                    </p>
                  ) : null}
                  {project.repositoryUrl ? (
                    <a href={project.repositoryUrl} target="_blank" rel="noreferrer noopener" className="text-cyber hover:underline">
                      Repository / documentation link
                    </a>
                  ) : null}
                </div>

                {project.stages.length ? (
                  <div className="mt-4 space-y-1.5">
                    <p className="text-[0.62rem] uppercase tracking-[0.16em] text-muted">Development progress</p>
                    {project.stages.map((stage, index) => (
                      <form key={`${project.id}-${index}`} action={toggleProjectStage} className="flex items-center gap-2">
                        <input type="hidden" name="id" value={project.id} />
                        <input type="hidden" name="index" value={index} />
                        <button
                          type="submit"
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border text-[0.55rem] transition-colors ${
                            stage.done ? "border-emerald-400 bg-emerald-400/25 text-emerald-300" : "border-white/20 text-transparent hover:border-cyber/60"
                          }`}
                          aria-label="Toggle development stage"
                        >
                          ✓
                        </button>
                        <span className={`text-[0.7rem] ${stage.done ? "text-muted line-through" : "text-soft/85"}`}>{stage.name}</span>
                      </form>
                    ))}
                  </div>
                ) : null}

                {project.documentation ? (
                  <details className="mt-3">
                    <summary className="cursor-pointer text-[0.68rem] text-cyber">Documentation &amp; wiring notes</summary>
                    <pre className="mt-2 whitespace-pre-wrap rounded-xl border border-white/8 bg-void/60 p-3 text-[0.66rem] leading-relaxed text-muted">{project.documentation}</pre>
                  </details>
                ) : null}

                <details className="mt-3">
                  <summary className="cursor-pointer text-[0.68rem] text-cyber">Edit project documentation</summary>
                  <div className="mt-2">
                    <ActionForm
                      action={updateProject}
                      columns={2}
                      submitLabel="Save project"
                      fields={[
                        { name: "id", label: "", type: "number", defaultValue: project.id },
                        { name: "name", label: "Name", defaultValue: project.name, full: true },
                        { name: "objective", label: "Objective", defaultValue: project.objective, full: true },
                        { name: "description", label: "Description", type: "textarea", defaultValue: project.description, full: true },
                        { name: "components", label: "Components", type: "textarea", defaultValue: project.components, full: true },
                        { name: "techStack", label: "Stack", defaultValue: project.techStack, full: true },
                        { name: "documentation", label: "Documentation / wiring diagrams / code notes", type: "textarea", defaultValue: project.documentation, full: true, rows: 5 },
                        { name: "repositoryUrl", label: "Repository", type: "url", defaultValue: project.repositoryUrl },
                        { name: "progress", label: "Progress %", type: "number", min: 0, max: 100, defaultValue: project.progress },
                        { name: "status", label: "Status", type: "select", defaultValue: project.status, options: ["idea", "planning", "in_progress", "completed", "archived"].map((s) => ({ value: s, label: s })) },
                        { name: "notes", label: "Debugging notes", type: "textarea", defaultValue: project.notes, full: true },
                      ]}
                    />
                  </div>
                </details>

                <div className="mt-3 flex items-center justify-between">
                  <span className="text-[0.62rem] text-muted">
                    {project.stages.filter((stage) => stage.done).length}/{project.stages.length} stages · {project.status === "completed" ? "confirmed complete" : "not marked complete"}
                  </span>
                  <ConfirmAction action={deleteProject} payload={{ id: project.id }} confirmText={`Delete hardware project "${project.name}"?`} />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section>
        <SectionTitle title="Hardware & semiconductor curriculum" subtitle="Digital electronics, HDL, digital design, VLSI, embedded systems and GPU engineering." />
        <TopicTracker groups={groups} />
      </section>
    </div>
  );
}
