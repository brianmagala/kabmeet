// Sends our own camera, microphone and screen to a LiveKit room, and sends them again after a lost connection.
import { Track } from 'livekit-client';
import type { Room } from 'livekit-client';

export type PublishSource = 'camera' | 'microphone' | 'screen';
export type LocalTracks = Partial<Record<PublishSource, MediaStreamTrack>>;

const SOURCE_MAP: Record<PublishSource, Track.Source> = {
  camera: Track.Source.Camera,
  microphone: Track.Source.Microphone,
  screen: Track.Source.ScreenShare,
};
const SOURCES = Object.keys(SOURCE_MAP) as PublishSource[];

/**
 * One sender per connection. `tracks` is what we are sharing right now: it lives outside the room, so it is
 * still there when the room was not ready yet or the connection was lost. Call sync() once connected.
 */
export function createTrackSender(room: Room, tracks: LocalTracks) {
  const inFlight = new Map<MediaStreamTrack, Promise<string | null>>();
  const published = (source: PublishSource) => room.localParticipant.getTrackPublication(SOURCE_MAP[source])?.track;

  async function publish(track: MediaStreamTrack, source: PublishSource): Promise<string | null> {
    try {
      await room.localParticipant.publishTrack(track, {
        source: SOURCE_MAP[source],
        simulcast: source === 'camera',
        stopMicTrackOnMute: false,
      });
      // Switched off while it was on its way: off must mean off for everyone else too.
      if (tracks[source] !== track) await room.localParticipant.unpublishTrack(track, false).catch(() => {});
      return null;
    } catch (err) {
      // Switched off meanwhile, or the connection was lost and the next sync() sends it.
      if (tracks[source] !== track || room.state !== 'connected') return null;
      delete tracks[source];
      return err instanceof Error ? err.message : 'The server did not allow this.';
    }
  }

  /** Null when everyone can get it, otherwise why it was refused. The same track is never sent twice. */
  function send(source: PublishSource): Promise<string | null> {
    const track = tracks[source];
    if (!track || track.readyState === 'ended' || published(source)?.mediaStreamTrack === track) {
      return Promise.resolve(null);
    }
    const already = inFlight.get(track);
    if (already) return already;
    const sending = publish(track, source).finally(() => inFlight.delete(track));
    inFlight.set(track, sending);
    return sending;
  }

  async function takeBack(source: PublishSource): Promise<void> {
    const track = published(source);
    if (track) await room.localParticipant.unpublishTrack(track, false).catch(() => {});
  }

  /** Makes the room match `tracks`. Returns the first refusal, if any. */
  async function sync(): Promise<string | null> {
    const results = await Promise.all(
      SOURCES.map(async (source) => {
        const old = published(source);
        if (old && old.mediaStreamTrack !== tracks[source]) await takeBack(source);
        return send(source);
      }),
    );
    return results.find(Boolean) ?? null;
  }

  return { send, takeBack, sync };
}

export type TrackSender = ReturnType<typeof createTrackSender>;
