import type {
  AppState,
  Budget,
  Frequency,
  RecurringCharge,
  SavingsGoal,
  Transaction,
} from '../types';
import { addMonths, todayISO, toISODate } from '../lib/date';
import { round2 } from '../lib/format';
import { DEFAULT_SETTINGS } from './catalog';

/**
 * The demo account is built backwards from a target balance so the hero card
 * shows a realistic, stable amount on first launch.
 */
const DEMO_TARGET_BALANCE = 8242.4;

interface MonthVariant {
  freelance: number;
  groceries: [number, number, number, number];
  fuel: number;
  restaurants: number[];
  leisure: number[];
  shopping: number[];
  health: number | null;
  extraSavings: number;
  extraLabel?: 'japan' | 'emergency' | 'laptop';
}

const MONTH_VARIANTS: MonthVariant[] = [
  // Current month — restaurants deliberately goes over budget (85 €).
  {
    freelance: 420,
    groceries: [86.4, 74.2, 52.6, 92.15],
    fuel: 38.6,
    restaurants: [24.5, 48.9, 32.0],
    leisure: [24.8, 45.0],
    shopping: [59.9, 86.5],
    health: 48.4,
    extraSavings: 0,
  },
  {
    freelance: 380,
    groceries: [81.3, 69.8, 48.25, 88.4],
    fuel: 41.2,
    restaurants: [19.9, 38.5],
    leisure: [16.0, 39.9],
    shopping: [74.5, 32.0],
    health: null,
    extraSavings: 100,
    extraLabel: 'laptop',
  },
  {
    freelance: 510,
    groceries: [92.1, 78.6, 56.3, 84.0],
    fuel: 44.8,
    restaurants: [26.5, 42.0],
    leisure: [29.9, 24.0],
    shopping: [119.0],
    health: 22.5,
    extraSavings: 0,
  },
  {
    freelance: 450,
    groceries: [77.4, 83.2, 49.9, 96.1],
    fuel: 34.5,
    restaurants: [21.0, 52.0],
    leisure: [19.9, 19.9],
    shopping: [54.9, 45.0],
    health: null,
    extraSavings: 100,
    extraLabel: 'emergency',
  },
  {
    freelance: 490,
    groceries: [88.0, 71.4, 61.2, 79.8],
    fuel: 46.3,
    restaurants: [23.5, 36.0],
    leisure: [24.9, 49.0],
    shopping: [89.9],
    health: 34.0,
    extraSavings: 0,
  },
  {
    freelance: 360,
    groceries: [79.5, 66.8, 54.1, 90.3],
    fuel: 39.9,
    restaurants: [18.5, 44.5],
    leisure: [14.9, 44.9],
    shopping: [64.0, 38.5],
    health: null,
    extraSavings: 100,
    extraLabel: 'japan',
  },
];

function nextMonthlyOccurrence(day: number, today: Date = new Date()): string {
  const currentDay = today.getDate();
  if (day > currentDay) {
    return toISODate(new Date(today.getFullYear(), today.getMonth(), day, 12));
  }
  const next = new Date(today.getFullYear(), today.getMonth() + 1, 1, 12);
  const lastDay = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate();
  next.setDate(Math.min(day, lastDay));
  return toISODate(next);
}

