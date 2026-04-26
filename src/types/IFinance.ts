export type AccountType = 'cash' | 'bank' | 'credit' | 'investment' | 'wallet';
export type CategoryType = 'income' | 'expense';

export interface Category {
    id: number;
    name: string;
    type: CategoryType;
}

export interface Account {
    id: number;
    name: string;
    type: AccountType;
    balance_cents: number;
    archived: 0 | 1;
}