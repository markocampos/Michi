import { IDBFactory } from 'fake-indexeddb';
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';

const native = vi.hoisted(() => ({ enabled: false, db: null }));
vi.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: () => native.enabled } }));
vi.mock('@capacitor-community/sqlite', () => ({
  CapacitorSQLite: {},
  SQLiteConnection: class {
    async checkConnectionsConsistency() {}
    async createConnection() { return native.db; }
    async closeConnection() {}
  },
}));

const wabisabi = 'michi_wabisabi';
const hansei = 'michi_hansei';
const photoEntry = { id: 1, date: '2026-11-30', text: 'older', photo: null };
const reflection = { id: 2, date: '2026-11-30', wentWell: 'focused work' };
const replacement = { id: 3, date: '2026-12-01', text: 'restored' };

function makeNativeDatabase(initial) {
  const rows = new Map(Object.entries(initial).map(([key, value]) => [key, JSON.stringify(value)]));
  return {
    isDBOpen: async () => ({ result: true }),
    execute: vi.fn(async statement => {
      if (statement.startsWith('DELETE')) rows.clear();
    }),
    query: vi.fn(async statement => {
      const chunkSize = Number(statement.match(/substr\(store.value, chunks.pos, (\d+)\)/)?.[1]);
      if (!chunkSize) throw new Error('Expected a chunked query');
      return { values: [...rows].flatMap(([key, value]) => {
        const chunks = [];
        for (let offset = 0; offset < value.length; offset += chunkSize) {
          chunks.push({ key, value: value.slice(offset, offset + chunkSize) });
        }
        return chunks;
      }) };
    }),
    executeSet: vi.fn(async batch => {
      for (const { values: [key, value] } of batch) rows.set(key, value);
    }),
    run: vi.fn(async (_statement, [key, value]) => { rows.set(key, value); }),
  };
}

beforeEach(() => {
  vi.resetModules();
  vi.stubGlobal('indexedDB', new IDBFactory());
  localStorage.clear();
  native.enabled = false;
  native.db = null;
});

afterEach(() => vi.unstubAllGlobals());

