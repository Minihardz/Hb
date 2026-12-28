import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpDown,
  CheckCircle2,
  Clock,
  Inbox,
  MessageSquare,
  Plus,
  RefreshCw,
  Search,
  Send,
  Ticket,
  X,
} from 'lucide-react';
import { ADMIN_LEVEL_INFO } from '../data/lore';
import { AdminRankBadge } from './AdminRankBadge';
import {
  createFirestoreTicket,
  fetchFirestoreTickets,
  replyFirestoreTicket,
} from '../firebase';
import { AdminLevel, SupportTicket } from '../types/game';
import {
  computeCategoryCounts,
  computeTicketCounts,
  filterAndSortTickets,
  formatShortTicketId,
  formatTicketDateTime,
  STAFF_QUICK_REPLIES,
  TICKET_CATEGORIES,
  TICKET_CATEGORY_HINTS,
  TICKET_MAX_REPLIES,
  TICKET_MESSAGE_MAX,
  TICKET_SUBJECT_MAX,
  type TicketSortOrder,
  validateNewTicketInput,
} from '../utils/ticketHelpers';

interface TicketsModalProps {
  ownerUid: string;
  playerName: string;
  adminLevel: AdminLevel;
  onClose: () => void;
}

const STATUS_CONFIG: Record<
  SupportTicket['status'],
  { label: string; shortLabel: string; tagClass: string; buttonActiveClass: string }
> = {
  open: {
    label: 'รอตรวจสอบ',
    shortLabel: 'รอตรวจ',
    tagClass: 'bg-[#fdf3dc] text-[#8a5612] border-[#e2c689]',
    buttonActiveClass: 'bg-[#8a5612] text-white border-[#8a5612]',
  },
  in_progress: {
    label: 'กำลังดำเนินการ',
    shortLabel: 'กำลังทำ',
    tagClass: 'bg-[#e6f0f8] text-[#1f537a] border-[#9ec0dc]',
    buttonActiveClass: 'bg-[#1f537a] text-white border-[#1f537a]',
  },
  closed: {
    label: 'ปิดตั๋วแล้ว',
    shortLabel: 'ปิดแล้ว',
    tagClass: 'bg-[#e6f3ec] text-[#1f5d47] border-[#9bc9b3]',
    buttonActiveClass: 'bg-[#1f5d47] text-white border-[#1f5d47]',
  },
};

