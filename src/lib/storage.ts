import type { AppState, CalendarEntry } from '../types';

const DEVICE_ID_KEY = 'ledger-device-id';
const DATA_PREFIX = 'ledger-az-v4';
const LEGACY_KEYS = ['ledger-az-v3', 'ledger-az-v2', 'ledger-az-v1'];

/** Stable id for this browser/device — data never leaves this device */
export function getDeviceId(): string {
  try {
    let id = localStorage.getItem(DEVICE_ID_KEY);
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem(DEVICE_ID_KEY, id);
    }
    return id;
  } catch {
    return 'local-fallback';
  }
}

export function getDataKey(deviceId = getDeviceId()): string {
  return `${DATA_PREFIX}:${deviceId}`;
}

function seedFlagKey(deviceId = getDeviceId()): string {
  return `ledger-seed-deadline-aug14:${deviceId}`;
}

function deadlineTasksForCurrentMonth(): CalendarEntry[] {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const day14 = `${y}-${m}-14`;

  return [
    {
      id: crypto.randomUUID(),
      title: 'Bakıya getim — söhbət etmək',
      date: day14,
      time: '10:00',
      slot: 'morning',
      amount: 0,
      kind: 'task',
      scope: 'business',
      recurrence: 'none',
      critical: true,
      notes: 'Davidlə strateji atak',
    },
    {
      id: crypto.randomUUID(),
      title: 'Fəxri ilə görüş',
      date: day14,
      time: '15:00',
      slot: 'afternoon',
      amount: 0,
      kind: 'task',
      scope: 'business',
      recurrence: 'none',
      critical: true,
      notes:
        'Çox vacib söhbət. Onunla işləmək və barışmaq. Qənaətbəxş gəlir vermək, özündə sistem qurmaq.',
    },
  ];
}

/** One-time: add Aug 14 deadline tasks if missing (per device) */
export function ensureDeadlineTasks(state: AppState): AppState {
  const flag = seedFlagKey();
  try {
    if (localStorage.getItem(flag) === '1') return state;
  } catch {
    return state;
  }

  const titles = new Set(['Bakıya getim — söhbət etmək', 'Fəxri ilə görüş']);
  const already = state.entries.some((e) => titles.has(e.title));
  if (already) {
    try {
      localStorage.setItem(flag, '1');
    } catch {
      /* ignore */
    }
    return state;
  }

  const next: AppState = {
    ...state,
    activeScope: 'business',
    entries: [...state.entries, ...deadlineTasksForCurrentMonth()],
  };
  saveState(next);
  try {
    localStorage.setItem(flag, '1');
  } catch {
    /* ignore */
  }
  return next;
}

export function createEmptyState(): AppState {
  return {
    currency: 'AZN',
    balances: {
      personal: 0,
      business: 0,
    },
    profile: {
      personalName: 'Şəxsi hesab',
      businessName: 'Şirkət hesabı',
    },
    activeScope: 'personal',
    entries: [],
  };
}

function asNumber(value: unknown, fallback = 0): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function asEntries(value: unknown): CalendarEntry[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((e) => e && typeof e === 'object' && typeof (e as CalendarEntry).id === 'string')
    .map((raw) => {
      const e = raw as CalendarEntry;
      return {
        ...e,
        scope: e.scope === 'business' ? 'business' : 'personal',
      };
    });
}

export function migrate(raw: unknown): AppState {
  const empty = createEmptyState();
  if (!raw || typeof raw !== 'object') return empty;
  const data = raw as Record<string, unknown>;

  if (typeof data.balance === 'number' && !data.balances) {
    return {
      ...empty,
      balances: {
        personal: asNumber(data.balance),
        business: 0,
      },
      entries: asEntries(data.entries),
      currency: typeof data.currency === 'string' ? data.currency : 'AZN',
    };
  }

  const balances = data.balances as Record<string, unknown> | undefined;
  const profile = data.profile as Record<string, unknown> | undefined;

  return {
    currency: typeof data.currency === 'string' ? data.currency : 'AZN',
    balances: {
      personal: asNumber(balances?.personal),
      business: asNumber(balances?.business),
    },
    profile: {
      personalName:
        typeof profile?.personalName === 'string' && profile.personalName.trim()
          ? profile.personalName
          : empty.profile.personalName,
      businessName:
        typeof profile?.businessName === 'string' && profile.businessName.trim()
          ? profile.businessName
          : empty.profile.businessName,
    },
    activeScope: data.activeScope === 'business' ? 'business' : 'personal',
    entries: asEntries(data.entries),
  };
}

function readRaw(key: string): unknown | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function entryCount(state: AppState): number {
  return state.entries.length;
}

function hasUsefulData(state: AppState): boolean {
  return (
    entryCount(state) > 0 ||
    state.balances.personal !== 0 ||
    state.balances.business !== 0
  );
}

export function loadState(): AppState {
  try {
    getDeviceId(); // ensure device id exists on this device only
    const key = getDataKey();

    const primary = readRaw(key);
    if (primary) {
      const migrated = ensureDeadlineTasks(migrate(primary));
      saveState(migrated);
      return migrated;
    }

    // One-time: pull old shared keys into this device's private store
    for (const legacy of LEGACY_KEYS) {
      const old = readRaw(legacy);
      if (!old) continue;
      const migrated = migrate(old);
      if (hasUsefulData(migrated)) {
        const withTasks = ensureDeadlineTasks(migrated);
        saveState(withTasks);
        try {
          localStorage.removeItem(legacy);
        } catch {
          /* ignore */
        }
        return withTasks;
      }
    }

    const empty = ensureDeadlineTasks(createEmptyState());
    saveState(empty);
    return empty;
  } catch {
    return createEmptyState();
  }
}

export function saveState(state: AppState): boolean {
  try {
    const key = getDataKey();
    const payload = JSON.stringify(state);
    localStorage.setItem(key, payload);
    const check = localStorage.getItem(key);
    return check === payload;
  } catch (err) {
    console.error('Ledger: localStorage yazıla bilmədi', err);
    return false;
  }
}

export function clearAllData(): AppState {
  const empty = createEmptyState();
  saveState(empty);
  for (const legacy of LEGACY_KEYS) {
    try {
      localStorage.removeItem(legacy);
    } catch {
      /* ignore */
    }
  }
  try {
    localStorage.removeItem(seedFlagKey());
    localStorage.removeItem('ledger-seed-deadline-aug14');
  } catch {
    /* ignore */
  }
  return empty;
}

export function shortDeviceLabel(deviceId = getDeviceId()): string {
  return deviceId.slice(0, 8).toUpperCase();
}
