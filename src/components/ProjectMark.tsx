import type { Project } from "@/lib/data";

/** A project's emoji if it has one, otherwise its color dot. */
export default function ProjectMark({ project, size = "sm" }: { project: Project; size?: "sm" | "md" }) {
  if (project.emoji) return <span className={size === "md" ? "text-base leading-none" : "text-xs leading-none"}>{project.emoji}</span>;
  return <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: project.color, filter: "var(--dot-filter)" }} />;
}
