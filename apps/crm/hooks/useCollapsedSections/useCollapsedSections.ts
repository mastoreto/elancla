"use client";

import { useCallback, useEffect, useState } from "react";

const STORAGE_KEY = "crm.sidebar.collapsedSections";

/** The labels saved in storage; anything that is not a list of strings counts as none. */
export function parseCollapsedSections(raw: string | null): string[] {
  try {
    const value: unknown = JSON.parse(raw ?? "[]");
    return Array.isArray(value) ? value.filter((item) => typeof item === "string") : [];
  } catch {
    return [];
  }
}

interface CollapsedSections {
  isCollapsed: (label: string) => boolean;
  setCollapsed: (label: string, collapsed: boolean) => void;
}

/**
 * Which sidebar sections the person folded, remembered in localStorage between reloads.
 * `activeLabel` (the section of the current page) opens again whenever the person lands on it.
 */
export function useCollapsedSections(activeLabel: string | undefined): CollapsedSections {
  const [collapsed, setCollapsedList] = useState<string[]>([]);

  // Read after mount: the server render has no storage, so both start with every section open.
  useEffect(() => {
    setCollapsedList(parseCollapsedSections(window.localStorage.getItem(STORAGE_KEY)));
  }, []);

  const setCollapsed = useCallback((label: string, value: boolean) => {
    setCollapsedList((current) => {
      const next = value
        ? [...current.filter((item) => item !== label), label]
        : current.filter((item) => item !== label);
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  useEffect(() => {
    if (activeLabel) setCollapsed(activeLabel, false);
  }, [activeLabel, setCollapsed]);

  return { isCollapsed: (label) => collapsed.includes(label), setCollapsed };
}
