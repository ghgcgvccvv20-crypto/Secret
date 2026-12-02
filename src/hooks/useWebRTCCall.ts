import { useCallback, useEffect, useRef, useState } from 'react';
import type { CallKind, CallSignalPayload, ClientWsEvent, ServerWsEvent } from '../shared/types';

export type CallPhase = 'idle' | 'outgoing' | 'incoming' | 'active';

export interface ActiveCallState {
  callId: string;
  chatId: string;
  peerUserId: string;
  callKind: CallKind;
  phase: CallPhase;
  micMuted: boolean;
  cameraEnabled: boolean;
  screenSharing: boolean;
  peerMuted: boolean;
  peerScreenSharing: boolean;
  startedAt?: number;
  errorNotice?: string;
}

const ICE_SERVERS: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

function tuneOpusAndVideoBandwidth(sdp: string): string {
  // Prefer high-bitrate stereo Opus (128kbps) and sharp video
  return sdp.replace(
    /a=fmtp:111 (.*)/g,
    'a=fmtp:111 $1;maxaveragebitrate=128000;stereo=1;sprop-stereo=1;useinbandfec=1'
  );
}

export function useWebRTCCall(
  currentUserId: string,
  sendEvent: (event: ClientWsEvent) => void
) {
  const [callState, setCallState] = useState<ActiveCallState | null>(null);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [screenStream, setScreenStream] = useState<MediaStream | null>(null);

  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const callStateRef = useRef<ActiveCallState | null>(null);
  const pendingIceRef = useRef<RTCIceCandidateInit[]>([]);

  useEffect(() => {
    callStateRef.current = callState;
  }, [callState]);

  const cleanupStreamsAndPeer = useCallback(() => {
    pcRef.current?.close();
    pcRef.current = null;
    pendingIceRef.current = [];

    localStreamRef.current?.getTracks().forEach((t) => t.stop());
    localStreamRef.current = null;
    setLocalStream(null);

    screenStreamRef.current?.getTracks().forEach((t) => t.stop());
    screenStreamRef.current = null;
    setScreenStream(null);

    setRemoteStream(null);
  }, []);

  const acquireUserMedia = useCallback(async (withVideo: boolean): Promise<MediaStream | null> => {
    if (!navigator.mediaDevices?.getUserMedia) return null;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          sampleRate: 48000,
          channelCount: 2,
        },
        video: withVideo
          ? {
              width: { ideal: 1920, max: 1920 },
              height: { ideal: 1080, max: 1080 },
              frameRate: { ideal: 30, max: 60 },
            }
          : false,
      });
      localStreamRef.current = stream;
      setLocalStream(stream);
      return stream;
    } catch {
      // Fallback to audio-only if camera missing
      if (withVideo) {
        try {
          const audioOnly = await navigator.mediaDevices.getUserMedia({
            audio: {
              echoCancellation: true,
              noiseSuppression: true,
              autoGainControl: true,
            },
            video: false,
          });
          localStreamRef.current = audioOnly;
          setLocalStream(audioOnly);
          return audioOnly;
        } catch {
          return null;
        }
      }
      return null;
    }
  }, []);

  const acquireHighQualityDisplayMedia = useCallback(async (): Promise<MediaStream | null> => {
    if (!navigator.mediaDevices?.getDisplayMedia) return null;
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: {
          width: { ideal: 2560, max: 3840 },
          height: { ideal: 1440, max: 2160 },
          frameRate: { ideal: 60, max: 60 },
        },
        audio: true,
      });
      const videoTrack = stream.getVideoTracks()[0];
      if (videoTrack) {
        // Tell WebRTC encoder to preserve crisp UI text & edges without blur
        videoTrack.contentHint = 'detail';
      }
      screenStreamRef.current = stream;
      setScreenStream(stream);
      return stream;
    } catch {
      return null;
    }
  }, []);

  const boostScreenTrackBitrate = useCallback(async (pc: RTCPeerConnection) => {
    for (const sender of pc.getSenders()) {
      if (sender.track && sender.track.kind === 'video') {
        try {
          const params = sender.getParameters();
          if (!params.encodings || params.encodings.length === 0) {
            params.encodings = [{}];
          }
          params.encodings[0].maxBitrate = 6_000_000; // 6 Mbps crisp Zoom-style screen share
          params.degradationPreference = 'maintain-resolution';
          await sender.setParameters(params);
        } catch {
          // browser may ignore some parameters
        }
      }
    }
  }, []);

  const createPeerConnection = useCallback(
    (callId: string, chatId: string, peerUserId: string, callKind: CallKind) => {
      const pc = new RTCPeerConnection(ICE_SERVERS);
      pcRef.current = pc;

      pc.onicecandidate = (e) => {
        if (e.candidate) {
          sendEvent({
            type: 'call:ice',
            payload: {
              callId,
              chatId,
              fromUserId: currentUserId,
              toUserId: peerUserId,
              callKind,
              candidate: e.candidate.toJSON(),
            },
          });
        }
      };

      const incomingStream = new MediaStream();
      setRemoteStream(incomingStream);
      pc.ontrack = (e) => {
        e.streams[0]?.getTracks().forEach((track) => {
          incomingStream.addTrack(track);
        });
        if (e.track && !incomingStream.getTracks().includes(e.track)) {
          incomingStream.addTrack(e.track);
        }
        setRemoteStream(new MediaStream(incomingStream.getTracks()));
      };

      return pc;
    },
    [currentUserId, sendEvent]
  );

  const startCall = useCallback(
    async (chatId: string, peerUserId: string, callKind: CallKind) => {
      const callId = `call_${Date.now()}`;
      let errorNotice: string | undefined;

      const media = await acquireUserMedia(callKind === 'video');
      let display: MediaStream | null = null;
      if (callKind === 'screen') {
        display = await acquireHighQualityDisplayMedia();
        if (!display) {
          errorNotice = 'Демонстрация экрана не разрешена или недоступна в этом окне';
        }
      } else if (!media) {
        errorNotice = 'Микрофон или камера недоступны — режим сигнализации';
      }

      setCallState({
        callId,
        chatId,
        peerUserId,
        callKind,
        phase: 'outgoing',
        micMuted: false,
        cameraEnabled: callKind === 'video' && Boolean(media?.getVideoTracks().length),
        screenSharing: Boolean(display),
        peerMuted: false,
        peerScreenSharing: false,
        errorNotice,
      });

      if (display) {
        const videoTrack = display.getVideoTracks()[0];
        if (videoTrack) {
          videoTrack.onended = () => {
            screenStreamRef.current = null;
            setScreenStream(null);
            setCallState((prev) =>
              prev ? { ...prev, screenSharing: false } : prev
            );
          };
        }
      }

      sendEvent({
        type: 'call:invite',
        payload: {
          callId,
          chatId,
          fromUserId: currentUserId,
          toUserId: peerUserId,
          callKind,
          screenSharing: Boolean(display),
        },
      });
    },
    [acquireHighQualityDisplayMedia, acquireUserMedia, currentUserId, sendEvent]
  );

  const acceptCall = useCallback(async () => {
    const active = callStateRef.current;
    if (!active || active.phase !== 'incoming') return;

    const media = await acquireUserMedia(active.callKind === 'video');
    const pc = createPeerConnection(
      active.callId,
      active.chatId,
      active.peerUserId,
      active.callKind
    );

    if (media) {
      media.getTracks().forEach((t) => pc.addTrack(t, media));
    }

    setCallState((prev) =>
      prev
        ? {
            ...prev,
            phase: 'active',
            startedAt: Date.now(),
            cameraEnabled: active.callKind === 'video' && Boolean(media?.getVideoTracks().length),
          }
        : prev
    );

    sendEvent({
      type: 'call:accept',
      payload: {
        callId: active.callId,
        chatId: active.chatId,
        fromUserId: currentUserId,
        toUserId: active.peerUserId,
        callKind: active.callKind,
      },
    });
  }, [acquireUserMedia, createPeerConnection, currentUserId, sendEvent]);

  const rejectCall = useCallback(() => {
    const active = callStateRef.current;
    if (!active) return;
    sendEvent({
      type: 'call:reject',
      payload: {
        callId: active.callId,
        chatId: active.chatId,
        fromUserId: currentUserId,
        toUserId: active.peerUserId,
        callKind: active.callKind,
      },
    });
    cleanupStreamsAndPeer();
    setCallState(null);
  }, [cleanupStreamsAndPeer, currentUserId, sendEvent]);

  const endCall = useCallback(() => {
    const active = callStateRef.current;
    if (active) {
      sendEvent({
        type: 'call:end',
        payload: {
          callId: active.callId,
          chatId: active.chatId,
          fromUserId: currentUserId,
          toUserId: active.peerUserId,
          callKind: active.callKind,
        },
      });
    }
    cleanupStreamsAndPeer();
    setCallState(null);
  }, [cleanupStreamsAndPeer, currentUserId, sendEvent]);

  const toggleMic = useCallback(() => {
    const stream = localStreamRef.current;
    const active = callStateRef.current;
    if (!active) return;
    const nextMuted = !active.micMuted;
    stream?.getAudioTracks().forEach((t) => {
      t.enabled = !nextMuted;
    });
    setCallState((prev) => (prev ? { ...prev, micMuted: nextMuted } : prev));
    sendEvent({
      type: 'call:media-state',
      payload: {
        callId: active.callId,
        chatId: active.chatId,
        fromUserId: currentUserId,
        toUserId: active.peerUserId,
        callKind: active.callKind,
        muted: nextMuted,
      },
    });
  }, [currentUserId, sendEvent]);

  const toggleCamera = useCallback(async () => {
    const active = callStateRef.current;
    if (!active) return;
    const stream = localStreamRef.current;
    const existingVideo = stream?.getVideoTracks()[0];
    if (existingVideo) {
      const nextEnabled = !active.cameraEnabled;
      existingVideo.enabled = nextEnabled;
      setCallState((prev) =>
        prev ? { ...prev, cameraEnabled: nextEnabled } : prev
      );
      return;
    }
    const fresh = await acquireUserMedia(true);
    if (fresh && pcRef.current) {
      fresh.getVideoTracks().forEach((t) => pcRef.current!.addTrack(t, fresh));
      setCallState((prev) => (prev ? { ...prev, cameraEnabled: true } : prev));
    }
  }, [acquireUserMedia]);

  const toggleScreenShare = useCallback(async () => {
    const active = callStateRef.current;
    if (!active) return;

    if (active.screenSharing && screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach((t) => t.stop());
      screenStreamRef.current = null;
      setScreenStream(null);
      setCallState((prev) => (prev ? { ...prev, screenSharing: false } : prev));
      sendEvent({
        type: 'call:media-state',
        payload: {
          callId: active.callId,
          chatId: active.chatId,
          fromUserId: currentUserId,
          toUserId: active.peerUserId,
          callKind: active.callKind,
          screenSharing: false,
        },
      });
      return;
    }

    const display = await acquireHighQualityDisplayMedia();
    if (!display) {
      setCallState((prev) =>
        prev
          ? {
              ...prev,
              errorNotice: 'Доступ к экрану отклонён пользователем или недоступен',
            }
          : prev
      );
      return;
    }

    const screenTrack = display.getVideoTracks()[0];
    if (pcRef.current && screenTrack) {
      const videoSender = pcRef.current
        .getSenders()
        .find((s) => s.track?.kind === 'video');
      if (videoSender) {
        await videoSender.replaceTrack(screenTrack);
      } else {
        pcRef.current.addTrack(screenTrack, display);
      }
      await boostScreenTrackBitrate(pcRef.current);
    }

    if (screenTrack) {
      screenTrack.onended = () => {
        screenStreamRef.current = null;
        setScreenStream(null);
        setCallState((prev) =>
          prev ? { ...prev, screenSharing: false } : prev
        );
      };
    }

    setCallState((prev) =>
      prev ? { ...prev, screenSharing: true, errorNotice: undefined } : prev
    );
    sendEvent({
      type: 'call:media-state',
      payload: {
        callId: active.callId,
        chatId: active.chatId,
        fromUserId: currentUserId,
        toUserId: active.peerUserId,
        callKind: active.callKind,
        screenSharing: true,
      },
    });
  }, [acquireHighQualityDisplayMedia, boostScreenTrackBitrate, currentUserId, sendEvent]);

  const handleCallSignal = useCallback(
    async (event: Extract<ServerWsEvent, { payload: CallSignalPayload }>) => {
      const { payload } = event;
      switch (event.type) {
        case 'call:invite': {
          if (callStateRef.current) {
            sendEvent({
              type: 'call:reject',
              payload: {
                ...payload,
                fromUserId: currentUserId,
                toUserId: payload.fromUserId,
              },
            });
            return;
          }
          setCallState({
            callId: payload.callId,
            chatId: payload.chatId,
            peerUserId: payload.fromUserId,
            callKind: payload.callKind,
            phase: 'incoming',
            micMuted: false,
            cameraEnabled: payload.callKind === 'video',
            screenSharing: false,
            peerMuted: false,
            peerScreenSharing: Boolean(payload.screenSharing),
          });
          break;
        }

        case 'call:accept': {
          const active = callStateRef.current;
          if (!active || active.callId !== payload.callId) return;
          const pc = createPeerConnection(
            active.callId,
            active.chatId,
            active.peerUserId,
            active.callKind
          );

          localStreamRef.current
            ?.getTracks()
            .forEach((t) => pc.addTrack(t, localStreamRef.current!));
          screenStreamRef.current
            ?.getTracks()
            .forEach((t) => pc.addTrack(t, screenStreamRef.current!));

          if (screenStreamRef.current) {
            await boostScreenTrackBitrate(pc);
          }

          const offer = await pc.createOffer();
          const tunedSdp = offer.sdp
            ? { ...offer, sdp: tuneOpusAndVideoBandwidth(offer.sdp) }
            : offer;
          await pc.setLocalDescription(tunedSdp);

          setCallState((prev) =>
            prev ? { ...prev, phase: 'active', startedAt: Date.now() } : prev
          );

          sendEvent({
            type: 'call:offer',
            payload: {
              callId: active.callId,
              chatId: active.chatId,
              fromUserId: currentUserId,
              toUserId: active.peerUserId,
              callKind: active.callKind,
              sdp: tunedSdp,
            },
          });
          break;
        }

        case 'call:offer': {
          let pc = pcRef.current;
          if (!pc) {
            pc = createPeerConnection(
              payload.callId,
              payload.chatId,
              payload.fromUserId,
              payload.callKind
            );
          }
          if (payload.sdp) {
            await pc.setRemoteDescription(new RTCSessionDescription(payload.sdp));
            for (const c of pendingIceRef.current) {
              await pc.addIceCandidate(new RTCIceCandidate(c));
            }
            pendingIceRef.current = [];

            const answer = await pc.createAnswer();
            const tunedAnswer = answer.sdp
              ? { ...answer, sdp: tuneOpusAndVideoBandwidth(answer.sdp) }
              : answer;
            await pc.setLocalDescription(tunedAnswer);

            sendEvent({
              type: 'call:answer',
              payload: {
                callId: payload.callId,
                chatId: payload.chatId,
                fromUserId: currentUserId,
                toUserId: payload.fromUserId,
                callKind: payload.callKind,
                sdp: tunedAnswer,
              },
            });
          }
          break;
        }

        case 'call:answer': {
          const pc = pcRef.current;
          if (pc && payload.sdp) {
            await pc.setRemoteDescription(new RTCSessionDescription(payload.sdp));
            for (const c of pendingIceRef.current) {
              await pc.addIceCandidate(new RTCIceCandidate(c));
            }
            pendingIceRef.current = [];
          }
          break;
        }

        case 'call:ice': {
          if (!payload.candidate) return;
          const pc = pcRef.current;
          if (pc && pc.remoteDescription) {
            await pc.addIceCandidate(new RTCIceCandidate(payload.candidate));
          } else {
            pendingIceRef.current.push(payload.candidate);
          }
          break;
        }

        case 'call:reject':
        case 'call:end': {
          cleanupStreamsAndPeer();
          setCallState(null);
          break;
        }

        case 'call:media-state': {
          setCallState((prev) =>
            prev
              ? {
                  ...prev,
                  peerMuted:
                    payload.muted !== undefined ? payload.muted : prev.peerMuted,
                  peerScreenSharing:
                    payload.screenSharing !== undefined
                      ? payload.screenSharing
                      : prev.peerScreenSharing,
                }
              : prev
          );
          break;
        }
      }
    },
    [
      boostScreenTrackBitrate,
      cleanupStreamsAndPeer,
      createPeerConnection,
      currentUserId,
      sendEvent,
    ]
  );

  return {
    callState,
    localStream,
    remoteStream,
    screenStream,
    startCall,
    acceptCall,
    rejectCall,
    endCall,
    toggleMic,
    toggleCamera,
    toggleScreenShare,
    handleCallSignal,
  };
}
