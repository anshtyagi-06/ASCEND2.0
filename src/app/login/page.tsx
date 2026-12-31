import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

/** Legacy URL kept only so old bookmarks never strand the owner on a login page. */
export default function LegacyLoginPage() {
  redirect("/command");
}
