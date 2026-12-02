import { useEffect, useState } from 'react';
import { Bell, KeyRound, Lock, Shield, Unlock, X } from 'lucide-react';
import type { PrivacyLevel, PrivacySettings, UserProfile } from '../shared/types';
import {
  getNotificationPermissionState,
  requestPushPermission,
  sendPushNotification,
} from '../utils/notifications';

interface PrivacyModalProps {
  open: boolean;
  currentUser: UserProfile;
  authToken?: string;
  pushEnabled: boolean;
  onTogglePush: (enabled: boolean) => void;
  onClose: () => void;
  onUpdatedUser: (user: UserProfile) => void;
  onLockScreen: () => void;
}

const LEVELS: { value: PrivacyLevel; label: string }[] = [
  { value: 'everyone', label: 'Все' },
  { value: 'contacts', label: 'Контакты' },
  { value: 'nobody', label: 'Никто' },
];

export function PrivacyModal({
  open,
  currentUser,
  authToken,
  pushEnabled,
  onTogglePush,
  onClose,
  onUpdatedUser,
  onLockScreen,
}: PrivacyModalProps) {
  const [lastSeen, setLastSeen] = useState<PrivacyLevel>(
    currentUser.privacy?.lastSeen ?? 'everyone'
  );
  const [avatar, setAvatar] = useState<PrivacyLevel>(
    currentUser.privacy?.avatar ?? 'everyone'
  );
  const [calls, setCalls] = useState<PrivacyLevel>(
    currentUser.privacy?.calls ?? 'everyone'
  );
  const [passcode, setPasscode] = useState('');
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [permState, setPermState] = useState(() =>
    getNotificationPermissionState()
  );

  useEffect(() => {
    if (open) {
      setPasscode('');
      setStatusMsg('');
      setPermState(getNotificationPermissionState());
    }
  }, [open, currentUser.id]);

  useEffect(() => {
    if (open) {
      setLastSeen(currentUser.privacy?.lastSeen ?? 'everyone');
      setAvatar(currentUser.privacy?.avatar ?? 'everyone');
      setCalls(currentUser.privacy?.calls ?? 'everyone');
    }
  }, [open, currentUser]);

  if (!open) return null;

  const handleEnablePush = async () => {
    const nextPerm = await requestPushPermission();
    setPermState(nextPerm);
    if (nextPerm === 'granted') {
      onTogglePush(true);
      await sendPushNotification({
        title: 'Уведомления Телегра включены',
        body: 'Вы будете получать push-уведомления о новых сообщениях и звонках.',
      });
      setStatusMsg('Push-уведомления активированы и отправлено тестовое уведомление.');
    } else if (nextPerm === 'denied') {
      onTogglePush(false);
      setStatusMsg('Разрешение на уведомления заблокировано в настройках браузера.');
    } else {
      onTogglePush(!pushEnabled);
    }
  };

  const handleSave = async (clearPasscode?: boolean) => {
    setSaving(true);
    setStatusMsg('');
    try {
      const payload: {
        userId: string;
        privacy: PrivacySettings;
        newPasscode?: string | null;
      } = {
        userId: currentUser.id,
        privacy: { lastSeen, avatar, calls },
      };
      if (clearPasscode) {
        payload.newPasscode = null;
      } else if (passcode.trim().length >= 4) {
        payload.newPasscode = passcode.trim();
      }

      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (authToken) headers.Authorization = `Bearer ${authToken}`;

      const res = await fetch('/api/privacy', {
        method: 'PUT',
        headers,
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { ok?: boolean; user?: UserProfile };
      if (data.ok && data.user) {
        onUpdatedUser(data.user);
        setPasscode('');
        setStatusMsg('Настройки конфиденциальности сохранены в базе данных.');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="privacy-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <button
        type="button"
        aria-label="Закрыть настройки"
        onClick={onClose}
        className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
      />
      <div className="relative z-10 max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-[#243447] dark:bg-[#17212B]">
        <div className="flex items-center justify-between border-b border-slate-200/80 pb-3 dark:border-[#243447]">
          <div className="flex items-center gap-2.5">
            <Shield className="h-5 w-5 text-[#2AABEE]" />
            <h2
              id="privacy-title"
              className="font-display text-base font-semibold text-slate-900 dark:text-slate-100"
            >
              Конфиденциальность и уведомления
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть окно конфиденциальности"
            className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-[#22303F]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          {/* Push Notifications */}
          <div className="rounded-xl bg-slate-50 p-3.5 dark:bg-[#202B36]">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <Bell className="h-4.5 w-4.5 text-[#2AABEE]" />
                <div>
                  <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    Push-уведомления
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Статус браузера:{' '}
                    {permState === 'granted'
                      ? 'разрешены'
                      : permState === 'denied'
                        ? 'заблокированы'
                        : 'ожидают разрешения'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={handleEnablePush}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                  pushEnabled && permState === 'granted'
                    ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                    : 'bg-[#2AABEE] text-white hover:bg-[#1D93D2]'
                }`}
              >
                {pushEnabled && permState === 'granted'
                  ? 'Тест Push'
                  : 'Включить'}
              </button>
            </div>
          </div>

          {/* Privacy Rules */}
          <div className="space-y-3">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Видимость профиля
            </div>

            {[
              { label: 'Статус «в сети»', value: lastSeen, setter: setLastSeen },
              { label: 'Фотография профиля', value: avatar, setter: setAvatar },
              { label: 'Кто может звонить', value: calls, setter: setCalls },
            ].map((row) => (
              <div
                key={row.label}
                className="flex items-center justify-between gap-2"
              >
                <span className="text-xs font-medium text-slate-800 dark:text-slate-200">
                  {row.label}
                </span>
                <div className="flex gap-1 rounded-xl bg-slate-100 p-1 dark:bg-[#202B36]">
                  {LEVELS.map((lvl) => (
                    <button
                      key={lvl.value}
                      type="button"
                      onClick={() => row.setter(lvl.value)}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                        row.value === lvl.value
                          ? 'bg-white text-slate-900 shadow-xs dark:bg-[#2B5278] dark:text-white'
                          : 'text-slate-500 hover:text-slate-900 dark:text-slate-400'
                      }`}
                    >
                      {lvl.label}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Passcode Lock */}
          <div className="space-y-2 border-t border-slate-200/80 pt-3 dark:border-[#243447]">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
              <KeyRound className="h-4 w-4 text-[#2AABEE]" />
              <span>Код-пароль экрана</span>
            </div>
            <div className="flex gap-2">
              <input
                type="password"
                maxLength={8}
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder={
                  currentUser.privacy?.hasPasscode
                    ? 'Новый код (от 4 цифр)'
                    : 'Установить код (от 4 цифр)'
                }
                aria-label="Код-пароль приложения"
                className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-[#2AABEE] focus:outline-none dark:border-[#243447] dark:bg-[#242F3D] dark:text-slate-100"
              />
              {currentUser.privacy?.hasPasscode && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onLockScreen();
                    }}
                    className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-[#2B5278]"
                  >
                    <Lock className="h-3.5 w-3.5" />
                    <span>Блок</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSave(true)}
                    className="rounded-xl bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400"
                  >
                    Сброс
                  </button>
                </>
              )}
            </div>
          </div>

          {statusMsg && (
            <p className="rounded-xl bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-700 dark:text-emerald-300">
              {statusMsg}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200 dark:bg-[#242F3D] dark:text-slate-200"
            >
              Закрыть
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave(false)}
              className="rounded-xl bg-[#2AABEE] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D93D2] disabled:opacity-60"
            >
              {saving ? 'Сохранение...' : 'Сохранить'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface LockScreenOverlayProps {
  userId: string;
  onUnlocked: () => void;
}

export function LockScreenOverlay({
  userId,
  onUnlocked,
}: LockScreenOverlayProps) {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/privacy/verify-passcode', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, passcode: code }),
    });
    if (res.ok) {
      setCode('');
      setError('');
      onUnlocked();
    } else {
      setError('Неверный код-пароль');
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#0E1621]/95 p-4 text-white backdrop-blur-xl">
      <form
        onSubmit={handleUnlock}
        className="w-full max-w-xs rounded-2xl border border-white/10 bg-[#17212B] p-6 text-center shadow-2xl"
      >
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#2AABEE]/20 text-[#4EA4F6]">
          <Lock className="h-6 w-6" />
        </div>
        <h2 className="mt-3 font-display text-base font-semibold">
          Телегра заблокирована
        </h2>
        <p className="mt-1 text-xs text-slate-400">
          Введите код-пароль для доступа к чатам
        </p>
        <input
          type="password"
          autoFocus
          value={code}
          onChange={(e) => {
            setCode(e.target.value);
            setError('');
          }}
          placeholder="Код-пароль"
          className="mt-4 w-full rounded-xl border border-white/10 bg-[#242F3D] px-3.5 py-2.5 text-center font-mono text-sm tracking-widest text-white focus:border-[#2AABEE] focus:outline-none"
        />
        {error && <p className="mt-2 text-xs text-rose-400">{error}</p>}
        <button
          type="submit"
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#2AABEE] py-2.5 text-sm font-semibold text-white hover:bg-[#1D93D2]"
        >
          <Unlock className="h-4 w-4" />
          <span>Разблокировать</span>
        </button>
      </form>
    </div>
  );
}
