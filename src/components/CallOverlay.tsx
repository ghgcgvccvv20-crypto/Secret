import { useEffect, useRef, useState } from 'react';
import {
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  Monitor,
  MonitorOff,
  Phone,
  PhoneOff,
  Video,
  VideoOff,
} from 'lucide-react';
import type { ActiveCallState } from '../hooks/useWebRTCCall';
import { formatCallDuration } from '../shared/chatLogic';
import type { UserProfile } from '../shared/types';
import { Avatar } from './Avatar';

interface CallOverlayProps {
  callState: ActiveCallState;
  peerUser?: UserProfile;
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
  screenStream: MediaStream | null;
  onAccept: () => void;
  onReject: () => void;
  onEnd: () => void;
  onToggleMic: () => void;
  onToggleCamera: () => void;
  onToggleScreenShare: () => void;
}

export function CallOverlay({
  callState,
  peerUser,
  localStream,
  remoteStream,
  screenStream,
  onAccept,
  onReject,
  onEnd,
  onToggleMic,
  onToggleCamera,
  onToggleScreenShare,
}: CallOverlayProps) {
  const [minimized, setMinimized] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);

  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const screenVideoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (callState.phase !== 'active' || !callState.startedAt) {
      setElapsedSec(0);
      return;
    }
    const timer = window.setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - callState.startedAt!) / 1000));
    }, 1000);
    return () => clearInterval(timer);
  }, [callState.phase, callState.startedAt]);

  useEffect(() => {
    if (localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream;
    }
  }, [localStream, minimized]);

  useEffect(() => {
    if (remoteVideoRef.current && remoteStream) {
      remoteVideoRef.current.srcObject = remoteStream;
    }
  }, [remoteStream, minimized]);

  useEffect(() => {
    if (screenVideoRef.current && screenStream) {
      screenVideoRef.current.srcObject = screenStream;
    }
  }, [screenStream, minimized]);

  const peerName = peerUser?.name ?? 'Собеседник';
  const hasRemoteVideo = Boolean(remoteStream?.getVideoTracks().length);
  const showScreenStage = Boolean(screenStream) || callState.peerScreenSharing;

  // Incoming Call Banner
  if (callState.phase === 'incoming') {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Входящий звонок от ${peerName}`}
        className="fixed inset-x-4 top-4 z-50 mx-auto max-w-md rounded-2xl border border-slate-700/80 bg-[#17212B]/98 p-4 text-white shadow-2xl backdrop-blur-md"
      >
        <div className="flex items-center gap-3.5">
          <Avatar
            name={peerName}
            src={peerUser?.avatarUrl}
            accentColor={peerUser?.accentColor ?? '#2AABEE'}
            size="lg"
          />
          <div className="min-w-0 flex-1">
            <div className="truncate font-display text-base font-semibold">
              {peerName}
            </div>
            <div className="text-xs text-slate-300">
              {callState.callKind === 'screen'
                ? 'Приглашает на демонстрацию экрана HD'
                : callState.callKind === 'video'
                  ? 'Входящий видеозвонок...'
                  : 'Входящий аудиозвонок...'}
            </div>
          </div>
        </div>
        <div className="mt-4 flex gap-3">
          <button
            type="button"
            onClick={onReject}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-rose-600 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-rose-500"
          >
            <PhoneOff className="h-4 w-4" />
            <span>Отклонить</span>
          </button>
          <button
            type="button"
            onClick={onAccept}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-500 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-400"
          >
            <Phone className="h-4 w-4" />
            <span>Ответить</span>
          </button>
        </div>
      </div>
    );
  }

  // Minimized floating PiP bar
  if (minimized) {
    return (
      <div className="fixed right-4 bottom-20 z-50 flex items-center gap-3 rounded-2xl border border-slate-700 bg-[#17212B] px-4 py-2.5 text-white shadow-2xl">
        <Avatar
          name={peerName}
          src={peerUser?.avatarUrl}
          accentColor={peerUser?.accentColor ?? '#2AABEE'}
          size="sm"
        />
        <div className="min-w-0">
          <div className="max-w-[140px] truncate text-xs font-semibold">
            {peerName}
          </div>
          <div className="font-mono text-[11px] text-emerald-400 tabular-nums">
            {callState.phase === 'outgoing'
              ? 'Вызов...'
              : formatCallDuration(elapsedSec)}
          </div>
        </div>
        <button
          type="button"
          onClick={onToggleMic}
          aria-label={callState.micMuted ? 'Включить микрофон' : 'Выключить микрофон'}
          className={`flex h-8 w-8 items-center justify-center rounded-full ${
            callState.micMuted ? 'bg-rose-500/20 text-rose-400' : 'bg-white/10 hover:bg-white/20'
          }`}
        >
          {callState.micMuted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
        </button>
        <button
          type="button"
          onClick={() => setMinimized(false)}
          aria-label="Развернуть окно звонка"
          className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
        >
          <Maximize2 className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={onEnd}
          aria-label="Завершить звонок"
          className="flex h-8 w-8 items-center justify-center rounded-full bg-rose-600 hover:bg-rose-500"
        >
          <PhoneOff className="h-4 w-4" />
        </button>
      </div>
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Звонок с ${peerName}`}
      className="fixed inset-0 z-50 flex flex-col bg-[#0E1621]/96 text-white backdrop-blur-md"
    >
      {/* Top Call Bar */}
      <div className="flex items-center justify-between px-5 py-4">
        <div className="flex items-center gap-3">
          <Avatar
            name={peerName}
            src={peerUser?.avatarUrl}
            accentColor={peerUser?.accentColor ?? '#2AABEE'}
            size="sm"
          />
          <div>
            <div className="font-display text-sm font-semibold">{peerName}</div>
            <div className="flex items-center gap-2 font-mono text-xs text-slate-300 tabular-nums">
              <span>
                {callState.phase === 'outgoing'
                  ? 'Вызов...'
                  : formatCallDuration(elapsedSec)}
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-[#4EA4F6]">
                {showScreenStage ? 'Экран HD · Без потерь' : 'WebRTC HD'}
              </span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setMinimized(true)}
          aria-label="Свернуть звонок в угол"
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
        >
          <Minimize2 className="h-4.5 w-4.5" />
        </button>
      </div>

      {/* Center Stage */}
      <div className="relative flex flex-1 items-center justify-center overflow-hidden p-4">
        {showScreenStage && screenStream ? (
          <div className="relative flex h-full w-full max-w-6xl items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-black">
            <video
              ref={screenVideoRef}
              autoPlay
              playsInline
              muted
              className="h-full w-full object-contain"
            />
            <div className="absolute top-3 left-3 rounded-lg bg-black/70 px-3 py-1.5 text-xs font-medium text-emerald-300">
              Вы демонстрируете экран (высокая чёткость)
            </div>
          </div>
        ) : hasRemoteVideo ? (
          <video
            ref={remoteVideoRef}
            autoPlay
            playsInline
            className="h-full max-h-[75vh] w-full max-w-5xl rounded-2xl bg-black object-contain"
          />
        ) : (
          <div className="flex flex-col items-center text-center">
            <Avatar
              name={peerName}
              src={peerUser?.avatarUrl}
              accentColor={peerUser?.accentColor ?? '#2AABEE'}
              size="xl"
            />
            <h2 className="mt-4 font-display text-xl font-semibold">
              {peerName}
            </h2>
            <p className="mt-1 text-sm text-slate-300">
              {callState.phase === 'outgoing'
                ? 'Ожидание ответа собеседника...'
                : callState.peerMuted
                  ? 'Микрофон собеседника выключен'
                  : 'Голосовой и видеоканал активен'}
            </p>
            {callState.errorNotice && (
              <p className="mt-3 max-w-md rounded-xl bg-amber-500/15 px-4 py-2 text-xs text-amber-200">
                {callState.errorNotice}
              </p>
            )}
          </div>
        )}

        {/* Self Preview Video */}
        {localStream && callState.cameraEnabled && (
          <video
            ref={localVideoRef}
            autoPlay
            playsInline
            muted
            className="absolute right-6 bottom-6 h-36 w-52 rounded-2xl border border-white/20 bg-black object-cover shadow-xl"
          />
        )}
      </div>

      {/* Bottom Controls */}
      <div className="flex items-center justify-center gap-4 px-4 pb-8">
        <button
          type="button"
          onClick={onToggleMic}
          aria-label={callState.micMuted ? 'Включить микрофон' : 'Выключить микрофон'}
          className={`flex h-13 w-13 items-center justify-center rounded-full transition-colors ${
            callState.micMuted
              ? 'bg-white text-slate-900'
              : 'bg-white/15 text-white hover:bg-white/25'
          }`}
        >
          {callState.micMuted ? (
            <MicOff className="h-5 w-5" />
          ) : (
            <Mic className="h-5 w-5" />
          )}
        </button>

        <button
          type="button"
          onClick={onToggleCamera}
          aria-label={callState.cameraEnabled ? 'Выключить камеру' : 'Включить камеру'}
          className={`flex h-13 w-13 items-center justify-center rounded-full transition-colors ${
            callState.cameraEnabled
              ? 'bg-white text-slate-900'
              : 'bg-white/15 text-white hover:bg-white/25'
          }`}
        >
          {callState.cameraEnabled ? (
            <Video className="h-5 w-5" />
          ) : (
            <VideoOff className="h-5 w-5" />
          )}
        </button>

        <button
          type="button"
          onClick={onToggleScreenShare}
          aria-label={
            callState.screenSharing
              ? 'Остановить демонстрацию экрана'
              : 'Демонстрация экрана без потерь'
          }
          title="Демонстрация экрана (Zoom HD)"
          className={`flex h-13 w-13 items-center justify-center rounded-full transition-colors ${
            callState.screenSharing
              ? 'bg-[#2AABEE] text-white'
              : 'bg-white/15 text-white hover:bg-white/25'
          }`}
        >
          {callState.screenSharing ? (
            <MonitorOff className="h-5 w-5" />
          ) : (
            <Monitor className="h-5 w-5" />
          )}
        </button>

        <button
          type="button"
          onClick={onEnd}
          aria-label="Завершить звонок"
          className="flex h-13 w-16 items-center justify-center rounded-full bg-rose-600 text-white transition-colors hover:bg-rose-500"
        >
          <PhoneOff className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}
