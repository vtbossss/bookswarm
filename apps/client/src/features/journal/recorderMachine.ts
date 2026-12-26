export type RecorderPhase =
  | 'idle'
  /** The browser or phone is asking to use the microphone */
  | 'asking'
  | 'recording'
  | 'saving'
  /** They said no to the microphone */
  | 'refused'
  /** There is no microphone, or it could not start */
  | 'broken';

/** The microphone. Every call may take long, or fail */
export type Microphone = {
  /** False if they say no */
  ask: () => Promise<boolean>;
  /** Turns it on and starts to record. If it fails, the microphone is off */
  open: () => Promise<void>;
  /** Turns it off, even if it fails, and gives the address of the recording */
  close: () => Promise<string>;
};

/**
 * Decides when the microphone is on. People tap fast and phones answer slowly, so every use
 * of the microphone waits for the one before it.
 *
 * recorderMachine.test.ts tries every order of taps and answers. Keep all the logic here,
 * and not in the screen, so that it stays covered.
 */
export function recorderMachine(microphone: Microphone) {
  let phase: RecorderPhase = 'idle';
  let open = false;
  // Changes on every start and cancel, so a late answer to an older tap is ignored
  let attempt = 0;
  let queue = Promise.resolve();
  const listeners = new Set<() => void>();

  const go = (next: RecorderPhase) => {
    phase = next;
    listeners.forEach((listener) => listener());
  };
  const inTurn = (job: () => Promise<void>) => {
    queue = queue.then(job);
  };
  const close = () => {
    open = false;
    return microphone.close();
  };

  return {
    phase: () => phase,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },

    start: () => {
      if (phase === 'asking' || phase === 'recording' || phase === 'saving') return;
      const mine = ++attempt;
      go('asking');
      inTurn(async () => {
        if (mine !== attempt) return;
        try {
          const allowed = await microphone.ask();
          if (mine !== attempt) return;
          if (!allowed) {
            go('refused');
            return;
          }
          await microphone.open();
          open = true;
          // If they cancelled meanwhile, that cancel is next in the queue and closes it
          if (mine === attempt) go('recording');
        } catch {
          if (mine === attempt) go('broken');
        }
      });
    },

    /** `keep` must make the recording safe before it finishes */
    stop: (keep: (uri: string) => Promise<void>) => {
      if (phase !== 'recording') return;
      go('saving');
      inTurn(async () => {
        try {
          await keep(await close());
          go('idle');
        } catch {
          go('broken');
        }
      });
    },

    /** Throws the recording away. After `stop` it does nothing, because they said to save */
    cancel: () => {
      if (phase === 'saving') return;
      attempt++;
      go('idle');
      inTurn(async () => {
        if (open) await close().catch(() => {});
      });
    },
  };
}
