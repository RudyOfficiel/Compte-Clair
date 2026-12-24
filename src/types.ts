export type TxType = 'income' | 'expense';

export interface Transaction {
  id: string;
  type: TxType;
  /** Always a positive amount. The type gives the direction. */
  amount: number;
  title: string;
  category: string;
  /** Local calendar date, formatted as YYYY-MM-DD. */
  date: string;
  note?: string;
  createdAt: string;
  goalId?: string;
  /** Savings transfers are managed from the projects page only. */
  system?: boolean;
}

export type GoalIconKey =
  | 'plane'
  | 'shield'
  | 'laptop'
  | 'home'
  | 'car'
  | 'school'
  | 'gift'
  | 'bike'
  | 'heart'
  | 'piggy';

export interface SavingsGoal {
  id: string;
  name: string;
  target: number;
  saved: number;
  deadline?: string;
  icon: GoalIconKey;
  color: string;
  createdAt: string;
}

export interface Budget {
  id: string;
  category: string;
  limit: number;
}

export type Frequency = 'weekly' | 'monthly' | 'yearly';

export interface RecurringCharge {
  id: string;
  title: string;
  amount: number;
  category: string;
  frequency: Frequency;
  nextDate: string;
  /** Original day of the month (1-31), kept so short months never shift the schedule. */
  anchorDay?: number;
  note?: string;
  createdAt: string;
}

export type ThemeMode = 'light' | 'dark' | 'system';

export interface Settings {
  name: string;
  currency: string;
  theme: ThemeMode;
  soundEnabled: boolean;
  soundVolume: number;
  pinHash?: string | null;
}

export interface AppState {
  version: number;
  isDemo: boolean;
  openingBalance: number;
  transactions: Transaction[];
  goals: SavingsGoal[];
  budgets: Budget[];
  recurring: RecurringCharge[];
  settings: Settings;
}

export type PageId = 'dashboard' | 'transactions' | 'goals' | 'budgets' | 'recurring' | 'settings';

export type TransactionDraft = Omit<Transaction, 'id' | 'createdAt' | 'goalId' | 'system'>;
export type GoalDraft = Pick<SavingsGoal, 'name' | 'target' | 'deadline' | 'icon' | 'color'>;
export type RecurringDraft = Pick<
  RecurringCharge,
  'title' | 'amount' | 'category' | 'frequency' | 'nextDate' | 'note'
>;
