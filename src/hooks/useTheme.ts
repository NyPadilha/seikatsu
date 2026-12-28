import { useSyncExternalStore } from "react";
import { getTheme, subscribeTheme, type Theme } from "../services/theme";

/** the current theme; re-renders when it changes */
export const useTheme = (): Theme => useSyncExternalStore(subscribeTheme, getTheme);
