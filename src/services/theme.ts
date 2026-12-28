import { getSetting, setSetting } from "./settings";

// The app's two looks. Cathedral: dark stone and stained glass. Scriptorium: a
// light manuscript page with pigments and gold leaf. The choice is kept in the
// settings table and set on <html data-theme="…"> so the styles can follow it.

export type Theme = "cathedral" | "scriptorium";

export const THEME_LABEL: Record<Theme, string> = {
	cathedral: "Cathedral",
	scriptorium: "Scriptorium",
};

let current: Theme = "cathedral";
const listeners = new Set<() => void>();

const apply = (theme: Theme) => {
	document.documentElement.dataset.theme = theme;
};

/** read the saved theme; call once the settings are loaded */
export const initTheme = () => {
	current = getSetting("theme") === "scriptorium" ? "scriptorium" : "cathedral";
	apply(current);
};

export const getTheme = (): Theme => current;

export const setTheme = (theme: Theme) => {
	current = theme;
	apply(theme);
	setSetting("theme", theme).catch((e) => console.error("Failed to save theme:", e));
	for (const l of listeners) l();
};

export const otherTheme = (theme: Theme): Theme =>
	theme === "cathedral" ? "scriptorium" : "cathedral";

export const subscribeTheme = (listener: () => void) => {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
};
