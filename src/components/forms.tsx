"use client";

import { useRef, useState, useTransition, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Loader2, Plus, Trash2, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type FieldDef = {
  name: string;
  label: string;
  type?:
    | "text"
    | "number"
    | "textarea"
    | "select"
    | "date"
    | "time"
    | "checkbox"
    | "url"
    | "password"
    | "range"
    | "email";
  options?: { value: string; label: string }[];
  placeholder?: string;
  defaultValue?: string | number | boolean | null;
  required?: boolean;
  hint?: string;
  rows?: number;
  min?: number;
  max?: number;
  step?: number;
  full?: boolean;
};

function FieldInput({ field }: { field: FieldDef }) {
  const id = `f-${field.name}`;
  if (field.type === "checkbox") {
    return (
      <label htmlFor={id} className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-white/10 bg-void/40 px-3 py-2.5 text-sm text-soft/85 transition-colors hover:border-electric/40">
        <input id={id} name={field.name} type="checkbox" defaultChecked={Boolean(field.defaultValue)} className="h-4 w-4 rounded" />
        <span>{field.label}</span>
      </label>
    );
  }
  return (
    <div>
      <label className="label" htmlFor={id}>
        {field.label}
      </label>
      {field.type === "textarea" ? (
        <textarea
          id={id}
          name={field.name}
          className="field"
          rows={field.rows ?? 3}
          placeholder={field.placeholder}
          required={field.required}
          defaultValue={(field.defaultValue as string) ?? ""}
        />
      ) : field.type === "select" ? (
        <select id={id} name={field.name} className="field" defaultValue={(field.defaultValue as string) ?? ""} required={field.required}>
          {(field.options ?? []).map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      ) : (
        <input
          id={id}
          name={field.name}
          type={field.type ?? "text"}
          className="field"
          placeholder={field.placeholder}
          required={field.required}
          defaultValue={(field.defaultValue as string | number) ?? ""}
          min={field.min}
          max={field.max}
          step={field.step}
        />
      )}
      {field.hint ? <p className="mt-1 text-[0.68rem] text-muted">{field.hint}</p> : null}
    </div>
  );
}

export function FieldGrid({ fields, columns = 2 }: { fields: FieldDef[]; columns?: 1 | 2 | 3 }) {
  const gridClass = columns === 1 ? "grid-cols-1" : columns === 3 ? "grid-cols-1 sm:grid-cols-3" : "grid-cols-1 sm:grid-cols-2";
  return (
    <div className={cn("grid gap-3", gridClass)}>
      {fields.map((field) => (
        <div key={field.name} className={field.full ? "sm:col-span-full" : undefined}>
          <FieldInput field={field} />
        </div>
      ))}
    </div>
  );
}

type Action = (formData: FormData) => Promise<void>;

export function ActionForm({
  action,
  fields,
  submitLabel = "Save",
  columns = 2,
  className,
  children,
  onDone,
  resetOnDone = true,
  hideSubmit = false,
}: {
  action: Action;
  fields?: FieldDef[];
  submitLabel?: string;
  columns?: 1 | 2 | 3;
  className?: string;
  children?: ReactNode;
  onDone?: () => void;
  resetOnDone?: boolean;
  hideSubmit?: boolean;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    setError(null);
    startTransition(async () => {
      try {
        await action(formData);
        if (resetOnDone) formRef.current?.reset();
        onDone?.();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Something went wrong. Nothing was saved.");
      }
    });
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} className={cn("space-y-4", className)}>
      {fields?.length ? <FieldGrid fields={fields} columns={columns} /> : null}
      {children}
      {hideSubmit ? null : (
        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={pending}
            className="inline-flex items-center gap-2 rounded-xl border border-electric/40 bg-gradient-to-r from-electric/25 to-neon/25 px-4 py-2 text-sm font-medium text-soft transition-all hover:border-electric/70 hover:shadow-[0_0_24px_-6px_rgba(66,133,255,0.7)] active:scale-[0.98] disabled:opacity-60"
          >
            {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
            {pending ? "Saving…" : submitLabel}
          </button>
          {error ? <span className="text-xs text-rose-300">{error}</span> : null}
        </div>
      )}
    </form>
  );
}

export function ModalForm({
  trigger,
  title,
  description,
  action,
  fields,
  submitLabel = "Save",
  columns = 2,
  tone = "primary",
  children,
}: {
  trigger: ReactNode;
  title: string;
  description?: string;
  action: Action;
  fields?: FieldDef[];
  submitLabel?: string;
  columns?: 1 | 2 | 3;
  tone?: "primary" | "ghost";
  children?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          "inline-flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium transition-all active:scale-[0.98]",
          tone === "primary"
            ? "border border-electric/40 bg-gradient-to-r from-electric/25 to-neon/25 text-soft hover:border-electric/70 hover:shadow-[0_0_24px_-6px_rgba(66,133,255,0.7)]"
            : "border border-white/12 bg-white/5 text-muted hover:border-white/25 hover:text-soft",
        )}
      >
        {trigger}
      </button>
      <AnimatePresence>
        {open ? (
          <motion.div
            className="fixed inset-0 z-[90] flex items-start justify-center overflow-y-auto p-4 sm:items-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <button
              type="button"
              aria-label="Close dialog"
              onClick={() => setOpen(false)}
              className="fixed inset-0 bg-void/80 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, y: 28, scale: 0.96, rotateX: 10 }}
              animate={{ opacity: 1, y: 0, scale: 1, rotateX: 0 }}
              exit={{ opacity: 0, y: 18, scale: 0.97 }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className="glass relative z-10 my-6 w-full max-w-2xl rounded-3xl p-6 [perspective:1200px]"
            >
              <div className="mb-4 flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-base font-semibold text-soft">{title}</h3>
                  {description ? <p className="mt-1 text-xs text-muted">{description}</p> : null}
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-lg border border-white/10 p-1.5 text-muted transition-colors hover:border-white/25 hover:text-soft"
                  aria-label="Close"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <ActionForm action={action} fields={fields} columns={columns} submitLabel={submitLabel} onDone={() => setOpen(false)}>
                {children}
              </ActionForm>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}

export function ConfirmAction({
  action,
  payload,
  label,
  confirmText = "Delete this record? This cannot be undone.",
  className,
  icon = "trash",
}: {
  action: Action;
  payload: Record<string, string | number>;
  label?: string;
  confirmText?: string;
  className?: string;
  icon?: "trash" | "none";
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!window.confirm(confirmText)) return;
    const formData = new FormData(event.currentTarget);
    setError(null);
    startTransition(async () => {
      try {
        await action(formData);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Delete failed");
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className={cn("inline-flex items-center", className)}>
      {Object.entries(payload).map(([key, value]) => (
        <input key={key} type="hidden" name={key} value={String(value)} />
      ))}
      <button
        type="submit"
        disabled={pending}
        title={confirmText}
        className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-2 py-1.5 text-[0.68rem] text-muted transition-colors hover:border-rose-400/50 hover:text-rose-300 disabled:opacity-50"
      >
        {icon === "trash" ? <Trash2 className="h-3.5 w-3.5" /> : null}
        {pending ? "…" : label}
      </button>
      {error ? <span className="ml-2 text-[0.68rem] text-rose-300">{error}</span> : null}
    </form>
  );
}

export function IconSubmit({
  action,
  payload,
  children,
  title,
  className,
  confirmText,
}: {
  action: Action;
  payload: Record<string, string | number>;
  children: ReactNode;
  title?: string;
  className?: string;
  confirmText?: string;
}) {
  const [pending, startTransition] = useTransition();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (confirmText && !window.confirm(confirmText)) return;
    const formData = new FormData(event.currentTarget);
    startTransition(async () => {
      await action(formData);
    });
  }

  return (
    <form onSubmit={handleSubmit} className="inline-flex">
      {Object.entries(payload).map(([key, value]) => (
        <input key={key} type="hidden" name={key} value={String(value)} />
      ))}
      <button
        type="submit"
        title={title}
        disabled={pending}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-2 py-1.5 text-[0.68rem] text-muted transition-all hover:border-cyber/50 hover:text-cyber active:scale-95 disabled:opacity-50",
          className,
        )}
      >
        {children}
      </button>
    </form>
  );
}

export function AddButton({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <Plus className="h-3.5 w-3.5" />
      {label}
    </span>
  );
}