export function buildSeedState(): AppState {
  const now = new Date();
  const today = todayISO();
  const transactions: Transaction[] = [];
  let counter = 0;

  const push = (
    offset: number,
    day: number,
    data: Pick<Transaction, 'type' | 'amount' | 'title' | 'category'> &
      Partial<Pick<Transaction, 'note' | 'goalId' | 'system'>> & { key: string; hour?: number },
  ) => {
    const base = new Date(now.getFullYear(), now.getMonth() + offset, 1, 12);
    const year = base.getFullYear();
    const month = base.getMonth();
    const lastDay = new Date(year, month + 1, 0).getDate();
    const safeDay = Math.min(day, lastDay);
    // Do not create transactions in the future for the current month.
    if (offset === 0 && safeDay > now.getDate()) return;
    const date = toISODate(new Date(year, month, safeDay, 12));
    const hour = data.hour ?? 9 + (counter % 8);
    const minute = (counter * 7) % 60;
    const createdAt = new Date(year, month, safeDay, hour, minute).toISOString();
    counter += 1;
    transactions.push({
      id: `seed-${offset}-${data.key}`,
      type: data.type,
      amount: round2(data.amount),
      title: data.title,
      category: data.category,
      date,
      note: data.note,
      createdAt,
      goalId: data.goalId,
      system: data.system,
    });
  };

  [0, -1, -2, -3, -4, -5].forEach((offset, variantIndex) => {
    const v = MONTH_VARIANTS[variantIndex];
    const tag = `m${Math.abs(offset)}`;

    // Revenus
    push(offset, 1, {
      key: `${tag}-salary`,
      type: 'income',
      amount: 2800,
      title: 'Salaire mensuel',
      category: 'salary',
      note: 'Virement de l’employeur',
      hour: 8,
    });
    push(offset, 12, {
      key: `${tag}-freelance`,
      type: 'income',
      amount: v.freelance,
      title: 'Mission freelance',
      category: 'freelance',
      note: 'Design d’interface · facture #' + (1042 - variantIndex),
      hour: 15,
    });

    // Dépenses fixes
    push(offset, 2, {
      key: `${tag}-rent`,
      type: 'expense',
      amount: 780,
      title: 'Loyer',
      category: 'housing',
      note: 'Appartement · rue des Lilas',
      hour: 9,
    });
    push(offset, 4, {
      key: `${tag}-internet`,
      type: 'expense',
      amount: 29.99,
      title: 'Fibre internet',
      category: 'bills',
      note: 'Abonnement box',
      hour: 11,
    });
    push(offset, 8, {
      key: `${tag}-mobile`,
      type: 'expense',
      amount: 12.99,
      title: 'Forfait mobile',
      category: 'bills',
      note: 'Offre 100 Go',
    });

    // Alimentation
    push(offset, 3, {
      key: `${tag}-groceries-1`,
      type: 'expense',
      amount: v.groceries[0],
      title: 'Courses de la semaine',
      category: 'groceries',
      note: 'Supermarché du quartier',
      hour: 18,
    });
    push(offset, 9, {
      key: `${tag}-groceries-2`,
      type: 'expense',
      amount: v.groceries[1],
      title: 'Courses Carrefour',
      category: 'groceries',
      hour: 19,
    });
    push(offset, 15, {
      key: `${tag}-groceries-3`,
      type: 'expense',
      amount: v.groceries[2],
      title: 'Marché & primeur',
      category: 'groceries',
      note: 'Fruits et légumes de saison',
      hour: 11,
    });
    push(offset, 21, {
      key: `${tag}-groceries-4`,
      type: 'expense',
      amount: v.groceries[3],
      title: 'Courses de la semaine',
      category: 'groceries',
      hour: 18,
    });

    // Transport
    push(offset, 6, {
      key: `${tag}-transport`,
      type: 'expense',
      amount: 49,
      title: 'Abonnement transport',
      category: 'transport',
      note: 'Navigo mensuel',
      hour: 8,
    });
    push(offset, 17, {
      key: `${tag}-fuel`,
      type: 'expense',
      amount: v.fuel,
      title: 'Carburant',
      category: 'transport',
      hour: 17,
    });

    // Abonnements
    push(offset, 5, {
      key: `${tag}-netflix`,
      type: 'expense',
      amount: 13.49,
      title: 'Netflix',
      category: 'subscriptions',
      note: 'Formule Standard',
    });
    push(offset, 7, {
      key: `${tag}-spotify`,
      type: 'expense',
      amount: 10.99,
      title: 'Spotify',
      category: 'subscriptions',
      note: 'Premium individuel',
    });
    push(offset, 10, {
      key: `${tag}-gym`,
      type: 'expense',
      amount: 29.99,
      title: 'Salle de sport',
      category: 'subscriptions',
      note: 'Formule illimitée',
    });

    // Restaurants, loisirs, shopping, santé
    const restaurantDays = [8, 13, 20];
    const restaurantTitles = ['Déjeuner entre collègues', 'Restaurant italien', 'Brunch du dimanche'];
    v.restaurants.forEach((amount, i) => {
      push(offset, restaurantDays[i], {
        key: `${tag}-restaurant-${i + 1}`,
        type: 'expense',
        amount,
        title: restaurantTitles[i],
        category: 'restaurants',
        hour: 12 + i * 2,
      });
    });

    const leisureDays = [11, 18];
    const leisureTitles = ['Cinéma & popcorn', 'Concert en salle'];
    v.leisure.forEach((amount, i) => {
      push(offset, leisureDays[i], {
        key: `${tag}-leisure-${i + 1}`,
        type: 'expense',
        amount,
        title: leisureTitles[i],
        category: 'leisure',
        hour: 20,
      });
    });

    const shoppingTitles = ['Pull en laine', 'Cadeaux de fin d’année'];
    v.shopping.forEach((amount, i) => {
      push(offset, i === 0 ? 14 : 16, {
        key: `${tag}-shopping-${i + 1}`,
        type: 'expense',
        amount,
        title: shoppingTitles[i],
        category: 'shopping',
        hour: 16,
      });
    });

    if (v.health !== null) {
      push(offset, 19, {
        key: `${tag}-health-1`,
        type: 'expense',
        amount: Math.min(v.health, 34),
        title: v.health > 30 ? 'Consultation médecin' : 'Pharmacie',
        category: 'health',
        hour: 10,
      });
      if (v.health > 34) {
        push(offset, 22, {
          key: `${tag}-health-2`,
          type: 'expense',
          amount: round2(v.health - 34),
          title: 'Pharmacie',
          category: 'health',
          hour: 18,
        });
      }
    }

    // Épargne automatique vers les projets
    push(offset, 3, {
      key: `${tag}-save-japan`,
      type: 'expense',
      amount: 250,
      title: 'Épargne · Voyage au Japon',
      category: 'savings',
      note: 'Versement mensuel sur un projet',
      goalId: 'goal-japan',
      system: true,
      hour: 7,
    });
    push(offset, 16, {
      key: `${tag}-save-emergency`,
      type: 'expense',
      amount: 150,
      title: 'Épargne · Fonds d’urgence',
      category: 'savings',
      note: 'Versement mensuel sur un projet',
      goalId: 'goal-emergency',
      system: true,
      hour: 7,
    });
    if (v.extraSavings > 0) {
      const label =
        v.extraLabel === 'laptop'
          ? { id: 'goal-laptop', name: 'Nouveau MacBook' }
          : v.extraLabel === 'emergency'
            ? { id: 'goal-emergency', name: 'Fonds d’urgence' }
            : { id: 'goal-japan', name: 'Voyage au Japon' };
      push(offset, 24, {
        key: `${tag}-save-extra`,
        type: 'expense',
        amount: v.extraSavings,
        title: `Épargne · ${label.name}`,
        category: 'savings',
        note: 'Versement complémentaire',
        goalId: label.id,
        system: true,
        hour: 7,
      });
    }
  });

  const totalDelta = round2(
    transactions.reduce((sum, tx) => sum + (tx.type === 'income' ? tx.amount : -tx.amount), 0),
  );
  const openingBalance = round2(DEMO_TARGET_BALANCE - totalDelta);

  const goals: SavingsGoal[] = [
    {
      id: 'goal-japan',
      name: 'Voyage au Japon',
      target: 4000,
      saved: 2400,
      deadline: addMonths(today, 8),
      icon: 'plane',
      color: '#2563EB',
      createdAt: new Date(now.getFullYear(), now.getMonth() - 8, 4, 12).toISOString(),
    },
    {
      id: 'goal-emergency',
      name: 'Fonds d’urgence',
      target: 3000,
      saved: 1850,
      icon: 'shield',
      color: '#059669',
      createdAt: new Date(now.getFullYear(), now.getMonth() - 10, 12, 12).toISOString(),
    },
    {
      id: 'goal-laptop',
      name: 'Nouveau MacBook',
      target: 1500,
      saved: 920,
      deadline: addMonths(today, 3),
      icon: 'laptop',
      color: '#4F46E5',
      createdAt: new Date(now.getFullYear(), now.getMonth() - 5, 20, 12).toISOString(),
    },
  ];

  const budgets: Budget[] = [
    { id: 'budget-groceries', category: 'groceries', limit: 450 },
    { id: 'budget-housing', category: 'housing', limit: 800 },
    { id: 'budget-transport', category: 'transport', limit: 150 },
    { id: 'budget-restaurants', category: 'restaurants', limit: 85 },
    { id: 'budget-leisure', category: 'leisure', limit: 200 },
    { id: 'budget-subscriptions', category: 'subscriptions', limit: 70 },
    { id: 'budget-shopping', category: 'shopping', limit: 150 },
    { id: 'budget-health', category: 'health', limit: 60 },
    { id: 'budget-bills', category: 'bills', limit: 90 },
  ];

  const recurringSeed: {
    title: string;
    amount: number;
    category: string;
    frequency: Frequency;
    day: number;
    note?: string;
  }[] = [
    { title: 'Loyer', amount: 780, category: 'housing', frequency: 'monthly', day: 2, note: 'Appartement · rue des Lilas' },
    { title: 'Netflix', amount: 13.49, category: 'subscriptions', frequency: 'monthly', day: 5, note: 'Formule Standard' },
    { title: 'Spotify', amount: 10.99, category: 'subscriptions', frequency: 'monthly', day: 7, note: 'Premium individuel' },
    { title: 'Fibre internet', amount: 29.99, category: 'bills', frequency: 'monthly', day: 4, note: 'Abonnement box' },
    { title: 'Salle de sport', amount: 29.99, category: 'subscriptions', frequency: 'monthly', day: 10, note: 'Formule illimitée' },
    { title: 'Assurance auto', amount: 48.5, category: 'transport', frequency: 'monthly', day: 18, note: 'Formule tous risques' },
  ];

  const recurring: RecurringCharge[] = recurringSeed.map((item, index) => ({
    id: `seed-charge-${index + 1}`,
    title: item.title,
    amount: item.amount,
    category: item.category,
    frequency: item.frequency,
    nextDate: nextMonthlyOccurrence(item.day, now),
    anchorDay: item.day,
    note: item.note,
    createdAt: new Date(now.getFullYear(), now.getMonth() - 6, 1, 10, index).toISOString(),
  }));

  return {
    version: 1,
    isDemo: true,
    openingBalance,
    transactions,
    goals,
    budgets,
    recurring,
    settings: { ...DEFAULT_SETTINGS },
  };
}

export function buildEmptyState(keepSettings?: AppState['settings']): AppState {
  return {
    version: 1,
    isDemo: false,
    openingBalance: 0,
    transactions: [],
    goals: [],
    budgets: [],
    recurring: [],
    settings: {
      ...DEFAULT_SETTINGS,
      ...(keepSettings ?? {}),
      pinHash: null,
    },
  };
}
