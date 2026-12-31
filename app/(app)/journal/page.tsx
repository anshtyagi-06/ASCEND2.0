import { PenLine, Search, Star } from "lucide-react";
import { ConfirmAction, IconSubmit, ModalForm } from "@/components/forms";
import { Badge, Empty, Meter, Panel, SectionTitle, StatCard } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { getJournal } from "@/lib/queries";
import { deleteJournalEntry, saveJournalEntry, toggleJournalFavourite } from "@/lib/actions";
import { MOODS, addDays, prettyDate, renderMarkdown, todayIST } from "@/lib/utils";

export const dynamic = "force-dynamic";

const MOOD_TONE: Record<string, string> = {
  Happy: "success",
  Motivated: "cyan",
  Focused: "blue",
  Neutral: "default",
  Stressed: "warn",
  Tired: "violet",
  Sad: "danger",
};

export default async function JournalPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; mood?: string; fav?: string }>;
}) {
  const user = await requireUser();
  const [entries, params] = await Promise.all([getJournal(user.id), searchParams]);
  const query = (params.q ?? "").trim().toLowerCase();
  const mood = params.mood ?? "all";
  const favouritesOnly = params.fav === "1";
  const today = todayIST();

  const filtered = entries.filter((entry) => {
    const matchesMood = mood === "all" || entry.mood === mood;
    const matchesFav = !favouritesOnly || entry.favourite;
    const matchesQuery =
      !query ||
      entry.title.toLowerCase().includes(query) ||
      entry.content.toLowerCase().includes(query) ||
      entry.tags.toLowerCase().includes(query);
    return matchesMood && matchesFav && matchesQuery;
  });

  const moodCounts = MOODS.map((name) => ({ name, count: entries.filter((entry) => entry.mood === name).length })).filter((entry) => entry.count > 0);
  const maxMood = Math.max(1, ...moodCounts.map((entry) => entry.count));
  const daySet = new Set(entries.map((entry) => entry.day));
  let streak = 0;
  let cursor = daySet.has(today) ? today : addDays(today, -1);
  while (daySet.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  const wordCount = entries.reduce((sum, entry) => sum + (entry.content ? entry.content.split(/\s+/).filter(Boolean).length : 0), 0);

  return (
    <div className="space-y-7">
      <header className="relative overflow-hidden rounded-3xl border border-white/8 bg-gradient-to-br from-graphite/80 via-midnight/70 to-void/90 p-6 sm:p-8" data-reveal>
        <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-neon/25 blur-3xl" />
        <div className="grid-lines pointer-events-none absolute inset-0 opacity-30" />
        <p className="font-display text-[0.62rem] tracking-[0.3em] text-cyber uppercase">Personal Journal</p>
        <h1 className="mt-3 text-2xl font-semibold sm:text-3xl">
          <span className="text-gradient">Private. Honest. Yours.</span>
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted">
          Daily entries with mood tracking, tags, favourites and markdown. Journal content is stored privately and is never included in the AI
          Mentor context.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Badge tone="violet">{entries.length} entries</Badge>
          <Badge tone="cyan">{wordCount.toLocaleString("en-IN")} words written</Badge>
          <Badge tone="blue">{streak} day writing streak</Badge>
        </div>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Entries" value={entries.length} sub="All stored privately" accent="#8657FF" icon={<PenLine className="h-4 w-4" />} />
        <StatCard label="Writing streak" value={`${streak}d`} sub={`${daySet.size} distinct days with entries`} accent="#26D9FF" />
        <StatCard label="Favourites" value={entries.filter((entry) => entry.favourite).length} sub="Starred entries" accent="#C05BFF" icon={<Star className="h-4 w-4" />} />
        <StatCard label="Words written" value={wordCount.toLocaleString("en-IN")} sub="Across all entries" accent="#4285FF" />
      </div>

      <section className="grid gap-5 lg:grid-cols-[1.25fr_0.75fr]">
        <div className="space-y-5">
          <Panel>
            <SectionTitle
              title="Write & browse"
              right={
                <ModalForm
                  trigger="New entry"
                  title="Write a journal entry"
                  description="Mood, tags and markdown are supported. Only you can read this."
                  action={saveJournalEntry}
                  submitLabel="Save entry"
                  fields={[
                    { name: "day", label: "Date", type: "date", defaultValue: today },
                    { name: "title", label: "Title" },
                    { name: "mood", label: "Mood", type: "select", defaultValue: "Neutral", options: MOODS.map((name) => ({ value: name, label: name })) },
                    { name: "tags", label: "Tags (comma separated)" },
                    { name: "content", label: "Entry", type: "textarea", full: true, rows: 10, placeholder: "What happened today? What did you learn about yourself?" },
                  ]}
                />
              }
            />
            <form method="GET" className="flex flex-wrap items-end gap-2">
              <div className="min-w-[200px] flex-1">
                <label className="label" htmlFor="journal-q">Search</label>
                <input id="journal-q" name="q" defaultValue={params.q ?? ""} placeholder="Search entries…" className="field" />
              </div>
              <div>
                <label className="label" htmlFor="journal-mood">Mood</label>
                <select id="journal-mood" name="mood" defaultValue={mood} className="field max-w-[160px]">
                  <option value="all">All moods</option>
                  {MOODS.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>
              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-xs text-muted">
                <input type="checkbox" name="fav" value="1" defaultChecked={favouritesOnly} className="h-3.5 w-3.5" />
                Favourites only
              </label>
              <button type="submit" className="inline-flex items-center gap-2 rounded-xl border border-electric/40 bg-gradient-to-r from-electric/25 to-neon/25 px-4 py-2 text-sm text-soft transition-all hover:border-electric/70">
                <Search className="h-4 w-4" /> Filter
              </button>
              {query || mood !== "all" || favouritesOnly ? (
                <a href="/journal" className="rounded-xl border border-white/12 px-3 py-2 text-xs text-muted hover:text-soft">
                  Clear
                </a>
              ) : null}
            </form>
          </Panel>

          {filtered.length === 0 ? (
            <Empty
              title={entries.length === 0 ? "No journal entries yet" : "No entries match this filter"}
              hint={entries.length === 0 ? "Write your first reflection above. Honest daily writing is the fastest way to spot patterns." : "Clear the filters to see all entries."}
            />
          ) : (
            <div className="space-y-4">
              {filtered.map((entry) => (
                <article key={entry.id} className="glass rounded-2xl p-5" data-reveal>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display text-[0.68rem] tracking-[0.18em] text-cyber uppercase">{prettyDate(entry.day)}</span>
                        <Badge tone={MOOD_TONE[entry.mood] ?? "default"}>{entry.mood}</Badge>
                        {entry.favourite ? <Star className="h-3.5 w-3.5 fill-amber-300 text-amber-300" /> : null}
                      </div>
                      <h3 className="mt-1.5 text-base font-semibold text-soft">{entry.title || "Untitled entry"}</h3>
                      {entry.tags ? (
                        <div className="mt-1 flex flex-wrap gap-1.5">
                          {entry.tags
                            .split(",")
                            .map((tag) => tag.trim())
                            .filter(Boolean)
                            .map((tag) => (
                              <span key={tag} className="rounded-md border border-white/10 px-1.5 py-0.5 text-[0.6rem] text-muted">
                                #{tag}
                              </span>
                            ))}
                        </div>
                      ) : null}
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <IconSubmit action={toggleJournalFavourite} payload={{ id: entry.id }} title="Favourite / unfavourite">
                        <Star className="h-3 w-3" />
                      </IconSubmit>
                      <ModalForm
                        trigger="Edit"
                        title="Edit journal entry"
                        action={saveJournalEntry}
                        submitLabel="Save changes"
                        tone="ghost"
                        fields={[
                          { name: "day", label: "Date", type: "date", defaultValue: entry.day },
                          { name: "title", label: "Title", defaultValue: entry.title },
                          { name: "mood", label: "Mood", type: "select", defaultValue: entry.mood, options: MOODS.map((name) => ({ value: name, label: name })) },
                          { name: "tags", label: "Tags", defaultValue: entry.tags },
                          { name: "content", label: "Entry", type: "textarea", defaultValue: entry.content, full: true, rows: 10 },
                        ]}
                      >
                        <input type="hidden" name="id" value={entry.id} />
                      </ModalForm>
                      <ConfirmAction action={deleteJournalEntry} payload={{ id: entry.id }} confirmText="Delete this journal entry permanently?" />
                    </div>
                  </div>
                  <div className="md mt-3 rounded-xl border border-white/8 bg-void/40 p-4" dangerouslySetInnerHTML={{ __html: renderMarkdown(entry.content || "_Empty entry._") }} />
                </article>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-5">
          <Panel>
            <SectionTitle title="Mood distribution" subtitle="Derived from your saved entries." />
            {moodCounts.length === 0 ? (
              <p className="text-xs text-muted">No mood data yet.</p>
            ) : (
              <div className="space-y-3">
                {moodCounts.map((entry) => (
                  <div key={entry.name}>
                    <div className="mb-1 flex justify-between text-xs text-muted">
                      <span>{entry.name}</span>
                      <span className="text-soft">{entry.count}</span>
                    </div>
                    <Meter value={(entry.count / maxMood) * 100} accent={entry.name === "Stressed" || entry.name === "Sad" ? "#F59E0B" : "#8657FF"} />
                  </div>
                ))}
              </div>
            )}
          </Panel>

          <Panel>
            <SectionTitle title="Date navigation" subtitle="Jump to entries by month." />
            <div className="flex flex-wrap gap-1.5">
              {[...new Set(entries.map((entry) => entry.day.slice(0, 7)))].map((month) => (
                <a
                  key={month}
                  href={`/journal?q=${month}`}
                  className="rounded-lg border border-white/10 px-2.5 py-1 text-[0.68rem] text-muted transition-colors hover:border-cyber/50 hover:text-cyber"
                >
                  {month}
                </a>
              ))}
              {entries.length === 0 ? <p className="text-xs text-muted">No entries yet.</p> : null}
            </div>
          </Panel>

          <Panel>
            <SectionTitle title="Privacy" />
            <p className="text-[0.68rem] leading-relaxed text-muted">
              Journal entries are stored in your owner-scoped database records. They are excluded from the AI Mentor context by design and are
              only exported when you explicitly download your data backup in Settings.
            </p>
          </Panel>
        </div>
      </section>
    </div>
  );
}
