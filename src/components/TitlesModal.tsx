import React from 'react';
import { Award, Check, Lock, Shield, Sparkles, X } from 'lucide-react';
import { ADMIN_LEVEL_INFO, RARITY_LABELS, TITLES } from '../data/lore';
import {
  getAdminRankVisualStyle,
  getTitleVisualStyle,
  resolveTitleDefinition,
} from '../utils/titleStyles';
import { AdminLevel, GameState, Rarity } from '../types/game';
import { TitleBadge } from './TitleBadge';
import { AdminRankBadge } from './AdminRankBadge';

interface TitlesModalProps {
  gameState: GameState;
  adminLevel?: AdminLevel;
  onEquipTitle: (titleId: string) => void;
  onClose: () => void;
}

const RARITY_TEXT_COLOR: Record<Rarity, string> = {
  common: 'text-[#55605A]',
  uncommon: 'text-[#1E5B45]',
  rare: 'text-[#275680]',
  legendary: 'text-[#8C550E]',
};

export const TitlesModal: React.FC<TitlesModalProps> = ({
  gameState,
  adminLevel = 0,
  onEquipTitle,
  onClose,
}) => {
  const unlockedSet = new Set(gameState.unlockedTitleIds || []);
  const unlockedCount = TITLES.filter((t) => unlockedSet.has(t.id)).length;
  const currentDef = resolveTitleDefinition(gameState.equippedTitleId, gameState.title);
  const currentStyle = currentDef ? getTitleVisualStyle(currentDef, currentDef.rarity) : null;
  const staffBadge = adminLevel >= 1 ? ADMIN_LEVEL_INFO[adminLevel]?.badge || '' : '';
  const adminStyle = getAdminRankVisualStyle(adminLevel);
  const previewNameColor = currentStyle
    ? currentStyle.nameColorClass
    : adminLevel >= 1
      ? adminStyle.nameColorClass
      : 'text-[#1D2420]';

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="wox-modal-shell wox-modal-animate w-full sm:max-w-lg max-h-[88vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 py-3 border-b-2 border-[#e2b45a]/65 flex items-center justify-between gap-2 bg-[#18382e] text-[#f6f9f6]">
          <div className="flex items-center gap-2 min-w-0">
            <Award className="w-4 h-4 text-[#e2b45a] shrink-0" />
            <div className="min-w-0">
              <h3 className="text-sm font-bold truncate">
                ทำเนียบฉายาเกียรติยศ
              </h3>
              <p className="text-[11px] text-[#bfd9cc]">
                ปลดล็อกแล้ว{' '}
                <span className="font-num font-bold text-[#e2b45a]">
                  {unlockedCount}/{TITLES.length}
                </span>{' '}
                ฉายา · สีชื่อในแชทโลกเปลี่ยนตามฉายาที่สวมใส่
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {gameState.equippedTitleId && (
              <button
                type="button"
                onClick={() => onEquipTitle('')}
                className="min-h-[34px] px-2.5 rounded-[3px] bg-white/10 hover:bg-white/20 border border-white/20 text-[11px] font-bold text-[#f6f9f6] cursor-pointer whitespace-nowrap"
              >
                ถอดฉายา
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="ปิดหน้าต่างฉายา"
              className="min-h-[34px] min-w-[34px] rounded-[3px] bg-white/10 hover:bg-white/20 text-[#d7ebe2] flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Live World Chat Preview */}
        <div className="px-4 py-2.5 bg-[#e9efea] border-b border-[#c4d3cb]">
          <div className="text-[10px] font-bold text-[#4a5b54] mb-1">
            ตัวอย่างการแสดงผลในแชทโลกปัจจุบัน
          </div>
          <div className="wox-card px-3 py-2 text-[13px] leading-relaxed truncate">
            {staffBadge && (
              <AdminRankBadge
                level={adminLevel}
                label={staffBadge}
                size="sm"
                className="mr-1.5"
              />
            )}
            {currentDef && currentStyle && (
              <TitleBadge
                label={currentDef.name}
                style={currentStyle}
                className="mr-1.5 text-[11px]"
              />
            )}
            <span className={`font-bold mr-1.5 ${previewNameColor}`}>
              {gameState.characterName}:
            </span>
            <span className="text-[#4a5b54] text-xs">สวัสดีเหล่าสหายร่วมวิถีเซียน!</span>
          </div>
        </div>

        {/* Title List */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-3.5 space-y-2.5 bg-[#f6f9f6]">
          {unlockedCount === 0 && (
            <div className="wox-card-inset p-3 text-xs text-[#4a5b54] leading-relaxed">
              ผู้ฝึกตนเริ่มต้นจะยังไม่มีฉายาประจำตัว กรุณาฝึกฝน ผ่านเหตุการณ์ในยุทธภพ หรือปรุงโอสถเพื่อปลดล็อกฉายาแรกของท่าน
            </div>
          )}

          {TITLES.map((t) => {
            const isUnlocked = unlockedSet.has(t.id);
            const isEquipped = gameState.equippedTitleId === t.id;
            const style = getTitleVisualStyle(t, t.rarity);

            return (
              <div
                key={t.id}
                className={`p-3 rounded-[3px] border transition-colors ${
                  isEquipped
                    ? `${style.cardBorderClass} bg-[#edf7f2] ring-1 ring-[#2c6b59]/30`
                    : isUnlocked
                      ? `${style.cardBorderClass} bg-[#fbfdfb]`
                      : 'border-[#c8d5ce] bg-[#e9efea]/75 opacity-85'
                }`}
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {style.hasDragonAura ? (
                        <TitleBadge
                          label={t.name}
                          style={style}
                          brackets
                          className="text-xs px-2 py-0.5 rounded-[3px]"
                        />
                      ) : (
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-[3px] text-xs font-bold border ${style.badgeClass}`}
                        >
                          {style.variant === 'animated' && (
                            <Sparkles className="w-3 h-3 shrink-0" />
                          )}
                          «{t.name}»
                        </span>
                      )}
                      <span className={`text-[10px] font-semibold ${RARITY_TEXT_COLOR[t.rarity]}`}>
                        {RARITY_LABELS[t.rarity]} · {style.variantLabel}
                      </span>
                      {t.adminOnly && (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-[2px] bg-[#2B0B12] text-[#FDE68A] border border-[#DC2626] text-[10px] font-bold">
                          <Shield className="w-2.5 h-2.5" />
                          เฉพาะแอดมิน Lv.7–8 เสกมอบ
                        </span>
                      )}
                    </div>
                    <div className="mt-1.5 text-[11px] text-[#56655f]">
                      สีชื่อในแชท:{' '}
                      <span className={`font-bold ${style.nameColorClass}`}>
                        {gameState.characterName}
                      </span>
                    </div>
                    <p className="text-xs text-[#32403a] mt-1 leading-relaxed">
                      {t.description}
                    </p>
                    <p className="text-[11px] text-[#5d6f67] mt-1">
                      เงื่อนไข: {t.unlockConditionText}
                    </p>
                  </div>

                  <div className="shrink-0">
                    {isEquipped ? (
                      <button
                        type="button"
                        onClick={() => onEquipTitle('')}
                        className="wox-btn-primary inline-flex items-center gap-1 min-h-[36px] px-2.5 text-xs font-bold whitespace-nowrap cursor-pointer"
                        title="กดเพื่อถอดฉายา"
                      >
                        <Check className="w-3.5 h-3.5" />
                        สวมใส่อยู่
                      </button>
                    ) : isUnlocked ? (
                      <button
                        type="button"
                        onClick={() => onEquipTitle(t.id)}
                        className="wox-btn min-h-[36px] px-3 text-xs font-bold cursor-pointer whitespace-nowrap"
                      >
                        สวมใส่
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1 min-h-[36px] px-2.5 rounded-[3px] bg-[#dde6e0] border border-[#c4d3cb] text-[#5d6f67] text-[11px] font-semibold whitespace-nowrap">
                        <Lock className="w-3 h-3" />
                        {t.adminOnly ? 'ต้องรับจาก Lv.7–8' : 'ยังไม่ปลดล็อก'}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
