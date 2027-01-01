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
      <div className="wox-card p-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#4a5b54]">
            <PixelTargetIcon className="w-3.5 h-3.5 text-[#2c6b59]" />
            เป้าหมายถัดไป
          </div>
          <span className="text-xs font-num font-bold text-[#2c6b59]">{pct}%</span>
        </div>
        <div className="text-sm font-bold text-[#1d2724] mt-1">{milestone.title}</div>
        <p className="text-xs text-[#56655f] mt-0.5">{milestone.subtitle}</p>
        <div className="wox-progress-track h-2.5 mt-2">
          <div
            className="wox-progress-fill h-full transition-all duration-200"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* Life Stage, Stage Focus & Bipolar Personality Summary */}
      <div className="wox-card p-3 space-y-2">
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
            className="wox-btn px-2.5 py-1 text-[11px] font-bold shrink-0 cursor-pointer"
          >
            {showProfilePanel ? 'ซ่อนนิสัย' : 'นิสัย & เป้าหมาย'}
          </button>
        </div>

        {showProfilePanel && (
          <div className="pt-2 border-t border-[#d8e3dd] space-y-3">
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
                        className={`px-2.5 py-1 rounded-[3px] text-[11px] font-bold border cursor-pointer transition-colors ${
                          active
                            ? 'bg-[#18382e] text-[#f7eccd] border-[#18382e]'
                            : 'bg-[#fbfdfb] text-[#1d2724] border-[#c4d3cb] hover:border-[#2c6b59]'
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
                      className="wox-card-inset p-2 space-y-1"
                    >
                      <div className="flex items-center justify-between text-[11px]">
                        <span className={val < -10 ? 'font-bold text-[#8f352a]' : 'text-[#56655f]'}>
                          {axis.negativeLabel}
                        </span>
                        <span className="font-num text-[10px] font-bold text-[#1d2724]">
                          {val > 0 ? `+${val}` : val}
                        </span>
                        <span className={val > 10 ? 'font-bold text-[#1e5b45]' : 'text-[#56655f]'}>
                          {axis.positiveLabel}
                        </span>
                      </div>
                      <div className="relative h-1.5 rounded bg-[#d2dfd8]">
                        <div className="absolute left-1/2 top-0 bottom-0 w-px bg-[#8ea398]" />
                        <div
                          className="absolute top-[-2px] w-2.5 h-2.5 rounded-full bg-[#2c6b59] border border-white -translate-x-1/2 shadow-sm"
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
        <div className="wox-tab-bar">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`wox-tab-btn whitespace-nowrap ${
              filter === 'all' ? 'wox-tab-btn-active' : ''
            }`}
          >
            ทั้งหมด
          </button>
          <button
            type="button"
            onClick={() => setFilter('major')}
            className={`wox-tab-btn whitespace-nowrap ${
              filter === 'major' ? 'wox-tab-btn-active' : ''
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
                  ? 'bg-[#12333b] border-[#52c2bc] text-[#9ff7f0]'
                  : 'bg-[#1d1614] border-[#54453a] text-[#a99886]'
              }`}
            >
              สรุปปี 2x/5x: {yearlySummaryEnabled ? 'เปิด' : 'ปิด'}
            </button>
          )}
          <span className="text-[11px] text-[#56655f] font-num font-semibold">
            {filteredLogs.length} บันทึก
          </span>
        </div>
      </div>

      {/* Event Log Timeline Grouped by Year */}
      <div className="space-y-3">
        {groupedByYear.length === 0 ? (
          <div className="wox-card-inset text-center py-8 text-xs text-[#56655f]">
            ยังไม่มีบันทึกเหตุการณ์สำคัญในช่วงเวลานี้
          </div>
        ) : (
          groupedByYear.map(([year, entries]) => (
            <div key={year} className="wox-card p-3 space-y-2">
              <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[#d4e0da]">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#18382e] font-num">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#2c6b59]" />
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
              <div className="relative pl-3 border-l-2 border-[#d4e0da] divide-y divide-[#e3ece7]">
                {entries.map((entry, idx) => {
                  const dotColor =
                    entry.rarity === 'legendary'
                      ? 'bg-[#d49d35]'
                      : entry.rarity === 'rare'
                        ? 'bg-[#2b598a]'
                        : entry.rarity === 'uncommon'
                          ? 'bg-[#2c6b59]'
                          : 'bg-[#9aaea3]';
                  return (
                    <article key={`${entry.id}_${idx}`} className="relative py-2.5 first:pt-1 last:pb-0.5">
                      <span
                        className={`absolute -left-[17px] top-3 first:top-2 w-2 h-2 rounded-full ring-2 ring-[#fbfdfb] ${dotColor}`}
                      />
                      <div className="flex items-baseline gap-2 text-[11px]">
                        <span className="font-num font-bold text-[#56655f] shrink-0">
                          ด.{entry.month}
                        </span>
                        <span className={`font-bold shrink-0 ${RARITY_COLOR[entry.rarity]}`}>
                          [{RARITY_LABELS[entry.rarity]}]
                        </span>
                        <span className="text-[#6a7a72] truncate">{entry.category}</span>
                      </div>
                      <h4 className="text-xs font-bold text-[#1d2724] mt-0.5">{entry.title}</h4>
                      <p className="text-xs text-[#3b4a44] mt-0.5 leading-relaxed">
                        {entry.text}
                      </p>
                      {entry.deltaSummary && entry.deltaSummary.length > 0 && (
                        <div className="text-[11px] font-semibold text-[#1c4b3d] mt-1 font-num">
                          {entry.deltaSummary.join(' · ')}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
