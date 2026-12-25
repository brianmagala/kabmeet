import { useCallback, useEffect, useRef, useState } from 'react';
import { Lock, Mic, MicOff, MonitorOff, MonitorUp, Video, VideoOff } from 'lucide-react';
import { useOptionalKabmeet } from '../context/KabmeetContext';
import { Button, Chip } from '../components/ui';
import type { StartChoices } from '../lib/startChoices';
import { canShareScreen, explainRefusal, isAllowed, openBoth, openDevice, saveDevices } from './devices';
import { DeviceMenus, RefusalNote } from './DeviceMenus';
import { HearYourself, MicMeter } from './MicMeter';
import { useDeviceLists } from './useDevices';

type Kind = 'camera' | 'microphone';
type Tracks = Record<Kind, MediaStreamTrack | null>;
/** What the browser answered when a device did not open. */
type Failures = Record<Kind, unknown>;

/** For whoever helps: what happened with each device. */
export interface DeviceReport {
  camera: string;
  microphone: string;
}

function Switch({
  on,
  busy,
  onIcon: On,
  offIcon: Off,
  label,
  disabled,
  onPress,
}: {
  on: boolean;
  busy?: boolean;
  onIcon: typeof Mic;
  offIcon: typeof MicOff;
  label: string;
  disabled?: boolean;
  onPress: () => void;
}) {
  const Icon = on ? On : Off;
  return (
    <button type="button" aria-pressed={on} disabled={disabled || busy} onClick={onPress} className="kab-switch">
      <Icon className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
      <span className="text-xs font-semibold">{label}</span>
      <span className="text-[11px] opacity-80">{busy ? 'Starting…' : on ? 'On' : 'Off'}</span>
    </button>
  );
}

