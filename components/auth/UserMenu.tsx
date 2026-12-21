import Link from "next/link";
import { getIdentity } from "@/lib/auth/guard";
import { canOpenSettings, type Role } from "@/lib/auth/rules";
import { SignOutButton } from "./SignOutButton";
import a from "./auth.module.css";

export const ROLE_LABEL: Record<Role, string> = { super: "Super admin", admin: "Admin", viewer: "Viewer" };

/** Header: who is signed in, their role, Settings (admins), and Sign out. */
export async function UserMenu({ current }: { current?: string }) {
  const id = await getIdentity();
  if (id.state !== "ok") return null;
  return (
    <div className={a.user}>
      <span className={a.userEmail} title={id.email}>
        {id.email}
      </span>
      <span className={a.pill}>{ROLE_LABEL[id.role]}</span>
      {canOpenSettings(id.role) && (
        <Link href="/settings" className={`pp-focus ${a.headerLink}`} aria-current={current === "settings" ? "page" : undefined}>
          Settings
        </Link>
      )}
      <SignOutButton />
    </div>
  );
}
