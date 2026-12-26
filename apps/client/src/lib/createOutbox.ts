import { randomUUID } from 'expo-crypto';

import { ApiError, type ErrorCode } from '@/lib/api/client';

/** Something said, that the backend has not saved yet */
export type Unsent = {
  id: string;
  book_id: string;
  chapter: string;
  seconds: number;
  created_at: string;
  /** Null while it is being sent */
  problem: ErrorCode | null;
};

type Outside = {
  /** The list of what is not sent. `set` finishes when it is safe on the disk */
  list: {
    get: () => Unsent[];
    set: (change: (all: Unsent[]) => Unsent[]) => Promise<void>;
  };
  recordings: {
    keep: (id: string, uri: string) => Promise<void>;
    remove: (id: string) => Promise<void>;
    keepOnly: (ids: string[]) => Promise<void>;
  };
  /** Turns it into a journal entry. The same id twice must give one entry */
  save: (item: Unsent) => Promise<void>;
  /** Shows the new entry */
  refresh: () => Promise<unknown>;
};

export type Said = Pick<Unsent, 'book_id' | 'chapter' | 'seconds'> & { uri: string };

/** These pass by themselves. A daily limit ends at midnight, and being refused costs nothing */
const WORTH_RETRYING: ErrorCode[] = [
  'offline',
  'server_error',
  'sarvam_unavailable',
  'daily_limit',
];

export const canRetry = (problem: ErrorCode) => WORTH_RETRYING.includes(problem);

/**
 * Carries what people say from the microphone to their journal, without losing a word.
 *
 * outbox.proof.test.ts tries every order of saving, failing and closing the app. Keep all
 * the logic here, so that it stays covered.
 */
export function createOutbox({ list, recordings, save, refresh }: Outside) {
  const sending = new Map<string, Promise<void>>();
  let ready = Promise.resolve();

  const setProblem = (id: string, problem: ErrorCode | null) =>
    list.set((all) => all.map((item) => (item.id === id ? { ...item, problem } : item)));

  /** Safe to call twice: the second call joins the first, because sending costs credits */
  function send(id: string): Promise<void> {
    const running = sending.get(id) ?? sendOnce(id).finally(() => sending.delete(id));
    sending.set(id, running);
    return running;
  }

  async function sendOnce(id: string): Promise<void> {
    const item = list.get().find((unsent) => unsent.id === id);
    if (!item) return;
    void setProblem(id, null);
    try {
      await save(item);
    } catch (error) {
      // Anything but the backend's own answer means that the recording cannot be read
      void setProblem(id, error instanceof ApiError ? error.code : 'audio_unreadable');
      return;
    }
    // First show the saved entry, then drop this one, so the words never disappear
    await refresh();
    await discard(id);
  }

  async function discard(id: string): Promise<void> {
    await list.set((all) => all.filter((item) => item.id !== id));
    await recordings.remove(id);
  }

  return {
    send,
    discard,

    /** When this finishes, what they said is safe on this phone, even if the app closes */
    say: async ({ uri, ...said }: Said): Promise<void> => {
      await ready;
      const id = randomUUID();
      const created_at = new Date().toISOString();
      await recordings.keep(id, uri);
      await list.set((all) => [...all, { ...said, id, created_at, problem: null }]);
      // Not awaited: the session screen shows how it goes
      void send(id);
    },

    /** Runs when the app opens, for anything left from last time */
    open: (): Promise<void> => {
      ready = recordings.keepOnly(list.get().map(({ id }) => id)).catch(() => {});
      return ready.then(() => {
        for (const { id, problem } of list.get()) {
          if (problem === null || canRetry(problem)) void send(id);
        }
      });
    },
  };
}
