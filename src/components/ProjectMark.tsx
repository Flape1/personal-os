import type { Project } from "@/lib/data";
import { PROJECT_ICONS } from "@/components/icons";

/** A project's icon if it has one, otherwise its color dot. */
export default function ProjectMark({ project, size = "sm" }: { project: Project; size?: "sm" | "md" }) {
  const Icon = project.icon ? PROJECT_ICONS[project.icon] : undefined;
  const style = { color: project.color, filter: "var(--dot-filter)" };
  if (Icon) return <Icon size={size === "md" ? 16 : 12} className="shrink-0" style={style} aria-hidden />;
  return <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={style} />;
}
