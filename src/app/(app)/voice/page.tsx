import { AudioLines } from "lucide-react";
import VoiceRecorder from "@/components/voice-recorder";
import { ConfirmAction, ModalForm } from "@/components/forms";
import { Badge, Empty, Panel, SectionTitle, StatCard } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { getVoiceRecordings } from "@/lib/queries";
import { deleteVoiceRecording, updateVoiceMeta } from "@/lib/actions";
import { prettyDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function VoicePage() {
  const user = await requireUser();
  const recordings = await getVoiceRecordings(user.id);
  const totalSeconds = recordings.reduce((sum, recording) => sum + recording.durationSeconds, 0);
  const totalBytes = recordings.reduce((sum, recording) => sum + recording.sizeBytes, 0);

  return (
    <div className="space-y-7">
      <header className="relative overflow-hidden rounded-3xl border border-white/8 bg-gradient-to-br from-graphite/80 via-midnight/70 to-void/90 p-6 sm:p-8" data-reveal>
        <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-cyber/20 blur-3xl" />
        <div className="grid-lines pointer-events-none absolute inset-0 opacity-30" />
        <p className="font-display text-[0.62rem] tracking-[0.3em] text-cyber uppercase">Voice Diary</p>
        <h1 className="mt-3 text-2xl font-semibold sm:text-3xl">
          <span className="text-gradient">Speak it, keep it</span>
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted">
          Real microphone recording with MediaRecorder: record, pause, stop, play back, save, rename and delete. Audio is stored privately per
          owner and streamed only through the authenticated voice route.
        </p>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Recordings" value={recordings.length} sub="Saved in private storage" accent="#26D9FF" icon={<AudioLines className="h-4 w-4" />} />
        <StatCard label="Total duration" value={`${Math.floor(totalSeconds / 60)}m ${Math.round(totalSeconds % 60)}s`} sub="Sum of saved audio" accent="#4285FF" />
        <StatCard label="Storage used" value={`${(totalBytes / (1024 * 1024)).toFixed(2)} MB`} sub="Owner-scoped private directory" accent="#8657FF" />
        <StatCard label="Latest recording" value={recordings.length ? prettyDate(recordings[0].day) : "—"} sub={recordings.length ? recordings[0].title : "Nothing recorded yet"} accent="#C05BFF" />
      </div>

      <section className="grid gap-5 lg:grid-cols-[1fr_1fr]">
        <VoiceRecorder />

        <Panel>
          <SectionTitle title="How recordings are stored" />
          <ul className="space-y-2 text-[0.7rem] leading-relaxed text-muted">
            <li>· The browser requests microphone permission and records with <code className="font-mono">MediaRecorder</code> — nothing is simulated.</li>
            <li>· On save, the audio blob is uploaded to <code className="font-mono">POST /api/voice</code>, which writes it to <code className="font-mono">.data/voice/&lt;userId&gt;/</code>.</li>
            <li>· Metadata (title, description, date, duration, MIME type, size) is stored in the <code className="font-mono">voice_recordings</code> table.</li>
            <li>· Playback streams through <code className="font-mono">GET /api/voice/[id]</code>, which verifies your session and ownership before reading the file.</li>
            <li>· Deleting a recording removes both the database row and the stored file.</li>
            <li>· Storage is intentionally outside <code className="font-mono">public/</code> so no unauthenticated URL can ever reach your audio.</li>
          </ul>
          <p className="mt-3 rounded-xl border border-amber-400/25 bg-amber-400/5 px-3 py-2 text-[0.68rem] text-amber-200/90">
            Deployment note: the local filesystem is the storage backend in this environment. To move to object storage (for example a Supabase
            Storage bucket), replace the write/read calls in <code className="font-mono">/api/voice</code> — the database contract stays the same.
          </p>
        </Panel>
      </section>

      <section>
        <SectionTitle title="Your voice diary" subtitle="Play, rename, re-date or delete recordings. Each entry keeps its own description." />
        {recordings.length === 0 ? (
          <Empty title="No recordings yet" hint="Record a 30-second reflection after today's study block — playback is often more revealing than re-reading notes." />
        ) : (
          <div className="space-y-3">
            {recordings.map((recording) => (
              <div key={recording.id} className="glass rounded-2xl p-4" data-reveal>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-soft">{recording.title}</h3>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[0.62rem] text-muted">
                      <Badge tone="cyan">{prettyDate(recording.day)}</Badge>
                      <span>{Math.floor(recording.durationSeconds / 60)}m {Math.round(recording.durationSeconds % 60)}s</span>
                      <span>· {(recording.sizeBytes / 1024).toFixed(0)} KB</span>
                      <span>· {recording.mimeType}</span>
                    </div>
                    {recording.description ? <p className="mt-2 text-[0.68rem] leading-relaxed text-muted">{recording.description}</p> : null}
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <ModalForm
                      trigger="Rename"
                      title="Edit recording details"
                      action={updateVoiceMeta}
                      submitLabel="Save details"
                      tone="ghost"
                      fields={[
                        { name: "title", label: "Title", defaultValue: recording.title, required: true, full: true },
                        { name: "day", label: "Date", type: "date", defaultValue: recording.day },
                        { name: "description", label: "Description", type: "textarea", defaultValue: recording.description, full: true, rows: 3 },
                      ]}
                    >
                      <input type="hidden" name="id" value={recording.id} />
                    </ModalForm>
                    <ConfirmAction action={deleteVoiceRecording} payload={{ id: recording.id }} confirmText={`Delete "${recording.title}" and its audio file?`} />
                  </div>
                </div>
                <audio controls preload="none" src={`/api/voice/${recording.id}`} className="mt-3 w-full" />
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
