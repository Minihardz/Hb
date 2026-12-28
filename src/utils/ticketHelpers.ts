import { SupportTicket } from '../types/game';

export const TICKET_SUBJECT_MAX = 80;
export const TICKET_MESSAGE_MAX = 500;
export const TICKET_MAX_REPLIES = 50;

export const TICKET_CATEGORIES: SupportTicket['category'][] = [
  'แจ้งบั๊ก',
  'ร้องเรียนผู้เล่น',
  'ขอความช่วยเหลือ',
  'อื่นๆ',
];

export const TICKET_CATEGORY_HINTS: Record<SupportTicket['category'], string> = {
  'แจ้งบั๊ก': 'ข้อผิดพลาดของระบบ หน้าจอค้าง หรือค่าสถานะไม่ถูกต้อง',
  'ร้องเรียนผู้เล่น': 'พฤติกรรมไม่เหมาะสม การโกง หรือละเมิดกฎยุทธภพ',
  'ขอความช่วยเหลือ': 'ปัญหาไอดี ตัวละคร ไอเทมสูญหาย หรือการใช้งานทั่วไป',
  'อื่นๆ': 'ข้อเสนอแนะ คำถามทั่วไป หรือเรื่องอื่น ๆ นอกเหนือหมวดหมู่',
};

export const STAFF_QUICK_REPLIES: { label: string; text: string }[] = [
  {
    label: 'กำลังตรวจสอบ',
    text: 'ทีมงานได้รับเรื่องแล้ว ขณะนี้กำลังตรวจสอบข้อมูลให้ท่านอยู่ครับ กรุณารอสักครู่',
  },
  {
    label: 'ขอข้อมูลเพิ่ม',
    text: 'รบกวนแจ้งรายละเอียดเพิ่มเติม เช่น ชื่อตัวละคร ช่วงเวลาที่เกิดปัญหา หรือขั้นตอนที่พบอาการครับ',
  },
  {
    label: 'แก้ไขเรียบร้อย',
    text: 'ดำเนินการแก้ไขและตรวจสอบเรียบร้อยแล้วครับ หากยังพบปัญหาสามารถเปิดตั๋วใหม่แจ้งทีมงานได้ทันที',
  },
];

export type TicketSortOrder = 'newest' | 'oldest' | 'priority';

export interface TicketCounts {
  all: number;
  open: number;
  in_progress: number;
  closed: number;
}

export function getTicketActivityTimestamp(ticket: SupportTicket): number {
  const latestReply =
    ticket.replies.length > 0
      ? ticket.replies[ticket.replies.length - 1]?.createdAt
      : undefined;
  const candidate = latestReply || ticket.updatedAt || ticket.createdAt;
  const ms = new Date(candidate).getTime();
  return Number.isNaN(ms) ? 0 : ms;
}

export function getTicketCreatedTimestamp(ticket: SupportTicket): number {
  const ms = new Date(ticket.createdAt).getTime();
  return Number.isNaN(ms) ? 0 : ms;
}

export function computeTicketCounts(tickets: SupportTicket[]): TicketCounts {
  let open = 0;
  let in_progress = 0;
  let closed = 0;
  for (const t of tickets) {
    if (t.status === 'open') open += 1;
    else if (t.status === 'in_progress') in_progress += 1;
    else if (t.status === 'closed') closed += 1;
  }
  return {
    all: tickets.length,
    open,
    in_progress,
    closed,
  };
}

export function computeCategoryCounts(
  tickets: SupportTicket[],
  statusFilter: 'all' | SupportTicket['status'] = 'all'
): Record<'all' | SupportTicket['category'], number> {
  const counts: Record<'all' | SupportTicket['category'], number> = {
    all: 0,
    'แจ้งบั๊ก': 0,
    'ร้องเรียนผู้เล่น': 0,
    'ขอความช่วยเหลือ': 0,
    'อื่นๆ': 0,
  };
  for (const t of tickets) {
    if (statusFilter !== 'all' && t.status !== statusFilter) continue;
    counts.all += 1;
    if (t.category in counts) {
      counts[t.category] += 1;
    }
  }
  return counts;
}

export function filterAndSortTickets(
  tickets: SupportTicket[],
  options: {
    statusFilter: 'all' | SupportTicket['status'];
    categoryFilter: 'all' | SupportTicket['category'];
    searchQuery: string;
    sortOrder?: TicketSortOrder;
  }
): SupportTicket[] {
  const q = options.searchQuery.trim().toLowerCase();
  const sortOrder: TicketSortOrder = options.sortOrder || 'priority';

  const filtered = tickets.filter((ticket) => {
    if (options.statusFilter !== 'all' && ticket.status !== options.statusFilter) {
      return false;
    }
    if (options.categoryFilter !== 'all' && ticket.category !== options.categoryFilter) {
      return false;
    }
    if (!q) return true;
    const haystack = [
      ticket.id,
      ticket.subject,
      ticket.message,
      ticket.playerName,
      ticket.category,
      ...ticket.replies.map((r) => `${r.authorName} ${r.message}`),
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });

  if (sortOrder === 'newest') {
    return [...filtered].sort((a, b) => {
      const actDiff = getTicketActivityTimestamp(b) - getTicketActivityTimestamp(a);
      if (actDiff !== 0) return actDiff;
      return getTicketCreatedTimestamp(b) - getTicketCreatedTimestamp(a);
    });
  }

  if (sortOrder === 'oldest') {
    return [...filtered].sort(
      (a, b) => getTicketCreatedTimestamp(a) - getTicketCreatedTimestamp(b)
    );
  }

  // 'priority': Prioritize active tickets ahead of closed when viewing 'all', then most recent activity
  const statusWeight: Record<SupportTicket['status'], number> = {
    open: 0,
    in_progress: 1,
    closed: 2,
  };

  return [...filtered].sort((a, b) => {
    if (options.statusFilter === 'all') {
      const diffStatus = statusWeight[a.status] - statusWeight[b.status];
      if (diffStatus !== 0) return diffStatus;
    }
    return getTicketActivityTimestamp(b) - getTicketActivityTimestamp(a);
  });
}

export function validateNewTicketInput(params: {
  subject: string;
  category: SupportTicket['category'];
  message: string;
}): { ok: true; subject: string; message: string } | { ok: false; error: string } {
  const subject = params.subject.trim();
  const message = params.message.trim();
  if (!TICKET_CATEGORIES.includes(params.category)) {
    return { ok: false, error: 'กรุณาเลือกหมวดหมู่ที่ถูกต้อง' };
  }
  if (!subject) {
    return { ok: false, error: 'กรุณากรอกหัวข้อเรื่องที่ต้องการแจ้ง' };
  }
  if (subject.length > TICKET_SUBJECT_MAX) {
    return { ok: false, error: `หัวข้อต้องไม่เกิน ${TICKET_SUBJECT_MAX} ตัวอักษร` };
  }
  if (!message) {
    return { ok: false, error: 'กรุณากรอกรายละเอียดของปัญหา' };
  }
  if (message.length > TICKET_MESSAGE_MAX) {
    return { ok: false, error: `รายละเอียดต้องไม่เกิน ${TICKET_MESSAGE_MAX} ตัวอักษร` };
  }
  return { ok: true, subject, message };
}

export function formatTicketDateTime(iso?: string): string {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleString('th-TH', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatShortTicketId(id: string): string {
  if (!id) return '-';
  if (id.length <= 14) return `#${id}`;
  return `#${id.slice(0, 6)}…${id.slice(-4)}`;
}
