"use client";

import { useState, useTransition } from "react";
import { Check, Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { addTask, deleteTask, toggleTask, updateTask } from "@/lib/actions";
import { DEPT_KEYS, PRIORITIES, TASK_STATUSES, cn, deptName, hoursLabel, todayIST } from "@/lib/utils";
import { Badge } from "@/components/ui";
import { playSfx } from "@/lib/sfx";

export type TaskItem = {
  id: number;
  title: string;
  department: string;
  subject: string;
  topic: string;
  priority: string;
  estimatedMinutes: number;
  dueDate: string;
  dueTime: string;
  status: string;
  notes: string;
};

const PRIORITY_TONE: Record<string, string> = { high: "danger", medium: "warn", low: "default" };

function TaskRow({ task }: { task: TaskItem }) {
  const [editing, setEditing] = useState(false);
  const [pending, startTransition] = useTransition();
  const done = task.status === "done";

  function run(action: (formData: FormData) => Promise<void>, formData: FormData) {
    startTransition(async () => {
      await action(formData);
    });
  }

  return (
    <div className={cn("rounded-xl border px-3 py-2.5 transition-all", done ? "border-emerald-400/25 bg-emerald-400/5" : "border-white/8 bg-white/[0.02]")}>
      <div className="flex items-start gap-3">
        <button
          type="button"
          aria-label={done ? "Mark as pending" : "Mark as complete"}
          onClick={() => {
            const formData = new FormData();
            formData.set("id", String(task.id));
            if (!done) playSfx("complete");
            run(toggleTask, formData);
          }}
          className={cn(
            "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-all active:scale-90",
            done ? "border-emerald-400 bg-emerald-400/25 text-emerald-300" : "border-white/20 text-transparent hover:border-cyber/60",
          )}
        >
          <Check className="h-3 w-3" />
        </button>

        <div className="min-w-0 flex-1">
          <p className={cn("text-sm", done ? "text-muted line-through" : "text-soft/95")}>{task.title}</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[0.62rem] text-muted">
            <Badge tone="cyan">{deptName(task.department)}</Badge>
            {task.subject ? <span>{task.subject}</span> : null}
            {task.topic ? <span>· {task.topic}</span> : null}
            <span>· {hoursLabel(task.estimatedMinutes)}</span>
            {task.dueTime ? <span>· {task.dueTime}</span> : null}
            <Badge tone={PRIORITY_TONE[task.priority] ?? "default"}>{task.priority}</Badge>
          </div>
          {task.notes ? <p className="mt-1.5 text-[0.68rem] leading-relaxed text-muted">{task.notes}</p> : null}
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {pending ? <Loader2 className="h-3 w-3 animate-spin text-cyber" /> : null}
          <button
            type="button"
            onClick={() => setEditing((prev) => !prev)}
            className="rounded-lg border border-white/10 p-1.5 text-muted transition-colors hover:border-cyber/50 hover:text-cyber"
            aria-label="Edit task"
          >
            <Pencil className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={() => {
              if (!window.confirm("Delete this task?")) return;
              const formData = new FormData();
              formData.set("id", String(task.id));
              run(deleteTask, formData);
            }}
            className="rounded-lg border border-white/10 p-1.5 text-muted transition-colors hover:border-rose-400/50 hover:text-rose-300"
            aria-label="Delete task"
          >
            <Trash2 className="h-3 w-3" />
          </button>
        </div>
      </div>

      {editing ? (
        <form
          className="mt-3 grid gap-2 border-t border-white/8 pt-3 sm:grid-cols-2"
          onSubmit={(event) => {
            event.preventDefault();
            const formData = new FormData(event.currentTarget);
            formData.set("id", String(task.id));
            run(updateTask, formData);
            setEditing(false);
          }}
        >
          <input name="title" defaultValue={task.title} className="field sm:col-span-2" required />
          <select name="department" defaultValue={task.department} className="field">
            {DEPT_KEYS.map((key) => (
              <option key={key} value={key}>
                {deptName(key)}
              </option>
            ))}
          </select>
          <input name="subject" defaultValue={task.subject} placeholder="Subject" className="field" />
          <input name="topic" defaultValue={task.topic} placeholder="Topic" className="field" />
          <select name="priority" defaultValue={task.priority} className="field">
            {PRIORITIES.map((priority) => (
              <option key={priority} value={priority}>
                {priority}
              </option>
            ))}
          </select>
          <input name="estimatedMinutes" type="number" min={5} defaultValue={task.estimatedMinutes} className="field" />
          <input name="dueDate" type="date" defaultValue={task.dueDate} className="field" />
          <input name="dueTime" type="time" defaultValue={task.dueTime} className="field" />
          <select name="status" defaultValue={task.status} className="field">
            {TASK_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status.replace("_", " ")}
              </option>
            ))}
          </select>
          <textarea name="notes" defaultValue={task.notes} placeholder="Notes" className="field sm:col-span-2" rows={2} />
          <div className="sm:col-span-2">
            <button type="submit" className="rounded-xl border border-electric/40 bg-electric/15 px-3 py-1.5 text-xs text-soft transition-colors hover:border-electric/70">
              Save changes
            </button>
          </div>
        </form>
      ) : null}
    </div>
  );
}

