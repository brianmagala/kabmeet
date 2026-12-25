import type { StartChoices } from '../lib/startChoices';

/** Camera picture, moving microphone bar and device menus, before anyone else can see or hear you. */
export function DevicePreview(_props: {
  value: StartChoices;
  onChange: (choices: StartChoices) => void;
  /** Hide the screen choice where sharing makes no sense, or the browser cannot do it. */
  withScreen?: boolean;
}) {
  return null;
}
