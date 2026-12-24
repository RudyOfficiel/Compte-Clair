import { getCurrency } from '../data/catalog';

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/** Formats a positive value with the chosen currency, without any sign. */
export function formatMoney(value: number, currency: string): string {
  const meta = getCurrency(currency);
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: meta.code,
    minimumFractionDigits: meta.decimals,
    maximumFractionDigits: meta.decimals,
  }).format(Math.abs(value));
}

/** Formats a balance. Negative amounts get a true minus sign and are styled separately. */
export function formatBalance(value: number, currency: string): string {
  const rounded = round2(value);
  if (rounded < 0) return `−${formatMoney(rounded, currency)}`;
  return formatMoney(rounded, currency);
}

export function formatSignedMoney(value: number, type: 'income' | 'expense', currency: string): string {
  if (value < 0) return formatBalance(value, currency);
  return `${type === 'income' ? '+' : '−'}${formatMoney(value, currency)}`;
}

/** Signed net value: + for a surplus, true minus for a deficit, no sign for zero. */
export function formatSignedValue(value: number, currency: string): string {
  const rounded = round2(value);
  if (rounded > 0.004) return `+${formatMoney(rounded, currency)}`;
  return formatBalance(rounded, currency);
}

export function formatCompactMoney(value: number, currency: string): string {
  const meta = getCurrency(currency);
  const abs = Math.abs(value);
  const sign = value < 0 ? '−' : '';
  const gap = /^[A-Za-z]/.test(meta.symbol) ? ' ' : '';
  if (abs >= 1000000) {
    return `${sign}${(abs / 1000000).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} M${gap}${meta.symbol}`;
  }
  if (abs >= 1000) {
    return `${sign}${(abs / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} k${gap}${meta.symbol}`;
  }
  return `${sign}${Math.round(abs).toLocaleString('fr-FR')} ${meta.symbol}`;
}

export function currencySymbol(currency: string): string {
  return getCurrency(currency).symbol;
}

/** Accepts "1 234,56", "1234.56", "12,5" and returns a rounded number or NaN. */
export function parseAmount(raw: string): number {
  if (!raw) return NaN;
  const cleaned = raw
    .replace(/\s|\u00a0|\u202f/g, '')
    .replace(/[^\d.,-]/g, '')
    .replace(',', '.');
  if (!cleaned || cleaned === '-' || cleaned === '.') return NaN;
  const value = Number(cleaned);
  if (!Number.isFinite(value)) return NaN;
  return round2(value);
}

export function percent(value: number, total: number): number {
  if (total <= 0) return 0;
  return Math.max(0, Math.round((value / total) * 100));
}

export function initials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2);
  if (parts.length === 0) return 'CC';
  return parts.map((part) => part[0]?.toUpperCase() ?? '').join('');
}

export function greeting(date: Date = new Date()): string {
  const hour = date.getHours();
  if (hour < 6) return 'Bonne nuit';
  if (hour < 18) return 'Bonjour';
  return 'Bonsoir';
}

export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count > 1 ? plural : singular}`;
}
