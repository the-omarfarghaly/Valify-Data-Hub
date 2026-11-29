"use client";

import { useEffect, useState } from "react";
import { MoonIcon } from "./icons";
import s from "./pulse.module.css";

type Theme = "light" | "dark";
const KEY = "pp-theme";

/** Light / dark toggle from the design. The first paint is set by THEME_SCRIPT in the layout. */
export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme | null>(null);

  useEffect(() => {
    setTheme(document.documentElement.dataset.theme === "dark" ? "dark" : "light");
  }, []);

  const toggle = () => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem(KEY, next);
    } catch {
      /* storage blocked: the choice lasts for this page only */
    }
    setTheme(next);
  };

  const dark = theme === "dark";
  return (
    <button className={`pp-btn ${s.themeBtn}`} type="button" aria-pressed={dark} onClick={toggle}>
      <MoonIcon className={s.icon16} />
      Dark mode
    </button>
  );
}

/** Runs before paint: saved choice first, else the system setting. */
export const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem("${KEY}");if(t!=="light"&&t!=="dark"){t=window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}document.documentElement.dataset.theme=t}catch(e){document.documentElement.dataset.theme="light"}})();`;
