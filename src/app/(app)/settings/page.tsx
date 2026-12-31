import { Database, Lock, ShieldCheck } from "lucide-react";
import { ActionForm, ConfirmAction, ModalForm } from "@/components/forms";
import { Badge, Empty, KeyValue, Panel, SectionTitle, StatCard } from "@/components/ui";
import { getProfile, getSettings, requireUser } from "@/lib/auth";
import { getNotifications } from "@/lib/queries";
import {
  createNotification,
  deleteAllData,
  markAllNotificationsRead,
  markNotificationRead,
  saveProfile,
  saveSettings,
  toggleSound,
} from "@/lib/actions";
import { todayIST } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const user = await requireUser();
  const [settings, profile, notifications] = await Promise.all([getSettings(user.id), getProfile(user.id), getNotifications(user.id)]);
  const today = todayIST();

  const openai = process.env.OPENAI_API_KEY;
  const anthropic = process.env.ANTHROPIC_API_KEY;
  const gemini = process.env.GEMINI_API_KEY ?? process.env.GOOGLE_API_KEY;
  const provider = openai
    ? `OpenAI · ${process.env.OPENAI_MODEL ?? "gpt-4o-mini"}`
    : anthropic
      ? `Anthropic · ${process.env.ANTHROPIC_MODEL ?? "claude-3-5-sonnet-latest"}`
      : gemini
        ? `Gemini · ${process.env.GEMINI_MODEL ?? "gemini-2.0-flash"}`
        : "not configured";

  const unread = notifications.filter((notification) => !notification.readAt).length;

  return (
    <div className="space-y-7">
      <header className="relative overflow-hidden rounded-3xl border border-white/8 bg-gradient-to-br from-graphite/80 via-midnight/70 to-void/90 p-6 sm:p-8" data-reveal>
        <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-electric/20 blur-3xl" />
        <div className="grid-lines pointer-events-none absolute inset-0 opacity-30" />
        <p className="font-display text-[0.62rem] tracking-[0.3em] text-cyber uppercase">Settings &amp; Security</p>
        <h1 className="mt-3 text-2xl font-semibold sm:text-3xl">
          <span className="text-gradient">Your workspace, your data, your rules</span>
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted">
          Privacy boundaries for the AI Mentor, reminder configuration, interface preferences, and full data export and backup. ASCEND opens
          directly as your personal workspace — no sign-in required.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Badge tone="success">Open personal workspace</Badge>
          <Badge tone="cyan">No sign-in required</Badge>
          <Badge tone="violet">Owner-scoped records · {user.email}</Badge>
        </div>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="AI provider" value={provider === "not configured" ? "not set" : "ready"} sub={provider} accent="#C05BFF" />
        <StatCard label="Sound effects" value={settings?.soundEnabled ? "on" : "off"} sub="Toggle below or in the top bar" accent="#26D9FF" />
        <StatCard label="Unread reminders" value={unread} sub={`${notifications.length} notifications stored`} accent="#4285FF" icon={<ShieldCheck className="h-4 w-4" />} />
        <StatCard label="Reduced motion" value={settings?.reducedMotion ? "on" : "off"} sub="Honours the OS preference too" accent="#8657FF" />
      </div>

      <section className="grid gap-5 lg:grid-cols-2">
        <Panel>
          <SectionTitle title="Profile" subtitle="These details personalise the command center and the mentor context." />
          <ActionForm
            action={saveProfile}
            columns={2}
            submitLabel="Save profile"
            fields={[
              { name: "fullName", label: "Full name", defaultValue: profile?.fullName ?? "Ansh Tyagi" },
              { name: "semester", label: "Current semester", defaultValue: profile?.semester ?? "IV Semester" },
              { name: "academicYear", label: "Academic year", defaultValue: profile?.academicYear ?? "Second year" },
              { name: "targetExam", label: "Target examination", defaultValue: profile?.targetExam ?? "GATE 2028" },
              { name: "careerVision", label: "Career vision", type: "textarea", full: true, rows: 3, defaultValue: profile?.careerVision },
            ]}
          />
          <div className="mt-4">
            <KeyValue label="Degree" value={`${profile?.degree} · ${profile?.branch}`} />
            <KeyValue label="University" value={profile?.university} />
            <KeyValue label="Languages" value={`${profile?.primaryLanguage} (primary), ${profile?.secondaryLanguage}`} />
            <KeyValue label="Timezone" value={profile?.timezone ?? "Asia/Kolkata"} />
          </div>
        </Panel>

        <Panel>
          <SectionTitle title="Preferences & targets" subtitle="Timers, study targets and interface behaviour." />
          <ActionForm
            action={saveSettings}
            columns={2}
            submitLabel="Save preferences"
            fields={[
              { name: "pomodoroFocus", label: "Pomodoro focus (min)", type: "number", min: 1, max: 180, defaultValue: settings?.pomodoroFocus ?? 25 },
              { name: "pomodoroBreak", label: "Pomodoro break (min)", type: "number", min: 1, max: 60, defaultValue: settings?.pomodoroBreak ?? 5 },
              { name: "dailyStudyTargetMinutes", label: "Daily study target (min)", type: "number", min: 15, max: 900, defaultValue: settings?.dailyStudyTargetMinutes ?? 240 },
              { name: "dailyDsaTarget", label: "Daily DSA target", type: "number", min: 0, max: 20, defaultValue: settings?.dailyDsaTarget ?? 2 },
              { name: "attendanceTarget", label: "Attendance target (%)", type: "number", min: 0, max: 100, defaultValue: settings?.attendanceTarget ?? 75 },
              { name: "soundEnabled", label: "Interface sound effects", type: "checkbox", defaultValue: settings?.soundEnabled ?? false },
              { name: "reducedMotion", label: "Reduce motion (disable 3D and scroll animation)", type: "checkbox", defaultValue: settings?.reducedMotion ?? false },
              { name: "notificationsEnabled", label: "Enable browser notifications when permitted", type: "checkbox", defaultValue: settings?.notificationsEnabled ?? false },
            ]}
          />
        </Panel>
      </section>

      <section className="grid gap-5 lg:grid-cols-2">
        <Panel>
          <SectionTitle title="AI mentor & privacy" subtitle="Control exactly what the mentor receives." />
          <ActionForm
            action={saveSettings}
            columns={1}
            submitLabel="Save AI preferences"
            fields={[
              { name: "aiModel", label: "Preferred provider", type: "select", defaultValue: settings?.aiModel ?? "auto", options: [
                { value: "auto", label: "Auto (first configured key)" },
                { value: "openai", label: "OpenAI" },
                { value: "anthropic", label: "Anthropic" },
                { value: "gemini", label: "Gemini" },
              ] },
              { name: "aiSendAcademics", label: "Share academic records and progress with the mentor", type: "checkbox", defaultValue: settings?.aiSendAcademics ?? true },
              { name: "aiSendPrivate", label: "Allow private journal / mood context (not recommended)", type: "checkbox", defaultValue: settings?.aiSendPrivate ?? false },
            ]}
          >
            <input type="hidden" name="soundEnabled" value={settings?.soundEnabled ? "on" : ""} />
            <input type="hidden" name="reducedMotion" value={settings?.reducedMotion ? "on" : ""} />
            <input type="hidden" name="notificationsEnabled" value={settings?.notificationsEnabled ? "on" : ""} />
            <input type="hidden" name="pomodoroFocus" value={settings?.pomodoroFocus ?? 25} />
            <input type="hidden" name="pomodoroBreak" value={settings?.pomodoroBreak ?? 5} />
            <input type="hidden" name="dailyStudyTargetMinutes" value={settings?.dailyStudyTargetMinutes ?? 240} />
            <input type="hidden" name="dailyDsaTarget" value={settings?.dailyDsaTarget ?? 2} />
            <input type="hidden" name="attendanceTarget" value={settings?.attendanceTarget ?? 75} />
          </ActionForm>
          <div className="mt-4 space-y-2 text-[0.68rem] leading-relaxed text-muted">
            <p>
              <span className="text-soft/85">Hard exclusion:</span> journal entries, mood records and voice diary audio are never included in
              the mentor context, regardless of this setting.
            </p>
            <p>
              <span className="text-soft/85">Provider:</span> {provider}. Requests leave the browser only as a POST to{" "}
              <code className="font-mono">/api/mentor</code>; the API key is read from server environment variables and never shipped to the
              client.
            </p>
          </div>
        </Panel>

        <Panel>
          <SectionTitle title="Workspace access" subtitle="Direct, single-owner access with no authentication screen." />
          <div className="mb-4">
            <KeyValue label="Workspace" value={user.email} />
            <KeyValue label="Access mode" value="Open personal workspace" />
            <KeyValue label="Sign-in" value="Disabled — direct dashboard access" />
            <KeyValue label="Storage" value="PostgreSQL · owner-scoped records" />
          </div>
          <form action={toggleSound}>
            <button type="submit" className="rounded-xl border border-white/12 px-3 py-2 text-xs text-muted transition-colors hover:border-cyber/50 hover:text-cyber">
              Toggle sound effects
            </button>
          </form>
          <p className="mt-4 text-[0.68rem] leading-relaxed text-muted">
            Sign-in has been intentionally removed at your request. Keep this instance private to your own browser/device; anyone who can open
            the workspace URL can access its records.
          </p>
        </Panel>
      </section>

      <Panel>
        <SectionTitle
          title="Reminders & notifications"
          subtitle="In-app reminders are stored in the notification centre. Browser notifications require granting permission in your browser."
          right={
            <ModalForm
              trigger="Create reminder"
              title="Create a reminder"
              action={createNotification}
              submitLabel="Save reminder"
              fields={[
                { name: "title", label: "Title", required: true, full: true },
                { name: "body", label: "Details", type: "textarea", full: true, rows: 2 },
                { name: "kind", label: "Type", type: "select", defaultValue: "reminder", options: ["reminder", "deadline", "habit", "revision", "study"].map((kind) => ({ value: kind, label: kind })) },
                { name: "dueAt", label: "Due date & time", type: "date" },
              ]}
            />
          }
        />
        {notifications.length === 0 ? (
          <Empty title="No reminders yet" hint="Create a reminder for a revision, assignment deadline or project milestone." />
        ) : (
          <>
            <form action={markAllNotificationsRead} className="mb-3">
              <button type="submit" className="rounded-xl border border-white/12 px-3 py-1.5 text-xs text-muted transition-colors hover:border-cyber/50 hover:text-cyber">
                Mark all as read
              </button>
            </form>
            <div className="space-y-2">
              {notifications.map((notification) => (
                <div key={notification.id} className={`rounded-xl border px-3 py-2 ${notification.readAt ? "border-white/8 bg-white/[0.02]" : "border-electric/30 bg-electric/8"}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-soft/95">{notification.title}</p>
                      <p className="mt-0.5 text-[0.68rem] leading-relaxed text-muted">{notification.body}</p>
                      <p className="mt-1 text-[0.58rem] uppercase tracking-[0.12em] text-muted/80">
                        {notification.kind} · {notification.dueAt ? `due ${notification.dueAt.toISOString().slice(0, 10)}` : "no due date"}
                        {notification.readAt ? " · read" : ""}
                      </p>
                    </div>
                    {notification.readAt ? null : (
                      <form action={markNotificationRead}>
                        <input type="hidden" name="id" value={notification.id} />
                        <button type="submit" className="rounded-lg border border-white/12 px-2 py-1 text-[0.62rem] text-cyber hover:border-cyber/50">
                          Mark read
                        </button>
                      </form>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
        <div className="mt-4 rounded-xl border border-white/8 bg-white/[0.02] p-3 text-[0.68rem] leading-relaxed text-muted">
          <span className="text-soft/85">Browser notifications:</span> the in-app notification centre works without permissions. To push OS-level
          notifications, grant permission for this origin in your browser — ASCEND never requests it automatically.
        </div>
      </Panel>

      <Panel>
        <SectionTitle title="Data management" subtitle="Export, back up and delete. All operations are scoped to your account only." />
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-white/8 bg-white/[0.02] p-4">
            <Database className="h-4 w-4 text-cyber" />
            <h3 className="mt-2 text-sm font-semibold text-soft">Export everything</h3>
            <p className="mt-1 text-[0.68rem] leading-relaxed text-muted">
              Download a JSON backup containing every record you own: curriculum progress, tasks, sessions, reviews, habits, academics, mocks,
              questions, projects, opportunities, notes and journal.
            </p>
            <a
              href="/api/export"
              className="mt-3 inline-flex items-center gap-2 rounded-xl border border-electric/40 bg-electric/15 px-3 py-2 text-xs text-soft transition-colors hover:border-electric/70"
            >
              Download backup JSON
            </a>
          </div>
          <div className="rounded-2xl border border-amber-400/20 bg-amber-400/5 p-4">
            <Lock className="h-4 w-4 text-amber-300" />
            <h3 className="mt-2 text-sm font-semibold text-soft">Delete all activity data</h3>
            <p className="mt-1 text-[0.68rem] leading-relaxed text-muted">
              Removes tasks, sessions, reviews, habit check-ins, journals, notes, questions, mocks, DSA records, opportunities, projects and
              roadmap items. Your curriculum structure, habits and profile stay.
            </p>
            <div className="mt-3">
              <ConfirmAction
                action={deleteAllData}
                payload={{ confirm: "DELETE" }}
                label="Delete activity data"
                icon="none"
                confirmText="Delete all of your activity data? This cannot be undone."
              />
            </div>
            <p className="mt-2 text-[0.6rem] text-muted/80">Type confirmation is enforced server-side (must equal DELETE).</p>
          </div>
        </div>
      </Panel>

      <Panel>
        <SectionTitle title="Configuration still required" subtitle="Features that need external credentials are reported honestly here." />
        <div className="space-y-2 text-[0.68rem] leading-relaxed text-muted">
          <p>
            <Badge tone={provider === "not configured" ? "warn" : "success"}>{provider === "not configured" ? "action needed" : "configured"}</Badge>{" "}
            <span className="ml-2">AI Mentor — set OPENAI_API_KEY, ANTHROPIC_API_KEY or GEMINI_API_KEY (optionally OPENAI_MODEL / ANTHROPIC_MODEL / GEMINI_MODEL).</span>
          </p>
          <p>
            <Badge tone="warn">optional</Badge>{" "}
            <span className="ml-2">Object storage for voice diary — audio is written to the local <code className="font-mono">.data/voice</code> directory. Swap in a bucket client to persist across deployments.</span>
          </p>
          <p>
            <Badge tone="success">direct access</Badge>{" "}
            <span className="ml-2">Sign-in is intentionally disabled. No email, password or session configuration is required.</span>
          </p>
          <p className="pt-1">Today is {today} (Asia/Kolkata).</p>
        </div>
      </Panel>
    </div>
  );
}
