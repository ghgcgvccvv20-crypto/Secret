import { useRef, useState } from 'react';
import {
  Bell,
  Bookmark,
  Camera,
  Check,
  Mail,
  Moon,
  PlusCircle,
  Shield,
  Sun,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import type { UserProfile } from '../shared/types';
import { Avatar } from './Avatar';
import { uploadFileToServer } from './MessageComposer';

interface NavigationDrawerProps {
  open: boolean;
  darkMode: boolean;
  pushEnabled: boolean;
  currentUser: UserProfile;
  allUsers: UserProfile[];
  onClose: () => void;
  onToggleDarkMode: () => void;
  onSwitchUser: (userId: string) => void;
  onOpenSaved: () => void;
  onOpenNewChat: () => void;
  onOpenAuthEmail: () => void;
  onOpenPrivacy: () => void;
  onUpdateProfile: (
    name: string,
    username: string,
    bio: string,
    avatarUrl?: string
  ) => void;
}

export function NavigationDrawer({
  open,
  darkMode,
  pushEnabled,
  currentUser,
  allUsers,
  onClose,
  onToggleDarkMode,
  onSwitchUser,
  onOpenSaved,
  onOpenNewChat,
  onOpenAuthEmail,
  onOpenPrivacy,
  onUpdateProfile,
}: NavigationDrawerProps) {
  const [editingProfile, setEditingProfile] = useState(false);
  const [name, setName] = useState(currentUser.name);
  const [username, setUsername] = useState(currentUser.username);
  const [bio, setBio] = useState(currentUser.bio);
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(
    currentUser.avatarUrl
  );
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [error, setError] = useState('');
  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  if (!open) return null;

  const startEdit = () => {
    setName(currentUser.name);
    setUsername(currentUser.username);
    setBio(currentUser.bio);
    setAvatarUrl(currentUser.avatarUrl);
    setError('');
    setEditingProfile(true);
  };

  const handleAvatarFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const uploaded = await uploadFileToServer(file, currentUser.id);
      setAvatarUrl(uploaded.url);
    } catch {
      setError('Не удалось загрузить фото профиля');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setError('Имя должно содержать минимум 2 символа');
      return;
    }
    onUpdateProfile(name.trim(), username.trim(), bio.trim(), avatarUrl);
    setEditingProfile(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex">
      <button
        type="button"
        aria-label="Закрыть меню"
        onClick={onClose}
        className="fixed inset-0 bg-black/45 backdrop-blur-[1px]"
      />

      <nav
        aria-label="Главное меню"
        className="relative z-10 flex h-full w-80 max-w-[86vw] flex-col bg-white shadow-2xl dark:bg-[#17212B]"
      >
        {/* User Profile Banner */}
        <div className="border-b border-slate-200/80 bg-gradient-to-br from-[#2AABEE] to-[#1D84C7] p-5 text-white dark:border-[#1E2C3A]">
          <div className="flex items-start justify-between">
            <Avatar
              name={currentUser.name}
              src={currentUser.avatarUrl}
              accentColor={currentUser.accentColor}
              size="lg"
            />
            <button
              type="button"
              onClick={onClose}
              aria-label="Закрыть панель меню"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-3 font-display text-base font-semibold">
            {currentUser.name}
          </div>
          <div className="truncate font-mono text-xs text-white/85 tabular-nums">
            {currentUser.email || currentUser.phone} · {currentUser.username}
          </div>
        </div>

        <div className="tg-scroll flex-1 overflow-y-auto p-3">
          {editingProfile ? (
            <form onSubmit={handleSave} className="space-y-3 p-2">
              <div className="font-display text-xs font-semibold text-slate-500 dark:text-slate-400">
                Редактировать профиль
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => avatarInputRef.current?.click()}
                  aria-label="Загрузить новую фотографию профиля"
                  className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full border border-dashed border-[#2AABEE] bg-[#2AABEE]/10 text-[#1D93D2]"
                >
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt={name}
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
                  onChange={handleAvatarFile}
                />
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {uploadingAvatar
                    ? 'Загрузка фото...'
                    : 'Нажмите на круг, чтобы обновить аватар'}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Имя
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-[#2AABEE] focus:outline-none dark:border-[#243447] dark:bg-[#242F3D] dark:text-slate-100"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Имя пользователя (@username)
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-[#2AABEE] focus:outline-none dark:border-[#243447] dark:bg-[#242F3D] dark:text-slate-100"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  О себе
                </label>
                <textarea
                  rows={2}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-[#2AABEE] focus:outline-none dark:border-[#243447] dark:bg-[#242F3D] dark:text-slate-100"
                />
              </div>
              {error && <p className="text-xs text-rose-500">{error}</p>}
              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={uploadingAvatar}
                  className="flex-1 rounded-xl bg-[#2AABEE] py-2 text-xs font-semibold text-white hover:bg-[#1D93D2] disabled:opacity-60"
                >
                  Сохранить
                </button>
                <button
                  type="button"
                  onClick={() => setEditingProfile(false)}
                  className="rounded-xl bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200 dark:bg-[#242F3D] dark:text-slate-200"
                >
                  Отмена
                </button>
              </div>
            </form>
          ) : (
            <>
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    onOpenAuthEmail();
                    onClose();
                  }}
                  className="flex w-full items-center gap-3 rounded-xl bg-[#2AABEE]/10 px-3 py-2.5 text-left text-sm font-semibold text-[#1D93D2] transition-colors hover:bg-[#2AABEE]/18 dark:text-[#4EA4F6]"
                >
                  <Mail className="h-4.5 w-4.5" />
                  <span>Вход / Регистрация по Email</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onOpenSaved();
                    onClose();
                  }}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-slate-800 transition-colors hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-[#202B36]"
                >
                  <Bookmark className="h-4.5 w-4.5 text-[#2AABEE]" />
                  <span>Избранное</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onOpenNewChat();
                    onClose();
                  }}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-slate-800 transition-colors hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-[#202B36]"
                >
                  <PlusCircle className="h-4.5 w-4.5 text-[#2AABEE]" />
                  <span>Создать чат или секретный чат</span>
                </button>

                <button
                  type="button"
                  onClick={startEdit}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-slate-800 transition-colors hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-[#202B36]"
                >
                  <UserCog className="h-4.5 w-4.5 text-slate-500 dark:text-slate-400" />
                  <span>Профиль и аватар</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onOpenPrivacy();
                    onClose();
                  }}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm font-medium text-slate-800 transition-colors hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-[#202B36]"
                >
                  <span className="flex items-center gap-3">
                    <Shield className="h-4.5 w-4.5 text-emerald-500" />
                    <span>Приватность и Push</span>
                  </span>
                  <Bell
                    className={`h-4 w-4 ${
                      pushEnabled ? 'text-[#2AABEE]' : 'text-slate-400'
                    }`}
                  />
                </button>

                <button
                  type="button"
                  onClick={onToggleDarkMode}
                  role="switch"
                  aria-checked={darkMode}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm font-medium text-slate-800 transition-colors hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-[#202B36]"
                >
                  <span className="flex items-center gap-3">
                    {darkMode ? (
                      <Moon className="h-4.5 w-4.5 text-[#4EA4F6]" />
                    ) : (
                      <Sun className="h-4.5 w-4.5 text-amber-500" />
                    )}
                    <span>Тёмная тема</span>
                  </span>
                  <span
                    className={`flex h-5 w-9 items-center rounded-full p-0.5 transition-colors ${
                      darkMode ? 'bg-[#2AABEE]' : 'bg-slate-300'
                    }`}
                  >
                    <span
                      className={`h-4 w-4 rounded-full bg-white transition-transform ${
                        darkMode ? 'translate-x-4' : 'translate-x-0'
                      }`}
                    />
                  </span>
                </button>
              </div>

              <div className="mt-5 border-t border-slate-200/80 pt-4 dark:border-[#1E2C3A]">
                <div className="mb-2 flex items-center gap-2 px-3 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  <Users className="h-3.5 w-3.5" />
                  <span>Быстрое переключение аккаунта</span>
                </div>
                <ul className="space-y-1">
                  {allUsers.map((user) => {
                    const active = user.id === currentUser.id;
                    return (
                      <li key={user.id}>
                        <button
                          type="button"
                          onClick={() => {
                            onSwitchUser(user.id);
                            onClose();
                          }}
                          className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs transition-colors ${
                            active
                              ? 'bg-[#2AABEE]/12 font-semibold text-[#1D93D2] dark:text-[#4EA4F6]'
                              : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-[#202B36]'
                          }`}
                        >
                          <Avatar
                            name={user.name}
                            src={user.avatarUrl}
                            accentColor={user.accentColor}
                            size="sm"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="truncate">{user.name}</div>
                            <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                              {user.username}
                            </div>
                          </div>
                          {active && <Check className="h-4 w-4 shrink-0" />}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </>
          )}
        </div>
      </nav>
    </div>
  );
}
