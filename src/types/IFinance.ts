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
export type TransactionType = 'income' | 'expense';

export interface Transaction {
    id: number;
    date: string;           // YYYY-MM-DD
    value_cents: number;    // always positive
    type: TransactionType;
    category_id: number;
    obs?: string | null;
    account_id: number;
}

export interface TransactionWithDetails extends Transaction {
    category_name: string;
    account_name: string;
}

export type NewTransaction = Omit<Transaction, 'id'>;

export interface Transfer {
    id: number;
    date: string;
    from_account_id: number;
    to_account_id: number;
    value_cents: number;
    obs?: string | null;
}

export interface TransferWithDetails extends Transfer {
    from_account_name: string;
    to_account_name: string;
}

export type NewTransfer = Omit<Transfer, 'id'>;

export interface CreditBill {
    id: number;
    account_id: number;
    due_date: string;
    total_cents: number;
    paid_cents: number;
    closed: 0 | 1;
}

export interface CreditPayment {
    id: number;
    bill_id: number;
    date: string;
    value_cents: number;
    from_account_id: number;
}

export type DailyEntry =
    | { kind: 'transaction'; data: TransactionWithDetails }
    | { kind: 'transfer';    data: TransferWithDetails };

export interface BudgetGroup {
    id: number;
    name: string;
    percentage: number;
    color: string;
}

export interface BudgetGroupWithCategories extends BudgetGroup {
    category_ids: number[];
}

export interface MonthlyChartData {
    month: string; // "Jan", "Feb"...
    income: number;
    expense: number;
}