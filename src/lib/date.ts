export function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

export function toISODate(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function todayISO(): string {
  return toISODate(new Date());
}

export function parseISODate(iso: string): Date {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, (month || 1) - 1, day || 1, 12, 0, 0, 0);
}

export function monthKey(isoOrDate: string | Date): string {
  const date = typeof isoOrDate === 'string' ? parseISODate(isoOrDate) : isoOrDate;
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}`;
}

export function monthKeyOffset(offset: number, from: Date = new Date()): string {
  return monthKey(new Date(from.getFullYear(), from.getMonth() + offset, 1));
}

export function addDays(iso: string, days: number): string {
  const date = parseISODate(iso);
  date.setDate(date.getDate() + days);
  return toISODate(date);
}

export function daysInMonth(year: number, monthIndex: number): number {
  return new Date(year, monthIndex + 1, 0).getDate();
}

export function addMonths(iso: string, months: number): string {
  const date = parseISODate(iso);
  return addMonthsAnchored(iso, months, date.getDate());
}

/** Adds months while keeping an explicit anchor day (e.g. 31 -> 28 Feb -> 31 Mar). */
export function addMonthsAnchored(iso: string, months: number, anchorDay: number): string {
  const date = parseISODate(iso);
  const target = new Date(date.getFullYear(), date.getMonth() + months, 1, 12);
  target.setDate(Math.min(Math.max(1, anchorDay), daysInMonth(target.getFullYear(), target.getMonth())));
  return toISODate(target);
}

export function addYears(iso: string, years: number): string {
  return addYearsAnchored(iso, years, parseISODate(iso).getDate());
}

export function addYearsAnchored(iso: string, years: number, anchorDay: number): string {
  const date = parseISODate(iso);
  const target = new Date(date.getFullYear() + years, date.getMonth(), 1, 12);
  target.setDate(Math.min(Math.max(1, anchorDay), daysInMonth(target.getFullYear(), target.getMonth())));
  return toISODate(target);
}

/** Whole calendar days from today until the chosen date (negative if past). */
export function daysUntil(iso: string, from: Date = new Date()): number {
  const [year, month, day] = iso.split('-').map(Number);
  const start = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
  const end = Date.UTC(year, (month || 1) - 1, day || 1);
  return Math.round((end - start) / 86400000);
}

export function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function safeDate(iso: string): Date | null {
  if (!iso) return null;
  const date = parseISODate(iso);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatDateLong(iso: string): string {
  const date = safeDate(iso) ?? new Date();
  return capitalize(
    new Intl.DateTimeFormat('fr-FR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(date),
  );
}

export function formatDateShort(iso: string): string {
  const date = safeDate(iso);
  if (!date) return '';
  return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }).format(date);
}

export function formatDayMonth(iso: string): string {
  const date = safeDate(iso);
  if (!date) return '';
  return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' }).format(date);
}

export function formatMonthYear(isoOrDate: string | Date): string {
  const date = typeof isoOrDate === 'string' ? parseISODate(isoOrDate) : isoOrDate;
  return capitalize(
    new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' }).format(date),
  );
}

export function formatMonthShort(date: Date): string {
  return capitalize(new Intl.DateTimeFormat('fr-FR', { month: 'short' }).format(date).replace('.', ''));
}

export function formatMonthShortFromKey(key: string): string {
  const [year, month] = key.split('-').map(Number);
  return formatMonthShort(new Date(year, (month || 1) - 1, 1));
}

export function relativeDayLabel(iso: string, today: string = todayISO()): string {
  if (iso === today) return "Aujourd'hui";
  if (iso === addDays(today, -1)) return 'Hier';
  const date = parseISODate(iso);
  const current = parseISODate(today);
  const sameYear = date.getFullYear() === current.getFullYear();
  const label = new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    ...(sameYear ? {} : { year: 'numeric' as const }),
  }).format(date);
  return capitalize(label);
}

export function dueLabel(iso: string, from: Date = new Date()): string {
  const days = daysUntil(iso, from);
  if (days < 0) {
    const n = Math.abs(days);
    return `En retard de ${n} jour${n > 1 ? 's' : ''}`;
  }
  if (days === 0) return "Aujourd'hui";
  if (days === 1) return 'Demain';
  if (days <= 30) return `Dans ${days} jours`;
  const months = Math.round(days / 30);
  return `Dans ${months} mois`;
}

export function goalDeadlineLabel(deadline?: string): string {
  if (!deadline) return 'Sans date limite';
  const days = daysUntil(deadline);
  if (days < 0) return `Échéance dépassée · ${formatDateShort(deadline)}`;
  if (days === 0) return "Échéance aujourd'hui";
  if (days <= 45) return `Dans ${days} jour${days > 1 ? 's' : ''} · ${formatDateShort(deadline)}`;
  const months = Math.max(1, Math.round(days / 30.44));
  return `Dans ${months} mois · ${formatDateShort(deadline)}`;
}

/** How many whole-ish months remain before a deadline (null if none or passed). */
export function monthsUntilDeadline(deadline?: string, from: Date = new Date()): number | null {
  if (!deadline) return null;
  const end = parseISODate(deadline);
  const start = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  if (end.getTime() < start.getTime()) return null;
  const months =
    (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth());
  const daysDiff = end.getDate() - start.getDate();
  return Math.max(1, months + (daysDiff > 0 ? 1 : 0));
}
