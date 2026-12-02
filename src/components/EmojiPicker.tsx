import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';

interface EmojiPickerProps {
  onSelect: (emoji: string) => void;
}

interface EmojiCategory {
  id: string;
  label: string;
  items: { char: string; keywords: string }[];
}

const CATEGORIES: EmojiCategory[] = [
  {
    id: 'smileys',
    label: 'Эмоции',
    items: [
      { char: '😀', keywords: 'улыбка радость смех' },
      { char: '😂', keywords: 'смех слезы прикол' },
      { char: '🥹', keywords: 'мило нежно слезы' },
      { char: '😍', keywords: 'любовь сердце глаза' },
      { char: '🥳', keywords: 'праздник вечеринка торт' },
      { char: '😎', keywords: 'крутой очки стиль' },
      { char: '🤔', keywords: 'думаю вопрос идея' },
      { char: '🤗', keywords: 'обнимашки тепло' },
      { char: '😴', keywords: 'сон спать устал' },
      { char: '🤯', keywords: 'шок взрыв мозг' },
      { char: '😢', keywords: 'грусть печаль' },
      { char: '😡', keywords: 'злость гнев' },
    ],
  },
  {
    id: 'gestures',
    label: 'Жесты',
    items: [
      { char: '👍', keywords: 'класс лайк ок хорошо' },
      { char: '👎', keywords: 'дизлайк плохо' },
      { char: '❤️', keywords: 'сердце любовь' },
      { char: '🔥', keywords: 'огонь топ круто' },
      { char: '👏', keywords: 'аплодисменты браво' },
      { char: '🙌', keywords: 'ура победа руки' },
      { char: '🤝', keywords: 'рукопожатие сделка' },
      { char: '🙏', keywords: 'спасибо пожалуйста' },
      { char: '💪', keywords: 'сила спорт мощь' },
      { char: '✌️', keywords: 'мир победа' },
      { char: '👌', keywords: 'ок отлично' },
      { char: '👀', keywords: 'глаза смотрю' },
    ],
  },
  {
    id: 'nature',
    label: 'Природа',
    items: [
      { char: '☀️', keywords: 'солнце тепло лето' },
      { char: '🌙', keywords: 'луна ночь' },
      { char: '⭐', keywords: 'звезда' },
      { char: '🌈', keywords: 'радуга' },
      { char: '🌊', keywords: 'волна море океан' },
      { char: '🌲', keywords: 'лес дерево природа' },
      { char: '🌸', keywords: 'цветок весна' },
      { char: '⚡', keywords: 'молния энергия быстро' },
      { char: '❄️', keywords: 'снег зима холод' },
      { char: '☕', keywords: 'кофе утро' },
      { char: '🍕', keywords: 'пицца еда' },
      { char: '🥂', keywords: 'тост праздник' },
    ],
  },
  {
    id: 'objects',
    label: 'Работа',
    items: [
      { char: '🚀', keywords: 'ракета запуск старт' },
      { char: '💡', keywords: 'идея лампа мысль' },
      { char: '📌', keywords: 'закрепить важно' },
      { char: '✅', keywords: 'готово выполнено ок' },
      { char: '🎉', keywords: 'хлопушка ура' },
      { char: '💯', keywords: 'сто процентов идеально' },
      { char: '🔒', keywords: 'замок шифрование защита' },
      { char: '📞', keywords: 'звонок телефон' },
      { char: '💻', keywords: 'ноутбук код работа' },
      { char: '📎', keywords: 'скрепка файл' },
      { char: '📊', keywords: 'график опрос данные' },
      { char: '🎯', keywords: 'цель фокус' },
    ],
  },
];

export function EmojiPicker({ onSelect }: EmojiPickerProps) {
  const [activeCat, setActiveCat] = useState<string>('smileys');
  const [query, setQuery] = useState('');

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return CATEGORIES.find((c) => c.id === activeCat)?.items ?? [];
    }
    return CATEGORIES.flatMap((c) => c.items).filter((item) =>
      item.keywords.includes(q)
    );
  }, [activeCat, query]);

  return (
    <div
      aria-label="Панель эмодзи"
      className="w-76 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl dark:border-[#243447] dark:bg-[#17212B]"
    >
      <div className="relative mb-2.5">
        <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Поиск эмодзи..."
          aria-label="Поиск эмодзи"
          className="h-8 w-full rounded-xl bg-slate-100 pr-3 pl-8 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none dark:bg-[#242F3D] dark:text-slate-100"
        />
      </div>

      {!query && (
        <div className="mb-2 flex gap-1 border-b border-slate-200/70 pb-2 dark:border-[#243447]">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCat(cat.id)}
              className={`flex-1 rounded-lg px-1.5 py-1 text-[11px] font-semibold transition-colors ${
                activeCat === cat.id
                  ? 'bg-[#2AABEE]/15 text-[#1D93D2] dark:text-[#4EA4F6]'
                  : 'text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-[#202B36]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      )}

      {filteredItems.length === 0 ? (
        <div className="py-6 text-center text-xs text-slate-400">
          Эмодзи не найдены
        </div>
      ) : (
        <div className="tg-scroll grid max-h-48 grid-cols-6 gap-1 overflow-y-auto">
          {filteredItems.map((item) => (
            <button
              key={item.char}
              type="button"
              onClick={() => onSelect(item.char)}
              aria-label={`Выбрать ${item.char}`}
              className="flex h-10 w-10 items-center justify-center rounded-xl text-2xl transition-transform hover:scale-115 hover:bg-slate-100 dark:hover:bg-[#22303F]"
            >
              {item.char}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