export const TicketsModal: React.FC<TicketsModalProps> = ({
  ownerUid,
  playerName,
  adminLevel,
  onClose,
}) => {
  const isStaff = adminLevel >= 1;
  const staffBadge = isStaff ? ADMIN_LEVEL_INFO[adminLevel]?.badge || 'ทีมงาน' : '';

  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Filters & workspace selection
  const [statusFilter, setStatusFilter] = useState<'all' | SupportTicket['status']>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | SupportTicket['category']>('all');
  const [sortOrder, setSortOrder] = useState<TicketSortOrder>('newest');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState<boolean>(false);

  // Create form state
  const [subject, setSubject] = useState<string>('');
  const [category, setCategory] = useState<SupportTicket['category']>('ขอความช่วยเหลือ');
  const [message, setMessage] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);

  // Reply state
  const [replyText, setReplyText] = useState<string>('');
  const [replying, setReplying] = useState<boolean>(false);

  const threadEndRef = useRef<HTMLDivElement | null>(null);

  const loadTickets = useCallback(
    async (opts?: { silent?: boolean }) => {
      if (opts?.silent) setRefreshing(true);
      else setLoading(true);
      setErrorMsg(null);

      try {
        const list = await fetchFirestoreTickets(ownerUid, adminLevel);
        setTickets(list);
      } catch {
        setErrorMsg('ไม่สามารถโหลดรายการตั๋วจากฐานข้อมูลได้ กรุณาลองรีเฟรชใหม่อีกครั้ง');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [ownerUid, adminLevel]
  );

  useEffect(() => {
    void loadTickets();
  }, [loadTickets]);

  const counts = useMemo(() => computeTicketCounts(tickets), [tickets]);
  const categoryCounts = useMemo(
    () => computeCategoryCounts(tickets, statusFilter),
    [tickets, statusFilter]
  );

  const filteredTickets = useMemo(
    () =>
      filterAndSortTickets(tickets, {
        statusFilter,
        categoryFilter,
        searchQuery,
        sortOrder,
      }),
    [tickets, statusFilter, categoryFilter, searchQuery, sortOrder]
  );

  // Auto-select first matching ticket on wide desktop screens if none selected
  useEffect(() => {
    if (isCreating || loading) return;
    if (selectedTicketId && tickets.some((t) => t.id === selectedTicketId)) return;
    if (typeof window !== 'undefined' && window.innerWidth >= 768 && filteredTickets.length > 0) {
      setSelectedTicketId(filteredTickets[0].id);
    }
  }, [filteredTickets, isCreating, loading, selectedTicketId, tickets]);

  const selectedTicket = useMemo(
    () => tickets.find((t) => t.id === selectedTicketId) || null,
    [tickets, selectedTicketId]
  );

  const handleOpenCreate = () => {
    setErrorMsg(null);
    setIsCreating(true);
  };

  const handleSelectTicket = (ticketId: string) => {
    setErrorMsg(null);
    setIsCreating(false);
    setSelectedTicketId(ticketId);
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    const checked = validateNewTicketInput({ subject, category, message });
    if (checked.ok === false) {
      setErrorMsg(checked.error);
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    try {
      const created = await createFirestoreTicket({
        ownerUid,
        playerName,
        subject: checked.subject,
        category,
        message: checked.message,
      });
      setSubject('');
      setMessage('');
      setIsCreating(false);
      setStatusFilter('all');
      setCategoryFilter('all');
      setSearchQuery('');
      setSelectedTicketId(created.id);
      await loadTickets({ silent: true });
    } catch {
      setErrorMsg('ส่งคำร้องไม่สำเร็จ กรุณาตรวจสอบการเชื่อมต่อแล้วลองใหม่');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReplyOrStatus = async (
    ticket: SupportTicket,
    newStatus?: SupportTicket['status']
  ) => {
    const trimmed = replyText.trim();
    if (!trimmed && !newStatus) return;
    if (trimmed.length > TICKET_MESSAGE_MAX) {
      setErrorMsg(`ข้อความตอบกลับต้องไม่เกิน ${TICKET_MESSAGE_MAX} ตัวอักษร`);
      return;
    }
    if (!isStaff && ticket.status === 'closed') {
      setErrorMsg('ตั๋วนี้ปิดแล้ว ไม่สามารถตอบกลับเพิ่มเติมได้');
      return;
    }

    setReplying(true);
    setErrorMsg(null);
    try {
      await replyFirestoreTicket({
        ticketId: ticket.id,
        existingReplies: ticket.replies,
        authorId: ownerUid,
        authorName: playerName,
        authorAdminLevel: adminLevel,
        message: trimmed,
        newStatus,
        isStaff,
      });
      if (trimmed) {
        setReplyText('');
      }
      await loadTickets({ silent: true });
      window.setTimeout(() => {
        threadEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
      }, 60);
    } catch {
      setErrorMsg('บันทึกการดำเนินการไม่สำเร็จ กรุณาลองใหม่อีกครั้ง');
    } finally {
      setReplying(false);
    }
  };

  const showRightPaneOnMobile = isCreating || selectedTicket !== null;
  const replyLimitReached = (selectedTicket?.replies.length || 0) >= TICKET_MAX_REPLIES;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#071511]/65 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="ศูนย์ช่วยเหลือและระบบตั๋ว"
    >
      <div className="w-full sm:max-w-4xl h-[92vh] sm:h-[min(86vh,730px)] bg-[#f7faf8] border border-[#c6d6ce] rounded-t-2xl sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden text-[#1a2420]">
        {/* Top Modal Header */}
        <header className="px-4 sm:px-5 py-3 border-b border-[#d6e3dc] bg-[#eff5f1] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-[#e0efe7] border border-[#b9d6c7] text-[#1f5d47] flex items-center justify-center shrink-0">
              <Ticket className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm sm:text-[15px] font-bold text-[#15221d] truncate">
                  {isStaff ? `ศูนย์จัดการตั๋วผู้เล่น · ${staffBadge}` : 'ศูนย์ช่วยเหลือและคำร้อง'}
                </h2>
              </div>
              <p className="text-[11px] font-num text-[#546960] truncate mt-0.5">
                ทั้งหมด {counts.all} · รอตรวจ {counts.open} · กำลังทำ {counts.in_progress} · ปิดแล้ว{' '}
                {counts.closed}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void loadTickets({ silent: true })}
              disabled={loading || refreshing}
              title="รีเฟรชรายการตั๋ว"
              className="h-9 px-2.5 rounded-lg bg-white border border-[#c8d8cf] hover:bg-[#eaf2ed] text-[#2c453c] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">รีเฟรช</span>
            </button>

            <button
              type="button"
              onClick={handleOpenCreate}
              className="h-9 px-3 rounded-lg bg-[#1f5d47] hover:bg-[#174837] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>เปิดตั๋วใหม่</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="ปิดหน้าต่างระบบตั๋ว"
              className="h-9 w-9 rounded-lg bg-white border border-[#c8d8cf] hover:bg-[#e5eee9] text-[#4c6158] flex items-center justify-center cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Inline Error Notice */}
        {errorMsg && (
          <div className="mx-4 mt-3 px-3 py-2 rounded-lg bg-[#fdf0ec] border border-[#e3b0a3] text-xs text-[#8b2b1d] flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
            <button
              type="button"
              onClick={() => setErrorMsg(null)}
              aria-label="ซ่อนข้อความแจ้งเตือน"
              className="text-[#8b2b1d]/75 hover:text-[#8b2b1d] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Split-Pane Body */}
        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-[336px_1fr]">
          {/* LEFT PANE: Search, Filters & Hairline List */}
          <aside
            className={`${
              showRightPaneOnMobile ? 'hidden md:flex' : 'flex'
            } flex-col min-h-0 border-r border-[#d6e3dc] bg-[#f4f8f5]`}
          >
            {/* Search & Filters */}
            <div className="p-3 border-b border-[#dde8e2] space-y-2.5 shrink-0">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#6b7f76] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="ค้นหาหัวข้อ ชื่อ หรือรหัสตั๋ว..."
                  className="w-full h-9 pl-8 pr-8 rounded-lg bg-white border border-[#cddcd4] text-xs text-[#1a2420] placeholder:text-[#83968d] focus:outline-none focus:border-[#1f5d47]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="ล้างคำค้นหา"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6b7f76] hover:text-[#1a2420] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Status Segmented Tabs */}
              <div className="grid grid-cols-4 gap-1 bg-[#e5eee9] p-1 rounded-lg">
                {(
                  [
                    { id: 'all', label: 'ทั้งหมด', count: counts.all },
                    { id: 'open', label: 'รอตรวจ', count: counts.open },
                    { id: 'in_progress', label: 'กำลังทำ', count: counts.in_progress },
                    { id: 'closed', label: 'ปิดแล้ว', count: counts.closed },
                  ] as const
                ).map((tab) => {
                  const active = statusFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setStatusFilter(tab.id)}
                      className={`py-1.5 px-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer truncate ${
                        active
                          ? 'bg-white text-[#15221d] shadow-xs'
                          : 'text-[#546960] hover:text-[#1a2420]'
                      }`}
                    >
                      <span>{tab.label}</span>
                      <span className="font-num ml-1 opacity-75">{tab.count}</span>
                    </button>
                  );
                })}
              </div>

              {/* Quick Category Filter Buttons */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-[#546960]">กรองด่วนตามหมวดหมู่</span>
                  <div className="inline-flex items-center gap-1">
                    <ArrowUpDown className="w-3 h-3 text-[#546960]" />
                    <select
                      aria-label="เรียงลำดับรายการตั๋ว"
                      data-testid="ticket-sort-select"
                      value={sortOrder}
                      onChange={(e) => setSortOrder(e.target.value as TicketSortOrder)}
                      className="h-7 px-2 rounded-md bg-white border border-[#cddcd4] text-[11px] font-semibold text-[#1a2420] focus:outline-none focus:border-[#1f5d47] cursor-pointer"
                    >
                      <option value="newest">วันที่ล่าสุด</option>
                      <option value="oldest">เก่าสุดก่อน</option>
                      <option value="priority">ค้างตรวจก่อน</option>
                    </select>
                  </div>
                </div>

                <div
                  className="flex flex-wrap gap-1"
                  role="group"
                  aria-label="ตัวกรองด่วนตามหมวดหมู่ปัญหา"
                >
                  {(['all', ...TICKET_CATEGORIES] as const).map((cat) => {
                    const active = categoryFilter === cat;
                    const count = categoryCounts[cat] ?? 0;
                    const label = cat === 'all' ? 'ทุกหมวด' : cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        data-testid={`ticket-cat-btn-${cat}`}
                        onClick={() => setCategoryFilter(cat)}
                        className={`px-2 py-1 rounded-md border text-[11px] font-semibold transition-colors cursor-pointer inline-flex items-center gap-1 ${
                          active
                            ? 'bg-[#1f5d47] text-white border-[#174837]'
                            : 'bg-white text-[#354c43] border-[#cddcd4] hover:border-[#1f5d47] hover:bg-[#edf5f0]'
                        }`}
                      >
                        <span>{label}</span>
                        <span
                          className={`font-num text-[10px] ${
                            active ? 'text-[#d4efe3]' : 'text-[#6c8077]'
                          }`}
                        >
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Ticket List Rows */}
            <div className="flex-1 overflow-y-auto custom-scrollbar divide-y divide-[#e1ebe5]">
              {loading ? (
                <div className="py-12 px-4 text-center text-xs text-[#5b6f66]">
                  กำลังโหลดรายการตั๋ว...
                </div>
              ) : filteredTickets.length === 0 ? (
                <div className="py-12 px-4 text-center space-y-2.5">
                  <Inbox className="w-7 h-7 text-[#8ba097] mx-auto" />
                  <div className="text-xs font-semibold text-[#4c6158]">
                    {tickets.length === 0
                      ? 'ยังไม่มีประวัติการเปิดตั๋ว'
                      : 'ไม่พบตั๋วที่ตรงกับเงื่อนไขการค้นหา'}
                  </div>
                  {tickets.length === 0 ? (
                    <button
                      type="button"
                      onClick={handleOpenCreate}
                      className="h-9 px-3.5 rounded-lg bg-[#1f5d47] hover:bg-[#174837] text-white text-xs font-semibold cursor-pointer"
                    >
                      + เปิดตั๋วแรกของคุณ
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setStatusFilter('all');
                        setCategoryFilter('all');
                        setSearchQuery('');
                      }}
                      className="text-xs font-semibold text-[#1f5d47] hover:underline cursor-pointer"
                    >
                      ล้างตัวกรองทั้งหมด
                    </button>
                  )}
                </div>
              ) : (
                filteredTickets.map((t) => {
                  const isSelected = !isCreating && t.id === selectedTicketId;
                  const latestSnippet =
                    t.replies.length > 0
                      ? `${t.replies[t.replies.length - 1].authorName}: ${
                          t.replies[t.replies.length - 1].message
                        }`
                      : t.message;
                  const statusMeta = STATUS_CONFIG[t.status];

                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => handleSelectTicket(t.id)}
                      className={`w-full text-left px-3.5 py-3 transition-colors cursor-pointer ${
                        isSelected ? 'bg-[#e6f1eb]' : 'bg-transparent hover:bg-[#edf4f0]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="text-[13px] font-bold text-[#15221d] truncate leading-snug">
                          {t.subject}
                        </div>
                        <span
                          className={`px-1.5 py-0.5 rounded border text-[10px] font-bold whitespace-nowrap shrink-0 ${statusMeta.tagClass}`}
                        >
                          {statusMeta.shortLabel}
                        </span>
                      </div>

                      <div className="mt-1 text-[11px] font-num text-[#566b62] truncate">
                        {t.playerName} · {t.category} · ตอบ {t.replies.length} ·{' '}
                        {formatTicketDateTime(t.updatedAt || t.createdAt)}
                      </div>

                      <div className="mt-1 text-xs text-[#3b4e46] truncate opacity-85">
                        {latestSnippet}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          {/* RIGHT PANE: Create Form OR Selected Ticket Thread OR Empty Prompt */}
          <main
            className={`${
              showRightPaneOnMobile ? 'flex' : 'hidden md:flex'
            } flex-col min-h-0 bg-[#fbfdfb]`}
          >
            {isCreating ? (
              <div className="flex-1 flex flex-col min-h-0">
                <div className="px-4 sm:px-5 py-3 border-b border-[#e1ebe5] bg-white flex items-center justify-between gap-2 shrink-0">
                  <div className="flex items-center gap-2 min-w-0">
                    <button
                      type="button"
                      onClick={() => setIsCreating(false)}
                      className="md:hidden h-8 px-2 rounded-lg border border-[#cddcd4] text-xs font-semibold text-[#1f5d47] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>กลับ</span>
                    </button>
                    <div>
                      <h3 className="text-sm font-bold text-[#15221d]">
                        เปิดคำร้อง / แจ้งปัญหาใหม่
                      </h3>
                      <p className="text-[11px] text-[#5c6f68]">
                        ข้อมูลจะถูกส่งถึงทีมงานโดยตรงและติดตามสถานะได้ตลอดเวลา
                      </p>
                    </div>
                  </div>
                </div>

                <form
                  onSubmit={handleCreateTicket}
                  className="flex-1 overflow-y-auto custom-scrollbar p-4 sm:p-5 space-y-4"
                >
                  <div>
                    <label className="block text-xs font-bold text-[#1a2420] mb-1.5">
                      หมวดหมู่เรื่องที่แจ้ง
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {TICKET_CATEGORIES.map((cat) => {
                        const active = category === cat;
                        return (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => setCategory(cat)}
                            className={`h-10 px-2.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#1f5d47] text-white border-[#1f5d47]'
                                : 'bg-white border-[#cddcd4] text-[#3b4e46] hover:bg-[#eff5f1]'
                            }`}
                          >
                            {cat}
                          </button>
                        );
                      })}
                    </div>
                    <p className="mt-1.5 text-[11px] text-[#586c63]">
                      {TICKET_CATEGORY_HINTS[category]}
                    </p>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label htmlFor="ticket-subject-input" className="text-xs font-bold text-[#1a2420]">
                        หัวข้อเรื่อง
                      </label>
                      <span className="text-[11px] font-num text-[#687c73]">
                        {subject.length}/{TICKET_SUBJECT_MAX}
                      </span>
                    </div>
                    <input
                      id="ticket-subject-input"
                      type="text"
                      maxLength={TICKET_SUBJECT_MAX}
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      placeholder="สรุปประเด็นที่ต้องการให้ทีมงานตรวจสอบ..."
                      className="w-full h-10 px-3 rounded-lg bg-white border border-[#cddcd4] text-xs text-[#1a2420] focus:outline-none focus:border-[#1f5d47]"
                      required
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label htmlFor="ticket-message-input" className="text-xs font-bold text-[#1a2420]">
                        รายละเอียดเพิ่มเติม
                      </label>
                      <span className="text-[11px] font-num text-[#687c73]">
                        {message.length}/{TICKET_MESSAGE_MAX}
                      </span>
                    </div>
                    <textarea
                      id="ticket-message-input"
                      rows={5}
                      maxLength={TICKET_MESSAGE_MAX}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="อธิบายอาการ ช่วงเวลาที่เกิดเหตุ ชื่อตัวละคร หรือสิ่งที่ต้องการความช่วยเหลือ..."
                      className="w-full p-3 rounded-lg bg-white border border-[#cddcd4] text-xs text-[#1a2420] leading-relaxed focus:outline-none focus:border-[#1f5d47]"
                      required
                    />
                  </div>

                  <div className="pt-2 flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setIsCreating(false)}
                      className="h-10 px-4 rounded-lg bg-white border border-[#cddcd4] hover:bg-[#eff5f1] text-xs font-semibold text-[#3b4e46] cursor-pointer"
                    >
                      ยกเลิก
                    </button>
                    <button
                      type="submit"
                      disabled={submitting || !subject.trim() || !message.trim()}
                      className="h-10 px-5 rounded-lg bg-[#1f5d47] hover:bg-[#174837] disabled:bg-[#a6b8b0] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{submitting ? 'กำลังส่งคำร้อง...' : 'ส่งตั๋วถึงทีมงาน'}</span>
                    </button>
                  </div>
                </form>
              </div>
            ) : selectedTicket ? (
              <div className="flex-1 flex flex-col min-h-0">
                {/* Detail Header */}
                <div className="px-4 sm:px-5 py-3.5 border-b border-[#dde8e2] bg-white space-y-2.5 shrink-0">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 mb-1 md:hidden">
                        <button
                          type="button"
                          onClick={() => setSelectedTicketId(null)}
                          className="h-7 px-2 rounded-md border border-[#cddcd4] text-[11px] font-semibold text-[#1f5d47] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <ArrowLeft className="w-3 h-3" />
                          <span>รายการตั๋ว</span>
                        </button>
                      </div>

                      <h3 className="text-sm sm:text-[15px] font-bold text-[#15221d] break-words">
                        {selectedTicket.subject}
                      </h3>

                      <p className="text-[11px] font-num text-[#566b62] mt-1">
                        {formatShortTicketId(selectedTicket.id)} · โดย {selectedTicket.playerName} ·{' '}
                        {selectedTicket.category} · เปิด {formatTicketDateTime(selectedTicket.createdAt)}
                        {selectedTicket.updatedAt &&
                        selectedTicket.updatedAt !== selectedTicket.createdAt
                          ? ` · อัปเดต ${formatTicketDateTime(selectedTicket.updatedAt)}`
                          : ''}
                      </p>
                    </div>

                    <span
                      className={`px-2 py-0.5 rounded border text-[11px] font-bold whitespace-nowrap shrink-0 ${
                        STATUS_CONFIG[selectedTicket.status].tagClass
                      }`}
                    >
                      {STATUS_CONFIG[selectedTicket.status].label}
                    </span>
                  </div>

                  {/* Staff Lv.1+ Status Controls */}
                  {isStaff && (
                    <div className="pt-2 border-t border-[#ebf2ee] flex items-center justify-between gap-2 flex-wrap">
                      <span className="text-[11px] font-semibold text-[#4c6158]">
                        สถานะดำเนินการ:
                      </span>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {(
                          [
                            { id: 'open', label: 'รอตรวจสอบ', icon: AlertCircle },
                            { id: 'in_progress', label: 'กำลังรับเรื่อง', icon: Clock },
                            { id: 'closed', label: 'ปิดตั๋ว', icon: CheckCircle2 },
                          ] as const
                        ).map((st) => {
                          const Icon = st.icon;
                          const isCurrent = selectedTicket.status === st.id;
                          return (
                            <button
                              key={st.id}
                              type="button"
                              disabled={replying || isCurrent}
                              onClick={() => void handleReplyOrStatus(selectedTicket, st.id)}
                              className={`h-8 px-2.5 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer disabled:cursor-default ${
                                isCurrent
                                  ? STATUS_CONFIG[st.id].buttonActiveClass
                                  : 'bg-[#f6faf7] border-[#cddcd4] text-[#33473f] hover:bg-[#e9f2ed]'
                              }`}
                            >
                              <Icon className="w-3 h-3" />
                              <span>{st.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* Conversation History */}
                <div className="flex-1 overflow-y-auto custom-scrollbar p-4 sm:p-5 space-y-3">
                  {/* Original Ticket Opener */}
                  <div className="p-3.5 rounded-xl bg-white border border-[#d6e3dc]">
                    <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-[#edf3ef]">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-bold text-[#15221d]">{selectedTicket.playerName}</span>
                        <span className="text-[11px] text-[#5c6f68]">ผู้แจ้งเรื่อง</span>
                      </div>
                      <span className="text-[11px] font-num text-[#687c73]">
                        {formatTicketDateTime(selectedTicket.createdAt)}
                      </span>
                    </div>
                    <p className="text-xs text-[#22302b] leading-relaxed whitespace-pre-wrap break-words">
                      {selectedTicket.message}
                    </p>
                  </div>

                  {/* Replies Divider */}
                  <div className="flex items-center gap-2 pt-1">
                    <span className="text-[11px] font-bold text-[#4c6158] font-num">
                      การสนทนา ({selectedTicket.replies.length}/{TICKET_MAX_REPLIES})
                    </span>
                    <span className="h-px flex-1 bg-[#e1ebe5]" />
                  </div>

                  {selectedTicket.replies.length === 0 ? (
                    <div className="py-6 px-4 text-center rounded-xl border border-dashed border-[#cddcd4] text-xs text-[#64786f]">
                      ยังไม่มีข้อความตอบกลับในตั๋วนี้
                    </div>
                  ) : (
                    selectedTicket.replies.map((rep) => {
                      const isReplyStaff = rep.authorAdminLevel >= 1;
                      const repBadge = isReplyStaff
                        ? ADMIN_LEVEL_INFO[rep.authorAdminLevel]?.badge || 'ทีมงาน'
                        : '';
                      return (
                        <div
                          key={rep.id}
                          className={`p-3.5 rounded-xl border text-xs ${
                            isReplyStaff
                              ? 'bg-[#ebf5f0] border-[#b7d6c6]'
                              : 'bg-white border-[#dbe6e0]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                              {repBadge && (
                                <AdminRankBadge
                                  level={rep.authorAdminLevel}
                                  label={repBadge}
                                  size="xs"
                                />
                              )}
                              <span className="font-bold text-[#15221d] truncate">
                                {rep.authorName}
                              </span>
                            </div>
                            <span className="text-[10px] font-num text-[#64786f] shrink-0">
                              {formatTicketDateTime(rep.createdAt)}
                            </span>
                          </div>
                          <p className="text-[#22302b] leading-relaxed whitespace-pre-wrap break-words">
                            {rep.message}
                          </p>
                        </div>
                      );
                    })
                  )}
                  <div ref={threadEndRef} />
                </div>

                {/* Sticky Bottom Composer */}
                <div className="px-4 sm:px-5 py-3 border-t border-[#dde8e2] bg-white shrink-0">
                  {!isStaff && selectedTicket.status === 'closed' ? (
                    <div className="flex items-center justify-between gap-3 flex-wrap">
                      <p className="text-xs text-[#546960]">
                        ตั๋วนี้ปิดการสนทนาแล้ว หากยังมีปัญหาเพิ่มเติมสามารถเปิดตั๋วใหม่ได้ทันที
                      </p>
                      <button
                        type="button"
                        onClick={handleOpenCreate}
                        className="h-9 px-3.5 rounded-lg bg-[#1f5d47] hover:bg-[#174837] text-white text-xs font-bold cursor-pointer shrink-0"
                      >
                        เปิดตั๋วใหม่
                      </button>
                    </div>
                  ) : replyLimitReached ? (
                    <p className="text-xs text-[#8a5612] font-medium">
                      ตั๋วนี้มีข้อความครบ {TICKET_MAX_REPLIES} รายการแล้ว กรุณาเปิดตั๋วใหม่หากต้องการสนทนาต่อ
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {isStaff && (
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[11px] text-[#5c6f68] mr-0.5">ข้อความด่วน:</span>
                          {STAFF_QUICK_REPLIES.map((tpl) => (
                            <button
                              key={tpl.label}
                              type="button"
                              onClick={() =>
                                setReplyText((prev) =>
                                  prev.trim() ? `${prev.trim()}\n${tpl.text}` : tpl.text
                                )
                              }
                              className="px-2 py-1 rounded-md border border-[#cddcd4] bg-[#f4f8f5] hover:bg-[#e7f0eb] text-[11px] font-medium text-[#2c453c] cursor-pointer transition-colors"
                            >
                              {tpl.label}
                            </button>
                          ))}
                        </div>
                      )}

                      <div className="flex items-end gap-2">
                        <div className="flex-1">
                          <textarea
                            rows={2}
                            maxLength={TICKET_MESSAGE_MAX}
                            value={replyText}
                            onChange={(e) => setReplyText(e.target.value)}
                            onKeyDown={(e) => {
                              if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                                e.preventDefault();
                                if (replyText.trim() && !replying) {
                                  void handleReplyOrStatus(selectedTicket);
                                }
                              }
                            }}
                            placeholder="พิมพ์ข้อความตอบกลับ... (กด Ctrl+Enter เพื่อส่ง)"
                            className="w-full p-2.5 rounded-lg bg-[#f9fbfa] border border-[#cddcd4] text-xs text-[#1a2420] focus:outline-none focus:border-[#1f5d47] resize-none"
                          />
                          <div className="mt-1 flex items-center justify-between text-[10px] font-num text-[#6b7f76]">
                            <span>ส่งได้สูงสุด {TICKET_MESSAGE_MAX} ตัวอักษร</span>
                            <span>
                              {replyText.length}/{TICKET_MESSAGE_MAX}
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={replying || !replyText.trim()}
                          onClick={() => void handleReplyOrStatus(selectedTicket)}
                          className="h-10 px-4 rounded-lg bg-[#1f5d47] hover:bg-[#174837] disabled:bg-[#a6b8b0] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors shrink-0 mb-4"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>{replying ? 'กำลังส่ง...' : 'ส่งคำตอบ'}</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              /* Desktop Empty Selection Workspace */
              <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-3">
                <div className="w-12 h-12 rounded-xl bg-[#ebf3ee] border border-[#cfe0d7] text-[#1f5d47] flex items-center justify-center">
                  <MessageSquare className="w-5 h-5" />
                </div>
                <div className="space-y-1 max-w-xs">
                  <div className="text-sm font-bold text-[#15221d]">
                    {tickets.length === 0 ? 'ยังไม่มีคำร้องในระบบ' : 'เลือกตั๋วจากรายการด้านซ้าย'}
                  </div>
                  <p className="text-xs text-[#5c6f68] leading-relaxed">
                    {tickets.length === 0
                      ? 'หากพบปัญหา บั๊ก หรือต้องการสอบถามทีมงาน สามารถกดปุ่มด้านล่างเพื่อเปิดตั๋วใหม่ได้ทันที'
                      : 'คลิกตั๋วที่ต้องการเพื่ออ่านรายละเอียด ประวัติการสนทนา และส่งข้อความตอบกลับ'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleOpenCreate}
                  className="h-9 px-4 rounded-lg bg-[#1f5d47] hover:bg-[#174837] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>เปิดตั๋วใหม่</span>
                </button>
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
};
