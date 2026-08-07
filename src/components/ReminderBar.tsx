import { approachingReminders, formatMoney, urgencyLabel } from '../lib/finance';
import type { CalendarEntry } from '../types';

export function ReminderBar({
  entries,
  balance,
  currency,
}: {
  entries: CalendarEntry[];
  balance: number;
  currency: string;
}) {
  const items = approachingReminders(entries, balance, 7).slice(0, 4);
  if (!items.length) return null;

  return (
    <div className="reminder-bar">
      <div className="reminder-track">
        {items.map((a) => (
          <div key={a.entry.id} className={`reminder-chip urgency-${a.urgency}`}>
            <span className="when">{urgencyLabel(a.urgency, a.daysLeft)}</span>
            <span className="what">{a.entry.title}</span>
            <span className={a.entry.amount > 0 ? 'in' : 'out'}>
              {formatMoney(a.entry.amount, currency)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
