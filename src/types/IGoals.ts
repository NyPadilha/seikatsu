export interface SetupItem {
    id: number;
    name: string;
    target_price_cents: number;
    paid_cents: number;
    owned: 0 | 1;
}
 
export interface Goal {
    id: number;
    title: string;
    deadline: string | null;
    completed: 0 | 1;
    type: "short" | "annual";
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