/* Minimal promise-based IndexedDB wrapper for board documents.
   We deliberately avoid localStorage for board files: boards can be large
   (many slides, images) and must survive reloads and browser restarts. */

import type { BoardDoc, BoardMeta } from "../types";

const DB_NAME = "from-batch-107";
const DB_VERSION = 2;
const STORE_BOARDS = "boards";
const STORE_META = "meta";
const STORE_INDEX = "board-index";

let dbPromise: Promise<IDBDatabase> | null = null;

function openDB(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB is not available in this browser"));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_BOARDS)) {
        db.createObjectStore(STORE_BOARDS, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(STORE_INDEX)) {
        const index = db.createObjectStore(STORE_INDEX, { keyPath: "id" });
        const cursor = req.transaction!.objectStore(STORE_BOARDS).openCursor();
        cursor.onsuccess = () => {
          const c = cursor.result;
          if (c) {
            const d = c.value as BoardDoc;
            index.put(toMeta(d));
            c.continue();
          }
        };
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        const m = db.createObjectStore(STORE_META, { keyPath: "key" });
        void m;
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => {
      dbPromise = null;
      reject(req.error);
    };
  });
  return dbPromise;
}

function tx(
  db: IDBDatabase,
  store: string,
  mode: IDBTransactionMode,
): IDBObjectStore {
  return db.transaction(store, mode).objectStore(store);
}

function reqToPromise<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveBoard(doc: BoardDoc): Promise<void> {
  const db = await openDB();
  const toSave: BoardDoc = { ...doc, updatedAt: Date.now() };
  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(
      [STORE_BOARDS, STORE_INDEX],
      "readwrite",
    );
    transaction.objectStore(STORE_BOARDS).put(toSave);
    transaction.objectStore(STORE_INDEX).put(toMeta(toSave));
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () =>
      reject(transaction.error || new Error("Storage transaction aborted"));
  });
}

export async function getBoard(id: string): Promise<BoardDoc | undefined> {
  const db = await openDB();
  return reqToPromise<BoardDoc | undefined>(
    tx(db, STORE_BOARDS, "readonly").get(id) as IDBRequest<
      BoardDoc | undefined
    >,
  );
}

export async function deleteBoard(id: string): Promise<void> {
  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const t = db.transaction([STORE_BOARDS, STORE_INDEX], "readwrite");
    t.objectStore(STORE_BOARDS).delete(id);
    t.objectStore(STORE_INDEX).delete(id);
    t.oncomplete = () => resolve();
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error);
  });
}

export async function listBoards(): Promise<BoardMeta[]> {
  const db = await openDB();
  const all = await reqToPromise<BoardMeta[]>(
    tx(db, STORE_INDEX, "readonly").getAll() as IDBRequest<BoardMeta[]>,
  );
  return all.sort((a, b) => b.updatedAt - a.updatedAt);
}

function toMeta(d: BoardDoc): BoardMeta {
  return {
    id: d.id,
    name: d.name,
    createdAt: d.createdAt,
    updatedAt: d.updatedAt,
    slideCount: d.slides.length,
  };
}

/* generic meta store (e.g. last opened board id) */
export async function setMeta(key: string, value: unknown): Promise<void> {
  const db = await openDB();
  await reqToPromise(tx(db, STORE_META, "readwrite").put({ key, value }));
}

export async function getMeta<T>(key: string): Promise<T | undefined> {
  const db = await openDB();
  const row = await reqToPromise<{ key: string; value: T } | undefined>(
    tx(db, STORE_META, "readonly").get(key) as IDBRequest<
      { key: string; value: T } | undefined
    >,
  );
  return row?.value;
}
