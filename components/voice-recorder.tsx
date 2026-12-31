"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Mic, Pause, Play, Square, Trash2, Upload } from "lucide-react";
import { cn, todayIST } from "@/lib/utils";

export default function VoiceRecorder() {
  const router = useRouter();
  const [status, setStatus] = useState<"idle" | "recording" | "paused" | "recorded">("idle");
  const [seconds, setSeconds] = useState(0);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [day, setDay] = useState(todayIST());

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      streamRef.current?.getTracks().forEach((track) => track.stop());
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  async function startRecording() {
    setError(null);
    setSaved(false);
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError("This browser does not support microphone recording with MediaRecorder.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;
      chunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        const recorded = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
        setBlob(recorded);
        setPreviewUrl(URL.createObjectURL(recorded));
        setStatus("recorded");
        stream.getTracks().forEach((track) => track.stop());
      };
      recorder.start();
      setStatus("recording");
      setSeconds(0);
      timerRef.current = window.setInterval(() => setSeconds((prev) => prev + 1), 1000);
    } catch (err) {
      setError(
        err instanceof Error && err.name === "NotAllowedError"
          ? "Microphone permission was denied. Allow microphone access in your browser and try again."
          : "Could not start recording. Check that a microphone is available.",
      );
    }
  }

  function pauseRecording() {
    if (recorderRef.current?.state === "recording") {
      recorderRef.current.pause();
      setStatus("paused");
      if (timerRef.current) window.clearInterval(timerRef.current);
    }
  }

  function resumeRecording() {
    if (recorderRef.current?.state === "paused") {
      recorderRef.current.resume();
      setStatus("recording");
      timerRef.current = window.setInterval(() => setSeconds((prev) => prev + 1), 1000);
    }
  }

  function stopRecording() {
    if (timerRef.current) window.clearInterval(timerRef.current);
    if (recorderRef.current && recorderRef.current.state !== "inactive") recorderRef.current.stop();
  }

  function discard() {
    if (timerRef.current) window.clearInterval(timerRef.current);
    streamRef.current?.getTracks().forEach((track) => track.stop());
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setBlob(null);
    setPreviewUrl(null);
    setSeconds(0);
    setStatus("idle");
    setError(null);
  }

  async function save() {
    if (!blob) return;
    setSaving(true);
    setError(null);
    try {
      const formData = new FormData();
      const extension = blob.type.includes("mp4") ? "m4a" : blob.type.includes("mpeg") ? "mp3" : "webm";
      formData.set("file", blob, `voice-note.${extension}`);
      formData.set("title", title || `Voice note — ${day}`);
      formData.set("description", description);
      formData.set("day", day);
      formData.set("duration", String(seconds));
      const response = await fetch("/api/voice", { method: "POST", body: formData });
      const data = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !data.ok) throw new Error(data.error ?? "Upload failed");
      setSaved(true);
      discard();
      setTitle("");
      setDescription("");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setSaving(false);
    }
  }

  const mm = String(Math.floor(seconds / 60)).padStart(2, "0");
  const ss = String(seconds % 60).padStart(2, "0");

  return (
    <div className="glass rounded-2xl p-5" data-reveal>
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-display text-[0.66rem] tracking-[0.22em] text-cyber uppercase">Record a voice note</h3>
        <span
          className={cn(
            "rounded-full border px-2.5 py-1 text-[0.62rem] uppercase tracking-[0.14em]",
            status === "recording" ? "border-rose-400/50 bg-rose-400/10 text-rose-300" : "border-white/12 text-muted",
          )}
        >
          {status === "recording" ? "● recording" : status === "paused" ? "paused" : status === "recorded" ? "ready to save" : "idle"}
        </span>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-4">
        <div className="relative flex h-20 w-20 items-center justify-center">
          {status === "recording" ? <span className="anim-pulse-glow absolute inset-0 rounded-full bg-rose-500/25 blur-lg" /> : null}
          <span className="relative flex h-16 w-16 items-center justify-center rounded-full border border-electric/40 bg-gradient-to-br from-electric/25 to-neon/20">
            <Mic className="h-6 w-6 text-soft" />
          </span>
        </div>
        <div className="font-mono text-3xl tabular-nums text-soft">
          {mm}:{ss}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {status === "idle" ? (
            <button
              type="button"
              onClick={startRecording}
              className="inline-flex items-center gap-2 rounded-xl border border-electric/45 bg-gradient-to-r from-electric/30 to-neon/25 px-4 py-2 text-sm text-soft transition-all hover:border-electric/80 active:scale-[0.98]"
            >
              <Mic className="h-4 w-4" /> Record
            </button>
          ) : null}
          {status === "recording" ? (
            <button
              type="button"
              onClick={pauseRecording}
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 px-4 py-2 text-sm text-muted transition-colors hover:text-soft"
            >
              <Pause className="h-4 w-4" /> Pause
            </button>
          ) : null}
          {status === "paused" ? (
            <button
              type="button"
              onClick={resumeRecording}
              className="inline-flex items-center gap-2 rounded-xl border border-cyber/45 px-4 py-2 text-sm text-cyber transition-colors hover:bg-cyber/10"
            >
              <Play className="h-4 w-4" /> Resume
            </button>
          ) : null}
          {status === "recording" || status === "paused" ? (
            <button
              type="button"
              onClick={stopRecording}
              className="inline-flex items-center gap-2 rounded-xl border border-rose-400/45 px-4 py-2 text-sm text-rose-300 transition-colors hover:bg-rose-400/10"
            >
              <Square className="h-4 w-4" /> Stop
            </button>
          ) : null}
          {status === "recorded" ? (
            <button
              type="button"
              onClick={discard}
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 px-4 py-2 text-sm text-muted transition-colors hover:text-soft"
            >
              <Trash2 className="h-4 w-4" /> Discard
            </button>
          ) : null}
        </div>
      </div>

      {previewUrl ? (
        <div className="mt-4">
          <audio controls src={previewUrl} className="w-full" />
        </div>
      ) : null}

      {status === "recorded" ? (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="voice-title">Title</label>
            <input id="voice-title" className="field" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Daily reflection, revision recap…" />
          </div>
          <div>
            <label className="label" htmlFor="voice-day">Date</label>
            <input id="voice-day" type="date" className="field" value={day} onChange={(event) => setDay(event.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="voice-desc">Description</label>
            <textarea id="voice-desc" className="field" rows={2} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="What is in this recording?" />
          </div>
          <div className="sm:col-span-2">
            <button
              type="button"
              onClick={save}
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl border border-electric/45 bg-gradient-to-r from-electric/30 to-neon/25 px-4 py-2 text-sm text-soft transition-all hover:border-electric/80 active:scale-[0.98] disabled:opacity-60"
            >
              <Upload className="h-4 w-4" /> {saving ? "Saving…" : "Save to private storage"}
            </button>
          </div>
        </div>
      ) : null}

      {saved ? (
        <p className="mt-4 rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-3 py-2 text-xs text-emerald-200">
          Recording saved to private storage. It appears in your diary below.
        </p>
      ) : null}
      {error ? <p className="mt-4 rounded-xl border border-rose-400/30 bg-rose-400/10 px-3 py-2 text-xs text-rose-200">{error}</p> : null}
      <p className="mt-3 text-[0.66rem] leading-relaxed text-muted">
        Audio is written to owner-scoped private storage (<code className="font-mono">.data/voice/&lt;user&gt;/</code>) and streamed only through
        the authenticated <code className="font-mono">/api/voice/[id]</code> route — never exposed as a public URL.
      </p>
    </div>
  );
}
