"use client";

import { useState, useTransition } from "react";
import { ChevronDown, Loader2, Star } from "lucide-react";
import { updateTopic, quickTopicStage, toggleWeakTopic } from "@/lib/actions";
import { TOPIC_STAGES, cn } from "@/lib/utils";
import { Badge, Meter } from "@/components/ui";

export type TopicItem = {
  id: number;
  name: string;
  stage: string;
  confidence: number;
  weak: boolean;
  lectureDone: boolean;
  notesDone: boolean;
  practiceDone: boolean;
  pyqDone: boolean;
  revisionStage: number;
  nextRevisionOn: string | null;
  notes: string;
  resourceUrl: string;
  groupLabel?: string;
};

export type TopicGroup = { title: string; subtitle?: string; topics: TopicItem[] };

const STAGE_TONE: Record<string, string> = {
  not_started: "default",
  learning: "blue",
  practiced: "cyan",
  revised: "violet",
  mastered: "success",
};

function TopicRow({ topic }: { topic: TopicItem }) {
  const [state, setState] = useState(topic);
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  function persist(patch: Partial<TopicItem>) {
    const next = { ...state, ...patch };
    setState(next);
    const formData = new FormData();
    formData.set("id", String(next.id));
    formData.set("stage", next.stage);
    formData.set("confidence", String(next.confidence));
    if (next.lectureDone) formData.set("lectureDone", "on");
    if (next.notesDone) formData.set("notesDone", "on");
    if (next.practiceDone) formData.set("practiceDone", "on");
    if (next.pyqDone) formData.set("pyqDone", "on");
    if (next.weak) formData.set("weak", "on");
    if (next.nextRevisionOn) formData.set("nextRevisionOn", next.nextRevisionOn);
    formData.set("notes", next.notes);
    formData.set("resourceUrl", next.resourceUrl);
    startTransition(async () => {
      await updateTopic(formData);
    });
  }

  function cycleStage() {
    const index = TOPIC_STAGES.indexOf(state.stage as (typeof TOPIC_STAGES)[number]);
    const nextStage = TOPIC_STAGES[(index + 1) % TOPIC_STAGES.length];
    setState({ ...state, stage: nextStage });
    const formData = new FormData();
    formData.set("id", String(state.id));
    formData.set("stage", nextStage);
    startTransition(async () => {
      await quickTopicStage(formData);
    });
  }

  function toggleWeak() {
    setState({ ...state, weak: !state.weak });
    const formData = new FormData();
    formData.set("id", String(state.id));
    startTransition(async () => {
      await toggleWeakTopic(formData);
    });
  }

  const checks: { key: "lectureDone" | "notesDone" | "practiceDone" | "pyqDone"; label: string }[] = [
    { key: "lectureDone", label: "Lecture" },
    { key: "notesDone", label: "Notes" },
    { key: "practiceDone", label: "Practice" },
    { key: "pyqDone", label: "PYQ" },
  ];

  return (
    <div className={cn("rounded-xl border px-3 py-2.5 transition-colors", state.weak ? "border-amber-400/30 bg-amber-400/5" : "border-white/8 bg-white/[0.02]")}>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={cycleStage} title="Click to advance stage" className="shrink-0">
          <Badge tone={STAGE_TONE[state.stage] ?? "default"}>{state.stage.replace("_", " ")}</Badge>
        </button>
        <span className="min-w-0 flex-1 truncate text-sm text-soft/90">
          {state.groupLabel ? <span className="mr-2 text-[0.62rem] text-muted/80">{state.groupLabel}</span> : null}
          {state.name}
        </span>
        {pending ? <Loader2 className="h-3 w-3 animate-spin text-cyber" /> : null}
        <button
          type="button"
          onClick={toggleWeak}
          title={state.weak ? "Unflag weak topic" : "Flag as weak topic"}
          className={cn("rounded-lg border px-1.5 py-1 text-[0.6rem] transition-colors", state.weak ? "border-amber-400/50 text-amber-300" : "border-white/10 text-muted hover:text-soft")}
        >
          weak
        </button>
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          className="rounded-lg border border-white/10 p-1 text-muted transition-colors hover:text-soft"
          aria-label="Toggle topic details"
        >
          <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", open && "rotate-180")} />
        </button>
      </div>

      <div className="mt-2 flex items-center gap-2">
        <Meter value={["not_started", "learning", "practiced", "revised", "mastered"].indexOf(state.stage) * 25} accent={state.weak ? "#F59E0B" : "#4285FF"} />
        {state.nextRevisionOn ? <span className="shrink-0 text-[0.6rem] text-muted">rev {state.nextRevisionOn}</span> : null}
      </div>

      {open ? (
        <div className="mt-3 space-y-3 border-t border-white/8 pt-3">
          <div className="flex flex-wrap gap-2">
            {checks.map((check) => (
              <label
                key={check.key}
                className={cn(
                  "flex cursor-pointer items-center gap-1.5 rounded-lg border px-2 py-1 text-[0.68rem] transition-colors",
                  state[check.key] ? "border-cyber/40 bg-cyber/10 text-cyber" : "border-white/10 text-muted hover:text-soft",
                )}
              >
                <input type="checkbox" className="h-3 w-3" checked={state[check.key]} onChange={(event) => persist({ [check.key]: event.target.checked })} />
                {check.label}
              </label>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5">
              <span className="text-[0.62rem] uppercase tracking-[0.14em] text-muted">Confidence</span>
              {[1, 2, 3, 4, 5].map((level) => (
                <button key={level} type="button" onClick={() => persist({ confidence: level })} title={`Confidence ${level}/5`}>
                  <Star className={cn("h-3.5 w-3.5", level <= state.confidence ? "fill-amber-300 text-amber-300" : "text-white/20")} />
                </button>
              ))}
            </div>
            <select className="field max-w-[190px] py-1 text-xs" value={state.stage} onChange={(event) => persist({ stage: event.target.value })}>
              {TOPIC_STAGES.map((stage) => (
                <option key={stage} value={stage}>
                  {stage.replace("_", " ")}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            <textarea
              className="field text-xs"
              rows={2}
              placeholder="Topic notes…"
              defaultValue={state.notes}
              onBlur={(event) => {
                if (event.target.value !== state.notes) persist({ notes: event.target.value });
              }}
            />
            <input
              className="field text-xs"
              placeholder="Resource URL (lecture, PDF, video…)"
              defaultValue={state.resourceUrl}
              onBlur={(event) => {
                if (event.target.value !== state.resourceUrl) persist({ resourceUrl: event.target.value });
              }}
            />
          </div>
          <p className="text-[0.62rem] text-muted">
            Revision stage {state.revisionStage}/3. Advancing to practised schedules spaced revisions at +7, +21 and +60 days.
          </p>
        </div>
      ) : null}
    </div>
  );
}

export default function TopicTracker({ groups }: { groups: TopicGroup[] }) {
  const [filter, setFilter] = useState<"all" | "open" | "weak" | "done">("all");

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {(
          [
            ["all", "All topics"],
            ["open", "Not mastered"],
            ["weak", "Flagged weak"],
            ["done", "Revised / mastered"],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            onClick={() => setFilter(value)}
            className={cn(
              "rounded-full border px-3 py-1.5 text-[0.68rem] transition-colors",
              filter === value ? "border-cyber/50 bg-cyber/10 text-cyber" : "border-white/10 text-muted hover:text-soft",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {groups.map((group) => {
        const topics = group.topics.filter((topic) => {
          if (filter === "open") return topic.stage !== "mastered" && topic.stage !== "revised";
          if (filter === "weak") return topic.weak;
          if (filter === "done") return topic.stage === "mastered" || topic.stage === "revised";
          return true;
        });
        const weighted = group.topics.length
          ? Math.round(
              (group.topics.reduce((sum, t) => sum + ({ not_started: 0, learning: 0.35, practiced: 0.65, revised: 0.85, mastered: 1 }[t.stage] ?? 0), 0) /
                group.topics.length) *
                100,
            )
          : 0;
        return (
          <div key={group.title} className="glass rounded-2xl p-4" data-reveal>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-soft">{group.title}</h3>
                {group.subtitle ? <p className="text-[0.68rem] text-muted">{group.subtitle}</p> : null}
              </div>
              <div className="flex items-center gap-3">
                <span className="text-[0.68rem] text-muted">
                  {group.topics.filter((t) => t.stage !== "not_started").length}/{group.topics.length} started
                </span>
                <Badge tone="cyan">{weighted}%</Badge>
              </div>
            </div>
            {topics.length ? (
              <div className="space-y-2">
                {topics.map((topic) => (
                  <TopicRow key={topic.id} topic={topic} />
                ))}
              </div>
            ) : (
              <p className="py-3 text-center text-xs text-muted">No topics match this filter.</p>
            )}
          </div>
        );
      })}
    </div>
  );
}
