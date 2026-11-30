import { computed, reactive, ref } from 'vue';
import { Capacitor } from '@capacitor/core';
import { PRACTICE_LISTS, STORAGE_KEYS } from '../utils/storage-keys.js';
import { useToast } from './useToast.js';

const store = reactive({});
const keys = Object.values(STORAGE_KEYS);
const migrated = 'legacy-imported';
// Android's SQLite cursor has a per-row size limit. Photo histories can exceed it.
const readNativeRows = [
  'WITH RECURSIVE chunks(key, pos, size) AS (',
  '  SELECT key, 1, length(value) FROM store',
  '  UNION ALL SELECT key, pos + 65536, size FROM chunks WHERE pos + 65536 <= size',
  ') SELECT chunks.key, substr(store.value, chunks.pos, 65536) AS value',
  'FROM chunks JOIN store ON store.key = chunks.key ORDER BY chunks.key, chunks.pos',
].join(' ');
const upsert = 'INSERT INTO store (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value';
let backend;
let queue = Promise.resolve();
let resetting = false;

function serialize(operation) {
  const result = queue.then(operation);
  queue = result.catch(() => {});
  return result;
}

function legacyData(existing) {
  const entries = [];
  for (const key of keys) {
    if (Object.hasOwn(existing, key)) continue;
    const raw = localStorage.getItem(key);
    if (raw !== null) entries.push([key, JSON.parse(raw)]);
  }
  return entries;
}

async function openNative() {
  const { CapacitorSQLite, SQLiteConnection } = await import('@capacitor-community/sqlite');
  const sqlite = new SQLiteConnection(CapacitorSQLite);
  // A WebView reload clears the JS connection map while Android can retain its handle.
  await sqlite.checkConnectionsConsistency();
  const db = await sqlite.createConnection('michi', false, 'no-encryption', 1, false);

  try {
    if (!(await db.isDBOpen()).result) await db.open();
    await db.execute('CREATE TABLE IF NOT EXISTS store (key TEXT PRIMARY KEY, value TEXT)');
    const read = async () => {
      const { values = [] } = await db.query(readNativeRows);
      const chunks = new Map();
      for (const { key, value } of values) {
        if (!keys.includes(key)) continue;
        if (!chunks.has(key)) chunks.set(key, []);
        chunks.get(key).push(value);
      }
      return Object.fromEntries([...chunks].map(([key, parts]) => [key, JSON.parse(parts.join(''))]));
    };
    const write = entries => db.executeSet(entries.map(([key, value]) => ({
      statement: upsert,
      values: [key, JSON.stringify(value)],
    })));
    const initial = await read();
    const legacy = legacyData(initial);
    if (legacy.length) await write(legacy);

    return {
      initial: { ...initial, ...Object.fromEntries(legacy) },
      read,
      write,
      async update(key, change) {
        const next = change(store[key]);
        await db.run(upsert, [key, JSON.stringify(next)]);
        return next;
      },
      clear: () => db.execute('DELETE FROM store'),
      close: () => sqlite.closeConnection('michi', false),
    };
  } catch (error) {
    await sqlite.closeConnection('michi', false).catch(() => {});
    throw error;
  }
}

function webTransaction(db, mode, operation) {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('practices', mode);
    let value;
    let failure;
    transaction.oncomplete = () => resolve(value);
    transaction.onabort = () => reject(failure ?? transaction.error ?? new Error('Storage transaction aborted'));
    function run(action) {
      try {
        value = action();
      } catch (error) {
        failure = error;
        transaction.abort();
      }
    }
    run(() => operation(transaction.objectStore('practices'), run));
  });
}

async function openWeb() {
  const db = await new Promise((resolve, reject) => {
    const request = indexedDB.open('michi', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('practices', { keyPath: 'key' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  const transact = (mode, operation) => webTransaction(db, mode, operation);
  db.onversionchange = () => db.close();

  try {
    await transact('readwrite', (table, run) => {
      const request = table.get(migrated);
      request.onsuccess = () => run(() => {
        if (request.result) return;
        for (const [key, value] of legacyData({})) table.put({ key, value });
        table.put({ key: migrated });
      });
    });
  } catch (error) {
    db.close();
    throw error;
  }

  return {
    read: () => transact('readonly', (table, run) => {
      const request = table.getAll();
      request.onsuccess = () => run(() => Object.fromEntries(request.result
        .filter(({ key }) => keys.includes(key))
        .map(({ key, value }) => [key, value])));
    }),
    write: entries => transact('readwrite', table => {
      for (const [key, value] of entries) table.put({ key, value });
    }),
    update: (key, change) => transact('readwrite', (table, run) => {
      const request = table.get(key);
      request.onsuccess = () => run(() => {
        const next = change(request.result?.value);
        table.put({ key, value: next });
        return next;
      });
    }),
    clear: () => transact('readwrite', table => {
      table.clear();
      table.put({ key: migrated });
    }),
    close: () => db.close(),
  };
}

export function initStore() {
  return serialize(async () => {
    if (backend) return;
    const opened = await (Capacitor.isNativePlatform() ? openNative() : openWeb());
    try {
      Object.assign(store, opened.initial ?? await opened.read());
      backend = opened;
    } catch (error) {
      await Promise.resolve(opened.close()).catch(() => {});
      throw error;
    }
  });
}

export function readJson(key, fallback) {
  return store[key] ?? fallback;
}

export function updatePractice(id, change) {
  if (resetting) return Promise.reject(new Error('Reset in progress'));
  return serialize(async () => {
    const key = STORAGE_KEYS[id];
    const next = await backend.update(key, current => {
      const draft = current ? JSON.parse(JSON.stringify(current)) : { [PRACTICE_LISTS[id]]: [] };
      change(draft);
      return draft;
    });
    store[key] = next;
  });
}

export function usePracticeStorage(id) {
  const data = computed(() => readJson(STORAGE_KEYS[id], { [PRACTICE_LISTS[id]]: [] }));
  const saving = ref(false);
  const { showToast } = useToast();

  async function save(change) {
    if (saving.value) return false;
    saving.value = true;
    try {
      await updatePractice(id, change);
      return true;
    } catch (error) {
      console.error('Failed to save practice', error);
      showToast('Could not save your changes. Try again.', 'error');
      return false;
    } finally {
      saving.value = false;
    }
  }

  return { data, saving, save };
}

export function readBackup() {
  return serialize(() => backend.read());
}

export function restoreBackup(data) {
  if (resetting) return Promise.reject(new Error('Reset in progress'));
  return serialize(async () => {
    await backend.write(Object.entries(data));
    Object.assign(store, data);
  });
}

export function clearAllStorage(preferenceKeys) {
  if (resetting) return Promise.reject(new Error('Reset in progress'));
  resetting = true;
  return serialize(async () => {
    // Remove legacy copies before clearing SQLite so a restart cannot reimport them.
    for (const key of keys) localStorage.removeItem(key);
    await backend.clear();
    for (const key of keys) delete store[key];
    for (const key of preferenceKeys) localStorage.removeItem(key);
  }).finally(() => { resetting = false; });
}