/** Camera picture, moving microphone bar and device menus, before anyone else can see or hear you. */
export function DevicePreview({
  value,
  onChange,
  withScreen = false,
  onReport,
}: {
  value: StartChoices;
  onChange: (choices: StartChoices) => void;
  /** Hide the screen choice where sharing makes no sense, or the browser cannot do it. */
  withScreen?: boolean;
  onReport?: (report: DeviceReport) => void;
}) {
  const small = useOptionalKabmeet()?.dataSaver ?? false;
  const picture = useRef<HTMLVideoElement>(null);
  const [tracks, setTracks] = useState<Tracks>({ camera: null, microphone: null });
  const [failed, setFailed] = useState<Failures>({ camera: null, microphone: null });
  const [starting, setStarting] = useState<Kind | 'both' | null>(null);
  /** Nobody has pressed anything yet, and the browser would ask: say first why. */
  const [mustAsk, setMustAsk] = useState(false);
  const [size, setSize] = useState('');
  const { lists, refresh } = useDeviceLists();

  const latest = useRef({ value, onChange, tracks });
  latest.current = { value, onChange, tracks };
  const gone = useRef(false);
  /** Only the latest press on a device counts. An earlier one that answers later is switched off again. */
  const turn = useRef({ camera: 0, microphone: 0 });

  const keep = useCallback((kind: Kind, track: MediaStreamTrack | null, failure: unknown = null) => {
    const old = latest.current.tracks[kind];
    if (old && old !== track) old.stop();
    latest.current.tracks = { ...latest.current.tracks, [kind]: track };
    setTracks(latest.current.tracks);
    setFailed((f) => ({ ...f, [kind]: failure }));
    if (track) track.onended = () => keep(kind, null, { name: 'NotReadableError' }); // unplugged, or taken by another app
  }, []);

  const start = useCallback(
    async (kind: Kind, wish: StartChoices) => {
      const mine = ++turn.current[kind];
      setMustAsk(false);
      setStarting(kind);
      const result = await openDevice(kind, { ...wish, small }).then(
        (track) => ({ track, failure: null }),
        (failure: unknown) => ({ track: null, failure }),
      );
      if (gone.current || mine !== turn.current[kind]) result.track?.stop();
      else {
        keep(kind, result.track, result.failure);
        refresh();
      }
      if (!gone.current) setStarting(null);
    },
    [keep, refresh, small],
  );

  const startBoth = useCallback(async () => {
    const mine = { camera: ++turn.current.camera, microphone: ++turn.current.microphone };
    setMustAsk(false);
    setStarting('both');
    const opened = await openBoth({ ...latest.current.value, small });
    for (const kind of ['camera', 'microphone'] as const) {
      const result = opened[kind];
      if (gone.current || mine[kind] !== turn.current[kind]) {
        if ('track' in result) result.track.stop();
      } else if ('track' in result) keep(kind, result.track);
      else keep(kind, null, result.error);
    }
    if (gone.current) return;
    refresh();
    setStarting(null);
  }, [keep, refresh, small]);

  // Already allowed on this site: start without a question. Otherwise wait for a press.
  useEffect(() => {
    gone.current = false;
    const { camera, microphone } = latest.current.value;
    if (camera || microphone) {
      void Promise.all([camera && isAllowed('camera'), microphone && isAllowed('microphone')]).then(([cameraOk, microphoneOk]) => {
        if (gone.current) return;
        if ((camera && !cameraOk) || (microphone && !microphoneOk)) setMustAsk(true);
        else if (camera && microphone) void startBoth();
        else void start(camera ? 'camera' : 'microphone', latest.current.value);
      });
    }
    return () => {
      gone.current = true;
      latest.current.tracks.camera?.stop();
      latest.current.tracks.microphone?.stop();
    };
    // Once, when it opens.
  }, []);

  useEffect(() => {
    const el = picture.current;
    if (!el) return;
    el.srcObject = tracks.camera ? new MediaStream([tracks.camera]) : null;
    if (tracks.camera) el.play().catch(() => {});
    else setSize('');
  }, [tracks.camera]);

  const report = useRef(onReport);
  report.current = onReport;
  useEffect(() => {
    const say = (kind: Kind, on: boolean) => (failed[kind] ? explainRefusal(failed[kind], kind).title : null) ?? (tracks[kind] ? `works (${tracks[kind]!.label || 'no name'})` : on ? 'not started' : 'off');
    report.current?.({ camera: say('camera', value.camera) + (size ? `, ${size}` : ''), microphone: say('microphone', value.microphone) });
  }, [tracks, failed, size, value.camera, value.microphone]);

  const toggle = (kind: Kind) => {
    const on = !tracks[kind];
    onChange({ ...value, [kind]: on });
    if (on) void start(kind, value);
    else {
      turn.current[kind]++;
      keep(kind, null);
      setMustAsk(false);
    }
  };

  const choose = (change: Partial<StartChoices>) => {
    const next = { ...value, ...change };
    onChange(next);
    saveDevices(change);
    if (change.cameraId && tracks.camera) void start('camera', next);
    if (change.microphoneId && tracks.microphone) void start('microphone', next);
  };

  const screenPossible = canShareScreen();
  /** The usual case: both are blocked with one press. One explanation is enough. */
  const sameFailure =
    failed.camera instanceof DOMException && failed.microphone instanceof DOMException && failed.camera.name === failed.microphone.name;
  return (
    <div className="kab-panel overflow-hidden">
      <div className="kab-preview">
        <video
          ref={picture}
          autoPlay
          playsInline
          muted
          aria-label="Your own camera"
          onResize={(e) => setSize(e.currentTarget.videoWidth ? `${e.currentTarget.videoWidth} × ${e.currentTarget.videoHeight}` : '')}
          className={`h-full w-full -scale-x-100 object-cover ${tracks.camera ? '' : 'hidden'}`}
        />
        {!tracks.camera && (
          <div className="flex h-full flex-col items-center justify-center gap-3 px-5 text-center text-white">
            {mustAsk ? (
              <>
                <p className="font-display text-lg font-semibold uppercase tracking-wide">See and hear yourself first</p>
                <p className="max-w-sm text-sm text-mist/85">
                  Your browser will ask for the {value.camera && value.microphone ? 'camera and microphone' : value.camera ? 'camera' : 'microphone'}. Nobody
                  else sees or hears you here.
                </p>
                <Button
                  icon={value.camera ? Video : Mic}
                  onClick={() => {
                    if (value.camera && value.microphone) void startBoth();
                    else void start(value.camera ? 'camera' : 'microphone', value);
                  }}
                >
                  {value.camera && value.microphone ? 'Turn on camera and microphone' : value.camera ? 'Turn on the camera' : 'Turn on the microphone'}
                </Button>
              </>
            ) : starting === 'camera' || starting === 'both' ? (
              <p role="status" className="text-sm">
                Starting your camera. If your browser asks, choose Allow.
              </p>
            ) : (
              <>
                <VideoOff className="h-9 w-9 opacity-70" strokeWidth={1.75} aria-hidden="true" />
                <p className="text-sm text-mist/85">Your camera is off</p>
              </>
            )}
          </div>
        )}
        {tracks.camera && (
          <div className="absolute left-3 top-3 flex flex-wrap gap-2">
            <Chip icon={Lock} className="border-white/15! bg-night-forest/80! text-mist!">
              Only you see this
            </Chip>
            {size && <Chip className="border-white/15! bg-night-forest/80! font-mono text-mist!">{size}</Chip>}
          </div>
        )}
      </div>

      <div className="space-y-5 p-4 sm:p-5">
        <div className={`grid gap-2.5 ${withScreen ? 'grid-cols-3' : 'grid-cols-2'}`}>
          <Switch
            label="Microphone"
            on={Boolean(tracks.microphone)}
            busy={starting === 'microphone' || starting === 'both'}
            onIcon={Mic}
            offIcon={MicOff}
            onPress={() => toggle('microphone')}
          />
          <Switch
            label="Camera"
            on={Boolean(tracks.camera)}
            busy={starting === 'camera' || starting === 'both'}
            onIcon={Video}
            offIcon={VideoOff}
            onPress={() => toggle('camera')}
          />
          {withScreen && (
            <Switch
              label="Screen"
              on={value.screen && screenPossible}
              disabled={!screenPossible}
              onIcon={MonitorUp}
              offIcon={MonitorOff}
              onPress={() => onChange({ ...value, screen: !value.screen })}
            />
          )}
        </div>
        {withScreen && (
          <p className="text-xs leading-relaxed text-muted">
            {!screenPossible
              ? 'This browser cannot share a screen. Use a computer for that. Your camera works from here.'
              : value.screen
                ? 'Next you press "Share your screen", and the browser asks which window to show.'
                : 'Switch Screen on to show your code or slides.'}
          </p>
        )}

        {sameFailure ? (
          <RefusalNote refusal={explainRefusal(failed.camera, 'both')} onRetry={() => void startBoth()} />
        ) : (
          (['camera', 'microphone'] as const).map(
            (kind) =>
              Boolean(failed[kind]) && (
                <RefusalNote key={kind} refusal={explainRefusal(failed[kind], kind)} onRetry={() => void start(kind, value)} />
              ),
          )
        )}

        <div className="space-y-3">
          <MicMeter track={tracks.microphone} />
          <HearYourself track={tracks.microphone} speakerId={value.speakerId} />
        </div>

        <DeviceMenus
          lists={lists}
          chosen={{
            cameraId: tracks.camera?.getSettings().deviceId ?? value.cameraId,
            microphoneId: tracks.microphone?.getSettings().deviceId ?? value.microphoneId,
            speakerId: value.speakerId,
          }}
          onChoose={choose}
        />
      </div>
    </div>
  );
}
