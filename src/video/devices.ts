// Cameras, microphones and speakers of this device: opening them, listing them, and saying in plain words
// why one of them does not open.

export type OwnDevice = 'camera' | 'microphone' | 'screen' | 'both';
export type Platform = 'android' | 'iphone' | 'computer';

export interface Refusal {
  title: string;
  /** What to do, one short step after the other. */
  steps: string[];
}

export function platformOf(userAgent: string, touchPoints = 0): Platform {
  if (/android/i.test(userAgent)) return 'android';
  // An iPad says it is a Mac, but it has a touch screen.
  if (/iphone|ipad|ipod/i.test(userAgent) || (/macintosh/i.test(userAgent) && touchPoints > 1)) return 'iphone';
  return 'computer';
}

export const thisPlatform = (): Platform => platformOf(navigator.userAgent, navigator.maxTouchPoints);

/** Browsers give the camera and microphone only to https pages (and to localhost). */
export const canUseDevices = (): boolean => Boolean(navigator.mediaDevices?.getUserMedia);
export const canShareScreen = (): boolean => Boolean(navigator.mediaDevices?.getDisplayMedia);
export const canChooseSpeaker = (): boolean =>
  typeof HTMLMediaElement !== 'undefined' && 'setSinkId' in HTMLMediaElement.prototype;

const NAMES: Record<OwnDevice, string> = { camera: 'camera', microphone: 'microphone', screen: 'screen', both: 'camera and the microphone' };

/** Where people switch a blocked device on again. Different on each kind of device. */
const UNBLOCK: Record<Platform, (device: string) => string[]> = {
  android: (device) => [
    'Tap the icon at the left of the address, at the top of the page.',
    `Tap Permissions, then switch the ${device} on.`,
    'Come back here and press Try again.',
  ],
  iphone: (device) => [
    'Tap the page button in the address bar (aA or two lines), then Website Settings.',
    `Set the ${device} to Allow.`,
    `Still blocked? Open Settings, choose your browser, and allow the ${device} there.`,
  ],
  computer: (device) => [
    'Press the icon at the left of the address, at the top of the browser. It looks like a lock or two sliders.',
    `Switch the ${device} on.`,
    'Press Try again. If nothing changes, reload this page.',
  ],
};

const SYSTEM: Record<Platform, (device: string) => string[]> = {
  android: (device) => [`Open Settings, Apps, your browser, Permissions, and allow the ${device}.`, 'Come back here and press Try again.'],
  iphone: (device) => [`Open Settings, choose your browser, and allow the ${device}.`, 'Come back here and press Try again.'],
  computer: (device) => [
    `Your computer blocks the ${device} for the browser. On Windows: Settings, Privacy and security. On a Mac: System Settings, Privacy and Security.`,
    'Allow it for this browser, then start the browser again.',
  ],
};

/** Why a device did not open, and what to do. `where` can be given so that this can be tested without a browser. */
export function explainRefusal(
  err: unknown,
  device: OwnDevice,
  where: { platform: Platform; secure: boolean; framed: boolean } = {
    platform: thisPlatform(),
    secure: canUseDevices(),
    framed: window.self !== window.top,
  },
): Refusal {
  const name = NAMES[device];
  const { name: code = '', message = '' } = (err ?? {}) as { name?: string; message?: string };

  if (device !== 'screen' && !where.secure) {
    return {
      title: `The ${name} ${device === 'both' ? 'do' : 'does'} not work on this address`,
      steps: [
        `Browsers allow the ${name} only on addresses that start with https.`,
        'Ask the person who runs Kabmeet for the https address, and open it on this device.',
      ],
    };
  }
  if (/permissions? policy|disallowed by/i.test(message) || (code === 'NotAllowedError' && where.framed)) {
    return {
      title: `The site around this page blocks your ${name}`,
      steps: ['Open Kabmeet in its own tab. There the browser asks you again.'],
    };
  }
  switch (code) {
    case 'NotAllowedError':
    case 'SecurityError':
      if (/dismissed/i.test(message)) {
        return { title: 'You have not answered yet', steps: [`Press Try again, and choose Allow when the browser asks for the ${name}.`] };
      }
      if (/system/i.test(message)) return { title: `Your ${name} ${device === 'both' ? 'are' : 'is'} switched off for this browser`, steps: SYSTEM[where.platform](name) };
      if (device === 'screen') {
        return { title: 'Your screen is not shared', steps: ['Press Share again, choose a window or a tab, and press Share in the window of the browser.'] };
      }
      return { title: `Your browser blocks the ${name} for this site`, steps: UNBLOCK[where.platform](name) };
    case 'NotFoundError':
    case 'DevicesNotFoundError':
      return {
        title: `No ${name} was found`,
        steps:
          device === 'screen'
            ? ['This computer offers no screen to share. On Linux, the "desktop portal" service must be running.']
            : [`Connect a ${name}, then press Try again.`, 'You can also go on without it.'],
      };
    case 'NotReadableError':
    case 'TrackStartError':
    case 'AbortError':
      return {
        title: `Your ${name} ${device === 'both' ? 'are' : 'is'} busy`,
        steps: [`Another app or tab uses the ${name}. Close it, then press Try again.`, 'If that does not help, unplug it or restart the browser.'],
      };
    default:
      return { title: `The ${name} did not start`, steps: ['Press Try again. If it fails again, reload this page.'] };
  }
}

/** The same in one sentence, for a short notice. */
export const refusalLine = (refusal: Refusal): string => `${refusal.title}. ${refusal.steps[0]}`;

