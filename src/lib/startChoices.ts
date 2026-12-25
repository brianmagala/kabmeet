/*
 * What someone chose in the camera check, for the room that opens next: which devices, and what to switch on.
 * Kept for this tab only and read once.
 */
export interface StartChoices {
  camera: boolean;
  microphone: boolean;
  /** The browser asks which window to share only after a press, so the room shows a big "Share your screen" button. */
  screen: boolean;
  cameraId?: string;
  microphoneId?: string;
  speakerId?: string;
}

const key = (sessionId: string) => `kabmeet-start:${sessionId}`;

export function saveStartChoices(sessionId: string, choices: StartChoices): void {
  try {
    window.sessionStorage.setItem(key(sessionId), JSON.stringify(choices));
  } catch {
    // Storage is blocked: the room opens with everything off.
  }
}

export function takeStartChoices(sessionId: string): StartChoices | null {
  try {
    const raw = window.sessionStorage.getItem(key(sessionId));
    window.sessionStorage.removeItem(key(sessionId));
    return raw ? (JSON.parse(raw) as StartChoices) : null;
  } catch {
    return null;
  }
}
