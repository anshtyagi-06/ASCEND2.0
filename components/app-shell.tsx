"use client";

import { useCallback, useEffect, useMemo, useState, useTransition, type ReactNode } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useScroll, useSpring } from "framer-motion";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import {
  AudioLines,
  Bell,
  Binary,
  Bot,
  BrainCircuit,
  CalendarCheck,
  ChartLine,
  Command,
  Cpu,
  FileText,
  Gauge,
  GraduationCap,
  Library,
  ListChecks,
  Menu,
  Mic,
  PanelLeftClose,
  PanelLeftOpen,
  PenLine,
  PlayCircle,
  Rocket,
  Route,
  School,
  Search,
  ShieldCheck,
  Sparkles,
  Terminal,
  Timer,
  Volume2,
  VolumeX,
  X,
  type LucideIcon,
} from "lucide-react";
import { NAV_GROUPS, NAV_ITEMS, navLabel } from "@/lib/nav";
import { cn } from "@/lib/utils";
import { playSfx } from "@/lib/sfx";
import { markIntroSeen, markNotificationRead, markAllNotificationsRead, toggleSound } from "@/lib/actions";
import CommandPalette from "@/components/command-palette";
import IntroGate from "@/components/intro-gate";

const AmbientField = dynamic(() => import("@/components/three/ambient"), { ssr: false });

const ICONS: Record<string, LucideIcon> = {
  Gauge,
  Route,
  GraduationCap,
  School,
  Binary,
  Terminal,
  BrainCircuit,
  Cpu,
  Rocket,
  Mic,
  CalendarCheck,
  Sparkles,
  Timer,
  Library,
  PenLine,
  AudioLines,
  Bot,
  ListChecks,
  ChartLine,
  FileText,
  ShieldCheck,
};

export type ShellNotification = {
  id: number;
  title: string;
  body: string;
  kind: string;
  readAt: Date | null;
  createdAt: Date;
};

