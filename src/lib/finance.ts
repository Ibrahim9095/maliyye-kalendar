import {
  addMonths,
  addWeeks,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isBefore,
  isSameDay,
  isSameMonth,
  parseISO,
  startOfDay,
  startOfMonth,
  startOfWeek,
  differenceInCalendarDays,
} from 'date-fns';
import type { AlertItem, CalendarEntry, DayProjection } from '../types';

export const AZ_WEEKDAYS = ['B.e', 'Ç.a', 'Ç', 'C.a', 'C', 'Ş', 'B'];
export const AZ_MONTHS = [
  'Yanvar',
  'Fevral',
  'Mart',
  'Aprel',
  'May',
  'İyun',
  'İyul',
  'Avqust',
  'Sentyabr',
  'Oktyabr',
  'Noyabr',
  'Dekabr',
];

export function formatMoney(amount: number, currency = 'AZN'): string {
  const sign = amount > 0 ? '+' : amount < 0 ? '−' : '';
  const abs = Math.abs(amount);
  return `${sign}${abs.toLocaleString('az-AZ', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })} ${currency}`;
}

export function formatMoneyPlain(amount: number, currency = 'AZN'): string {
  return `${amount.toLocaleString('az-AZ', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })} ${currency}`;
}

export function toISODate(d: Date): string {
  return format(d, 'yyyy-MM-dd');
}

export function parseDate(iso: string): Date {
  return startOfDay(parseISO(iso));
}

function inRange(day: Date, rangeStart: Date, rangeEnd: Date): boolean {
  return (
    differenceInCalendarDays(day, rangeStart) >= 0 &&
    differenceInCalendarDays(rangeEnd, day) >= 0
  );
}

function isSettled(entry: CalendarEntry, date: string): boolean {
  if (entry.paid) return true;
  return (entry.settledDates || []).includes(date);
}

/** Expand recurring entries into concrete occurrences within a range */
export function expandEntries(
  entries: CalendarEntry[],
  rangeStart: Date,
  rangeEnd: Date,
  opts: { includeSettled?: boolean } = {},
): CalendarEntry[] {
  const includeSettled = opts.includeSettled ?? false;
  const start = startOfDay(rangeStart);
  const end = startOfDay(rangeEnd);
  const result: CalendarEntry[] = [];

  for (const entry of entries) {
    const base = parseDate(entry.date);

    if (entry.recurrence === 'none') {
      if (!inRange(base, start, end)) continue;
      const settled = isSettled(entry, entry.date);
      if (settled && !includeSettled) continue;
      result.push({ ...entry, paid: settled });
      continue;
    }

    let cursor = base;
    if (isBefore(cursor, start)) {
      let guard = 0;
      while (isBefore(cursor, start) && guard < 500) {
        cursor = entry.recurrence === 'monthly' ? addMonths(cursor, 1) : addWeeks(cursor, 1);
        guard += 1;
      }
    }

    let guard = 0;
    while (!isBefore(end, cursor) && guard < 500) {
      const iso = toISODate(cursor);
      if (inRange(cursor, start, end)) {
        const settled = isSettled(entry, iso);
        if (!settled || includeSettled) {
          result.push({
            ...entry,
            id: `${entry.id}__${iso}`,
            date: iso,
            paid: settled,
          });
        }
      }
      cursor = entry.recurrence === 'monthly' ? addMonths(cursor, 1) : addWeeks(cursor, 1);
      guard += 1;
    }
  }

  return result;
}

export function getMonthGrid(month: Date): Date[] {
  const start = startOfWeek(startOfMonth(month), { weekStartsOn: 1 });
  const end = endOfWeek(endOfMonth(month), { weekStartsOn: 1 });
  return eachDayOfInterval({ start, end });
}

