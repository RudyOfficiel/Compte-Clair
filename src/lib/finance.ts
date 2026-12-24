import type {
  AppState,
  Budget,
  RecurringCharge,
  SavingsGoal,
  Transaction,
} from '../types';
import { getCategory, getFrequency } from '../data/catalog';
import {
  addDays,
  addMonthsAnchored,
  addYearsAnchored,
  formatMonthShort,
  monthKey,
  monthsUntilDeadline,
  parseISODate,
  todayISO,
} from './date';
import { round2 } from './format';

export interface MonthStats {
  income: number;
  expenses: number;
  savings: number;
  savingsDeposits: number;
  savingsWithdrawals: number;
  net: number;
  incomeCount: number;
  expenseCount: number;
}

export interface BudgetRow {
  budget: Budget;
  spent: number;
  remaining: number;
  percent: number;
  over: number;
  isOver: boolean;
}

export interface BudgetSummary {
  totalLimit: number;
  totalSpent: number;
  remaining: number;
  over: number;
  percent: number;
  isOver: boolean;
  unbudgetedSpent: number;
  rows: BudgetRow[];
}

export function txDelta(tx: Pick<Transaction, 'type' | 'amount'>): number {
  return tx.type === 'income' ? tx.amount : -tx.amount;
}

export function computeBalance(
  state: Pick<AppState, 'openingBalance' | 'transactions'>,
  transactions: Transaction[] = state.transactions,
): number {
  return round2(
    transactions.reduce((total, tx) => total + txDelta(tx), state.openingBalance),
  );
}

/** Balance after adding a transaction (no editingId) or replacing an existing one. */
export function balanceAfterDraft(
  state: Pick<AppState, 'openingBalance' | 'transactions'>,
  draft: Pick<Transaction, 'type' | 'amount'>,
  editingId?: string,
): number {
  const current = computeBalance(state);
  const newDelta = txDelta(draft);
  if (!editingId) return round2(current + newDelta);
  const previous = state.transactions.find((tx) => tx.id === editingId);
  if (!previous) return round2(current + newDelta);
  return round2(current - txDelta(previous) + newDelta);
}

export function isNegativeBalance(value: number): boolean {
  return round2(value) < 0;
}

export function sortTransactions(transactions: Transaction[]): Transaction[] {
  return [...transactions].sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? 1 : -1;
    return a.createdAt < b.createdAt ? 1 : -1;
  });
}

export function sortByDateAsc(transactions: Transaction[]): Transaction[] {
  return [...transactions].sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? -1 : 1;
    return a.createdAt < b.createdAt ? -1 : 1;
  });
}

export function getMonthStats(
  transactions: Transaction[],
  month: string = monthKey(new Date()),
): MonthStats {
  let income = 0;
  let expenses = 0;
  let savingsDeposits = 0;
  let savingsWithdrawals = 0;
  let incomeCount = 0;
  let expenseCount = 0;

  for (const tx of transactions) {
    if (monthKey(tx.date) !== month) continue;
    if (tx.category === 'savings') {
      if (tx.type === 'expense') savingsDeposits += tx.amount;
      else savingsWithdrawals += tx.amount;
      continue;
    }
    if (tx.type === 'income') {
      income += tx.amount;
      incomeCount += 1;
    } else {
      expenses += tx.amount;
      expenseCount += 1;
    }
  }

  income = round2(income);
  expenses = round2(expenses);
  savingsDeposits = round2(savingsDeposits);
  savingsWithdrawals = round2(savingsWithdrawals);

  return {
    income,
    expenses,
    savings: round2(savingsDeposits - savingsWithdrawals),
    savingsDeposits,
    savingsWithdrawals,
    net: round2(income - expenses),
    incomeCount,
    expenseCount,
  };
}

export interface BalancePoint {
  date: string;
  value: number;
}

