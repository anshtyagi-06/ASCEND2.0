"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { webglAvailable } from "@/components/three/scene-boundary";

const HeroScene = dynamic(() => import("@/components/three/hero-scene"), { ssr: false });

const STEPS = [
  { key: "theme", label: "Loading typography and theme tokens" },
  { key: "scene", label: "Loading the 3D universe module" },
  { key: "renderer", label: "Checking WebGL renderer capability" },
  { key: "records", label: "Hydrating command center records" },
  { key: "frame", label: "Rendering first cinematic frame" },
] as const;

type StepKey = (typeof STEPS)[number]["key"];

export default function IntroGate({ onFinish }: { onFinish: () => void }) {
  const [done, setDone] = useState<StepKey[]>([]);
  const [leaving, setLeaving] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);

  const complete = useCallback((key: StepKey) => {
    setDone((prev) => (prev.includes(key) ? prev : [...prev, key]));
  }, []);

  const finish = useCallback(() => {
    setLeaving(true);
    window.setTimeout(onFinish, 620);
  }, [onFinish]);

  useEffect(() => {
    let cancelled = false;

    async function boot() {
      // 1 — typography / theme tokens
      if (document.fonts?.ready) {
        await document.fonts.ready.catch(() => undefined);
      }
      if (cancelled) return;
      complete("theme");

      // 2 — 3D module actually loaded
      await import("@/components/three/hero-scene").catch(() => undefined);
      if (cancelled) return;
      complete("scene");
      setSceneReady(true);

      // 3 — renderer capability
      const supported = webglAvailable();
      await new Promise((resolve) => window.setTimeout(resolve, supported ? 220 : 60));
      if (cancelled) return;
      complete("renderer");

      // 4 — server records already rendered into the shell
      await new Promise((resolve) => window.requestAnimationFrame(() => resolve(null)));
      if (cancelled) return;
      complete("records");

      // 5 — first frame
      await new Promise((resolve) => window.requestAnimationFrame(() => window.requestAnimationFrame(() => resolve(null))));
      if (cancelled) return;
      complete("frame");
    }

    void boot();
    return () => {
      cancelled = true;
    };
  }, [complete]);

  useEffect(() => {
    if (done.length === STEPS.length && !leaving) {
      const timer = window.setTimeout(finish, 780);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [done.length, finish, leaving]);

  const progress = Math.round((done.length / STEPS.length) * 100);

  return (
    <motion.div
      className="fixed inset-0 z-[120] overflow-hidden bg-void"
      initial={{ opacity: 1 }}
      animate={leaving ? { opacity: 0, scale: 1.04, filter: "blur(6px)" } : { opacity: 1 }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
    >
      <div className="absolute inset-0">
        {sceneReady ? (
          <HeroScene />
        ) : (
          <div className="absolute inset-0 bg-[radial-gradient(800px_600px_at_50%_40%,rgba(66,133,255,0.22),transparent_65%)]" />
        )}
      </div>
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-void/40 via-transparent to-void/90" />

      <div className="relative z-10 flex h-full items-center justify-center overflow-y-auto px-4 py-8 sm:px-6">
        <motion.section
          initial={{ opacity: 0, y: 24, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
          className="glass relative my-auto w-full max-w-[540px] overflow-hidden rounded-[28px] border-electric/25 bg-midnight/80 p-6 shadow-[0_0_90px_-24px_rgba(66,133,255,0.75)] sm:p-9"
          aria-label="ASCEND direct access"
        >
          <div className="pointer-events-none absolute inset-x-12 top-0 h-px bg-gradient-to-r from-transparent via-cyber to-transparent" />
          <div className="pointer-events-none absolute -right-20 -top-20 h-52 w-52 rounded-full bg-neon/15 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-20 h-52 w-52 rounded-full bg-electric/15 blur-3xl" />
          <div className="grid-lines pointer-events-none absolute inset-0 opacity-15" />

          <div className="relative">
            <div className="flex items-center justify-between gap-3">
              <p className="font-display text-[0.6rem] tracking-[0.32em] text-cyber uppercase">Direct access</p>
              <span className="rounded-full border border-cyber/20 bg-cyber/[0.06] px-2.5 py-1 text-[0.55rem] uppercase tracking-[0.16em] text-cyber/80">
                Private instance
              </span>
            </div>

            <h1 className="mt-6 font-display text-[2.15rem] font-semibold leading-none tracking-[0.12em] text-soft sm:text-[2.8rem]">
              ASCEND <span className="bg-gradient-to-r from-cyber via-electric to-neon bg-clip-text text-transparent">3.0</span>
            </h1>
            <p className="mt-5 font-display text-[0.64rem] leading-relaxed tracking-[0.24em] text-soft/75 uppercase sm:text-[0.7rem]">
              Ansh Tyagi&apos;s Personal Command Center
            </p>
            <p className="mt-2 text-[0.68rem] tracking-[0.2em] text-muted uppercase">Your life. Your goals. Your progress.</p>

            <div className="mt-8 rounded-2xl border border-white/8 bg-void/35 p-4">
              <div className="flex items-center justify-between text-[0.62rem] tracking-[0.18em] text-muted uppercase">
                <span>System initialisation</span>
                <span className="font-mono tabular-nums text-cyber">{progress}%</span>
              </div>
              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/8">
                <motion.div
                  className="h-full rounded-full bg-gradient-to-r from-electric via-cyber to-neon shadow-[0_0_16px_rgba(38,217,255,0.55)]"
                  initial={{ width: 0 }}
                  animate={{ width: `${progress}%` }}
                  transition={{ duration: 0.45, ease: "easeOut" }}
                />
              </div>
              <ul className="mt-4 space-y-2.5">
                {STEPS.map((step) => {
                  const isDone = done.includes(step.key);
                  return (
                    <li key={step.key} className="flex items-center gap-2.5 text-[0.68rem] text-muted">
                      <span
                        className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border transition-all duration-500 ${
                          isDone ? "border-cyber bg-cyber/25 text-cyber" : "border-white/15 text-transparent"
                        }`}
                      >
                        <svg viewBox="0 0 12 12" className="h-2 w-2" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M2 6.5 4.6 9 10 3.5" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </span>
                      <span className={isDone ? "text-soft/80" : undefined}>{step.label}</span>
                    </li>
                  );
                })}
              </ul>
            </div>

            <button
              type="button"
              onClick={finish}
              className="group mt-7 inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-electric/50 bg-gradient-to-r from-electric to-neon px-5 py-3.5 text-sm font-semibold text-white shadow-[0_14px_36px_-16px_rgba(66,133,255,1)] transition-all hover:brightness-110 hover:shadow-[0_18px_42px_-16px_rgba(134,87,255,0.95)] active:scale-[0.99]"
            >
              {progress === 100 ? "Enter ASCEND" : "Skip intro & enter ASCEND"}
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </button>

            <p className="mt-5 text-center text-[0.66rem] leading-relaxed text-muted">
              Private instance · direct personal workspace
              <span className="mt-1 block text-muted/70">No email, password or sign-in required.</span>
            </p>
          </div>
        </motion.section>
      </div>
    </motion.div>
  );
}
