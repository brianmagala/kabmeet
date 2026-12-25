// Connects the Room to the media server (LiveKit) when configured, or falls back cleanly
// to direct WebRTC peer-to-peer + local hardware preview over Kabmeet's WebSocket so
// camera, microphone, and screen sharing always work out of the box.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DisconnectReason, Room, RoomEvent, Track } from 'livekit-client';
import type { RemoteTrack, RemoteTrackPublication, RemoteParticipant } from 'livekit-client';
import type { RoomParticipant } from '../types/kabmeet';
import type { RtcSignalMessage } from '../hooks/useSessionRealtime';
import { createTrackSender } from './trackSender';
import type { LocalTracks, PublishSource, TrackSender } from './trackSender';

/** 'elsewhere': the same person opened the room again, and video and sound moved there. */
export type VideoStatus = 'idle' | 'connecting' | 'connected' | 'p2p' | 'unconfigured' | 'error' | 'elsewhere';

export interface RemoteVideoTracks {
  camera?: RemoteTrack | MediaStreamTrack;
  screen?: RemoteTrack | MediaStreamTrack;
}

interface TokenResponse {
  configured: boolean;
  message?: string;
  url?: string;
  token?: string;
}

interface Options {
  sessionId: string;
  /** True once the person has a seat in the room (not while waiting, not before joining). */
  enabled: boolean;
  /** Data Saver: listen only, do not download other people's video. */
  audioOnly: boolean;
  apiFetch: <T>(path: string, init?: RequestInit) => Promise<T>;
  clientId?: string | null;
  participants?: RoomParticipant[];
  sendSignal?: (
    targetClientId: string,
    payload: {
      description?: RTCSessionDescriptionInit;
      candidate?: RTCIceCandidateInit;
      trackKinds?: Record<string, 'camera' | 'screen'>;
    },
  ) => void;
  setSignalHandler?: (handler: ((msg: RtcSignalMessage) => void) | null) => void;
}

interface PeerEntry {
  clientId: string;
  userId: string;
  pc: RTCPeerConnection;
  senders: Partial<Record<PublishSource, RTCRtpSender>>;
  makingOffer: boolean;
  ignoreOffer: boolean;
  remoteTrackKinds: Record<string, 'camera' | 'screen'>;
  remoteTracks: {
    camera?: MediaStreamTrack;
    screen?: MediaStreamTrack;
    audioEl?: HTMLAudioElement;
  };
}

const ICE_SERVERS: RTCIceServer[] = [{ urls: 'stun:stun.l.google.com:19302' }];

