"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Command, Search } from "lucide-react";
import { NAV_ITEMS } from "@/lib/nav";
import { playSfx } from "@/lib/sfx";

type Result = { kind: string; title: string; subtitle: string; href: string };

const QUICK_ACTIONS: Result[] = [
  { kind: "Action", title: "Start a focus session", subtitle: "Open the Focus Chamber timer", href: "/focus" },
  { kind: "Action", title: "Log a study session", subtitle: "Daily Performance", href: "/daily" },
  { kind: "Action", title: "Write today's journal", subtitle: "Personal Journal", href: "/journal" },
  { kind: "Action", title: "Ask the AI Mentor", subtitle: "Context-aware mentor", href: "/mentor" },
  { kind: "Action", title: "Run a practice quiz", subtitle: "Question Bank", href: "/questions" },
];

export default function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Result[]>([]);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const modules = useMemo<Result[]>(
    () => NAV_ITEMS.map((item) => ({ kind: "Module", title: item.label, subtitle: item.blurb, href: item.href })),
    [],
  );

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setResults([]);
    setActive(0);
    const timer = window.setTimeout(() => inputRef.current?.focus(), 60);
    return () => window.clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const q = query.trim();
    if (q.length < 2) {
      setResults([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(`/api/search?q=${encodeURIComponent(q)}`, { signal: controller.signal });
        const data = (await response.json()) as { results?: Result[] };
        setResults(data.results ?? []);
        setActive(0);
      } catch {
        /* aborted */
      } finally {
        setLoading(false);
      }
    }, 170);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [query, open]);

  const items = query.trim().length >= 2 ? results : [...modules, ...QUICK_ACTIONS];

  function go(item: Result | undefined) {
    if (!item) return;
    playSfx("click");
    onClose();
    router.push(item.href);
  }

  function onKeyDown(event: React.KeyboardEvent) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((prev) => Math.min(items.length - 1, prev + 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((prev) => Math.max(0, prev - 1));
    } else if (event.key === "Enter") {
      event.preventDefault();
      go(items[active]);
    } else if (event.key === "Escape") {
      event.preventDefault();
      onClose();
    }
  }

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className="fixed inset-0 z-[110] flex items-start justify-center p-4 pt-[12vh]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <button type="button" aria-label="Close command palette" className="fixed inset-0 bg-void/80 backdrop-blur-sm" onClick={onClose} />
          <motion.div
            initial={{ opacity: 0, y: -16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.98 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="glass relative z-10 w-full max-w-xl overflow-hidden rounded-2xl"
            onKeyDown={onKeyDown}
          >
            <div className="flex items-center gap-3 border-b border-white/8 px-4 py-3">
              <Search className="h-4 w-4 text-cyber" />
              <input
                ref={inputRef}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search modules, tasks, topics, notes, projects, journal…"
                className="w-full bg-transparent text-sm text-soft outline-none placeholder:text-muted/70"
              />
              <span className="hidden items-center gap-1 rounded-md border border-white/10 px-1.5 py-0.5 text-[0.6rem] text-muted sm:flex">
                <Command className="h-3 w-3" />K
              </span>
            </div>
            <div className="max-h-[52vh] overflow-y-auto p-2">
              {loading ? (
                <div className="px-3 py-6 text-center text-xs text-muted">Searching ASCEND records…</div>
              ) : items.length === 0 ? (
                <div className="px-3 py-6 text-center text-xs text-muted">No matches for “{query}”. Try a subject, topic or module name.</div>
              ) : (
                <ul>
                  {items.map((item, index) => (
                    <li key={`${item.kind}-${item.title}-${index}`}>
                      <button
                        type="button"
                        onMouseEnter={() => setActive(index)}
                        onClick={() => go(item)}
                        className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition-colors ${
                          index === active ? "bg-electric/15 text-soft" : "text-muted hover:bg-white/5"
                        }`}
                      >
                        <span className="min-w-0">
                          <span className="block truncate text-sm text-soft/95">{item.title}</span>
                          <span className="block truncate text-[0.68rem] text-muted">{item.subtitle}</span>
                        </span>
                        <span className="flex shrink-0 items-center gap-2">
                          <span className="rounded-full border border-white/10 px-2 py-0.5 text-[0.58rem] uppercase tracking-[0.14em] text-muted">
                            {item.kind}
                          </span>
                          <ArrowRight className="h-3.5 w-3.5 text-cyber" />
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="hidden items-center gap-4 border-t border-white/8 px-4 py-2 text-[0.62rem] text-muted sm:flex">
              <span>↑ ↓ navigate</span>
              <span>↵ open</span>
              <span>esc close</span>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
