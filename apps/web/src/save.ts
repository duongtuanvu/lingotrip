import {
  fresh,
  readProfile,
  type Profile,
} from "../../../packages/core/profile.ts";
const key = "lingotrip:profile:v1";
function store(
  mode: IDBTransactionMode,
  operation: (s: IDBObjectStore) => IDBRequest,
): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open("lingotrip", 1);
    open.onupgradeneeded = () => open.result.createObjectStore("progress");
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result,
        tx = db.transaction("progress", mode),
        r = operation(tx.objectStore("progress"));
      tx.oncomplete = () => {
        db.close();
        resolve(r.result);
      };
      tx.onabort = tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    };
  });
}
export async function restore() {
  let backup: Profile | null = null;
  let backupAt = 0;
  try {
    const raw = JSON.parse(localStorage.getItem(key) || "null");
    backup = readProfile(raw?.profile ?? raw);
    backupAt = typeof raw?.at === "number" ? raw.at : 0;
  } catch {
    /* optional fallback */
  }
  try {
    const saved = (await store("readonly", (s) => s.get(key))) as
      | { profile?: Profile; at?: number }
      | undefined;
    const durable = readProfile(saved?.profile);
    if (durable && (!backup || (saved?.at ?? 0) > backupAt)) return durable;
  } catch {
    /* restricted context */
  }
  return backup ?? fresh();
}
export function persist(profile: Profile) {
  // Synchronous fallback also covers refreshes before an IDB transaction completes.
  const snapshot = { profile, at: Date.now() };
  let synchronous = false;
  try {
    localStorage.setItem(key, JSON.stringify(snapshot));
    synchronous = true;
  } catch {
    /* IDB still attempted */
  }
  return store("readwrite", (s) => s.put(snapshot, key)).then(
    () => true,
    () => synchronous,
  );
}
