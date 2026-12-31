import { NextRequest } from "next/server";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { voiceRecordings } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return new Response("Unauthenticated", { status: 401 });

  const { id } = await params;
  const numericId = Number(id);
  if (!Number.isInteger(numericId)) return new Response("Not found", { status: 404 });

  const [row] = await db
    .select()
    .from(voiceRecordings)
    .where(and(eq(voiceRecordings.id, numericId), eq(voiceRecordings.userId, user.id)))
    .limit(1);
  if (!row) return new Response("Not found", { status: 404 });

  // Storage path is `.data/voice/<userId>/<file>`; rebuild it from a static prefix so
  // the bundler can scope filesystem tracing to the private audio directory.
  const segments = row.storagePath
    .split(/[\\/]/)
    .filter((segment) => segment.length > 0 && segment !== ".data" && segment !== "voice");
  const absolute = path.join(process.cwd(), ".data", "voice", ...segments);
  try {
    const info = await stat(absolute);
    const buffer = await readFile(absolute);
    return new Response(new Uint8Array(buffer), {
      headers: {
        "Content-Type": row.mimeType,
        "Content-Length": String(info.size),
        "Cache-Control": "private, no-store",
        "Accept-Ranges": "none",
      },
    });
  } catch {
    return new Response("Audio file missing from storage", { status: 410 });
  }
}
