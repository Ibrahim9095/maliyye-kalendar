import { ChevronLeft, ChevronRight, Plus, Building2, User } from 'lucide-react';
import { addMonths, startOfDay, isBefore } from 'date-fns';
import {
  AZ_MONTHS,
  AZ_WEEKDAYS,
  dayTotals,
  formatMoney,
  formatMoneyPlain,
  getMonthGrid,
  isInMonth,
  isSameDay,
  monthSummary,
  projectThroughDate,
  toISODate,
} from '../lib/finance';
import type { AppState, CalendarEntry, Scope } from '../types';
import { useRef, useState } from 'react';

interface Props {
  state: AppState;
  entries: CalendarEntry[];
  balance: number;
  month: Date;
  selected: Date;
  otherScopeCount: number;
  onMonthChange: (d: Date) => void;
  onSelect: (d: Date) => void;
  onOpenDay: (d: Date) => void;
  onAdd: () => void;
  onBalanceEdit: () => void;
  onScopeChange: (scope: Scope) => void;
}

export function CalendarView({
  state,
  entries,
  balance,
  month,
  selected,
  otherScopeCount,
  onMonthChange,
  onSelect,
  onOpenDay,
  onAdd,
  onBalanceEdit,
  onScopeChange,
}: Props) {
  const lastTap = useRef<{ key: string; t: number }>({ key: '', t: 0 });

  function handleDayTap(day: Date) {
    const key = toISODate(day);
    const now = Date.now();
    if (lastTap.current.key === key && now - lastTap.current.t < 380) {
      lastTap.current = { key: '', t: 0 };
      onOpenDay(day);
      return;
    }
    lastTap.current = { key, t: now };
    onSelect(day);
  }
  const grid = getMonthGrid(month);
  const summary = monthSummary(entries, month, true);
  const today = startOfDay(new Date());
  const projection = projectThroughDate(balance, entries, selected);
  const accountName =
    state.activeScope === 'business'
      ? state.profile.businessName
      : state.profile.personalName;

  return (
    <section className="tab-panel calendar-panel">
      <header className="app-header">
        <div>
          <p className="brand">Ledger</p>
          <h1>
            {AZ_MONTHS[month.getMonth()]} {month.getFullYear()}
          </h1>
        </div>
        <button type="button" className="balance-chip" onClick={onBalanceEdit}>
          <span className="balance-chip-label">
            {state.activeScope === 'business' ? 'Mənfəət' : 'Balans'}
          </span>
          {formatMoneyPlain(balance, state.currency)}
        </button>
      </header>

      <div className="mini-scope-switch">
        <button
          type="button"
          className={state.activeScope === 'personal' ? 'active' : ''}
          onClick={() => onScopeChange('personal')}
        >
          <User size={14} /> Şəxsi
        </button>
        <button
          type="button"
          className={state.activeScope === 'business' ? 'active' : ''}
          onClick={() => onScopeChange('business')}
        >
          <Building2 size={14} /> Şirkət
          {state.activeScope === 'personal' && otherScopeCount > 0 && (
            <em className="count-dot">{otherScopeCount}</em>
          )}
        </button>
      </div>
      <p className="scope-line">
        İndi: <strong>{accountName}</strong>
        {otherScopeCount > 0 && state.activeScope === 'business' && (
          <span> · digər hesabda {otherScopeCount} qeyd</span>
        )}
        {otherScopeCount > 0 && state.activeScope === 'personal' && (
          <span> · şirkətdə {otherScopeCount} qeyd</span>
        )}
      </p>

      <div className="proj-banner">
        <div>
          <span>Seçilmiş günə qədər</span>
          <strong className={projection.balanceAfter < 0 ? 'out' : ''}>
            {formatMoneyPlain(projection.balanceAfter, state.currency)}
          </strong>
        </div>
        <p>
          1 toxunuş — seç. 2 dəfə toxun — Gün səhifəsi. Gələcək gəlir işarələnənə qədər
          balansa oturmur.
        </p>
      </div>

      <div className="month-toolbar">
        <div className="nav-arrows">
          <button
            type="button"
            className="icon-btn"
            onClick={() => onMonthChange(addMonths(month, -1))}
            aria-label="Əvvəlki ay"
          >
            <ChevronLeft size={18} />
          </button>
          <button
            type="button"
            className="ghost-btn"
            onClick={() => {
              onMonthChange(today);
              onSelect(today);
            }}
          >
            Bu ay
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={() => onMonthChange(addMonths(month, 1))}
            aria-label="Növbəti ay"
          >
            <ChevronRight size={18} />
          </button>
        </div>
        <button type="button" className="primary-btn compact" onClick={onAdd}>
          <Plus size={16} /> Əlavə
        </button>
      </div>

      <div className="month-stats">
        <span className="stat in">{formatMoney(summary.income, state.currency)}</span>
        <span className="stat out">{formatMoney(summary.expense, state.currency)}</span>
      </div>

      <div className="weekday-row">
        {AZ_WEEKDAYS.map((d) => (
          <div key={d} className="weekday">
            {d}
          </div>
        ))}
      </div>

      <div className="day-grid">
        {grid.map((day) => {
          const { income, expense, list } = dayTotals(entries, day);
          const inMonth = isInMonth(day, month);
          const isToday = isSameDay(day, today);
          const isSelected = isSameDay(day, selected);
          const proj = projectThroughDate(balance, entries, day);
          const critical = list.some((e) => e.critical && e.amount < 0 && !e.paid);
          const hasItems = list.length > 0;

          return (
            <button
              key={toISODate(day)}
              type="button"
              className={[
                'day-cell',
                !inMonth && 'muted',
                isToday && 'today',
                isSelected && 'selected',
                critical && 'has-critical',
                hasItems && 'has-items',
                proj.balanceAfter < balance && inMonth && !isBefore(day, today) && 'risk',
              ]
                .filter(Boolean)
                .join(' ')}
              onClick={() => handleDayTap(day)}
              onDoubleClick={(e) => {
                e.preventDefault();
                onOpenDay(day);
              }}
            >
              <div className="day-num">{day.getDate()}</div>
              <div className="day-mini">
                {income > 0 && <span className="pill in">+{Math.round(income)}</span>}
                {expense < 0 && <span className="pill out">{Math.round(expense)}</span>}
                {list.some((e) => e.kind === 'task') && (
                  <span className="pill task">tapş.</span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}

interface BalanceModalProps {
  balance: number;
  currency: string;
  scope: Scope;
  onSave: (n: number) => void;
  onClose: () => void;
}

export function BalanceModal({ balance, currency, scope, onSave, onClose }: BalanceModalProps) {
  const [val, setVal] = useState(String(balance));

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet sheet-sm" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-grab" />
        <header className="sheet-head">
          <div>
            <p className="eyebrow">Balans</p>
            <h2>{scope === 'business' ? 'Şirkət mənfəəti' : 'Şəxsi hesab'}</h2>
          </div>
        </header>
        <div className="sheet-body">
          <p className="muted-text">
            {scope === 'business'
              ? 'Yerdə qalan pul — şirkət mənfəəti kimi saxlanır.'
              : 'İndi əlində olan məbləğ. Gələcək gəlir avtomatik əlavə olunmur.'}
          </p>
          <label className="field">
            <span>Məbləğ ({currency})</span>
            <input
              type="number"
              value={val}
              onChange={(e) => setVal(e.target.value)}
              autoFocus
              className="amount-lg"
            />
          </label>
        </div>
        <footer className="sheet-foot">
          <button type="button" className="ghost-btn" onClick={onClose}>
            Ləğv
          </button>
          <button
            type="button"
            className="primary-btn"
            onClick={() => {
              onSave(Number(val) || 0);
              onClose();
            }}
          >
            Saxla
          </button>
        </footer>
      </div>
    </div>
  );
}