export function useRoomVideo({
  sessionId,
  enabled,
  audioOnly,
  apiFetch,
  clientId,
  participants = [],
  sendSignal,
  setSignalHandler,
}: Options) {
  const [status, setStatus] = useState<VideoStatus>('idle');
  const [message, setMessage] = useState<string | null>(null);
  const [remoteVideo, setRemoteVideo] = useState<Record<string, RemoteVideoTracks>>({});
  const [activeSpeakers, setActiveSpeakers] = useState<string[]>([]);
  const [soundBlocked, setSoundBlocked] = useState(false);

  const statusRef = useRef<VideoStatus>('idle');
  statusRef.current = status;

  const roomRef = useRef<Room | null>(null);
  const senderRef = useRef<TrackSender | null>(null);
  const audioOnlyRef = useRef(audioOnly);
  audioOnlyRef.current = audioOnly;
  const apiFetchRef = useRef(apiFetch);
  apiFetchRef.current = apiFetch;
  const clientIdRef = useRef(clientId ?? null);
  clientIdRef.current = clientId ?? null;
  const sendSignalRef = useRef(sendSignal);
  sendSignalRef.current = sendSignal;

  const localTracksRef = useRef<LocalTracks>({});
  const peersRef = useRef<Map<string, PeerEntry>>(new Map());
  const participantsRef = useRef(participants);
  participantsRef.current = participants;

  const currentTrackKinds = useCallback((): Record<string, 'camera' | 'screen'> => {
    const map: Record<string, 'camera' | 'screen'> = {};
    if (localTracksRef.current.camera) map[localTracksRef.current.camera.id] = 'camera';
    if (localTracksRef.current.screen) map[localTracksRef.current.screen.id] = 'screen';
    return map;
  }, []);

  const refreshP2PRemote = useCallback(() => {
    if (statusRef.current !== 'p2p') return;
    const next: Record<string, RemoteVideoTracks> = {};
    peersRef.current.forEach((peer) => {
      // No media server stands in between here, so each browser follows the host's decisions itself.
      const person = participantsRef.current.find((p) => p.clientId === peer.clientId);
      const audio = peer.remoteTracks.audioEl;
      if (audio) {
        audio.muted = !person?.isSpeaker || Boolean(person.mutedByHost);
        if (!audio.muted && audio.paused) {
          audio.play().catch((err) => {
            if (err instanceof DOMException && err.name === 'NotAllowedError') setSoundBlocked(true);
          });
        }
      }
      if (audioOnlyRef.current || !person?.isSpeaker) return;
      const entry: RemoteVideoTracks = {};
      if (peer.remoteTracks.camera && peer.remoteTracks.camera.readyState !== 'ended') {
        entry.camera = peer.remoteTracks.camera;
      }
      if (peer.remoteTracks.screen && peer.remoteTracks.screen.readyState !== 'ended') {
        entry.screen = peer.remoteTracks.screen;
      }
      if (entry.camera || entry.screen) {
        next[peer.userId] = entry;
      }
    });
    setRemoteVideo(next);
  }, []);

  const closePeer = useCallback((remoteClientId: string) => {
    const entry = peersRef.current.get(remoteClientId);
    if (!entry) return;
    entry.remoteTracks.audioEl?.remove();
    entry.pc.onicecandidate = null;
    entry.pc.ontrack = null;
    entry.pc.onnegotiationneeded = null;
    entry.pc.close();
    peersRef.current.delete(remoteClientId);
  }, []);

  const ensurePeer = useCallback(
    (remoteClientId: string, remoteUserId: string): PeerEntry | null => {
      if (typeof RTCPeerConnection === 'undefined') return null;
      const existing = peersRef.current.get(remoteClientId);
      if (existing) return existing;

      const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
      const entry: PeerEntry = {
        clientId: remoteClientId,
        userId: remoteUserId,
        pc,
        senders: {},
        makingOffer: false,
        ignoreOffer: false,
        remoteTrackKinds: {},
        remoteTracks: {},
      };
      peersRef.current.set(remoteClientId, entry);

      // Attach any already-active local camera/mic/screen tracks
      (['microphone', 'camera', 'screen'] as PublishSource[]).forEach((source) => {
        const track = localTracksRef.current[source];
        if (track && track.readyState !== 'ended') {
          entry.senders[source] = pc.addTrack(track);
        }
      });

      pc.onicecandidate = ({ candidate }) => {
        if (candidate) {
          sendSignalRef.current?.(remoteClientId, { candidate: candidate.toJSON() });
        }
      };

      pc.onnegotiationneeded = async () => {
        try {
          entry.makingOffer = true;
          await pc.setLocalDescription();
          if (pc.localDescription) {
            sendSignalRef.current?.(remoteClientId, {
              description: pc.localDescription.toJSON(),
              trackKinds: currentTrackKinds(),
            });
          }
        } catch {
          // Ignore negotiation race
        } finally {
          entry.makingOffer = false;
        }
      };

      pc.ontrack = ({ track }) => {
        if (track.kind === 'audio') {
          const el = entry.remoteTracks.audioEl ?? document.createElement('audio');
          el.autoplay = true;
          el.style.display = 'none';
          el.srcObject = new MediaStream([track]);
          if (!el.parentNode) document.body.appendChild(el);
          entry.remoteTracks.audioEl = el;
          refreshP2PRemote();
          return;
        }

        const kind = entry.remoteTrackKinds[track.id] ?? (entry.remoteTracks.camera ? 'screen' : 'camera');
        const show = () => {
          entry.remoteTracks[kind] = track;
          refreshP2PRemote();
        };
        const hide = () => {
          if (entry.remoteTracks[kind] !== track) return;
          delete entry.remoteTracks[kind];
          refreshP2PRemote();
        };
        // When the other side switches it off, the track here is muted. It does not end.
        track.onmute = hide;
        track.onunmute = show;
        track.onended = hide;
        show();
      };

      return entry;
    },
    [currentTrackKinds, refreshP2PRemote],
  );

  // Primary connection effect (LiveKit when configured, direct P2P fallback when not)
  useEffect(() => {
    if (!enabled || !sessionId) return;
    let cancelled = false;
    let retryTimer: number | undefined;
    const audioElements = new Map<RemoteTrack, HTMLMediaElement>();
    // The page switches the camera and microphone off. A lost connection must not, or nothing is left to send again.
    const room = new Room({ adaptiveStream: true, dynacast: true, stopLocalTrackOnUnpublish: false });
    roomRef.current = room;

    const wantsTrack = (pub: RemoteTrackPublication) => !(audioOnlyRef.current && pub.kind === 'video');

    const refreshRemote = () => {
      if (cancelled) return;
      const next: Record<string, RemoteVideoTracks> = {};
      room.remoteParticipants.forEach((p: RemoteParticipant) => {
        const entry: RemoteVideoTracks = {};
        const cam = p.getTrackPublication(Track.Source.Camera);
        const scr = p.getTrackPublication(Track.Source.ScreenShare);
        if (cam?.track && cam.kind === 'video' && !cam.isMuted) entry.camera = cam.track as RemoteTrack;
        if (scr?.track && scr.kind === 'video') entry.screen = scr.track as RemoteTrack;
        if (entry.camera || entry.screen) next[p.identity] = entry;
      });
      setRemoteVideo(next);
    };

    /** Sends what we switched on before the room was ready, or were sharing when the connection was lost. */
    const shareOurs = async () => {
      const refused = await senderRef.current?.sync();
      if (!cancelled && refused) setMessage(`Other people may not see or hear you: ${refused}`);
    };

    room
      .on(RoomEvent.TrackPublished, (pub: RemoteTrackPublication) => {
        if (wantsTrack(pub)) pub.setSubscribed(true);
      })
      .on(RoomEvent.TrackSubscribed, (track: RemoteTrack) => {
        if (track.kind === Track.Kind.Audio) {
          const el = track.attach();
          el.style.display = 'none';
          document.body.appendChild(el);
          audioElements.set(track, el);
        }
        refreshRemote();
      })
      .on(RoomEvent.TrackUnsubscribed, (track: RemoteTrack) => {
        audioElements.get(track)?.remove();
        audioElements.delete(track);
        // The library still lists the track while it tells us it is gone, so look right after.
        queueMicrotask(refreshRemote);
      })
      .on(RoomEvent.TrackMuted, refreshRemote)
      .on(RoomEvent.TrackUnmuted, refreshRemote)
      .on(RoomEvent.ParticipantDisconnected, refreshRemote)
      .on(RoomEvent.ActiveSpeakersChanged, (speakers) => setActiveSpeakers(speakers.map((s) => s.identity)))
      .on(RoomEvent.AudioPlaybackStatusChanged, (playing: boolean) => setSoundBlocked(!playing))
      .on(RoomEvent.Reconnecting, () => setStatus('connecting'))
      .on(RoomEvent.Reconnected, () => {
        setStatus('connected');
        void shareOurs();
      })
      .on(RoomEvent.Disconnected, (reason) => {
        senderRef.current = null;
        if (cancelled) return;
        if (reason === DisconnectReason.DUPLICATE_IDENTITY) {
          // Connecting again would throw the other one out, which would then do the same to us, for ever.
          setStatus('elsewhere');
          setMessage(
            'You opened this room in another tab or on another device, so video and sound moved there. Reload this page to use them here.',
          );
          return;
        }
        setStatus('connecting');
        retryTimer = window.setTimeout(connect, 3000);
      });

    async function connect() {
      if (cancelled) return;
      setStatus('connecting');
      try {
        const res = await apiFetchRef.current<TokenResponse>(`/api/sessions/${sessionId}/video-token`, {
          method: 'POST',
        });
        if (cancelled) return;
        if (!res.configured || !res.url || !res.token) {
          // LiveKit is off: activate direct peer-to-peer WebRTC + local hardware preview mode
          setStatus('p2p');
          setMessage(null);
          return;
        }
        await room.connect(res.url, res.token, { autoSubscribe: false });
        if (cancelled) return;
        room.remoteParticipants.forEach((p) =>
          p.trackPublications.forEach((pub) => {
            if (wantsTrack(pub)) pub.setSubscribed(true);
          }),
        );
        setStatus('connected');
        setMessage(null);
        refreshRemote();
        senderRef.current = createTrackSender(room, localTracksRef.current);
        void shareOurs();
      } catch (err) {
        if (cancelled) return;
        setStatus('error');
        setMessage(err instanceof Error ? err.message : 'Could not connect to video.');
        retryTimer = window.setTimeout(connect, 5000);
      }
    }

    connect();

    return () => {
      cancelled = true;
      window.clearTimeout(retryTimer);
      audioElements.forEach((el) => el.remove());
      room.removeAllListeners();
      room.disconnect(false).catch(() => {});
      roomRef.current = null;
      senderRef.current = null;
      Array.from(peersRef.current.keys()).forEach(closePeer);
      setRemoteVideo({});
      setActiveSpeakers([]);
      setSoundBlocked(false);
      setStatus('idle');
    };
  }, [enabled, sessionId, closePeer]);

  // Browsers allow no sound before the first click, tap or key press on a page. Someone who opened a shared link
  // has not done that yet, so start the sound when they do.
  useEffect(() => {
    if (!soundBlocked) return;
    const start = () => {
      setSoundBlocked(false);
      const room = roomRef.current;
      if (room?.state === 'connected') room.startAudio().catch(() => setSoundBlocked(true));
      refreshP2PRemote();
    };
    document.addEventListener('click', start);
    document.addEventListener('keydown', start);
    return () => {
      document.removeEventListener('click', start);
      document.removeEventListener('keydown', start);
    };
  }, [soundBlocked, refreshP2PRemote]);

  // Handle incoming P2P WebRTC signaling over Kabmeet's WebSocket
  useEffect(() => {
    if (!setSignalHandler) return;
    if (!enabled || status !== 'p2p') {
      setSignalHandler(null);
      return;
    }

    setSignalHandler(async (msg) => {
      if (statusRef.current !== 'p2p') return;
      const peer = ensurePeer(msg.fromClientId, msg.fromUserId);
      if (!peer) return;
      if (msg.trackKinds) {
        Object.assign(peer.remoteTrackKinds, msg.trackKinds);
      }

      const pc = peer.pc;
      const polite = Boolean(clientIdRef.current && clientIdRef.current < msg.fromClientId);

      try {
        if (msg.description) {
          const offerCollision =
            msg.description.type === 'offer' &&
            (peer.makingOffer || pc.signalingState !== 'stable');
          peer.ignoreOffer = !polite && offerCollision;
          if (peer.ignoreOffer) return;

          await pc.setRemoteDescription(msg.description);
          if (msg.description.type === 'offer') {
            await pc.setLocalDescription();
            if (pc.localDescription) {
              sendSignalRef.current?.(msg.fromClientId, {
                description: pc.localDescription.toJSON(),
                trackKinds: currentTrackKinds(),
              });
            }
          }
        } else if (msg.candidate) {
          try {
            await pc.addIceCandidate(msg.candidate);
          } catch {
            if (!peer.ignoreOffer) {
              // Ignore transient ICE candidate ordering issues
            }
          }
        }
      } catch {
        // Keep room resilient if one peer disconnects mid-handshake
      }
    });

    return () => setSignalHandler(null);
  }, [enabled, status, setSignalHandler, ensurePeer, currentTrackKinds]);

  // Maintain peer connections with admitted room participants when in P2P mode
  useEffect(() => {
    if (!enabled || status !== 'p2p' || !clientId) return;
    const activeIds = new Set(participants.map((p) => p.clientId));

    // Clean up departed peers
    Array.from(peersRef.current.keys()).forEach((cid) => {
      if (!activeIds.has(cid)) {
        closePeer(cid);
      }
    });

    // Establish connections with peers who have a lower/higher ID (higher clientId initiates)
    participants.forEach((p) => {
      if (p.clientId === clientId) return;
      const existed = peersRef.current.has(p.clientId);
      const entry = ensurePeer(p.clientId, p.userId);
      if (entry && !existed && clientId > p.clientId) {
        // Trigger initial offer if this peer has no tracks attached yet
        if (Object.keys(localTracksRef.current).length === 0) {
          entry.pc
            .createOffer({ offerToReceiveAudio: true, offerToReceiveVideo: true })
            .then((offer) => entry.pc.setLocalDescription(offer))
            .then(() => {
              if (entry.pc.localDescription) {
                sendSignalRef.current?.(p.clientId, {
                  description: entry.pc.localDescription.toJSON(),
                  trackKinds: currentTrackKinds(),
                });
              }
            })
            .catch(() => {});
        }
      }
    });

    refreshP2PRemote();
  }, [enabled, status, clientId, participants, ensurePeer, closePeer, currentTrackKinds, refreshP2PRemote]);

  // Data Saver can be switched while in the room.
  useEffect(() => {
    const room = roomRef.current;
    if (room && room.state === 'connected') {
      room.remoteParticipants.forEach((p) =>
        p.trackPublications.forEach((pub) => {
          if (pub.kind === 'video') pub.setSubscribed(!audioOnly);
        }),
      );
    }
    refreshP2PRemote();
  }, [audioOnly, refreshP2PRemote]);

  const publish = useCallback(async (track: MediaStreamTrack, source: PublishSource): Promise<string | null> => {
    if (statusRef.current === 'error' || statusRef.current === 'elsewhere') {
      return 'Could not connect to media server.';
    }
    localTracksRef.current[source] = track;
    if (senderRef.current && roomRef.current?.state === 'connected') {
      setMessage(null);
      return senderRef.current.send(source);
    }

    // Still connecting to LiveKit: it is sent as soon as the room is ready. Without LiveKit: attach it to
    // the people who are here now.
    peersRef.current.forEach((peer) => {
      const existingSender = peer.senders[source];
      if (existingSender) {
        void existingSender.replaceTrack(track).catch(() => {});
      } else {
        peer.senders[source] = peer.pc.addTrack(track);
      }
    });

    return null;
  }, []);

  const unpublish = useCallback(async (source: PublishSource) => {
    delete localTracksRef.current[source];
    if (roomRef.current?.state === 'connected') await senderRef.current?.takeBack(source);
    peersRef.current.forEach((peer) => {
      const sender = peer.senders[source];
      if (sender) {
        try {
          peer.pc.removeTrack(sender);
        } catch {
          // Ignore already removed sender
        }
        delete peer.senders[source];
      }
    });
  }, []);

  return useMemo(
    () => ({ status, message, remoteVideo, activeSpeakers, soundBlocked, publish, unpublish }),
    [status, message, remoteVideo, activeSpeakers, soundBlocked, publish, unpublish],
  );
}