/** Day list for UI — includes settled (ödənilib) so data doesn't "vanish" */
export function entriesForDay(allEntries: CalendarEntry[], day: Date): CalendarEntry[] {
  const monthStart = startOfMonth(day);
  const monthEnd = endOfMonth(day);
  return expandEntries(allEntries, monthStart, monthEnd, { includeSettled: true })
    .filter((e) => isSameDay(parseDate(e.date), day))
    .sort((a, b) => {
      const slotOrder = { morning: 0, afternoon: 1, evening: 2, allday: 3 };
      const sa = slotOrder[a.slot] - slotOrder[b.slot];
      if (sa !== 0) return sa;
      return (a.time || '').localeCompare(b.time || '');
    });
}

/**
 * From CURRENT balance only, apply unpaid cashflows from today through asOf (inclusive).
 * Future income on day 18 does NOT affect balance when viewing day 17.
 */
export function projectThroughDate(
  balance: number,
  entries: CalendarEntry[],
  asOf: Date,
  excludeIds: Set<string> = new Set(),
): DayProjection {
  const today = startOfDay(new Date());
  const end = startOfDay(asOf);

  if (isBefore(end, today)) {
    const dayEntries = entriesForDay(entries, end);
    const dayIncome = dayEntries.filter((e) => e.amount > 0).reduce((s, e) => s + e.amount, 0);
    const dayExpense = dayEntries.filter((e) => e.amount < 0).reduce((s, e) => s + e.amount, 0);
    return {
      date: toISODate(end),
      dayIncome,
      dayExpense,
      net: dayIncome + dayExpense,
      balanceAfter: balance,
      entries: dayEntries,
    };
  }

  const expanded = expandEntries(
    entries.filter((e) => e.amount !== 0),
    today,
    end,
  ).filter((e) => {
    const rid = e.id.split('__')[0];
    return !excludeIds.has(e.id) && !excludeIds.has(rid);
  });

  const dayEntries = expanded.filter((e) => isSameDay(parseDate(e.date), end));
  const totalNet = expanded.reduce((s, e) => s + e.amount, 0);
  const dayIncome = dayEntries.filter((e) => e.amount > 0).reduce((s, e) => s + e.amount, 0);
  const dayExpense = dayEntries.filter((e) => e.amount < 0).reduce((s, e) => s + e.amount, 0);

  return {
    date: toISODate(end),
    dayIncome,
    dayExpense,
    net: dayIncome + dayExpense,
    balanceAfter: balance + totalNet,
    entries: dayEntries,
  };
}

export function monthSummary(
  entries: CalendarEntry[],
  month: Date,
  includeSettled = false,
) {
  const start = startOfMonth(month);
  const end = endOfMonth(month);
  const expanded = expandEntries(
    entries.filter((e) => e.amount !== 0),
    start,
    end,
    { includeSettled },
  );
  const income = expanded.filter((e) => e.amount > 0).reduce((s, e) => s + e.amount, 0);
  const expense = expanded.filter((e) => e.amount < 0).reduce((s, e) => s + e.amount, 0);
  return { income, expense, net: income + expense, count: expanded.length };
}

/** Settled + open month stats for an account scope */
export function scopeMonthStats(entries: CalendarEntry[], month: Date) {
  const summary = monthSummary(entries, month, true);
  return {
    income: summary.income,
    expense: Math.abs(summary.expense),
    profit: summary.net,
    count: summary.count,
  };
}


/**
 * Upcoming: critical expenses, incomes, and critical tasks (deadlines).
 * Each cashflow item gets progressive balanceAfter from current balance.
 */
