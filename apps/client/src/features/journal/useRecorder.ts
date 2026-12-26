import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
  type AudioRecorder,
} from 'expo-audio';
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react';

import { recorderMachine, type Microphone } from './recorderMachine';

/** Agreed in docs/api-contract.md. The backend refuses anything longer */
export const MAX_SECONDS = 180;
const WARN_SECONDS = 15;
export const LEVELS_SHOWN = 40;
const TICK_MS = 90;

/** One voice needs one channel and little data, so weak connections can cope */
const QUALITY = {
  ...RecordingPresets.HIGH_QUALITY,
  isMeteringEnabled: true,
  numberOfChannels: 1,
  bitRate: 64_000,
  web: { mimeType: 'audio/webm;codecs=opus', bitsPerSecond: 64_000 },
};

/** A microphone that was pulled out never says that it stopped */
const CLOSE_MS = 10_000;

const microphoneOf = (recorder: AudioRecorder): Microphone => ({
  ask: async () => (await requestRecordingPermissionsAsync()).granted,
  open: async () => {
    await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
    await recorder.prepareToRecordAsync();
    recorder.record();
  },
  close: async () => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const tooLong = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error('It did not stop')), CLOSE_MS);
    });
    try {
      await Promise.race([recorder.stop(), tooLong]);
    } finally {
      clearTimeout(timer);
    }
    await setAudioModeAsync({ allowsRecording: false });
    if (!recorder.uri) throw new Error('No recording');
    return recorder.uri;
  },
});

export type Recorded = { uri: string; seconds: number };

/** Quiet is about -50 dB and loud speech about -10 dB. Gives 0 to 1 */
const loudness = (decibels: number) => Math.min(1, Math.max(0, (decibels + 50) / 40));

export function useRecorder(onRecorded: (recorded: Recorded) => Promise<void>) {
  const recorder = useAudioRecorder(QUALITY);
  const [seconds, setSeconds] = useState(0);
  const [levels, setLevels] = useState<number[]>([]);
  const machine = useMemo(() => recorderMachine(microphoneOf(recorder)), [recorder]);
  const phase = useSyncExternalStore(machine.subscribe, machine.phase, machine.phase);

  const start = useCallback(() => {
    setSeconds(0);
    setLevels([]);
    machine.start();
  }, [machine]);

  const stop = useCallback(() => {
    // Read now, because a closed recorder forgets it
    const length = Math.round(recorder.getStatus().durationMillis / 1000);
    machine.stop((uri) => onRecorded({ uri, seconds: length }));
  }, [machine, recorder, onRecorded]);

  useEffect(() => {
    if (phase !== 'recording') return;
    const timer = setInterval(() => {
      const { durationMillis, metering } = recorder.getStatus();
      setSeconds(durationMillis / 1000);
      setLevels((all) => [...all, loudness(metering ?? -160)].slice(-LEVELS_SHOWN));
      if (durationMillis >= MAX_SECONDS * 1000) stop();
    }, TICK_MS);
    return () => clearInterval(timer);
  }, [phase, recorder, stop]);

  // Leaving the screen turns the microphone off
  useEffect(() => machine.cancel, [machine]);

  const secondsLeft = Math.ceil(MAX_SECONDS - seconds);
  return {
    phase,
    seconds,
    levels,
    secondsLeft: secondsLeft <= WARN_SECONDS ? secondsLeft : null,
    start,
    stop,
    cancel: machine.cancel,
  };
}