/** End-of-day balance for each of the last `days` days (oldest first). */
export function getBalanceSeries(
  transactions: Transaction[],
  openingBalance: number,
  days: number,
  endDate: string = todayISO(),
): BalancePoint[] {
  const startDate = addDays(endDate, -(days - 1));
  const byDate = new Map<string, number>();
  let startBalance = openingBalance;

  for (const tx of transactions) {
    if (tx.date < startDate) {
      startBalance += txDelta(tx);
    } else if (tx.date <= endDate) {
      byDate.set(tx.date, (byDate.get(tx.date) ?? 0) + txDelta(tx));
    }
  }

  const points: BalancePoint[] = [];
  let running = startBalance;
  for (let i = 0; i < days; i += 1) {
    const date = addDays(startDate, i);
    running += byDate.get(date) ?? 0;
    points.push({ date, value: round2(running) });
  }
  return points;
}

/** Balance at the end of a chosen day (all transactions up to and including that day). */
export function getBalanceOnDate(
  transactions: Transaction[],
  openingBalance: number,
  date: string,
): number {
  return round2(
    transactions.reduce(
      (total, tx) => (tx.date <= date ? total + txDelta(tx) : total),
      openingBalance,
    ),
  );
}

export function getBalanceChange(
  transactions: Transaction[],
  openingBalance: number,
  days: number,
): { change: number; percent: number | null } {
  const today = todayISO();
  const pastDate = addDays(today, -days);
  const current = getBalanceOnDate(transactions, openingBalance, today);
  const past = getBalanceOnDate(transactions, openingBalance, pastDate);
  const change = round2(current - past);
  const percent = Math.abs(past) > 0.004 ? round2((change / Math.abs(past)) * 100) : null;
  return { change, percent };
}

export interface MonthFlow {
  key: string;
  label: string;
  income: number;
  expense: number;
  isCurrent: boolean;
}

export function getMonthlyFlows(
  transactions: Transaction[],
  count = 6,
  from: Date = new Date(),
): MonthFlow[] {
  const flows: MonthFlow[] = [];
  for (let offset = -(count - 1); offset <= 0; offset += 1) {
    const date = new Date(from.getFullYear(), from.getMonth() + offset, 1, 12);
    const key = monthKey(date);
    let income = 0;
    let expense = 0;
    for (const tx of transactions) {
      if (tx.category === 'savings' || monthKey(tx.date) !== key) continue;
      if (tx.type === 'income') income += tx.amount;
      else expense += tx.amount;
    }
    flows.push({
      key,
      label: formatMonthShort(date),
      income: round2(income),
      expense: round2(expense),
      isCurrent: offset === 0,
    });
  }
  return flows;
}

export function getTotalSavings(goals: SavingsGoal[]): number {
  return round2(goals.reduce((sum, goal) => sum + goal.saved, 0));
}

export function getTotalTarget(goals: SavingsGoal[]): number {
  return round2(goals.reduce((sum, goal) => sum + goal.target, 0));
}

export function getGoalPercent(goal: Pick<SavingsGoal, 'saved' | 'target'>): number {
  if (goal.target <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((goal.saved / goal.target) * 100)));
}

export function isGoalComplete(goal: Pick<SavingsGoal, 'saved' | 'target'>): boolean {
  return goal.target > 0 && goal.saved >= goal.target - 0.004;
}

/** Suggested monthly amount to reach the goal on time, or null when no deadline applies. */
export function getGoalMonthlySuggestion(goal: SavingsGoal): number | null {
  const remaining = Math.max(0, round2(goal.target - goal.saved));
  if (remaining <= 0 || !goal.deadline) return null;
  const months = monthsUntilDeadline(goal.deadline);
  if (!months) return null;
  return Math.ceil((remaining / months) * 100) / 100;
}

export function getSpendingByCategory(
  transactions: Transaction[],
  month: string = monthKey(new Date()),
): Map<string, { total: number; count: number }> {
  const map = new Map<string, { total: number; count: number }>();
  for (const tx of transactions) {
    if (tx.type !== 'expense' || tx.category === 'savings' || monthKey(tx.date) !== month) continue;
    const current = map.get(tx.category) ?? { total: 0, count: 0 };
    current.total = round2(current.total + tx.amount);
    current.count += 1;
    map.set(tx.category, current);
  }
  return map;
}

