import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canViewPrivacyField,
  computeFolderUnreadCounts,
  filterAndSortChats,
  formatCallDuration,
  formatFileSize,
  getInitials,
  groupMessagesForTimeline,
  isPureEmojiMessage,
  toggleReactionOnMessage,
  upsertMessageIdempotent,
  validateEmailInput,
  validateNewChatInput,
  voteOnPoll,
} from './chatLogic';
import type { ChatMessage, ChatRoom, UserProfile } from './types';

const users: UserProfile[] = [
  {
    id: 'u1',
    name: 'Алексей Морозов',
    username: '@alexey',
    phone: '+7 999 100 00 01',
    bio: '',
    accentColor: '#2AABEE',
    lastSeen: 1000,
  },
  {
    id: 'u2',
    name: 'Мария Соколова',
    username: '@maria',
    phone: '+7 999 100 00 02',
    bio: '',
    accentColor: '#0EA5E9',
    lastSeen: 1000,
  },
];

const sampleChats: ChatRoom[] = [
  {
    id: 'c_group',
    type: 'group',
    title: 'Команда Продукта',
    description: '',
    accentColor: '#6366F1',
    memberIds: ['u1', 'u2'],
    pinnedBy: [],
    mutedBy: [],
    unreadBy: { u1: 2 },
  },
  {
    id: 'c_direct',
    type: 'direct',
    title: '',
    description: '',
    accentColor: '#0EA5E9',
    memberIds: ['u1', 'u2'],
    pinnedBy: ['u1'],
    mutedBy: [],
    unreadBy: { u1: 0 },
  },
  {
    id: 'c_channel',
    type: 'channel',
    title: 'Новости Дизайна',
    description: '',
    accentColor: '#14B8A6',
    memberIds: ['u1'],
    pinnedBy: [],
    mutedBy: [],
    unreadBy: { u1: 5 },
  },
];

const sampleMessages: Record<string, ChatMessage[]> = {
  c_group: [
    {
      id: 'm1',
      chatId: 'c_group',
      senderId: 'u2',
      text: 'Релиз завтра утром',
      createdAt: 2000,
      reactions: [],
      readBy: ['u2'],
    },
  ],
  c_direct: [
    {
      id: 'm2',
      chatId: 'c_direct',
      senderId: 'u2',
      text: 'Привет!',
      createdAt: 1000,
      reactions: [],
      readBy: ['u1', 'u2'],
    },
  ],
  c_channel: [
    {
      id: 'm3',
      chatId: 'c_channel',
      senderId: 'u1',
      text: 'Новый выпуск',
      createdAt: 3000,
      reactions: [],
      readBy: ['u1'],
    },
  ],
};

test('filterAndSortChats keeps pinned chats first and filters by folder & query', () => {
  const all = filterAndSortChats(sampleChats, sampleMessages, users, 'u1', 'all', '');
  assert.deepEqual(
    all.map((c) => c.id),
    ['c_direct', 'c_channel', 'c_group']
  );

  const unreadOnly = filterAndSortChats(sampleChats, sampleMessages, users, 'u1', 'unread', '');
  assert.deepEqual(
    unreadOnly.map((c) => c.id),
    ['c_channel', 'c_group']
  );

  const searchByMessage = filterAndSortChats(sampleChats, sampleMessages, users, 'u1', 'all', 'релиз');
  assert.deepEqual(
    searchByMessage.map((c) => c.id),
    ['c_group']
  );
});

test('computeFolderUnreadCounts summarizes unread counts accurately', () => {
  const counts = computeFolderUnreadCounts(sampleChats, 'u1');
  assert.equal(counts.all, 7);
  assert.equal(counts.groups, 2);
  assert.equal(counts.channels, 5);
  assert.equal(counts.personal, 0);
  assert.equal(counts.unread, 2);
});

test('toggleReactionOnMessage adds and removes user reaction cleanly', () => {
  const base: ChatMessage = {
    id: 'm1',
    chatId: 'c1',
    senderId: 'u2',
    text: 'Отлично',
    createdAt: 1000,
    reactions: [],
    readBy: [],
  };

  const added = toggleReactionOnMessage(base, '👍', 'u1');
  assert.equal(added.reactions.length, 1);
  assert.deepEqual(added.reactions[0].userIds, ['u1']);

  const removed = toggleReactionOnMessage(added, '👍', 'u1');
  assert.equal(removed.reactions.length, 0);
});

