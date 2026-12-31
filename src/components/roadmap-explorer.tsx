"use client";

import { useMemo, useState, useTransition } from "react";
import { CalendarDays, Check, Copy, List, Loader2, Pencil, Plus, RotateCcw, Trash2 } from "lucide-react";
import {
  addRoadmapItem,
  deleteRoadmapItem,
  duplicateRoadmapItem,
  saveRoadmapMonth,
  setRoadmapStatus,
  updateRoadmapItem,
} from "@/lib/actions";
import { ActionForm, ConfirmAction, IconSubmit, ModalForm } from "@/components/forms";
import { DEPT_KEYS, PRIORITIES, cn, deptName, hoursLabel, monthName, prettyDate, todayIST, weekdayOf } from "@/lib/utils";
import { Badge, Meter } from "@/components/ui";

export type MonthItem = {
  id: number;
  year: number;
  month: number;
  headline: string;
  objectives: string;
  learningTargets: string;
  academicTargets: string;
  projectTargets: string;
  milestone: string;
  reflection: string;
};

export type RoadmapRow = {
  id: number;
  year: number;
  month: number;
  week: number;
  date: string | null;
  department: string;
  subject: string;
  title: string;
  topic: string;
  startTime: string;
  endTime: string;
  plannedMinutes: number;
  priority: string;
  status: string;
  notes: string;
  resourceUrl: string;
};

const STATUS_TONE: Record<string, string> = { planned: "default", in_progress: "blue", done: "success", skipped: "warn" };
const DEPT_OPTIONS = DEPT_KEYS.map((key) => ({ value: key, label: deptName(key) }));
const PRIORITY_OPTIONS = PRIORITIES.map((p) => ({ value: p, label: p }));

function ItemCard({ item }: { item: RoadmapRow }) {
  const [editing, setEditing] = useState(false);
  const [pending, startTransition] = useTransition();
  const done = item.status === "done";

  return (
    <div className={cn("rounded-xl border px-3 py-2.5 transition-colors", done ? "border-emerald-400/25 bg-emerald-400/5" : "border-white/8 bg-white/[0.02]")}>
      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={() => {
            const formData = new FormData();
            formData.set("id", String(item.id));
            formData.set("status", done ? "planned" : "done");
            formData.set("title", item.title);
            startTransition(async () => {
              await setRoadmapStatus(formData);
            });
          }}
          className={cn(
            "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-all active:scale-90",
            done ? "border-emerald-400 bg-emerald-400/25 text-emerald-300" : "border-white/20 text-transparent hover:border-cyber/60",
          )}
          aria-label="Toggle roadmap item completion"
        >
          <Check className="h-3 w-3" />
        </button>
        <div className="min-w-0 flex-1">
          <p className={cn("text-sm", done ? "text-muted line-through" : "text-soft/95")}>{item.title}</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[0.62rem] text-muted">
            <Badge tone="cyan">{deptName(item.department)}</Badge>
            {item.subject ? <span>{item.subject}</span> : null}
            {item.date ? <span>· {prettyDate(item.date)}</span> : null}
            <span>· week {item.week}</span>
            <span>· {hoursLabel(item.plannedMinutes)}</span>
            {item.startTime ? <span>· {item.startTime}{item.endTime ? `–${item.endTime}` : ""}</span> : null}
            <Badge tone={item.priority === "high" ? "danger" : item.priority === "low" ? "default" : "warn"}>{item.priority}</Badge>
            <Badge tone={STATUS_TONE[item.status] ?? "default"}>{item.status.replace("_", " ")}</Badge>
          </div>
          {item.notes ? <p className="mt-1.5 text-[0.68rem] leading-relaxed text-muted">{item.notes}</p> : null}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {pending ? <Loader2 className="h-3 w-3 animate-spin text-cyber" /> : null}
          <button type="button" onClick={() => setEditing((prev) => !prev)} className="rounded-lg border border-white/10 p-1.5 text-muted hover:border-cyber/50 hover:text-cyber" aria-label="Edit">
            <Pencil className="h-3 w-3" />
          </button>
          <IconSubmit action={duplicateRoadmapItem} payload={{ id: item.id }} title="Duplicate to next day">
            <Copy className="h-3 w-3" />
          </IconSubmit>
          <ConfirmAction action={deleteRoadmapItem} payload={{ id: item.id }} confirmText="Delete this roadmap item?" />
        </div>
      </div>

      {editing ? (
        <div className="mt-3 border-t border-white/8 pt-3">
          <ActionForm
            action={updateRoadmapItem}
            columns={2}
            submitLabel="Update item"
            onDone={() => setEditing(false)}
            fields={[
              { name: "id", label: "", type: "text", defaultValue: item.id, full: false },
              { name: "title", label: "Title", defaultValue: item.title, full: true, required: true },
              { name: "department", label: "Department", type: "select", options: DEPT_OPTIONS, defaultValue: item.department },
              { name: "subject", label: "Subject", defaultValue: item.subject },
              { name: "topic", label: "Topic", defaultValue: item.topic },
              { name: "month", label: "Month (1-12)", type: "number", min: 1, max: 12, defaultValue: item.month },
              { name: "week", label: "Week", type: "number", min: 1, max: 5, defaultValue: item.week },
              { name: "date", label: "Date", type: "date", defaultValue: item.date ?? "" },
              { name: "startTime", label: "Start time", type: "time", defaultValue: item.startTime },
              { name: "endTime", label: "End time", type: "time", defaultValue: item.endTime },
              { name: "plannedMinutes", label: "Planned minutes", type: "number", min: 5, defaultValue: item.plannedMinutes },
              { name: "priority", label: "Priority", type: "select", options: PRIORITY_OPTIONS, defaultValue: item.priority },
              {
                name: "status",
                label: "Status",
                type: "select",
                options: ["planned", "in_progress", "done", "skipped"].map((s) => ({ value: s, label: s.replace("_", " ") })),
                defaultValue: item.status,
              },
              { name: "resourceUrl", label: "Resource URL", type: "url", defaultValue: item.resourceUrl },
              { name: "notes", label: "Notes", type: "textarea", defaultValue: item.notes, full: true },
            ]}
          />
        </div>
      ) : null}
    </div>
  );
}

