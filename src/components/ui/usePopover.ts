"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type Options = {
  estimatedHeight?: number;
  estimatedWidth?: number;
  align?: "left" | "right" | "auto";
};

export function usePopover({ estimatedHeight = 280, estimatedWidth = 240, align = "auto" }: Options = {}) {
  const [open, setOpen] = useState(false);
  const [flipUp, setFlipUp] = useState(false);
  const [alignRight, setAlignRight] = useState(align === "right");
  const wrapperRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const measurePlacement = useCallback(() => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    setFlipUp(spaceBelow < estimatedHeight && spaceAbove > spaceBelow);
    if (align === "right") {
      setAlignRight(true);
    } else if (align === "left") {
      setAlignRight(false);
    } else {
      const spaceRight = window.innerWidth - rect.left;
      setAlignRight(spaceRight < estimatedWidth && rect.right >= estimatedWidth);
    }
  }, [align, estimatedHeight, estimatedWidth]);

  const openPopover = useCallback(() => {
    measurePlacement();
    setOpen(true);
  }, [measurePlacement]);

  const closePopover = useCallback((restoreFocus = false) => {
    setOpen(false);
    if (restoreFocus) {
      requestAnimationFrame(() => triggerRef.current?.focus());
    }
  }, []);

  const togglePopover = useCallback(() => {
    if (open) {
      closePopover(false);
    } else {
      openPopover();
    }
  }, [open, openPopover, closePopover]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!wrapperRef.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        closePopover(true);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, closePopover]);

  const positionClass = `${flipUp ? "bottom-full mb-1.5" : "top-full mt-1.5"} ${
    alignRight ? "right-0" : "left-0"
  }`;

  return {
    open,
    setOpen,
    openPopover,
    closePopover,
    togglePopover,
    wrapperRef,
    triggerRef,
    positionClass,
  };
}
