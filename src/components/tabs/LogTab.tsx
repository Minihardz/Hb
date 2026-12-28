import React, { useMemo, useState } from 'react';
import {
  LIFE_STAGE_META,
  PERSONALITY_AXES_META,
  RARITY_LABELS,
  getEligibleLifeFocuses,
  getLifeFocusById,
  getLifeStageForAge,
} from '../../data/lore';
import { getNextMilestone } from '../../engine/gameEngine';
import { EventLogEntry, GameState, LifeFocusId, Rarity } from '../../types/game';
import { PixelSparkleIcon, PixelTargetIcon } from '../PixelIcons';

interface LogTabProps {
  gameState: GameState;
  yearlySummaryEnabled?: boolean;
  onOpenPendingEvent: () => void;
  onChangeLifeFocus?: (focusId: LifeFocusId) => void;
  onToggleYearlySummary?: (enabled: boolean) => void;
  onOpenYearSummary?: (year: number) => void;
}

const RARITY_COLOR: Record<Rarity, string> = {
  common: 'text-[#6A736E]',
  uncommon: 'text-[#1E5B45]',
  rare: 'text-[#2B598A]',
  legendary: 'text-[#A66A14]',
};

export const LogTab: React.FC<LogTabProps> = ({
  gameState,
  yearlySummaryEnabled = true,
  onOpenPendingEvent,
  onChangeLifeFocus,
  onToggleYearlySummary,
  onOpenYearSummary,
}) => {
  const [filter, setFilter] = useState<'all' | 'major'>('all');
  const [showProfilePanel, setShowProfilePanel] = useState(false);
  const milestone = getNextMilestone(gameState);
  const pct = Math.min(100, Math.round((milestone.current / milestone.target) * 100));

  const currentStage = getLifeStageForAge(gameState.ageYears, gameState.maxLifespan);
  const stageMeta = LIFE_STAGE_META[currentStage];
  const activeFocusDef = getLifeFocusById(gameState.lifeFocus);
  const eligibleFocuses = getEligibleLifeFocuses(currentStage, gameState);

  const filteredLogs = useMemo(() => {
    if (filter === 'major') {
      return gameState.logs.filter((l) => l.isMajor || l.rarity === 'rare' || l.rarity === 'legendary');
    }
    return gameState.logs;
  }, [gameState.logs, filter]);

  // Group logs by age year
  const groupedByYear = useMemo(() => {
    const map = new Map<number, EventLogEntry[]>();
    for (const log of filteredLogs) {
      const list = map.get(log.year) || [];
      list.push(log);
      map.set(log.year, list);
    }
    return Array.from(map.entries()).sort((a, b) => b[0] - a[0]);
  }, [filteredLogs]);

  return (
    <div className="p-3.5 space-y-3.5">
      {/* Pending Choice Alert Banner */}
      {gameState.pendingEvent && (
        <button
          type="button"
          onClick={onOpenPendingEvent}
          className="wox-btn-primary w-full p-3.5 text-left flex items-center justify-between gap-3 cursor-pointer"
        >
          <div className="min-w-0">
            <div className="text-[11px] text-[#CBE0D7] font-medium flex items-center gap-1.5">
              <PixelSparkleIcon className="w-3.5 h-3.5" />
              มีเหตุการณ์รอการตัดสินใจ
            </div>
            <div className="text-sm font-bold truncate mt-0.5">{gameState.pendingEvent.title}</div>
          </div>
          <span className="text-xs font-semibold px-3 py-1.5 rounded-[3px] bg-white/15 whitespace-nowrap shrink-0">
            ตัดสินใจ
          </span>
        </button>
      )}

      {/* Next Milestone Card */}
      <div className="bg-[#f6f9f6] border-2 border-[#c9d6cf] rounded-[4px] p-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#56655f]">
            <PixelTargetIcon className="w-3.5 h-3.5" />
            เป้าหมายถัดไป
          </div>
          <span className="text-xs font-num font-semibold text-[#2c6b59]">{pct}%</span>
        </div>
        <div className="text-sm font-bold text-[#1d2724] mt-1">{milestone.title}</div>
        <p className="text-xs text-[#56655f] mt-0.5">{milestone.subtitle}</p>
        <div className="h-2 rounded bg-[#c9d6cf] overflow-hidden mt-2">
          <div
            className="h-full bg-[#2c6b59] transition-all duration-200"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* Life Stage, Stage Focus & Bipolar Personality Summary */}
      <div className="bg-[#f6f9f6] border-2 border-[#c9d6cf] rounded-[4px] p-3 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-xs font-bold text-[#1d2724]">
              ช่วงวัย: {stageMeta.label}
              {activeFocusDef ? ` · เป้าหมาย: ${activeFocusDef.label}` : ''}
            </div>
            <div className="text-[11px] text-[#56655f] truncate">
              {activeFocusDef ? activeFocusDef.description : stageMeta.summary}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowProfilePanel((v) => !v)}
            className="wox-btn px-2.5 py-1 text-[11px] font-semibold shrink-0 cursor-pointer"
          >
            {showProfilePanel ? 'ซ่อนนิสัย' : 'นิสัย & เป้าหมาย'}
          </button>
        </div>

        {showProfilePanel && (
          <div className="pt-2 border-t border-[#c9d6cf] space-y-3">
            {eligibleFocuses.length > 0 && onChangeLifeFocus && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-bold text-[#1d2724]">
                  เปลี่ยนวิถีชีวิตช่วง{stageMeta.label}:
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {eligibleFocuses.map((focus) => {
                    const active = gameState.lifeFocus === focus.id;
                    return (
                      <button
                        key={focus.id}
                        type="button"
                        onClick={() => onChangeLifeFocus(focus.id)}
                        className={`px-2.5 py-1 rounded-[3px] text-[11px] font-semibold border cursor-pointer transition-colors ${
                          active
                            ? 'bg-[#1d2724] text-[#f6f9f6] border-[#1d2724]'
                            : 'bg-white text-[#1d2724] border-[#c9d6cf] hover:border-[#2c6b59]'
                        }`}
                      >
                        {focus.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="space-y-2">
              <div className="text-[11px] font-bold text-[#1d2724]">บุคลิกนิสัย 4 แกน</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {PERSONALITY_AXES_META.map((axis) => {
                  const val = Math.max(
                    -100,
                    Math.min(100, gameState.personality?.[axis.key] ?? 0)
                  );
                  const pctPos = Math.round(((val + 100) / 200) * 100);
                  return (
                    <div
                      key={axis.key}
                      className="p-2 rounded bg-white border border-[#d8e2dc] space-y-1"
                    >
                      <div className="flex items-center justify-between text-[11px]">
                        <span className={val < -10 ? 'font-bold text-[#8F352A]' : 'text-[#56655f]'}>
                          {axis.negativeLabel}
                        </span>
                        <span className="font-num text-[10px] font-bold text-[#1d2724]">
                          {val > 0 ? `+${val}` : val}
                        </span>
                        <span className={val > 10 ? 'font-bold text-[#1E5B45]' : 'text-[#56655f]'}>
                          {axis.positiveLabel}
                        </span>
                      </div>
                      <div className="relative h-1.5 rounded bg-[#dce4de]">
                        <div className="absolute left-1/2 top-0 bottom-0 w-px bg-[#99a89f]" />
                        <div
                          className="absolute top-[-2px] w-2.5 h-2.5 rounded-full bg-[#2c6b59] border border-white -translate-x-1/2"
                          style={{ left: `${pctPos}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Filter Segmented Control + Yearly Summary Quick Toggle */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="inline-flex items-center gap-1 p-1 bg-[#d8e2dc] border border-[#c9d6cf] rounded-lg">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              filter === 'all'
                ? 'bg-[#1d2724] text-[#f6f9f6] font-bold'
                : 'text-[#56655f] hover:text-[#1d2724]'
            }`}
          >
            ทั้งหมด
          </button>
          <button
            type="button"
            onClick={() => setFilter('major')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              filter === 'major'
                ? 'bg-[#1d2724] text-[#f6f9f6] font-bold'
                : 'text-[#56655f] hover:text-[#1d2724]'
            }`}
          >
            เหตุการณ์สำคัญ
          </button>
        </div>

        <div className="flex items-center gap-2">
          {onToggleYearlySummary && (
            <button
              type="button"
              onClick={() => onToggleYearlySummary(!yearlySummaryEnabled)}
              title="เปิดหรือปิดป๊อปอัปสรุปผลประจำปีเมื่อเร่งความเร็ว 2x / 5x"
              className={`px-2.5 py-1 rounded-[3px] border text-[11px] font-bold cursor-pointer transition-colors whitespace-nowrap ${
                yearlySummaryEnabled
                  ? 'bg-[#e1f1ea] border-[#2c6b59] text-[#163b30]'
                  : 'bg-[#f6f9f6] border-[#c9d6cf] text-[#56655f]'
              }`}
            >
              สรุปปี 2x/5x: {yearlySummaryEnabled ? 'เปิด' : 'ปิด'}
            </button>
          )}
          <span className="text-[11px] text-[#56655f] font-num">
            {filteredLogs.length} บันทึก
          </span>
        </div>
      </div>

      {/* Event Log Timeline Grouped by Year */}
      <div className="space-y-4">
        {groupedByYear.length === 0 ? (
          <div className="text-center py-8 text-xs text-[#55605A]">
            ยังไม่มีบันทึกเหตุการณ์สำคัญในช่วงเวลานี้
          </div>
        ) : (
          groupedByYear.map(([year, entries]) => (
            <div key={year} className="space-y-2">
              <div className="flex items-center justify-between gap-2 pb-1 border-b border-[#DDD4C4]">
                <span className="text-xs font-bold text-[#1D2420] font-num">
                  อายุ {year} ปี
                </span>
                {onOpenYearSummary && (
                  <button
                    type="button"
                    onClick={() => onOpenYearSummary(year)}
                    className="text-[10px] font-bold text-[#2c6b59] hover:text-[#163b30] underline cursor-pointer"
                  >
                    ดูสรุปปีนี้
                  </button>
                )}
              </div>
              <div className="divide-y divide-[#EAE2D3]">
                {entries.map((entry, idx) => (
                  <article key={`${entry.id}_${idx}`} className="py-2.5 first:pt-1">
                    <div className="flex items-baseline gap-2 text-[11px]">
                      <span className="font-num text-[#6A736E] shrink-0">
                        ด.{entry.month}
                      </span>
                      <span className={`font-bold shrink-0 ${RARITY_COLOR[entry.rarity]}`}>
                        [{RARITY_LABELS[entry.rarity]}]
                      </span>
                      <span className="text-[#6A736E] truncate">{entry.category}</span>
                    </div>
                    <h4 className="text-xs font-bold text-[#1D2420] mt-0.5">{entry.title}</h4>
                    <p className="text-xs text-[#3D4641] mt-0.5 leading-relaxed">
                      {entry.text}
                    </p>
                    {entry.deltaSummary && entry.deltaSummary.length > 0 && (
                      <div className="text-[11px] font-medium text-[#1E5B45] mt-1 font-num">
                        {entry.deltaSummary.join(' · ')}
                      </div>
                    )}
                  </article>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