export default function AppShell({
  user,
  settings,
  notifications,
  children,
}: {
  user: { name: string; email: string };
  settings: { introSeen: boolean; reducedMotion: boolean; soundEnabled: boolean };
  notifications: ShellNotification[];
  children: ReactNode;
}) {
  const pathname = usePathname();
  const { scrollYProgress } = useScroll();
  const scrollScale = useSpring(scrollYProgress, { stiffness: 120, damping: 26, mass: 0.4 });

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [introOpen, setIntroOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [soundOn, setSoundOn] = useState(settings.soundEnabled);
  const [clock, setClock] = useState("");
  const [, startTransition] = useTransition();

  const grouped = useMemo(
    () => NAV_GROUPS.map((group) => ({ group, items: NAV_ITEMS.filter((item) => item.group === group) })),
    [],
  );
  const unread = notifications.filter((n) => !n.readAt).length;

  useEffect(() => {
    setMounted(true);
    setCollapsed(window.localStorage.getItem("ascend_nav_collapsed") === "1");
    // Show the final Option-B entry once per browser, including for owners who
    // already completed an earlier ASCEND intro. It never repeats on navigation.
    if (window.localStorage.getItem("ascend_intro_option_b") !== "1") {
      setIntroOpen(true);
    }
  }, [settings.introSeen]);

  useEffect(() => {
    document.documentElement.dataset.sound = soundOn ? "1" : "0";
  }, [soundOn]);

  // IST clock
  useEffect(() => {
    const format = () =>
      new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Kolkata",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
      }).format(new Date());
    setClock(format());
    const timer = window.setInterval(() => setClock(format()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const meta = event.ctrlKey || event.metaKey;
      if (meta && event.key.toLowerCase() === "k") {
        event.preventDefault();
        playSfx("click");
        setPaletteOpen((prev) => !prev);
      } else if (meta && event.key.toLowerCase() === "b") {
        event.preventDefault();
        setCollapsed((prev) => {
          const next = !prev;
          window.localStorage.setItem("ascend_nav_collapsed", next ? "1" : "0");
          return next;
        });
      } else if (event.key === "Escape") {
        setMobileOpen(false);
        setNotifOpen(false);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Lenis smooth scrolling
  useEffect(() => {
    if (settings.reducedMotion) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({ duration: 1.05, smoothWheel: true, touchMultiplier: 1.5 });
    let raf = 0;
    const loop = (time: number) => {
      lenis.raf(time);
      raf = window.requestAnimationFrame(loop);
    };
    raf = window.requestAnimationFrame(loop);
    return () => {
      window.cancelAnimationFrame(raf);
      lenis.destroy();
    };
  }, [settings.reducedMotion]);

  // GSAP ScrollTrigger sequencing for [data-reveal] blocks
  useEffect(() => {
    if (settings.reducedMotion) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    try {
      gsap.registerPlugin(ScrollTrigger);
      let context: gsap.Context | undefined;
      // Wait for the route transition to mount the incoming page before matching elements.
      const timer = window.setTimeout(() => {
        const elements = gsap.utils.toArray<HTMLElement>("[data-reveal]");
        context = gsap.context(() => {
          elements.forEach((element) => {
            gsap.fromTo(
              element,
              { y: 26, autoAlpha: 0 },
              {
                y: 0,
                autoAlpha: 1,
                duration: 0.65,
                ease: "power3.out",
                scrollTrigger: { trigger: element, start: "top 94%", once: true },
              },
            );
          });
        });
        ScrollTrigger.refresh();
      }, 340);
      return () => {
        window.clearTimeout(timer);
        context?.revert();
      };
    } catch {
      return undefined;
    }
  }, [pathname, settings.reducedMotion]);

  useEffect(() => {
    setMobileOpen(false);
    setNotifOpen(false);
  }, [pathname]);

  const toggleCollapsed = useCallback(() => {
    setCollapsed((prev) => {
      const next = !prev;
      window.localStorage.setItem("ascend_nav_collapsed", next ? "1" : "0");
      return next;
    });
  }, []);

  function finishIntro() {
    setIntroOpen(false);
    window.localStorage.setItem("ascend_intro_seen", "1");
    window.localStorage.setItem("ascend_intro_option_b", "1");
    startTransition(async () => {
      await markIntroSeen();
    });
  }

  function handleSound() {
    const next = !soundOn;
    setSoundOn(next);
    startTransition(async () => {
      await toggleSound();
    });
  }

  const sidebar = (compact: boolean) => (
    <div className="flex h-full flex-col gap-4">
      <Link
        href="/command"
        onClick={() => playSfx("nav")}
        className={cn("flex items-center gap-3 px-3 pt-1", compact && "justify-center px-0")}
      >
        <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-electric/40 bg-gradient-to-br from-electric/30 to-neon/25">
          <span className="anim-pulse-glow absolute inset-0 rounded-xl bg-electric/25 blur-md" />
          <span className="font-display relative text-[0.62rem] font-bold tracking-[0.08em] text-soft">A3</span>
        </span>
        {compact ? null : (
          <span className="min-w-0">
            <span className="font-display block truncate text-sm font-semibold tracking-[0.2em] text-soft">ASCEND</span>
            <span className="block truncate text-[0.6rem] tracking-[0.2em] text-muted uppercase">v3.0 · command</span>
          </span>
        )}
      </Link>

      <nav className={cn("flex-1 space-y-5 overflow-y-auto pb-6", compact ? "px-1.5" : "px-2")}>
        {grouped.map(({ group, items }) => (
          <div key={group}>
            {compact ? (
              <div className="mx-2 mb-2 h-px bg-white/8" />
            ) : (
              <p className="mb-1.5 px-2 font-display text-[0.55rem] tracking-[0.26em] text-muted/80 uppercase">{group}</p>
            )}
            <ul className="space-y-0.5">
              {items.map((item) => {
                const Icon = ICONS[item.icon] ?? Sparkles;
                const activeRoute = pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={() => playSfx("nav")}
                      title={compact ? item.label : undefined}
                      className={cn(
                        "group relative flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[0.82rem] transition-all",
                        activeRoute
                          ? "bg-gradient-to-r from-electric/20 to-transparent text-soft"
                          : "text-muted hover:bg-white/5 hover:text-soft",
                        compact && "justify-center px-0",
                      )}
                    >
                      {activeRoute ? (
                        <span className="absolute left-0 top-1/2 h-5 w-[2px] -translate-y-1/2 rounded-full bg-cyber shadow-[0_0_12px_rgba(38,217,255,0.9)]" />
                      ) : null}
                      <Icon className={cn("h-4 w-4 shrink-0", activeRoute ? "text-cyber" : "text-muted group-hover:text-cyber")} />
                      {compact ? null : <span className="truncate">{item.label}</span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className={cn("border-t border-white/8 px-3 py-3", compact && "px-2")}>
        <Link
          href="/settings"
          className={cn(
            "flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-[0.78rem] text-muted transition-colors hover:bg-cyber/10 hover:text-cyber",
            compact && "justify-center px-0",
          )}
        >
          <ShieldCheck className="h-4 w-4" />
          {compact ? null : (
            <span className="min-w-0">
              <span className="block truncate">Personal workspace</span>
              <span className="block truncate text-[0.6rem] text-muted/75">No sign-in required</span>
            </span>
          )}
        </Link>
      </div>
    </div>
  );

  return (
    <div className="relative min-h-screen">
      <AmbientField />

      <motion.div
        className="fixed left-0 top-0 z-[70] h-[2px] w-full origin-left bg-gradient-to-r from-electric via-cyber to-magenta"
        style={{ scaleX: scrollScale }}
      />

      {/* Desktop rail */}
      <aside
        className={cn(
          "fixed left-0 top-0 z-40 hidden h-screen border-r border-white/8 bg-midnight/70 backdrop-blur-xl transition-all duration-300 lg:block",
          collapsed ? "w-[70px]" : "w-[248px]",
        )}
      >
        {sidebar(collapsed)}
        <button
          type="button"
          onClick={toggleCollapsed}
          title="Toggle navigation (Ctrl+B)"
          className="absolute -right-3 top-24 rounded-full border border-white/12 bg-graphite p-1.5 text-muted transition-colors hover:border-cyber/50 hover:text-cyber"
        >
          {collapsed ? <PanelLeftOpen className="h-3 w-3" /> : <PanelLeftClose className="h-3 w-3" />}
        </button>
      </aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen ? (
          <motion.div
            className="fixed inset-0 z-[95] lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <button type="button" aria-label="Close navigation" className="absolute inset-0 bg-void/80 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
            <motion.aside
              initial={{ x: -300 }}
              animate={{ x: 0 }}
              exit={{ x: -300 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="relative h-full w-[270px] border-r border-white/10 bg-midnight/95 backdrop-blur-xl"
            >
              {sidebar(false)}
            </motion.aside>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <div className={cn("relative z-10 transition-all duration-300", collapsed ? "lg:pl-[70px]" : "lg:pl-[248px]")}>
        <header className="sticky top-0 z-30 border-b border-white/8 bg-void/70 backdrop-blur-xl">
          <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="rounded-xl border border-white/12 p-2 text-muted transition-colors hover:border-cyber/50 hover:text-cyber lg:hidden"
                aria-label="Open navigation"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div className="min-w-0">
                <p className="truncate text-[0.6rem] tracking-[0.24em] text-muted uppercase">
                  ASCEND / {navLabel(pathname)}
                </p>
                <p className="truncate text-sm font-medium text-soft">Welcome back, {user.name.split(" ")[0]}</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="hidden rounded-lg border border-white/10 px-2.5 py-1.5 font-mono text-[0.7rem] text-muted sm:inline-flex">
                {clock} IST
              </span>
              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                className="hidden items-center gap-2 rounded-xl border border-white/12 bg-white/5 px-3 py-2 text-xs text-muted transition-colors hover:border-cyber/50 hover:text-soft sm:flex"
              >
                <Search className="h-3.5 w-3.5" />
                <span>Search</span>
                <span className="ml-2 flex items-center gap-0.5 rounded-md border border-white/10 px-1 py-0.5 text-[0.58rem]">
                  <Command className="h-2.5 w-2.5" />K
                </span>
              </button>
              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                className="rounded-xl border border-white/12 p-2 text-muted transition-colors hover:border-cyber/50 hover:text-cyber sm:hidden"
                aria-label="Search"
              >
                <Search className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleSound}
                title={soundOn ? "Mute interface sounds" : "Enable interface sounds"}
                className="rounded-xl border border-white/12 p-2 text-muted transition-colors hover:border-cyber/50 hover:text-cyber"
              >
                {soundOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={() => setIntroOpen(true)}
                title="Replay intro experience"
                className="hidden rounded-xl border border-white/12 p-2 text-muted transition-colors hover:border-cyber/50 hover:text-cyber sm:block"
              >
                <PlayCircle className="h-4 w-4" />
              </button>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((prev) => !prev)}
                  className="relative rounded-xl border border-white/12 p-2 text-muted transition-colors hover:border-cyber/50 hover:text-cyber"
                  aria-label="Notifications"
                >
                  <Bell className="h-4 w-4" />
                  {unread > 0 ? (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-magenta px-1 text-[0.55rem] font-semibold text-void">
                      {unread}
                    </span>
                  ) : null}
                </button>
                <AnimatePresence>
                  {notifOpen ? (
                    <motion.div
                      initial={{ opacity: 0, y: -8, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -6, scale: 0.98 }}
                      transition={{ duration: 0.2 }}
                      className="glass absolute right-0 top-12 z-50 w-[320px] rounded-2xl p-3"
                    >
                      <div className="mb-2 flex items-center justify-between">
                        <p className="font-display text-[0.6rem] tracking-[0.22em] text-cyber uppercase">Reminders</p>
                        <div className="flex items-center gap-1">
                          <form
                            action={async () => {
                              await markAllNotificationsRead();
                            }}
                          >
                            <button type="submit" className="rounded-lg border border-white/10 px-2 py-1 text-[0.62rem] text-muted hover:text-soft">
                              Mark all read
                            </button>
                          </form>
                          <button type="button" onClick={() => setNotifOpen(false)} className="rounded-lg border border-white/10 p-1 text-muted hover:text-soft">
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                      <div className="max-h-[320px] space-y-2 overflow-y-auto">
                        {notifications.length === 0 ? (
                          <p className="px-1 py-4 text-center text-xs text-muted">No reminders yet.</p>
                        ) : (
                          notifications.slice(0, 12).map((note) => (
                            <form
                              key={note.id}
                              action={async (formData: FormData) => {
                                await markNotificationRead(formData);
                              }}
                              className={cn(
                                "rounded-xl border px-3 py-2",
                                note.readAt ? "border-white/8 bg-white/[0.02]" : "border-electric/30 bg-electric/8",
                              )}
                            >
                              <input type="hidden" name="id" value={note.id} />
                              <p className="text-xs font-medium text-soft/95">{note.title}</p>
                              <p className="mt-0.5 text-[0.7rem] leading-relaxed text-muted">{note.body}</p>
                              <div className="mt-1.5 flex items-center justify-between">
                                <span className="text-[0.58rem] uppercase tracking-[0.14em] text-muted/80">{note.kind}</span>
                                {note.readAt ? null : (
                                  <button type="submit" className="text-[0.62rem] text-cyber hover:underline">
                                    Mark read
                                  </button>
                                )}
                              </div>
                            </form>
                          ))
                        )}
                      </div>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1400px] px-4 pb-24 pt-6 sm:px-6">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={pathname}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
      {mounted && introOpen ? <IntroGate onFinish={finishIntro} /> : null}
    </div>
  );
}
