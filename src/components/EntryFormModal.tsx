import { useState } from 'react';
import type { CalendarEntry, EntryKind, Recurrence, Scope, TimeSlot } from '../types';
import { toISODate } from '../lib/finance';
import { ChevronDown, X } from 'lucide-react';

interface Props {
  defaultDate: Date;
  defaultScope?: Scope;
  initial?: CalendarEntry | null;
  onClose: () => void;
  onSave: (entry: Omit<CalendarEntry, 'id'>, editId?: string) => void;
  onDelete?: (id: string) => void;
}

export function EntryFormModal({
  defaultDate,
  defaultScope = 'personal',
  initial,
  onClose,
  onSave,
  onDelete,
}: Props) {
  const isEdit = Boolean(initial);
  const [title, setTitle] = useState(initial?.title || '');
  const [date, setDate] = useState(initial?.date || toISODate(defaultDate));
  const [time, setTime] = useState(initial?.time || '09:00');
  const [slot, setSlot] = useState<TimeSlot>(initial?.slot || 'morning');
  const [direction, setDirection] = useState<'expense' | 'income' | 'task'>(() => {
    if (!initial) return 'task';
    if (initial.kind === 'task') return 'task';
    if (initial.amount > 0) return 'income';
    return 'expense';
  });
  const [amount, setAmount] = useState(
    initial && initial.amount !== 0 ? String(Math.abs(initial.amount)) : '',
  );
  const [taskMoney, setTaskMoney] = useState<'none' | 'expense' | 'income'>(() => {
    if (!initial || initial.kind !== 'task' || initial.amount === 0) return 'none';
    return initial.amount > 0 ? 'income' : 'expense';
  });
  const [kind, setKind] = useState<EntryKind>(initial?.kind || 'task');
  const [scope, setScope] = useState<Scope>(initial?.scope || defaultScope);
  const [recurrence, setRecurrence] = useState<Recurrence>(initial?.recurrence || 'none');
  const [critical, setCritical] = useState(initial?.critical || false);
  const [notes, setNotes] = useState(initial?.notes || '');
  const [moreOpen, setMoreOpen] = useState(
    Boolean(initial?.notes || (initial && initial.recurrence !== 'none')),
  );

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;

    let amt = 0;
    let finalKind: EntryKind = kind;

    if (direction === 'task') {
      finalKind = 'task';
      const raw = Number(amount) || 0;
      if (taskMoney === 'none' || raw === 0) amt = 0;
      else if (taskMoney === 'expense') amt = -Math.abs(raw);
      else amt = Math.abs(raw);
    } else if (direction === 'expense') {
      amt = -Math.abs(Number(amount) || 0);
      finalKind = kind === 'income' || kind === 'task' ? 'expense' : kind;
    } else {
      amt = Math.abs(Number(amount) || 0);
      finalKind = 'income';
    }

    onSave(
      {
        title: title.trim(),
        date,
        time,
        slot,
        amount: amt,
        kind: finalKind,
        scope,
        recurrence,
        critical,
        notes: notes.trim() || undefined,
        paid: initial?.paid,
        settledDates: initial?.settledDates,
      },
      initial?.id,
    );
    onClose();
  }

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <form
        className="sheet sheet-entry"
        onClick={(e) => e.stopPropagation()}
        onSubmit={submit}
      >
        <div className="sheet-grab" />
        <header className="sheet-head sheet-head-compact">
          <div>
            <p className="eyebrow">{isEdit ? 'Redaktə' : 'Yeni'}</p>
            <h2>{isEdit ? 'Qeydi yenilə' : 'Qeyd əlavə et'}</h2>
          </div>
          <button type="button" className="icon-btn sheet-close" onClick={onClose} aria-label="Bağla">
            <X size={18} />
          </button>
        </header>

        <div className="sheet-body sheet-body-fit">
          <div className={`seg seg-3 tone-${direction}`}>
            {(
              [
                ['task', 'Tapşırıq'],
                ['expense', 'Xərc'],
                ['income', 'Gəlir'],
              ] as const
            ).map(([v, label]) => (
              <button
                key={v}
                type="button"
                className={direction === v ? 'active' : ''}
                onClick={() => {
                  setDirection(v);
                  if (v === 'income') setKind('income');
                  if (v === 'expense') setKind('expense');
                  if (v === 'task') {
                    setKind('task');
                    setTaskMoney('none');
                  }
                }}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="form-grid form-grid-compact">
            <label className="field span-2">
              <span>Başlıq</span>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  direction === 'task'
                    ? 'Məs: görüş, tapşırıq...'
                    : 'Məs: kirayə, ödəniş...'
                }
                required
                autoFocus
              />
            </label>

            <label className="field">
              <span>Tarix</span>
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
            </label>

            <label className="field">
              <span>Hesab</span>
              <select value={scope} onChange={(e) => setScope(e.target.value as Scope)}>
                <option value="personal">Şəxsi</option>
                <option value="business">Şirkət</option>
              </select>
            </label>

            {direction === 'task' && (
              <>
                <label className="field span-2">
                  <span>Tapşırıqda məbləğ</span>
                  <select
                    value={taskMoney}
                    onChange={(e) => setTaskMoney(e.target.value as 'none' | 'expense' | 'income')}
                  >
                    <option value="none">Yoxdur</option>
                    <option value="expense">Xərc var</option>
                    <option value="income">Gəlir var</option>
                  </select>
                </label>
                {taskMoney !== 'none' && (
                  <label className="field span-2">
                    <span>Məbləğ (AZN)</span>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      placeholder="0"
                    />
                  </label>
                )}
              </>
            )}

            {direction !== 'task' && (
              <label className="field">
                <span>Məbləğ (AZN)</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0"
                  required
                />
              </label>
            )}

            {direction === 'expense' && (
              <label className="field">
                <span>Növ</span>
                <select value={kind} onChange={(e) => setKind(e.target.value as EntryKind)}>
                  <option value="expense">Xərc</option>
                  <option value="subscription">Abunə</option>
                  <option value="debt">Borc</option>
                </select>
              </label>
            )}

            <label className={`toggle-row toggle-row-compact ${critical ? 'on' : ''}`}>
              <input
                type="checkbox"
                checked={critical}
                onChange={(e) => setCritical(e.target.checked)}
              />
              <span className="toggle-ui" aria-hidden />
              <span className="toggle-text">
                <strong>{direction === 'task' ? 'Kritik / son tarix' : 'Kritik alarm'}</strong>
              </span>
            </label>
          </div>

          <button
            type="button"
            className={`more-toggle${moreOpen ? ' open' : ''}`}
            onClick={() => setMoreOpen((v) => !v)}
            aria-expanded={moreOpen}
          >
            Əlavə seçimlər
            <ChevronDown size={16} />
          </button>

          {moreOpen && (
            <div className="form-grid form-grid-compact more-panel">
              <label className="field">
                <span>Saat</span>
                <input type="time" value={time} onChange={(e) => setTime(e.target.value)} />
              </label>
              <label className="field">
                <span>Vaxt dilimi</span>
                <select value={slot} onChange={(e) => setSlot(e.target.value as TimeSlot)}>
                  <option value="morning">Səhər</option>
                  <option value="afternoon">Günorta</option>
                  <option value="evening">Axşam</option>
                  <option value="allday">Bütün gün</option>
                </select>
              </label>
              <label className="field span-2">
                <span>Təkrar</span>
                <select
                  value={recurrence}
                  onChange={(e) => setRecurrence(e.target.value as Recurrence)}
                >
                  <option value="none">Bir dəfə</option>
                  <option value="monthly">Hər ay</option>
                  <option value="weekly">Hər həftə</option>
                </select>
              </label>
              <label className="field span-2">
                <span>Qeyd</span>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Əlavə detal..."
                />
              </label>
            </div>
          )}
        </div>

        <footer className="sheet-foot">
          {isEdit && onDelete && initial && (
            <button
              type="button"
              className="ghost-btn danger-text"
              onClick={() => {
                onDelete(initial.id);
                onClose();
              }}
            >
              Sil
            </button>
          )}
          <div className="spacer" />
          <button type="button" className="ghost-btn" onClick={onClose}>
            Ləğv
          </button>
          <button type="submit" className="primary-btn">
            {isEdit ? 'Yenilə' : 'Saxla'}
          </button>
        </footer>
      </form>
    </div>
  );
}
