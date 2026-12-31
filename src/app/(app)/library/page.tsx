import { Pin, Search, Star } from "lucide-react";
import { ConfirmAction, IconSubmit, ModalForm } from "@/components/forms";
import { Badge, Empty, Panel, SectionTitle, StatCard } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { getNotes } from "@/lib/queries";
import { deleteNote, saveNote, toggleNoteFlag } from "@/lib/actions";
import { NOTE_CATEGORIES, renderMarkdown } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function LibraryPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string }>;
}) {
  const user = await requireUser();
  const [notes, params] = await Promise.all([getNotes(user.id), searchParams]);
  const query = (params.q ?? "").trim();
  const category = params.category ?? "all";

  const filtered = notes.filter((note) => {
    const matchesCategory = category === "all" || note.category === category;
    const needle = query.toLowerCase();
    const matchesQuery =
      !needle ||
      note.title.toLowerCase().includes(needle) ||
      note.content.toLowerCase().includes(needle) ||
      note.tags.toLowerCase().includes(needle) ||
      note.topicRef.toLowerCase().includes(needle);
    return matchesCategory && matchesQuery;
  });

  const favouriteCount = notes.filter((note) => note.favourite).length;
  const pinnedCount = notes.filter((note) => note.pinned).length;
  const tagCounts = notes
    .flatMap((note) => note.tags.split(",").map((tag) => tag.trim().toLowerCase()))
    .filter(Boolean)
    .reduce<Record<string, number>>((acc, tag) => {
      acc[tag] = (acc[tag] ?? 0) + 1;
      return acc;
    }, {});
  const categoryCounts = NOTE_CATEGORIES.map((name) => ({
    name,
    count: notes.filter((note) => note.category === name).length,
  })).filter((entry) => entry.count > 0);

  // Deterministic knowledge graph: notes grouped by category spokes.
  const graphNodes = categoryCounts.flatMap((entry, categoryIndex) => {
    const angle = (categoryIndex / Math.max(1, categoryCounts.length)) * Math.PI * 2 - Math.PI / 2;
    const hub = { x: 220 + Math.cos(angle) * 92, y: 165 + Math.sin(angle) * 92 };
    const spokes = notes
      .filter((note) => note.category === entry.name)
      .slice(0, 4)
      .map((note, noteIndex, list) => {
        const spread = ((noteIndex + 1) / (list.length + 1) - 0.5) * 1.1;
        return {
          id: note.id,
          label: note.title.slice(0, 16),
          x: 220 + Math.cos(angle + spread * 0.7) * 150,
          y: 165 + Math.sin(angle + spread * 0.7) * 150,
        };
      });
    return [{ label: entry.name, x: hub.x, y: hub.y, count: entry.count }, ...spokes.map((spoke) => ({ ...spoke, category: entry.name, hub }))];
  });

  return (
    <div className="space-y-7">
      <header className="relative overflow-hidden rounded-3xl border border-white/8 bg-gradient-to-br from-graphite/80 via-midnight/70 to-void/90 p-6 sm:p-8" data-reveal>
        <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-electric/20 blur-3xl" />
        <div className="grid-lines pointer-events-none absolute inset-0 opacity-30" />
        <p className="font-display text-[0.62rem] tracking-[0.3em] text-cyber uppercase">Knowledge Library</p>
        <h1 className="mt-3 text-2xl font-semibold sm:text-3xl">
          <span className="text-gradient">Your second brain, searchable</span>
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted">
          Markdown notes across nine categories — GATE notes, ECE academics, C++ DSA, Python, AI/ML, semiconductor, projects, communication
          and personal knowledge — with tags, favourites, pinning, resource links and a visual knowledge graph.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Badge tone="cyan">{notes.length} notes</Badge>
          <Badge tone="violet">{pinnedCount} pinned</Badge>
          <Badge tone="blue">{Object.keys(tagCounts).length} tags</Badge>
        </div>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Notes stored" value={notes.length} sub="Private to your account" accent="#4285FF" />
        <StatCard label="Favourites" value={favouriteCount} sub="Starred for quick access" accent="#C05BFF" icon={<Star className="h-4 w-4" />} />
        <StatCard label="Pinned" value={pinnedCount} sub="Always shown first" accent="#26D9FF" icon={<Pin className="h-4 w-4" />} />
        <StatCard label="Categories in use" value={categoryCounts.length} sub={`of ${NOTE_CATEGORIES.length} available`} accent="#8657FF" />
      </div>

      <section className="grid gap-5 lg:grid-cols-[1.25fr_0.75fr]">
        <div className="space-y-5">
          <Panel>
            <SectionTitle
              title="Search & filter"
              right={
                <ModalForm
                  trigger="New note"
                  title="Create a knowledge note"
                  description="Markdown supported: headings, lists, bold, inline code, links and code blocks."
                  action={saveNote}
                  submitLabel="Save note"
                  fields={[
                    { name: "title", label: "Title", required: true, full: true },
                    { name: "category", label: "Category", type: "select", defaultValue: "Personal Knowledge", options: NOTE_CATEGORIES.map((name) => ({ value: name, label: name })) },
                    { name: "tags", label: "Tags (comma separated)" },
                    { name: "topicRef", label: "Related topic / subject", placeholder: "Thevenin's theorem" },
                    { name: "resourceUrl", label: "Resource link", type: "url" },
                    { name: "content", label: "Content", type: "textarea", full: true, rows: 8 },
                  ]}
                />
              }
            />
            <form method="GET" className="flex flex-wrap items-end gap-2">
              <div className="min-w-[200px] flex-1">
                <label className="label" htmlFor="library-q">Search</label>
                <input id="library-q" name="q" defaultValue={query} placeholder="Search titles, content, tags, topics…" className="field" />
              </div>
              <div>
                <label className="label" htmlFor="library-cat">Category</label>
                <select id="library-cat" name="category" defaultValue={category} className="field max-w-[200px]">
                  <option value="all">All categories</option>
                  {NOTE_CATEGORIES.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-xl border border-electric/40 bg-gradient-to-r from-electric/25 to-neon/25 px-4 py-2 text-sm text-soft transition-all hover:border-electric/70 active:scale-[0.98]"
              >
                <Search className="h-4 w-4" /> Filter
              </button>
              {query || category !== "all" ? (
                <a href="/library" className="rounded-xl border border-white/12 px-3 py-2 text-xs text-muted hover:text-soft">
                  Clear
                </a>
              ) : null}
            </form>
            <p className="mt-2 text-[0.66rem] text-muted">
              Showing {filtered.length} of {notes.length} notes{query ? ` matching “${query}”` : ""}.
            </p>
          </Panel>

          {filtered.length === 0 ? (
            <Empty title="No notes match this filter" hint="Create a note or clear the filter to see all of your knowledge records." />
          ) : (
            <div className="space-y-4">
              {filtered.map((note) => (
                <article key={note.id} className="glass rounded-2xl p-5" data-reveal>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="flex items-center gap-2 text-base font-semibold text-soft">
                        {note.pinned ? <Pin className="h-3.5 w-3.5 text-cyber" /> : null}
                        {note.favourite ? <Star className="h-3.5 w-3.5 fill-amber-300 text-amber-300" /> : null}
                        {note.title}
                      </h3>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-[0.62rem] text-muted">
                        <Badge tone="blue">{note.category}</Badge>
                        {note.topicRef ? <span>· {note.topicRef}</span> : null}
                        {note.tags
                          ? note.tags
                              .split(",")
                              .map((tag) => tag.trim())
                              .filter(Boolean)
                              .map((tag) => (
                                <span key={tag} className="rounded-md border border-white/10 px-1.5 py-0.5">
                                  #{tag}
                                </span>
                              ))
                          : null}
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-1">
                      <IconSubmit action={toggleNoteFlag} payload={{ id: note.id, flag: "pinned" }} title="Pin / unpin">
                        <Pin className="h-3 w-3" />
                      </IconSubmit>
                      <IconSubmit action={toggleNoteFlag} payload={{ id: note.id, flag: "favourite" }} title="Favourite / unfavourite">
                        <Star className="h-3 w-3" />
                      </IconSubmit>
                      <ModalForm
                        trigger="Edit"
                        title={`Edit — ${note.title}`}
                        action={saveNote}
                        submitLabel="Save changes"
                        tone="ghost"
                        fields={[
                          { name: "title", label: "Title", defaultValue: note.title, required: true, full: true },
                          { name: "category", label: "Category", type: "select", defaultValue: note.category, options: NOTE_CATEGORIES.map((name) => ({ value: name, label: name })) },
                          { name: "tags", label: "Tags", defaultValue: note.tags },
                          { name: "topicRef", label: "Related topic", defaultValue: note.topicRef },
                          { name: "resourceUrl", label: "Resource link", type: "url", defaultValue: note.resourceUrl },
                          { name: "content", label: "Content", type: "textarea", defaultValue: note.content, full: true, rows: 10 },
                        ]}
                      >
                        <input type="hidden" name="id" value={note.id} />
                      </ModalForm>
                      <ConfirmAction action={deleteNote} payload={{ id: note.id }} confirmText={`Delete note "${note.title}"?`} />
                    </div>
                  </div>

                  <details className="mt-3" open={query.length > 0}>
                    <summary className="cursor-pointer text-[0.68rem] text-cyber">Read note</summary>
                    <div className="md mt-3 rounded-xl border border-white/8 bg-void/40 p-4" dangerouslySetInnerHTML={{ __html: renderMarkdown(note.content || "_This note is empty._") }} />
                  </details>

                  {note.resourceUrl ? (
                    <a href={note.resourceUrl} target="_blank" rel="noreferrer noopener" className="mt-3 inline-block text-[0.68rem] text-cyber hover:underline">
                      Open attached resource →
                    </a>
                  ) : null}
                </article>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-5">
          <Panel>
            <SectionTitle title="Knowledge graph" subtitle="Categories and the notes attached to them. Positions come from your actual records." />
            {categoryCounts.length === 0 ? (
              <Empty title="No graph yet" hint="Create notes across categories to populate the graph." />
            ) : (
              <svg viewBox="0 0 440 330" className="h-auto w-full" role="img" aria-label="Knowledge graph of notes by category">
                <defs>
                  <radialGradient id="graphGlow" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#4285FF" stopOpacity="0.35" />
                    <stop offset="100%" stopColor="#4285FF" stopOpacity="0" />
                  </radialGradient>
                </defs>
                <circle cx="220" cy="165" r="150" fill="url(#graphGlow)" />
                <circle cx="220" cy="165" r="30" fill="rgba(66,133,255,0.18)" stroke="rgba(66,133,255,0.6)" />
                <text x="220" y="169" textAnchor="middle" className="fill-[#f3f5fa]" style={{ fontSize: 10, letterSpacing: 1 }}>
                  KNOWLEDGE
                </text>
                {graphNodes.map((node, index) => {
                  const isHub = "count" in node;
                  const hub = "hub" in node ? node.hub : null;
                  return (
                    <g key={`${node.label}-${index}`}>
                      <line
                        x1={isHub ? 220 : hub ? hub.x : 220}
                        y1={isHub ? 165 : hub ? hub.y : 165}
                        x2={node.x}
                        y2={node.y}
                        stroke={isHub ? "rgba(38,217,255,0.45)" : "rgba(137,147,168,0.22)"}
                        strokeWidth={isHub ? 1.2 : 0.7}
                      />
                      <circle
                        cx={node.x}
                        cy={node.y}
                        r={isHub ? 8 : 4.5}
                        fill={isHub ? "#26D9FF" : "#8657FF"}
                        opacity={isHub ? 0.9 : 0.75}
                      />
                      <text
                        x={node.x}
                        y={node.y - (isHub ? 13 : 9)}
                        textAnchor="middle"
                        className="fill-[#8993a8]"
                        style={{ fontSize: isHub ? 8.5 : 6.5 }}
                      >
                        {node.label}
                      </text>
                    </g>
                  );
                })}
              </svg>
            )}
          </Panel>

          <Panel>
            <SectionTitle title="Tag index" />
            {Object.keys(tagCounts).length === 0 ? (
              <p className="text-xs text-muted">No tags yet. Add comma-separated tags when saving notes.</p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {Object.entries(tagCounts)
                  .sort((a, b) => b[1] - a[1])
                  .map(([tag, count]) => (
                    <a
                      key={tag}
                      href={`/library?q=${encodeURIComponent(tag)}`}
                      className="rounded-lg border border-white/10 px-2 py-1 text-[0.66rem] text-muted transition-colors hover:border-cyber/50 hover:text-cyber"
                    >
                      #{tag} <span className="text-muted/70">({count})</span>
                    </a>
                  ))}
              </div>
            )}
          </Panel>

          <Panel>
            <SectionTitle title="Category coverage" />
            <div className="space-y-1.5">
              {NOTE_CATEGORIES.map((name) => (
                <div key={name} className="flex items-center justify-between gap-3 text-[0.68rem] text-muted">
                  <span>{name}</span>
                  <span className="text-soft">{notes.filter((note) => note.category === name).length}</span>
                </div>
              ))}
            </div>
          </Panel>
        </div>
      </section>
    </div>
  );
}
