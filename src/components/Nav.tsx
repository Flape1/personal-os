"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useHydrated } from "@/lib/store";
import { Theme, useTheme } from "@/lib/theme";

const links = [
  { href: "/", label: "Today" },
  { href: "/tasks", label: "Tasks" },
  { href: "/notes", label: "Notes" },
  { href: "/learn", label: "Learn" },
  { href: "/review", label: "Review" },
];

const THEME_LABEL: Record<Theme, string> = {
  system: "System",
  dark: "Dark",
  light: "Light",
};

export default function Nav() {
  const path = usePathname();
  const hydrated = useHydrated();
  const [theme, cycleTheme] = useTheme();

  return (
    <nav className="flex items-center justify-between py-10">
      <span className="font-mono text-sm text-faint">os</span>
      <div className="flex items-center gap-5 text-sm sm:gap-6">
        {links.map((l) => {
          const active = l.href === "/" ? path === "/" : path.startsWith(l.href);
          return (
            <Link
              key={l.href}
              href={l.href}
              className={active ? "text-fg" : "text-muted transition hover:text-ink"}
            >
              {l.label}
            </Link>
          );
        })}
        <button
          type="button"
          onClick={cycleTheme}
          aria-label={hydrated ? `Theme: ${THEME_LABEL[theme]}` : "Toggle theme"}
          title={hydrated ? `Theme: ${THEME_LABEL[theme]}` : "Toggle theme"}
          className="min-w-11 text-right text-xs text-faint transition hover:text-ink"
        >
          {hydrated ? THEME_LABEL[theme] : ""}
        </button>
      </div>
    </nav>
  );
}
