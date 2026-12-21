"use server";

import { revalidatePath } from "next/cache";
import { getIdentity } from "@/lib/auth/guard";
import { audit, createRequest } from "@/lib/auth/store";

export interface RequestState {
  status: "idle" | "sent" | "already" | "error";
}

/** A signed-in valify.me person without access asks for it. The email comes from the session only. */
export async function requestAccess(): Promise<RequestState> {
  const id = await getIdentity();
  if (id.state !== "no-access" || id.paused) return { status: "error" };
  try {
    const created = await createRequest(id.email, id.name);
    if (created) await audit(id.email, "request_sent", id.email);
    revalidatePath("/no-access");
    return { status: created ? "sent" : "already" };
  } catch (err) {
    console.error("Access request failed:", err instanceof Error ? err.message : err);
    return { status: "error" };
  }
}
