import { useEffect, useRef } from 'react';
import type { RemoteTrack } from 'livekit-client';

function isLiveKitTrack(track: RemoteTrack | MediaStreamTrack): track is RemoteTrack {
  return typeof (track as RemoteTrack).attach === 'function';
}

/** Draws one remote camera or screen track (LiveKit RemoteTrack or WebRTC MediaStreamTrack). */
export function RemoteVideo({
  track,
  label,
  contain,
}: {
  track: RemoteTrack | MediaStreamTrack;
  label: string;
  contain?: boolean;
}) {
  const ref = useRef<HTMLVideoElement | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (isLiveKitTrack(track)) {
      track.attach(el);
      return () => {
        track.detach(el);
      };
    }
    el.srcObject = new MediaStream([track]);
    el.play().catch(() => {});
    return () => {
      el.srcObject = null;
    };
  }, [track]);
  return (
    <video
      ref={ref}
      autoPlay
      playsInline
      muted
      aria-label={label}
      className={`h-full w-full bg-night-forest ${contain ? 'object-contain' : 'object-cover'}`}
    />
  );
}
