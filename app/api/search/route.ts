import { NextRequest } from "next/server";
import { and, eq, ilike, or } from "drizzle-orm";
import { db } from "@/db";
import { dsaProblems, journalEntries, notes, opportunities, projects, subjects, tasks, topics } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { NAV_ITEMS } from "@/lib/nav";

export const dynamic = "force-dynamic";

export type SearchResult = {
  kind: string;
  title: string;
  subtitle: string;
  href: string;
};

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ results: [] }, { status: 401 });
  const q = (request.nextUrl.searchParams.get("q") ?? "").trim();
  if (q.length < 2) return Response.json({ results: [] });

  const like = `%${q}%`;
  const results: SearchResult[] = [];

  for (const item of NAV_ITEMS) {
    if (item.label.toLowerCase().includes(q.toLowerCase()) || item.blurb.toLowerCase().includes(q.toLowerCase())) {
      results.push({ kind: "Module", title: item.label, subtitle: item.blurb, href: item.href });
    }
  }

  const [taskRows, topicRows, noteRows, projectRows, oppRows, dsaRows, journalRows, subjectRows] = await Promise.all([
    db.select().from(tasks).where(and(eq(tasks.userId, user.id), ilike(tasks.title, like))).limit(6),
    db.select().from(topics).where(and(eq(topics.userId, user.id), ilike(topics.name, like))).limit(8),
    db.select().from(notes).where(and(eq(notes.userId, user.id), or(ilike(notes.title, like), ilike(notes.tags, like)))).limit(6),
    db.select().from(projects).where(and(eq(projects.userId, user.id), ilike(projects.name, like))).limit(5),
    db.select().from(opportunities).where(and(eq(opportunities.userId, user.id), or(ilike(opportunities.title, like), ilike(opportunities.organization, like)))).limit(5),
    db.select().from(dsaProblems).where(and(eq(dsaProblems.userId, user.id), ilike(dsaProblems.title, like))).limit(5),
    db.select().from(journalEntries).where(and(eq(journalEntries.userId, user.id), or(ilike(journalEntries.title, like), ilike(journalEntries.tags, like)))).limit(5),
    db.select().from(subjects).where(and(eq(subjects.userId, user.id), ilike(subjects.name, like))).limit(6),
  ]);

  for (const t of taskRows) results.push({ kind: "Task", title: t.title, subtitle: `${t.department} • due ${t.dueDate}`, href: "/daily" });
  for (const s of subjectRows) results.push({ kind: "Subject", title: s.name, subtitle: s.department, href: `/${s.department === "college" ? "academics" : s.department}` });
  for (const t of topicRows)
    results.push({
      kind: "Topic",
      title: t.name,
      subtitle: `${t.department} • ${t.stage.replace("_", " ")}`,
      href: `/${t.department === "aiml" ? "ai-ml" : t.department === "hardware" ? "hardware" : t.department}`,
    });
  for (const n of noteRows) results.push({ kind: "Note", title: n.title, subtitle: n.category, href: "/library" });
  for (const p of projectRows) results.push({ kind: "Project", title: p.name, subtitle: `${p.status} • ${p.progress}%`, href: "/projects" });
  for (const o of oppRows) results.push({ kind: "Opportunity", title: `${o.organization} — ${o.title}`, subtitle: o.category, href: "/projects" });
  for (const d of dsaRows) results.push({ kind: "DSA", title: d.title, subtitle: `${d.difficulty} • ${d.status.replace("_", " ")}`, href: "/dsa" });
  for (const j of journalRows) results.push({ kind: "Journal", title: j.title || j.day, subtitle: j.day, href: "/journal" });

  return Response.json({ results: results.slice(0, 40) });
}
