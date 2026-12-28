import { netInvested } from "./portfolio";
import { getMonthlyIncome } from "./settings";
import type {
	Account,
	BudgetGroupWithCategories,
	Transaction,
	Transfer,
} from "../types/IFinance";

// The budget's one formula, used by the Budget tab and the strip on Daily.
// Each group plans its share of the month's income and spends its categories'
// expenses; the Investments group counts the money put into investment
// accounts instead (never below zero here).

export interface GroupBudget {
	id: number;
	name: string;
	color: string;
	planned: number; // cents
	spent: number; // cents
}

// the month's logged income, or the app's monthly income while none is logged
export const budgetBase = (
	transactions: Transaction[],
	fallback = getMonthlyIncome(),
): number => {
	const income = transactions
		.filter((t) => t.type === "income")
		.reduce((s, t) => s + t.value_cents, 0);
	return income > 0 ? income : fallback;
};

export const budgetByGroup = (
	groups: BudgetGroupWithCategories[],
	transactions: Transaction[],
	transfers: Transfer[],
	accounts: Account[],
	base: number,
): GroupBudget[] => {
	const invested = Math.max(0, netInvested(transfers, accounts));
	return groups.map((g) => ({
		id: g.id,
		name: g.name,
		color: g.color,
		planned: Math.round((g.percentage / 100) * base),
		spent:
			g.name === "Investments"
				? invested
				: transactions
						.filter(
							(t) =>
								t.type === "expense" && g.category_ids.includes(t.category_id),
						)
						.reduce((s, t) => s + t.value_cents, 0),
	}));
};
