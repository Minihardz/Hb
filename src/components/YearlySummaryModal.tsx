import React, { useState } from 'react';
import {
  AlertTriangle,
  Award,
  BookOpen,
  Calendar,
  Compass,
  FastForward,
  Heart,
  Pause,
  Play,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { RARITY_LABELS } from '../data/lore';
import type { Rarity } from '../types/game';
import type { YearlyChronicleTag, YearlySummaryReport } from '../utils/hudHelpers';

interface YearlySummaryModalProps {
  summary: YearlySummaryReport;
  autoPopupEnabled: boolean;
  onToggleAutoPopup: (enabled: boolean) => void;
  onContinue: () => void;
  onPauseAndInspect: () => void;
  onJumpToCultivation?: () => void;
}

const RARITY_COLOR: Record<Rarity, string> = {
  common: 'text-[#56655f]',
  uncommon: 'text-[#1E5B45]',
  rare: 'text-[#2B598A]',
  legendary: 'text-[#A66A14]',
};

const CHRONICLE_TAG_META: Record<
  YearlyChronicleTag,
  { label: string; badgeClass: string }
> = {
  breakthrough: {
    label: 'ทะลวงขั้น',
    badgeClass: 'bg-[#fef6dc] text-[#8a5a08] border-[#d8b454]',
  },
  promotion: {
    label: 'ยศ/ราชสำนัก',
    badgeClass: 'bg-[#f4eefb] text-[#532e85] border-[#bba3dc]',
  },
  travel: {
    label: 'เดินทาง',
    badgeClass: 'bg-[#e8f4ee] text-[#1e5b45] border-[#96c5b0]',
  },
  npc: {
    label: 'ผู้คน/NPC',
    badgeClass: 'bg-[#eaf2fa] text-[#245382] border-[#9ec1e3]',
  },
  rare: {
    label: 'เหตุการณ์เด่น',
    badgeClass: 'bg-[#fdf0ea] text-[#9b3f1d] border-[#e2a78e]',
  },
  life: {
    label: 'ชีวิตประจำปี',
    badgeClass: 'bg-[#eff3f0] text-[#4b5b54] border-[#c9d6cf]',
  },
};

function formatSignedDelta(value: number, suffix = ''): string {
  if (value === 0) return '';
  return `${value > 0 ? '+' : ''}${value.toLocaleString()}${suffix}`;
}

export const YearlySummaryModal: React.FC<YearlySummaryModalProps> = ({
  summary,
  autoPopupEnabled,
  onToggleAutoPopup,
  onContinue,
  onPauseAndInspect,
  onJumpToCultivation,
}) => {
  const [viewMode, setViewMode] = useState<'overview' | 'chronicle'>('overview');
  const { snapshot, deltas, warnings, majorEvents, chronicle } = summary;
  const qiProgress = snapshot.qiProgress;
  const isBreakthroughReady =
    snapshot.cultivationUnlocked && qiProgress.isReadyToBreakthrough;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`สรุปผลประจำปี อายุ ${summary.completedYear} ปี`}
      data-testid="yearly-summary-modal"
    >
      <div className="wox-modal-shell wox-modal-animate w-full sm:max-w-lg max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 py-3 bg-[#18382e] text-[#f6f9f6] border-b-2 border-[#e2b45a]/65 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] text-[#a7d5c3] font-semibold">
              <Calendar className="w-3.5 h-3.5 text-[#e2b45a] shrink-0" />
              <span>รายงานสรุปผล & พงศาวดารประจำปี</span>
              {(summary.speed === 2 || summary.speed === 5) && (
                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-[2px] bg-[#2c6b59] border border-[#e2b45a]/45 text-[#f7eccd] font-num text-[10px]">
                  <FastForward className="w-2.5 h-2.5" />
                  {summary.speed}x
                </span>
              )}
            </div>
            <h3 className="text-sm sm:text-base font-bold font-num truncate mt-0.5">
              สิ้นปีอายุ {summary.completedYear} ปี → ก้าวสู่อายุ {summary.newAgeYears} ปี
            </h3>
          </div>
          <button
            type="button"
            onClick={onContinue}
            aria-label="ปิดสรุปผลประจำปี"
            className="min-h-[34px] min-w-[34px] rounded-[3px] bg-white/10 hover:bg-white/20 text-[#f6f9f6] flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Sub-view switcher: Overview vs Detailed Annual Chronicle */}
        <div className="px-4 pt-2.5 pb-2 bg-[#e9efea] border-b border-[#c4d3cb] flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setViewMode('overview')}
            className={`flex-1 min-h-[34px] px-2.5 rounded-[3px] border-2 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
              viewMode === 'overview'
                ? 'bg-[#2c6b59] text-white border-[#163b30]'
                : 'bg-[#fbfdfb] text-[#2f3d37] border-[#c4d3cb] hover:bg-[#edf4ef]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>ภาพรวมประจำปี</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('chronicle')}
            data-testid="yearly-chronicle-tab"
            className={`flex-1 min-h-[34px] px-2.5 rounded-[3px] border-2 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
              viewMode === 'chronicle'
                ? 'bg-[#2c6b59] text-white border-[#163b30]'
                : 'bg-white text-[#2f3d37] border-[#c9d6cf] hover:bg-[#f2f6f3]'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>ประวัติการเดินทาง ({chronicle.timeline.length})</span>
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-3.5">
          {viewMode === 'overview' ? (
            <>
              {/* Critical / Ready Warnings */}
              {warnings.length > 0 && (
                <div className="space-y-2">
                  {warnings.map((w, idx) => (
                    <div
                      key={idx}
                      className={`p-2.5 rounded-[4px] border-2 text-xs font-semibold flex items-start gap-2 ${
                        w.severity === 'critical'
                          ? 'bg-[#fae6e4] border-[#a8352a] text-[#7a1e16]'
                          : w.severity === 'ready'
                            ? 'bg-[#fef6dc] border-[#b8861e] text-[#6d4b06]'
                            : 'bg-[#fff7ed] border-[#c26d1f] text-[#7c3d0c]'
                      }`}
                    >
                      {w.severity === 'ready' ? (
                        <Sparkles className="w-4 h-4 shrink-0 mt-0.5 text-[#b8861e]" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                      )}
                      <span className="leading-snug">{w.text}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Compact 4-Metric Snapshot */}
              <div className="grid grid-cols-2 gap-2">
                <div className="p-2.5 rounded-[4px] bg-white border-2 border-[#c9d6cf]">
                  <div className="text-[10px] font-bold text-[#56655f] flex items-center gap-1">
                    <Heart className="w-3 h-3 text-[#a8352a]" />
                    สุขภาพปัจจุบัน
                  </div>
                  <div className="text-sm font-bold font-num text-[#1d2724] mt-0.5 flex items-baseline gap-1.5">
                    <span>
                      {snapshot.health}/{snapshot.maxHealth}
                    </span>
                    {deltas.health !== 0 && (
                      <span
                        className={`text-[10px] font-semibold ${
                          deltas.health > 0 ? 'text-[#2c6b59]' : 'text-[#a8352a]'
                        }`}
                      >
                        ({formatSignedDelta(deltas.health)})
                      </span>
                    )}
                  </div>
                </div>

                <div className="p-2.5 rounded-[4px] bg-white border-2 border-[#c9d6cf]">
                  <div className="text-[10px] font-bold text-[#56655f]">
                    {snapshot.cultivationUnlocked ? 'พลังปราณ & ขอบเขต' : 'ระดับชีวิตปัจจุบัน'}
                  </div>
                  <div className="text-xs font-bold text-[#1d2724] truncate mt-0.5">
                    {snapshot.realmName}
                    {deltas.realmAdvanced && (
                      <span className="ml-1 text-[10px] text-[#2c6b59]">(เลื่อนขั้น!)</span>
                    )}
                  </div>
                  {snapshot.cultivationUnlocked && (
                    <div
                      className={`text-[11px] font-num font-semibold mt-0.5 ${
                        qiProgress.isOverCap ? 'text-[#8a5a08]' : 'text-[#2c6b59]'
                      }`}
                    >
                      {snapshot.qi.toLocaleString()}/{snapshot.qiRequired.toLocaleString()} ({qiProgress.rawPct}%)
                      {deltas.qi !== 0 && ` · ${formatSignedDelta(deltas.qi)}`}
                    </div>
                  )}
                </div>

                <div className="p-2.5 rounded-[4px] bg-white border-2 border-[#c9d6cf]">
                  <div className="text-[10px] font-bold text-[#56655f]">ทรัพย์สิน (ตำลึง / หินวิญญาณ)</div>
                  <div className="text-xs font-num font-bold text-[#1d2724] mt-0.5">
                    {snapshot.silver.toLocaleString()} ตำลึง
                    {deltas.silver !== 0 && (
                      <span
                        className={`ml-1 text-[10px] ${
                          deltas.silver > 0 ? 'text-[#2c6b59]' : 'text-[#a8352a]'
                        }`}
                      >
                        ({formatSignedDelta(deltas.silver)})
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] font-num text-[#1e5b45] font-semibold">
                    {snapshot.spiritStones.toLocaleString()} หินวิญญาณ
                    {deltas.spiritStones !== 0 && ` (${formatSignedDelta(deltas.spiritStones)})`}
                  </div>
                </div>

                <div className="p-2.5 rounded-[4px] bg-white border-2 border-[#c9d6cf]">
                  <div className="text-[10px] font-bold text-[#56655f]">ชื่อเสียง & บันทึกปีนี้</div>
                  <div className="text-xs font-num font-bold text-[#9B6318] mt-0.5">
                    ชื่อเสียง {snapshot.fame.toLocaleString()}
                    {deltas.fame !== 0 && ` (${formatSignedDelta(deltas.fame)})`}
                  </div>
                  <div className="text-[11px] text-[#56655f] font-num">
                    บันทึกทั้งหมด {summary.totalEvents} เหตุการณ์
                  </div>
                </div>
              </div>

              {/* Major Events List */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-bold text-[#1d2724]">
                  <span>เหตุการณ์เด่นในรอบปี (อายุ {summary.completedYear} ปี)</span>
                  <span className="text-[10px] font-normal text-[#56655f]">
                    แสดง {majorEvents.length} จาก {summary.totalEvents} รายการ
                  </span>
                </div>

                {majorEvents.length === 0 ? (
                  <div className="p-3 rounded-[4px] bg-white border border-[#c9d6cf] text-center text-xs text-[#56655f]">
                    ปีนี้ผ่านไปอย่างสงบราบรื่น ไม่มีเหตุการณ์วิกฤตเกิดขึ้น
                  </div>
                ) : (
                  <div className="rounded-[4px] bg-white border-2 border-[#c9d6cf] divide-y divide-[#e6ede8]">
                    {majorEvents.map((ev, idx) => (
                      <div key={`${ev.id}_${idx}`} className="p-2.5 space-y-0.5">
                        <div className="flex items-center gap-1.5 text-[10px]">
                          <span className="font-num font-bold text-[#56655f]">ด.{ev.month}</span>
                          <span className={`font-bold ${RARITY_COLOR[ev.rarity]}`}>
                            [{RARITY_LABELS[ev.rarity]}]
                          </span>
                          <span className="text-[#56655f] truncate">{ev.category}</span>
                        </div>
                        <div className="text-xs font-bold text-[#1d2724]">{ev.title}</div>
                        <p className="text-[11px] text-[#3d4641] leading-snug line-clamp-2">
                          {ev.text}
                        </p>
                        {ev.deltaSummary && ev.deltaSummary.length > 0 && (
                          <div className="text-[10px] font-num font-semibold text-[#1e5b45]">
                            {ev.deltaSummary.join(' · ')}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : (
            /* Detailed Annual Chronicle View */
            <div className="space-y-3" data-testid="yearly-chronicle-content">
              {/* Highlight Digest Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div className="p-2.5 rounded-[4px] bg-white border-2 border-[#c9d6cf]">
                  <div className="text-[10px] font-bold text-[#1e5b45] flex items-center gap-1">
                    <Compass className="w-3 h-3" />
                    สถานที่ที่จารึก ({chronicle.locationsVisited.length})
                  </div>
                  <div className="text-[11px] text-[#1d2724] mt-1 leading-snug">
                    {chronicle.locationsVisited.length > 0
                      ? chronicle.locationsVisited.join(' · ')
                      : 'พำนักอยู่ในถิ่นฐานเดิมตลอดปี'}
                  </div>
                </div>

                <div className="p-2.5 rounded-[4px] bg-white border-2 border-[#c9d6cf]">
                  <div className="text-[10px] font-bold text-[#532e85] flex items-center gap-1">
                    <Award className="w-3 h-3" />
                    การเลื่อนขั้น & ยศ ({chronicle.promotions.length})
                  </div>
                  <div className="text-[11px] text-[#1d2724] mt-1 leading-snug">
                    {chronicle.promotions.length > 0
                      ? chronicle.promotions.slice(0, 2).join(' · ')
                      : 'สั่งสมบารมีและพื้นฐานต่อเนื่อง'}
                  </div>
                </div>

                <div className="p-2.5 rounded-[4px] bg-white border-2 border-[#c9d6cf]">
                  <div className="text-[10px] font-bold text-[#245382] flex items-center gap-1">
                    <Users className="w-3 h-3" />
                    การพบปะผู้คน ({chronicle.npcEncounters.length})
                  </div>
                  <div className="text-[11px] text-[#1d2724] mt-1 leading-snug">
                    {chronicle.npcEncounters.length > 0
                      ? chronicle.npcEncounters.slice(0, 2).join(' · ')
                      : 'เน้นฝึกฝนและจัดการกิจส่วนตัว'}
                  </div>
                </div>
              </div>

              {/* Chronological Timeline */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-bold text-[#1d2724]">
                  <span>ไทม์ไลน์ประวัติการเดินทางและเหตุการณ์ (เดือน 1–12)</span>
                  <span className="text-[10px] font-normal text-[#56655f]">
                    {chronicle.timeline.length} รายการ
                  </span>
                </div>

                {chronicle.timeline.length === 0 ? (
                  <div className="p-4 rounded-[4px] bg-white border-2 border-[#c9d6cf] text-center text-xs text-[#56655f]">
                    ยังไม่มีบันทึกเหตุการณ์ละเอียดสำหรับปีอายุ {summary.completedYear} ปี
                  </div>
                ) : (
                  <div className="rounded-[4px] bg-white border-2 border-[#c9d6cf] p-3 space-y-2.5">
                    {chronicle.timeline.map((entry, idx) => {
                      const tagMeta = CHRONICLE_TAG_META[entry.tag];
                      return (
                        <div
                          key={`${entry.id}_${idx}`}
                          className="relative pl-4 border-l-2 border-[#a7c2b5] pb-2 last:pb-0"
                        >
                          <span className="absolute -left-[5px] top-1 w-2 h-2 rounded-full bg-[#2c6b59]" />
                          <div className="flex items-center flex-wrap gap-1.5 text-[10px]">
                            <span className="font-num font-bold text-[#1d2724]">
                              เดือน {entry.month}
                            </span>
                            <span
                              className={`px-1.5 py-0.5 rounded-[2px] border font-bold ${tagMeta.badgeClass}`}
                            >
                              {tagMeta.label}
                            </span>
                            <span className={`font-bold ${RARITY_COLOR[entry.rarity]}`}>
                              [{RARITY_LABELS[entry.rarity]}]
                            </span>
                          </div>
                          <div className="text-xs font-bold text-[#1d2724] mt-0.5">
                            {entry.title}
                          </div>
                          <p className="text-[11px] text-[#3d4641] leading-snug mt-0.5">
                            {entry.text}
                          </p>
                          {entry.deltaSummary && entry.deltaSummary.length > 0 && (
                            <div className="text-[10px] font-num font-semibold text-[#1e5b45] mt-0.5">
                              {entry.deltaSummary.join(' · ')}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer Controls */}
        <div className="px-4 py-3 bg-[#ecf2ee] border-t-2 border-[#c9d6cf] space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onContinue}
              className="wox-btn-primary flex-1 min-h-[40px] px-3 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              <span>
                {summary.speed > 0 ? `ดำเนินการต่อ (${summary.speed}x)` : 'รับทราบและปิด'}
              </span>
            </button>

            {summary.speed > 0 && (
              <button
                type="button"
                onClick={onPauseAndInspect}
                className="wox-btn min-h-[40px] px-3 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Pause className="w-3.5 h-3.5" />
                <span>หยุดเวลาจัดการตัวละคร</span>
              </button>
            )}

            {isBreakthroughReady && onJumpToCultivation && (
              <button
                type="button"
                onClick={onJumpToCultivation}
                className="wox-btn w-full min-h-[36px] px-3 text-xs font-bold text-[#8a5a08] border-[#b8861e] bg-[#fef6dc] hover:bg-[#fcedc1] inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>หยุดเวลาและไปหน้าบำเพ็ญเพียรเพื่อทะลวงขั้น</span>
              </button>
            )}
          </div>

          <label className="flex items-center gap-2 text-[11px] text-[#3d4d46] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={autoPopupEnabled}
              onChange={(e) => onToggleAutoPopup(e.target.checked)}
              className="w-3.5 h-3.5 accent-[#2c6b59] cursor-pointer"
            />
            <span>แสดงป๊อปอัปสรุปผลประจำปีอัตโนมัติเมื่อเร่งความเร็ว 2x หรือ 5x</span>
          </label>
        </div>
      </div>
    </div>
  );
};
