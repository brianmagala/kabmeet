import { useId, useState } from 'react';
import { Mic, Play, TriangleAlert, Video, Volume2, type LucideIcon } from 'lucide-react';
import { Button } from '../components/ui';
import { canChooseSpeaker, thisPlatform, type DeviceLists, type DeviceOption, type Refusal, type SavedDevices } from './devices';

function DeviceSelect({
  icon: Icon,
  label,
  options,
  value,
  onChange,
  empty,
}: {
  icon: LucideIcon;
  label: string;
  options: DeviceOption[];
  value: string | undefined;
  onChange: (id: string) => void;
  /** Shown instead of the menu when there is nothing to choose. */
  empty: string;
}) {
  const id = useId();
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-muted">
        <Icon className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
        {label}
      </label>
      {options.length > 0 ? (
        <select
          id={id}
          value={options.some((o) => o.id === value) ? value : options[0]!.id}
          onChange={(e) => onChange(e.target.value)}
          className="h-11 w-full truncate rounded-full border border-border bg-surface px-4 text-base text-foreground sm:text-sm"
        >
          {options.map((o) => (
            <option key={o.id} value={o.id}>
              {o.label}
            </option>
          ))}
        </select>
      ) : (
        <p id={id} className="flex min-h-11 items-center text-sm text-muted">
          {empty}
        </p>
      )}
    </div>
  );
}

/** A short, soft two-tone sound through the chosen speaker. */
async function playTestSound(speakerId: string | undefined): Promise<void> {
  const context = new AudioContext();
  const out = context.createMediaStreamDestination();
  [523, 784].forEach((pitch, i) => {
    const tone = context.createOscillator();
    const volume = context.createGain();
    const from = context.currentTime + 0.05 + i * 0.22;
    tone.frequency.value = pitch;
    volume.gain.setValueAtTime(0, from);
    volume.gain.linearRampToValueAtTime(0.25, from + 0.03);
    volume.gain.exponentialRampToValueAtTime(0.001, from + 0.45);
    tone.connect(volume).connect(out);
    tone.start(from);
    tone.stop(from + 0.5);
  });
  const player = new Audio();
  player.srcObject = out.stream;
  if (speakerId && canChooseSpeaker()) await player.setSinkId(speakerId).catch(() => {});
  await player.play();
  await new Promise((r) => window.setTimeout(r, 900));
  await context.close();
}

/** The menus for camera, microphone and speaker. Used in the camera check and in the room. */
export function DeviceMenus({
  lists,
  chosen,
  onChoose,
}: {
  lists: DeviceLists;
  chosen: SavedDevices;
  onChoose: (change: SavedDevices) => void;
}) {
  const [playing, setPlaying] = useState(false);
  const phone = thisPlatform() !== 'computer';
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <DeviceSelect
        icon={Video}
        label="Camera"
        options={lists.cameras}
        value={chosen.cameraId}
        onChange={(cameraId) => onChoose({ cameraId })}
        empty="No camera found"
      />
      <DeviceSelect
        icon={Mic}
        label="Microphone"
        options={lists.microphones}
        value={chosen.microphoneId}
        onChange={(microphoneId) => onChoose({ microphoneId })}
        empty="No microphone found"
      />
      <DeviceSelect
        icon={Volume2}
        label="Speaker"
        options={canChooseSpeaker() ? lists.speakers : []}
        value={chosen.speakerId}
        onChange={(speakerId) => onChoose({ speakerId })}
        empty={phone ? 'Your phone chooses the speaker' : 'Your browser uses the speaker of the computer'}
      />
      <div className="flex items-end">
        <Button
          variant="outline"
          icon={Play}
          busy={playing}
          busyLabel="Playing…"
          onClick={() => {
            setPlaying(true);
            playTestSound(chosen.speakerId)
              .catch(() => {})
              .finally(() => setPlaying(false));
          }}
        >
          Play a test tone
        </Button>
      </div>
    </div>
  );
}

/** Why a device does not work, and what to do about it. */
export function RefusalNote({ refusal, onRetry }: { refusal: Refusal; onRetry?: () => void }) {
  return (
    <div role="alert" className="rounded-xl border border-amber-gold/60 bg-amber-gold/10 px-4 py-3 text-sm text-foreground">
      <p className="flex items-start gap-2 font-semibold">
        <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
        {refusal.title}
      </p>
      <ol className="mt-1.5 list-decimal space-y-1 pl-10 leading-relaxed text-muted">
        {refusal.steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
      {onRetry && (
        <Button size="sm" variant="outline" className="ml-6 mt-3" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}
