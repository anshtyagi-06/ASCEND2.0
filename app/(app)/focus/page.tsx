import FocusTimer from "@/components/focus-timer";
import { KeyValue, Panel, SectionTitle, StatCard } from "@/components/ui";
import { requireUser, getSettings } from "@/lib/auth";
import { getPomodoros, getStudySessions } from "@/lib/queries";
import { hoursLabel, todayIST } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function FocusPage() {
  const user = await requireUser();
  const [settings, pomodoros, sessions] = await Promise.all([getSettings(user.id), getPomodoros(user.id), getStudySessions(user.id)]);
  const today = todayIST();

  const focusMinutes = pomodoros.reduce((sum, session) => sum + session.durationMinutes, 0);
  const todayFocus = pomodoros.filter((session) => session.day === today).reduce((sum, session) => sum + session.durationMinutes, 0);
  const todaySessions = sessions.filter((session) => session.day === today).reduce((sum, session) => sum + session.durationMinutes, 0);
  const longest = pomodoros.reduce((max, session) => Math.max(max, session.durationMinutes), 0);

  return (
    <div className="space-y-7">
      <header className="relative overflow-hidden rounded-3xl border border-white/8 bg-gradient-to-br from-graphite/80 via-midnight/70 to-void/90 p-6 sm:p-8" data-reveal>
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-electric/20 blur-3xl" />
        <div className="grid-lines pointer-events-none absolute inset-0 opacity-30" />
        <p className="font-display text-[0.62rem] tracking-[0.3em] text-cyber uppercase">Focus Chamber</p>
        <h1 className="mt-3 text-2xl font-semibold sm:text-3xl">
          <span className="text-gradient">Deep work, measured</span>
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted">
          A 25/5 pomodoro, a 50/10 deep-work block or any custom duration. Choose the department, subject and topic first — completed focus
          sessions are saved to your study log and drive the analytics across ASCEND.
        </p>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Focus time today" value={hoursLabel(todayFocus)} sub={`Total study today ${hoursLabel(todaySessions)}`} accent="#4285FF" />
        <StatCard label="Focus sessions" value={pomodoros.length} sub={`${hoursLabel(focusMinutes)} in total`} accent="#26D9FF" />
        <StatCard label="Longest session" value={`${longest}m`} sub="Personal best focus block" accent="#8657FF" />
        <StatCard label="Configured default" value={`${settings?.pomodoroFocus ?? 25}/${settings?.pomodoroBreak ?? 5}`} sub="Change it in Settings" accent="#C05BFF" />
      </div>

      <FocusTimer
        defaultFocus={settings?.pomodoroFocus ?? 25}
        defaultBreak={settings?.pomodoroBreak ?? 5}
        todayMinutes={todayFocus}
        sessions={pomodoros.slice(0, 12).map((session) => ({
          id: session.id,
          department: session.department,
          subject: session.subject,
          topic: session.topic,
          mode: session.mode,
          durationMinutes: session.durationMinutes,
          day: session.day,
        }))}
      />

      <Panel>
        <SectionTitle title="How this chamber works" />
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <KeyValue label="Phases" value="Focus → break → next round" />
            <KeyValue label="Auto-save" value="Session saved the moment the focus timer reaches zero" />
            <KeyValue label="Where it lands" value="pomodoro_sessions + study_sessions tables" />
            <KeyValue label="Analytics" value="Feeds focus time, weekly trends and learning distribution" />
          </div>
          <div className="text-xs leading-relaxed text-muted">
            <p className="mb-2 text-[0.66rem] uppercase tracking-[0.16em] text-muted">Protocol</p>
            <ul className="space-y-1.5">
              <li>· Set the context (department / subject / topic) before pressing start.</li>
              <li>· One session = one concrete outcome. Write the outcome in the topic field.</li>
              <li>· Leave the room during the break. The timer keeps running.</li>
              <li>· Three focused sessions per subject beat a scattered six-hour day.</li>
              <li>· Reduced-motion users get a static ring instead of the orbiting animation, and the timer still works.</li>
            </ul>
          </div>
        </div>
      </Panel>
    </div>
  );
}
