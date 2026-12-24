import type { AppState, Budget, RecurringCharge, SavingsGoal, Settings, Transaction } from '../types';
import {
  CATEGORIES,
  CURRENCIES,
  DEFAULT_SETTINGS,
  FREQUENCIES,
  GOAL_COLORS,
  GOAL_ICONS,
  getCategory,
} from '../data/catalog';
import { sortTransactions } from './finance';
import { round2 } from './format';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isISODate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  if (year < 1900 || year > 2200 || month < 1 || month > 12 || day < 1) return false;
  const date = new Date(year, month - 1, day, 12);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

function cleanText(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value.trim().slice(0, 180) : fallback;
}

/** Keeps imported identifiers unique so rows never collide in the UI. */
function uniqueId(raw: unknown, prefix: string, index: number, seen: Set<string>): string {
  const base = cleanText(raw) || `${prefix}-${index + 1}`;
  let id = base;
  let suffix = 1;
  while (seen.has(id)) {
    suffix += 1;
    id = `${base}-${suffix}`;
  }
  seen.add(id);
  return id;
}

function cleanAmount(value: unknown, allowZero = false): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  const rounded = round2(value);
  if (allowZero ? rounded < 0 : rounded <= 0) return null;
  return rounded;
}

export function createBackup(state: AppState): string {
  const settings: Settings = { ...state.settings, pinHash: null };
  const payload = {
    app: 'compte-clair',
    exportedAt: new Date().toISOString(),
    version: 1,
    isDemo: false,
    openingBalance: state.openingBalance,
    transactions: state.transactions,
    goals: state.goals,
    budgets: state.budgets,
    recurring: state.recurring,
    settings,
  };
  return JSON.stringify(payload, null, 2);
}

export function exportTransactionsCSV(transactions: Transaction[]): string {
  const header = ['Date', 'Type', 'Catégorie', 'Libellé', 'Montant', 'Note'];
  const escape = (value: string) => `"${value.replace(/"/g, '""')}"`;
  const lines = sortTransactions(transactions).map((tx) => {
    const category = getCategory(tx.category);
    const typeLabel =
      tx.category === 'savings'
        ? tx.type === 'expense'
          ? 'Épargne (versement)'
          : 'Épargne (retrait)'
        : tx.type === 'income'
          ? 'Revenu'
          : 'Dépense';
    return [
      tx.date,
      typeLabel,
      category.label,
      tx.title,
      tx.amount.toFixed(2).replace('.', ','),
      tx.note ?? '',
    ]
      .map((cell) => escape(String(cell)))
      .join(';');
  });
  return `\uFEFF${[header.map(escape).join(';'), ...lines].join('\r\n')}`;
}