export default function TaskBoard({
  tasks,
  defaultDate,
  showAddForm = true,
}: {
  tasks: TaskItem[];
  defaultDate?: string;
  showAddForm?: boolean;
}) {
  const today = todayIST();
  const [pending, startTransition] = useTransition();
  const [date, setDate] = useState(defaultDate ?? today);

  return (
    <div className="space-y-4">
      {showAddForm ? (
        <form
          className="glass-soft grid gap-2 rounded-2xl p-3 sm:grid-cols-6"
          onSubmit={(event) => {
            event.preventDefault();
            const form = event.currentTarget;
            const formData = new FormData(form);
            if (!formData.get("dueDate")) formData.set("dueDate", date);
            startTransition(async () => {
              await addTask(formData);
              form.reset();
            });
          }}
        >
          <input name="title" placeholder="New task — what exactly will you finish?" className="field sm:col-span-3" required />
          <select name="department" defaultValue="gate" className="field">
            {DEPT_KEYS.map((key) => (
              <option key={key} value={key}>
                {deptName(key)}
              </option>
            ))}
          </select>
          <input name="subject" placeholder="Subject" className="field" />
          <input name="estimatedMinutes" type="number" min={5} defaultValue={45} className="field" />
          <input name="dueDate" type="date" defaultValue={date} className="field" />
          <select name="priority" defaultValue="medium" className="field">
            {PRIORITIES.map((priority) => (
              <option key={priority} value={priority}>
                {priority} priority
              </option>
            ))}
          </select>
          <input name="dueTime" type="time" className="field" />
          <input name="topic" placeholder="Topic" className="field sm:col-span-2" />
          <button
            type="submit"
            disabled={pending}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-electric/40 bg-gradient-to-r from-electric/25 to-neon/25 px-3 py-2 text-xs font-medium text-soft transition-all hover:border-electric/70 active:scale-[0.98] disabled:opacity-60 sm:col-span-2"
          >
            {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
            Add task
          </button>
        </form>
      ) : null}

      <div className="flex items-center gap-2 text-[0.68rem] text-muted">
        <span className="uppercase tracking-[0.16em]">Filter by date</span>
        <input type="date" value={date} onChange={(event) => setDate(event.target.value)} className="field max-w-[170px] py-1 text-xs" />
        {date !== today ? (
          <button type="button" onClick={() => setDate(today)} className="rounded-lg border border-white/10 px-2 py-1 hover:text-soft">
            Today
          </button>
        ) : null}
      </div>

      <div className="space-y-2">
        {tasks.filter((task) => task.dueDate === date).length === 0 ? (
          <p className="rounded-xl border border-dashed border-white/12 px-4 py-6 text-center text-xs text-muted">
            Nothing planned for {date}. Add a task above to build today&apos;s mission.
          </p>
        ) : (
          tasks
            .filter((task) => task.dueDate === date)
            .sort((a, b) => (a.status === "done" ? 1 : 0) - (b.status === "done" ? 1 : 0) || a.priority.localeCompare(b.priority))
            .map((task) => <TaskRow key={task.id} task={task} />)
        )}
      </div>
    </div>
  );
}
