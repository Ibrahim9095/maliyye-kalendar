import { Trash2, AlertTriangle, Clock, Plus, Pencil, CheckCircle2 } from 'lucide-react';
import {
  AZ_MONTHS,
  entriesForDay,
  formatMoney,
  formatMoneyPlain,
  kindLabel,
  projectThroughDate,
  slotLabel,
  rootId,
} from '../lib/finance';
import type { AppState, CalendarEntry } from '../types';
import { startOfDay } from 'date-fns';

interface Props {
  state: AppState;
  entries: CalendarEntry[];
  balance: number;
  selected: Date;
  onDelete: (id: string) => void;
  onAdd: () => void;
  onEdit: (entry: CalendarEntry) => void;
}

export function DayPanel({
  state,
  entries,
  balance,
  selected,
  onDelete,
  onAdd,
  onEdit,
}: Props) {
  const list = entriesForDay(entries, selected);
  const proj = projectThroughDate(balance, entries, selected);
  const today = startOfDay(new Date());

  const groups: Record<string, CalendarEntry[]> = {
    morning: [],
    afternoon: [],
    evening: [],
    allday: [],
  };
  for (const e of list) groups[e.slot].push(e);

  function resolveRoot(e: CalendarEntry): CalendarEntry {
    const root = rootId(e.id);
    return state.entries.find((x) => x.id === root) || e;
  }

  return (
    <section className="tab-panel day-panel">
      <header className="page-head">
        <div>
          <p className="eyebrow">Seçilmiş gün</p>
          <h2>
            {selected.getDate()} {AZ_MONTHS[selected.getMonth()]}
          </h2>
          <p className="page-sub">{selected.getFullYear()}</p>
        </div>
        <button type="button" className="primary-btn compact" onClick={onAdd}>
          <Plus size={14} /> Əlavə
        </button>
      </header>

      <div className="projection-box">
        <div className="proj-row">
          <span>Bu gün gəlir</span>
          <strong className="in">{formatMoney(proj.dayIncome, state.currency)}</strong>
        </div>
        <div className="proj-row">
          <span>Bu gün xərc</span>
          <strong className="out">{formatMoney(proj.dayExpense, state.currency)}</strong>
        </div>
        <div className="proj-row total">
          <span>
            <Clock size={14} /> Proqnoz balans
          </span>
          <strong className={proj.balanceAfter < 0 ? 'out' : 'in'}>
            {formatMoneyPlain(proj.balanceAfter, state.currency)}
          </strong>
        </div>
        <p className="hint">
          Başlanğıc {formatMoneyPlain(balance, state.currency)}.
          {selected.getTime() > today.getTime()
            ? ' Yalnız bu günə qədərki axınlar.'
            : selected.getTime() < today.getTime()
              ? ' Keçmiş gün — cari balans dəyişmir.'
              : ' Bu günün açıq axınları daxildir.'}
        </p>
      </div>

      {list.length === 0 ? (
        <div className="empty-card">
          <div className="empty-illus" aria-hidden>
            ✦
          </div>
          <h3>Qeyd yoxdur</h3>
          <p>Bu günə xərc, gəlir və ya tapşırıq əlavə edin.</p>
          <button type="button" className="primary-btn" onClick={onAdd}>
            <Plus size={16} /> Əlavə et
          </button>
        </div>
      ) : (
        <div className="slot-groups">
          {(['morning', 'afternoon', 'evening', 'allday'] as const).map((slot) => {
            if (!groups[slot].length) return null;
            return (
              <div key={slot} className="slot-group">
                <h3>{slotLabel(slot)}</h3>
                <ul>
                  {groups[slot].map((e) => (
                    <li
                      key={e.id}
                      className={`entry-card ${e.critical && !e.paid ? 'critical' : ''} ${e.paid ? 'settled' : ''}`}
                    >
                      <div className="entry-main">
                        <div className="entry-title-row">
                          {e.paid ? (
                            <CheckCircle2 size={14} className="ok-icon" />
                          ) : (
                            e.critical && <AlertTriangle size={14} className="crit-icon" />
                          )}
                          <strong>{e.title}</strong>
                        </div>
                        <div className="entry-meta">
                          <span className="tag">{kindLabel(e.kind)}</span>
                          {e.paid && <span className="tag settled-tag">Oturyub</span>}
                          {e.time && <span className="tag">{e.time}</span>}
                          {e.recurrence !== 'none' && (
                            <span className="tag">
                              {e.recurrence === 'monthly' ? 'Hər ay' : 'Hər həftə'}
                            </span>
                          )}
                        </div>
                        {e.notes && <p className="entry-notes">{e.notes}</p>}
                      </div>
                      <div className="entry-side">
                        {e.amount !== 0 ? (
                          <span className={`amount ${e.amount > 0 ? 'in' : 'out'}`}>
                            {formatMoney(e.amount, state.currency)}
                          </span>
                        ) : (
                          <span className="amount task">Tapşırıq</span>
                        )}
                        <div className="entry-actions">
                          <button
                            type="button"
                            className="icon-btn"
                            onClick={() => onEdit(resolveRoot(e))}
                            aria-label="Redaktə"
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            type="button"
                            className="icon-btn danger"
                            onClick={() => onDelete(e.id)}
                            aria-label="Sil"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
