"use client";

import { useId, useRef, useState } from "react";
import { usePopover } from "./usePopover";

export const PROJECT_SWATCHES = [
  { value: "#f59e0b", label: "Amber" },
  { value: "#fb923c", label: "Orange" },
  { value: "#34d399", label: "Emerald" },
  { value: "#2dd4bf", label: "Teal" },
  { value: "#38bdf8", label: "Sky" },
  { value: "#a78bfa", label: "Violet" },
  { value: "#fb7185", label: "Rose" },
  { value: "#94a3b8", label: "Slate" },
] as const;

type Props = {
  value: string;
  onChange: (color: string) => void;
  ariaLabel?: string;
};

export default function ColorSwatches({ value, onChange, ariaLabel = "Color" }: Props) {
  const dialogId = useId();
  const groupRef = useRef<HTMLDivElement>(null);
  const { open, openPopover, closePopover, wrapperRef, triggerRef, positionClass } = usePopover({
    estimatedHeight: 56,
    estimatedWidth: 216,
    align: "left",
  });
  const [focusedIdx, setFocusedIdx] = useState(0);

  const focusSwatch = (idx: number) => {
    requestAnimationFrame(() => {
      const btn = groupRef.current?.querySelectorAll<HTMLButtonElement>('[role="radio"]')[idx];
      btn?.focus();
    });
  };

  const handleOpen = () => {
    const matchIdx = PROJECT_SWATCHES.findIndex((s) => s.value.toLowerCase() === value.toLowerCase());
    const startIdx = matchIdx >= 0 ? matchIdx : 0;
    setFocusedIdx(startIdx);
    openPopover();
    focusSwatch(startIdx);
  };

  const toggle = () => {
    if (open) closePopover(false);
    else handleOpen();
  };

  const pick = (color: string) => {
    onChange(color);
    closePopover(true);
  };

  const handleKeyDown = (e: React.KeyboardEvent, idx: number) => {
    let next: number | null = null;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      next = (idx + 1) % PROJECT_SWATCHES.length;
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      next = (idx - 1 + PROJECT_SWATCHES.length) % PROJECT_SWATCHES.length;
    } else if (e.key === "Home") {
      next = 0;
    } else if (e.key === "End") {
      next = PROJECT_SWATCHES.length - 1;
    } else if (e.key === "Tab") {
      closePopover(false);
      return;
    }

    if (next !== null) {
      e.preventDefault();
      setFocusedIdx(next);
      focusSwatch(next);
    }
  };

  return (
    <div ref={wrapperRef} className="relative inline-flex items-center">
      <button
        ref={triggerRef}
        type="button"
        onClick={toggle}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? dialogId : undefined}
        aria-label={ariaLabel}
        className="flex h-6 w-6 items-center justify-center rounded-md transition hover:bg-subtle focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-line-strong"
      >
        <span
          className="h-3 w-3 rounded-full"
          style={{ background: value, filter: "var(--dot-filter)" }}
        />
      </button>

      {open && (
        <div
          id={dialogId}
          role="dialog"
          aria-label="Choose project color"
          className={`absolute z-50 w-max rounded-lg border border-line bg-surface p-2 shadow-lg ${positionClass}`}
        >
          <div ref={groupRef} role="radiogroup" aria-label="Color swatches" className="flex items-center gap-2">
            {PROJECT_SWATCHES.map((swatch, idx) => {
              const selected = swatch.value.toLowerCase() === value.toLowerCase();
              return (
                <button
                  key={swatch.value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  aria-label={swatch.label}
                  tabIndex={focusedIdx === idx ? 0 : -1}
                  onClick={() => pick(swatch.value)}
                  onFocus={() => setFocusedIdx(idx)}
                  onKeyDown={(e) => handleKeyDown(e, idx)}
                  className={`h-4 w-4 shrink-0 rounded-full transition hover:scale-110 focus-visible:outline-none ${
                    selected
                      ? "ring-2 ring-fg ring-offset-2 ring-offset-surface"
                      : "focus-visible:ring-2 focus-visible:ring-line-strong focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
                  }`}
                  style={{ background: swatch.value, filter: "var(--dot-filter)" }}
                />
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