export function getBudgetSummary(
  state: Pick<AppState, 'budgets' | 'transactions'>,
  month: string = monthKey(new Date()),
): BudgetSummary {
  const spending = getSpendingByCategory(state.transactions, month);
  const rows: BudgetRow[] = state.budgets
    .map((budget) => {
      const spent = spending.get(budget.category)?.total ?? 0;
      const remaining = round2(budget.limit - spent);
      return {
        budget,
        spent,
        remaining,
        percent: budget.limit > 0 ? Math.round((spent / budget.limit) * 100) : 0,
        over: remaining < 0 ? round2(-remaining) : 0,
        isOver: remaining < -0.004,
      };
    })
    .sort((a, b) => b.percent - a.percent);

  const totalLimit = round2(state.budgets.reduce((sum, budget) => sum + budget.limit, 0));
  const totalSpent = round2(rows.reduce((sum, row) => sum + row.spent, 0));
  const remaining = round2(totalLimit - totalSpent);
  const budgetedIds = new Set(state.budgets.map((budget) => budget.category));
  let unbudgetedSpent = 0;
  spending.forEach((value, category) => {
    if (!budgetedIds.has(category)) unbudgetedSpent += value.total;
  });

  return {
    totalLimit,
    totalSpent,
    remaining,
    over: remaining < 0 ? round2(-remaining) : 0,
    percent: totalLimit > 0 ? Math.round((totalSpent / totalLimit) * 100) : 0,
    isOver: remaining < -0.004,
    unbudgetedSpent: round2(unbudgetedSpent),
    rows,
  };
}

export function sortRecurring(charges: RecurringCharge[]): RecurringCharge[] {
  return [...charges].sort((a, b) => (a.nextDate < b.nextDate ? -1 : a.nextDate > b.nextDate ? 1 : 0));
}

export function getUpcomingCharges(
  charges: RecurringCharge[],
  count = 3,
): RecurringCharge[] {
  return sortRecurring(charges).slice(0, count);
}

/** Average monthly cost of all recurring charges (weekly and yearly are normalised). */
export function getMonthlyRecurringTotal(charges: RecurringCharge[]): number {
  return round2(
    charges.reduce((sum, charge) => {
      const frequency = getFrequency(charge.frequency);
      return sum + (charge.amount * frequency.perYear) / 12;
    }, 0),
  );
}

/**
 * Next occurrence after the current due date. The schedule keeps its original anchor day
 * (e.g. 31 Jan -> 28 Feb -> 31 Mar) and never drifts to the payment date when paid late.
 */
export function nextRecurringDate(
  charge: Pick<RecurringCharge, 'nextDate' | 'frequency' | 'anchorDay'>,
  today: string = todayISO(),
): string {
  const anchorDay = charge.anchorDay ?? parseISODate(charge.nextDate).getDate();
  let candidate = charge.nextDate;
  for (let step = 1; step <= 600; step += 1) {
    if (charge.frequency === 'weekly') {
      candidate = addDays(charge.nextDate, 7 * step);
    } else if (charge.frequency === 'yearly') {
      candidate = addYearsAnchored(charge.nextDate, step, anchorDay);
    } else {
      candidate = addMonthsAnchored(charge.nextDate, step, anchorDay);
    }
    if (candidate > today) return candidate;
  }
  return candidate;
}

export interface TransactionFilters {
  search: string;
  type: 'all' | 'income' | 'expense' | 'savings';
  month: string; // 'all' or YYYY-MM
}

export function filterTransactions(
  transactions: Transaction[],
  filters: TransactionFilters,
): Transaction[] {
  const query = filters.search.trim().toLowerCase();
  return sortTransactions(transactions).filter((tx) => {
    if (filters.type === 'savings') {
      if (tx.category !== 'savings') return false;
    } else if (filters.type !== 'all') {
      if (tx.type !== filters.type || tx.category === 'savings') return false;
    }
    if (filters.month !== 'all' && monthKey(tx.date) !== filters.month) return false;
    if (!query) return true;
    const haystack = `${tx.title} ${tx.note ?? ''} ${getCategory(tx.category).label}`.toLowerCase();
    return haystack.includes(query);
  });
}

export function getMonthOptions(transactions: Transaction[]): string[] {
  const keys = new Set<string>();
  for (const tx of transactions) keys.add(monthKey(tx.date));
  return [...keys].sort((a, b) => (a < b ? 1 : -1));
}
