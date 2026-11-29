import { redirect } from "next/navigation";

// Pulse (page 1) is not built yet, so the home page opens Service Performance.
export default function Home() {
  redirect("/service-performance");
}
