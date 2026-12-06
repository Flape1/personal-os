"use client";

import { useId } from "react";
import ProjectMark from "@/components/ProjectMark";
import { PROJECT_ICONS } from "@/components/icons";
import type { Project } from "@/lib/data";
import { usePopover } from "./usePopover";

type Props = {
  project: Project;
  onChange: (icon: string | undefined) => void;
  ariaLabel?: string;
};

export default function IconPicker({ project, onChange, ariaLabel = "Icon" }: Props) {
  const dialogId = useId();
  const { open, openPopover, closePopover, wrapperRef, triggerRef, positionClass } = usePopover({
    estimatedHeight: 140,
    estimatedWidth: 200,
    align: "left",
  });
  const style = { color: project.color, filter: "var(--dot-filter)" };

  const pick = (icon: string | undefined) => {
    onChange(icon);
    closePopover(true);
  };

  return (
    <div ref={wrapperRef} className="relative inline-flex items-center">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => (open ? closePopover(false) : openPopover())}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? dialogId : undefined}
        aria-label={ariaLabel}
        className="flex h-6 w-6 items-center justify-center rounded-md transition hover:bg-subtle focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-line-strong"
      >
        <ProjectMark project={project} size="md" />
      </button>

      {open && (
        <div
          id={dialogId}
          role="dialog"
          aria-label="Choose project icon"
          className={`absolute z-50 w-max rounded-lg border border-line bg-surface p-2 shadow-lg ${positionClass}`}
        >
          <div className="grid grid-cols-6 gap-1">
            <button
              type="button"
              aria-label="No icon"
              aria-pressed={!project.icon}
              onClick={() => pick(undefined)}
              className={`flex h-7 w-7 items-center justify-center rounded-md transition hover:bg-subtle ${!project.icon ? "bg-subtle" : ""}`}
            >
              <span className="h-1.5 w-1.5 rounded-full" style={style} />
            </button>
            {Object.entries(PROJECT_ICONS).map(([key, Icon]) => (
              <button
                key={key}
                type="button"
                aria-label={key === "grad" ? "Graduation cap" : key[0].toUpperCase() + key.slice(1)}
                aria-pressed={project.icon === key}
                onClick={() => pick(key)}
                className={`flex h-7 w-7 items-center justify-center rounded-md transition hover:bg-subtle ${project.icon === key ? "bg-subtle" : ""}`}
              >
                <Icon size={16} style={style} aria-hidden />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