export interface DeviceWish {
  cameraId?: string;
  microphoneId?: string;
  /** Data Saver: a smaller picture. */
  small?: boolean;
}

const cameraRules = ({ cameraId, small }: DeviceWish): MediaTrackConstraints => ({
  ...(cameraId ? { deviceId: { exact: cameraId } } : { facingMode: 'user' }),
  width: { ideal: small ? 640 : 1280 },
  height: { ideal: small ? 360 : 720 },
  frameRate: { ideal: small ? 20 : 30, max: 30 },
});
const microphoneRules = ({ microphoneId }: DeviceWish): MediaTrackConstraints => ({
  ...(microphoneId ? { deviceId: { exact: microphoneId } } : {}),
  echoCancellation: true,
  noiseSuppression: true,
  autoGainControl: true,
});

/** Opens a camera or a microphone. When the one that was chosen is not connected any more, another one is used. */
export async function openDevice(device: 'camera' | 'microphone', wish: DeviceWish = {}): Promise<MediaStreamTrack> {
  const ask = async (w: DeviceWish) => {
    const stream = await navigator.mediaDevices.getUserMedia(
      device === 'camera' ? { video: cameraRules(w) } : { audio: microphoneRules(w) },
    );
    return stream.getTracks()[0]!;
  };
  if (!canUseDevices()) throw new DOMException('', 'NotSupportedError');
  try {
    return await ask(wish);
  } catch (err) {
    const chosen = device === 'camera' ? wish.cameraId : wish.microphoneId;
    const gone = err instanceof DOMException && (err.name === 'OverconstrainedError' || err.name === 'NotFoundError');
    if (!gone || !chosen) throw err;
    return ask({ small: wish.small });
  }
}

export type Opened = { track: MediaStreamTrack } | { error: unknown };

/** Opens both with one question from the browser. A missing or blocked one does not stop the other. */
export async function openBoth(wish: DeviceWish): Promise<{ camera: Opened; microphone: Opened }> {
  try {
    if (!canUseDevices()) throw new DOMException('', 'NotSupportedError');
    const stream = await navigator.mediaDevices.getUserMedia({ video: cameraRules(wish), audio: microphoneRules(wish) });
    return { camera: { track: stream.getVideoTracks()[0]! }, microphone: { track: stream.getAudioTracks()[0]! } };
  } catch {
    const one = (device: 'camera' | 'microphone'): Promise<Opened> =>
      openDevice(device, wish).then((track) => ({ track }), (error: unknown) => ({ error }));
    // One after the other: two questions at the same time confuse people, and some browsers drop the second.
    return { camera: await one('camera'), microphone: await one('microphone') };
  }
}

/**
 * The screen, sharp enough to read code: up to 1080p, few pictures a second, and "text" so the browser drops
 * pictures before it makes them blurred. The sound of a shared tab comes along when the person allows it.
 */
export async function openScreen(): Promise<{ video: MediaStreamTrack; sound?: MediaStreamTrack }> {
  const stream = await navigator.mediaDevices.getDisplayMedia({
    video: { width: { max: 1920 }, height: { max: 1080 }, frameRate: { ideal: 15, max: 15 } },
    audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    // Offered by Chromium; other browsers ignore them.
    ...{ selfBrowserSurface: 'exclude', surfaceSwitching: 'include', systemAudio: 'include' },
  });
  const video = stream.getVideoTracks()[0]!;
  if ('contentHint' in video) video.contentHint = 'text';
  return { video, sound: stream.getAudioTracks()[0] };
}

export interface DeviceOption {
  id: string;
  label: string;
}
export interface DeviceLists {
  cameras: DeviceOption[];
  microphones: DeviceOption[];
  speakers: DeviceOption[];
}
export const NO_DEVICES: DeviceLists = { cameras: [], microphones: [], speakers: [] };

/** Browsers tell the names only after the person allowed a device, so until then they are numbered. */
export async function listDevices(): Promise<DeviceLists> {
  if (!navigator.mediaDevices?.enumerateDevices) return NO_DEVICES;
  const all = await navigator.mediaDevices.enumerateDevices().catch(() => [] as MediaDeviceInfo[]);
  const pick = (kind: MediaDeviceKind, word: string) =>
    all
      .filter((d) => d.kind === kind && d.deviceId && d.deviceId !== 'communications')
      .map((d, i) => ({ id: d.deviceId, label: d.label.replace(/\s*\([0-9a-f]{4}:[0-9a-f]{4}\)$/i, '') || `${word} ${i + 1}` }));
  return { cameras: pick('videoinput', 'Camera'), microphones: pick('audioinput', 'Microphone'), speakers: pick('audiooutput', 'Speaker') };
}

/** Has the person already allowed this device? Then it can start without a question. */
export async function isAllowed(device: 'camera' | 'microphone'): Promise<boolean> {
  try {
    const status = await navigator.permissions.query({ name: device as PermissionName });
    return status.state === 'granted';
  } catch {
    return false; // this browser does not say
  }
}

const SAVED_KEY = 'kabmeet-devices';
export interface SavedDevices {
  cameraId?: string;
  microphoneId?: string;
  speakerId?: string;
}

/** The devices this person chose last time, on this device. */
export function savedDevices(): SavedDevices {
  try {
    return (JSON.parse(window.localStorage.getItem(SAVED_KEY) ?? '{}') as SavedDevices | null) ?? {};
  } catch {
    return {};
  }
}

export function saveDevices(change: SavedDevices): void {
  try {
    window.localStorage.setItem(SAVED_KEY, JSON.stringify({ ...savedDevices(), ...change }));
  } catch {
    // Storage is blocked: the choice counts until the page is closed.
  }
}
