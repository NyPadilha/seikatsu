export type AccountType = 'cash' | 'bank' | 'credit' | 'investment' | 'wallet';

export type CategoryType = 'income' | 'expense';

export interface Category {
    id: number;
    name: string;
    type: CategoryType;
    group_name: string;     // section of the plano de contas, e.g. "Alimentação"
    sort_order: number;
}

export interface Account {
    id: number;
    name: string;
    type: AccountType;
    balance_cents: number;
    archived: 0 | 1;
}
type TransactionType = 'income' | 'expense';

export interface Transaction {
    id: number;
    date: string;           // YYYY-MM-DD
    value_cents: number;    // always positive
    type: TransactionType;
    category_id: number;
    obs?: string | null;
    account_id: number;
    fixed: 0 | 1;           // recurring/locked-in cost vs one-off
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

export interface NetWorthSnapshot {
    month: string; // "YYYY-MM"
    assets_cents: number;
    liabilities_cents: number;
}

// a monthly bill or income the app offers to add each month
export interface RecurringRule {
    id: number;
    type: TransactionType;
    category_id: number;
    account_id: number;
    value_cents: number;
    day_of_month: number;   // 1-31, clamped to the month's length
    start_month: string;    // "YYYY-MM"
    end_month: string | null;
    obs?: string | null;
    active: 0 | 1;
}

export interface RecurringRuleWithDetails extends RecurringRule {
    category_name: string;
    account_name: string;
}

export interface RecurringLogEntry {
    rule_id: number;
    month: string;
    transaction_id: number | null; // null = skipped that month
}

// one cell of the budget-vs-actual year matrix, straight from SQL
export interface CategoryMonthTotal {
    category_id: number;
    month: number; // 1-12
    fixed: 0 | 1;
    total_cents: number;
}

export interface MonthlyChartData {
    month: string; // "Jan", "Feb"...
    income: number;
    expense: number;
}

export type AssetCategory = 'BR Stocks' | 'FIIs' | 'BDRs' | 'ETFs' | 'US Stocks';
export type EarningType = 'Dividends' | 'JSCP' | 'REIT Income' | 'Amortization';

export interface Paper {
    ticker: string;
    name: string;
    category: AssetCategory;
    sector: string;
    sub_category: string;
}

export interface Trade {
    id: number;
    ticker: string;
    date: string;
    quantity: number;
    price_cents: number;
    total_cents: number;
    fees_cents: number;
    irrf_cents: number;
    broker: string;
}
 
export type NewTrade = Omit<Trade, 'id'>;
 
interface Asset {
    ticker: string;
    quantity: number;
    avg_price_cents: number;
    total_paid_cents: number;
}
 
export interface AssetWithPaper extends Asset {
    name: string;
    category: AssetCategory;
    sector: string;
    sub_category: string;
}
 
export interface FixedIncomeAsset {
    id: number;
    name: string;
    indexer: string;
    rate: string;
    issuance: string;
    maturity: string;
    quantity: number;
    applied_cents: number;
    gross_cents: number;
    net_cents: number;
    broker: string;
}
 
export interface Earning {
    id: number;
    date: string;
    ticker: string;
    type: EarningType;
    price_cents: number;
    quantity: number;
    total_cents: number;
    broker: string;
}
 
export type NewEarning = Omit<Earning, 'id'>;
 
export interface CryptoAsset {
    id: number;
    coin: string;
    symbol: string;
    coingecko_id: string;
    quantity: number;
    avg_price_cents: number;
    total_paid_cents: number;
    exchange: string;
}
 
export interface MonthlyFlow {
    date: string;
    received_cents: number;
    invested_cents: number;
    investments_cents: number;
    ibov: number;
    ifix: number;
    profitability: number;
    cdi: number;
    ipca: number;
}
 
export interface ScrapedTrade {
    date: string;
    asset: string;
    quantity: number;
    price_cents: number;
    total_cents: number;
    fees_cents: number;
    irrf_cents: number;
}
 
export interface PendingTrade extends ScrapedTrade {
    ticker: string;
    matched: boolean;
}

export interface PieData {
	name: string;
	value: number;
}

export interface AllocRow {
	label: string;
	value: number;
	targetPct: number;
	actualPct: number;
	idealValue: number;
	diff: number;
	diffPct: number;
	put: number; // the part of the cash this row should get
}

// ─── Debts ───────────────────────────────────────────────────────────────────

export const DEBT_ORIGINS = [
	"Real Estate Debt",
	"Vehicle Debt",
	"CDC",
	"Personal Loan",
	"Overdraft",
	"Credit Card",
	"Family Debt",
	"Other Debt 1",
	"Other Debt 2",
	"Other Debt 3",
	"Other Debt 4",
] as const;

export interface MyDebt {
	id: number;
	origin: string;
	creditor_account_id: number | null;
	value_cents: number;
	cet: number;
	monthly_payment_cents: number;
	outstanding_payments: number;
	start_date: string;
	notes?: string | null;
}

export interface MyDebtWithDetails extends MyDebt {
	creditor_name: string | null;
}

export interface OwedToMe {
	id: number;
	person_name: string;
	value_cents: number;
	description?: string | null;
	from_account_id: number;
	to_account_id: number | null;
	is_paid: 0 | 1;
	created_date: string;
	paid_date?: string | null;
}

export interface OwedToMeWithDetails extends OwedToMe {
	from_account_name: string;
	to_account_name: string | null;
}

/* ====================== RETIRE PLANNING ====================== */

export interface RetireGoal {
	id: number;
	name: string;
	monthly_cost_cents: number;
}

export interface PlannerSettings {
	current_monthly_cost_cents: number;
	this_year_salary_cents: number;
	this_year_min_fixed_cents: number;
	this_year_max_fixed_cents: number;
	next_year_salary_cents: number;
	next_year_min_fixed_cents: number;
	next_year_max_fixed_cents: number;
}