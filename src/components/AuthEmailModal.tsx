import { useRef, useState } from 'react';
import { Camera, Mail, ShieldCheck, X } from 'lucide-react';
import { validateEmailInput } from '../shared/chatLogic';
import type { UserProfile } from '../shared/types';

interface AuthEmailModalProps {
  open: boolean;
  onClose: () => void;
  onAuthenticated: (user: UserProfile, token: string) => void;
}

export function AuthEmailModal({
  open,
  onClose,
  onAuthenticated,
}: AuthEmailModalProps) {
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [isNewUser, setIsNewUser] = useState(false);
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(undefined);
  const [previewCode, setPreviewCode] = useState<string | undefined>(undefined);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  if (!open) return null;

  const handleRequestCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateEmailInput(email);
    if (!check.valid) {
      setError(check.error ?? 'Проверьте email');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const res = await fetch('/api/auth/request-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        isNewUser?: boolean;
        previewCode?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setError(data.error ?? 'Не удалось отправить код');
        return;
      }
      setIsNewUser(Boolean(data.isNewUser));
      setPreviewCode(data.previewCode);
      setStep('code');
    } catch {
      setError('Ошибка соединения с сервером');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const dataBase64 = typeof reader.result === 'string' ? reader.result : '';
      if (!dataBase64) return;
      try {
        const res = await fetch('/api/upload', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: file.name,
            mimeType: file.type,
            dataBase64,
            uploaderId: 'pending_reg',
          }),
        });
        const data = (await res.json()) as { url?: string };
        if (data.url) setAvatarUrl(data.url);
      } catch {
        // ignore upload error
      }
    };
    reader.readAsDataURL(file);
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) {
      setError('Введите 6-значный код подтверждения');
      return;
    }
    if (isNewUser && name.trim().length < 2) {
      setError('Введите имя (минимум 2 символа)');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const res = await fetch('/api/auth/verify-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          code: code.trim(),
          name: name.trim(),
          username: username.trim(),
          avatarUrl,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        user?: UserProfile;
        token?: string;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.user || !data.token) {
        setError(data.error ?? 'Ошибка проверки кода');
        return;
      }
      onAuthenticated(data.user, data.token);
      setStep('email');
      setCode('');
      setPreviewCode(undefined);
      onClose();
    } catch {
      setError('Ошибка соединения с сервером');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-email-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <button
        type="button"
        aria-label="Закрыть окно входа"
        onClick={onClose}
        className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
      />
      <div className="relative z-10 w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-[#243447] dark:bg-[#17212B]">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#2AABEE] text-white">
              <Mail className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="auth-email-title"
                className="font-display text-base font-semibold text-slate-900 dark:text-slate-100"
              >
                Вход и регистрация по Email
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Профиль и переписка сохраняются в базе данных
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть форму входа"
            className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-[#22303F]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {step === 'email' ? (
          <form onSubmit={handleRequestCode} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="auth-email-input"
                className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Электронная почта
              </label>
              <input
                id="auth-email-input"
                type="email"
                autoFocus
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError('');
                }}
                placeholder="name@example.com"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#2AABEE] focus:bg-white focus:outline-none dark:border-[#243447] dark:bg-[#242F3D] dark:text-slate-100"
              />
            </div>

            {error && (
              <p role="alert" className="text-xs font-medium text-rose-500">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-[#2AABEE] py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1D93D2] disabled:opacity-60"
            >
              {submitting ? 'Отправка...' : 'Продолжить'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyCode} className="mt-5 space-y-3.5">
            {previewCode ? (
              <div className="flex items-start gap-2.5 rounded-xl bg-[#2AABEE]/10 p-3 text-xs text-slate-700 dark:text-slate-200">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#2AABEE]" />
                <div>
                  Код для адреса <strong>{email}</strong>:{' '}
                  <span className="font-mono font-semibold text-[#1D93D2] dark:text-[#4EA4F6]">
                    {previewCode}
                  </span>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Мы отправили 6-значный код на {email}.
              </p>
            )}

            <div>
              <label
                htmlFor="auth-code-input"
                className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Код подтверждения
              </label>
              <input
                id="auth-code-input"
                type="text"
                inputMode="numeric"
                value={code}
                onChange={(e) => {
                  setCode(e.target.value);
                  if (error) setError('');
                }}
                placeholder="6 цифр"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-sm tracking-widest text-slate-900 focus:border-[#2AABEE] focus:outline-none dark:border-[#243447] dark:bg-[#242F3D] dark:text-slate-100"
              />
            </div>

            {isNewUser && (
              <>
                <div className="flex items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => avatarInputRef.current?.click()}
                    className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full border border-dashed border-[#2AABEE] bg-[#2AABEE]/10 text-[#1D93D2] hover:bg-[#2AABEE]/20"
                    aria-label="Загрузить фото профиля"
                  >
                    {avatarUrl ? (
                      <img
                        src={avatarUrl}
                        alt="Аватар"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <Camera className="h-5 w-5" />
                    )}
                  </button>
                  <input
                    ref={avatarInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleAvatarUpload}
                  />
                  <div className="flex-1 space-y-2">
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Ваше имя"
                      aria-label="Ваше имя"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-[#2AABEE] focus:outline-none dark:border-[#243447] dark:bg-[#242F3D] dark:text-slate-100"
                    />
                    <input
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="@username (по желанию)"
                      aria-label="Имя пользователя"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-[#2AABEE] focus:outline-none dark:border-[#243447] dark:bg-[#242F3D] dark:text-slate-100"
                    />
                  </div>
                </div>
              </>
            )}

            {error && (
              <p role="alert" className="text-xs font-medium text-rose-500">
                {error}
              </p>
            )}

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setStep('email');
                  setError('');
                }}
                className="rounded-xl bg-slate-100 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-200 dark:bg-[#242F3D] dark:text-slate-200"
              >
                Назад
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 rounded-xl bg-[#2AABEE] py-2.5 text-sm font-semibold text-white hover:bg-[#1D93D2] disabled:opacity-60"
              >
                {submitting
                  ? 'Проверка...'
                  : isNewUser
                    ? 'Создать аккаунт'
                    : 'Войти'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