/** Validates and normalises a backup before it replaces local data. */
export function parseBackup(text: string): AppState {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error('Ce fichier ne contient pas de sauvegarde lisible.');
  }
  if (!isRecord(raw)) throw new Error('Format de sauvegarde non reconnu.');
  if (!Array.isArray(raw.transactions) || !Array.isArray(raw.goals) || !Array.isArray(raw.budgets)) {
    throw new Error('La sauvegarde est incomplète : transactions, projets ou budgets manquants.');
  }

  const txIds = new Set<string>();
  const transactions: Transaction[] = raw.transactions.map((entry, index) => {
    if (!isRecord(entry)) throw new Error(`Transaction invalide à la ligne ${index + 1}.`);
    const type = entry.type === 'income' || entry.type === 'expense' ? entry.type : null;
    const amount = cleanAmount(entry.amount);
    if (!type || amount === null) throw new Error(`Montant ou type invalide (transaction ${index + 1}).`);
    if (!isISODate(entry.date)) throw new Error(`Date invalide (transaction ${index + 1}).`);
    const rawCategory = cleanText(entry.category, type === 'income' ? 'other_income' : 'other_expense');
    const knownCategory = getCategory(rawCategory);
    const safeCategory =
      rawCategory === 'savings'
        ? 'savings'
        : knownCategory.type === type && !knownCategory.system
          ? knownCategory.id
          : type === 'income'
            ? 'other_income'
            : 'other_expense';
    const title = cleanText(entry.title, getCategory(safeCategory).label);
    return {
      id: uniqueId(entry.id, 'import-tx', index, txIds),
      type,
      amount,
      title: title || getCategory(safeCategory).label,
      category: safeCategory,
      date: entry.date,
      note: cleanText(entry.note) || undefined,
      createdAt:
        typeof entry.createdAt === 'string' && !Number.isNaN(Date.parse(entry.createdAt))
          ? entry.createdAt
          : new Date(`${entry.date}T12:00:00`).toISOString(),
      goalId: entry.category === 'savings' ? cleanText(entry.goalId) || undefined : undefined,
      system: entry.category === 'savings' ? true : undefined,
    };
  });

  const iconKeys = new Set(GOAL_ICONS.map((item) => item.key));
  const colorValues = new Set(GOAL_COLORS.map((item) => item.value));
  const goalIds = new Set<string>();
  const goals: SavingsGoal[] = raw.goals.map((entry, index) => {
    if (!isRecord(entry)) throw new Error(`Projet invalide (${index + 1}).`);
    const target = cleanAmount(entry.target);
    const saved = cleanAmount(entry.saved, true);
    if (target === null || saved === null) throw new Error(`Montant de projet invalide (${index + 1}).`);
    const iconKey = cleanText(entry.icon, 'piggy');
    return {
      id: uniqueId(entry.id, 'import-goal', index, goalIds),
      name: cleanText(entry.name, 'Projet') || 'Projet',
      target,
      saved,
      deadline: isISODate(entry.deadline) ? entry.deadline : undefined,
      icon: (iconKeys.has(iconKey as SavingsGoal['icon']) ? iconKey : 'piggy') as SavingsGoal['icon'],
      color: colorValues.has(cleanText(entry.color)) ? cleanText(entry.color) : GOAL_COLORS[0].value,
      createdAt:
        typeof entry.createdAt === 'string' && !Number.isNaN(Date.parse(entry.createdAt))
          ? entry.createdAt
          : new Date().toISOString(),
    };
  });

  const budgetIds = new Set<string>();
  const budgetCategories = new Set<string>();
  const budgets: Budget[] = raw.budgets.map((entry, index) => {
    if (!isRecord(entry)) throw new Error(`Budget invalide (${index + 1}).`);
    const limit = cleanAmount(entry.limit);
    const category = CATEGORIES.find((item) => item.id === cleanText(entry.category));
    if (limit === null || !category || category.type !== 'expense' || category.system) {
      throw new Error(`Budget invalide (${index + 1}).`);
    }
    if (budgetCategories.has(category.id)) {
      throw new Error(`Budget en double pour « ${category.label} ».`);
    }
    budgetCategories.add(category.id);
    return {
      id: uniqueId(entry.id, 'import-budget', index, budgetIds),
      category: category.id,
      limit,
    };
  });

  const chargeIds = new Set<string>();
  const recurring: RecurringCharge[] = Array.isArray(raw.recurring)
    ? raw.recurring.map((entry, index) => {
        if (!isRecord(entry)) throw new Error(`Charge invalide (${index + 1}).`);
        const amount = cleanAmount(entry.amount);
        const frequencyValue = FREQUENCIES.find((item) => item.value === entry.frequency)?.value;
        const category = CATEGORIES.find(
          (item) => item.id === cleanText(entry.category, 'other_expense'),
        );
        if (
          amount === null ||
          !isISODate(entry.nextDate) ||
          !frequencyValue ||
          !category ||
          category.type !== 'expense' ||
          category.system
        ) {
          throw new Error(`Charge invalide (${index + 1}).`);
        }
        const dueDay = Number(entry.nextDate.slice(8, 10));
        const anchorDay =
          typeof entry.anchorDay === 'number' &&
          Number.isInteger(entry.anchorDay) &&
          entry.anchorDay >= 1 &&
          entry.anchorDay <= 31
            ? entry.anchorDay
            : dueDay;
        return {
          id: uniqueId(entry.id, 'import-charge', index, chargeIds),
          title: cleanText(entry.title, 'Charge') || 'Charge',
          amount,
          category: category.id,
          frequency: frequencyValue,
          nextDate: entry.nextDate,
          anchorDay,
          note: cleanText(entry.note) || undefined,
          createdAt:
            typeof entry.createdAt === 'string' && !Number.isNaN(Date.parse(entry.createdAt))
              ? entry.createdAt
              : new Date().toISOString(),
        };
      })
    : [];

  const rawSettings = isRecord(raw.settings) ? raw.settings : {};
  const currency = CURRENCIES.some((item) => item.code === rawSettings.currency)
    ? (rawSettings.currency as string)
    : DEFAULT_SETTINGS.currency;
  const theme =
    rawSettings.theme === 'dark' || rawSettings.theme === 'system' || rawSettings.theme === 'light'
      ? rawSettings.theme
      : DEFAULT_SETTINGS.theme;
  const settings: Settings = {
    name: cleanText(rawSettings.name, DEFAULT_SETTINGS.name) || DEFAULT_SETTINGS.name,
    currency,
    theme,
    soundEnabled:
      typeof rawSettings.soundEnabled === 'boolean'
        ? rawSettings.soundEnabled
        : DEFAULT_SETTINGS.soundEnabled,
    soundVolume:
      typeof rawSettings.soundVolume === 'number' && Number.isFinite(rawSettings.soundVolume)
        ? Math.max(0, Math.min(1, rawSettings.soundVolume))
        : DEFAULT_SETTINGS.soundVolume,
    pinHash: null,
  };

  const openingBalance =
    typeof raw.openingBalance === 'number' && Number.isFinite(raw.openingBalance)
      ? round2(raw.openingBalance)
      : 0;

  return {
    version: 1,
    isDemo: false,
    openingBalance,
    transactions,
    goals,
    budgets,
    recurring,
    settings,
  };
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Lecture du fichier impossible.'));
    reader.onload = () => {
      const result = String(reader.result ?? '');
      resolve(result.split(',')[1] ?? '');
    };
    reader.readAsDataURL(blob);
  });
}

/**
 * On Android, saves the file in the cache and opens the system share sheet.
 * On the web and on Windows, triggers a regular file download.
 */
export async function saveExportFile(
  filename: string,
  content: string,
  mimeType: string,
): Promise<'shared' | 'downloaded'> {
  const capacitor = (globalThis as unknown as { Capacitor?: { isNativePlatform?: () => boolean } })
    .Capacitor;
  if (capacitor?.isNativePlatform?.()) {
    try {
      const [{ Filesystem, Directory }, { Share }] = await Promise.all([
        import('@capacitor/filesystem'),
        import('@capacitor/share'),
      ]);
      const blob = new Blob([content], { type: mimeType });
      const base64 = await blobToBase64(blob);
      const written = await Filesystem.writeFile({
        path: filename,
        data: base64,
        directory: Directory.Cache,
      });
      await Share.share({
        title: filename,
        text: 'Export Compte Clair',
        url: written.uri,
        dialogTitle: 'Enregistrer ou partager',
      });
      return 'shared';
    } catch (error) {
      console.warn('Export natif indisponible, téléchargement classique.', error);
    }
  }

  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = 'noopener';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 5000);
  return 'downloaded';
}
