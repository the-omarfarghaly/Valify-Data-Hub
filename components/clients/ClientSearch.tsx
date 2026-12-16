"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { SearchIcon } from "@/components/pulse/icons";
import { replaceSearch } from "./useClientsNav";
import c from "./clients.module.css";

/** Event the client list listens to: open the only matching client. */
export const OPEN_SINGLE_EVENT = "clients:open-single";

/**
 * Search box. Filters the list as you type (kept in ?q=). "/" anywhere focuses it; Enter opens the
 * client when exactly one matches; Escape clears it.
 */
export function ClientSearch() {
  const params = useSearchParams();
  const urlQ = params.get("q") ?? "";
  // The box keeps its own text: the URL updates a moment after each key, so reading the box from
  // the URL would drop letters. It only takes a URL value it did not write (for example a reset).
  const [value, setValue] = useState(urlQ);
  const written = useRef(urlQ);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (urlQ !== written.current) {
      written.current = urlQ;
      setValue(urlQ);
    }
  }, [urlQ]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement;
      if (t.closest("input, textarea, select, [contenteditable='true']")) return;
      e.preventDefault();
      input.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const set = (q: string) => {
    setValue(q);
    written.current = q;
    const next = new URLSearchParams(window.location.search);
    if (q) next.set("q", q);
    else next.delete("q");
    replaceSearch(next.toString());
  };

  return (
    <div className={c.search} role="search">
      <SearchIcon className={c.searchIcon} />
      <label htmlFor="clients-search" className="pp-sr-only">
        Search clients
      </label>
      <input
        ref={input}
        id="clients-search"
        data-testid="client-search"
        type="search"
        className={`pp-focus ${c.searchInput}`}
        placeholder="Search clients (press /)"
        autoComplete="off"
        value={value}
        onChange={(e) => set(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") window.dispatchEvent(new Event(OPEN_SINGLE_EVENT));
          if (e.key === "Escape") set("");
        }}
      />
    </div>
  );
}
