import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type {
  AppState,
  Budget,
  GoalDraft,
  RecurringCharge,
  RecurringDraft,
  SavingsGoal,
  Settings,
  Transaction,
  TransactionDraft,
} from '../types';
import { buildEmptyState, buildSeedState } from '../data/seed';
import { CATEGORIES } from '../data/catalog';
import { round2 } from '../lib/format';
import { parseISODate, todayISO } from '../lib/date';
import { nextRecurringDate } from '../lib/finance';

function makeId(prefix: string): string {
  try {
    if (globalThis.crypto?.randomUUID) return `${prefix}-${globalThis.crypto.randomUUID()}`;
  } catch {
    // Fallback below.
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export interface AppStore extends AppState {
  addTransaction: (draft: TransactionDraft) => Transaction;
  updateTransaction: (id: string, draft: TransactionDraft) => void;
  deleteTransaction: (id: string) => void;
  addGoal: (draft: GoalDraft, initialAmount?: number) => SavingsGoal;
  updateGoal: (id: string, draft: GoalDraft) => void;
  deleteGoal: (id: string) => void;
  depositToGoal: (id: string, amount: number) => boolean;
  withdrawFromGoal: (id: string, amount: number) => boolean;
  upsertBudget: (category: string, limit: number) => void;
  deleteBudget: (id: string) => void;
  addRecurring: (draft: RecurringDraft) => void;
  updateRecurring: (id: string, draft: RecurringDraft) => void;
  deleteRecurring: (id: string) => void;
  payRecurring: (id: string) => Transaction | null;
  updateSettings: (patch: Partial<Settings>) => void;
  setPinHash: (pinHash: string | null) => void;
  importState: (next: AppState) => void;
  resetDemo: () => void;
  clearAll: () => void;
}

export function toAppState(state: AppStore): AppState {
  return {
    version: state.version,
    isDemo: state.isDemo,
    openingBalance: state.openingBalance,
    transactions: state.transactions,
    goals: state.goals,
    budgets: state.budgets,
    recurring: state.recurring,
    settings: state.settings,
  };
}

type PersistedState = Pick<
  AppState,
  'version' | 'isDemo' | 'openingBalance' | 'transactions' | 'goals' | 'budgets' | 'recurring' | 'settings'
>;

export const useAppStore = create<AppStore>()(
  persist(
    (set, get) => ({
      ...buildSeedState(),

      addTransaction: (draft) => {
        const transaction: Transaction = {
          ...draft,
          title: draft.title.trim() || 'Opération',
          amount: round2(draft.amount),
          note: draft.note?.trim() || undefined,
          id: makeId('tx'),
          createdAt: new Date().toISOString(),
        };
        set((state) => ({ transactions: [...state.transactions, transaction] }));
        return transaction;
      },

      updateTransaction: (id, draft) => {
        set((state) => ({
          transactions: state.transactions.map((tx) => {
            if (tx.id !== id || tx.system) return tx;
            return {
              ...tx,
              ...draft,
              title: draft.title.trim() || 'Opération',
              note: draft.note?.trim() || undefined,
              amount: round2(draft.amount),
            };
          }),
        }));
      },

      deleteTransaction: (id) => {
        set((state) => ({
          transactions: state.transactions.filter((tx) => tx.id !== id || tx.system),
        }));
      },

      addGoal: (draft, initialAmount = 0) => {
        const goalId = makeId('goal');
        const createdAt = new Date().toISOString();
        const initial = round2(Math.max(0, initialAmount));
        const goal = {
          ...draft,
          id: goalId,
          name: draft.name.trim() || 'Projet',
          target: round2(draft.target),
          saved: initial,
          deadline: draft.deadline || undefined,
          createdAt,
        };
        set((state) => {
          const transactions = [...state.transactions];
          if (initial > 0) {
            transactions.push({
              id: makeId('tx'),
              type: 'expense',
              amount: initial,
              title: `Épargne · ${goal.name}`,
              category: 'savings',
              date: todayISO(),
              note: 'Versement initial sur un projet',
              createdAt,
              goalId,
              system: true,
            });
          }
          return { goals: [...state.goals, goal], transactions };
        });
        return goal;
      },

      updateGoal: (id, draft) => {
        set((state) => ({
          goals: state.goals.map((goal) =>
            goal.id === id
              ? {
                  ...goal,
                  ...draft,
                  name: draft.name.trim() || 'Projet',
                  target: round2(draft.target),
                  deadline: draft.deadline || undefined,
                }
              : goal,
          ),
        }));
      },

      deleteGoal: (id) => {
        const goal = get().goals.find((item) => item.id === id);
        if (!goal) return;
        const createdAt = new Date().toISOString();
        set((state) => {
          const transactions = [...state.transactions];
          if (goal.saved > 0.004) {
            transactions.push({
              id: makeId('tx'),
              type: 'income',
              amount: round2(goal.saved),
              title: `Retrait épargne · ${goal.name}`,
              category: 'savings',
              date: todayISO(),
              note: 'Projet clôturé, épargne reversée sur le compte',
              createdAt,
              goalId: goal.id,
              system: true,
            });
          }
          return {
            goals: state.goals.filter((item) => item.id !== id),
            transactions,
          };
        });
      },

      depositToGoal: (id, rawAmount) => {
        const amount = round2(rawAmount);
        if (amount <= 0) return false;
        let completed = false;
        const createdAt = new Date().toISOString();
        set((state) => {
          const goal = state.goals.find((item) => item.id === id);
          if (!goal) return state;
          const nextSaved = round2(goal.saved + amount);
          completed = goal.saved < goal.target && nextSaved >= goal.target;
          const transaction: Transaction = {
            id: makeId('tx'),
            type: 'expense',
            amount,
            title: `Épargne · ${goal.name}`,
            category: 'savings',
            date: todayISO(),
            note: 'Versement sur un projet',
            createdAt,
            goalId: goal.id,
            system: true,
          };
          return {
            goals: state.goals.map((item) =>
              item.id === id ? { ...item, saved: nextSaved } : item,
            ),
            transactions: [...state.transactions, transaction],
          };
        });
        return completed;
      },

      withdrawFromGoal: (id, rawAmount) => {
        let success = false;
        const createdAt = new Date().toISOString();
        set((state) => {
          const goal = state.goals.find((item) => item.id === id);
          if (!goal) return state;
          const requested = round2(rawAmount);
          if (!Number.isFinite(requested) || requested <= 0 || requested > goal.saved + 0.004) {
            return state;
          }
          const amount = round2(Math.min(requested, goal.saved));
          if (amount <= 0) return state;
          success = true;
          const transaction: Transaction = {
            id: makeId('tx'),
            type: 'income',
            amount,
            title: `Retrait épargne · ${goal.name}`,
            category: 'savings',
            date: todayISO(),
            note: 'Retrait depuis un projet',
            createdAt,
            goalId: goal.id,
            system: true,
          };
          return {
            goals: state.goals.map((item) =>
              item.id === id ? { ...item, saved: round2(Math.max(0, item.saved - amount)) } : item,
            ),
            transactions: [...state.transactions, transaction],
          };
        });
        return success;
      },

      upsertBudget: (category, rawLimit) => {
        const limit = round2(rawLimit);
        const meta = CATEGORIES.find((item) => item.id === category);
        if (limit <= 0 || !meta || meta.type !== 'expense' || meta.system) return;
        set((state) => {
          const existing = state.budgets.find((budget) => budget.category === category);
          if (existing) {
            return {
              budgets: state.budgets.map((budget) =>
                budget.id === existing.id ? { ...budget, limit } : budget,
              ),
            };
          }
          const budget: Budget = { id: makeId('budget'), category, limit };
          return { budgets: [...state.budgets, budget] };
        });
      },

      deleteBudget: (id) => {
        set((state) => ({ budgets: state.budgets.filter((budget) => budget.id !== id) }));
      },

      addRecurring: (draft) => {
        const charge: RecurringCharge = {
          ...draft,
          id: makeId('charge'),
          title: draft.title.trim() || 'Charge',
          amount: round2(draft.amount),
          anchorDay: parseISODate(draft.nextDate).getDate(),
          note: draft.note?.trim() || undefined,
          createdAt: new Date().toISOString(),
        };
        set((state) => ({ recurring: [...state.recurring, charge] }));
      },

      updateRecurring: (id, draft) => {
        set((state) => ({
          recurring: state.recurring.map((charge) =>
            charge.id === id
              ? {
                  ...charge,
                  ...draft,
                  title: draft.title.trim() || 'Charge',
                  amount: round2(draft.amount),
                  anchorDay:
                    draft.nextDate === charge.nextDate
                      ? (charge.anchorDay ?? parseISODate(charge.nextDate).getDate())
                      : parseISODate(draft.nextDate).getDate(),
                  note: draft.note?.trim() || undefined,
                }
              : charge,
          ),
        }));
      },

      deleteRecurring: (id) => {
        set((state) => ({ recurring: state.recurring.filter((charge) => charge.id !== id) }));
      },

      payRecurring: (id) => {
        const charge = get().recurring.find((item) => item.id === id);
        if (!charge) return null;
        const createdAt = new Date().toISOString();
        const transaction: Transaction = {
          id: makeId('tx'),
          type: 'expense',
          amount: charge.amount,
          title: charge.title,
          category: charge.category,
          date: todayISO(),
          note: charge.note ? `${charge.note} · Charge récurrente` : 'Charge récurrente',
          createdAt,
        };
        const nextDate = nextRecurringDate(charge);
        set((state) => ({
          transactions: [...state.transactions, transaction],
          recurring: state.recurring.map((item) =>
            item.id === id
              ? {
                  ...item,
                  nextDate,
                  anchorDay: item.anchorDay ?? parseISODate(item.nextDate).getDate(),
                }
              : item,
          ),
        }));
        return transaction;
      },

      updateSettings: (patch) => {
        set((state) => ({ settings: { ...state.settings, ...patch } }));
      },

      setPinHash: (pinHash) => {
        set((state) => ({ settings: { ...state.settings, pinHash } }));
      },

      importState: (next) => {
        set((state) => ({
          ...next,
          settings: {
            ...next.settings,
            pinHash: state.settings.pinHash ?? null,
          },
        }));
      },

      resetDemo: () => {
        set((state) => {
          const seed = buildSeedState();
          return {
            ...seed,
            settings: { ...seed.settings, ...state.settings },
          };
        });
      },

      clearAll: () => {
        set(buildEmptyState());
      },
    }),
    {
      name: 'compte-clair-state-v1',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (state): PersistedState => ({
        version: state.version,
        isDemo: state.isDemo,
        openingBalance: state.openingBalance,
        transactions: state.transactions,
        goals: state.goals,
        budgets: state.budgets,
        recurring: state.recurring,
        settings: state.settings,
      }),
      merge: (persisted, current) => {
        const saved = persisted as Partial<PersistedState> | undefined;
        if (!saved) return current;
        return {
          ...current,
          ...saved,
          settings: {
            ...current.settings,
            ...(saved.settings ?? {}),
          },
        };
      },
    },
  ),
);
