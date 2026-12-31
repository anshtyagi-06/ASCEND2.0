import { NextRequest } from "next/server";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { db } from "@/db";
import { voiceRecordings } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { todayIST } from "@/lib/utils";
import { revalidatePath } from "next/cache";

export const dynamic = "force-dynamic";

const MAX_BYTES = 25 * 1024 * 1024;

/**
 * Private audio storage. Files are written outside the public directory and can
 * only be fetched through the authenticated /api/voice/[id] route, which checks
 * ownership before streaming.
 */
export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ ok: false, error: "unauthenticated" }, { status: 401 });

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return Response.json({ ok: false, error: "invalid_form" }, { status: 400 });
  }

  const file = form.get("file");
  if (!(file instanceof File)) return Response.json({ ok: false, error: "missing_file" }, { status: 400 });
  if (file.size === 0) return Response.json({ ok: false, error: "empty_file" }, { status: 400 });
  if (file.size > MAX_BYTES) return Response.json({ ok: false, error: "file_too_large" }, { status: 413 });

  const mime = file.type || "audio/webm";
  const extension = mime.includes("mp4") ? "m4a" : mime.includes("mpeg") ? "mp3" : mime.includes("ogg") ? "ogg" : "webm";
  const relative = path.join(".data", "voice", user.id, `${randomUUID()}.${extension}`);
  const absolute = path.join(process.cwd(), relative);

  try {
    await mkdir(path.dirname(absolute), { recursive: true });
    await writeFile(absolute, Buffer.from(await file.arrayBuffer()));
  } catch {
    return Response.json({ ok: false, error: "storage_failed" }, { status: 500 });
  }

  const title = (form.get("title") as string | null)?.trim() || `Voice note — ${todayIST()}`;
  const description = (form.get("description") as string | null)?.trim() || "";
  const day = (form.get("day") as string | null)?.trim() || todayIST();
  const duration = Number(form.get("duration")) || 0;

  const [row] = await db
    .insert(voiceRecordings)
    .values({
      userId: user.id,
      title,
      description,
      day,
      durationSeconds: Number.isFinite(duration) ? duration : 0,
      mimeType: mime,
      storagePath: relative,
      sizeBytes: file.size,
    })
    .returning({ id: voiceRecordings.id });

  revalidatePath("/voice");
  return Response.json({ ok: true, id: row.id });
}