test('voteOnPoll handles single-choice switching and unvoting', () => {
  const poll = {
    question: 'Когда созвон?',
    multiple: false,
    options: [
      { id: 'o1', text: '14:00', voterIds: [] },
      { id: 'o2', text: '16:00', voterIds: [] },
    ],
  };

  const v1 = voteOnPoll(poll, 'o1', 'u1');
  assert.deepEqual(v1.options[0].voterIds, ['u1']);

  const v2 = voteOnPoll(v1, 'o2', 'u1');
  assert.deepEqual(v2.options[0].voterIds, []);
  assert.deepEqual(v2.options[1].voterIds, ['u1']);

  const v3 = voteOnPoll(v2, 'o2', 'u1');
  assert.deepEqual(v3.options[1].voterIds, []);
});

test('upsertMessageIdempotent avoids duplicate IDs on reconnect', () => {
  const initial: ChatMessage[] = [
    {
      id: 'm1',
      chatId: 'c1',
      senderId: 'u1',
      text: 'Первый',
      createdAt: 100,
      reactions: [],
      readBy: ['u1'],
    },
  ];
  const dup = upsertMessageIdempotent(initial, { ...initial[0], text: 'Обновлено' });
  assert.equal(dup.length, 1);
  assert.equal(dup[0].text, 'Обновлено');

  const added = upsertMessageIdempotent(dup, {
    id: 'm2',
    chatId: 'c1',
    senderId: 'u1',
    text: 'Второй',
    createdAt: 200,
    reactions: [],
    readBy: ['u1'],
  });
  assert.equal(added.length, 2);
});

test('groupMessagesForTimeline creates date separators and clusters sender messages', () => {
  const now = new Date('2026-12-02T15:00:00Z').getTime();
  const list: ChatMessage[] = [
    {
      id: 'm1',
      chatId: 'c1',
      senderId: 'u1',
      text: 'Привет',
      createdAt: now - 60_000,
      reactions: [],
      readBy: [],
    },
    {
      id: 'm2',
      chatId: 'c1',
      senderId: 'u1',
      text: 'Как дела?',
      createdAt: now - 30_000,
      reactions: [],
      readBy: [],
    },
  ];

  const grouped = groupMessagesForTimeline(list, now);
  assert.equal(grouped[0].kind, 'date');
  assert.equal(grouped[0].dateLabel, 'Сегодня');
  assert.equal(grouped[1].isFirstInGroup, true);
  assert.equal(grouped[1].isLastInGroup, false);
  assert.equal(grouped[2].isFirstInGroup, false);
  assert.equal(grouped[2].isLastInGroup, true);
});

test('validateNewChatInput and format helpers behave predictably', () => {
  assert.equal(validateNewChatInput({ title: ' ', type: 'group' }).valid, false);
  assert.equal(validateNewChatInput({ title: 'Дизайн', type: 'group' }).valid, true);
  assert.equal(getInitials('Мария Соколова'), 'МС');
  assert.equal(formatFileSize(1536), '1.5 КБ');
  assert.equal(formatCallDuration(125), '02:05');
});

test('validateEmailInput checks valid and invalid addresses', () => {
  assert.equal(validateEmailInput('').valid, false);
  assert.equal(validateEmailInput('not-an-email').valid, false);
  assert.equal(validateEmailInput('ivan@example.ru').valid, true);
});

test('isPureEmojiMessage detects 1-3 standalone emojis like Telegram', () => {
  assert.equal(isPureEmojiMessage('🔥'), true);
  assert.equal(isPureEmojiMessage('❤️👍🔥'), true);
  assert.equal(isPureEmojiMessage('Привет 🔥'), false);
  assert.equal(isPureEmojiMessage('123'), false);
  assert.equal(isPureEmojiMessage(''), false);
});

test('canViewPrivacyField enforces everyone, contacts, and nobody', () => {
  assert.equal(canViewPrivacyField('nobody', 'u2', 'u2', sampleChats), true);
  assert.equal(canViewPrivacyField('nobody', 'u2', 'u1', sampleChats), false);
  assert.equal(canViewPrivacyField('everyone', 'u2', 'u1', sampleChats), true);
  assert.equal(canViewPrivacyField('contacts', 'u2', 'u1', sampleChats), true);
  assert.equal(canViewPrivacyField('contacts', 'u2', 'u_stranger', sampleChats), false);
});
