import { useCallback, useEffect, useRef, useState } from 'react';
import { listDevices, NO_DEVICES, type DeviceLists } from './devices';

/** The cameras, microphones and speakers that are connected now. `refresh` after a permission: the names are known then. */
export function useDeviceLists(): { lists: DeviceLists; refresh: () => void } {
  const [lists, setLists] = useState<DeviceLists>(NO_DEVICES);
  const alive = useRef(true);
  const refresh = useCallback(() => {
    void listDevices().then((next) => {
      if (alive.current) setLists(next);
    });
  }, []);
  useEffect(() => {
    alive.current = true;
    refresh();
    navigator.mediaDevices?.addEventListener?.('devicechange', refresh);
    return () => {
      alive.current = false;
      navigator.mediaDevices?.removeEventListener?.('devicechange', refresh);
    };
  }, [refresh]);
  return { lists, refresh };
}

const EVERY_MS = 70;
/** From -60 dB (a quiet room) to -8 dB (speaking loudly, close by). */
const loudness = (samples: Uint8Array): number => {
  let sum = 0;
  for (const s of samples) sum += ((s - 128) / 128) ** 2;
  const db = 20 * Math.log10(Math.sqrt(sum / samples.length) || 1e-6);
  return Math.min(1, Math.max(0, (db + 60) / 52));
};

/** How loud a microphone is, 0 to 1, about 14 times a second. It calls back instead of drawing the page again each time. */
export function useLoudness(track: MediaStreamTrack | null | undefined, onLevel: (level: number) => void): void {
  const listener = useRef(onLevel);
  listener.current = onLevel;
  useEffect(() => {
    if (!track || typeof AudioContext === 'undefined') return;
    const context = new AudioContext();
    const analyser = context.createAnalyser();
    analyser.fftSize = 1024;
    context.createMediaStreamSource(new MediaStream([track])).connect(analyser);
    const samples = new Uint8Array(analyser.fftSize);
    const timer = window.setInterval(() => {
      analyser.getByteTimeDomainData(samples);
      listener.current(loudness(samples));
    }, EVERY_MS);
    // Before the first click on a page the browser keeps sound machinery asleep.
    const wake = () => void context.resume();
    document.addEventListener('pointerdown', wake);
    document.addEventListener('keydown', wake);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('pointerdown', wake);
      document.removeEventListener('keydown', wake);
      listener.current(0);
      void context.close().catch(() => {});
    };
  }, [track]);
}
