import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import { ADMIN_LEVEL_INFO } from '../data/lore';
import { fetchStaffRosterFromFirestore } from '../firebase';
import { mergeStaffRosterSources } from '../utils/staffRosterMerge';
import { AdminRankBadge } from './AdminRankBadge';
import { PixelAlertIcon, PixelRefreshIcon, PixelShieldIcon } from './PixelIcons';
import type { AdminLevel } from '../types/game';

export interface StaffRosterRow {
  uid: string;
  displayName: string;
  characterName: string;
  adminLevel: Exclude<AdminLevel, 0>;
  online: boolean;
  connectedSince: string | null;
  lastSeenAt: string | null;
  todayDateKey: string;
  yesterdayDateKey: string;
  todaySeconds: number;
  yesterdaySeconds: number;
}

interface StaffRosterTabProps {
  adminLevel: AdminLevel;
  actorUid: string;
  actorCharacterName?: string;
  firebaseUser: User | null;
  getIdToken: () => Promise<string | null>;
}

export function formatStaffDurationThai(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(totalSeconds) ? totalSeconds : 0));
  if (safe === 0) return '0 นาที';
  if (safe < 60) return `${safe} วิ`;
  const totalMinutes = Math.floor(safe / 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes} นาที`;
  if (minutes === 0) return `${hours} ชม.`;
  return `${hours} ชม. ${minutes} นาที`;
}

function formatThaiTimestamp(iso: string | null): string {
  if (!iso) return 'ยังไม่เคยบันทึก';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'ยังไม่เคยบันทึก';
  return d.toLocaleString('th-TH', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export const StaffRosterTab: React.FC<StaffRosterTabProps> = ({
  adminLevel,
  actorUid,
  actorCharacterName,
  firebaseUser,
  getIdToken,
}) => {
  const [staff, setStaff] = useState<StaffRosterRow[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastFetchedAt, setLastFetchedAt] = useState<number>(Date.now());
  const [tickOffsetSec, setTickOffsetSec] = useState<number>(0);
  const [statusFilter, setStatusFilter] = useState<'all' | 'online' | 'offline'>('all');
  const [queryText, setQueryText] = useState<string>('');

  const loadRoster = useCallback(async () => {
    if (adminLevel < 1 || !firebaseUser) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const tokenPromise = getIdToken().catch(() => null);
      const firestorePromise = fetchStaffRosterFromFirestore(adminLevel);

      const token = await tokenPromise;
      const serverPromise = token
        ? fetch('/api/admin/staff-roster', {
            headers: { Authorization: `Bearer ${token}` },
          })
            .then(async (res) => {
              const data = (await res.json()) as {
                ok?: boolean;
                staff?: StaffRosterRow[];
                error?: string;
              };
              if (!res.ok || !Array.isArray(data.staff)) {
                return { ok: false, staff: [] as StaffRosterRow[], error: data.error };
              }
              return { ok: true, staff: data.staff, error: undefined };
            })
            .catch(() => ({ ok: false, staff: [] as StaffRosterRow[], error: undefined }))
        : Promise.resolve({ ok: false, staff: [] as StaffRosterRow[], error: undefined });

      const [serverResult, fsResult] = await Promise.allSettled([serverPromise, firestorePromise]);

      const serverOk = serverResult.status === 'fulfilled' && serverResult.value.ok;
      const serverRows = serverOk ? serverResult.value.staff : [];
      const fsData =
        fsResult.status === 'fulfilled'
          ? fsResult.value
          : { ok: false, admins: [], presences: [] };

      if (!serverOk && !fsData.ok) {
        setErrorMsg(
          (serverResult.status === 'fulfilled' && serverResult.value.error) ||
            'ไม่สามารถโหลดทำเนียบทีมงานได้'
        );
        return;
      }

      const merged = mergeStaffRosterSources({
        serverRows,
        firestoreAdmins: fsData.admins,
        firestorePresences: fsData.presences,
        currentActor: {
          uid: actorUid,
          displayName:
            firebaseUser.displayName ||
            firebaseUser.email?.split('@')[0] ||
            actorCharacterName ||
            'ทีมงาน',
          characterName: actorCharacterName || '',
          adminLevel,
          online: true,
        },
      });

      setStaff(merged);
      setLastFetchedAt(Date.now());
      setTickOffsetSec(0);
    } catch {
      setErrorMsg('เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ กรุณากดรีเฟรชอีกครั้ง');
    } finally {
      setLoading(false);
    }
  }, [actorCharacterName, actorUid, adminLevel, firebaseUser, getIdToken]);

  useEffect(() => {
    void loadRoster();
  }, [loadRoster]);

  // Auto-refresh roster every 30s while open
  useEffect(() => {
    if (adminLevel < 1) return;
    const id = window.setInterval(() => {
      void loadRoster();
    }, 30_000);
    return () => window.clearInterval(id);
  }, [adminLevel, loadRoster]);

  // Smooth 1s local ticker for online staff members' today counter
  useEffect(() => {
    const id = window.setInterval(() => {
      setTickOffsetSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const liveStaff = useMemo(() => {
    return staff.map((row) => ({
      ...row,
      liveTodaySeconds: row.online
        ? Math.min(86400, row.todaySeconds + tickOffsetSec)
        : row.todaySeconds,
    }));
  }, [staff, tickOffsetSec]);

  const onlineCount = useMemo(
    () => liveStaff.filter((s) => s.online).length,
    [liveStaff]
  );

  const totalTodaySeconds = useMemo(
    () => liveStaff.reduce((sum, s) => sum + s.liveTodaySeconds, 0),
    [liveStaff]
  );

  const filteredStaff = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    return liveStaff.filter((row) => {
      if (statusFilter === 'online' && !row.online) return false;
      if (statusFilter === 'offline' && row.online) return false;
      if (!q) return true;
      const meta = ADMIN_LEVEL_INFO[row.adminLevel];
      return (
        row.displayName.toLowerCase().includes(q) ||
        row.characterName.toLowerCase().includes(q) ||
        (meta?.name || '').toLowerCase().includes(q) ||
        (meta?.badge || '').toLowerCase().includes(q) ||
        `lv.${row.adminLevel}`.includes(q)
      );
    });
  }, [liveStaff, statusFilter, queryText]);

  return (
    <div className="space-y-3" data-testid="staff-roster-tab">
      {/* Top KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <div className="wox-pixel-card p-3 flex items-center justify-between gap-2">
          <div>
            <div className="text-[11px] text-[#56655f] font-semibold">ทีมงานทั้งหมด (Lv.1–8)</div>
            <div className="text-lg font-bold text-[#1d2724] mt-0.5">
              {liveStaff.length} <span className="text-xs font-semibold text-[#56655f]">คน</span>
            </div>
          </div>
          <div className="w-9 h-9 rounded-[3px] bg-[#e2ece6] border border-[#8ea398] flex items-center justify-center shrink-0">
            <PixelShieldIcon className="w-5 h-5 text-[#1d4035]" />
          </div>
        </div>

        <div className="wox-pixel-card p-3 flex items-center justify-between gap-2">
          <div>
            <div className="text-[11px] text-[#56655f] font-semibold">ออนไลน์อยู่ตอนนี้</div>
            <div className="text-lg font-bold text-[#1d6e4c] mt-0.5 flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#10b981] inline-block animate-pulse" />
              <span>{onlineCount}</span>
              <span className="text-xs font-semibold text-[#56655f]">/ {liveStaff.length} คน</span>
            </div>
          </div>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-[3px] bg-[#dff1e7] border border-[#2c6b59] text-[#163b30]">
            สด (Live)
          </span>
        </div>

        <div className="wox-pixel-card p-3 flex items-center justify-between gap-2">
          <div>
            <div className="text-[11px] text-[#56655f] font-semibold">เวลาออนรวมทีมงานวันนี้</div>
            <div className="text-lg font-bold text-[#1d2724] mt-0.5">
              {formatStaffDurationThai(totalTodaySeconds)}
            </div>
          </div>
          <span className="text-[10px] font-semibold text-[#56655f] text-right">
            เวลาไทย<br />UTC+7
          </span>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <section className="wox-pixel-card p-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            {(
              [
                { id: 'all', label: `ทั้งหมด (${liveStaff.length})` },
                { id: 'online', label: `ออนไลน์ (${onlineCount})` },
                { id: 'offline', label: `ออฟไลน์ (${liveStaff.length - onlineCount})` },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setStatusFilter(opt.id)}
                className={`min-h-[34px] px-2.5 rounded-[3px] border-2 text-xs font-bold cursor-pointer transition-colors ${
                  statusFilter === opt.id
                    ? 'bg-[#2c6b59] text-[#f6f9f6] border-[#163b30]'
                    : 'wox-btn'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 flex-1 sm:flex-initial justify-end">
            <input
              type="text"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder="ค้นหาชื่อทีมงาน หรือยศ..."
              aria-label="ค้นหาชื่อทีมงานหรือยศ"
              className="flex-1 sm:w-52 h-9 px-2.5 rounded-[3px] bg-[#fbfdfb] border-2 border-[#8ea398] text-xs text-[#1d2724] focus:outline-none focus:border-[#2c6b59]"
            />
            <button
              type="button"
              onClick={() => void loadRoster()}
              disabled={loading}
              className="wox-btn min-h-[36px] px-2.5 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap disabled:opacity-60"
            >
              <PixelRefreshIcon className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>รีเฟรช</span>
            </button>
          </div>
        </div>

        {errorMsg && (
          <div className="p-2.5 rounded-[3px] bg-[#f8e4e1] border-2 border-[#a8352a] text-xs font-semibold text-[#742018] flex items-center gap-2">
            <PixelAlertIcon className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Staff Directory Table / Cards */}
        {loading && liveStaff.length === 0 ? (
          <div className="py-10 text-center text-xs text-[#56655f]">
            กำลังโหลดรายชื่อทีมงานและสถิติเวลาออนไลน์...
          </div>
        ) : filteredStaff.length === 0 ? (
          <div className="py-10 text-center text-xs text-[#56655f]">
            ไม่พบรายชื่อทีมงานตามเงื่อนไขที่เลือก
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#e2ece6] border-y-2 border-[#8ea398] text-[#1d2724]">
                  <th className="py-2 px-2.5 font-bold whitespace-nowrap">สถานะ</th>
                  <th className="py-2 px-2.5 font-bold whitespace-nowrap">รายชื่อแอดมิน / ผู้ช่วย</th>
                  <th className="py-2 px-2.5 font-bold whitespace-nowrap">ยศ (ระดับ)</th>
                  <th className="py-2 px-2.5 font-bold whitespace-nowrap text-right">วันนี้ออนไป</th>
                  <th className="py-2 px-2.5 font-bold whitespace-nowrap text-right">เมื่อวานออนไป</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#c9d6cf]">
                {filteredStaff.map((member) => {
                  const meta = ADMIN_LEVEL_INFO[member.adminLevel] || ADMIN_LEVEL_INFO[1];
                  const isSelf = member.uid === actorUid;

                  return (
                    <tr
                      key={member.uid}
                      className={`transition-colors ${
                        member.online ? 'bg-[#f4fbf7]' : 'bg-[#fbfdfb]'
                      } hover:bg-[#eaf3ee]`}
                    >
                      {/* Online Status */}
                      <td className="py-2.5 px-2.5 align-middle whitespace-nowrap">
                        {member.online ? (
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[3px] bg-[#dff1e7] border border-[#2c6b59] text-[#163b30] text-[11px] font-bold">
                            <span className="w-2 h-2 rounded-full bg-[#10b981]" />
                            ออนไลน์
                          </span>
                        ) : (
                          <div className="space-y-0.5">
                            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[3px] bg-[#ecefed] border border-[#b7c4be] text-[#56655f] text-[11px] font-bold">
                              <span className="w-2 h-2 rounded-full bg-[#94a3b8]" />
                              ออฟไลน์
                            </span>
                            {member.lastSeenAt && (
                              <div className="text-[10px] text-[#6d7c76]">
                                ล่าสุด: {formatThaiTimestamp(member.lastSeenAt)}
                              </div>
                            )}
                          </div>
                        )}
                      </td>

                      {/* Staff Name */}
                      <td className="py-2.5 px-2.5 align-middle">
                        <div className="font-bold text-[#1d2724] flex items-center gap-1.5 flex-wrap">
                          <span>{member.displayName}</span>
                          {isSelf && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#dff1e7] text-[#163b30] font-bold">
                              คุณ
                            </span>
                          )}
                        </div>
                        {member.characterName && member.characterName !== member.displayName && (
                          <div className="text-[11px] text-[#56655f] mt-0.5">
                            ตัวละคร: {member.characterName}
                          </div>
                        )}
                      </td>

                      {/* Rank Badge */}
                      <td className="py-2.5 px-2.5 align-middle whitespace-nowrap">
                        <div className="flex flex-col items-start gap-0.5">
                          <AdminRankBadge
                            level={member.adminLevel}
                            label={meta.badge}
                            showLevelTag
                            size="sm"
                          />
                          <span className="text-[10px] text-[#56655f]">{meta.name}</span>
                        </div>
                      </td>

                      {/* Today Online Duration */}
                      <td className="py-2.5 px-2.5 align-middle text-right whitespace-nowrap">
                        <span
                          className={`font-bold ${
                            member.liveTodaySeconds > 0
                              ? member.online
                                ? 'text-[#1d6e4c]'
                                : 'text-[#1d2724]'
                              : 'text-[#83918b]'
                          }`}
                        >
                          {formatStaffDurationThai(member.liveTodaySeconds)}
                        </span>
                      </td>

                      {/* Yesterday Online Duration */}
                      <td className="py-2.5 px-2.5 align-middle text-right whitespace-nowrap">
                        <span
                          className={`font-semibold ${
                            member.yesterdaySeconds > 0 ? 'text-[#394b44]' : 'text-[#83918b]'
                          }`}
                        >
                          {formatStaffDurationThai(member.yesterdaySeconds)}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="pt-1 text-[10px] text-[#6d7c76] flex flex-wrap items-center justify-between gap-2">
          <span>แสดงเฉพาะผู้ช่วยและแอดมินทั้งหมด (Lv.1–Lv.8) · เปิดดูได้ตั้งแต่ระดับ Lv.1 ขึ้นไป</span>
          <span>อัปเดตล่าสุด {new Date(lastFetchedAt).toLocaleTimeString('th-TH', { hour12: false })}</span>
        </div>
      </section>
    </div>
  );
};
