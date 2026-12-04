import { STORAGE_KEY } from "@/lib/constants"
import type { ThemePreference } from "@/types/domain"

export type ResolvedTheme = "light" | "dark"

export const THEME_COLORS: Record<ResolvedTheme, string> = {
  light: "#F5F7FB",
  dark: "#0B1020",
}

export function resolveTheme(
  preference: ThemePreference,
  systemPrefersDark: boolean,
): ResolvedTheme {
  if (preference === "system") {
    return systemPrefersDark ? "dark" : "light"
  }

  return preference
}

/**
 * Reads the persisted Zustand payload before React paints. Keep this script
 * dependency-free and defensive: storage may be blocked or contain old data.
 */
export const themeInitScript = `(function(){try{var raw=window.localStorage.getItem("${STORAGE_KEY}");var preference="system";if(raw){var parsed=JSON.parse(raw);var saved=parsed&&parsed.state&&parsed.state.preferences?parsed.state.preferences.theme:null;if(saved==="light"||saved==="dark"||saved==="system"){preference=saved;}}var dark=preference==="dark"||(preference==="system"&&window.matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",dark);document.documentElement.style.colorScheme=dark?"dark":"light";}catch(error){var dark=false;try{dark=window.matchMedia("(prefers-color-scheme: dark)").matches;}catch(matchError){}document.documentElement.classList.toggle("dark",dark);document.documentElement.style.colorScheme=dark?"dark":"light";}})();`
