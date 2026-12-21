import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BrandMark, Notice } from "@/components/auth/Notice";
import { RequestAccessButton } from "@/components/auth/RequestAccessButton";
import { SignOutButton } from "@/components/auth/SignOutButton";
import { getIdentity } from "@/lib/auth/guard";
import { getRequest } from "@/lib/auth/store";
import a from "@/components/auth/auth.module.css";

export const metadata: Metadata = { title: "No access: Product Pulse" };
export const dynamic = "force-dynamic";

export default async function NoAccessPage() {
  const id = await getIdentity();
  if (id.state === "signed-out") redirect("/sign-in");
  if (id.state === "ok") redirect("/");

  const request = id.paused ? null : await getRequest(id.email);
  const pending = request?.status === "pending";

  return (
    <main className={a.center}>
      <div className={a.card}>
        <BrandMark />
        <h1 className={a.h1}>{id.paused ? "Your access is paused" : "You do not have access yet"}</h1>
        <p className={a.p}>
          Signed in as <span className={a.strong}>{id.email}</span>.
        </p>
        {id.paused ? (
          <Notice>An admin paused your access. Ask the Product Pulse owner if you need it back.</Notice>
        ) : pending ? (
          <Notice tone="ok">Your request is waiting for an admin. Sign in again once you hear back.</Notice>
        ) : request?.status === "declined" ? (
          <Notice>Your last request was declined. Ask the Product Pulse owner if you need access.</Notice>
        ) : (
          <>
            <p className={a.p}>Product Pulse is limited to the people on its access list. Ask for access and an admin will review it.</p>
            <RequestAccessButton />
          </>
        )}
        <div className={a.row}>
          <SignOutButton label="Use another account" className={`${a.secondary} ${a.small}`} />
        </div>
      </div>
    </main>
  );
}
