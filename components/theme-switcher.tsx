"use client";

import { useSyncExternalStore } from "react";

import {
  applyThemeStyle,
  DEFAULT_THEME_STYLE,
  normalizeThemeStyle,
  persistThemeStyle,
  THEME_OPTIONS,
  THEME_STYLE_STORAGE_KEY,
  type ThemeStyle,
} from "@/lib/theme";
import { cn } from "@/lib/utils";

const THEME_CHANGE_EVENT = "halflife-theme-change";

function getClientThemeStyle(): ThemeStyle {
  if (typeof document === "undefined") return DEFAULT_THEME_STYLE;
  return normalizeThemeStyle(document.documentElement.dataset.style);
}

function getServerThemeStyle(): ThemeStyle {
  return DEFAULT_THEME_STYLE;
}

function subscribeThemeStyle(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};

  const handleStorage = (event: StorageEvent) => {
    if (event.key !== THEME_STYLE_STORAGE_KEY && event.key !== null) return;
    applyThemeStyle(normalizeThemeStyle(event.newValue));
    onStoreChange();
  };

  window.addEventListener("storage", handleStorage);
  window.addEventListener(THEME_CHANGE_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(THEME_CHANGE_EVENT, onStoreChange);
  };
}

export function ThemeSwitcher({ className }: { className?: string }) {
  const style = useSyncExternalStore(
    subscribeThemeStyle,
    getClientThemeStyle,
    getServerThemeStyle,
  );

  function selectStyle(next: ThemeStyle) {
    applyThemeStyle(next);
    persistThemeStyle(next);
    window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
  }

  return (
    <fieldset
      className={cn("theme-switcher hud-corners", className)}
      data-theme-switcher
      data-active-style={style}
    >
      <legend className="sr-only">Giao diện</legend>
      <span className="theme-thumb" aria-hidden="true" />
      {THEME_OPTIONS.map(({ value, label }) => (
        <label key={value} className="theme-switcher__option">
          <input
            type="radio"
            name="appearance-style"
            value={value}
            checked={style === value}
            onChange={() => selectStyle(value)}
          />
          <span>{label}</span>
        </label>
      ))}
    </fieldset>
  );
}
