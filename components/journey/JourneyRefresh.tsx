import { getIdentity } from "@/lib/auth/guard";
import { canRefresh } from "@/lib/auth/rules";
import { JourneyRefreshClient } from "./JourneyRefreshClient";

/** Admins and super admins only, like Service Performance's refresh. The action checks again. */
export async function JourneyRefresh() {
  const id = await getIdentity();
  if (id.state !== "ok" || !canRefresh(id.role)) return null;
  return <JourneyRefreshClient />;
}
