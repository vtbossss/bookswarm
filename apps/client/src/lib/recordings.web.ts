/** Recordings kept in this browser until the backend has them. See recordings.ts */

const DATABASE = 'blurt';
const TABLE = 'unsent';

/** Also in memory, because some private windows refuse to save */
const inMemory = new Map<string, Blob>();

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(TABLE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function run<T>(
  mode: IDBTransactionMode,
  action: (table: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const database = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = database.transaction(TABLE, mode);
      const request = action(transaction.objectStore(TABLE));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    database.close();
  }
}

export async function keepRecording(id: string, uri: string): Promise<void> {
  const blob = await (await fetch(uri)).blob();
  URL.revokeObjectURL(uri);
  inMemory.set(id, blob);
  await run('readwrite', (table) => table.put(blob, id)).catch(() => {});
}

export async function attachRecording(
  form: FormData,
  field: string,
  id: string,
): Promise<void> {
  const blob =
    inMemory.get(id) ??
    (await run<Blob | undefined>('readonly', (table) => table.get(id)).catch(() => {}));
  if (!blob) throw new Error('This recording is gone');
  // Safari records MP4, other browsers WebM
  form.append(field, blob, `${id}.${blob.type.includes('mp4') ? 'mp4' : 'webm'}`);
}

export async function removeRecording(id: string): Promise<void> {
  inMemory.delete(id);
  await run('readwrite', (table) => table.delete(id)).catch(() => {});
}

/** Deletes every other recording, so no voice stays behind after a crash */
export async function keepOnly(ids: string[]): Promise<void> {
  const all = await run('readonly', (table) => table.getAllKeys()).catch(() => []);
  const strays = all.map(String).filter((id) => !ids.includes(id));
  await Promise.all(strays.map(removeRecording));
}
