"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { CheckCircle2, Loader2, Play, RotateCcw, XCircle } from "lucide-react";
import { addMockTest } from "@/lib/actions";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui";
import { playSfx } from "@/lib/sfx";

export type QuizQuestion = {
  id: number;
  category: string;
  subject: string;
  topic: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  difficulty: string;
  marks: number;
  origin: string;
  source: string;
  bookmarked: boolean;
};

type Mode = "random" | "subject" | "timed";

export default function QuizRunner({ questions }: { questions: QuizQuestion[] }) {
  const [mode, setMode] = useState<Mode>("random");
  const [subject, setSubject] = useState("all");
  const [count, setCount] = useState(10);
  const [timedMinutes, setTimedMinutes] = useState(15);
  const [queue, setQueue] = useState<QuizQuestion[]>([]);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [answers, setAnswers] = useState<{ question: QuizQuestion; selected: number }[]>([]);
  const [finished, setFinished] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();

  const subjects = useMemo(() => [...new Set(questions.map((q) => q.subject).filter(Boolean))], [questions]);
  const current = queue[index];

  useEffect(() => {
    if (mode !== "timed" || !queue.length || finished) return;
    if (secondsLeft <= 0) {
      setFinished(true);
      return;
    }
    const timer = window.setTimeout(() => setSecondsLeft((prev) => prev - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [secondsLeft, mode, queue.length, finished]);

  function start() {
    let pool = questions.filter((q) => q.options.length >= 2);
    if (mode === "subject" && subject !== "all") pool = pool.filter((q) => q.subject === subject);
    pool = [...pool].sort(() => Math.random() - 0.5).slice(0, mode === "timed" ? Math.min(count, pool.length) : count);
    if (!pool.length) return;
    playSfx("start");
    setQueue(pool);
    setIndex(0);
    setSelected(null);
    setAnswers([]);
    setFinished(false);
    setSaved(false);
    setSecondsLeft(mode === "timed" ? timedMinutes * 60 : 0);
  }

  function answer(optionIndex: number) {
    if (selected !== null || !current) return;
    setSelected(optionIndex);
    setAnswers((prev) => [...prev, { question: current, selected: optionIndex }]);
    playSfx(optionIndex === current.correctIndex ? "complete" : "click");
  }

  function next() {
    setSelected(null);
    if (index + 1 >= queue.length) setFinished(true);
    else setIndex((prev) => prev + 1);
  }

  function saveAsMock() {
    const correct = answers.filter((a) => a.selected === a.question.correctIndex).length;
    const totalMarks = queue.reduce((sum, q) => sum + (q.marks || 1), 0);
    const score = answers.filter((a) => a.selected === a.question.correctIndex).reduce((sum, a) => sum + (a.question.marks || 1), 0);
    const bySubject = new Map<string, { score: number; max: number }>();
    for (const q of queue) {
      const entry = bySubject.get(q.subject || q.category) ?? { score: 0, max: 0 };
      entry.max += q.marks || 1;
      bySubject.set(q.subject || q.category, entry);
    }
    for (const a of answers) {
      if (a.selected === a.question.correctIndex) {
        const key = a.question.subject || a.question.category;
        const entry = bySubject.get(key);
        if (entry) entry.score += a.question.marks || 1;
      }
    }
    const formData = new FormData();
    formData.set("name", `${mode === "timed" ? "Timed quiz" : mode === "subject" ? `Subject quiz — ${subject}` : "Random practice quiz"}`);
    formData.set("kind", mode === "subject" ? "subject" : "quiz");
    formData.set("takenOn", new Date().toISOString().slice(0, 10));
    formData.set("score", String(score));
    formData.set("maxMarks", String(totalMarks));
    formData.set("attempted", String(answers.length));
    formData.set("correct", String(correct));
    formData.set("incorrect", String(answers.length - correct));
    formData.set("timeMinutes", String(mode === "timed" ? Math.round((timedMinutes * 60 - secondsLeft) / 60) : answers.length));
    formData.set(
      "breakdown",
      [...bySubject.entries()].map(([name, value]) => `${name}:${value.score}:${value.max}`).join("\n"),
    );
    formData.set("notes", "Recorded from the Question Bank quiz engine.");
    startTransition(async () => {
      await addMockTest(formData);
      setSaved(true);
    });
  }

  if (!queue.length) {
    return (
      <div className="glass rounded-2xl p-5" data-reveal>
        <h3 className="font-display text-[0.66rem] tracking-[0.22em] text-cyber uppercase">Practice engine</h3>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="label" htmlFor="quiz-mode">Mode</label>
            <select
              id="quiz-mode"
              className="field"
              value={mode}
              onChange={(event) => setMode(event.target.value as Mode)}
            >
              <option value="random">Random practice</option>
              <option value="subject">Subject-wise practice</option>
              <option value="timed">Timed quiz</option>
            </select>
          </div>
          {mode === "subject" ? (
            <div>
              <label className="label" htmlFor="quiz-subject">Subject</label>
              <select id="quiz-subject" className="field" value={subject} onChange={(event) => setSubject(event.target.value)}>
                <option value="all">All subjects</option>
                {subjects.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
          ) : null}
          <div>
            <label className="label" htmlFor="quiz-count">Questions</label>
            <input
              id="quiz-count"
              type="number"
              min={1}
              max={Math.max(1, questions.length)}
              className="field"
              value={count}
              onChange={(event) => setCount(Math.max(1, Number(event.target.value) || 1))}
            />
          </div>
          {mode === "timed" ? (
            <div>
              <label className="label" htmlFor="quiz-minutes">Minutes</label>
              <input
                id="quiz-minutes"
                type="number"
                min={1}
                className="field"
                value={timedMinutes}
                onChange={(event) => setTimedMinutes(Math.max(1, Number(event.target.value) || 1))}
              />
            </div>
          ) : null}
        </div>
        <button
          type="button"
          onClick={start}
          disabled={questions.length === 0}
          className="mt-4 inline-flex items-center gap-2 rounded-xl border border-electric/45 bg-gradient-to-r from-electric/30 to-neon/25 px-4 py-2 text-sm font-medium text-soft transition-all hover:border-electric/80 active:scale-[0.98] disabled:opacity-50"
        >
          <Play className="h-4 w-4" /> Start session
        </button>
        {questions.length === 0 ? (
          <p className="mt-3 text-xs text-muted">Add questions to the bank first, then start a practice session.</p>
        ) : (
          <p className="mt-3 text-[0.68rem] text-muted">
            {questions.length} questions available. Every question is labelled with its origin (user / AI-generated / official) so nothing is
            presented as an official past paper unless you mark it so.
          </p>
        )}
      </div>
    );
  }

  if (finished) {
    const correct = answers.filter((a) => a.selected === a.question.correctIndex).length;
    const accuracy = answers.length ? Math.round((correct / answers.length) * 100) : 0;
    const mistakes = answers.filter((a) => a.selected !== a.question.correctIndex);
    return (
      <div className="glass rounded-2xl p-5" data-reveal>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-display text-[0.66rem] tracking-[0.22em] text-cyber uppercase">Session summary</h3>
          <Badge tone={accuracy >= 70 ? "success" : accuracy >= 40 ? "cyan" : "danger"}>{accuracy}% accuracy</Badge>
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-4">
          {[
            ["Answered", answers.length],
            ["Correct", correct],
            ["Incorrect", answers.length - correct],
            ["Accuracy", `${accuracy}%`],
          ].map(([label, value]) => (
            <div key={String(label)} className="rounded-xl border border-white/8 bg-white/[0.02] px-3 py-2">
              <p className="text-[0.6rem] uppercase tracking-[0.14em] text-muted">{label}</p>
              <p className="mt-0.5 text-lg font-semibold text-soft">{value}</p>
            </div>
          ))}
        </div>

        {mistakes.length ? (
          <div className="mt-4 space-y-2">
            <p className="text-xs text-muted">Mistake review</p>
            {mistakes.map(({ question, selected }) => (
              <div key={`mistake-${question.id}`} className="rounded-xl border border-rose-400/25 bg-rose-400/5 px-3 py-2">
                <p className="text-xs text-soft/90">{question.question}</p>
                <p className="mt-1 text-[0.68rem] text-rose-300">
                  Your answer: {question.options[selected] ?? "—"} · Correct: {question.options[question.correctIndex]}
                </p>
                {question.explanation ? <p className="mt-1 text-[0.68rem] leading-relaxed text-muted">{question.explanation}</p> : null}
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-4 rounded-xl border border-emerald-400/25 bg-emerald-400/5 px-3 py-2 text-xs text-emerald-200">
            No mistakes in this session.
          </p>
        )}

        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={saveAsMock}
            disabled={pending || saved}
            className="inline-flex items-center gap-2 rounded-xl border border-electric/45 bg-electric/15 px-4 py-2 text-sm text-soft transition-colors hover:border-electric/80 disabled:opacity-60"
          >
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {saved ? "Saved to mock analytics" : "Save as mock test record"}
          </button>
          <button
            type="button"
            onClick={() => {
              setQueue([]);
              setIndex(0);
              setAnswers([]);
              setFinished(false);
            }}
            className="inline-flex items-center gap-2 rounded-xl border border-white/12 px-4 py-2 text-sm text-muted transition-colors hover:border-white/25 hover:text-soft"
          >
            <RotateCcw className="h-4 w-4" /> New session
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="glass rounded-2xl p-5" data-reveal>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-[0.68rem] text-muted">
          <Badge tone="cyan">Question {index + 1}/{queue.length}</Badge>
          <Badge tone="violet">{current.subject || current.category}</Badge>
          <Badge tone="default">{current.difficulty}</Badge>
          <span>{current.origin === "official" ? "Official question" : current.origin === "user" ? "Your question" : "AI-generated practice"}</span>
        </div>
        {mode === "timed" ? (
          <span className="rounded-lg border border-cyber/40 bg-cyber/10 px-2.5 py-1 font-mono text-xs text-cyber">
            {String(Math.floor(secondsLeft / 60)).padStart(2, "0")}:{String(secondsLeft % 60).padStart(2, "0")}
          </span>
        ) : null}
      </div>

      <p className="mt-4 text-sm leading-relaxed text-soft">{current.question}</p>

      <div className="mt-4 space-y-2">
        {current.options.map((option, optionIndex) => {
          const isSelected = selected === optionIndex;
          const isCorrect = optionIndex === current.correctIndex;
          const revealed = selected !== null;
          return (
            <button
              key={`${current.id}-${optionIndex}`}
              type="button"
              onClick={() => answer(optionIndex)}
              disabled={revealed}
              className={cn(
                "flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-left text-sm transition-all",
                !revealed && "border-white/10 text-soft/90 hover:border-cyber/50 hover:bg-cyber/5",
                revealed && isCorrect && "border-emerald-400/50 bg-emerald-400/10 text-emerald-100",
                revealed && isSelected && !isCorrect && "border-rose-400/50 bg-rose-400/10 text-rose-100",
                revealed && !isSelected && !isCorrect && "border-white/8 text-muted",
              )}
            >
              <span>{option}</span>
              {revealed && isCorrect ? <CheckCircle2 className="h-4 w-4 text-emerald-300" /> : null}
              {revealed && isSelected && !isCorrect ? <XCircle className="h-4 w-4 text-rose-300" /> : null}
            </button>
          );
        })}
      </div>

      {selected !== null ? (
        <div className="mt-4 rounded-xl border border-white/10 bg-white/[0.02] p-3">
          <p className="text-[0.68rem] font-medium text-cyber">{selected === current.correctIndex ? "Correct" : "Incorrect"}</p>
          {current.explanation ? <p className="mt-1 text-xs leading-relaxed text-muted">{current.explanation}</p> : null}
          <p className="mt-2 text-[0.6rem] text-muted/80">{current.source}</p>
          <button
            type="button"
            onClick={next}
            className="mt-3 inline-flex items-center gap-2 rounded-xl border border-electric/45 bg-electric/15 px-4 py-2 text-xs text-soft transition-colors hover:border-electric/80"
          >
            {index + 1 >= queue.length ? "Finish session" : "Next question"}
          </button>
        </div>
      ) : null}
    </div>
  );
}
