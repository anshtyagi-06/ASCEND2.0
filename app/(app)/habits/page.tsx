import { Flame } from "lucide-react";
import HabitGrid from "@/components/habit-grid";
import { Badge, Panel, SectionTitle, StatCard } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { getHabitCompletions, getHabits, streaksFromDays } from "@/lib/queries";
import { addDays, avg, todayIST } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function HabitsPage() {
  const user = await requireUser();
  const [habitRows, completions] = await Promise.all([getHabits(user.id), getHabitCompletions(user.id)]);
  const today = todayIST();
  const days = Array.from({ length: 35 }, (_, i) => addDays(today, -34 + i));

  const activeHabits = habitRows.filter((habit) => !habit.archived);
  const habitDays = [...new Set(completions.map((completion) => completion.day))];
  const streak = streaksFromDays(habitDays, today);

  const last30 = Array.from({ length: 30 }, (_, i) => addDays(today, -29 + i));
  const completionSet = new Set(completions.map((completion) => `${completion.habitId}:${completion.day}`));
  let possible = 0;
  let done = 0;
  for (const day of last30) {
    for (const habit of activeHabits) {
      possible += 1;
      if (completionSet.has(`${habit.id}:${day}`)) done += 1;
    }
  }
  const consistency = possible ? Math.round((done / possible) * 100) : 0;
  const todayCount = completions.filter((completion) => completion.day === today).length;
  const weekDays = last30.slice(-7);
  const weekDone = completions.filter((completion) => weekDays.includes(completion.day)).length;

  const perHabit = activeHabits.map((habit) => {
    const own = completions.filter((completion) => completion.habitId === habit.id);
    const ownSet = new Set(own.map((completion) => completion.day));
    const days30 = last30.filter((day) => ownSet.has(day)).length;
    return {
      name: habit.name,
      total: own.length,
      rate30: Math.round((days30 / 30) * 100),
      streak: streaksFromDays([...ownSet], today).current,
      accent: habit.accent,
    };
  });
  const bestHabit = perHabit.length ? perHabit.reduce((a, b) => (b.rate30 > a.rate30 ? b : a)) : null;
  const averageRate = perHabit.length ? avg(perHabit.map((habit) => habit.rate30)) : 0;

  return (
    <div className="space-y-7">
      <header className="relative overflow-hidden rounded-3xl border border-white/8 bg-gradient-to-br from-graphite/80 via-midnight/70 to-void/90 p-6 sm:p-8" data-reveal>
        <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-neon/25 blur-3xl" />
        <div className="grid-lines pointer-events-none absolute inset-0 opacity-30" />
        <p className="font-display text-[0.62rem] tracking-[0.3em] text-cyber uppercase">Habit Universe</p>
        <h1 className="mt-3 text-2xl font-semibold sm:text-3xl">
          <span className="text-gradient">Daily check-ins, streaks and heatmaps</span>
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted">
          Eleven suggested habits are already loaded — wake up on time, GATE preparation, C++ DSA practice, Python practice, AI/ML learning,
          college study, technical reading, exercise, English practice, daily revision and journal writing. Add your own, check in daily and
          watch the streaks build.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Badge tone="cyan">{activeHabits.length} active habits</Badge>
          <Badge tone="violet">{completions.length} total check-ins</Badge>
          <Badge tone="blue">{habitDays.length} active days</Badge>
        </div>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Current streak" value={`${streak.current}d`} sub={`Longest streak ${streak.longest} days`} accent="#C05BFF" icon={<Flame className="h-4 w-4" />} />
        <StatCard label="Checked in today" value={`${todayCount}/${activeHabits.length}`} sub="Complete a habit to keep the streak" accent="#26D9FF" />
        <StatCard label="30-day consistency" value={`${consistency}%`} sub={`${done}/${possible} possible check-ins`} accent="#4285FF" />
        <StatCard label="This week" value={weekDone} sub={`Average habit rate ${averageRate.toFixed(0)}%`} accent="#8657FF" />
      </div>

      <section>
        <HabitGrid
          habits={habitRows.map((habit) => ({
            id: habit.id,
            name: habit.name,
            accent: habit.accent,
            icon: habit.icon,
            targetPerWeek: habit.targetPerWeek,
            archived: habit.archived,
          }))}
          completions={completions.map((completion) => ({ habitId: completion.habitId, day: completion.day }))}
          days={days}
        />
      </section>

      <Panel>
        <SectionTitle title="Habit performance table" subtitle="Completion rate over the last 30 days and the current streak per habit." />
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-[0.62rem] uppercase tracking-[0.14em] text-muted">
              <tr>
                <th className="py-2 pr-4">Habit</th>
                <th className="py-2 pr-4">Total check-ins</th>
                <th className="py-2 pr-4">30-day rate</th>
                <th className="py-2">Current streak</th>
              </tr>
            </thead>
            <tbody>
              {perHabit.map((habit) => (
                <tr key={habit.name} className="border-t border-white/5 text-muted">
                  <td className="py-2 pr-4 text-soft/90">{habit.name}</td>
                  <td className="py-2 pr-4">{habit.total}</td>
                  <td className="py-2 pr-4" style={{ color: habit.accent }}>
                    {habit.rate30}%
                  </td>
                  <td className="py-2">{habit.streak} days</td>
                </tr>
              ))}
              {perHabit.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-4 text-center text-muted">
                    No active habits yet.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
        {bestHabit ? (
          <p className="mt-3 text-[0.68rem] text-muted">
            Strongest habit right now: <span className="text-soft/90">{bestHabit.name}</span> at {bestHabit.rate30}% over 30 days.
          </p>
        ) : null}
      </Panel>
    </div>
  );
}
