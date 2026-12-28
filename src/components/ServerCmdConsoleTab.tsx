import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Pause,
  Play,
  RefreshCw,
  ShieldCheck,
  Terminal,
  Trash2,
} from 'lucide-react';
import type { AdminLevel } from '../types/game';

interface ConsoleEntry {
  seq: number;
  timestamp: string;
  level: 'info' | 'event' | 'warn' | 'error';
  tag: 'BOOT' | 'SERVER' | 'WS' | 'CHAT' | 'DB' | 'AUTH' | 'SYSTEM';
  message: string;
}

interface ConsoleLogsResponse {
  ok: boolean;
  version: string;
  uptimeSec: number;
  onlineCount: number;
  latestSeq: number;
  entries: ConsoleEntry[];
  error?: string;
}

interface ServerCmdConsoleTabProps {
  adminLevel: AdminLevel;
  getIdToken: () => Promise<string | null>;
}

type CategoryFilter = 'all' | 'system' | 'net_db' | 'alerts';

function formatBangkokTime(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleTimeString('th-TH', {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return '--:--:--';
  }
}

function formatUptime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  if (h > 0) return `${h}ชม. ${m}น. ${rem}วิ.`;
  if (m > 0) return `${m}น. ${rem}วิ.`;
  return `${rem}วิ.`;
}

function matchesCategory(entry: ConsoleEntry, cat: CategoryFilter): boolean {
  if (cat === 'all') return true;
  if (cat === 'alerts') return entry.level === 'warn' || entry.level === 'error';
  if (cat === 'net_db') return entry.tag === 'WS' || entry.tag === 'DB' || entry.tag === 'AUTH';
  return entry.tag === 'BOOT' || entry.tag === 'SERVER' || entry.tag === 'SYSTEM' || entry.tag === 'CHAT';
}

