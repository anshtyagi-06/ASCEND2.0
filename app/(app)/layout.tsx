import type { ReactNode } from "react";
import AppShell from "@/components/app-shell";
import { ensureSeeded } from "@/db/seed";
import { getSettings, requireUser } from "@/lib/auth";
import { getNotifications } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: ReactNode }) {
  await ensureSeeded();
  const user = await requireUser();
  const [settings, notificationRows] = await Promise.all([getSettings(user.id), getNotifications(user.id)]);

  return (
    <AppShell
      user={{ name: user.name, email: user.email }}
      settings={{
        introSeen: settings?.introSeen ?? false,
        reducedMotion: settings?.reducedMotion ?? false,
        soundEnabled: settings?.soundEnabled ?? false,
      }}
      notifications={notificationRows.slice(0, 12).map((n) => ({
        id: n.id,
        title: n.title,
        body: n.body,
        kind: n.kind,
        readAt: n.readAt,
        createdAt: n.createdAt,
      }))}
    >
      {children}
    </AppShell>
  );
}
