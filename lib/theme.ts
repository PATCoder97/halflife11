export const THEME_STYLE_STORAGE_KEY = "halflife-theme-style";
export const DEFAULT_THEME_STYLE = "halflife";

export const THEME_OPTIONS = [
  { value: "halflife", label: "Half-Life" },
  { value: "paper-ink", label: "Giấy mực" },
] as const;

export type ThemeStyle = (typeof THEME_OPTIONS)[number]["value"];

export const THEME_COLORS: Record<ThemeStyle, string> = {
  halflife: "#080a08",
  "paper-ink": "#f0e5d1",
};

export function normalizeThemeStyle(value: string | null | undefined): ThemeStyle {
  return value === "paper-ink" ? "paper-ink" : DEFAULT_THEME_STYLE;
}

export function applyThemeStyle(style: ThemeStyle, doc: Document = document): void {
  const normalized = normalizeThemeStyle(style);
  doc.documentElement.dataset.style = normalized;
  doc.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEME_COLORS[normalized]);
}

export function readStoredThemeStyle(storage: Pick<Storage, "getItem"> | null = getSafeStorage()): ThemeStyle {
  if (!storage) return DEFAULT_THEME_STYLE;
  try {
    return normalizeThemeStyle(storage.getItem(THEME_STYLE_STORAGE_KEY));
  } catch {
    return DEFAULT_THEME_STYLE;
  }
}

export function persistThemeStyle(
  style: ThemeStyle,
  storage: Pick<Storage, "setItem"> | null = getSafeStorage(),
): void {
  if (!storage) return;
  try {
    storage.setItem(THEME_STYLE_STORAGE_KEY, normalizeThemeStyle(style));
  } catch {
    // Keep the current page usable when storage is restricted.
  }
}

function getSafeStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export const THEME_INIT_SCRIPT = `(() => {
  const key = ${JSON.stringify(THEME_STYLE_STORAGE_KEY)};
  const colors = ${JSON.stringify(THEME_COLORS)};
  let style = ${JSON.stringify(DEFAULT_THEME_STYLE)};
  try {
    if (localStorage.getItem(key) === "paper-ink") style = "paper-ink";
  } catch {}
  document.documentElement.dataset.style = style;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", colors[style]);
})();`;
