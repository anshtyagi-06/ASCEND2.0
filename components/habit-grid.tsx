"use client";

import { useState, useTransition } from "react";
import { Check, Flame, Loader2, Plus, Trash2 } from "lucide-react";
import { addHabit, deleteHabit, toggleHabitArchive, toggleHabitDay } from "@/lib/actions";
import { addDays, cn, prettyDate, todayIST, weekStart } from "@/lib/utils";
import { Badge } from "@/components/ui";
import { playSfx } from "@/lib/sfx";

export type HabitItem = {
  id: number;
  name: string;
  accent: string;
  icon: string;
  targetPerWeek: number;
  archived: boolean;
};

export type CompletionItem = { habitId: number; day: string };

const ACCENTS = ["#4285FF", "#26D9FF", "#8657FF", "#C05BFF", "#7FE6FF"];

function streakOf(days: Set<string>, today: string): number {
  let streak = 0;
  let cursor = days.has(today) ? today : addDays(today, -1);
  while (days.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

function HabitCard({
  habit,
  completions,
  today,
  days,
}: {
  habit: HabitItem;
  completions: CompletionItem[];
  today: string;
  days: string[];
}) {
  const [pending, startTransition] = useTransition();
  const own = completions.filter((c) => c.habitId === habit.id);
  const ownDays = new Set(own.map((c) => c.day));
  const streak = streakOf(ownDays, today);
  const weekStartDay = weekStart(today);
  const weekDone = own.filter((c) => c.day >= weekStartDay).length;
  const rate = days.length ? Math.round((days.filter((d) => ownDays.has(d)).length / days.length) * 100) : 0;
  const doneToday = ownDays.has(today);

  function toggle(day: string) {
    const formData = new FormData();
    formData.set("habitId", String(habit.id));
    formData.set("day", day);
    if (day === today && !doneToday) playSfx("complete");
    startTransition(async () => {
      await toggleHabitDay(formData);
    });
  }

  return (
    <div
      className="glass relative overflow-hidden rounded-2xl p-4 transition-transform duration-300 hover:-translate-y-0.5"
      style={{ boxShadow: doneToday ? `0 0 32px -14px ${habit.accent}` : undefined }}
      data-reveal
    >
      <div className="pointer-events-none absolute -right-10 -top-12 h-28 w-28 rounded-full opacity-25 blur-2xl" style={{ background: habit.accent }} />
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-soft">{habit.name}</p>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-[0.62rem] text-muted">
            <span className="inline-flex items-center gap-1">
              <Flame className="h-3 w-3 text-amber-300" />
              {streak}d streak
            </span>
            <span>· {weekDone}/{habit.targetPerWeek} this week</span>
            <span>· {rate}% of {days.length}d</span>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {pending ? <Loader2 className="h-3 w-3 animate-spin text-cyber" /> : null}
          <button
            type="button"
            onClick={() => {
              if (!window.confirm(`Delete habit "${habit.name}" and all of its check-ins?`)) return;
              const formData = new FormData();
              formData.set("id", String(habit.id));
              startTransition(async () => {
                await deleteHabit(formData);
              });
            }}
            className="rounded-lg border border-white/10 p-1.5 text-muted transition-colors hover:border-rose-400/50 hover:text-rose-300"
            aria-label="Delete habit"
          >
            <Trash2 className="h-3 w-3" />
          </button>
        </div>
      </div>

      <div className="relative mt-3 flex items-center gap-1.5">
        {days.slice(-30).map((day) => {
          const done = ownDays.has(day);
          return (
            <span
              key={day}
              title={`${prettyDate(day)}${done ? " — completed" : ""}`}
              className={cn("h-3.5 w-[7px] rounded-sm transition-colors", done ? "" : "bg-white/8")}
              style={done ? { background: habit.accent } : undefined}
            />
          );
        })}
      </div>

      <div className="relative mt-4 flex items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {Array.from({ length: 7 }, (_, i) => addDays(weekStartDay, i)).map((day) => {
            const done = ownDays.has(day);
            const isFuture = day > today;
            return (
              <button
                key={day}
                type="button"
                disabled={isFuture}
                onClick={() => toggle(day)}
                title={`${prettyDate(day)}${isFuture ? " (future)" : ""}`}
                className={cn(
                  "flex h-7 w-7 items-center justify-center rounded-lg border text-[0.58rem] transition-all active:scale-90",
                  done ? "border-transparent text-void" : "border-white/12 text-muted hover:border-white/30",
                  isFuture && "cursor-not-allowed opacity-30",
                )}
                style={done ? { background: habit.accent } : undefined}
              >
                {done ? <Check className="h-3 w-3" /> : day.slice(-2)}
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={() => toggle(today)}
          className={cn(
            "shrink-0 rounded-xl border px-3 py-1.5 text-[0.68rem] transition-all active:scale-95",
            doneToday ? "border-emerald-400/50 bg-emerald-400/15 text-emerald-200" : "border-cyber/40 bg-cyber/10 text-cyber hover:border-cyber/70",
          )}
        >
          {doneToday ? "Done today" : "Check in"}
        </button>
      </div>
    </div>
  );
}

export default function HabitGrid({
  habits,
  completions,
  days,
}: {
  habits: HabitItem[];
  completions: CompletionItem[];
  days: string[];
}) {
  const today = todayIST();
  const [pending, startTransition] = useTransition();
  const [showArchived, setShowArchived] = useState(false);
  const active = habits.filter((h) => !h.archived);
  const archived = habits.filter((h) => h.archived);
  const allDays = new Set(completions.map((c) => c.day));
  const todayCount = completions.filter((c) => c.day === today).length;

  return (
    <div className="space-y-5">
      <div className="glass-soft flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
        <div className="flex flex-wrap items-center gap-3">
          <Badge tone="cyan">{todayCount}/{active.length} checked in today</Badge>
          <Badge tone="violet">{allDays.size} active days logged</Badge>
          <Badge tone="blue">{active.length} habits tracked</Badge>
        </div>
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            const form = event.currentTarget;
            const formData = new FormData(form);
            formData.set("accent", ACCENTS[Math.floor(Math.random() * ACCENTS.length)]);
            startTransition(async () => {
              await addHabit(formData);
              form.reset();
            });
          }}
        >
          <input name="name" placeholder="New habit" className="field max-w-[190px] py-1.5 text-xs" required />
          <input name="targetPerWeek" type="number" min={1} max={7} defaultValue={6} className="field max-w-[86px] py-1.5 text-xs" />
          <button
            type="submit"
            disabled={pending}
            className="inline-flex items-center gap-1.5 rounded-xl border border-electric/40 bg-electric/15 px-3 py-1.5 text-xs text-soft transition-colors hover:border-electric/70"
          >
            {pending ? <Loader2 className="h-3 w-3 animate-spin" /> : <Plus className="h-3 w-3" />}
            Add
          </button>
        </form>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {active.map((habit) => (
          <HabitCard key={habit.id} habit={habit} completions={completions} today={today} days={days} />
        ))}
      </div>

      {archived.length ? (
        <div>
          <button
            type="button"
            onClick={() => setShowArchived((prev) => !prev)}
            className="mb-3 text-xs text-muted underline-offset-4 hover:text-soft hover:underline"
          >
            {showArchived ? "Hide" : "Show"} archived habits ({archived.length})
          </button>
          {showArchived ? (
            <div className="space-y-2">
              {archived.map((habit) => (
                <div key={habit.id} className="flex items-center justify-between rounded-xl border border-white/8 bg-white/[0.02] px-3 py-2">
                  <span className="text-xs text-muted">{habit.name}</span>
                  <div className="flex items-center gap-2">
                    <form
                      onSubmit={(event) => {
                        event.preventDefault();
                        const formData = new FormData(event.currentTarget);
                        startTransition(async () => {
                          await toggleHabitArchive(formData);
                        });
                      }}
                    >
                      <input type="hidden" name="id" value={habit.id} />
                      <button type="submit" className="rounded-lg border border-white/10 px-2 py-1 text-[0.62rem] text-muted hover:text-soft">
                        Restore
                      </button>
                    </form>
                  </div>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      <p className="text-[0.68rem] text-muted">
        Heatmap cells show the last 30 days. Weekly buttons let you back-fill check-ins for the current week; future days are locked so
        historical records stay honest.
      </p>
    </div>
  );
}
