"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { usePopover } from "./usePopover";

export type SelectOption<T extends string = string> = {
  value: T;
  label: string;
  leading?: React.ReactNode;
  tag?: string;
};

type Props<T extends string = string> = {
  value: T;
  onChange: (value: T) => void;
  options: SelectOption<T>[];
  placeholder?: string;
  ariaLabel?: string;
  className?: string;
  menuClassName?: string;
  align?: "left" | "right" | "auto";
};

export default function Select<T extends string = string>({
  value,
  onChange,
  options,
  placeholder = "Select…",
  ariaLabel,
  className = "",
  menuClassName = "",
  align = "auto",
}: Props<T>) {
  const listboxId = useId();
  const listRef = useRef<HTMLDivElement>(null);
  const filterRef = useRef<HTMLInputElement>(null);
  const typeBufferRef = useRef("");
  const typeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const hasFilter = options.length > 12;
  const { open, openPopover, closePopover, wrapperRef, triggerRef, positionClass } = usePopover({
    estimatedHeight: hasFilter ? 300 : Math.min(260, options.length * 34 + 16),
    estimatedWidth: 240,
    align,
  });

  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (o) =>
        o.label.toLowerCase().includes(q) ||
        o.value.toLowerCase().includes(q) ||
        (o.tag && o.tag.toLowerCase().includes(q)),
    );
  }, [options, query]);

  const selectedOption = options.find((o) => o.value === value);

  const scrollOptionIntoView = (index: number) => {
    requestAnimationFrame(() => {
      const el = listRef.current?.querySelector<HTMLElement>(`[data-index="${index}"]`);
      el?.scrollIntoView({ block: "nearest" });
    });
  };

  const handleOpen = () => {
    setQuery("");
    const idx = Math.max(
      0,
      options.findIndex((o) => o.value === value),
    );
    setActiveIndex(idx);
    openPopover();
    requestAnimationFrame(() => {
      if (hasFilter) filterRef.current?.focus();
      else listRef.current?.focus();
      scrollOptionIntoView(idx);
    });
  };

  const toggle = () => {
    if (open) closePopover(false);
    else handleOpen();
  };

  const commit = (opt: SelectOption<T> | undefined) => {
    if (!opt) return;
    onChange(opt.value);
    closePopover(true);
  };

  useEffect(() => {
    return () => {
      if (typeTimerRef.current) clearTimeout(typeTimerRef.current);
    };
  }, []);

  const moveActive = (next: number) => {
    if (filtered.length === 0) return;
    const wrapped = (next + filtered.length) % filtered.length;
    setActiveIndex(wrapped);
    scrollOptionIntoView(wrapped);
  };

  const handleTypeAhead = (ch: string) => {
    if (typeTimerRef.current) clearTimeout(typeTimerRef.current);
    const prev = typeBufferRef.current;
    const nextBuf = prev + ch.toLowerCase();
    typeBufferRef.current = nextBuf;
    typeTimerRef.current = setTimeout(() => {
      typeBufferRef.current = "";
    }, 500);

    // Cycle when repeating the same single character
    if (nextBuf.length > 1 && nextBuf.split("").every((c) => c === nextBuf[0])) {
      const c = nextBuf[0];
      const matches = filtered
        .map((o, i) => ({ o, i }))
        .filter(({ o }) => o.label.toLowerCase().startsWith(c));
      if (matches.length > 0) {
        const nextMatch = matches.find(({ i }) => i > activeIndex) ?? matches[0];
        setActiveIndex(nextMatch.i);
        scrollOptionIntoView(nextMatch.i);
        return;
      }
    }

    const matchIdx = filtered.findIndex((o) => o.label.toLowerCase().startsWith(nextBuf));
    if (matchIdx >= 0) {
      setActiveIndex(matchIdx);
      scrollOptionIntoView(matchIdx);
    }
  };

  const handleMenuKeyDown = (e: React.KeyboardEvent) => {
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        moveActive(activeIndex + 1);
        break;
      case "ArrowUp":
        e.preventDefault();
        moveActive(activeIndex - 1);
        break;
      case "Home":
        e.preventDefault();
        if (filtered.length > 0) {
          setActiveIndex(0);
          scrollOptionIntoView(0);
        }
        break;
      case "End":
        e.preventDefault();
        if (filtered.length > 0) {
          setActiveIndex(filtered.length - 1);
          scrollOptionIntoView(filtered.length - 1);
        }
        break;
      case "Enter":
        e.preventDefault();
        commit(filtered[activeIndex]);
        break;
      case " ":
        if (!hasFilter) {
          e.preventDefault();
          commit(filtered[activeIndex]);
        }
        break;
      case "Tab":
        closePopover(false);
        break;
      default:
        if (!hasFilter && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
          e.preventDefault();
          handleTypeAhead(e.key);
        }
        break;
    }
  };

  const activeId = filtered[activeIndex] ? `${listboxId}-opt-${activeIndex}` : undefined;

  return (
    <div ref={wrapperRef} className={`relative inline-block max-w-full ${className.includes("w-full") ? "w-full" : ""} ${className.includes("flex-1") ? "min-w-0 flex-1" : ""}`}>
      <button
        ref={triggerRef}
        type="button"
        onClick={toggle}
        onKeyDown={(e) => {
          if (!open && (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Enter" || e.key === " ")) {
            e.preventDefault();
            handleOpen();
          }
        }}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        aria-label={ariaLabel}
        className={`flex min-w-0 items-center gap-1.5 rounded-sm text-left text-sm text-accent transition hover:text-fg focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-line-strong ${className}`}
      >
        {selectedOption?.leading && <span className="flex shrink-0 items-center">{selectedOption.leading}</span>}
        <span className="truncate">{selectedOption ? selectedOption.label : placeholder}</span>
        {selectedOption?.tag && (
          <span className="shrink-0 rounded border border-line px-1.5 py-0.5 text-[10px] leading-none text-muted">
            {selectedOption.tag}
          </span>
        )}
        <svg
          viewBox="0 0 12 12"
          fill="none"
          aria-hidden="true"
          className={`h-3 w-3 shrink-0 text-faint transition-transform ${open ? "rotate-180" : ""}`}
        >
          <path d="M3 4.5L6 7.5L9 4.5" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open && (
        <div
          role={hasFilter ? "dialog" : undefined}
          aria-label={hasFilter ? ariaLabel ?? "Options" : undefined}
          className={`absolute z-50 min-w-44 w-max max-w-[min(24rem,calc(100vw-2rem))] rounded-lg border border-line bg-surface p-1 text-sm shadow-lg ${positionClass} ${menuClassName}`}
        >
          {hasFilter && (
            <div className="mb-1 border-b border-line px-1.5 pb-1.5 pt-0.5">
              <input
                ref={filterRef}
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActiveIndex(0);
                }}
                onKeyDown={handleMenuKeyDown}
                placeholder="Filter…"
                aria-label="Filter options"
                role="combobox"
                aria-autocomplete="list"
                aria-expanded="true"
                aria-controls={listboxId}
                aria-activedescendant={activeId}
                className="w-full bg-transparent py-1 text-xs text-fg outline-none placeholder:text-faint"
              />
            </div>
          )}

          <div
            ref={listRef}
            id={listboxId}
            role="listbox"
            aria-label={ariaLabel}
            tabIndex={hasFilter ? undefined : -1}
            aria-activedescendant={hasFilter ? undefined : activeId}
            onKeyDown={hasFilter ? undefined : handleMenuKeyDown}
            className="max-h-60 overflow-y-auto outline-none"
          >
            {filtered.length === 0 ? (
              <p className="px-2.5 py-2 text-xs text-faint">No matches</p>
            ) : (
              filtered.map((opt, idx) => {
                const isSelected = opt.value === value;
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={opt.value || "__empty__"}
                    id={`${listboxId}-opt-${idx}`}
                    type="button"
                    role="option"
                    data-index={idx}
                    tabIndex={-1}
                    aria-selected={isSelected}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => commit(opt)}
                    className={`flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-sm transition ${
                      isActive ? "bg-subtle text-fg" : "text-ink hover:bg-subtle hover:text-fg"
                    }`}
                  >
                    {opt.leading && <span className="flex shrink-0 items-center">{opt.leading}</span>}
                    <span className="min-w-0 flex-1 truncate">{opt.label}</span>
                    {opt.tag && (
                      <span className="shrink-0 rounded border border-line px-1.5 py-0.5 text-[10px] leading-none text-muted">
                        {opt.tag}
                      </span>
                    )}
                    {isSelected && (
                      <svg viewBox="0 0 12 12" fill="none" aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-fg">
                        <path
                          d="M2.5 6.2L4.8 8.5L9.5 3.8"
                          stroke="currentColor"
                          strokeWidth="1.4"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
