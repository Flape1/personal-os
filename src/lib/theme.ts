"use client";

import { useCallback, useLayoutEffect, useSyncExternalStore } from "react";
import { EVENT } from "./store";

export type Theme = "system" | "dark" | "light";
export type ResolvedTheme = "dark" | "light";

export const THEME_KEY = "os.theme";
const ORDER: Theme[] = ["dark", "light", "system"];
const MEDIA = "(prefers-color-scheme: light)";

function readTheme(): Theme {
  try {
    const v = localStorage.getItem(THEME_KEY);
    return v === "light" || v === "dark" || v === "system" ? v : "dark";
  } catch {
    return "dark";
  }
}

function resolveTheme(theme: Theme): ResolvedTheme {
  if (theme === "light" || theme === "dark") return theme;
  if (typeof window !== "undefined" && window.matchMedia(MEDIA).matches) return "light";
  return "dark";
}

function applyTheme(theme: Theme) {
  document.documentElement.setAttribute("data-theme", resolveTheme(theme));
}

function subscribe(cb: () => void) {
  const mql = window.matchMedia(MEDIA);
  const onMedia = () => {
    applyTheme(readTheme());
    cb();
  };
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === THEME_KEY) {
      applyTheme(readTheme());
      cb();
    }
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(EVENT, cb);
  mql.addEventListener("change", onMedia);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(EVENT, cb);
    mql.removeEventListener("change", onMedia);
  };
}

/** Persistent System / Dark / Light preference synced to `<html data-theme>`. */
export function useTheme() {
  const theme = useSyncExternalStore(subscribe, readTheme, () => "dark" as Theme);

  // Re-apply after React Strict Mode remounts in dev or when stored preference changes.
  useLayoutEffect(() => {
    applyTheme(theme);
  }, [theme]);

  const cycle = useCallback(() => {
    const current = readTheme();
    const next = ORDER[(ORDER.indexOf(current) + 1) % ORDER.length];
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // ignore storage errors
    }
    applyTheme(next);
    window.dispatchEvent(new Event(EVENT));
  }, []);

  return [theme, cycle] as const;
}
