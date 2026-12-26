/**
 * Checks code by running it in every possible order, not only in the orders we think of.
 *
 * A world holds the real code and a pretend outside: microphone, disk and network. Nothing
 * outside answers by itself. In each state the explorer tries every next event, such as
 * "the disk write finishes", "the network fails" or "the user taps stop", and checks the
 * rules after each one. It goes on until no new state is left.
 *
 * JavaScript cannot copy running code, so every state is reached by playing its events
 * again from the start.
 */
export type World = {
  /** The names of everything that can happen now */
  events: () => string[];
  happen: (event: string) => void;
  /** Two states with the same name must behave the same from here on */
  name: () => string;
  /** Throws if a rule is broken */
  check: () => void;
  /** Throws if this state cannot end well, even when everything works from here on */
  checkEnding: () => Promise<void>;
};

/** Lets all code run until it waits for the outside world */
export const settle = () => new Promise<void>((resolve) => setImmediate(resolve));

export async function explore(newWorld: () => World, atMost = 100_000): Promise<number> {
  const seen = new Set<string>();
  let front: string[][] = [[]];
  while (front.length > 0) {
    const next: string[][] = [];
    for (const events of front) {
      const world = newWorld();
      await settle();
      try {
        for (const event of events) {
          world.happen(event);
          await settle();
        }
        // First, because two ways to the same state can differ in what was lost on the way
        world.check();
        const name = world.name();
        if (seen.has(name)) continue;
        seen.add(name);
        next.push(...world.events().map((event) => [...events, event]));
        await world.checkEnding();
      } catch (error) {
        const story = events.map((event, index) => `  ${index + 1}. ${event}`).join('\n');
        throw new Error(`${String(error)}\nThis is how to get there:\n${story}`);
      }
      if (seen.size > atMost) throw new Error(`More than ${atMost} states`);
    }
    front = next;
  }
  return seen.size;
}

type Waiting = { name: string; answers: Record<string, () => void> };

/** The pretend outside world. Every request waits here until the explorer answers it */
export function outside() {
  const waiting: Waiting[] = [];
  return {
    /** Each answer is a function that gives the result, or throws to fail */
    ask: <T>(name: string, answers: Record<string, () => T>): Promise<T> =>
      new Promise((resolve, reject) => {
        const answer = (give: () => T) => () => {
          try {
            resolve(give());
          } catch (error) {
            reject(error);
          }
        };
        waiting.push({
          name,
          answers: Object.fromEntries(
            Object.entries(answers).map(([key, give]) => [key, answer(give)]),
          ),
        });
      }),
    events: () =>
      waiting.flatMap(({ name, answers }) =>
        Object.keys(answers).map((key) => `${name}: ${key}`),
      ),
    /** Returns false if this is not an answer to anything */
    happen: (event: string): boolean => {
      const index = waiting.findIndex(({ name, answers }) =>
        Object.keys(answers).some((key) => `${name}: ${key}` === event),
      );
      if (index < 0) return false;
      const [{ name, answers }] = waiting.splice(index, 1) as [Waiting];
      answers[event.slice(name.length + 2)]!();
      return true;
    },
    /** Gives the first request its first answer, which is always the good one */
    goWell: (): boolean => {
      const first = waiting.shift();
      if (!first) return false;
      Object.values(first.answers)[0]!();
      return true;
    },
    names: () => waiting.map(({ name }) => name),
    /** The app closed, so nobody hears the answers any more */
    clear: () => waiting.splice(0),
  };
}