export const ServerCmdConsoleTab: React.FC<ServerCmdConsoleTabProps> = ({
  adminLevel,
  getIdToken,
}) => {
  // Hard RBAC guard: strictly Admin Level 5+ only
  if (adminLevel < 5) return null;

  const [entries, setEntries] = useState<ConsoleEntry[]>([]);
  const [serverMeta, setServerMeta] = useState<{
    version: string;
    uptimeSec: number;
    onlineCount: number;
    latestSeq: number;
  }>({
    version: '-',
    uptimeSec: 0,
    onlineCount: 0,
    latestSeq: 0,
  });
  const [isLive, setIsLive] = useState(true);
  const [autoScroll, setAutoScroll] = useState(true);
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [clearedBeforeSeq, setClearedBeforeSeq] = useState(0);

  const latestSeqRef = useRef(0);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const fetchLogs = useCallback(
    async (fullReload = false) => {
      try {
        if (fullReload) setLoading(true);
        const token = await getIdToken();
        if (!token) {
          setErrorMsg('ไม่พบสิทธิ์ยืนยันตัวตนแอดมิน กรุณาล็อกอินใหม่');
          return;
        }
        const since = fullReload ? 0 : latestSeqRef.current;
        const url =
          since > 0
            ? `/api/admin/console-logs?sinceSeq=${since}&limit=250`
            : '/api/admin/console-logs?limit=250';
        const res = await fetch(url, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        if (!res.ok) {
          if (res.status === 403) {
            setErrorMsg('สิทธิ์ไม่เพียงพอ (ต้องเป็นแอดมินระดับ 5 ขึ้นไป)');
          } else {
            setErrorMsg(`เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ (HTTP ${res.status})`);
          }
          return;
        }
        const data = (await res.json()) as ConsoleLogsResponse;
        if (!data.ok) {
          setErrorMsg(data.error || 'ไม่สามารถอ่านบันทึกการทำงานเซิร์ฟเวอร์ได้');
          return;
        }
        setErrorMsg(null);
        setServerMeta({
          version: data.version || '-',
          uptimeSec: data.uptimeSec || 0,
          onlineCount: data.onlineCount || 0,
          latestSeq: data.latestSeq || 0,
        });
        latestSeqRef.current = Math.max(latestSeqRef.current, data.latestSeq || 0);

        if (fullReload) {
          setEntries(data.entries || []);
        } else if (data.entries && data.entries.length > 0) {
          setEntries((prev) => {
            const seen = new Set(prev.map((e) => e.seq));
            const merged = [...prev];
            for (const item of data.entries) {
              if (!seen.has(item.seq)) {
                merged.push(item);
              }
            }
            return merged.length > 400 ? merged.slice(merged.length - 400) : merged;
          });
        }
      } catch {
        setErrorMsg('ไม่สามารถเชื่อมต่อหน้าต่างเฝ้าดูเซิร์ฟเวอร์ได้ชั่วคราว');
      } finally {
        if (fullReload) setLoading(false);
      }
    },
    [getIdToken]
  );

  useEffect(() => {
    void fetchLogs(true);
  }, [fetchLogs]);

  useEffect(() => {
    if (!isLive) return;
    const timer = window.setInterval(() => {
      void fetchLogs(false);
    }, 2500);
    return () => window.clearInterval(timer);
  }, [isLive, fetchLogs]);

  const visibleEntries = useMemo(() => {
    return entries.filter(
      (e) => e.seq > clearedBeforeSeq && matchesCategory(e, category)
    );
  }, [entries, clearedBeforeSeq, category]);

  const warnErrorCount = useMemo(
    () =>
      entries.filter(
        (e) => e.seq > clearedBeforeSeq && (e.level === 'warn' || e.level === 'error')
      ).length,
    [entries, clearedBeforeSeq]
  );

  useEffect(() => {
    if (!autoScroll) return;
    const el = scrollContainerRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [visibleEntries.length, autoScroll]);

  return (
    <div
      className="space-y-3"
      data-testid="server-cmd-console-tab"
    >
      {/* Black CMD Terminal Window */}
      <div className="rounded-[4px] border-2 border-[#2a2a2a] bg-[#080808] text-[#f4f4f4] shadow-lg overflow-hidden">
        {/* Terminal Title Bar */}
        <div className="px-3 py-2 bg-[#141414] border-b border-[#2a2a2a] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Terminal className="w-4 h-4 text-white shrink-0" />
            <span className="font-mono text-xs font-bold tracking-tight text-white truncate">
              CMD · XIAN-WITHI2 SERVER MONITOR (READ-ONLY · LV.5+)
            </span>
          </div>
          <div className="flex items-center gap-2 font-mono text-[10px] text-[#cfcfcf]">
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[2px] bg-[#1f1f1f] border border-[#3a3a3a]">
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  isLive ? 'bg-white animate-pulse' : 'bg-[#737373]'
                }`}
              />
              {isLive ? 'LIVE' : 'PAUSED'}
            </span>
            <span>v{serverMeta.version}</span>
            <span>·</span>
            <span>Uptime {formatUptime(serverMeta.uptimeSec)}</span>
            <span>·</span>
            <span>ออนไลน์ {serverMeta.onlineCount}</span>
          </div>
        </div>

        {/* Controls Bar (No command input — strictly read-only viewer) */}
        <div className="px-3 py-2 bg-[#0f0f0f] border-b border-[#242424] flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: 'ทั้งหมด' },
                { id: 'system', label: 'ระบบ' },
                { id: 'net_db', label: 'WS & DB' },
                {
                  id: 'alerts',
                  label: warnErrorCount > 0 ? `แจ้งเตือน (${warnErrorCount})` : 'แจ้งเตือน',
                },
              ] as Array<{ id: CategoryFilter; label: string }>
            ).map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => setCategory(btn.id)}
                className={`min-h-[28px] px-2.5 rounded-[2px] border font-mono text-[11px] font-bold cursor-pointer transition-colors ${
                  category === btn.id
                    ? 'bg-white text-[#080808] border-white'
                    : 'bg-[#171717] text-[#d4d4d4] border-[#333333] hover:bg-[#242424]'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIsLive((prev) => !prev)}
              className="min-h-[28px] px-2.5 rounded-[2px] border border-[#3a3a3a] bg-[#171717] hover:bg-[#262626] text-white font-mono text-[11px] inline-flex items-center gap-1 cursor-pointer"
            >
              {isLive ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
              <span>{isLive ? 'หยุดอัปเดตสด' : 'อัปเดตสด'}</span>
            </button>

            <button
              type="button"
              onClick={() => setAutoScroll((prev) => !prev)}
              className={`min-h-[28px] px-2.5 rounded-[2px] border font-mono text-[11px] cursor-pointer ${
                autoScroll
                  ? 'bg-[#262626] text-white border-[#525252]'
                  : 'bg-[#121212] text-[#9ca3af] border-[#2e2e2e]'
              }`}
            >
              {autoScroll ? 'เลื่อนล่าง: เปิด' : 'เลื่อนล่าง: ปิด'}
            </button>

            <button
              type="button"
              onClick={() => {
                setClearedBeforeSeq(0);
                void fetchLogs(true);
              }}
              disabled={loading}
              className="min-h-[28px] px-2.5 rounded-[2px] border border-[#3a3a3a] bg-[#171717] hover:bg-[#262626] text-white font-mono text-[11px] inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
              <span>รีเฟรช</span>
            </button>

            <button
              type="button"
              onClick={() => setClearedBeforeSeq(latestSeqRef.current)}
              title="ล้างหน้าจอฝั่งผู้ดูชั่วคราว (ไม่ลบบันทึกจริงบนเซิร์ฟเวอร์)"
              className="min-h-[28px] px-2.5 rounded-[2px] border border-[#3a3a3a] bg-[#171717] hover:bg-[#262626] text-[#d4d4d4] font-mono text-[11px] inline-flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
              <span>ล้างจอ</span>
            </button>
          </div>
        </div>

        {/* Error banner inside terminal */}
        {errorMsg && (
          <div className="px-3 py-2 bg-[#2b1010] border-b border-[#5c1e1e] font-mono text-[11px] text-[#fca5a5]">
            [ERROR] {errorMsg}
          </div>
        )}

        {/* Black & White Scrollable Output Viewport */}
        <div
          ref={scrollContainerRef}
          className="h-[360px] sm:h-[420px] overflow-y-auto p-3 bg-[#050505] font-mono text-[11px] leading-relaxed space-y-1 select-text"
          aria-live="polite"
          aria-label="หน้าต่างแสดงการทำงานเซิร์ฟเวอร์แบบเรียลไทม์"
        >
          <div className="text-[#8f8f8f] pb-1.5 border-b border-[#1c1c1c]">
            Microsoft-Style Runtime Console [Xian-Withi2 Engine v{serverMeta.version}] — แสดงการทำงานของเซิร์ฟเวอร์แบบสด (อ่านอย่างเดียว)
          </div>

          {visibleEntries.length === 0 ? (
            <div className="py-8 text-center text-[#8f8f8f]">
              {loading
                ? 'กำลังเชื่อมต่อและดึงบันทึกการทำงานจากเซิร์ฟเวอร์...'
                : 'ยังไม่มีรายการบันทึกในหมวดหมู่นี้ กำลังรอเหตุการณ์ใหม่จากเซิร์ฟเวอร์...'}
            </div>
          ) : (
            visibleEntries.map((entry) => {
              const levelClass =
                entry.level === 'error'
                  ? 'text-[#f87171]'
                  : entry.level === 'warn'
                    ? 'text-[#fbbf24]'
                    : 'text-[#f5f5f5]';
              const levelPrefix =
                entry.level === 'error'
                  ? '[ERR]'
                  : entry.level === 'warn'
                    ? '[WARN]'
                    : '';

              return (
                <div
                  key={entry.seq}
                  className={`whitespace-pre-wrap break-words ${levelClass}`}
                >
                  <span className="text-[#787878] mr-1.5">
                    [{formatBangkokTime(entry.timestamp)}]
                  </span>
                  <span className="text-[#d4d4d4] font-bold mr-1.5">
                    [{entry.tag}]
                  </span>
                  {levelPrefix && (
                    <span className="font-bold mr-1.5">{levelPrefix}</span>
                  )}
                  <span>{entry.message}</span>
                </div>
              );
            })
          )}
        </div>

        {/* Read-Only Footer Status Strip (Explicitly NO command input) */}
        <div className="px-3 py-2 bg-[#111111] border-t border-[#262626] flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-[#a3a3a3]">
          <span className="inline-flex items-center gap-1.5 text-[#e5e5e5]">
            <ShieldCheck className="w-3.5 h-3.5 text-white shrink-0" />
            <span>READ-ONLY MONITOR · พิมพ์คำสั่งไม่ได้ (โหมดเฝ้าดูการทำงานเซิร์ฟเวอร์เท่านั้น)</span>
          </span>
          <span>
            แสดง {visibleEntries.length} บรรทัด · ลำดับล่าสุด #{serverMeta.latestSeq}
          </span>
        </div>
      </div>
    </div>
  );
};
