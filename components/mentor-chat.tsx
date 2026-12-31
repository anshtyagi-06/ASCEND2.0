"use client";

import { useRef, useState } from "react";
import { Bot, Loader2, Send, Sparkles, User } from "lucide-react";
import { cn } from "@/lib/utils";

type Message = { role: "user" | "assistant"; content: string };

const SUGGESTIONS = [
  "Analyse my current GATE preparation gaps and give me next week's plan.",
  "Which topics should I revise first based on my weak-topic flags?",
  "Build me a 7-day DSA plan for dynamic programming.",
  "Explain Thevenin's theorem and give me 3 practice questions.",
  "How do I move from Python basics to a machine-learning project portfolio?",
  "Review my study-time consistency and suggest one habit change.",
];

export default function MentorChat({
  contextPreview,
  providerConfigured,
}: {
  contextPreview: { label: string; value: string }[];
  providerConfigured: boolean;
}) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<{ message: string; context?: string } | null>(null);
  const [provider, setProvider] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  async function send(text: string) {
    const content = text.trim();
    if (!content || loading) return;
    const nextMessages = [...messages, { role: "user" as const, content }];
    setMessages(nextMessages);
    setInput("");
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/mentor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: nextMessages.slice(-10) }),
      });
      const data = (await response.json()) as {
        ok?: boolean;
        reply?: string;
        message?: string;
        context?: string;
        provider?: string;
        error?: string;
      };
      if (!data.ok) {
        setError({ message: data.message ?? "The mentor could not answer.", context: data.context });
        return;
      }
      setProvider(data.provider ?? null);
      setMessages([...nextMessages, { role: "assistant", content: data.reply ?? "" }]);
      window.setTimeout(() => endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }), 60);
    } catch (err) {
      setError({ message: err instanceof Error ? err.message : "Network error" });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[1.35fr_0.65fr]">
      <div className="glass flex min-h-[520px] flex-col rounded-2xl p-5" data-reveal>
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-display text-[0.66rem] tracking-[0.22em] text-cyber uppercase">AI Mentor session</h3>
          <span className="text-[0.62rem] text-muted">
            {provider ? `provider: ${provider}` : providerConfigured ? "provider: configured" : "provider: not configured"}
          </span>
        </div>

        <div className="mt-4 flex-1 space-y-3 overflow-y-auto pr-1">
          {messages.length === 0 ? (
            <div className="rounded-2xl border border-white/8 bg-white/[0.02] p-4">
              <p className="flex items-center gap-2 text-sm text-soft/90">
                <Sparkles className="h-4 w-4 text-cyber" /> Ask anything about your preparation.
              </p>
              <p className="mt-2 text-xs leading-relaxed text-muted">
                The mentor receives your live ASCEND records — progress, study time, tasks, mock tests, weak topics and roadmap milestones.
                Journal entries, mood records and voice diary contents are never included.
              </p>
              <div className="mt-3 grid gap-2">
                {SUGGESTIONS.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => send(suggestion)}
                    className="rounded-xl border border-white/10 px-3 py-2 text-left text-xs text-muted transition-colors hover:border-cyber/40 hover:text-soft"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((message, index) => (
              <div key={`${message.role}-${index}`} className={cn("flex gap-3", message.role === "user" && "flex-row-reverse")}>
                <span
                  className={cn(
                    "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border",
                    message.role === "user" ? "border-electric/40 bg-electric/15 text-electric" : "border-cyber/40 bg-cyber/10 text-cyber",
                  )}
                >
                  {message.role === "user" ? <User className="h-3.5 w-3.5" /> : <Bot className="h-3.5 w-3.5" />}
                </span>
                <div
                  className={cn(
                    "max-w-[85%] whitespace-pre-wrap rounded-2xl border px-3.5 py-2.5 text-sm leading-relaxed",
                    message.role === "user"
                      ? "border-electric/25 bg-electric/10 text-soft"
                      : "border-white/8 bg-white/[0.03] text-soft/90",
                  )}
                >
                  {message.content}
                </div>
              </div>
            ))
          )}
          {loading ? (
            <div className="flex items-center gap-2 text-xs text-muted">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-cyber" /> Mentor is analysing your records…
            </div>
          ) : null}
          <div ref={endRef} />
        </div>

        {error ? (
          <div className="mt-4 rounded-xl border border-amber-400/30 bg-amber-400/10 p-3">
            <p className="text-xs font-medium text-amber-200">{error.message}</p>
            {error.context ? (
              <details className="mt-2">
                <summary className="cursor-pointer text-[0.68rem] text-amber-200/80">Show the context that would be sent</summary>
                <pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap text-[0.62rem] leading-relaxed text-muted">{error.context}</pre>
              </details>
            ) : null}
          </div>
        ) : null}

        <form
          className="mt-4 flex items-end gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            void send(input);
          }}
        >
          <textarea
            className="field max-h-32 flex-1"
            rows={2}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Ask about GATE topics, DSA, projects, study plans…"
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                void send(input);
              }
            }}
          />
          <button
            type="submit"
            disabled={loading || input.trim().length === 0}
            className="inline-flex items-center gap-2 rounded-xl border border-electric/45 bg-gradient-to-r from-electric/30 to-neon/25 px-4 py-2.5 text-sm text-soft transition-all hover:border-electric/80 active:scale-[0.98] disabled:opacity-50"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            Send
          </button>
        </form>
      </div>

      <div className="space-y-4">
        <div className="glass rounded-2xl p-5" data-reveal>
          <h3 className="font-display text-[0.66rem] tracking-[0.22em] text-cyber uppercase">Context being shared</h3>
          <p className="mt-1 text-xs text-muted">Transparency: this is the exact data sent with your prompt.</p>
          <div className="mt-3 space-y-2">
            {contextPreview.map((row) => (
              <div key={row.label} className="flex items-start justify-between gap-3 border-b border-white/5 py-2 last:border-0">
                <span className="text-[0.68rem] uppercase tracking-[0.12em] text-muted">{row.label}</span>
                <span className="text-right text-xs text-soft/90">{row.value}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="glass rounded-2xl p-5" data-reveal>
          <h3 className="font-display text-[0.66rem] tracking-[0.22em] text-cyber uppercase">Provider status</h3>
          <p className="mt-2 text-xs leading-relaxed text-muted">
            {providerConfigured
              ? "A server-side AI key is configured. Requests are proxied through /api/mentor so the key never reaches the browser."
              : "No AI key is set. Add OPENAI_API_KEY, ANTHROPIC_API_KEY or GEMINI_API_KEY to the server environment (and optionally OPENAI_MODEL / ANTHROPIC_MODEL / GEMINI_MODEL) then restart ASCEND. Until then the mentor will explain this clearly instead of faking a response."}
          </p>
          <p className="mt-3 text-[0.66rem] leading-relaxed text-muted">
            Privacy: journal entries, mood tracking and voice diary audio are excluded from the mentor context by design. Academic records
            and private flags are only shared when enabled in Settings.
          </p>
        </div>
      </div>
    </div>
  );
}
