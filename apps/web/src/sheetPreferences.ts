/** Device-only presentation settings; no amounts, drafts or profile selection. */
export type SheetDetail = "category" | "accounts";
export type SheetOrientation = "months" | "assets";
export type SheetPreferences = {
  detail: SheetDetail;
  orientation: SheetOrientation;
  columns: Record<SheetDetail, string[] | null>;
  showExtra: boolean;
};

export function defaultSheetPreferences(): SheetPreferences {
  return { detail: "category", orientation: "months", columns: { category: null, accounts: null }, showExtra: false };
}

function validColumns(value: unknown, detail: SheetDetail): string[] | null {
  if (!Array.isArray(value)) return null;
  const prefix = detail === "category" ? /^(category:)/ : /^(asset:|liability:)/;
  return [...new Set(value.filter((key): key is string => typeof key === "string" && key.length <= 256 && prefix.test(key) && key !== "liability:captured-total"))].slice(0, 2000);
}
export function parseSheetPreferences(raw: string | null): SheetPreferences {
  const fallback = defaultSheetPreferences();
  try {
    const value = JSON.parse(raw ?? "null");
    if (!value || typeof value !== "object") return fallback;
    return {
      detail: value.detail === "accounts" ? "accounts" : "category",
      orientation: value.orientation === "assets" ? "assets" : "months",
      columns: { category: validColumns(value.columns?.category, "category"), accounts: validColumns(value.columns?.accounts, "accounts") },
      showExtra: value.showExtra === true,
    };
  } catch { return fallback; }
}
export function loadSheetPreferences(key: string): SheetPreferences {
  try { return parseSheetPreferences(localStorage.getItem(key)); } catch { return defaultSheetPreferences(); }
}
export function persistSheetPreferences(key: string, prefs: SheetPreferences) {
  try { localStorage.setItem(key, JSON.stringify(prefs)); } catch { /* Storage may be unavailable; the current session remains usable. */ }
}
