import { UserMenu } from "@/components/auth/UserMenu";
import { PulseHeaderBase, type PulseHeaderProps } from "./PulseHeaderBase";

/** Header for server pages: the frame plus who is signed in, Settings (admins) and Sign out. */
export function PulseHeader(props: Omit<PulseHeaderProps, "userMenu">) {
  return <PulseHeaderBase {...props} userMenu={<UserMenu current={props.current} />} />;
}
