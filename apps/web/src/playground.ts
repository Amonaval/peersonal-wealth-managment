export const isPlayground = typeof window !== "undefined"
  && new URLSearchParams(window.location.search).get("playground") === "1";

export const playgroundUrl = "?playground=1";
export const playgroundOverviewUrl = "?playground=1&view=overview";
export const playgroundStartsAtHome = isPlayground
  && new URLSearchParams(window.location.search).get("view") === "overview";
export const personalUrl = "?";
export const personalWelcomeUrl = "?view=welcome";
export const exampleMonth = "2026-11";
export const exampleDate = "2026-12-11";

export function workspacePreference(key: string) {
  return isPlayground ? key + ".playground" : key;
}
