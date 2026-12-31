"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { Pause, Play, RotateCcw, SkipForward } from "lucide-react";
import { savePomodoro } from "@/lib/actions";
import { DEPT_KEYS, cn, deptName, hoursLabel } from "@/lib/utils";
import { playSfx } from "@/lib/sfx";
import { Badge } from "@/components/ui";

type Mode = "25/5" | "50/10" | "custom";

export type FocusSessionItem = {
  id: number;
  department: string;
  subject: string;
  topic: string;
  mode: string;
  durationMinutes: number;
  day: string;
};

export default function FocusTimer({
  defaultFocus,
  defaultBreak,
  sessions,
  todayMinutes,
}: {
  defaultFocus: number;
  defaultBreak: number;
  sessions: FocusSessionItem[];
  todayMinutes: number;
}) {
  const [mode, setMode] = useState<Mode>("25/5");
  const [customMinutes, setCustomMinutes] = useState(40);
  const [phase, setPhase] = useState<"focus" | "break">("focus");
  const [running, setRunning] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(defaultFocus * 60);
  const [elapsed, setElapsed] = useState(0);
  const [department, setDepartment] = useState("gate");
  const [subject, setSubject] = useState("");
  const [topic, setTopic] = useState("");
  const [completed, setCompleted] = useState<number | null>(null);
  const [pending, startTransition] = useTransition();
  const savedRef = useRef(false);

  const focusMinutes = mode === "25/5" ? defaultFocus : mode === "50/10" ? defaultFocus * 2 : Math.max(1, customMinutes);
  const breakMinutes = mode === "25/5" ? defaultBreak : mode === "50/10" ? defaultBreak * 2 : Math.max(1, Math.round(customMinutes / 5));
  const totalSeconds = (phase === "focus" ? focusMinutes : breakMinutes) * 60;

  const progress = useMemo(() => (totalSeconds ? 1 - secondsLeft / totalSeconds : 0), [secondsLeft, totalSeconds]);

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          return 0;
        }
        return prev - 1;
      });
      setElapsed((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [running]);

  useEffect(() => {
    if (secondsLeft !== 0 || savedRef.current) return;
    savedRef.current = true;
    setRunning(false);
    if (phase === "focus") {
      playSfx("complete");
      setCompleted(focusMinutes);
      const formData = new FormData();
      formData.set("department", department);
      formData.set("subject", subject);
      formData.set("topic", topic);
      formData.set("mode", mode);
      formData.set("durationMinutes", String(focusMinutes));
      formData.set("productivity", "4");
      startTransition(async () => {
        await savePomodoro(formData);
      });
    } else {
      playSfx("nav");
    }
  }, [secondsLeft, phase, focusMinutes, department, subject, topic, mode]);

  function reset(nextPhase: "focus" | "break" = "focus") {
    savedRef.current = false;
    setRunning(false);
    setPhase(nextPhase);
    setSecondsLeft((nextPhase === "focus" ? focusMinutes : breakMinutes) * 60);
    setElapsed(0);
    setCompleted(null);
  }

  function changeMode(next: Mode) {
    setMode(next);
    setPhase("focus");
    setRunning(false);
    savedRef.current = false;
    const minutes = next === "25/5" ? defaultFocus : next === "50/10" ? defaultFocus * 2 : Math.max(1, customMinutes);
    setSecondsLeft(minutes * 60);
    setElapsed(0);
    setCompleted(null);
  }

  const minutes = Math.floor(secondsLeft / 60);
  const seconds = secondsLeft % 60;
  const size = 260;
  const radius = 118;
  const circumference = 2 * Math.PI * radius;

  return (
    <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
      <div className="glass relative overflow-hidden rounded-3xl p-6" data-reveal>
        <div className="pointer-events-none absolute -left-24 -top-24 h-64 w-64 rounded-full bg-electric/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -right-16 h-64 w-64 rounded-full bg-neon/15 blur-3xl" />

        <div className="relative flex flex-wrap gap-2">
          {(["25/5", "50/10", "custom"] as Mode[]).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => changeMode(item)}
              className={cn(
                "rounded-full border px-3 py-1.5 text-xs transition-colors",
                mode === item ? "border-cyber/60 bg-cyber/10 text-cyber" : "border-white/12 text-muted hover:text-soft",
              )}
            >
              {item === "custom" ? "Custom" : item}
            </button>
          ))}
          {mode === "custom" ? (
            <input
              type="number"
              min={1}
              max={180}
              value={customMinutes}
              onChange={(event) => {
                const value = Math.max(1, Math.min(180, Number(event.target.value) || 1));
                setCustomMinutes(value);
                if (!running) {
                  savedRef.current = false;
                  setSecondsLeft(value * 60);
                }
              }}
              className="field max-w-[110px] py-1 text-xs"
            />
          ) : null}
        </div>

        <div className="relative mx-auto mt-6 flex h-[300px] w-[300px] items-center justify-center">
          <div className="anim-spin-slow absolute h-[300px] w-[300px] rounded-full border border-dashed border-white/10" />
          <div
            className="anim-spin-slow absolute h-[240px] w-[240px] rounded-full border border-transparent"
            style={{ background: "conic-gradient(from 0deg, rgba(66,133,255,0.35), transparent 40%, rgba(192,91,255,0.3), transparent 75%)", maskImage: "radial-gradient(circle, transparent 60%, black 62%)", WebkitMaskImage: "radial-gradient(circle, transparent 60%, black 62%)" }}
          />
          <svg width={size} height={size} className="-rotate-90">
            <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="rgba(137,147,168,0.14)" strokeWidth={10} />
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={phase === "focus" ? "url(#focusGrad)" : "#26D9FF"}
              strokeWidth={10}
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={circumference * (1 - Math.min(1, progress))}
              style={{ transition: "stroke-dashoffset 900ms linear" }}
            />
            <defs>
              <linearGradient id="focusGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#4285FF" />
                <stop offset="55%" stopColor="#26D9FF" />
                <stop offset="100%" stopColor="#C05BFF" />
              </linearGradient>
            </defs>
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-mono text-5xl font-semibold tabular-nums text-soft">
              {String(minutes).padStart(2, "0")}:{String(seconds).padStart(2, "0")}
            </span>
            <span className="mt-2 font-display text-[0.6rem] tracking-[0.26em] text-muted uppercase">
              {phase === "focus" ? "Focus" : "Break"} · {mode}
            </span>
            <span className="mt-1 text-[0.68rem] text-muted">elapsed {hoursLabel(Math.round(elapsed / 60))}</span>
          </div>
        </div>

        <div className="relative mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              playSfx("start");
              setRunning((prev) => !prev);
            }}
            className="inline-flex items-center gap-2 rounded-xl border border-electric/45 bg-gradient-to-r from-electric/30 to-neon/25 px-5 py-2.5 text-sm font-medium text-soft transition-all hover:border-electric/80 active:scale-[0.98]"
          >
            {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            {running ? "Pause" : secondsLeft === totalSeconds ? "Start session" : "Resume"}
          </button>
          <button
            type="button"
            onClick={() => reset("focus")}
            className="inline-flex items-center gap-2 rounded-xl border border-white/12 px-4 py-2.5 text-sm text-muted transition-colors hover:border-white/25 hover:text-soft"
          >
            <RotateCcw className="h-4 w-4" />
            Reset
          </button>
          <button
            type="button"
            onClick={() => reset(phase === "focus" ? "break" : "focus")}
            className="inline-flex items-center gap-2 rounded-xl border border-white/12 px-4 py-2.5 text-sm text-muted transition-colors hover:border-cyber/50 hover:text-cyber"
          >
            <SkipForward className="h-4 w-4" />
            Switch to {phase === "focus" ? "break" : "focus"}
          </button>
        </div>

        {completed ? (
          <p className="relative mt-4 rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-3 py-2 text-center text-xs text-emerald-200">
            Session complete — {completed} focus minutes saved to your study log{pending ? "…" : "."}
          </p>
        ) : null}
      </div>

      <div className="space-y-4">
        <div className="glass rounded-2xl p-5" data-reveal>
          <h3 className="font-display text-[0.66rem] tracking-[0.22em] text-cyber uppercase">Session context</h3>
          <p className="mt-1 text-xs text-muted">Choose what you are working on before starting. It is saved with the session.</p>
          <div className="mt-4 space-y-3">
            <div>
              <label className="label" htmlFor="focus-dept">
                Department
              </label>
              <select id="focus-dept" className="field" value={department} onChange={(event) => setDepartment(event.target.value)}>
                {DEPT_KEYS.map((key) => (
                  <option key={key} value={key}>
                    {deptName(key)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="focus-subject">
                Subject
              </label>
              <input id="focus-subject" className="field" value={subject} onChange={(event) => setSubject(event.target.value)} placeholder="e.g. Network Theory" />
            </div>
            <div>
              <label className="label" htmlFor="focus-topic">
                Topic
              </label>
              <input id="focus-topic" className="field" value={topic} onChange={(event) => setTopic(event.target.value)} placeholder="e.g. Thevenin's theorem problems" />
            </div>
          </div>
        </div>

        <div className="glass rounded-2xl p-5" data-reveal>
          <div className="flex items-center justify-between">
            <h3 className="font-display text-[0.66rem] tracking-[0.22em] text-cyber uppercase">Recent focus sessions</h3>
            <Badge tone="cyan">{hoursLabel(todayMinutes)} today</Badge>
          </div>
          <div className="mt-3 space-y-2">
            {sessions.length === 0 ? (
              <p className="py-4 text-center text-xs text-muted">No focus sessions yet. Complete one to see it here.</p>
            ) : (
              sessions.slice(0, 8).map((session) => (
                <div key={session.id} className="flex items-center justify-between gap-3 rounded-xl border border-white/8 bg-white/[0.02] px-3 py-2">
                  <div className="min-w-0">
                    <p className="truncate text-xs text-soft/90">
                      {deptName(session.department)}
                      {session.subject ? ` · ${session.subject}` : ""}
                    </p>
                    <p className="truncate text-[0.62rem] text-muted">{session.topic || session.mode}</p>
                  </div>
                  <span className="shrink-0 font-mono text-[0.68rem] text-cyber">{session.durationMinutes}m</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
