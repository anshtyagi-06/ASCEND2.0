import { Briefcase, ExternalLink, Rocket, Trophy } from "lucide-react";
import { ConfirmAction, ModalForm } from "@/components/forms";
import { Badge, Empty, Meter, Panel, SectionTitle, StatCard } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { getOpportunities, getProjects } from "@/lib/queries";
import { addOpportunity, addProject, deleteOpportunity, deleteProject, toggleProjectStage, updateOpportunity } from "@/lib/actions";
import { prettyDate, todayIST } from "@/lib/utils";

export const dynamic = "force-dynamic";

const OPP_STATUS = ["tracking", "preparing", "applied", "interview", "offer", "rejected", "closed"];
const OPP_TONE: Record<string, string> = {
  tracking: "default",
  preparing: "blue",
  applied: "cyan",
  interview: "violet",
  offer: "success",
  rejected: "danger",
  closed: "warn",
};

export default async function ProjectsPage() {
  const user = await requireUser();
  const [projects, opportunities] = await Promise.all([getProjects(user.id), getOpportunities(user.id)]);
  const today = todayIST();

  const categories = [
    "Semiconductor",
    "ASIC",
    "VLSI",
    "FPGA",
    "Embedded",
    "GPU",
    "Software Engineering",
    "AI/ML",
    "Research",
    "Hackathons",
    "Technical Competitions",
  ];

  const active = projects.filter((project) => project.status !== "completed");
  const completed = projects.filter((project) => project.status === "completed");
  const applying = opportunities.filter((o) => ["preparing", "applied", "interview"].includes(o.status));

  return (
    <div className="space-y-7">
      <header className="relative overflow-hidden rounded-3xl border border-white/8 bg-gradient-to-br from-graphite/80 via-midnight/70 to-void/90 p-6 sm:p-8" data-reveal>
        <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-electric/20 blur-3xl" />
        <div className="grid-lines pointer-events-none inset-0 absolute opacity-30" />
        <p className="font-display text-[0.62rem] tracking-[0.3em] text-cyber uppercase">Projects, Internships &amp; Opportunities</p>
        <h1 className="mt-3 text-2xl font-semibold sm:text-3xl">
          <span className="text-gradient">Career development command center</span>
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted">
          Project management with objectives, stacks, components, repositories, documentation, milestones and progress — plus an internship
          vault tracking company, role, eligibility, skills, deadlines, application URL, preparation, application date, status and interview
          notes.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {categories.slice(0, 8).map((category) => (
            <Badge key={category} tone="cyan">
              {category}
            </Badge>
          ))}
        </div>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Projects tracked" value={projects.length} sub={`${active.length} active · ${completed.length} confirmed complete`} accent="#4285FF" icon={<Rocket className="h-4 w-4" />} />
        <StatCard label="Opportunities" value={opportunities.length} sub={`${applying.length} in preparation or applied`} accent="#26D9FF" icon={<Briefcase className="h-4 w-4" />} />
        <StatCard label="Competitions & hackathons" value={opportunities.filter((o) => ["hackathon", "competition"].includes(o.category)).length} sub="Tracked competitions" accent="#C05BFF" icon={<Trophy className="h-4 w-4" />} />
        <StatCard label="Unverified records" value={opportunities.filter((o) => !o.verified).length} sub="Confirm details on official portals" accent="#8657FF" />
      </div>

      <section className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
        <Panel>
          <SectionTitle
            title="Project management"
            subtitle="Hardware, software and AI projects in one place. Milestones drive progress automatically."
            right={
              <ModalForm
                trigger="Add project"
                title="Add a project"
                action={addProject}
                submitLabel="Create project"
                fields={[
                  { name: "name", label: "Project name", required: true, full: true },
                  { name: "objective", label: "Objective", full: true },
                  { name: "description", label: "Description", type: "textarea", full: true, rows: 3 },
                  { name: "category", label: "Category", type: "select", defaultValue: "software", options: ["hardware", "software", "aiml", "python", "vlsi", "embedded", "research"].map((c) => ({ value: c, label: c })) },
                  { name: "department", label: "Department", type: "select", defaultValue: "projects", options: ["projects", "hardware", "python", "aiml"].map((d) => ({ value: d, label: d })) },
                  { name: "techStack", label: "Technology stack", full: true },
                  { name: "components", label: "Components", type: "textarea", full: true, rows: 2 },
                  { name: "repositoryUrl", label: "Repository URL", type: "url" },
                  { name: "progress", label: "Progress %", type: "number", min: 0, max: 100, defaultValue: 0 },
                  { name: "status", label: "Status", type: "select", defaultValue: "idea", options: ["idea", "planning", "in_progress", "completed", "archived"].map((s) => ({ value: s, label: s })) },
                  { name: "stages", label: "Milestones (one per line)", type: "textarea", full: true, rows: 4 },
                ]}
              />
            }
          />
          {projects.length === 0 ? (
            <Empty title="No projects yet" hint="Add your first project with milestones." />
          ) : (
            <div className="space-y-3">
              {projects.map((project) => (
                <div key={project.id} className="rounded-xl border border-white/8 bg-white/[0.02] px-3 py-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-soft">{project.name}</p>
                      <p className="mt-0.5 text-[0.66rem] text-muted">{project.objective || "No objective written yet."}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <Badge tone={project.progress === 100 ? "success" : project.progress > 0 ? "cyan" : "default"}>{project.progress}%</Badge>
                      <Badge tone="violet">{project.status.replace("_", " ")}</Badge>
                      <ConfirmAction action={deleteProject} payload={{ id: project.id }} confirmText={`Delete "${project.name}"?`} />
                    </div>
                  </div>
                  <div className="mt-2">
                    <Meter value={project.progress} accent="#4285FF" />
                  </div>
                  {project.techStack ? <p className="mt-2 text-[0.62rem] text-cyber">Stack: {project.techStack}</p> : null}
                  {project.stages.length ? (
                    <div className="mt-2 space-y-1">
                      {project.stages.map((stage, index) => (
                        <form key={`${project.id}-${index}`} action={toggleProjectStage} className="flex items-center gap-2">
                          <input type="hidden" name="id" value={project.id} />
                          <input type="hidden" name="index" value={index} />
                          <button
                            type="submit"
                            className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border text-[0.55rem] ${
                              stage.done ? "border-emerald-400 bg-emerald-400/25 text-emerald-300" : "border-white/20 text-transparent hover:border-cyber/60"
                            }`}
                            aria-label="Toggle milestone"
                          >
                            ✓
                          </button>
                          <span className={`text-[0.68rem] ${stage.done ? "text-muted line-through" : "text-soft/85"}`}>{stage.name}</span>
                        </form>
                      ))}
                    </div>
                  ) : null}
                  {project.repositoryUrl ? (
                    <a href={project.repositoryUrl} target="_blank" rel="noreferrer noopener" className="mt-2 inline-flex items-center gap-1 text-[0.62rem] text-cyber hover:underline">
                      Repository <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </Panel>

        <Panel>
          <SectionTitle
            title="Internship vault"
            subtitle="Known records are kept with their official URLs. Deadlines and eligibility stay unverified until you confirm them officially."
            right={
              <ModalForm
                trigger="Add opportunity"
                title="Add an opportunity"
                action={addOpportunity}
                submitLabel="Add record"
                fields={[
                  { name: "organization", label: "Company / organisation", required: true },
                  { name: "title", label: "Role / programme", required: true },
                  { name: "category", label: "Category", type: "select", defaultValue: "internship", options: ["internship", "hackathon", "competition", "research", "training", "job"].map((c) => ({ value: c, label: c })) },
                  { name: "role", label: "Role" },
                  { name: "eligibility", label: "Eligibility" },
                  { name: "skills", label: "Skills required" },
                  { name: "deadline", label: "Deadline", type: "date" },
                  { name: "url", label: "Official URL", type: "url" },
                  { name: "status", label: "Status", type: "select", defaultValue: "tracking", options: OPP_STATUS.map((s) => ({ value: s, label: s })) },
                  { name: "prepNotes", label: "Preparation notes", type: "textarea", full: true, rows: 3 },
                ]}
              />
            }
          />
          {opportunities.length === 0 ? (
            <Empty title="No opportunities tracked" hint="Add internships, hackathons and competitions you are targeting." />
          ) : (
            <div className="space-y-3">
              {opportunities.map((item) => (
                <div key={item.id} className="rounded-xl border border-white/8 bg-white/[0.02] px-3 py-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-soft">{item.title}</p>
                      <p className="text-[0.66rem] text-cyber">{item.organization} · {item.category}</p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1.5">
                      <Badge tone={OPP_TONE[item.status] ?? "default"}>{item.status}</Badge>
                      <span className="text-[0.6rem] text-muted">{item.verified ? "verified" : "unverified record"}</span>
                    </div>
                  </div>
                  {item.prepNotes ? <p className="mt-2 text-[0.68rem] leading-relaxed text-muted">{item.prepNotes}</p> : null}
                  <div className="mt-2 grid gap-1 text-[0.64rem] text-muted">
                    {item.role ? <p><span className="text-soft/80">Role:</span> {item.role}</p> : null}
                    {item.eligibility ? <p><span className="text-soft/80">Eligibility:</span> {item.eligibility}</p> : null}
                    {item.skills ? <p><span className="text-soft/80">Skills:</span> {item.skills}</p> : null}
                    {item.deadline ? (
                      <p>
                        <span className="text-soft/80">Deadline:</span> {prettyDate(item.deadline)}
                        {item.deadline < today ? " (past)" : ""}
                      </p>
                    ) : (
                      <p><span className="text-soft/80">Deadline:</span> not recorded — verify officially</p>
                    )}
                    {item.appliedOn ? <p><span className="text-soft/80">Applied on:</span> {prettyDate(item.appliedOn)}</p> : null}
                  </div>
                  {item.interviewNotes ? (
                    <p className="mt-2 rounded-lg border border-white/8 px-2.5 py-2 text-[0.66rem] text-muted">
                      <span className="text-soft/80">Interview notes:</span> {item.interviewNotes}
                    </p>
                  ) : null}
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    {item.url ? (
                      <a href={item.url} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1 text-[0.64rem] text-cyber hover:underline">
                        Official page <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : null}
                    <details className="w-full">
                      <summary className="cursor-pointer text-[0.64rem] text-cyber">Update application tracking</summary>
                      <div className="mt-2">
                        <form action={updateOpportunity} className="grid gap-2 sm:grid-cols-2">
                          <input type="hidden" name="id" value={item.id} />
                          <select name="status" defaultValue={item.status} className="field text-xs">
                            {OPP_STATUS.map((status) => (
                              <option key={status} value={status}>
                                {status}
                              </option>
                            ))}
                          </select>
                          <input name="appliedOn" type="date" defaultValue={item.appliedOn ?? ""} className="field text-xs" />
                          <input name="deadline" type="date" defaultValue={item.deadline ?? ""} className="field text-xs" />
                          <label className="flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-xs text-muted">
                            <input type="checkbox" name="verified" defaultChecked={item.verified} className="h-3.5 w-3.5" />
                            Verified from official source
                          </label>
                          <input name="organization" type="hidden" value={item.organization} />
                          <input name="title" type="hidden" value={item.title} />
                          <input name="category" type="hidden" value={item.category} />
                          <input name="role" type="hidden" value={item.role} />
                          <input name="eligibility" type="hidden" value={item.eligibility} />
                          <input name="skills" type="hidden" value={item.skills} />
                          <input name="url" type="hidden" value={item.url} />
                          <textarea name="prepNotes" defaultValue={item.prepNotes} rows={2} className="field text-xs sm:col-span-2" placeholder="Preparation notes" />
                          <textarea name="interviewNotes" defaultValue={item.interviewNotes} rows={2} className="field text-xs sm:col-span-2" placeholder="Interview notes" />
                          <div className="flex items-center gap-2 sm:col-span-2">
                            <button type="submit" className="rounded-xl border border-electric/40 bg-electric/15 px-3 py-1.5 text-xs text-soft hover:border-electric/70">
                              Save tracking
                            </button>
                          </div>
                        </form>
                        <ConfirmAction action={deleteOpportunity} payload={{ id: item.id }} confirmText={`Delete ${item.title}?`} className="mt-2" />
                      </div>
                    </details>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </section>
    </div>
  );
}
