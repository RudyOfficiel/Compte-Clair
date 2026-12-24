import type { LucideIcon } from 'lucide-react';
import {
  ArrowDownLeft,
  Bike,
  Briefcase,
  Car,
  Ellipsis,
  Gamepad2,
  Gift,
  GraduationCap,
  Heart,
  HeartPulse,
  Home,
  Laptop,
  PiggyBank,
  Plane,
  Receipt,
  Repeat,
  Shield,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  UtensilsCrossed,
} from 'lucide-react';
import type { Frequency, GoalIconKey, TxType } from '../types';

export interface Category {
  id: string;
  label: string;
  type: TxType;
  icon: LucideIcon;
  color: string;
  soft: string;
  system?: boolean;
}

export const CATEGORIES: Category[] = [
  // Revenus
  { id: 'salary', label: 'Salaire', type: 'income', icon: Briefcase, color: '#2563EB', soft: '#EAF1FF' },
  { id: 'freelance', label: 'Freelance', type: 'income', icon: Laptop, color: '#0891B2', soft: '#E4F6FB' },
  {
    id: 'transfer_in',
    label: 'Virement reçu',
    type: 'income',
    icon: ArrowDownLeft,
    color: '#4F46E5',
    soft: '#EDEEFF',
  },
  {
    id: 'other_income',
    label: 'Autre revenu',
    type: 'income',
    icon: Sparkles,
    color: '#059669',
    soft: '#E4F7EF',
  },
  // Dépenses
  {
    id: 'groceries',
    label: 'Alimentation',
    type: 'expense',
    icon: ShoppingCart,
    color: '#059669',
    soft: '#E4F7EF',
  },
  { id: 'housing', label: 'Logement', type: 'expense', icon: Home, color: '#2563EB', soft: '#EAF1FF' },
  { id: 'transport', label: 'Transport', type: 'expense', icon: Car, color: '#0891B2', soft: '#E4F6FB' },
  {
    id: 'restaurants',
    label: 'Restaurants',
    type: 'expense',
    icon: UtensilsCrossed,
    color: '#EA580C',
    soft: '#FFF0E4',
  },
  { id: 'leisure', label: 'Loisirs', type: 'expense', icon: Gamepad2, color: '#7C3AED', soft: '#F1EAFF' },
  {
    id: 'subscriptions',
    label: 'Abonnements',
    type: 'expense',
    icon: Repeat,
    color: '#DB2777',
    soft: '#FDEAF3',
  },
  { id: 'shopping', label: 'Shopping', type: 'expense', icon: ShoppingBag, color: '#C026D3', soft: '#FAE9FB' },
  { id: 'bills', label: 'Factures', type: 'expense', icon: Receipt, color: '#475569', soft: '#EDF1F6' },
  { id: 'health', label: 'Santé', type: 'expense', icon: HeartPulse, color: '#DC2626', soft: '#FDECEC' },
  {
    id: 'education',
    label: 'Éducation',
    type: 'expense',
    icon: GraduationCap,
    color: '#0D9488',
    soft: '#E3F6F4',
  },
  {
    id: 'other_expense',
    label: 'Autre',
    type: 'expense',
    icon: Ellipsis,
    color: '#64748B',
    soft: '#EEF2F6',
  },
  // Mouvements d'épargne (gérés depuis les projets)
  {
    id: 'savings',
    label: 'Épargne',
    type: 'expense',
    icon: PiggyBank,
    color: '#2563EB',
    soft: '#EAF1FF',
    system: true,
  },
];

export const SAVINGS_CATEGORY: Category = CATEGORIES.find((c) => c.id === 'savings')!;
export const FALLBACK_CATEGORY: Category = CATEGORIES.find((c) => c.id === 'other_expense')!;

export function getCategory(id: string): Category {
  return CATEGORIES.find((c) => c.id === id) ?? FALLBACK_CATEGORY;
}

export function categoriesFor(type: TxType): Category[] {
  return CATEGORIES.filter((c) => c.type === type && !c.system);
}

export interface GoalColor {
  value: string;
  soft: string;
  label: string;
}

