import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BrandMark, Notice } from "@/components/auth/Notice";
import { GoogleSignIn } from "@/components/auth/GoogleSignIn";
import { getAuth } from "@/lib/auth/auth";
import { getIdentity } from "@/lib/auth/guard";
import { safeNextPath } from "@/lib/auth/rules";
import a from "@/components/auth/auth.module.css";

export const metadata: Metadata = { title: "Sign in: Product Pulse" };
export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function SignInPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const next = safeNextPath(typeof params.next === "string" ? params.next : "/");
  const id = await getIdentity();
  if (id.state === "ok") redirect(next);
  if (id.state === "no-access") redirect("/no-access");

  const ready = getAuth() !== null;
  const failed = params.error !== undefined;

  return (
    <main className={a.center}>
      <div className={a.card}>
        <BrandMark />
        <h1 className={a.h1}>Sign in</h1>
        <p className={a.p}>Use your Valify Google account (@valify.me). Only people on the access list can see Product Pulse.</p>
        {failed && (
          <Notice tone="error">
            Sign-in did not finish. Use your @valify.me Google account and try again. Other accounts cannot sign in.
          </Notice>
        )}
        {ready ? (
          <GoogleSignIn next={next} />
        ) : (
          <Notice>Sign-in is not set up yet. Ask the Product Pulse owner.</Notice>
        )}
        <p className={a.fine}>You stay signed in on this device for up to 30 days without use.</p>
      </div>
    </main>
  );
}