export default function RoadmapExplorer({ months, items }: { months: MonthItem[]; items: RoadmapRow[] }) {
  const today = todayIST();
  const [view, setView] = useState<"year" | "month" | "day" | "list">("year");
  const [month, setMonth] = useState(Number(today.slice(5, 7)));
  const [date, setDate] = useState(today);
  const [deptFilter, setDeptFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const monthMeta = months.find((m) => m.month === month);
  const monthItems = useMemo(() => items.filter((i) => i.month === month), [items, month]);
  const weeks = useMemo(() => {
    const map = new Map<number, RoadmapRow[]>();
    for (const item of monthItems) {
      map.set(item.week, [...(map.get(item.week) ?? []), item]);
    }
    return [...map.entries()].sort((a, b) => a[0] - b[0]);
  }, [monthItems]);

  const filtered = items.filter(
    (item) => (deptFilter === "all" || item.department === deptFilter) && (statusFilter === "all" || item.status === statusFilter),
  );

  const addFields = (fixedMonth: number, fixedDate?: string) => [
    { name: "title", label: "Title", required: true, full: true },
    { name: "department", label: "Department", type: "select" as const, options: DEPT_OPTIONS, defaultValue: "gate" },
    { name: "subject", label: "Subject" },
    { name: "topic", label: "Topic" },
    { name: "month", label: "Month", type: "number" as const, min: 1, max: 12, defaultValue: fixedMonth },
    { name: "week", label: "Week", type: "number" as const, min: 1, max: 5, defaultValue: 1 },
    { name: "date", label: "Date", type: "date" as const, defaultValue: fixedDate ?? "" },
    { name: "startTime", label: "Start time", type: "time" as const },
    { name: "endTime", label: "End time", type: "time" as const },
    { name: "plannedMinutes", label: "Planned minutes", type: "number" as const, min: 5, defaultValue: 60 },
    { name: "priority", label: "Priority", type: "select" as const, options: PRIORITY_OPTIONS, defaultValue: "medium" },
    { name: "resourceUrl", label: "Resource URL", type: "url" as const },
    { name: "notes", label: "Notes", type: "textarea" as const, full: true },
  ];

  return (
    <div className="space-y-5">
      <div className="glass-soft flex flex-wrap items-center justify-between gap-3 rounded-2xl p-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["year", "Year view", CalendarDays],
              ["month", "Month & week view", List],
              ["day", "Day timetable", CalendarDays],
              ["list", "Full list", List],
            ] as const
          ).map(([value, label, Icon]) => (
            <button
              key={value}
              type="button"
              onClick={() => setView(value)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs transition-colors",
                view === value ? "border-cyber/50 bg-cyber/10 text-cyber" : "border-white/10 text-muted hover:text-soft",
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>
        <ModalForm
          trigger={
            <>
              <Plus className="h-3.5 w-3.5" /> Add roadmap item
            </>
          }
          title="Add roadmap item"
          description="Plan a unit, chapter, topic or task inside the 2027 roadmap."
          action={addRoadmapItem}
          fields={addFields(month, view === "day" ? date : undefined)}
          submitLabel="Add to roadmap"
        />
      </div>

      {view === "year" ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => {
            const meta = months.find((row) => row.month === m);
            const list = items.filter((item) => item.month === m);
            const done = list.filter((item) => item.status === "done").length;
            const percent = list.length ? Math.round((done / list.length) * 100) : 0;
            const planned = list.reduce((sum, item) => sum + item.plannedMinutes, 0);
            return (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setMonth(m);
                  setView("month");
                }}
                className="glass group relative overflow-hidden rounded-2xl p-4 text-left transition-all hover:-translate-y-1 hover:border-cyber/40"
                data-reveal
              >
                <div className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full bg-electric/15 blur-2xl transition-opacity group-hover:opacity-100" />
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-display text-[0.6rem] tracking-[0.26em] text-muted uppercase">2027</p>
                    <h3 className="mt-1 text-lg font-semibold text-soft">{monthName(m)}</h3>
                    <p className="mt-0.5 text-xs text-cyber">{meta?.headline || "Plan this month"}</p>
                  </div>
                  <Badge tone={percent >= 70 ? "success" : percent > 0 ? "cyan" : "default"}>{percent}%</Badge>
                </div>
                <p className="mt-2 line-clamp-2 text-[0.7rem] leading-relaxed text-muted">{meta?.milestone || meta?.objectives || "No milestone set yet."}</p>
                <div className="mt-3">
                  <Meter value={percent} accent="#4285FF" />
                </div>
                <div className="mt-2 flex items-center justify-between text-[0.62rem] text-muted">
                  <span>{list.length} items · {hoursLabel(planned)} planned</span>
                  <span>{done} done</span>
                </div>
              </button>
            );
          })}
        </div>
      ) : null}

      {view === "month" ? (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-1.5">
            {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMonth(m)}
                className={cn(
                  "rounded-lg border px-2.5 py-1 text-[0.68rem] transition-colors",
                  month === m ? "border-cyber/50 bg-cyber/10 text-cyber" : "border-white/10 text-muted hover:text-soft",
                )}
              >
                {monthName(m).slice(0, 3)}
              </button>
            ))}
          </div>

          <div className="glass rounded-2xl p-5" data-reveal>
            <h3 className="text-lg font-semibold text-soft">
              {monthName(month)} 2027 <span className="text-sm font-normal text-cyber">— {monthMeta?.headline}</span>
            </h3>
            <div className="mt-3 grid gap-2 text-xs text-muted sm:grid-cols-2">
              <p><span className="text-soft/80">Objectives:</span> {monthMeta?.objectives || "—"}</p>
              <p><span className="text-soft/80">Learning targets:</span> {monthMeta?.learningTargets || "—"}</p>
              <p><span className="text-soft/80">Academic targets:</span> {monthMeta?.academicTargets || "—"}</p>
              <p><span className="text-soft/80">Project targets:</span> {monthMeta?.projectTargets || "—"}</p>
              <p className="sm:col-span-2"><span className="text-soft/80">Milestone:</span> {monthMeta?.milestone || "—"}</p>
              <p className="sm:col-span-2"><span className="text-soft/80">Reflection:</span> {monthMeta?.reflection || "Not written yet."}</p>
            </div>
            <details className="mt-4 rounded-xl border border-white/10 bg-white/[0.02] p-3">
              <summary className="cursor-pointer text-xs text-cyber">Edit month plan</summary>
              <div className="mt-3">
                <ActionForm
                  action={saveRoadmapMonth}
                  columns={2}
                  submitLabel="Save month plan"
                  fields={[
                    { name: "month", label: "", type: "number", defaultValue: month },
                    { name: "year", label: "", type: "number", defaultValue: 2027 },
                    { name: "headline", label: "Headline", defaultValue: monthMeta?.headline, full: true },
                    { name: "objectives", label: "Main objectives", type: "textarea", defaultValue: monthMeta?.objectives, full: true },
                    { name: "learningTargets", label: "Learning targets", type: "textarea", defaultValue: monthMeta?.learningTargets, full: true },
                    { name: "academicTargets", label: "Academic targets", type: "textarea", defaultValue: monthMeta?.academicTargets, full: true },
                    { name: "projectTargets", label: "Project targets", type: "textarea", defaultValue: monthMeta?.projectTargets, full: true },
                    { name: "milestone", label: "Monthly milestone", type: "textarea", defaultValue: monthMeta?.milestone, full: true },
                    { name: "reflection", label: "Reflection", type: "textarea", defaultValue: monthMeta?.reflection, full: true },
                  ]}
                />
              </div>
            </details>
          </div>

          {weeks.length === 0 ? (
            <p className="rounded-xl border border-dashed border-white/12 px-4 py-8 text-center text-xs text-muted">
              No roadmap items in {monthName(month)} 2027 yet. Use “Add roadmap item” to plan the month.
            </p>
          ) : (
            weeks.map(([week, weekItems]) => {
              const weekDone = weekItems.filter((i) => i.status === "done").length;
              const weekMinutes = weekItems.reduce((sum, i) => sum + i.plannedMinutes, 0);
              const weekGoal = weekItems.find((i) => i.subject)?.subject ?? deptName(weekItems[0].department);
              return (
                <div key={week} className="glass rounded-2xl p-4" data-reveal>
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h4 className="text-sm font-semibold text-soft">Week {week}</h4>
                      <p className="text-[0.68rem] text-muted">
                        Weekly goal focus: {weekGoal} · {hoursLabel(weekMinutes)} planned · {weekDone}/{weekItems.length} complete
                      </p>
                    </div>
                    <Badge tone={weekDone === weekItems.length && weekItems.length > 0 ? "success" : "cyan"}>
                      {weekItems.length ? Math.round((weekDone / weekItems.length) * 100) : 0}%
                    </Badge>
                  </div>
                  <div className="space-y-2">
                    {weekItems
                      .slice()
                      .sort((a, b) => (a.date ?? "").localeCompare(b.date ?? ""))
                      .map((item) => (
                        <ItemCard key={item.id} item={item} />
                      ))}
                  </div>
                </div>
              );
            })
          )}
        </div>
      ) : null}

      {view === "day" ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
            <span className="uppercase tracking-[0.16em]">Day</span>
            <input type="date" value={date} onChange={(event) => setDate(event.target.value)} className="field max-w-[180px] py-1 text-xs" />
            <button
              type="button"
              onClick={() => setDate(today)}
              className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2 py-1 hover:text-soft"
            >
              <RotateCcw className="h-3 w-3" /> Today
            </button>
            <span>{weekdayOf(date)}</span>
          </div>
          {items.filter((item) => item.date === date).length === 0 ? (
            <p className="rounded-xl border border-dashed border-white/12 px-4 py-8 text-center text-xs text-muted">
              Nothing scheduled on {prettyDate(date)}. Add a timetable entry with the button above.
            </p>
          ) : (
            <div className="space-y-2">
              {items
                .filter((item) => item.date === date)
                .sort((a, b) => a.startTime.localeCompare(b.startTime))
                .map((item) => (
                  <ItemCard key={item.id} item={item} />
                ))}
            </div>
          )}
        </div>
      ) : null}

      {view === "list" ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <select value={deptFilter} onChange={(event) => setDeptFilter(event.target.value)} className="field max-w-[180px] py-1.5 text-xs">
              <option value="all">All departments</option>
              {DEPT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="field max-w-[180px] py-1.5 text-xs">
              <option value="all">All statuses</option>
              {["planned", "in_progress", "done", "skipped"].map((status) => (
                <option key={status} value={status}>
                  {status.replace("_", " ")}
                </option>
              ))}
            </select>
            <span className="text-[0.68rem] text-muted">{filtered.length} items</span>
          </div>
          <div className="space-y-2">
            {filtered.slice(0, 200).map((item) => (
              <ItemCard key={item.id} item={item} />
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
