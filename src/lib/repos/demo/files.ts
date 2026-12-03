/**
 * DEMO FILE STORE — keeps picked files in this browser (IndexedDB) so photos, logos and
 * voice notes still show after a reload. Nothing is sent anywhere.
 */
const DB_NAME = "dreamshooter-demo-files";
const STORE = "files";

type StoredFile = { id: string; name: string; type: string; blob: Blob };

const urlById = new Map<string, string>();
const idByUrl = new Map<string, string>();
let restoring: Promise<void> | undefined;
let sequence = 0;

function openDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === "undefined") return Promise.resolve(null);
  return new Promise((resolve) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: "id" });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => resolve(null);
  });
}

function run(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest | void): Promise<unknown> {
  return openDb().then(
    (db) =>
      new Promise((resolve) => {
        if (!db) return resolve(undefined);
        const tx = db.transaction(STORE, mode);
        const request = work(tx.objectStore(STORE));
        tx.oncomplete = () => {
          db.close();
          resolve(request ? request.result : undefined);
        };
        tx.onerror = () => {
          db.close();
          resolve(undefined);
        };
      }),
  );
}

function register(id: string, url: string): void {
  urlById.set(id, url);
  idByUrl.set(url, id);
}

/** Recreates a URL for every stored file. Runs once, before any saved data is read. */
export function filesReady(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  restoring ??= run("readonly", (store) => store.getAll()).then((rows) => {
    for (const row of (rows as StoredFile[] | undefined) ?? []) {
      if (!urlById.has(row.id)) register(row.id, URL.createObjectURL(row.blob));
    }
  });
  return restoring;
}

export function fileIdForUrl(url: string): string | undefined {
  return idByUrl.get(url);
}

export function urlForFileId(id: string): string | undefined {
  return urlById.get(id);
}

export function keepFile(file: Blob, name: string): string {
  sequence += 1;
  const id = `f-${Date.now().toString(36)}-${sequence}`;
  const url = URL.createObjectURL(file);
  register(id, url);
  const row: StoredFile = { id, name, type: file.type, blob: file };
  void run("readwrite", (store) => store.put(row));
  return url;
}

export function releaseFile(url: string): void {
  const id = idByUrl.get(url);
  if (!id) return;
  idByUrl.delete(url);
  urlById.delete(id);
  URL.revokeObjectURL(url);
  void run("readwrite", (store) => store.delete(id));
}

export async function clearFiles(): Promise<void> {
  await run("readwrite", (store) => store.clear());
}
