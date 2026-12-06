"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/", label: "Today" },
  { href: "/tasks", label: "Tasks" },
  { href: "/notes", label: "Notes" },
  { href: "/learn", label: "Learn" },
  { href: "/review", label: "Review" },
];

export default function Nav() {
  const path = usePathname();
  return (
    <nav className="flex items-center justify-between py-10">
      <span className="font-mono text-sm text-neutral-600">os</span>
      <div className="flex gap-6 text-sm">
        {links.map((l) => {
          const active = l.href === "/" ? path === "/" : path.startsWith(l.href);
          return (
            <Link
              key={l.href}
              href={l.href}
              className={active ? "text-neutral-100" : "text-neutral-500 transition hover:text-neutral-300"}
            >
              {l.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
