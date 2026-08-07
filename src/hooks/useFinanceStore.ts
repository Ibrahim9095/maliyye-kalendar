import { useCallback, useEffect, useMemo, useState } from 'react';
import type { AppState, CalendarEntry, Scope } from '../types';
import { clearAllData, getDataKey, loadState, saveState } from '../lib/storage';
import { rootId } from '../lib/finance';

function commit(updater: (s: AppState) => AppState) {
  return (s: AppState): AppState => {
    const next = updater(s);
    saveState(next);
    return next;
  };
}

export function useFinanceStore() {
  const [state, setState] = useState<AppState>(() => loadState());
  const [persistError, setPersistError] = useState(false);

  useEffect(() => {
    const ok = saveState(state);
    setPersistError(!ok);
  }, [state]);

  useEffect(() => {
    const dataKey = getDataKey();
    function onStorage(e: StorageEvent) {
      // Only same-device key (other devices never share this storage)
      if (e.key !== dataKey || !e.newValue) return;
      try {
        const parsed = JSON.parse(e.newValue) as AppState;
        if (parsed && Array.isArray(parsed.entries)) {
          setState(parsed);
        }
      } catch {
        /* ignore */
      }
    }
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => {
    function onHide() {
      saveState(state);
    }
    function onVis() {
      if (document.visibilityState === 'hidden') onHide();
    }
    window.addEventListener('pagehide', onHide);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.removeEventListener('pagehide', onHide);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [state]);

  const setBalance = useCallback((scope: Scope, balance: number) => {
    setState(commit((s) => ({
      ...s,
      balances: { ...s.balances, [scope]: balance },
    })));
  }, []);

  const setActiveScope = useCallback((activeScope: Scope) => {
    setState(commit((s) => ({ ...s, activeScope })));
  }, []);

  const setProfile = useCallback((patch: Partial<AppState['profile']>) => {
    setState(commit((s) => ({ ...s, profile: { ...s.profile, ...patch } })));
  }, []);

  const addEntry = useCallback((entry: Omit<CalendarEntry, 'id'>) => {
    setState(commit((s) => ({
      ...s,
      activeScope: entry.scope,
      entries: [...s.entries, { ...entry, id: crypto.randomUUID() }],
    })));
  }, []);

  const updateEntry = useCallback((id: string, patch: Partial<CalendarEntry>) => {
    const root = rootId(id);
    setState(commit((s) => ({
      ...s,
      entries: s.entries.map((e) => (e.id === root ? { ...e, ...patch } : e)),
    })));
  }, []);

  const replaceEntry = useCallback((id: string, entry: Omit<CalendarEntry, 'id'>) => {
    const root = rootId(id);
    setState(commit((s) => ({
      ...s,
      activeScope: entry.scope,
      entries: s.entries.map((e) =>
        e.id === root
          ? {
              ...entry,
              id: root,
              paid: entry.paid ?? e.paid,
              settledDates: entry.settledDates ?? e.settledDates,
            }
          : e,
      ),
    })));
  }, []);

  const deleteEntry = useCallback((id: string) => {
    const root = rootId(id);
    setState(commit((s) => ({
      ...s,
      entries: s.entries.filter((e) => e.id !== root),
    })));
  }, []);

  const settleEntry = useCallback((expandedId: string, amount: number, date: string) => {
    const root = rootId(expandedId);
    setState(commit((s) => {
      const entry = s.entries.find((e) => e.id === root);
      if (!entry) return s;
      if (entry.paid) return s;
      if ((entry.settledDates || []).includes(date)) return s;

      const scope = entry.scope;
      const nextBalance = s.balances[scope] + amount;

      if (entry.recurrence === 'none') {
        return {
          ...s,
          balances: { ...s.balances, [scope]: nextBalance },
          entries: s.entries.map((e) => (e.id === root ? { ...e, paid: true } : e)),
        };
      }

      return {
        ...s,
        balances: { ...s.balances, [scope]: nextBalance },
        entries: s.entries.map((e) =>
          e.id === root
            ? { ...e, settledDates: [...(e.settledDates || []), date] }
            : e,
        ),
      };
    }));
  }, []);

  const clearAll = useCallback(() => {
    setState(clearAllData());
  }, []);

  const scopedEntries = useMemo(
    () =>
      state.entries.filter((e) => {
        const scope = e.scope === 'business' ? 'business' : 'personal';
        return scope === state.activeScope;
      }),
    [state.entries, state.activeScope],
  );

  const otherScopeCount = useMemo(() => {
    const other = state.activeScope === 'personal' ? 'business' : 'personal';
    return state.entries.filter((e) => e.scope === other).length;
  }, [state.entries, state.activeScope]);

  const currentBalance = state.balances[state.activeScope];

  const value = useMemo(
    () => ({
      state,
      scopedEntries,
      currentBalance,
      otherScopeCount,
      persistError,
      setBalance,
      setActiveScope,
      setProfile,
      addEntry,
      updateEntry,
      replaceEntry,
      deleteEntry,
      settleEntry,
      clearAll,
    }),
    [
      state,
      scopedEntries,
      currentBalance,
      otherScopeCount,
      persistError,
      setBalance,
      setActiveScope,
      setProfile,
      addEntry,
      updateEntry,
      replaceEntry,
      deleteEntry,
      settleEntry,
      clearAll,
    ],
  );

  return value;
}
