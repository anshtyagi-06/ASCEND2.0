import { CalendarDays, GraduationCap, Percent, Plus } from "lucide-react";
import TopicTracker from "@/components/topic-tracker";
import { ActionForm, ConfirmAction, ModalForm } from "@/components/forms";
import { Badge, Empty, KeyValue, Meter, Panel, ProgressRing, SectionTitle, StatCard } from "@/components/ui";
import { requireUser, getProfile } from "@/lib/auth";
import { getAcademicEvents, getAcademicRecords, getAllTopics, getAttendanceWithSubjects, getUnits, getSubjects } from "@/lib/queries";
import { groupTopicsBySubject } from "@/lib/grouping";
import { addAcademicEvent, addSubject, addTopic, deleteAcademicEvent, deleteAcademicRecord, deleteSubject, saveAcademicRecord, saveAttendance } from "@/lib/actions";
import { computeCgpa, projectTargetCgpa } from "@/lib/queries";
import { prettyDate, todayIST } from "@/lib/utils";
import { AreaTrend } from "@/components/charts";

export const dynamic = "force-dynamic";

export default async function AcademicsPage() {
  const user = await requireUser();
  const [subjects, unitRows, topics, records, attendance, events, profile] = await Promise.all([
    getSubjects(user.id),
    getUnits(user.id),
    getAllTopics(user.id),
    getAcademicRecords(user.id),
    getAttendanceWithSubjects(user.id),
    getAcademicEvents(user.id),
    getProfile(user.id),
  ]);

  const collegeSubjects = subjects.filter((subject) => subject.department === "college");
  const groups = groupTopicsBySubject({ subjects, units: unitRows, topics, department: "college" });
  const cgpa = computeCgpa(records.map((r) => ({ semester: r.semester, sgpa: r.sgpa, credits: r.credits })));
  const targets = [8.5, 9.0, 9.5].map((target) => ({ target, ...projectTargetCgpa(records.map((r) => ({ semester: r.semester, sgpa: r.sgpa, credits: r.credits })), target, 5, 20) }));
  const totalCredits = collegeSubjects.reduce((sum, subject) => sum + subject.credits, 0);
  const overallAttendance = attendance.reduce((sum, row) => sum + row.attended, 0);
  const overallConducted = attendance.reduce((sum, row) => sum + row.conducted, 0);
  const today = todayIST();
  const timetable = events.filter((event) => event.dayOfWeek && !event.date);
  const dated = events.filter((event) => event.date).sort((a, b) => (a.date ?? "").localeCompare(b.date ?? ""));
  const trend = cgpa.semesters.map((s) => ({ semester: `Sem ${s.semester}`, sgpa: s.sgpa }));

  return (
    <div className="space-y-7">
      <header className="relative overflow-hidden rounded-3xl border border-white/8 bg-gradient-to-br from-graphite/80 via-midnight/70 to-void/90 p-6 sm:p-8" data-reveal>
        <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-electric/20 blur-3xl" />
        <p className="font-display text-[0.62rem] tracking-[0.3em] text-cyber uppercase">ECE Academics</p>
        <h1 className="mt-3 text-2xl font-semibold sm:text-3xl">
          <span className="text-gradient">{profile?.university}</span>
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted">
          {profile?.degree} · {profile?.branch} · {profile?.semester} · {profile?.academicYear}. Seven Semester IV subjects with syllabus,
          unit-wise topic tracking, attendance management, SGPA/CGPA computation and a target planner.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Badge tone="blue">{collegeSubjects.length} subjects</Badge>
          <Badge tone="cyan">{totalCredits} Semester IV credits</Badge>
          <Badge tone="violet">{groups.reduce((sum, group) => sum + group.topics.length, 0)} topics</Badge>
        </div>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Computed CGPA" value={cgpa.cgpa.toFixed(2)} sub={cgpa.creditsKnown ? "Credit-weighted" : "Equal weights (credits not provided)"} accent="#4285FF" icon={<GraduationCap className="h-4 w-4" />} />
        <StatCard label="Latest SGPA" value={cgpa.semesters.length ? cgpa.semesters[cgpa.semesters.length - 1].sgpa.toFixed(1) : "—"} sub={`Best semester: Sem ${cgpa.bestSemester ?? "—"}`} accent="#26D9FF" />
        <StatCard label="Overall attendance" value={overallConducted ? `${Math.round((overallAttendance / overallConducted) * 100)}%` : "—"} sub={`${overallAttendance}/${overallConducted} classes recorded`} accent="#8657FF" icon={<Percent className="h-4 w-4" />} />
        <StatCard label="Upcoming academic events" value={dated.filter((e) => (e.date ?? "") >= today).length} sub={`${timetable.length} weekly timetable slots`} accent="#C05BFF" icon={<CalendarDays className="h-4 w-4" />} />
      </div>

      <section className="grid gap-5 lg:grid-cols-[1fr_1fr]">
        <Panel>
          <SectionTitle
            title="SGPA records & CGPA"
            subtitle="Only your three confirmed SGPAs are stored. Semester IV results are never invented — add them when they are published."
            right={
              <ModalForm
                trigger="Add / update SGPA"
                title="Add or update a semester SGPA"
                description="Enter the official SGPA from your result. Credits are optional; add them to switch CGPA to credit-weighted calculation."
                action={saveAcademicRecord}
                submitLabel="Save record"
                fields={[
                  { name: "semester", label: "Semester", type: "number", min: 1, max: 8, required: true },
                  { name: "sgpa", label: "SGPA", type: "number", min: 0, max: 10, step: 0.01, required: true },
                  { name: "credits", label: "Semester credits", type: "number", min: 0, step: 0.5, hint: "Leave 0 if unknown" },
                  { name: "note", label: "Note", full: true },
                ]}
              />
            }
          />
          {records.length ? (
            <>
              <div className="space-y-2">
                {records.map((record) => (
                  <div key={record.id} className="flex items-center justify-between gap-3 rounded-xl border border-white/8 bg-white/[0.02] px-3 py-2">
                    <div>
                      <p className="text-xs text-soft/90">Semester {record.semester}</p>
                      <p className="text-[0.62rem] text-muted">
                        SGPA {record.sgpa.toFixed(2)} · {record.credits > 0 ? `${record.credits} credits` : "credits not provided"}
                        {record.note ? ` · ${record.note}` : ""}
                      </p>
                    </div>
                    <ConfirmAction action={deleteAcademicRecord} payload={{ id: record.id }} confirmText="Delete this SGPA record?" />
                  </div>
                ))}
              </div>
              <div className="mt-3">
                <AreaTrend data={trend} xKey="semester" yKey="sgpa" accent="#4285FF" height={150} />
              </div>
            </>
          ) : (
            <Empty title="No academic records yet" hint="Add your SGPA to compute CGPA and projections." />
          )}
          <div className="mt-4">
            <KeyValue label="CGPA formula" value={cgpa.creditsKnown ? "Σ(SGPA × credits) / Σ(credits)" : "Equal-weight average of SGPAs"} />
            <KeyValue label="Semesters recorded" value={records.length} />
          </div>
        </Panel>

        <Panel>
          <SectionTitle
            title="Target CGPA planner"
            subtitle="Projection assumes 20 credits per remaining semester (5 semesters left: IV → VIII) and equal weighting for semesters without credits."
          />
          <div className="space-y-3">
            {targets.map((row) => (
              <div key={row.target} className="rounded-xl border border-white/8 bg-white/[0.02] px-3 py-3">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm text-soft">Target CGPA {row.target.toFixed(1)}</p>
                  <Badge tone={row.possible ? "success" : "danger"}>{row.possible ? `needs ${row.requiredSgpa.toFixed(2)} SGPA` : "not achievable"}</Badge>
                </div>
                <div className="mt-2">
                  <Meter value={Math.max(0, Math.min(100, (row.requiredSgpa / 10) * 100))} accent={row.possible ? "#26D9FF" : "#F43F5E"} />
                </div>
                <p className="mt-1.5 text-[0.64rem] leading-relaxed text-muted">
                  {row.possible
                    ? `You need an average SGPA of ${row.requiredSgpa.toFixed(2)} across the next 5 semesters (${row.assumedCredits} credits each) to reach ${row.target.toFixed(1)}.`
                    : "Requires more than a 10.0 SGPA — mathematically unreachable from the current record."}
                </p>
              </div>
            ))}
          </div>
        </Panel>
      </section>

      <section>
        <SectionTitle
          title="Attendance management"
          subtitle="Enter attended and conducted class counts. Percentages and targets are calculated from your actual numbers."
          right={
            <ModalForm
              trigger="Add subject"
              title="Add an academic subject"
              action={addSubject}
              submitLabel="Add subject"
              fields={[
                { name: "name", label: "Subject name", required: true, full: true },
                { name: "department", label: "Department", type: "select", defaultValue: "college", options: [
                  { value: "college", label: "College Academics" },
                  { value: "gate", label: "GATE" },
                  { value: "dsa", label: "C++ & DSA" },
                  { value: "python", label: "Python" },
                  { value: "aiml", label: "AI & ML" },
                  { value: "hardware", label: "Hardware" },
                  { value: "english", label: "English" },
                ] },
                { name: "code", label: "Course code" },
                { name: "credits", label: "Credits", type: "number", min: 0, step: 0.5 },
                { name: "semester", label: "Semester", defaultValue: "IV" },
                { name: "description", label: "Description", type: "textarea", full: true },
              ]}
            />
          }
        />
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {attendance.map((row) => {
            // Classes you must attend consecutively to reach 75%: (attended + x)/(conducted + x) = 0.75
            const needed = row.conducted ? Math.max(0, Math.ceil((0.75 * row.conducted - row.attended) / 0.25)) : 0;
            return (
              <div key={row.subjectId} className="glass rounded-2xl p-4" data-reveal>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-soft">{row.name}</p>
                    <p className="text-[0.62rem] text-muted">
                      {row.code || "—"} · {row.credits > 0 ? `${row.credits} credits` : "credits not set"}
                    </p>
                  </div>
                  <Badge tone={row.percent >= 75 ? "success" : row.conducted === 0 ? "default" : row.percent >= 65 ? "warn" : "danger"}>
                    {row.conducted ? `${row.percent}%` : "—"}
                  </Badge>
                </div>
                <div className="mt-2">
                  <Meter value={row.percent} accent={row.percent >= 75 ? "#26D9FF" : "#F59E0B"} />
                </div>
                <p className="mt-2 text-[0.62rem] text-muted">
                  {row.attended}/{row.conducted} classes attended
                  {row.conducted ? ` · to reach 75% attend the next ${needed} class${needed === 1 ? "" : "es"} without missing` : ""}
                </p>
                <form
                  action={saveAttendance}
                  className="mt-3 flex flex-wrap items-end gap-2"
                >
                  <input type="hidden" name="subjectId" value={row.subjectId} />
                  <div>
                    <label className="label" htmlFor={`att-${row.subjectId}`}>Attended</label>
                    <input id={`att-${row.subjectId}`} name="attended" type="number" min={0} defaultValue={row.attended} className="field w-[86px] py-1.5 text-xs" />
                  </div>
                  <div>
                    <label className="label" htmlFor={`con-${row.subjectId}`}>Conducted</label>
                    <input id={`con-${row.subjectId}`} name="conducted" type="number" min={0} defaultValue={row.conducted} className="field w-[86px] py-1.5 text-xs" />
                  </div>
                  <button type="submit" className="rounded-xl border border-electric/40 bg-electric/15 px-3 py-1.5 text-xs text-soft transition-colors hover:border-electric/70">
                    Save
                  </button>
                </form>
              </div>
            );
          })}
        </div>
      </section>

      <section className="grid gap-5 lg:grid-cols-2">
        <Panel>
          <SectionTitle
            title="Academic calendar"
            subtitle="Weekly class slots and dated deadlines: internals, practicals, end-semester exams and project submissions."
            right={
              <ModalForm
                trigger={<><Plus className="h-3.5 w-3.5" /> Add event</>}
                title="Add academic event"
                action={addAcademicEvent}
                submitLabel="Add to calendar"
                fields={[
                  { name: "title", label: "Title", required: true, full: true },
                  { name: "kind", label: "Type", type: "select", defaultValue: "assignment", options: [
                    { value: "class", label: "Class slot" },
                    { value: "assignment", label: "Assignment deadline" },
                    { value: "internal", label: "Internal exam" },
                    { value: "practical", label: "Practical exam" },
                    { value: "end_sem", label: "End-semester exam" },
                    { value: "project", label: "Project deadline" },
                  ] },
                  { name: "subject", label: "Subject" },
                  { name: "date", label: "Date (leave blank for a weekly slot)", type: "date" },
                  { name: "dayOfWeek", label: "Weekly slot day", type: "select", defaultValue: "", options: [
                    { value: "", label: "—" },
                    { value: "Monday", label: "Monday" },
                    { value: "Tuesday", label: "Tuesday" },
                    { value: "Wednesday", label: "Wednesday" },
                    { value: "Thursday", label: "Thursday" },
                    { value: "Friday", label: "Friday" },
                    { value: "Saturday", label: "Saturday" },
                  ] },
                  { name: "time", label: "Time", type: "time" },
                  { name: "notes", label: "Notes", type: "textarea", full: true },
                ]}
              />
            }
          />
          <p className="mb-2 text-[0.62rem] uppercase tracking-[0.16em] text-muted">Weekly timetable slots</p>
          <div className="space-y-1.5">
            {timetable.length === 0 ? (
              <p className="text-xs text-muted">No weekly slots yet.</p>
            ) : (
              timetable.map((slot) => (
                <div key={slot.id} className="flex items-center justify-between gap-3 rounded-xl border border-white/8 bg-white/[0.02] px-3 py-2">
                  <div>
                    <p className="text-xs text-soft/90">{slot.title}</p>
                    <p className="text-[0.62rem] text-muted">{slot.dayOfWeek} · {slot.time || "time not set"} · {slot.kind}</p>
                  </div>
                  <ConfirmAction action={deleteAcademicEvent} payload={{ id: slot.id }} confirmText="Delete this timetable slot?" />
                </div>
              ))
            )}
          </div>
          <p className="mb-2 mt-4 text-[0.62rem] uppercase tracking-[0.16em] text-muted">Dated deadlines</p>
          <div className="space-y-1.5">
            {dated.length === 0 ? (
              <p className="text-xs text-muted">No dated events yet. Add internal, practical and end-semester dates as they are announced.</p>
            ) : (
              dated.map((event) => (
                <div key={event.id} className="flex items-center justify-between gap-3 rounded-xl border border-white/8 bg-white/[0.02] px-3 py-2">
                  <div>
                    <p className="text-xs text-soft/90">{event.title}</p>
                    <p className="text-[0.62rem] text-muted">
                      {prettyDate(event.date)} · {event.kind.replace("_", " ")} {event.subject ? `· ${event.subject}` : ""} {event.time ? `· ${event.time}` : ""}
                    </p>
                  </div>
                  <ConfirmAction action={deleteAcademicEvent} payload={{ id: event.id }} confirmText="Delete this event?" />
                </div>
              ))
            )}
          </div>
        </Panel>

        <Panel>
          <SectionTitle title="Semester IV subjects" subtitle="Add your own topics to any subject, or remove subjects you are not taking." />
          <div className="space-y-2">
            {collegeSubjects.map((subject) => {
              const group = groups.find((g) => g.title === subject.name);
              const started = group ? group.topics.filter((t) => t.stage !== "not_started").length : 0;
              const weighted = group
                ? Math.round(
                    (group.topics.reduce((sum, t) => sum + ({ not_started: 0, learning: 0.35, practiced: 0.65, revised: 0.85, mastered: 1 }[t.stage] ?? 0), 0) /
                      Math.max(1, group.topics.length)) *
                      100,
                  )
                : 0;
              return (
                <div key={subject.id} className="rounded-xl border border-white/8 bg-white/[0.02] px-3 py-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-xs text-soft/90">{subject.name}</p>
                      <p className="text-[0.6rem] text-muted">
                        {subject.code || "—"} · {subject.credits} credits · {started}/{group?.topics.length ?? 0} topics started
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <ProgressRing value={weighted} size={46} stroke={4} accent="#4285FF" />
                      <ConfirmAction action={deleteSubject} payload={{ id: subject.id }} confirmText={`Delete ${subject.name} and its topics?`} />
                    </div>
                  </div>
                  <div className="mt-2">
                    <Meter value={weighted} accent="#4285FF" />
                  </div>
                  <details className="mt-2">
                    <summary className="cursor-pointer text-[0.66rem] text-cyber">Add a topic to {subject.name}</summary>
                    <div className="mt-2">
                      <ActionForm
                        action={addTopic}
                        columns={2}
                        submitLabel="Add topic"
                        fields={[
                          { name: "subjectId", label: "", type: "number", defaultValue: subject.id },
                          { name: "name", label: "Topic name", required: true },
                        ]}
                      />
                    </div>
                  </details>
                </div>
              );
            })}
          </div>
        </Panel>
      </section>

      <section>
        <SectionTitle title="Semester IV syllabus & topic tracking" subtitle="Unit-wise topics for every subject. Notes, resources, confidence and revision stage are stored per topic." />
        <TopicTracker groups={groups} />
      </section>
    </div>
  );
}
