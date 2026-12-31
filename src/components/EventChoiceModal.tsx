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
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="wox-modal-shell wox-modal-animate w-full max-w-lg overflow-hidden">
        {/* Header Bar */}
        <div className="bg-[#18382e] text-[#f6f9f6] px-4 py-3 border-b-2 border-[#e2b45a]/65 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="w-4 h-4 text-[#e2b45a] shrink-0" />
            <span className="text-xs font-bold truncate">
              เหตุการณ์สำคัญ · อายุ {event.year} ปี {event.month} เดือน
            </span>
          </div>
          <button
            type="button"
            onClick={onMinimize}
            title="พับหน้าต่างชั่วคราว"
            className="min-h-[34px] min-w-[34px] rounded-[3px] bg-white/10 hover:bg-white/20 flex items-center justify-center text-[#d7ebe2] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 space-y-4 bg-[#f6f9f6]">
          <div>
            <div className="flex items-center gap-2 text-xs mb-1">
              <span className={`font-bold ${RARITY_LABEL_COLOR[event.rarity]}`}>
                {RARITY_LABELS[event.rarity]}
              </span>
              <span className="text-[#8a9a93]">·</span>
              <span className="text-[#56655f] font-medium">{event.category}</span>
            </div>
            <h2 className="text-lg font-bold text-[#1d2724] leading-snug">
              {event.title}
            </h2>
          </div>

          {event.sceneVisual === 'meadow' && (
            <div className="relative aspect-[2/1] w-full rounded-[3px] overflow-hidden border-2 border-[#5a7669] bg-[#122620] shadow-inner">
              <PixelSceneCanvas gameState={gameState} isPaused={false} />
            </div>
          )}

          <p className="text-sm text-[#26332e] leading-relaxed wox-card-inset border-l-4 border-l-[#2c6b59] p-3.5">
            {event.description}
          </p>

          {/* Auto-Select Countdown Banner */}
          {autoSelectEnabled && event.choices.length > 0 && (
            <div className="p-2.5 rounded-[3px] bg-[#e7f3ec] border border-[#9ac4b0] space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-bold text-[#1c4b3d] inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 shrink-0" />
                  {timerPaused
                    ? 'หยุดนับถอยหลังชั่วคราว'
                    : `ระบบจะสุ่มเลือกให้อัตโนมัติใน ${secondsLeft} วินาที`}
                </span>
                <button
                  type="button"
                  onClick={() => setTimerPaused((v) => !v)}
                  className="wox-btn px-2 py-0.5 text-[11px] font-bold text-[#1c4b3d] inline-flex items-center gap-1 cursor-pointer shrink-0"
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
              <div className="wox-progress-track h-2">
                <div
                  className="wox-progress-fill h-full transition-all duration-500"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          )}

          {/* Choice Buttons */}
          <div className="space-y-2">
            <div className="text-xs font-bold text-[#4a5b54]">เลือกการตัดสินใจของท่าน:</div>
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
                if (req?.requireMerchant && (gameState.merchantRank ?? 0) <= 0) {
                  unmetReasons.push('เฉพาะผู้เดินเส้นทางพ่อค้าเท่านั้น');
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
                    className={`w-full text-left p-3.5 rounded-[3px] border-2 transition-all min-h-[48px] ${
                      allowed
                        ? choice.recommendedBadge
                          ? 'bg-[#edf7f2] border-[#2c6b59] hover:bg-[#e1f2e9] shadow-[0_2px_0_#1e4a3d] cursor-pointer active:translate-y-[1px]'
                          : 'bg-[#fbfdfb] border-[#b7c8bf] hover:border-[#2c6b59] hover:bg-[#edf6f1] shadow-[0_2px_0_#c4d3cb] cursor-pointer active:translate-y-[1px]'
                        : 'bg-[#e6ece8] border-[#c4d3cb] opacity-60 cursor-not-allowed'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center flex-wrap gap-1.5 min-w-0">
                        <span className="text-sm font-bold text-[#1d2724]">
                          {choice.label}
                        </span>
                        {choice.recommendedBadge && (
                          <span className="px-1.5 py-0.5 rounded-[2px] bg-[#2c6b59] border border-[#e2b45a]/60 text-[#f7eccd] text-[10px] font-bold">
                            {choice.recommendedBadge}
                          </span>
                        )}
                      </div>
                      {!allowed && <Lock className="w-4 h-4 text-[#6d7e76] shrink-0 mt-0.5" />}
                    </div>
                    {(choice.hint || reqText) && (
                      <div className="text-[11px] text-[#56655f] mt-1">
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
