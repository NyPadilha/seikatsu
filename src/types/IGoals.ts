export interface SetupItem {
    id: number;
    name: string;
    target_price_cents: number;
    paid_cents: number;
    owned: 0 | 1;
}
 
export type GoalTracker =
	| "manual"
	| "books"
	| "portfolio"
	| "net_worth"
	| "invested_year";

export interface Goal {
    id: number;
    title: string;
    deadline: string | null;
    completed: 0 | 1;
    type: "short" | "annual";
    target_value: number | null;  // a number makes the goal measurable
    current_value: number;        // only used when tracker is "manual"
    tracker: GoalTracker | null;
}
 
export interface BuyItem {
    id: number;
    item: string;
    description: string | null;
    price_cents: number;
}
 
export interface SellItem {
    id: number;
    item: string;
    description: string | null;
    price_cents: number;
}

export type ListType = "buy" | "sell";