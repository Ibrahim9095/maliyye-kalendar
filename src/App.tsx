import { useState } from 'react';
import { CalendarDays, ListTodo, Sun, UserRound, Plus, AlertTriangle } from 'lucide-react';
import { startOfDay, startOfMonth } from 'date-fns';
import { CalendarView, BalanceModal } from './components/CalendarView';
import { DayPanel } from './components/DayPanel';
import { UpcomingPanel } from './components/UpcomingPanel';
import { AccountPanel } from './components/AccountPanel';
import { EntryFormModal } from './components/EntryFormModal';
import { ScopePickModal } from './components/ScopePickModal';
import { ReminderBar } from './components/ReminderBar';
import { useFinanceStore } from './hooks/useFinanceStore';
import { rootId } from './lib/finance';
import type { CalendarEntry, Scope } from './types';
import './App.css';

type Tab = 'calendar' | 'upcoming' | 'day' | 'account';

export default function App() {
  const {
    state,
    scopedEntries,
    currentBalance,
    otherScopeCount,
    persistError,
    setBalance,
    setActiveScope,
    setProfile,
    addEntry,
    replaceEntry,
    deleteEntry,
    settleEntry,
    clearAll,
  } = useFinanceStore();

  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const [selected, setSelected] = useState(() => startOfDay(new Date()));
  const [tab, setTab] = useState<Tab>('calendar');
  const [showForm, setShowForm] = useState(false);
  const [showScopePick, setShowScopePick] = useState(false);
  const [showBalance, setShowBalance] = useState(false);
  const [editing, setEditing] = useState<CalendarEntry | null>(null);
  const [formScope, setFormScope] = useState<Scope>(state.activeScope);
  const [toast, setToast] = useState<string | null>(null);

  function flash(msg: string) {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2400);
  }

  function selectDay(d: Date) {
    setSelected(startOfDay(d));
    setMonth(startOfMonth(d));
  }

  function openDay(d: Date) {
    setSelected(startOfDay(d));
    setMonth(startOfMonth(d));
    setTab('day');
  }

  function openCreate() {
    setEditing(null);
    setFormScope(state.activeScope);
    setShowForm(true);
  }

  function openCreateFromDay() {
    setEditing(null);
    setShowScopePick(true);
  }

  function onScopePicked(scope: Scope) {
    setActiveScope(scope);
    setFormScope(scope);
    setShowScopePick(false);
    setShowForm(true);
  }

  function openEdit(entry: CalendarEntry) {
    const root = state.entries.find((e) => e.id === rootId(entry.id)) || entry;
    setEditing(root);
    setFormScope(root.scope);
    setShowForm(true);
  }

  const modalOpen = showForm || showBalance || showScopePick;

  return (
    <div className="phone-frame">
      <div className="phone-glow" aria-hidden />
      <div className="phone-notch" aria-hidden />
      <div className={`app-shell${modalOpen ? ' modal-open' : ''}`}>
        {persistError && (
          <div className="persist-banner">
            <AlertTriangle size={14} />
            Saxlama xətası — brauzer yaddaşı məhdud ola bilər
          </div>
        )}

        <ReminderBar
          entries={scopedEntries}
          balance={currentBalance}
          currency={state.currency}
        />

        <main className="tab-content">
          {tab === 'calendar' && (
            <CalendarView
              state={state}
              entries={scopedEntries}
              balance={currentBalance}
              month={month}
              selected={selected}
              otherScopeCount={otherScopeCount}
              onMonthChange={(d) => setMonth(startOfMonth(d))}
              onSelect={selectDay}
              onOpenDay={openDay}
              onAdd={openCreate}
              onBalanceEdit={() => setShowBalance(true)}
              onScopeChange={setActiveScope}
            />
          )}
          {tab === 'upcoming' && (
            <UpcomingPanel
              state={state}
              entries={scopedEntries}
              balance={currentBalance}
              otherScopeCount={otherScopeCount}
              onScopeChange={setActiveScope}
              onSettle={(id, amount, date) => {
                settleEntry(id, amount, date);
                flash('Balansa oturdu ✓');
              }}
              onEdit={openEdit}
              onAdd={openCreate}
            />
          )}
          {tab === 'day' && (
            <DayPanel
              state={state}
              entries={scopedEntries}
              balance={currentBalance}
              selected={selected}
              onDelete={deleteEntry}
              onAdd={openCreateFromDay}
              onEdit={openEdit}
            />
          )}
          {tab === 'account' && (
            <AccountPanel
              state={state}
              onScopeChange={setActiveScope}
              onSetBalance={setBalance}
              onSetProfile={setProfile}
              onClearAll={clearAll}
            />
          )}
        </main>

        {!modalOpen && (
          <button
            type="button"
            className="fab-float"
            onClick={tab === 'day' ? openCreateFromDay : openCreate}
            aria-label="Əlavə et"
          >
            <Plus size={24} />
          </button>
        )}

        <nav className="tab-bar" aria-label="Əsas naviqasiya">
          <button
            type="button"
            className={tab === 'calendar' ? 'active' : ''}
            onClick={() => setTab('calendar')}
          >
            <CalendarDays size={20} />
            <span>Kalendar</span>
          </button>
          <button
            type="button"
            className={tab === 'upcoming' ? 'active' : ''}
            onClick={() => setTab('upcoming')}
          >
            <ListTodo size={20} />
            <span>Gələnlər</span>
          </button>
          <button
            type="button"
            className={tab === 'day' ? 'active' : ''}
            onClick={() => setTab('day')}
          >
            <Sun size={20} />
            <span>Gün</span>
          </button>
          <button
            type="button"
            className={tab === 'account' ? 'active' : ''}
            onClick={() => setTab('account')}
          >
            <UserRound size={20} />
            <span>Hesab</span>
          </button>
        </nav>

        {toast && <div className="toast">{toast}</div>}
      </div>

      {showScopePick && (
        <ScopePickModal
          state={state}
          onClose={() => setShowScopePick(false)}
          onPick={onScopePicked}
        />
      )}

      {showForm && (
        <EntryFormModal
          key={`form-${formScope}-${editing?.id ?? 'new'}`}
          defaultDate={selected}
          defaultScope={formScope}
          initial={editing}
          onClose={() => {
            setShowForm(false);
            setEditing(null);
          }}
          onDelete={(id) => {
            deleteEntry(id);
            flash('Qeyd silindi');
          }}
          onSave={(entry, editId) => {
            if (editId) replaceEntry(editId, entry);
            else addEntry(entry);
            const d = startOfDay(new Date(entry.date + 'T12:00:00'));
            setSelected(d);
            setMonth(startOfMonth(d));
            setTab('day');
            flash(editId ? 'Yeniləndi ✓' : 'Saxlanıldı ✓');
          }}
        />
      )}

      {showBalance && (
        <BalanceModal
          balance={currentBalance}
          currency={state.currency}
          scope={state.activeScope}
          onSave={(n) => setBalance(state.activeScope, n)}
          onClose={() => setShowBalance(false)}
        />
      )}
    </div>
  );
}
