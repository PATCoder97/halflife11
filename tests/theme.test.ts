import { describe, expect, it, vi } from "vitest";

import {
  applyThemeStyle,
  DEFAULT_THEME_STYLE,
  normalizeThemeStyle,
  persistThemeStyle,
  readStoredThemeStyle,
  THEME_COLORS,
  THEME_INIT_SCRIPT,
  THEME_OPTIONS,
  THEME_STYLE_STORAGE_KEY,
} from "../lib/theme";

describe("theme preferences", () => {
  it("exposes only Half-Life and Giấy mực styles", () => {
    expect(THEME_OPTIONS).toEqual([
      { value: "halflife", label: "Half-Life" },
      { value: "paper-ink", label: "Giấy mực" },
    ]);
    expect(DEFAULT_THEME_STYLE).toBe("halflife");
  });

  it("normalizes unknown or empty theme values to the default Half-Life theme", () => {
    expect(normalizeThemeStyle("paper-ink")).toBe("paper-ink");
    expect(normalizeThemeStyle("halflife")).toBe("halflife");
    expect(normalizeThemeStyle("liquid")).toBe("halflife");
    expect(normalizeThemeStyle("")).toBe("halflife");
    expect(normalizeThemeStyle(null)).toBe("halflife");
    expect(normalizeThemeStyle(undefined)).toBe("halflife");
  });

  it("reads and persists theme preference safely even when storage throws", () => {
    const data = new Map<string, string>();
    const memoryStorage = {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => {
        data.set(key, value);
      },
    };

    expect(readStoredThemeStyle(memoryStorage)).toBe("halflife");
    persistThemeStyle("paper-ink", memoryStorage);
    expect(data.get(THEME_STYLE_STORAGE_KEY)).toBe("paper-ink");
    expect(readStoredThemeStyle(memoryStorage)).toBe("paper-ink");

    const blockedStorage = {
      getItem: () => {
        throw new Error("SecurityError");
      },
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
    };
    expect(readStoredThemeStyle(blockedStorage)).toBe("halflife");
    expect(() => persistThemeStyle("paper-ink", blockedStorage)).not.toThrow();
  });

  it("updates dataset.style and theme-color meta tag on apply", () => {
    const setAttribute = vi.fn();
    const fakeDocument = {
      documentElement: { dataset: {} as DOMStringMap },
      querySelector: vi.fn(() => ({ setAttribute })),
    } as unknown as Document;

    applyThemeStyle("paper-ink", fakeDocument);
    expect(fakeDocument.documentElement.dataset.style).toBe("paper-ink");
    expect(setAttribute).toHaveBeenCalledWith("content", THEME_COLORS["paper-ink"]);

    applyThemeStyle("halflife", fakeDocument);
    expect(fakeDocument.documentElement.dataset.style).toBe("halflife");
    expect(setAttribute).toHaveBeenLastCalledWith("content", THEME_COLORS.halflife);
  });

  it("builds a self-contained init script referencing the storage key and colors", () => {
    expect(THEME_INIT_SCRIPT).toContain(THEME_STYLE_STORAGE_KEY);
    expect(THEME_INIT_SCRIPT).toContain(THEME_COLORS.halflife);
    expect(THEME_INIT_SCRIPT).toContain(THEME_COLORS["paper-ink"]);
  });
});
