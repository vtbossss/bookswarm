import { ApiError } from '@/lib/api/client';
import { canRetry, createOutbox, type Unsent } from '@/lib/createOutbox';
import { explore, outside, settle, type World } from '@/testing/explore';

jest.mock('expo-crypto', () => ({ randomUUID: jest.fn() }));
const { randomUUID } = jest.requireMock<{ randomUUID: jest.Mock }>('expo-crypto');

/**
 * What is on the disk and on the backend survives when the app closes. Everything else is
 * gone, in the middle of whatever it was doing.
 */
/** `slowWrites`: people can tap while up to this many changes still wait for the disk */
type Limits = { recordings: number; closes: boolean; slowWrites: number };

function newWorld({ recordings, closes, slowWrites }: Limits): () => World {
  return () => {
    randomUUID.mockReset();
    const world = outside();
    const disk = { list: '[]', files: new Set<string>() };
    const journal = new Set<string>();
    /** `say` has finished, so the app may not lose it any more */
    const promised = new Set<string>();
    /** They tapped Delete */
    const deleted = new Set<string>();
    /** Delete has finished, so it may not come back */
    const gone = new Set<string>();
    /**
     * Saved, but the phone does not know it: the answer was lost, or the app closed. The
     * entry is in the journal, so they can delete it there. To drop the recording by itself
     * too, the app needs `client_id` in the entry. See docs/plans/frontend.md
     */
    const unheard = new Set<string>();
    /** Changes to the list that wait for the disk, oldest first */
    let writes: string[] = [];

    function openApp() {
      let memory = JSON.parse(disk.list) as Unsent[];
      let writing = Promise.resolve();
      const outbox = createOutbox({
        list: {
          get: () => memory,
          // The same promise as persisted.ts makes: one write after another
          set: (change) => {
            memory = change(memory);
            const text = JSON.stringify(memory);
            writes.push(text);
            writing = writing.then(() =>
              world.ask('list on disk', {
                done: () => {
                  disk.list = text;
                  writes.shift();
                },
              }),
            );
            return writing;
          },
        },
        recordings: {
          keep: (id) => world.ask(`keep ${id}`, { done: () => void disk.files.add(id) }),
          remove: (id) =>
            world.ask(`remove ${id}`, { done: () => void disk.files.delete(id) }),
          keepOnly: (ids) =>
            world.ask('sweep', {
              done: () => {
                disk.files.forEach((id) => ids.includes(id) || disk.files.delete(id));
              },
            }),
        },
        save: ({ id }) => {
          // Sending costs credits, so never twice at once
          expect(world.names()).not.toContain(`send ${id}`);
          expect(disk.files.has(id)).toBe(true);
          const fail = (code: 'offline' | 'no_speech') => () => {
            throw new ApiError(code, '', false);
          };
          return world.ask(`send ${id}`, {
            saved: () => void journal.add(id),
            offline: fail('offline'),
            'saved, but the answer is lost': () => {
              journal.add(id);
              unheard.add(id);
              fail('offline')();
            },
            'no speech': fail('no_speech'),
          });
        },
        refresh: () => Promise.resolve(),
      });
      void outbox.open();
      return { outbox, memory: () => memory };
    }
    let app = openApp();
    let said = 0;

    /** The buttons that the screen shows now. See UnsentView.tsx */
    const buttons = () => [
      ...(said < recordings ? ['say'] : []),
      ...app.memory().flatMap(({ id, problem }) => {
        if (problem === null) return [];
        return canRetry(problem) ? [`retry ${id}`, `delete ${id}`] : [`delete ${id}`];
      }),
    ];

    return {
      events: () => [
        ...world.events(),
        ...(writes.length < slowWrites ? buttons() : []),
        ...(closes ? ['close the app'] : []),
      ],
      happen: (event) => {
        const id = event.split(' ')[1]!;
        if (event === 'close the app') {
          for (const item of JSON.parse(disk.list) as Unsent[]) {
            if (journal.has(item.id)) unheard.add(item.id);
          }
          world.clear();
          writes = [];
          app = openApp();
        } else if (event === 'say') {
          const name = String.fromCharCode(65 + said++);
          randomUUID.mockReturnValueOnce(name);
          void app.outbox
            .say({ uri: '', seconds: 1, book_id: 'book', chapter: '1' })
            .then(() => promised.add(name));
        } else if (event.startsWith('retry')) {
          void app.outbox.send(id);
        } else if (event.startsWith('delete')) {
          deleted.add(id);
          void app.outbox.discard(id).then(() => gone.add(id));
        } else {
          expect(world.happen(event)).toBe(true);
        }
      },
      // Each waiting write shows which part of the outbox waits for it, so nothing is hidden
      name: () =>
        JSON.stringify([
          app.memory(),
          disk.list,
          [...disk.files],
          [...journal],
          [...promised],
          [...deleted],
          [...gone],
          [...unheard],
          said,
          world.names().sort(),
          writes,
        ]).replaceAll(/\d{4}-\d\d-\d\dT[\d:.]+Z/g, ''),
      check: () => {
        const onDisk = JSON.parse(disk.list) as Unsent[];
        for (const id of promised) {
          // Nothing they said is ever lost, even if the app closes at this moment
          const safe = disk.files.has(id) && onDisk.some((item) => item.id === id);
          expect(safe || journal.has(id) || deleted.has(id)).toBe(true);
          // And they can always see it
          const seen = app.memory().some((item) => item.id === id);
          expect(seen || journal.has(id) || deleted.has(id)).toBe(true);
        }
        if (world.names().length > 0) return;
        // At rest: nothing says "Writing down your words" for ever
        expect(app.memory().every(({ problem }) => problem !== null)).toBe(true);
        // No voice stays behind after it is saved or deleted
        expect([...disk.files].sort()).toEqual(
          app
            .memory()
            .map(({ id }) => id)
            .sort(),
        );
        // Deleted means deleted
        for (const id of gone) {
          expect(journal.has(id) && !unheard.has(id)).toBe(false);
        }
      },
      checkEnding: async () => {
        const rest = async () => {
          while (world.goWell()) await settle();
        };
        await rest();
        for (const { id } of app.memory()) void app.outbox.send(id);
        await settle();
        await rest();
        for (const id of promised) {
          expect(journal.has(id) || deleted.has(id)).toBe(true);
        }
        expect(app.memory()).toEqual([]);
        expect(disk.files.size).toBe(0);
      },
    };
  };
}

// Each count shows that the explorer really went somewhere
test('one recording is never lost, however often the app closes', async () => {
  const states = await explore(newWorld({ recordings: 1, closes: true, slowWrites: 4 }));
  expect(states).toBeGreaterThan(300);
}, 60_000);

test('two recordings at once do not get in the way of each other', async () => {
  const states = await explore(newWorld({ recordings: 2, closes: false, slowWrites: 1 }));
  expect(states).toBeGreaterThan(1000);
}, 60_000);
