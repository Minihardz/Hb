import React, { useEffect, useState } from 'react';
import { X, Sparkles, Lock, Clock, Pause, Play } from 'lucide-react';
import { CULTIVATION_STAGES, ITEMS, RARITY_LABELS, STAT_LABELS } from '../data/lore';
import { canSelectChoice, getEffectiveStats } from '../engine/gameEngine';
import { ActivePendingEvent, EventChoice, GameState, Rarity } from '../types/game';
import { PixelSceneCanvas } from './PixelSceneCanvas';

interface EventChoiceModalProps {
  event: ActivePendingEvent;
  gameState: GameState;
  autoSelectEnabled?: boolean;
  autoSelectDelaySec?: number;
  onSelectChoice: (choice: EventChoice, isAuto?: boolean) => void;
  onMinimize: () => void;
}

const RARITY_LABEL_COLOR: Record<Rarity, string> = {
  common: 'text-[#55605A]',
  uncommon: 'text-[#1E5B45]',
  rare: 'text-[#2B598A]',
  legendary: 'text-[#A66A14]',
};

export const EventChoiceModal: React.FC<EventChoiceModalProps> = ({
  event,
  gameState,
  autoSelectEnabled = false,
  autoSelectDelaySec = 10,
  onSelectChoice,
  onMinimize,
}) => {
  const [secondsLeft, setSecondsLeft] = useState<number>(autoSelectDelaySec);
  const [timerPaused, setTimerPaused] = useState<boolean>(false);

  // Reset countdown whenever a new event appears or settings change
  useEffect(() => {
    setSecondsLeft(autoSelectDelaySec);
    setTimerPaused(false);
  }, [event.eventId, event.year, event.month, autoSelectDelaySec, autoSelectEnabled]);

  // Countdown tick every second when autoSelectEnabled is active
  useEffect(() => {
    if (!autoSelectEnabled || timerPaused || event.choices.length === 0) return;

    if (secondsLeft <= 0) {
      const eligible = event.choices.filter((c) => canSelectChoice(gameState, c));
      const pool = eligible.length > 0 ? eligible : event.choices;
      const picked = pool[Math.floor(Math.random() * pool.length)] || event.choices[0];
      if (picked) {
        onSelectChoice(picked, true);
      }
      return;
    }

    const timer = window.setTimeout(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [autoSelectEnabled, timerPaused, secondsLeft, event, gameState, onSelectChoice]);

  const progressPct =
    autoSelectDelaySec > 0
      ? Math.max(0, Math.min(100, Math.round((secondsLeft / autoSelectDelaySec) * 100)))
      : 0;

  return (
    <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full max-w-lg bg-[#FCF9F2] border border-[#C9BEA8] rounded-t-2xl sm:rounded-2xl shadow-xl overflow-hidden animate-in fade-in duration-150">
        {/* Header Bar */}
        <div className="bg-[#1B3A32] text-[#F4EFE6] px-4 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="w-4 h-4 text-[#E8C56E] shrink-0" />
            <span className="text-xs font-semibold truncate">
              เหตุการณ์สำคัญ · อายุ {event.year} ปี {event.month} เดือน
            </span>
          </div>
          <button
            type="button"
            onClick={onMinimize}
            title="พับหน้าต่างชั่วคราว"
            className="min-h-[36px] min-w-[36px] rounded-lg hover:bg-white/10 flex items-center justify-center text-[#CBE0D7] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 space-y-4">
          <div>
            <div className="flex items-center gap-2 text-xs mb-1">
              <span className={`font-bold ${RARITY_LABEL_COLOR[event.rarity]}`}>
                {RARITY_LABELS[event.rarity]}
              </span>
              <span className="text-[#999080]">·</span>
              <span className="text-[#55605A]">{event.category}</span>
            </div>
            <h2 className="text-lg font-bold text-[#1D2420] leading-snug">
              {event.title}
            </h2>
          </div>

          {event.sceneVisual === 'meadow' && (
            <div className="relative aspect-[2/1] w-full rounded-xl overflow-hidden border border-[#C9BEA8] bg-[#1B2B26] shadow-inner">
              <PixelSceneCanvas gameState={gameState} isPaused={false} />
            </div>
          )}

          <p className="text-sm text-[#323B36] leading-relaxed bg-[#F4EFE6] p-3.5 rounded-xl border border-[#E5DEC9]">
            {event.description}
          </p>

          {/* Auto-Select Countdown Banner */}
          {autoSelectEnabled && event.choices.length > 0 && (
            <div className="p-2.5 rounded-xl bg-[#EAF3EE] border border-[#B2D3C2] space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#1E5B45] inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 shrink-0" />
                  {timerPaused
                    ? 'หยุดนับถอยหลังชั่วคราว'
                    : `ระบบจะสุ่มเลือกให้อัตโนมัติใน ${secondsLeft} วินาที`}
                </span>
                <button
                  type="button"
                  onClick={() => setTimerPaused((v) => !v)}
                  className="px-2 py-0.5 rounded bg-white border border-[#9CC5B0] text-[11px] font-semibold text-[#1E5B45] inline-flex items-center gap-1 cursor-pointer shrink-0"
                >
                  {timerPaused ? (
                    <>
                      <Play className="w-2.5 h-2.5 fill-current" /> นับต่อ
                    </>
                  ) : (
                    <>
                      <Pause className="w-2.5 h-2.5" /> หยุดชั่วคราว
                    </>
                  )}
                </button>
              </div>
              <div className="h-1.5 rounded-full bg-[#D0E5DA] overflow-hidden">
                <div
                  className="h-full bg-[#1E5B45] transition-all duration-500"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          )}

          {/* Choice Buttons */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-[#55605A]">เลือกการตัดสินใจของท่าน:</div>
            <div className="space-y-2 max-h-[45vh] overflow-y-auto custom-scrollbar pr-0.5">
              {event.choices.map((choice) => {
                const allowed = canSelectChoice(gameState, choice);
                const req = choice.requirement;
                const unmetReasons: string[] = [];
                if (req?.requireNonCultivator && gameState.cultivationUnlocked && !gameState.dualPathGranted) {
                  unmetReasons.push('ผู้ฝึกวิถีเซียนไม่สามารถรับตำแหน่งราชสำนักได้ (เว้นแต่ได้สิทธิ์สองเส้นทาง)');
                }
                if (req?.requireRoyal && !gameState.royalSuccession?.isRoyal) {
                  unmetReasons.push('เฉพาะเชื้อพระวงศ์เท่านั้น');
                }
                if (req?.minSilver && gameState.silver < req.minSilver) {
                  unmetReasons.push(`ต้องมี ${req.minSilver} ตำลึง`);
                }
                if (req?.minStones && gameState.spiritStones < req.minStones) {
                  unmetReasons.push(`ต้องมี ${req.minStones} หินวิญญาณ`);
                }
                if (req?.minStat && getEffectiveStats(gameState)[req.minStat.key] < req.minStat.value) {
                  unmetReasons.push(`ต้องมี${STAT_LABELS[req.minStat.key]} ${req.minStat.value}`);
                }
                if (
                  req?.minRealmIndex &&
                  (!gameState.cultivationUnlocked || gameState.realmIndex < req.minRealmIndex)
                ) {
                  const reqRealm =
                    CULTIVATION_STAGES[req.minRealmIndex]?.fullName || `ขั้นที่ ${req.minRealmIndex + 1}`;
                  unmetReasons.push(`ต้องบรรลุขั้น ${reqRealm}`);
                }
                if (
                  req?.requiredItemId &&
                  !gameState.inventory.some((i) => i.itemId === req.requiredItemId && i.quantity > 0)
                ) {
                  const itemName = ITEMS.find((i) => i.id === req.requiredItemId)?.name;
                  unmetReasons.push(
                    itemName ? `ต้องมี ${itemName} ในกระเป๋า` : 'ต้องมีไอเทมที่กำหนดในกระเป๋า'
                  );
                }
                const reqText = unmetReasons.join(' · ');

                return (
                  <button
                    key={choice.id}
                    type="button"
                    disabled={!allowed}
                    onClick={() => onSelectChoice(choice, false)}
                    className={`w-full text-left p-3.5 rounded-xl border transition-colors min-h-[48px] ${
                      allowed
                        ? choice.recommendedBadge
                          ? 'bg-[#F2FBF6] border-[#2C6B59] hover:bg-[#E4F5EC] cursor-pointer'
                          : 'bg-white border-[#C9BEA8] hover:border-[#1E5B45] hover:bg-[#EAF3EE] cursor-pointer'
                        : 'bg-[#F0ECE3] border-[#DDD4C4] opacity-60 cursor-not-allowed'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center flex-wrap gap-1.5 min-w-0">
                        <span className="text-sm font-semibold text-[#1D2420]">
                          {choice.label}
                        </span>
                        {choice.recommendedBadge && (
                          <span className="px-1.5 py-0.5 rounded bg-[#2C6B59] text-[#F6F9F6] text-[10px] font-bold">
                            {choice.recommendedBadge}
                          </span>
                        )}
                      </div>
                      {!allowed && <Lock className="w-4 h-4 text-[#8A7E6A] shrink-0 mt-0.5" />}
                    </div>
                    {(choice.hint || reqText) && (
                      <div className="text-[11px] text-[#55605A] mt-1">
                        {!allowed && reqText ? reqText : choice.hint}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
