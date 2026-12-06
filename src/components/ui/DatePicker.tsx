"use client";

import { useId, useRef, useState } from "react";
import { daysUntil, todayKey } from "@/lib/date";
import { usePopover } from "./usePopover";

type Props = {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  className?: string;
  align?: "left" | "right" | "auto";
};

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

function parseKey(key: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return null;
  const [y, m, d] = key.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) return null;
  return dt;
}

function addDays(d: Date, n: number): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
}

function formatTrigger(value: string, placeholder: string): string {
  const dt = parseKey(value);
  if (!dt) return placeholder;
  const diff = daysUntil(value);
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  if (diff === -1) return "Yesterday";
  const sameYear = dt.getFullYear() === new Date().getFullYear();
  return dt.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    ...(sameYear ? {} : { year: "numeric" }),
  });
}

export default function DatePicker({
  value,
  onChange,
  placeholder = "Due",
  ariaLabel,
  className = "",
  align = "auto",
}: Props) {
  const dialogId = useId();
  const gridRef = useRef<HTMLDivElement>(null);
  const { open, openPopover, closePopover, wrapperRef, triggerRef, positionClass } = usePopover({
    estimatedHeight: 300,
    estimatedWidth: 256,
    align,
  });

  const [view, setView] = useState<{ year: number; month: number }>(() => {
    const base = parseKey(value) ?? new Date();
    return { year: base.getFullYear(), month: base.getMonth() };
  });
  const [focusedKey, setFocusedKey] = useState<string>(() => value || todayKey());

  const focusDayButton = (key: string) => {
    requestAnimationFrame(() => {
      const btn = gridRef.current?.querySelector<HTMLButtonElement>(`[data-date="${key}"]`);
      btn?.focus();
    });
  };

  const handleOpen = () => {
    const base = parseKey(value) ?? new Date();
    const initialKey = parseKey(value) ? value : todayKey();
    setView({ year: base.getFullYear(), month: base.getMonth() });
    setFocusedKey(initialKey);
    openPopover();
    focusDayButton(initialKey);
  };

  const toggle = () => {
    if (open) closePopover(false);
    else handleOpen();
  };

  const selectDate = (key: string) => {
    onChange(key);
    closePopover(true);
  };

  const shiftMonth = (delta: number) => {
    const next = new Date(view.year, view.month + delta, 1);
    setView({ year: next.getFullYear(), month: next.getMonth() });
    const currentFocus = parseKey(focusedKey) ?? new Date();
    const daysInNext = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate();
    const clamped = new Date(next.getFullYear(), next.getMonth(), Math.min(currentFocus.getDate(), daysInNext));
    setFocusedKey(todayKey(clamped));
  };

  const moveFocus = (nextDate: Date) => {
    const nextKey = todayKey(nextDate);
    setFocusedKey(nextKey);
    if (nextDate.getFullYear() !== view.year || nextDate.getMonth() !== view.month) {
      setView({ year: nextDate.getFullYear(), month: nextDate.getMonth() });
    }
    focusDayButton(nextKey);
  };

  const handleGridKeyDown = (e: React.KeyboardEvent, cellKey: string) => {
    const current = parseKey(cellKey) ?? new Date();
    let next: Date | null = null;

    switch (e.key) {
      case "ArrowLeft":
        next = addDays(current, -1);
        break;
      case "ArrowRight":
        next = addDays(current, 1);
        break;
      case "ArrowUp":
        next = addDays(current, -7);
        break;
      case "ArrowDown":
        next = addDays(current, 7);
        break;
      case "PageUp":
        next = new Date(current.getFullYear(), current.getMonth() - 1, current.getDate());
        break;
      case "PageDown":
        next = new Date(current.getFullYear(), current.getMonth() + 1, current.getDate());
        break;
      case "Home":
        next = addDays(current, -((current.getDay() + 6) % 7));
        break;
      case "End":
        next = addDays(current, 6 - ((current.getDay() + 6) % 7));
        break;
      case "Enter":
      case " ":
        e.preventDefault();
        selectDate(cellKey);
        return;
      case "Tab":
        closePopover(false);
        return;
      default:
        return;
    }

    if (next) {
      e.preventDefault();
      moveFocus(next);
    }
  };

  const today = todayKey();
  const tomorrow = todayKey(addDays(new Date(), 1));
  const nextWeek = todayKey(addDays(new Date(), 7));

  const firstOfMonth = new Date(view.year, view.month, 1);
  const startOffset = (firstOfMonth.getDay() + 6) % 7;
  const gridStart = addDays(firstOfMonth, -startOffset);
  const cells = Array.from({ length: 42 }, (_, i) => {
    const dt = addDays(gridStart, i);
    return {
      key: todayKey(dt),
      day: dt.getDate(),
      inMonth: dt.getMonth() === view.month && dt.getFullYear() === view.year,
    };
  });

  const monthLabel = firstOfMonth.toLocaleDateString(undefined, { month: "long", year: "numeric" });
  const triggerText = formatTrigger(value, placeholder);

  return (
    <div ref={wrapperRef} className="relative inline-block">
      <button
        ref={triggerRef}
        type="button"
        onClick={toggle}
        onKeyDown={(e) => {
          if (!open && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
            e.preventDefault();
            handleOpen();
          }
        }}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? dialogId : undefined}
        aria-label={ariaLabel ?? (value ? `${placeholder}: ${triggerText}` : placeholder)}
        className={`rounded-sm text-sm transition focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-line-strong ${
          value ? "text-accent hover:text-fg" : "text-faint hover:text-ink"
        } ${className}`}
      >
        {triggerText}
      </button>

      {open && (
        <div
          id={dialogId}
          role="dialog"
          aria-label="Choose date"
          className={`absolute z-50 w-64 rounded-lg border border-line bg-surface p-3 text-xs shadow-lg ${positionClass}`}
        >
          <div className="mb-2.5 flex items-center justify-between gap-1 border-b border-line pb-2">
            <button
              type="button"
              onClick={() => selectDate(today)}
              className={`rounded-md px-1.5 py-1 transition hover:bg-subtle hover:text-fg ${
                value === today ? "bg-subtle text-fg" : "text-muted"
              }`}
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => selectDate(tomorrow)}
              className={`rounded-md px-1.5 py-1 transition hover:bg-subtle hover:text-fg ${
                value === tomorrow ? "bg-subtle text-fg" : "text-muted"
              }`}
            >
              Tomorrow
            </button>
            <button
              type="button"
              onClick={() => selectDate(nextWeek)}
              className={`rounded-md px-1.5 py-1 transition hover:bg-subtle hover:text-fg ${
                value === nextWeek ? "bg-subtle text-fg" : "text-muted"
              }`}
            >
              Next week
            </button>
            <button
              type="button"
              disabled={!value}
              onClick={() => selectDate("")}
              className="rounded-md px-1.5 py-1 text-faint transition hover:bg-subtle hover:text-danger disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-faint"
            >
              Clear
            </button>
          </div>

          <div className="mb-2 flex items-center justify-between px-0.5">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              aria-label="Previous month"
              className="flex h-6 w-6 items-center justify-center rounded-md text-muted transition hover:bg-subtle hover:text-fg focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-line-strong"
            >
              ‹
            </button>
            <span className="font-medium text-fg">{monthLabel}</span>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              aria-label="Next month"
              className="flex h-6 w-6 items-center justify-center rounded-md text-muted transition hover:bg-subtle hover:text-fg focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-line-strong"
            >
              ›
            </button>
          </div>

          <div role="grid" aria-label={monthLabel} ref={gridRef}>
            <div role="row" className="mb-1 grid grid-cols-7 text-center text-[11px] text-faint">
              {WEEKDAYS.map((w) => (
                <span key={w} role="columnheader" className="py-0.5">
                  {w}
                </span>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-0.5">
              {cells.map((cell) => {
                const isSelected = value === cell.key;
                const isToday = today === cell.key;
                const isFocused = focusedKey === cell.key;
                return (
                  <button
                    key={cell.key}
                    type="button"
                    role="gridcell"
                    data-date={cell.key}
                    tabIndex={isFocused ? 0 : -1}
                    aria-selected={isSelected}
                    aria-current={isToday ? "date" : undefined}
                    onClick={() => selectDate(cell.key)}
                    onFocus={() => setFocusedKey(cell.key)}
                    onKeyDown={(e) => handleGridKeyDown(e, cell.key)}
                    className={`flex h-7 w-full items-center justify-center rounded-md text-xs tabular-nums transition focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-line-strong ${
                      isSelected
                        ? "bg-fg font-medium text-bg"
                        : isToday
                          ? "text-fg ring-1 ring-line-strong hover:bg-subtle"
                          : cell.inMonth
                            ? "text-ink hover:bg-subtle hover:text-fg"
                            : "text-faint hover:bg-subtle hover:text-ink"
                    }`}
                  >
                    {cell.day}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
