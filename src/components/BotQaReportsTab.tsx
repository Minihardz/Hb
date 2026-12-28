import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  Bug,
  CheckCircle2,
  Code2,
  FileCode2,
  Lightbulb,
  Play,
  RefreshCw,
  Scale,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import type {
  AdminLevel,
  BotQaOverview,
  BotQaReport,
  BotQaReportKind,
  BotQaSeverity,
  BotQaStatus,
} from '../types/game';
import {
  deleteBotQaReportFromFirestore,
  fetchBotQaReportsFromFirestore,
  saveBotQaReportToFirestore,
  updateBotQaReportStatusInFirestore,
} from '../firebase';
import {
  computeBotQaReportCounts,
  diffBotQaReportsToSync,
  mergeBotQaReports,
} from '../utils/botQaMerge';

interface BotQaReportsTabProps {
  adminLevel: AdminLevel;
  firebaseUser: User | null;
  getIdToken: () => Promise<string | null>;
}

const KIND_META: Record<
  BotQaReportKind,
  { label: string; bg: string; border: string; text: string }
> = {
  bug: {
    label: 'รายงานบั๊ก',
    bg: 'bg-[#fae6e4]',
    border: 'border-[#b93c32]',
    text: 'text-[#84221a]',
  },
  balance: {
    label: 'ปรับสมดุลเกม',
    bg: 'bg-[#fbf1dc]',
    border: 'border-[#b8861e]',
    text: 'text-[#6e4e08]',
  },
  feature_request: {
    label: 'ข้อเสนอเพิ่มระบบ',
    bg: 'bg-[#e1f1ea]',
    border: 'border-[#2c6b59]',
    text: 'text-[#163b30]',
  },
};

const SEVERITY_META: Record<BotQaSeverity, { label: string; cls: string }> = {
  high: { label: 'สูง', cls: 'bg-[#c2410c] text-white border-[#8c2d08]' },
  medium: { label: 'ปานกลาง', cls: 'bg-[#b45309] text-white border-[#7c3706]' },
  low: { label: 'ต่ำ', cls: 'bg-[#4b5e57] text-white border-[#2e3b36]' },
};

const STATUS_META: Record<BotQaStatus, { label: string; cls: string }> = {
  new: { label: 'รอตรวจ', cls: 'bg-[#fff7e0] text-[#7a5406] border-[#c4972b]' },
  acknowledged: { label: 'รับเรื่องแล้ว', cls: 'bg-[#e3eefb] text-[#1d4e89] border-[#5b87bd]' },
  resolved: { label: 'แก้ไขแล้ว', cls: 'bg-[#dff1e7] text-[#163b30] border-[#2c6b59]' },
  dismissed: { label: 'ปิดรายการ', cls: 'bg-[#ecefed] text-[#56655f] border-[#9eb0a7]' },
};