export const GOAL_COLORS: GoalColor[] = [
  { value: '#2563EB', soft: '#EAF1FF', label: 'Bleu' },
  { value: '#4F46E5', soft: '#EDEEFF', label: 'Indigo' },
  { value: '#0891B2', soft: '#E4F6FB', label: 'Cyan' },
  { value: '#059669', soft: '#E4F7EF', label: 'Émeraude' },
  { value: '#D97706', soft: '#FFF3DF', label: 'Ambre' },
  { value: '#E11D48', soft: '#FDE8ED', label: 'Rubis' },
];

export const GOAL_ICONS: { key: GoalIconKey; icon: LucideIcon; label: string }[] = [
  { key: 'plane', icon: Plane, label: 'Voyage' },
  { key: 'shield', icon: Shield, label: 'Sécurité' },
  { key: 'laptop', icon: Laptop, label: 'High-tech' },
  { key: 'home', icon: Home, label: 'Logement' },
  { key: 'car', icon: Car, label: 'Véhicule' },
  { key: 'school', icon: GraduationCap, label: 'Études' },
  { key: 'gift', icon: Gift, label: 'Cadeau' },
  { key: 'bike', icon: Bike, label: 'Mobilité' },
  { key: 'heart', icon: Heart, label: 'Famille' },
  { key: 'piggy', icon: PiggyBank, label: 'Épargne' },
];

export function getGoalIcon(key: GoalIconKey): LucideIcon {
  return GOAL_ICONS.find((item) => item.key === key)?.icon ?? PiggyBank;
}

export function getGoalColor(value: string): GoalColor {
  return GOAL_COLORS.find((c) => c.value === value) ?? GOAL_COLORS[0];
}

export interface CurrencyMeta {
  code: string;
  symbol: string;
  label: string;
  decimals: number;
}

export const CURRENCIES: CurrencyMeta[] = [
  { code: 'EUR', symbol: '€', label: 'Euro', decimals: 2 },
  { code: 'USD', symbol: '$', label: 'Dollar américain', decimals: 2 },
  { code: 'GBP', symbol: '£', label: 'Livre sterling', decimals: 2 },
  { code: 'CHF', symbol: 'CHF', label: 'Franc suisse', decimals: 2 },
  { code: 'CAD', symbol: '$', label: 'Dollar canadien', decimals: 2 },
  { code: 'XOF', symbol: 'F CFA', label: 'Franc CFA (UEMOA)', decimals: 0 },
  { code: 'MAD', symbol: 'MAD', label: 'Dirham marocain', decimals: 2 },
  { code: 'DZD', symbol: 'DA', label: 'Dinar algérien', decimals: 2 },
  { code: 'TND', symbol: 'DT', label: 'Dinar tunisien', decimals: 2 },
];

export function getCurrency(code: string): CurrencyMeta {
  return CURRENCIES.find((c) => c.code === code) ?? CURRENCIES[0];
}

export const FREQUENCIES: { value: Frequency; label: string; short: string; perYear: number }[] = [
  { value: 'weekly', label: 'Chaque semaine', short: 'Hebdomadaire', perYear: 52 },
  { value: 'monthly', label: 'Chaque mois', short: 'Mensuel', perYear: 12 },
  { value: 'yearly', label: 'Chaque année', short: 'Annuel', perYear: 1 },
];

export function getFrequency(value: Frequency) {
  return FREQUENCIES.find((f) => f.value === value) ?? FREQUENCIES[1];
}

/** Keeps the same palette readable in dark mode. */
export function categoryColors(category: Category, dark: boolean) {
  if (!dark) return { color: category.color, soft: category.soft };
  return { color: category.color, soft: `${category.color}24` };
}

export const DEFAULT_SETTINGS = {
  name: 'Alexandre Martin',
  currency: 'EUR',
  theme: 'light' as const,
  soundEnabled: true,
  soundVolume: 0.55,
  pinHash: null as string | null,
};

export const APP_NAME = 'Compte Clair';
export const APP_VERSION = '1.0.0';
