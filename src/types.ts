export type Scope = 'personal' | 'business';
export type EntryKind = 'task' | 'income' | 'expense' | 'subscription' | 'debt';
export type Recurrence = 'none' | 'monthly' | 'weekly';
export type TimeSlot = 'morning' | 'afternoon' | 'evening' | 'allday';

export interface CalendarEntry {
  id: string;
  title: string;
  date: string;
  time?: string;
  slot: TimeSlot;
  amount: number;
  kind: EntryKind;
  scope: Scope;
  recurrence: Recurrence;
  critical: boolean;
  notes?: string;
  paid?: boolean;
  settledDates?: string[];
}

export interface AppState {
  currency: string;
  balances: {
    personal: number;
    business: number;
  };
  profile: {
    personalName: string;
    businessName: string;
  };
  /** Active account for calendar / upcoming / day */
  activeScope: Scope;
  entries: CalendarEntry[];
}

export interface DayProjection {
  date: string;
  dayIncome: number;
  dayExpense: number;
  net: number;
  balanceAfter: number;
  entries: CalendarEntry[];
}

export interface AlertItem {
  entry: CalendarEntry;
  daysLeft: number;
  urgency: 'today' | 'soon' | 'week' | 'month' | 'later';
  balanceAfter: number;
}