function formatThaiDateTime(iso: string | null | undefined): string {
  if (!iso) return 'ยังไม่เคยรัน';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'ยังไม่เคยรัน';
  return d.toLocaleString('th-TH', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export const BotQaReportsTab: React.FC<BotQaReportsTabProps> = ({
  adminLevel,
  firebaseUser,
  getIdToken,
}) => {
  const [overview, setOverview] = useState<BotQaOverview | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [runningQa, setRunningQa] = useState<boolean>(false);
  const [busyReportId, setBusyReportId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ ok: boolean; text: string } | null>(null);
  const [kindFilter, setKindFilter] = useState<'all' | BotQaReportKind>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | BotQaStatus>('all');
  const [showFilesPanel, setShowFilesPanel] = useState<boolean>(false);
  const [fileQuery, setFileQuery] = useState<string>('');

  const applyMergedReports = useCallback(
    (baseOverview: BotQaOverview, mergedReports: BotQaReport[]): BotQaOverview => {
      const counts = computeBotQaReportCounts(mergedReports);
      return {
        ...baseOverview,
        summary: {
          ...baseOverview.summary,
          ...counts,
        },
        reports: mergedReports,
      };
    },
    []
  );

  const syncBothLayers = useCallback(
    async (
      serverOverview: BotQaOverview | null,
      cloudReports: BotQaReport[],
      token: string
    ): Promise<BotQaOverview | null> => {
      const serverReports = serverOverview?.reports || [];
      const mergedReports = mergeBotQaReports(serverReports, cloudReports);

      // Push any server-only new reports or updates to Firestore permanent archive (delta-only)
      const toPushToCloud = diffBotQaReportsToSync(mergedReports, cloudReports);
      if (toPushToCloud.length > 0) {
        void Promise.allSettled(
          toPushToCloud.map((rep) => saveBotQaReportToFirestore(rep, adminLevel))
        );
      }

      // Backfill any Firestore-only historical reports or reviewed statuses to server + Cloud SQL
      const toPushToServer = diffBotQaReportsToSync(mergedReports, serverReports);
      if (toPushToServer.length > 0 && serverOverview) {
        void fetch('/api/admin/bot-qa/sync', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ reports: toPushToServer }),
        }).catch(() => {});
      }

      if (serverOverview) {
        return applyMergedReports(serverOverview, mergedReports);
      }

      if (mergedReports.length === 0) return null;
      const counts = computeBotQaReportCounts(mergedReports);
      return {
        summary: {
          ...counts,
          lastRunAt: mergedReports[0]?.createdAt || null,
          totalMonthsSimulated: mergedReports.reduce((s, r) => s + (r.monthsSimulated || 0), 0),
          totalAnomaliesFound: 0,
          codebaseVersion: '-',
          totalFilesIndexed: 0,
          dataIntegrityWarnings: [],
          qaBusy: false,
          groundedPassedCount: 0,
          groundedBlockedCount: 0,
        },
        reports: mergedReports,
        liveBots: [],
        codebaseFiles: [],
      };
    },
    [adminLevel, applyMergedReports]
  );

  const loadOverview = useCallback(async () => {
    if (!firebaseUser || adminLevel !== 8) return;
    setLoading(true);
    try {
      const token = await getIdToken();
      if (!token) return;

      const [serverRes, cloudRes] = await Promise.allSettled([
        fetch('/api/admin/bot-qa/reports', {
          headers: { Authorization: `Bearer ${token}` },
        }).then(async (res) => {
          const data = (await res.json()) as BotQaOverview & { error?: string };
          if (!res.ok) throw new Error(data.error || 'โหลดข้อมูลรายงาน QA ไม่สำเร็จ');
          return data;
        }),
        fetchBotQaReportsFromFirestore(adminLevel),
      ]);

      const serverOverview = serverRes.status === 'fulfilled' ? serverRes.value : null;
      const cloudReports = cloudRes.status === 'fulfilled' ? cloudRes.value : [];

      if (!serverOverview && cloudReports.length === 0) {
        const msg =
          serverRes.status === 'rejected' && serverRes.reason instanceof Error
            ? serverRes.reason.message
            : 'โหลดข้อมูลรายงาน QA ไม่สำเร็จ';
        setBanner({ ok: false, text: msg });
        return;
      }

      const mergedOverview = await syncBothLayers(serverOverview, cloudReports, token);
      if (mergedOverview) {
        setOverview(mergedOverview);
      }
    } catch {
      setBanner({ ok: false, text: 'เชื่อมต่อเซิร์ฟเวอร์เพื่อดึงรายงาน QA ไม่สำเร็จ' });
    } finally {
      setLoading(false);
    }
  }, [adminLevel, firebaseUser, getIdToken, syncBothLayers]);

  useEffect(() => {
    if (adminLevel === 8) {
      void loadOverview();
    }
  }, [adminLevel, loadOverview]);

  const handleRunQaNow = async () => {
    if (!firebaseUser || adminLevel !== 8 || runningQa) return;
    setRunningQa(true);
    setBanner(null);
    try {
      const token = await getIdToken();
      if (!token) return;
      const res = await fetch('/api/admin/bot-qa/run', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ monthsPerBot: 18 }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        addedCount?: number;
        error?: string;
        overview?: BotQaOverview;
        runSummary?: {
          botsTested: number;
          monthsSimulated: number;
          filesInspected: number;
          newReports: number;
        };
      };
      if (!res.ok) {
        setBanner({ ok: false, text: data.error || 'สั่งบอททดลองเล่นไม่สำเร็จ' });
        return;
      }
      if (data.overview) {
        let cloudReports: BotQaReport[] = overview?.reports || [];
        try {
          cloudReports = await fetchBotQaReportsFromFirestore(adminLevel);
        } catch {
          // Keep existing in-memory archive if Firestore read hiccups
        }
        const mergedOverview = await syncBothLayers(data.overview, cloudReports, token);
        if (mergedOverview) {
          setOverview(mergedOverview);
        }
      } else {
        await loadOverview();
      }
      const s = data.runSummary;
      setBanner({
        ok: true,
        text: s
          ? `บอท ${s.botsTested} ตัวทดลองเล่นจริงรวม ${s.monthsSimulated} เดือน และตรวจโค้ด ${s.filesInspected} ไฟล์เรียบร้อย (เพิ่มรายงานใหม่ ${data.addedCount ?? 0} รายการ · บันทึกถาวรแล้ว)`
          : `รัน QA บอทเสร็จสิ้น (เพิ่มรายงานใหม่ ${data.addedCount ?? 0} รายการ · บันทึกถาวรแล้ว)`,
      });
    } catch {
      setBanner({ ok: false, text: 'เกิดข้อผิดพลาดระหว่างสั่งบอททดลองเล่น' });
    } finally {
      setRunningQa(false);
    }
  };

  const handleUpdateStatus = async (reportId: string, status: BotQaStatus) => {
    if (!firebaseUser || adminLevel !== 8) return;
    const targetReport = overview?.reports.find((r) => r.id === reportId);
    if (!targetReport) return;

    setBusyReportId(reportId);
    setConfirmDeleteId(null);
    try {
      const token = await getIdToken();
      if (!token) return;

      const [cloudOutcome, serverOutcome] = await Promise.allSettled([
        updateBotQaReportStatusInFirestore(targetReport, status, adminLevel),
        fetch(`/api/admin/bot-qa/reports/${encodeURIComponent(reportId)}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ status, report: targetReport }),
        }).then(async (res) => {
          const data = (await res.json()) as { ok?: boolean; report?: BotQaReport; error?: string };
          if (!res.ok || !data.report) {
            throw new Error(data.error || 'อัปเดตสถานะรายงานไม่สำเร็จ');
          }
          return data.report;
        }),
      ]);

      const cloudOk = cloudOutcome.status === 'fulfilled' && cloudOutcome.value;
      const serverReport = serverOutcome.status === 'fulfilled' ? serverOutcome.value : null;

      if (!cloudOk && !serverReport) {
        const errMsg =
          serverOutcome.status === 'rejected' && serverOutcome.reason instanceof Error
            ? serverOutcome.reason.message
            : 'อัปเดตสถานะรายงานไม่สำเร็จ';
        setBanner({ ok: false, text: errMsg });
        return;
      }

      const nextReport: BotQaReport = serverReport || {
        ...targetReport,
        status,
        updatedAt: new Date().toISOString(),
      };

      setOverview((prev) => {
        if (!prev) return prev;
        const nextList = prev.reports.map((r) => (r.id === reportId ? nextReport : r));
        return applyMergedReports(prev, nextList);
      });
      setBanner({
        ok: true,
        text: `อัปเดตสถานะเป็น "${STATUS_META[status].label}" และบันทึกถาวรแล้ว`,
      });
    } catch {
      setBanner({ ok: false, text: 'เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ' });
    } finally {
      setBusyReportId(null);
    }
  };

  const handleDeleteReport = async (reportId: string) => {
    if (!firebaseUser || adminLevel !== 8) return;
    setBusyReportId(reportId);
    setConfirmDeleteId(null);
    try {
      const token = await getIdToken();
      if (!token) return;

      const [cloudOutcome, serverOutcome] = await Promise.allSettled([
        deleteBotQaReportFromFirestore(reportId, adminLevel),
        fetch(`/api/admin/bot-qa/reports/${encodeURIComponent(reportId)}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        }).then(async (res) => {
          if (res.status === 404) return true; // already absent on server
          const data = (await res.json()) as { ok?: boolean; error?: string };
          if (!res.ok) throw new Error(data.error || 'ลบรายงานไม่สำเร็จ');
          return true;
        }),
      ]);

      const cloudOk = cloudOutcome.status === 'fulfilled' && cloudOutcome.value;
      const serverOk = serverOutcome.status === 'fulfilled' && serverOutcome.value;

      if (!cloudOk && !serverOk) {
        setBanner({ ok: false, text: 'ลบรายงานไม่สำเร็จ' });
        return;
      }

      setOverview((prev) => {
        if (!prev) return prev;
        const nextList = prev.reports.filter((r) => r.id !== reportId);
        return applyMergedReports(prev, nextList);
      });
      setBanner({ ok: true, text: 'ลบรายงาน QA ออกจากฐานข้อมูลถาวรแล้ว' });
    } catch {
      setBanner({ ok: false, text: 'เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ' });
    } finally {
      setBusyReportId(null);
    }
  };

  const filteredReports = useMemo(() => {
    const list = overview?.reports || [];
    return list.filter((r) => {
      if (kindFilter !== 'all' && r.kind !== kindFilter) return false;
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      return true;
    });
  }, [overview, kindFilter, statusFilter]);

  const filteredFiles = useMemo(() => {
    const files = overview?.codebaseFiles || [];
    const q = fileQuery.trim().toLowerCase();
    if (!q) return files;
    return files.filter(
      (f) => f.relPath.toLowerCase().includes(q) || f.category.toLowerCase().includes(q)
    );
  }, [overview, fileQuery]);

  const summary = overview?.summary;

  if (adminLevel !== 8) return null;

  return (
    <div className="space-y-4">
      {/* Top Action Header */}
      <section className="wox-pixel-card p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-[#1d2724] flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#3d255e] shrink-0" />
              <span>ศูนย์ทดสอบเกมอัตโนมัติ & รายงานบั๊กจากบอทผู้เล่น (เฉพาะ Lv.8 ลับ)</span>
            </h3>
            <p className="text-[11px] text-[#56655f] mt-0.5">
              บอททุกตัวเข้าถึงไฟล์เกมแบบอ่านอย่างเดียว พูดเฉพาะสิ่งที่มีจริงในรหัสของตน และเล่นเอนจินเกมจริงเพื่อตรวจจับบั๊กและเสนอจุดพัฒนา
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <button
              type="button"
              onClick={() => void loadOverview()}
              disabled={loading}
              className="wox-btn min-h-[36px] px-3 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>รีเฟรช</span>
            </button>
            <button
              type="button"
              data-testid="run-bot-qa-btn"
              onClick={() => void handleRunQaNow()}
              disabled={runningQa || Boolean(summary?.qaBusy)}
              className="wox-btn-primary min-h-[36px] px-3.5 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Play className="w-3.5 h-3.5" />
              <span>
                {runningQa || summary?.qaBusy
                  ? 'บอทกำลังทดลองเล่น & สแกนไฟล์...'
                  : 'ให้บอททดลองเล่น & สแกนไฟล์เกมทันที'}
              </span>
            </button>
          </div>
        </div>

        {banner && (
          <div
            className={`px-3 py-2 rounded-[3px] border-2 text-xs font-semibold ${
              banner.ok
                ? 'bg-[#dff1e7] border-[#2c6b59] text-[#163b30]'
                : 'bg-[#f8e4e1] border-[#a8352a] text-[#742018]'
            }`}
          >
            {banner.text}
          </div>
        )}

        {/* KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <div className="p-2.5 rounded-[3px] bg-[#fbfdfb] border-2 border-[#c9d6cf]">
            <div className="text-[10px] font-bold text-[#56655f]">ไฟล์เกมที่บอทอ่านได้</div>
            <div className="text-base font-num font-bold text-[#1d2724] mt-0.5">
              {summary?.totalFilesIndexed ?? 0} ไฟล์
            </div>
            <div className="text-[10px] text-[#2c6b59] font-semibold">
              เวอร์ชันเกม v{summary?.codebaseVersion || '-'}
            </div>
          </div>

          <div className="p-2.5 rounded-[3px] bg-[#fbfdfb] border-2 border-[#c9d6cf]">
            <div className="text-[10px] font-bold text-[#56655f]">เดือนที่บอททดลองเล่นจริง</div>
            <div className="text-base font-num font-bold text-[#2c6b59] mt-0.5">
              {summary?.totalMonthsSimulated ?? 0} เดือน
            </div>
            <div className="text-[10px] text-[#56655f]">
              ล่าสุด: {formatThaiDateTime(summary?.lastRunAt)}
            </div>
          </div>

          <div className="p-2.5 rounded-[3px] bg-[#fbfdfb] border-2 border-[#c9d6cf]">
            <div className="text-[10px] font-bold text-[#56655f]">ตรวจความตรงข้อมูลแชท</div>
            <div className="text-base font-num font-bold text-[#163b30] mt-0.5">
              ผ่าน {summary?.groundedPassedCount ?? 0}
            </div>
            <div className="text-[10px] text-[#84221a]">
              คัดกรองออก {summary?.groundedBlockedCount ?? 0} ข้อความ
            </div>
          </div>

          <div className="p-2.5 rounded-[3px] bg-[#fbfdfb] border-2 border-[#c9d6cf]">
            <div className="text-[10px] font-bold text-[#56655f]">รายการรายงานทั้งหมด</div>
            <div className="text-base font-num font-bold text-[#1d2724] mt-0.5">
              {summary?.totalReports ?? 0} รายการ
            </div>
            <div className="text-[10px] text-[#56655f]">
              บั๊ก {summary?.bugCount ?? 0} · สมดุล {summary?.balanceCount ?? 0} · ฟีเจอร์{' '}
              {summary?.featureCount ?? 0}
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* LEFT: QA Reports List */}
        <div className="lg:col-span-8 space-y-3">
          <section className="wox-pixel-card p-3 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#c9d6cf]">
              <div className="flex items-center gap-1.5 flex-wrap">
                {(['all', 'bug', 'balance', 'feature_request'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setKindFilter(cat)}
                    className={`px-2.5 py-1 text-[11px] font-bold rounded-[3px] border-2 cursor-pointer transition-colors ${
                      kindFilter === cat
                        ? 'bg-[#2c6b59] text-[#f6f9f6] border-[#163b30]'
                        : 'bg-[#fbfdfb] text-[#1d2724] border-[#c9d6cf] hover:border-[#2c6b59]'
                    }`}
                  >
                    {cat === 'all'
                      ? 'ทั้งหมด'
                      : cat === 'bug'
                        ? 'รายงานบั๊ก'
                        : cat === 'balance'
                          ? 'สมดุลเกม'
                          : 'ข้อเสนอเพิ่มระบบ'}
                  </button>
                ))}
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | BotQaStatus)}
                aria-label="กรองตามสถานะรายงาน"
                className="h-8 px-2 rounded-[3px] bg-[#fbfdfb] border-2 border-[#8ea398] text-[11px] font-bold text-[#1d2724]"
              >
                <option value="all">ทุกสถานะ</option>
                <option value="new">รอตรวจ</option>
                <option value="acknowledged">รับเรื่องแล้ว</option>
                <option value="resolved">แก้ไขแล้ว</option>
                <option value="dismissed">ปิดรายการ</option>
              </select>
            </div>

            {loading && !overview ? (
              <div className="py-10 text-center text-xs text-[#56655f]">
                กำลังโหลดรายงาน QA จากบอท...
              </div>
            ) : filteredReports.length === 0 ? (
              <div className="py-10 text-center space-y-2">
                <div className="text-xs font-bold text-[#1d2724]">
                  ยังไม่มีรายงานในตัวกรองนี้
                </div>
                <p className="text-[11px] text-[#56655f]">
                  บอทจะทดลองเล่นและรายงานอัตโนมัติ หรือกดปุ่ม "ให้บอททดลองเล่น & สแกนไฟล์เกมทันที" ด้านบนได้เลย
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredReports.map((report) => {
                  const kindMeta = KIND_META[report.kind] || KIND_META.feature_request;
                  const sevMeta = SEVERITY_META[report.severity] || SEVERITY_META.medium;
                  const stMeta = STATUS_META[report.status] || STATUS_META.new;
                  const isBusy = busyReportId === report.id;
                  return (
                    <article
                      key={report.id}
                      className="p-3 rounded-[3px] bg-[#fbfdfb] border-2 border-[#c9d6cf] space-y-2"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className={`px-2 py-0.5 text-[10px] font-bold rounded-[2px] border inline-flex items-center gap-1 ${kindMeta.bg} ${kindMeta.border} ${kindMeta.text}`}
                          >
                            {report.kind === 'bug' ? (
                              <Bug className="w-3 h-3" />
                            ) : report.kind === 'balance' ? (
                              <Scale className="w-3 h-3" />
                            ) : (
                              <Lightbulb className="w-3 h-3" />
                            )}
                            {kindMeta.label}
                          </span>
                          <span
                            className={`px-1.5 py-0.5 text-[10px] font-bold rounded-[2px] border ${sevMeta.cls}`}
                          >
                            {sevMeta.label}
                          </span>
                          <span
                            className={`px-1.5 py-0.5 text-[10px] font-bold rounded-[2px] border ${stMeta.cls}`}
                          >
                            {stMeta.label}
                          </span>
                        </div>
                        <span className="text-[10px] text-[#56655f]">
                          {formatThaiDateTime(report.createdAt)}
                        </span>
                      </div>

                      <h4 className="text-xs font-bold text-[#1d2724] leading-snug">
                        {report.title}
                      </h4>

                      <p className="text-[11px] text-[#2c3b35] leading-relaxed">
                        {report.summary}
                      </p>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                        <div className="p-2 rounded-[3px] bg-[#f4f8f5] border border-[#d6e2db]">
                          <div className="text-[10px] font-bold text-[#56655f] mb-0.5">
                            หลักฐานจากการเล่น / ตรวจไฟล์
                          </div>
                          <div className="text-[#1d2724] break-words">{report.evidence}</div>
                        </div>
                        <div className="p-2 rounded-[3px] bg-[#eef7f2] border border-[#c4ddd0]">
                          <div className="text-[10px] font-bold text-[#163b30] mb-0.5">
                            แนวทางแก้ไข / พัฒนาที่บอทเสนอ
                          </div>
                          <div className="text-[#163b30] break-words">{report.suggestedFix}</div>
                        </div>
                      </div>

                      {report.relatedFiles.length > 0 && (
                        <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                          <FileCode2 className="w-3.5 h-3.5 text-[#56655f] shrink-0" />
                          {report.relatedFiles.map((file) => (
                            <span
                              key={file}
                              className="px-1.5 py-0.5 rounded-[2px] bg-[#edf3ef] border border-[#c9d6cf] font-mono text-[10px] text-[#244339]"
                            >
                              {file}
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="pt-2 border-t border-[#dfe8e2] flex flex-wrap items-center justify-between gap-2 text-[10px] text-[#56655f]">
                        <div>
                          ผู้รายงาน: <strong className="text-[#1d2724]">{report.reporterName}</strong> (
                          {report.reporterRealm}) · ทดลองเล่น {report.monthsSimulated} เดือน
                        </div>

                        {adminLevel === 8 && (
                          <div className="flex items-center gap-1 flex-wrap">
                            {(['new', 'acknowledged', 'resolved', 'dismissed'] as const).map(
                              (st) => (
                                <button
                                  key={st}
                                  type="button"
                                  disabled={isBusy || report.status === st}
                                  onClick={() => void handleUpdateStatus(report.id, st)}
                                  className={`px-2 py-0.5 rounded-[2px] border text-[10px] font-bold cursor-pointer disabled:opacity-40 ${
                                    report.status === st
                                      ? 'bg-[#2c6b59] text-white border-[#163b30]'
                                      : 'bg-white text-[#1d2724] border-[#b7c7be] hover:border-[#2c6b59]'
                                  }`}
                                >
                                  {STATUS_META[st].label}
                                </button>
                              )
                            )}
                            {confirmDeleteId === report.id ? (
                              <span className="inline-flex items-center gap-1 ml-0.5">
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => void handleDeleteReport(report.id)}
                                  className="px-2 py-0.5 rounded-[2px] border border-[#8f2920] bg-[#a8352a] text-white text-[10px] font-bold cursor-pointer disabled:opacity-40"
                                >
                                  ยืนยันลบ
                                </button>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="px-1.5 py-0.5 rounded-[2px] border border-[#b7c7be] bg-white text-[#56655f] text-[10px] font-bold cursor-pointer"
                                >
                                  ยกเลิก
                                </button>
                              </span>
                            ) : (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => setConfirmDeleteId(report.id)}
                                title="ลบรายงานนี้"
                                aria-label={`ลบรายงาน ${report.title}`}
                                className="p-1 rounded-[2px] border border-[#d6a39e] bg-[#fdf2f1] text-[#8f2920] hover:bg-[#fae2df] cursor-pointer disabled:opacity-40"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* RIGHT: Live Playing Bots + Indexed Codebase Files */}
        <div className="lg:col-span-4 space-y-3">
          <section className="wox-pixel-card p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[#c9d6cf]">
              <h4 className="text-xs font-bold text-[#1d2724] flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#2c6b59]" />
                <span>บอทที่กำลังเล่นเกมจริง ({overview?.liveBots.length ?? 0})</span>
              </h4>
              <span className="text-[10px] text-[#56655f]">เอนจินจริง</span>
            </div>

            <div className="max-h-80 overflow-y-auto custom-scrollbar space-y-2 pr-0.5">
              {(overview?.liveBots || []).map((bot) => (
                <div
                  key={bot.uid}
                  className="p-2 rounded-[3px] bg-[#fbfdfb] border border-[#c9d6cf] space-y-1 text-[11px]"
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="font-bold text-[#1d2724] truncate">{bot.characterName}</span>
                    <span
                      className={`text-[10px] font-bold shrink-0 ${
                        bot.online ? 'text-[#2c6b59]' : 'text-[#7c8c85]'
                      }`}
                    >
                      {bot.online ? 'กำลังเล่น' : 'พัก'} · {bot.monthsPlayedByBot} ด.
                    </span>
                  </div>
                  <div className="text-[10px] text-[#2c6b59] font-semibold truncate">
                    {bot.realmName} · {bot.locationName} · อายุ {bot.ageYears} ปี
                  </div>
                  <div className="text-[10px] text-[#56655f] flex items-center justify-between gap-2">
                    <span>
                      เงิน {bot.silver.toLocaleString()} · หิน {bot.spiritStones.toLocaleString()}
                    </span>
                    <span>
                      ของ {bot.inventoryCount} · วิชา {bot.techniqueCount}
                    </span>
                  </div>
                  <div className="text-[10px] text-[#3a4b44] bg-[#f3f7f4] px-1.5 py-1 rounded-[2px] truncate">
                    ล่าสุด: {bot.lastPlayAction}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="wox-pixel-card p-3 space-y-2">
            <button
              type="button"
              onClick={() => setShowFilesPanel((v) => !v)}
              className="w-full flex items-center justify-between text-xs font-bold text-[#1d2724] cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5">
                <Code2 className="w-3.5 h-3.5 text-[#2c6b59]" />
                <span>สิทธิ์อ่านไฟล์เกมของบอท ({overview?.codebaseFiles.length ?? 0} ไฟล์)</span>
              </span>
              <span className="text-[10px] text-[#2c6b59]">
                {showFilesPanel ? 'ซ่อน' : 'ดูรายชื่อไฟล์'}
              </span>
            </button>

            {showFilesPanel && (
              <div className="space-y-2 pt-1.5 border-t border-[#c9d6cf]">
                <input
                  type="text"
                  value={fileQuery}
                  onChange={(e) => setFileQuery(e.target.value)}
                  placeholder="กรองชื่อไฟล์ เช่น engine, lore, server..."
                  className="w-full h-8 px-2.5 rounded-[3px] bg-[#fbfdfb] border border-[#8ea398] text-[11px] text-[#1d2724]"
                />
                <div className="max-h-56 overflow-y-auto custom-scrollbar space-y-1 pr-0.5">
                  {filteredFiles.map((f) => (
                    <div
                      key={f.relPath}
                      className="flex items-center justify-between gap-2 px-2 py-1 rounded-[2px] bg-[#f6f9f6] border border-[#dce6e0] text-[10px]"
                    >
                      <span className="font-mono text-[#1d2724] truncate">{f.relPath}</span>
                      <span className="text-[#56655f] shrink-0 font-num">{f.lines} บรรทัด</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