export function buildAlerts(entries: CalendarEntry[], balance: number, from = new Date()): AlertItem[] {
  const start = startOfDay(from);
  const nearEnd = addMonths(start, 3);
  const farEnd = addMonths(start, 14);

  const criticalExpenses = entries.filter(
    (e) => e.critical && e.amount < 0 && !(e.paid && e.recurrence === 'none'),
  );
  const incomes = entries.filter(
    (e) => e.amount > 0 && !(e.paid && e.recurrence === 'none'),
  );
  // Deadline tasks (with or without money)
  const criticalTasks = entries.filter(
    (e) =>
      e.critical &&
      e.kind === 'task' &&
      e.amount === 0 &&
      !(e.paid && e.recurrence === 'none'),
  );

  const expanded = [
    ...expandEntries(criticalExpenses, start, nearEnd),
    ...expandEntries(
      criticalExpenses.filter((e) => e.recurrence === 'none'),
      start,
      farEnd,
    ),
    ...expandEntries(incomes, start, nearEnd),
    ...expandEntries(
      incomes.filter((e) => e.recurrence === 'none'),
      start,
      farEnd,
    ),
    ...expandEntries(criticalTasks, start, nearEnd),
    ...expandEntries(
      criticalTasks.filter((e) => e.recurrence === 'none'),
      start,
      farEnd,
    ),
  ];

  // Dedupe by id
  const seen = new Set<string>();
  const unique = expanded.filter((e) => {
    if (seen.has(e.id)) return false;
    seen.add(e.id);
    return true;
  });

  const sorted = unique
    .map((entry) => {
      const daysLeft = differenceInCalendarDays(parseDate(entry.date), start);
      let urgency: AlertItem['urgency'] = 'later';
      if (daysLeft <= 0) urgency = 'today';
      else if (daysLeft <= 3) urgency = 'soon';
      else if (daysLeft <= 7) urgency = 'week';
      else if (daysLeft <= 30) urgency = 'month';
      return { entry, daysLeft, urgency, balanceAfter: 0 };
    })
    .filter((a) => a.daysLeft >= 0)
    .sort((a, b) => {
      if (a.daysLeft !== b.daysLeft) return a.daysLeft - b.daysLeft;
      const ta = a.entry.time || '';
      const tb = b.entry.time || '';
      if (ta !== tb) return ta.localeCompare(tb);
      return a.entry.amount - b.entry.amount;
    });

  let running = balance;
  return sorted.map((a) => {
    running += a.entry.amount;
    return { ...a, balanceAfter: running };
  });
}

export function approachingReminders(
  entries: CalendarEntry[],
  balance: number,
  withinDays = 7,
) {
  return buildAlerts(entries, balance).filter((a) => a.daysLeft <= withinDays);
}

export function dayTotals(all: CalendarEntry[], day: Date) {
  const list = entriesForDay(all, day);
  const open = list.filter((e) => !e.paid);
  const income = open.filter((e) => e.amount > 0).reduce((s, e) => s + e.amount, 0);
  const expense = open.filter((e) => e.amount < 0).reduce((s, e) => s + e.amount, 0);
  return { income, expense, net: income + expense, list, open };
}

export function isInMonth(day: Date, month: Date) {
  return isSameMonth(day, month);
}

export function slotLabel(slot: CalendarEntry['slot']): string {
  switch (slot) {
    case 'morning':
      return 'Səhər';
    case 'afternoon':
      return 'Günorta';
    case 'evening':
      return 'Axşam';
    default:
      return 'Bütün gün';
  }
}

export function kindLabel(kind: CalendarEntry['kind']): string {
  switch (kind) {
    case 'income':
      return 'Gəlir';
    case 'expense':
      return 'Xərc';
    case 'subscription':
      return 'Abunə';
    case 'debt':
      return 'Borc';
    default:
      return 'Tapşırıq';
  }
}

export function urgencyLabel(u: AlertItem['urgency'], days: number): string {
  if (u === 'today') return 'Bu gün';
  if (days === 1) return 'Sabah';
  if (u === 'soon') return `${days} günə`;
  if (u === 'week') return `${days} günə`;
  if (u === 'month') return `${days} günə`;
  return `${days} günə`;
}

export function rootId(id: string): string {
  return id.split('__')[0];
}

export { isSameDay };
