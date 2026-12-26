import { recorderMachine } from '@/features/journal/recorderMachine';
import { explore, outside, settle, type World } from '@/testing/explore';

const fail = (): never => {
  throw new Error('broken');
};

/** How many taps we try while the microphone has not answered yet */
const TAPS_WHILE_WAITING = 4;

function newWorld(): World {
  const world = outside();
  let microphone: 'off' | 'on' = 'off';
  let stops = 0;
  let kept = 0;
  let failed = 0;
  let quiet = '';
  let since: string[] = [];

  const machine = recorderMachine({
    ask: () => world.ask('permission', { yes: () => true, no: () => false, fails: fail }),
    open: () => {
      // Two recordings at once would mix, or lose one
      expect(microphone).toBe('off');
      expect(world.names()).toEqual([]);
      return world.ask('microphone on', {
        works: () => {
          microphone = 'on';
        },
        fails: fail,
      });
    },
    close: () => {
      expect(microphone).toBe('on');
      return world.ask('microphone off', {
        works: () => {
          microphone = 'off';
          return 'file';
        },
        fails: () => {
          microphone = 'off';
          failed++;
          return fail();
        },
      });
    },
  });
  const keep = () =>
    world.ask('keep the recording', {
      works: () => {
        kept++;
      },
      fails: () => {
        failed++;
        return fail();
      },
    });

  const taps: Record<string, () => void> = {
    start: machine.start,
    stop: () => {
      if (machine.phase() === 'recording') stops++;
      machine.stop(keep);
    },
    cancel: machine.cancel,
  };
  const isQuiet = () => world.names().length === 0;

  return {
    events: () => [
      ...world.events(),
      ...(since.filter((event) => event in taps).length < TAPS_WHILE_WAITING
        ? Object.keys(taps)
        : []),
    ],
    happen: (event) => {
      if (isQuiet()) {
        quiet = `${machine.phase()} ${microphone}`;
        since = [];
      }
      since.push(event);
      if (event in taps) taps[event]!();
      else expect(world.happen(event)).toBe(true);
    },
    // While nothing is waiting, the machine remembers nothing else
    name: () =>
      isQuiet()
        ? `${machine.phase()} ${microphone}`
        : `${quiet}, then ${since.join(', ')}`,
    check: () => {
      const phase = machine.phase();
      if (phase === 'recording') expect(microphone).toBe('on');
      // Nobody is recorded after they cancel, stop, or leave the screen
      if (isQuiet() && phase !== 'recording') expect(microphone).toBe('off');
      if (isQuiet()) expect(['asking', 'saving']).not.toContain(phase);
      // What they stopped is kept once, or the screen says that it failed. What they
      // cancelled is never kept
      if (isQuiet()) expect(kept + failed).toBeGreaterThanOrEqual(stops);
      expect(kept).toBeLessThanOrEqual(stops);
    },
    checkEnding: async () => {
      while (world.goWell()) await settle();
      if (machine.phase() !== 'recording') machine.start();
      while (world.goWell()) await settle();
      await settle();
      while (world.goWell()) await settle();
      expect(machine.phase()).toBe('recording');
      expect(microphone).toBe('on');
    },
  };
}

test('no order of taps and answers leaves the microphone on, or loses a recording', async () => {
  // So that a mistake in the rules above cannot make this pass by checking nothing
  expect(await explore(newWorld)).toBeGreaterThan(1000);
}, 60_000);
