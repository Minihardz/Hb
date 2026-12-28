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
    <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full sm:max-w-lg max-h-[88vh] bg-[#FCF9F2] border border-[#C9BEA8] rounded-t-2xl sm:rounded-2xl shadow-xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 py-3 border-b border-[#E6DFD1] flex items-center justify-between gap-2 bg-[#F4EFE6]">
          <div className="flex items-center gap-2 min-w-0">
            <Award className="w-4 h-4 text-[#9B6318] shrink-0" />
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-[#1D2420] truncate">
                ทำเนียบฉายาเกียรติยศ
              </h3>
              <p className="text-[11px] text-[#55605A]">
                ปลดล็อกแล้ว{' '}
                <span className="font-num font-bold text-[#1E5B45]">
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
                className="min-h-[38px] px-2.5 rounded-xl bg-white border border-[#D4CBB8] hover:bg-[#EAE2D3] text-[11px] font-semibold text-[#55605A] cursor-pointer whitespace-nowrap"
              >
                ถอดฉายา
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="ปิดหน้าต่างฉายา"
              className="min-h-[38px] min-w-[38px] rounded-xl bg-white border border-[#D4CBB8] hover:bg-[#EAE2D3] text-[#55605A] flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Live World Chat Preview */}
        <div className="px-4 py-2.5 bg-[#FAF6EE] border-b border-[#E6DFD1]">
          <div className="text-[10px] font-semibold text-[#55605A] mb-1">
            ตัวอย่างการแสดงผลในแชทโลกปัจจุบัน
          </div>
          <div className="px-3 py-2 rounded-xl bg-white border border-[#DDD4C4] text-[13px] leading-relaxed truncate">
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
            <span className="text-[#4A534E] text-xs">สวัสดีเหล่าสหายร่วมวิถีเซียน!</span>
          </div>
        </div>

        {/* Title List */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-3.5 space-y-2.5">
          {unlockedCount === 0 && (
            <div className="p-3 rounded-xl bg-[#F4EFE6] border border-[#DDD4C4] text-xs text-[#4A534E] leading-relaxed">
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
                className={`p-3 rounded-xl border transition-colors ${
                  isEquipped
                    ? `${style.cardBorderClass} bg-[#F3F8F5] ring-1 ring-[#1E5B45]/25`
                    : isUnlocked
                      ? `${style.cardBorderClass} bg-white`
                      : 'border-[#E2DACB] bg-[#F2EDE4]/80 opacity-85'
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
                          className="text-xs px-2 py-0.5 rounded-md"
                        />
                      ) : (
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-bold border ${style.badgeClass}`}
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
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#2B0B12] text-[#FDE68A] border border-[#DC2626] text-[10px] font-bold">
                          <Shield className="w-2.5 h-2.5" />
                          เฉพาะแอดมิน Lv.7–8 เสกมอบ
                        </span>
                      )}
                    </div>
                    <div className="mt-1.5 text-[11px] text-[#55605A]">
                      สีชื่อในแชท:{' '}
                      <span className={`font-bold ${style.nameColorClass}`}>
                        {gameState.characterName}
                      </span>
                    </div>
                    <p className="text-xs text-[#3D4641] mt-1 leading-relaxed">
                      {t.description}
                    </p>
                    <p className="text-[11px] text-[#66706A] mt-1">
                      เงื่อนไข: {t.unlockConditionText}
                    </p>
                  </div>

                  <div className="shrink-0">
                    {isEquipped ? (
                      <button
                        type="button"
                        onClick={() => onEquipTitle('')}
                        className="inline-flex items-center gap-1 min-h-[38px] px-2.5 rounded-lg bg-[#1E5B45] hover:bg-[#174836] text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
                        title="กดเพื่อถอดฉายา"
                      >
                        <Check className="w-3.5 h-3.5" />
                        สวมใส่อยู่
                      </button>
                    ) : isUnlocked ? (
                      <button
                        type="button"
                        onClick={() => onEquipTitle(t.id)}
                        className="min-h-[38px] px-3 rounded-lg bg-[#1D2420] hover:bg-[#313B35] text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                      >
                        สวมใส่
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1 min-h-[38px] px-2.5 rounded-lg bg-[#E6DFD1] text-[#6B6252] text-[11px] font-semibold whitespace-nowrap">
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
