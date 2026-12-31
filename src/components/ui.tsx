import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Panel({
  children,
  className,
  glow = false,
}: {
  children: ReactNode;
  className?: string;
  glow?: boolean;
}) {
  return (
    <div className={cn("glass rounded-2xl p-5", glow && "panel-glow", className)} data-reveal>
      {children}
    </div>
  );
}

export function SectionTitle({
  title,
  subtitle,
  right,
  className,
}: {
  title: string;
  subtitle?: string;
  right?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mb-4 flex items-start justify-between gap-4", className)}>
      <div>
        <h2 className="font-display text-[0.72rem] tracking-[0.22em] text-electric uppercase">{title}</h2>
        {subtitle ? <p className="mt-1 max-w-2xl text-sm text-muted">{subtitle}</p> : null}
      </div>
      {right ? <div className="shrink-0">{right}</div> : null}
    </div>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  children?: ReactNode;
}) {
  return (
    <header className="relative mb-8 overflow-hidden rounded-3xl border border-white/8 bg-gradient-to-br from-graphite/80 via-midnight/70 to-void/80 p-6 sm:p-8" data-reveal>
      <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-electric/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 left-1/3 h-56 w-56 rounded-full bg-neon/15 blur-3xl" />
      <div className="grid-lines pointer-events-none absolute inset-0 opacity-40" />
      <div className="relative">
        <p className="font-display text-[0.65rem] tracking-[0.3em] text-cyber uppercase">{eyebrow}</p>
        <h1 className="mt-3 text-2xl font-semibold leading-tight sm:text-[2rem]">
          <span className="text-gradient">{title}</span>
        </h1>
        {description ? <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted">{description}</p> : null}
        {children ? <div className="mt-5">{children}</div> : null}
      </div>
    </header>
  );
}

export function StatCard({
  label,
  value,
  sub,
  accent = "#4285FF",
  icon,
}: {
  label: string;
  value: string | number;
  sub?: string;
  accent?: string;
  icon?: ReactNode;
}) {
  return (
    <div className="glass group relative overflow-hidden rounded-2xl p-4 transition-transform duration-300 hover:-translate-y-1" data-reveal>
      <div
        className="pointer-events-none absolute -right-8 -top-10 h-24 w-24 rounded-full opacity-40 blur-2xl transition-opacity group-hover:opacity-70"
        style={{ background: accent }}
      />
      <div className="relative flex items-start justify-between gap-2">
        <p className="text-[0.62rem] font-medium uppercase tracking-[0.18em] text-muted">{label}</p>
        {icon ? <span className="text-muted" style={{ color: accent }}>{icon}</span> : null}
      </div>
      <p className="relative mt-2 text-2xl font-semibold tabular-nums text-soft">{value}</p>
      {sub ? <p className="relative mt-1 text-xs text-muted">{sub}</p> : null}
      <div className="absolute bottom-0 left-0 h-[2px] w-full bg-white/5">
        <div className="h-full w-8 rounded-r" style={{ background: accent }} />
      </div>
    </div>
  );
}

export function ProgressRing({
  value,
  size = 128,
  stroke = 9,
  accent = "#4285FF",
  label,
  sublabel,
  trackAccent,
}: {
  value: number;
  size?: number;
  stroke?: number;
  accent?: string;
  label?: string;
  sublabel?: string;
  trackAccent?: string;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <defs>
          <linearGradient id={`ring-${label ?? accent}-${size}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={accent} />
            <stop offset="100%" stopColor={trackAccent ?? "#C05BFF"} />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="rgba(137,147,168,0.16)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={`url(#ring-${label ?? accent}-${size})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 900ms cubic-bezier(0.16,1,0.3,1)" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-xl font-semibold tabular-nums">{Math.round(clamped)}%</span>
        {label ? <span className="mt-0.5 text-[0.6rem] uppercase tracking-[0.16em] text-muted">{label}</span> : null}
        {sublabel ? <span className="text-[0.6rem] text-muted">{sublabel}</span> : null}
      </div>
    </div>
  );
}

export function Meter({ value, accent = "#4285FF", className }: { value: number; accent?: string; className?: string }) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div className={cn("h-1.5 w-full overflow-hidden rounded-full bg-white/8", className)}>
      <div
        className="h-full rounded-full transition-[width] duration-700"
        style={{ width: `${clamped}%`, background: `linear-gradient(90deg, ${accent}, #C05BFF)` }}
      />
    </div>
  );
}

const TONES: Record<string, string> = {
  default: "border-white/12 bg-white/5 text-muted",
  blue: "border-electric/30 bg-electric/10 text-electric",
  cyan: "border-cyber/30 bg-cyber/10 text-cyber",
  violet: "border-neon/30 bg-neon/10 text-neon",
  magenta: "border-magenta/30 bg-magenta/10 text-magenta",
  success: "border-emerald-400/30 bg-emerald-400/10 text-emerald-300",
  warn: "border-amber-400/30 bg-amber-400/10 text-amber-300",
  danger: "border-rose-400/30 bg-rose-400/10 text-rose-300",
};

export function Badge({ children, tone = "default", className }: { children: ReactNode; tone?: keyof typeof TONES | string; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[0.62rem] font-medium uppercase tracking-[0.12em]",
        TONES[tone] ?? TONES.default,
        className,
      )}
    >
      {children}
    </span>
  );
}

export function Empty({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-white/12 bg-white/[0.02] px-5 py-8 text-center">
      <p className="text-sm font-medium text-soft/80">{title}</p>
      {hint ? <p className="mx-auto mt-1 max-w-md text-xs text-muted">{hint}</p> : null}
    </div>
  );
}

export function Sparkline({ points, accent = "#4285FF", height = 48 }: { points: number[]; accent?: string; height?: number }) {
  const max = Math.max(1, ...points);
  const width = 200;
  const step = points.length > 1 ? width / (points.length - 1) : width;
  const path = points.map((p, i) => `${i === 0 ? "M" : "L"}${(i * step).toFixed(1)},${(height - (p / max) * (height - 6) - 3).toFixed(1)}`).join(" ");
  const area = `${path} L${width},${height} L0,${height} Z`;
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="h-full w-full" preserveAspectRatio="none" aria-hidden>
      <defs>
        <linearGradient id={`spark-${accent}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={accent} stopOpacity="0.45" />
          <stop offset="100%" stopColor={accent} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#spark-${accent})`} />
      <path d={path} fill="none" stroke={accent} strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function KeyValue({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-white/5 py-2 last:border-0">
      <span className="text-xs uppercase tracking-[0.12em] text-muted">{label}</span>
      <span className="text-right text-sm text-soft/90">{value}</span>
    </div>
  );
}