describe('practice storage', () => {
  it('allows startup retry when the browser storage cannot open', async () => {
    const storage = await import('../useStorage.js');
    vi.stubGlobal('indexedDB', { open: () => { throw new Error('Storage unavailable'); } });
    await expect(storage.initStore()).rejects.toThrow('Storage unavailable');
    vi.stubGlobal('indexedDB', new IDBFactory());
    await storage.initStore();
    expect(await storage.readBackup()).toEqual({});
  });

  it('migrates browser data once, preserving legacy copies and committed changes', async () => {
    localStorage.setItem(wabisabi, JSON.stringify({ entries: [photoEntry] }));
    const first = await import('../useStorage.js');
    await first.initStore();
    expect(first.readJson(wabisabi).entries).toEqual([photoEntry]);

    await first.updatePractice('wabisabi', draft => draft.entries.unshift(replacement));
    vi.resetModules();
    const reopened = await import('../useStorage.js');
    await reopened.initStore();
    expect(reopened.readJson(wabisabi).entries).toEqual([replacement, photoEntry]);
    expect(JSON.parse(localStorage.getItem(wabisabi)).entries).toEqual([photoEntry]);
  });

  it('replaces only the included practices and aborts the whole browser batch on failure', async () => {
    const storage = await import('../useStorage.js');
    await storage.initStore();
    await storage.restoreBackup({
      [wabisabi]: { entries: [photoEntry] },
      [hansei]: { reflections: [reflection] },
    });
    await storage.restoreBackup({ [wabisabi]: { entries: [replacement] } });
    expect(await storage.readBackup()).toEqual({
      [wabisabi]: { entries: [replacement] },
      [hansei]: { reflections: [reflection] },
    });

    await expect(storage.restoreBackup({
      [wabisabi]: { entries: [] },
      [hansei]: { reflections: [() => {}] },
    })).rejects.toThrow();
    expect(storage.readJson(wabisabi).entries).toEqual([replacement]);
    expect((await storage.readBackup())[wabisabi].entries).toEqual([replacement]);
  });

  it('does not publish an aborted write and allows a retry', async () => {
    const storage = await import('../useStorage.js');
    await storage.initStore();
    await storage.updatePractice('wabisabi', draft => draft.entries.push(photoEntry));
    await expect(storage.updatePractice('wabisabi', draft => {
      draft.entries.length = 0;
      throw new Error('Simulated write failure');
    })).rejects.toThrow('Simulated write failure');
    expect(storage.readJson(wabisabi).entries).toEqual([photoEntry]);
    await storage.updatePractice('wabisabi', draft => draft.entries.push(replacement));
    expect((await storage.readBackup())[wabisabi].entries).toEqual([photoEntry, replacement]);
  });

  it('preserves existing SQLite rows, migrates missing rows, and reads SQLite after restore', async () => {
    native.enabled = true;
    native.db = makeNativeDatabase({ [wabisabi]: { entries: [photoEntry] } });
    localStorage.setItem(wabisabi, JSON.stringify({ entries: [] }));
    localStorage.setItem(hansei, JSON.stringify({ reflections: [reflection] }));
    const storage = await import('../useStorage.js');
    await storage.initStore();
    expect(storage.readJson(wabisabi).entries).toEqual([photoEntry]);
    expect(storage.readJson(hansei).reflections).toEqual([reflection]);

    await storage.restoreBackup({ [wabisabi]: { entries: [replacement] } });
    vi.resetModules();
    const reopened = await import('../useStorage.js');
    await reopened.initStore();
    expect((await reopened.readBackup())[wabisabi].entries).toEqual([replacement]);
  });

  it('reassembles a SQLite history that spans cursor rows', async () => {
    native.enabled = true;
    const entry = { ...photoEntry, photo: 'data:image/png;base64,' + 'a'.repeat(3_000_000) };
    native.db = makeNativeDatabase({ [wabisabi]: { entries: [entry] } });
    const storage = await import('../useStorage.js');
    await storage.initStore();
    expect(storage.readJson(wabisabi).entries[0]).toEqual(entry);
  });

  it('waits for a running SQLite write before clearing data and rejects a failed delete', async () => {
    native.enabled = true;
    native.db = makeNativeDatabase({});
    const storage = await import('../useStorage.js');
    await storage.initStore();
    const originalRun = native.db.run.getMockImplementation();
    const write = Promise.withResolvers();
    const running = Promise.withResolvers();
    native.db.run.mockImplementationOnce(async (...args) => {
      running.resolve();
      await write.promise;
      return originalRun(...args);
    });

    const save = storage.updatePractice('wabisabi', draft => draft.entries.push(photoEntry));
    await running.promise;
    localStorage.setItem(wabisabi, JSON.stringify({ entries: [photoEntry] }));
    localStorage.setItem('michi_pin', 'legacy pin');
    const clear = storage.clearAllStorage(['michi_pin']);
    expect(native.db.execute).toHaveBeenCalledTimes(1);
    await expect(storage.updatePractice('wabisabi', draft => draft.entries.push(replacement)))
      .rejects.toThrow('Reset in progress');
    write.resolve();
    await Promise.all([save, clear]);
    expect(storage.readJson(wabisabi, null)).toBeNull();
    expect(await storage.readBackup()).toEqual({});
    expect(localStorage.getItem(wabisabi)).toBeNull();
    expect(localStorage.getItem('michi_pin')).toBeNull();

    await storage.updatePractice('wabisabi', draft => draft.entries.push(photoEntry));
    native.db.execute.mockRejectedValueOnce(new Error('Delete denied'));
    await expect(storage.clearAllStorage([])).rejects.toThrow('Delete denied');
    expect(storage.readJson(wabisabi).entries).toEqual([photoEntry]);
  });
});
