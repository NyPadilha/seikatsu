import { useSyncExternalStore } from "react";

export type ThemeName = "orthodox" | "psychedelic";

const STORAGE_KEY = "app-theme";
const listeners = new Set<() => void>();

const readStored = (): ThemeName => {
	try {
		return localStorage.getItem(STORAGE_KEY) === "psychedelic"
			? "psychedelic"
			: "orthodox";
	} catch {
		return "orthodox";
	}
};

let current: ThemeName = readStored();
document.documentElement.dataset.theme = current;

export const setTheme = (next: ThemeName) => {
	if (next === current) return;
	current = next;
	document.documentElement.dataset.theme = next;
	try {
		localStorage.setItem(STORAGE_KEY, next);
	} catch {
		// theme still applies for this session
	}
	for (const fn of listeners) fn();
};

const subscribe = (fn: () => void) => {
	listeners.add(fn);
	return () => {
		listeners.delete(fn);
	};
};

export const useTheme = (): ThemeName =>
	useSyncExternalStore(subscribe, () => current);
