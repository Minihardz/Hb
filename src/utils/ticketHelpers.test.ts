import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeCategoryCounts,
  computeTicketCounts,
  filterAndSortTickets,
  formatShortTicketId,
  validateNewTicketInput,
} from './ticketHelpers.ts';
import type { SupportTicket } from '../types/game.ts';

function makeTicket(overrides: Partial<SupportTicket> = {}): SupportTicket {
  return {
    id: 'tkt_1001_ab12',
    playerId: 'uid_player_1',
    playerName: 'หลี่ซาน',
    subject: 'ไอเทมหายจากกระเป๋า',
    category: 'แจ้งบั๊ก',
    message: 'หลังจากข้ามภพแล้วหินวิญญาณหายไป 50 ก้อน',
    status: 'open',
    createdAt: '2026-12-20T09:00:00.000Z',
    updatedAt: '2026-12-20T09:00:00.000Z',
    replies: [],
    ...overrides,
  };
}

test('computeTicketCounts tallies all statuses accurately', () => {
  const list = [
    makeTicket({ id: '1', status: 'open' }),
    makeTicket({ id: '2', status: 'in_progress' }),
    makeTicket({ id: '3', status: 'closed' }),
    makeTicket({ id: '4', status: 'open' }),
  ];
  assert.deepEqual(computeTicketCounts(list), {
    all: 4,
    open: 2,
    in_progress: 1,
    closed: 1,
  });
});

test('computeCategoryCounts tallies each category respecting statusFilter', () => {
  const list = [
    makeTicket({ id: '1', status: 'open', category: 'แจ้งบั๊ก' }),
    makeTicket({ id: '2', status: 'closed', category: 'แจ้งบั๊ก' }),
    makeTicket({ id: '3', status: 'open', category: 'ขอความช่วยเหลือ' }),
    makeTicket({ id: '4', status: 'in_progress', category: 'ร้องเรียนผู้เล่น' }),
  ];
  assert.deepEqual(computeCategoryCounts(list, 'all'), {
    all: 4,
    'แจ้งบั๊ก': 2,
    'ร้องเรียนผู้เล่น': 1,
    'ขอความช่วยเหลือ': 1,
    'อื่นๆ': 0,
  });
  assert.deepEqual(computeCategoryCounts(list, 'open'), {
    all: 2,
    'แจ้งบั๊ก': 1,
    'ร้องเรียนผู้เล่น': 0,
    'ขอความช่วยเหลือ': 1,
    'อื่นๆ': 0,
  });
});

test('filterAndSortTickets filters by status, category, search query, and supports newest/oldest/priority sorting', () => {
  const list = [
    makeTicket({
      id: 'tkt_closed_recent',
      status: 'closed',
      category: 'อื่นๆ',
      subject: 'ถามเรื่องกิจกรรม',
      createdAt: '2026-12-22T10:00:00.000Z',
      updatedAt: '2026-12-22T10:00:00.000Z',
    }),
    makeTicket({
      id: 'tkt_prog_1',
      status: 'in_progress',
      category: 'แจ้งบั๊ก',
      playerName: 'หวังหลิน',
      subject: 'หลุดออกจากห้องฝึกตน',
      createdAt: '2026-12-21T08:00:00.000Z',
      replies: [
        {
          id: 'rep_1',
          authorId: 'uid_staff',
          authorName: 'จอมราชันย์',
          authorAdminLevel: 8,
          message: 'กำลังเช็กไฟล์เซฟให้ครับ',
          createdAt: '2026-12-23T11:00:00.000Z',
        },
      ],
    }),
    makeTicket({
      id: 'tkt_open_2',
      status: 'open',
      category: 'ขอความช่วยเหลือ',
      playerName: 'ต้นกล้า',
      subject: 'ลืมวิธีเปลี่ยนสายมาร',
      createdAt: '2026-12-20T12:00:00.000Z',
      updatedAt: '2026-12-20T12:00:00.000Z',
    }),
  ];

  // 'priority' orders open -> in_progress -> closed
  const prioritySorted = filterAndSortTickets(list, {
    statusFilter: 'all',
    categoryFilter: 'all',
    searchQuery: '',
    sortOrder: 'priority',
  });
  assert.deepEqual(
    prioritySorted.map((t) => t.id),
    ['tkt_open_2', 'tkt_prog_1', 'tkt_closed_recent']
  );

  // 'newest' orders purely by most recent activity date descending
  const newestSorted = filterAndSortTickets(list, {
    statusFilter: 'all',
    categoryFilter: 'all',
    searchQuery: '',
    sortOrder: 'newest',
  });
  assert.deepEqual(
    newestSorted.map((t) => t.id),
    ['tkt_prog_1', 'tkt_closed_recent', 'tkt_open_2']
  );

  // 'oldest' orders by createdAt ascending
  const oldestSorted = filterAndSortTickets(list, {
    statusFilter: 'all',
    categoryFilter: 'all',
    searchQuery: '',
    sortOrder: 'oldest',
  });
  assert.deepEqual(
    oldestSorted.map((t) => t.id),
    ['tkt_open_2', 'tkt_prog_1', 'tkt_closed_recent']
  );

  // Search matches reply author / text
  const replyMatched = filterAndSortTickets(list, {
    statusFilter: 'all',
    categoryFilter: 'all',
    searchQuery: 'ไฟล์เซฟ',
  });
  assert.deepEqual(
    replyMatched.map((t) => t.id),
    ['tkt_prog_1']
  );

  // Category filter narrows correctly
  const catMatched = filterAndSortTickets(list, {
    statusFilter: 'all',
    categoryFilter: 'แจ้งบั๊ก',
    searchQuery: '',
  });
  assert.deepEqual(
    catMatched.map((t) => t.id),
    ['tkt_prog_1']
  );
});

test('validateNewTicketInput enforces Firestore rules bounds cleanly', () => {
  const emptySubject = validateNewTicketInput({
    subject: '   ',
    category: 'แจ้งบั๊ก',
    message: 'รายละเอียด',
  });
  assert.equal(emptySubject.ok, false);

  const tooLongSubject = validateNewTicketInput({
    subject: 'ก'.repeat(81),
    category: 'แจ้งบั๊ก',
    message: 'รายละเอียด',
  });
  assert.equal(tooLongSubject.ok, false);

  const valid = validateNewTicketInput({
    subject: '  บั๊กหน้าล็อบบี้  ',
    category: 'ขอความช่วยเหลือ',
    message: '  กดเข้าตัวละครไม่ได้ครับ  ',
  });
  assert.deepEqual(valid, {
    ok: true,
    subject: 'บั๊กหน้าล็อบบี้',
    message: 'กดเข้าตัวละครไม่ได้ครับ',
  });
});

test('formatShortTicketId shortens long ticket IDs legibly', () => {
  assert.equal(formatShortTicketId('tkt_1734950123456_ab12'), '#tkt_17…ab12');
  assert.equal(formatShortTicketId('tkt_123'), '#tkt_123');
});
