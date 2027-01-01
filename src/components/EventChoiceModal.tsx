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

const RARITY_BADGE_DARK: Record<Rarity, string> = {
  common: 'bg-[#241c18] border-[#665547] text-[#d6c8b6]',
  uncommon: 'bg-[#123036] border-[#4ebdb6] text-[#9bf7f0]',
  rare: 'bg-[#14253d] border-[#5ca2f0] text-[#a6d4ff]',
  legendary: 'bg-[#36240e] border-[#e8bc58] text-[#ffe599]',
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
    <div className="fixed inset-0 z-50 bg-black/74 backdrop-blur-[3px] flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        className="xian-modal-shell wox-modal-animate w-full max-w-lg overflow-hidden rounded-t-[8px] sm:rounded-[6px]"
      >
        {/* Header Bar */}
        <div className="xian-modal-header px-4 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-[4px] bg-[#1d1413] border border-[#e2bc6b]/80 flex items-center justify-center shrink-0">
              <Sparkles className="w-3.5 h-3.5 text-[#ffe394]" />
            </div>
            <span className="font-xian text-xs sm:text-sm font-bold text-[#fff4d9] truncate">
              เหตุการณ์สำคัญ · อายุ {event.year} ปี {event.month} เดือน
            </span>
          </div>
          <button
            type="button"
            onClick={onMinimize}
            title="พับหน้าต่างชั่วคราว"
            aria-label="พับหน้าต่างเหตุการณ์สำคัญ"
            className="xian-btn min-h-[34px] min-w-[34px] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4 text-[#f3ead8]" />
          </button>
        </div>

        {/* Body */}
        <div className="xian-modal-body p-4 sm:p-5 space-y-4">
          <div>
            <div className="flex items-center gap-2 text-xs mb-1.5 flex-wrap">
              <span
                className={`px-2 py-0.5 rounded-[2px] border text-[10px] font-bold ${RARITY_BADGE_DARK[event.rarity]}`}
              >
                {RARITY_LABELS[event.rarity]}
              </span>
              <span className="text-[#6e5d4e]">·</span>
              <span className="text-[#9edcd8] text-[11px] font-semibold">{event.category}</span>
            </div>
            <h2 className="font-xian text-lg sm:text-xl font-bold text-[#fff4d9] leading-snug">
              {event.title}
            </h2>
          </div>

          {event.sceneVisual === 'meadow' && (
            <div className="relative aspect-[2/1] w-full rounded-[4px] overflow-hidden border-[1.5px] border-[#8c7046] bg-[#101c22] shadow-inner">
              <PixelSceneCanvas gameState={gameState} isPaused={false} />
            </div>
          )}

          <p className="text-sm text-[#e8dcc8] leading-relaxed bg-[#120d0c] border border-[#4e3f35] border-l-4 border-l-[#d8b261] rounded-[4px] p-3.5 shadow-inner">
            {event.description}
          </p>

          {/* Auto-Select Countdown Banner */}
          {autoSelectEnabled && event.choices.length > 0 && (
            <div className="p-2.5 rounded-[4px] bg-[#11272e] border border-[#4ca9a6]/65 space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-bold text-[#a6f7f0] inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 shrink-0 text-[#f0cc75]" />
                  {timerPaused
                    ? 'หยุดนับถอยหลังชั่วคราว'
                    : `ระบบจะสุ่มเลือกให้อัตโนมัติใน ${secondsLeft} วินาที`}
                </span>
                <button
                  type="button"
                  onClick={() => setTimerPaused((v) => !v)}
                  className="xian-btn px-2 py-0.5 text-[11px] font-bold text-[#fff4dc] inline-flex items-center gap-1 cursor-pointer shrink-0"
                >
                  {timerPaused ? (
                    <>
                      <Play className="w-2.5 h-2.5 fill-current text-[#82ece4]" /> นับต่อ
                    </>
                  ) : (
                    <>
                      <Pause className="w-2.5 h-2.5 text-[#f0cc75]" /> หยุดชั่วคราว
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
            <div className="font-xian text-xs font-bold text-[#d8c4a6]">เลือกการตัดสินใจของท่าน:</div>
            <div className="space-y-2 max-h-[45vh] overflow-y-auto xian-scrollbar pr-0.5">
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
                    className={`w-full text-left p-3.5 rounded-[4px] border-[1.5px] transition-all min-h-[48px] ${
                      allowed
                        ? choice.recommendedBadge
                          ? 'bg-gradient-to-b from-[#491d1d] to-[#341313] border-[#e2bc6b] hover:brightness-110 shadow-[0_2px_0_#1e0909] cursor-pointer active:translate-y-[1px]'
                          : 'bg-gradient-to-b from-[#251c18] to-[#1a1311] border-[#6b5848] hover:border-[#e2bc6b] hover:from-[#30231e] hover:to-[#221815] shadow-[0_2px_0_#0b0807] cursor-pointer active:translate-y-[1px]'
                        : 'bg-[#171210] border-[#3d322a] opacity-55 cursor-not-allowed'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center flex-wrap gap-1.5 min-w-0">
                        <span className="font-xian text-sm font-bold text-[#fff4dd]">
                          {choice.label}
                        </span>
                        {choice.recommendedBadge && (
                          <span className="px-1.5 py-0.5 rounded-[2px] bg-[#143740] border border-[#72e2dc]/75 text-[#b6fff9] text-[10px] font-bold">
                            {choice.recommendedBadge}
                          </span>
                        )}
                      </div>
                      {!allowed && <Lock className="w-4 h-4 text-[#8c7d6e] shrink-0 mt-0.5" />}
                    </div>
                    {(choice.hint || reqText) && (
                      <div
                        className={`text-[11px] mt-1 ${
                          !allowed && reqText ? 'text-[#f29b91]' : 'text-[#b8a996]'
                        }`}
                      >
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
