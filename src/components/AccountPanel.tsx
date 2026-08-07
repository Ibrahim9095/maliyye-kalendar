import { useMemo, useState } from 'react';
import { Building2, User, Trash2, Pencil, TrendingUp, TrendingDown, Smartphone } from 'lucide-react';
import {
  AZ_MONTHS,
  formatMoney,
  formatMoneyPlain,
  scopeMonthStats,
} from '../lib/finance';
import { shortDeviceLabel } from '../lib/storage';
import type { AppState, Scope } from '../types';
import { startOfMonth } from 'date-fns';

interface Props {
  state: AppState;
  onScopeChange: (scope: Scope) => void;
  onSetBalance: (scope: Scope, value: number) => void;
  onSetProfile: (patch: Partial<AppState['profile']>) => void;
  onClearAll: () => void;
}

export function AccountPanel({
  state,
  onScopeChange,
  onSetBalance,
  onSetProfile,
  onClearAll,
}: Props) {
  const scope = state.activeScope;
  const month = startOfMonth(new Date());
  const scoped = useMemo(
    () => state.entries.filter((e) => e.scope === scope),
    [state.entries, scope],
  );
  const stats = scopeMonthStats(scoped, month);
  const balance = state.balances[scope];
  const name =
    scope === 'business' ? state.profile.businessName : state.profile.personalName;

  const [editingName, setEditingName] = useState(false);
  const [nameVal, setNameVal] = useState(name);
  const [editingBal, setEditingBal] = useState(false);
  const [balVal, setBalVal] = useState(String(balance));

  const allPersonal = scopeMonthStats(
    state.entries.filter((e) => e.scope === 'personal'),
    month,
  );
  const allBusiness = scopeMonthStats(
    state.entries.filter((e) => e.scope === 'business'),
    month,
  );
  /** Şirkət üçün mənfəət = yerdə qalan pul (cari balans) */
  const businessProfit = state.balances.business;
  const profitLabel =
    scope === 'business' ? 'Mənfəət (yərdə qalan)' : `${AZ_MONTHS[month.getMonth()]} mənfəət`;
  const profitValue = scope === 'business' ? balance : stats.profit;

  return (
    <section className="tab-panel account-panel">
      <header className="page-head">
        <div>
          <p className="eyebrow">Profil</p>
          <h2>Hesab</h2>
        </div>
      </header>
      <p className="page-lead">
        Şəxsi və ya şirkət seçin — kalendar və gələnlər bu hesaba bağlanır. Məlumatlar yalnız
        bu cihazda qalır.
      </p>

      <div className="account-switch">
        <button
          type="button"
          className={scope === 'personal' ? 'active' : ''}
          onClick={() => onScopeChange('personal')}
        >
          <User size={18} />
          <span>Şəxsi</span>
        </button>
        <button
          type="button"
          className={scope === 'business' ? 'active' : ''}
          onClick={() => onScopeChange('business')}
        >
          <Building2 size={18} />
          <span>Şirkət</span>
        </button>
      </div>

      <div className={`account-hero ${scope}`}>
        <div className="account-hero-top">
          {editingName ? (
            <input
              className="name-input"
              value={nameVal}
              onChange={(e) => setNameVal(e.target.value)}
              onBlur={() => {
                setEditingName(false);
                if (scope === 'business') onSetProfile({ businessName: nameVal.trim() || name });
                else onSetProfile({ personalName: nameVal.trim() || name });
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
              }}
              autoFocus
            />
          ) : (
            <button
              type="button"
              className="name-btn"
              onClick={() => {
                setNameVal(name);
                setEditingName(true);
              }}
            >
              {name} <Pencil size={14} />
            </button>
          )}
          <span className="scope-pill">{scope === 'business' ? 'Şirkət' : 'Şəxsi'}</span>
        </div>

        {editingBal ? (
          <input
            className="bal-input"
            type="number"
            value={balVal}
            onChange={(e) => setBalVal(e.target.value)}
            onBlur={() => {
              setEditingBal(false);
              onSetBalance(scope, Number(balVal) || 0);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
            }}
            autoFocus
          />
        ) : (
          <button
            type="button"
            className="bal-btn"
            onClick={() => {
              setBalVal(String(balance));
              setEditingBal(true);
            }}
          >
            {formatMoneyPlain(balance, state.currency)}
            <span>
              {scope === 'business' ? 'Mənfəət · toxunub dəyiş' : 'Cari balans · toxunub dəyiş'}
            </span>
          </button>
        )}
      </div>

      <div className="kpi-grid">
        <div className="kpi">
          <span>
            <TrendingUp size={12} /> Bu ay gəlir
          </span>
          <strong className="in">{formatMoney(stats.income, state.currency)}</strong>
        </div>
        <div className="kpi">
          <span>
            <TrendingDown size={12} /> Bu ay xərc
          </span>
          <strong className="out">{formatMoney(-stats.expense, state.currency)}</strong>
        </div>
        <div className="kpi wide profit-kpi">
          <span>{profitLabel}</span>
          <strong className={profitValue >= 0 ? 'in' : 'out'}>
            {formatMoney(profitValue, state.currency)}
          </strong>
        </div>
      </div>

      <div className="compare-box">
        <h3>Ümumi baxış</h3>
        <div className="compare-row">
          <div className={scope === 'personal' ? 'active-card' : ''}>
            <span>{state.profile.personalName}</span>
            <em>{formatMoneyPlain(state.balances.personal, state.currency)}</em>
            <small>
              {formatMoney(allPersonal.income, state.currency)} /{' '}
              {formatMoney(-allPersonal.expense, state.currency)}
            </small>
          </div>
          <div className={scope === 'business' ? 'active-card' : ''}>
            <span>{state.profile.businessName}</span>
            <em>{formatMoneyPlain(state.balances.business, state.currency)}</em>
            <small>
              {formatMoney(allBusiness.income, state.currency)} /{' '}
              {formatMoney(-allBusiness.expense, state.currency)}
            </small>
          </div>
        </div>
        <div className="profit-total">
          <span>Şirkət mənfəəti (yərdə qalan)</span>
          <strong className={businessProfit >= 0 ? 'in' : 'out'}>
            {formatMoney(businessProfit, state.currency)}
          </strong>
        </div>
      </div>

      <div className="device-local-note">
        <Smartphone size={16} />
        <div>
          <strong>Yalnız bu cihaz</strong>
          <p>
            Bütün qeydlər və balanslar bu telefon/kompüterdə saxlanır. Başqa cihazda açanda
            ayrı boş hesab olar — məlumatlar qarışmaz. Kod: {shortDeviceLabel()}
          </p>
        </div>
      </div>

      <button
        type="button"
        className="ghost-btn danger-outline"
        onClick={() => {
          if (confirm('Yalnız bu cihazdakı qeydlər və balanslar silinsin?')) onClearAll();
        }}
      >
        <Trash2 size={14} /> Bu cihazın məlumatını təmizlə
      </button>
    </section>
  );
}
