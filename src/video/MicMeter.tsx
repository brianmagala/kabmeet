import { useEffect, useRef, useState } from 'react';
import { Ear, Square } from 'lucide-react';
import { Button } from '../components/ui';
import { canChooseSpeaker } from './devices';
import { useLoudness } from './useDevices';

/** Over this the microphone hears a voice, not only the room. */
export const VOICE_LEVEL = 0.42;

/** A bar that moves with the voice, and says in words once the microphone hears something. */
export function MicMeter({ track }: { track: MediaStreamTrack | null }) {
  const bar = useRef<HTMLSpanElement>(null);
  const [heard, setHeard] = useState(false);
  useEffect(() => setHeard(false), [track]);
  useLoudness(track, (level) => {
    if (bar.current) bar.current.style.transform = `scaleX(${level.toFixed(3)})`;
    if (level > VOICE_LEVEL && track) setHeard(true);
  });
  return (
    <div>
      <div className="kab-meter" aria-hidden="true">
        <span ref={bar} className="kab-meter-fill" />
      </div>
      <p role="status" className="mt-1.5 text-xs text-muted">
        {!track ? 'The microphone is off.' : heard ? 'Your microphone works: we hear something.' : 'Say something. The bar should move.'}
      </p>
    </div>
  );
}

const RECORD_SECONDS = 5;

/** Records five seconds and plays them back, so people know how others will hear them. Nothing leaves the device. */
export function HearYourself({ track, speakerId }: { track: MediaStreamTrack | null; speakerId?: string }) {
  const [step, setStep] = useState<'ready' | 'recording' | 'playing' | 'done'>('ready');
  const [left, setLeft] = useState(RECORD_SECONDS);
  const stop = useRef<() => void>(() => {});
  useEffect(() => () => stop.current(), [track]);

  if (typeof MediaRecorder === 'undefined') return null;

  const start = () => {
    if (!track) return;
    const recorder = new MediaRecorder(new MediaStream([track]));
    const player = new Audio();
    const parts: Blob[] = [];
    let address = '';
    let cancelled = false;
    setLeft(RECORD_SECONDS);
    setStep('recording');
    const tick = window.setInterval(() => setLeft((n) => Math.max(0, n - 1)), 1000);
    const finish = window.setTimeout(() => recorder.state === 'recording' && recorder.stop(), RECORD_SECONDS * 1000);
    stop.current = () => {
      cancelled = true;
      window.clearInterval(tick);
      window.clearTimeout(finish);
      if (recorder.state === 'recording') recorder.stop();
      player.pause();
      if (address) URL.revokeObjectURL(address);
      setStep('ready');
    };
    recorder.ondataavailable = (e) => parts.push(e.data);
    recorder.onstop = () => {
      window.clearInterval(tick);
      if (cancelled) return;
      address = URL.createObjectURL(new Blob(parts, { type: recorder.mimeType }));
      player.src = address;
      player.onended = () => {
        URL.revokeObjectURL(address);
        address = '';
        setStep('done');
      };
      setStep('playing');
      const chosen = speakerId && canChooseSpeaker() ? player.setSinkId(speakerId).catch(() => {}) : Promise.resolve();
      void chosen.then(() => player.play()).catch(() => setStep('done'));
    };
    recorder.start();
  };

  const busy = step === 'recording' || step === 'playing';
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <Button size="sm" variant="outline" icon={busy ? Square : Ear} disabled={!track} onClick={() => (busy ? stop.current() : start())}>
        {busy ? 'Stop' : step === 'done' ? 'Hear yourself again' : 'Hear yourself'}
      </Button>
      <span role="status" className="text-xs text-muted">
        {step === 'recording' && (
          <>
            Speak now, <span className="font-mono tabular-nums">{left}</span> s…
          </>
        )}
        {step === 'playing' && 'This is how others hear you.'}
        {step === 'done' && 'Heard nothing? Choose another microphone or speaker.'}
        {step === 'ready' && track && 'Records 5 seconds and plays them back, only to you.'}
      </span>
    </div>
  );
}
