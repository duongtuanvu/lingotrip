const timeoutMs = 2000;
type Dependencies = {
  open: () => IDBOpenDBRequest;
  deadline: (expire: () => void) => () => void;
};
const browser: Dependencies = {
  open: () => indexedDB.open("lingotrip", 1),
  deadline: (expire) => {
    const timer = setTimeout(expire, timeoutMs);
    return () => clearTimeout(timer);
  },
};

function abortPending(transaction?: IDBTransaction | null) {
  try {
    transaction?.abort();
  } catch {
    // A completed/inactive transaction cannot be rolled back.
  }
}

export function withProgressStore(
  mode: IDBTransactionMode,
  operation: (store: IDBObjectStore) => IDBRequest,
  dependencies = browser,
): Promise<unknown> {
  return new Promise((resolve, reject) => {
    let finished = false;
    let cancelDeadline = () => {};
    let db: IDBDatabase | undefined;
    let tx: IDBTransaction | undefined;
    const close = () => {
      db?.close();
      db = undefined;
    };
    const fail = (error: unknown) => {
      if (finished) return;
      finished = true;
      cancelDeadline();
      // A save that did open before the deadline must not be left pending.
      abortPending(tx);
      close();
      reject(error);
    };
    try {
      cancelDeadline = dependencies.deadline(() => {
        fail(new Error("IndexedDB progress operation timed out"));
      });
      const open = dependencies.open();
      open.onblocked = () => fail(new Error("IndexedDB progress open blocked"));
      open.onerror = () => fail(open.error);
      open.onupgradeneeded = () => {
        if (finished) {
          // An IDB open request itself cannot be cancelled by the caller.
          abortPending(open.transaction);
          return;
        }
        try {
          tx = open.transaction ?? undefined;
          open.result.createObjectStore("progress");
        } catch (error) {
          fail(error);
        }
      };
      open.onsuccess = () => {
        db = open.result;
        if (finished) {
          // Do not execute operations after falling back, especially writes.
          close();
          return;
        }
        try {
          tx = db.transaction("progress", mode);
          const active = tx;
          const request = operation(active.objectStore("progress"));
          active.onabort = active.onerror = () => fail(active.error);
          active.oncomplete = () => {
            if (finished) return;
            let result: unknown;
            try {
              result = request.result;
            } catch (error) {
              fail(error);
              return;
            }
            finished = true;
            cancelDeadline();
            close();
            resolve(result);
          };
        } catch (error) {
          fail(error);
        }
      };
    } catch (error) {
      fail(error);
    }
  });
}
