import type { Category } from "../types/IFinance";

/** keep the list's order, split into [group label, categories] pairs */
export const groupCategories = (
	categories: Category[],
): [string, Category[]][] => {
	const out: [string, Category[]][] = [];
	for (const c of categories) {
		const label = c.group_name || "Other";
		const last = out[out.length - 1];
		if (last && last[0] === label) last[1].push(c);
		else out.push([label, [c]]);
	}
	return out;
};
