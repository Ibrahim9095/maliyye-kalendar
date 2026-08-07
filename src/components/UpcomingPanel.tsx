import { useMemo } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  Pencil,
  Plus,
  User,
  Wallet,
} from 'lucide-react';
import {
  buildAlerts,
  formatMoney,
  formatMoneyPlain,
  rootId,
  urgencyLabel,
} from '../lib/finance';
import type { AppState, CalendarEntry, Scope } from '../types';

interface Props {
  state: AppState;
  entries: CalendarEntry[];
  balance: number;
  otherScopeCount: number;
  onScopeChange: (scope: Scope) => void;
  onSettle: (id: string, amount: number, date: string) => void;
  onEdit: (entry: CalendarEntry) => void;
  onAdd: () => void;
}

export function UpcomingPanel({
  state,
  entries,
  balance,
  otherScopeCount,
  onScopeChange,
  onSettle,
  onEdit,
  onAdd,
}: Props) {
  const scope = state.activeScope;
  const accountName =
    scope === 'business' ? state.profile.businessName : state.profile.personalName;

  // Strict filter — never mix personal & business
  const scoped = useMemo(
    () => entries.filter((e) => e.scope === scope),
    [entries, scope],
  );

  const alerts = useMemo(() => buildAlerts(scoped, balance), [scoped, balance]);
  const incomes = alerts.filter((a) => a.entry.amount > 0);
  const expenses = alerts.filter((a) => a.entry.amount < 0);

  function resolveRoot(e: CalendarEntry): CalendarEntry {
    const root = rootId(e.id);
    return state.entries.find((x) => x.id === root) || e;
  }

  return (
    <section className="tab-panel upcoming-panel">
      <header className="page-head">
        <div>
          <p className="eyebrow">Axınlar</p>
          <h2>Gələnlər</h2>
        </div>
        <button type="button" className="primary-btn compact" onClick={onAdd}>
          <Plus size={14} /> Əlavə
        </button>
      </header>

      <div className="mini-scope-switch">
        <button
          type="button"
          className={scope === 'personal' ? 'active' : ''}
          onClick={() => onScopeChange('personal')}
        >
          <User size={14} /> Şəxsi
          {scope === 'business' && otherScopeCount > 0 && (
            <em className="count-dot">{otherScopeCount}</em>
          )}
        </button>
        <button
          type="button"
          className={scope === 'business' ? 'active' : ''}
          onClick={() => onScopeChange('business')}
        >
          <Building2 size={14} /> Şirkət
          {scope === 'personal' && otherScopeCount > 0 && (
            <em className="count-dot">{otherScopeCount}</em>
          )}
        </button>
      </div>
      <p className="scope-line">
        Yalnız <strong>{accountName}</strong> hesabı
      </p>

      <div className="live-balance">
        <div className="live-balance-icon">
          <Wallet size={18} />
        </div>
        <div>
          <span>{scope === 'business' ? 'Şirkət balansı' : 'Şəxsi balans'}</span>
          <strong>{formatMoneyPlain(balance, state.currency)}</strong>
        </div>
      </div>

      {alerts.length === 0 ? (
        <div className="empty-card">
          <div className="empty-illus" aria-hidden>
            ◌
          </div>
          <h3>Bu hesabda gələn yoxdur</h3>
          <p>
            {scope === 'business' ? 'Şirkət' : 'Şəxsi'} üçün gəlir və ya kritik xərc əlavə edin.
          </p>
          <button type="button" className="primary-btn" onClick={onAdd}>
            <Plus size={16} /> İlk qeyd
          </button>
        </div>
      ) : (
        <ul className="timeline-list">
          {alerts.map((a, index) => {
            const isIn = a.entry.amount > 0;
            const prevBalance = a.balanceAfter - a.entry.amount;
            return (
              <li
                key={a.entry.id}
                className={`timeline-item ${isIn ? 'income' : 'expense'}`}
                style={{ animationDelay: `${Math.min(index, 8) * 40}ms` }}
              >
                <button
                  type="button"
                  className="settle-btn"
                  onClick={() => onSettle(a.entry.id, a.entry.amount, a.entry.date)}
                  aria-label="Balansa oturt"
                >
                  <span className="settle-ring" />
                  <CheckCircle2 size={18} className="settle-check" />
                </button>

                <div className="timeline-body">
                  <div className="timeline-top">
                    <strong>{a.entry.title}</strong>
                    <span className={`urgency-badge ${a.urgency}`}>
                      {urgencyLabel(a.urgency, a.daysLeft)}
                    </span>
                  </div>
                  <div className="timeline-meta">
                    <span>{a.entry.date}</span>
                    <span className={`tag ${a.entry.scope}`}>
                      {a.entry.scope === 'business' ? 'Şirkət' : 'Şəxsi'}
                    </span>
                    <span className={`amt-chip ${isIn ? 'in' : a.entry.amount < 0 ? 'out' : 'task'}`}>
                      {a.entry.amount === 0 ? (
                        'Tapşırıq'
                      ) : (
                        <>
                          {isIn ? <ArrowDownLeft size={12} /> : <ArrowUpRight size={12} />}
                          {formatMoney(a.entry.amount, state.currency)}
                        </>
                      )}
                    </span>
                    <button
                      type="button"
                      className="link-edit"
                      onClick={() => onEdit(resolveRoot(a.entry))}
                    >
                      <Pencil size={12} /> Redaktə
                    </button>
                  </div>

                  {a.entry.amount !== 0 && (
                    <div className="stage-balance">
                      <div className="stage-step">
                        <span>Əvvəl</span>
                        <em>{formatMoneyPlain(prevBalance, state.currency)}</em>
                      </div>
                      <div className="stage-arrow" aria-hidden>
                        →
                      </div>
                      <div className="stage-step after">
                        <span>{index === 0 ? 'Sonra' : `Mərhələ ${index + 1}`}</span>
                        <em className={a.balanceAfter < 0 ? 'out' : 'in'}>
                          {formatMoneyPlain(a.balanceAfter, state.currency)}
                        </em>
                      </div>
                    </div>
                  )}
                  {a.entry.amount === 0 && a.entry.kind === 'task' && (
                    <p className="task-deadline-hint">Son tarixə qədər tamamlanmalıdır</p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {alerts.length > 0 && (
        <div className="split-summary">
          <div>
            <span>Gələcək gəlir</span>
            <strong className="in">
              {formatMoney(
                incomes.reduce((s, a) => s + a.entry.amount, 0),
                state.currency,
              )}
            </strong>
          </div>
          <div>
            <span>Kritik xərc</span>
            <strong className="out">
              {formatMoney(
                expenses.reduce((s, a) => s + a.entry.amount, 0),
                state.currency,
              )}
            </strong>
          </div>
        </div>
      )}
    </section>
  );
}
