import React from 'react';
import {
  PixelChevronDownIcon,
  PixelCoinIcon,
  PixelGearIcon,
  PixelGiftIcon,
  PixelHeartIcon,
  PixelMedalIcon,
  PixelNoteIcon,
  PixelPauseIcon,
  PixelPlayIcon,
  PixelScrollIcon,
  PixelShieldIcon,
  PixelSoundOffIcon,
  PixelSoundOnIcon,
  PixelStoneIcon,
  PixelSwapIcon,
  PixelTicketIcon,
} from './PixelIcons';
import {
  ADMIN_LEVEL_INFO,
  CULTIVATION_STAGES,
  getOfficialRankMeta,
  getSeasonForMonth,
  getTitleById,
  STAT_LABELS,
} from '../data/lore';
import { getCharacterStatusLabel, getEffectiveStats } from '../engine/gameEngine';
import { computeQiProgress } from '../utils/hudHelpers';
import { getAdminRankVisualStyle, getTitleVisualStyle } from '../utils/titleStyles';
import { TitleBadge } from './TitleBadge';
import { AdminRankEmblem } from './AdminRankBadge';
import { AdminLevel, GameSpeed, GameState, OfficialRankLevel, StatKey } from '../types/game';

interface TopHudProps {
  gameState: GameState;
  speed: GameSpeed;
  adminLevel?: AdminLevel;
  bgmEnabled?: boolean;
  timeControlsDisabled?: boolean;
  timeControlsLockReason?: string;
  onSetSpeed: (speed: GameSpeed) => void;
  onToggleSound: () => void;
  onToggleBgm?: () => void;
  onSwitchCharacter: () => void;
  onOpenTitles: () => void;
  onOpenSettings: () => void;
  onOpenTickets?: () => void;
  onOpenAdmin?: () => void;
  onOpenUpdates?: () => void;
  onOpenRedeemCode?: () => void;
}

export const TopHud: React.FC<TopHudProps> = ({
  gameState,
  speed,
  adminLevel = 0,
  bgmEnabled = true,
  timeControlsDisabled = false,
  timeControlsLockReason,
  onSetSpeed,
  onToggleSound,
  onToggleBgm,
  onSwitchCharacter,
  onOpenTitles,
  onOpenSettings,
  onOpenTickets,
  onOpenAdmin,
  onOpenUpdates,
  onOpenRedeemCode,
}) => {
  const stage = CULTIVATION_STAGES[gameState.realmIndex] || CULTIVATION_STAGES[0];
  const nextStage = CULTIVATION_STAGES[gameState.realmIndex + 1];
  const effStats = getEffectiveStats(gameState);
  const season = getSeasonForMonth(gameState.ageMonths);
  const statusLabel = getCharacterStatusLabel(gameState);
  const activeTitle = gameState.equippedTitleId
    ? getTitleById(gameState.equippedTitleId)
    : undefined;
  const hasEquippedTitle = Boolean(gameState.title && activeTitle);
  const titleStyle = hasEquippedTitle && activeTitle ? getTitleVisualStyle(activeTitle) : null;

  const isCultivator = Boolean(gameState.cultivationUnlocked);
  const officialMeta =
    (!isCultivator || Boolean(gameState.dualPathGranted)) && gameState.officialRank > 0
      ? getOfficialRankMeta(gameState.officialRank as OfficialRankLevel)
      : undefined;

  const qiProgress = computeQiProgress(gameState.qi, stage.qiRequired, Boolean(nextStage));
  const isDemonicPath = gameState.cultivationPath === 'demonic';
  const healthPct = Math.min(100, Math.round((gameState.health / gameState.maxHealth) * 100));

  let leftBarLabel = 'ปราณพลัง';
  let leftBarLabelClass = 'font-semibold text-[#2c6b59]';
  let leftBarRight = `${Math.round(gameState.qi).toLocaleString()}/${stage.qiRequired.toLocaleString()} (${qiProgress.rawPct}%)`;
  let leftBarRightClass = 'font-num text-[#1d2724]';
  let leftBarPct = qiProgress.barWidthPct;
  let leftBarTrackClass = 'bg-[#c9d6cf]';
  let leftBarColor = 'bg-[#2c6b59]';
  let leftBarTitle: string | undefined = undefined;

  if (isCultivator && qiProgress.isOverCap) {
    leftBarLabel = 'ปราณล้นทะลัก · พร้อมทะลวง!';
    leftBarLabelClass = isDemonicPath
      ? 'font-bold text-[#9f1239]'
      : 'font-bold text-[#8a5a08]';
    leftBarRight = `${Math.round(gameState.qi).toLocaleString()}/${stage.qiRequired.toLocaleString()} (${qiProgress.rawPct}%)`;
    leftBarRightClass = isDemonicPath
      ? 'font-num font-bold text-[#9f1239]'
      : 'font-num font-bold text-[#8a5a08]';
    leftBarTrackClass = isDemonicPath
      ? 'bg-[#2e1024] wox-qi-overcap-track-demonic'
      : 'bg-[#2a3b3c] wox-qi-overcap-track';
    leftBarColor = isDemonicPath ? 'wox-qi-overcap-demonic' : 'wox-qi-overcap-bar';
    leftBarTitle = `ปราณสะสมเกินเพดานชั่วคราว +${qiProgress.overflowQi.toLocaleString()} (${qiProgress.rawPct}%) สามารถเข้าพิธีทะลวงด่านขั้นถัดไปได้ทันที`;
  } else if (isCultivator && qiProgress.isReadyToBreakthrough) {
    leftBarLabel = 'ปราณเต็มเปี่ยม · พร้อมทะลวง';
    leftBarLabelClass = isDemonicPath
      ? 'font-bold text-[#9f1239]'
      : 'font-bold text-[#1e5b45]';
    leftBarColor = isDemonicPath
      ? 'bg-gradient-to-r from-[#881337] to-[#c026d3]'
      : 'bg-gradient-to-r from-[#2c6b59] to-[#c9952b]';
    leftBarTitle = 'ปราณเต็ม 100% พร้อมเข้าพิธีทะลวงขั้นถัดไป';
  }

  if (!isCultivator) {
    leftBarLabelClass = 'font-semibold text-[#2c6b59]';
    leftBarRightClass = 'font-num text-[#1d2724]';
    leftBarTrackClass = 'bg-[#c9d6cf]';
    leftBarTitle = undefined;
    if (gameState.royalSuccession?.isRoyal && gameState.officialRank === 0) {
      const isMonarch =
        gameState.royalSuccession.royalRole === 'emperor' ||
        gameState.royalSuccession.royalRole === 'empress';
      if (isMonarch) {
        const mandate = Math.round(gameState.royalSuccession.mandateOfHeaven ?? 75);
        leftBarLabel = 'อาณัติสวรรค์';
        leftBarRight = `${mandate}/100`;
        leftBarPct = Math.min(100, mandate);
        leftBarColor = 'bg-[#9B6318]';
      } else {
        const tier = gameState.royalSuccession.royalRankTier || 1;
        const caps: Record<number, number> = { 1: 20, 2: 100, 3: 250, 4: 500, 5: 999 };
        const cap = caps[tier] || 20;
        const inf = Math.floor(gameState.royalSuccession.royalInfluence ?? 10);
        leftBarLabel = 'อิทธิพล';
        leftBarRight = `${inf}/${cap}`;
        leftBarPct = Math.min(100, Math.round((inf / cap) * 100));
        leftBarColor = 'bg-[#8E6F2B]';
      }
    } else if (officialMeta) {
      if (gameState.officialRank === 1) {
        leftBarLabel = 'ผลงานราชการ';
        leftBarRight = 'สูงสุด (ขั้น 1)';
        leftBarPct = 100;
      } else {
        const mer = Math.round(gameState.officialMerit || 0);
        const req = officialMeta.meritToPromote;
        leftBarPct = Math.min(100, Math.round((mer / req) * 100));
        leftBarLabel = 'ผลงานราชการ';
        leftBarRight = `${mer}/${req} (${leftBarPct}%)`;
      }
      leftBarColor = 'bg-[#8A5A1B]';
    } else if (gameState.ageYears < 15) {
      leftBarPct = Math.min(100, Math.round((gameState.ageYears / 15) * 100));
      leftBarLabel = 'วัยเยาว์ · เตรียมตรวจราก/สอบ';
      leftBarRight = `${gameState.ageYears}/15 ปี`;
      leftBarColor = 'bg-[#5A755E]';
    } else {
      leftBarLabel = gameState.spiritRoot?.hasRoot ? 'รากปราณพร้อม (รอคัมภีร์)' : 'ชีวิตชาวบ้าน';
      leftBarRight = `ภูมิปัญญาเรียน ${gameState.studyScore ?? 0}`;
      leftBarPct = Math.min(100, (gameState.studyScore ?? 0) * 5);
      leftBarColor = 'bg-[#7A6855]';
    }
  }

  const lifespanDisplay = gameState.lifespanRevealed ? `${gameState.maxLifespan} ปี` : '???';

  const statOrder: StatKey[] = ['body', 'wisdom', 'mind', 'charm', 'luck'];
  const adminBadge = adminLevel >= 1 ? ADMIN_LEVEL_INFO[adminLevel]?.badge : '';
  const adminRankStyle = getAdminRankVisualStyle(adminLevel);
  const nameColorClass = titleStyle
    ? titleStyle.nameColorClass
    : adminLevel >= 1
      ? adminRankStyle.nameColorClass
      : 'text-[#1D2420]';

  return (
    <header className="bg-[#f6f9f6] border-b border-[#c9d6cf] px-3 py-2.5 select-none shrink-0">
      {/* Row 1: Character Identity + Time Controls */}
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            {adminLevel >= 1 && (
              <span
                title={`${ADMIN_LEVEL_INFO[adminLevel]?.badge || 'Admin'} (Lv.${adminLevel})`}
                className="inline-flex items-center"
              >
                <AdminRankEmblem level={adminLevel} size="sm" />
              </span>
            )}
            <h1 className={`text-base font-bold truncate ${nameColorClass}`}>
              {gameState.characterName}
            </h1>
            <span className="text-xs font-semibold text-[#2c6b59] truncate">
              {statusLabel}
            </span>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap text-[11px] text-[#56655f] mt-0.5">
            <button
              type="button"
              onClick={onOpenTitles}
              title="จัดการฉายา"
              className={
                titleStyle?.hasDragonAura
                  ? 'inline-flex items-center gap-0.5 cursor-pointer max-w-[215px]'
                  : `inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded border text-[10px] font-bold transition-colors cursor-pointer max-w-[160px] ${
                      titleStyle
                        ? titleStyle.badgeClass
                        : 'bg-[#e9efea] border-[#c9d6cf] text-[#56655f] hover:bg-[#dce7df]'
                    }`
              }
            >
              {titleStyle?.hasDragonAura && hasEquippedTitle ? (
                <TitleBadge
                  label={activeTitle?.name || gameState.title}
                  style={titleStyle}
                  brackets
                  className="text-[10px] max-w-[195px]"
                />
              ) : (
                <span className="truncate">
                  {hasEquippedTitle ? `«${activeTitle?.name || gameState.title}»` : 'ไม่มีฉายา'}
                </span>
              )}
              <PixelChevronDownIcon className="w-2.5 h-2.5 shrink-0" />
            </button>
            <span
              className="font-num text-[#1d2724] whitespace-nowrap"
              title={
                gameState.lifespanRevealed
                  ? 'อายุขัยแท้จริงของท่าน'
                  : 'ยังไม่สามารถล่วงรู้อายุขัยได้จนกว่าจะบรรลุขั้นเซียนหรือใช้ตำราดูชะตา'
              }
            >
              อายุ {gameState.ageYears} ปี {gameState.ageMonths} เดือน /{' '}
              <span className="text-[#7a5a0c] font-semibold">{lifespanDisplay}</span>
            </span>
            <span className="whitespace-nowrap">· {season}</span>
          </div>
        </div>

        {/* Speed & Utility Controls */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            disabled={timeControlsDisabled}
            aria-disabled={timeControlsDisabled}
            data-testid="speed-btn-0"
            onClick={() => {
              if (timeControlsDisabled || speed === 0) return;
              onSetSpeed(0);
            }}
            title={timeControlsDisabled ? timeControlsLockReason || 'กำลังเปลี่ยนฉากหรือประมวลผลเวลา...' : 'หยุดเวลา'}
            className={`min-h-[34px] min-w-[34px] px-2 rounded-[3px] border-2 text-xs font-semibold flex items-center justify-center transition-colors ${
              timeControlsDisabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
            } ${
              speed === 0
                ? 'bg-[#1d2724] text-[#f6f9f6] border-[#1d2724] shadow-[inset_0_0_0_1px_#f6f9f6]'
                : 'wox-btn'
            }`}
          >
            <PixelPauseIcon className="w-3.5 h-3.5" />
          </button>
          {([1, 2, 5] as GameSpeed[]).map((spd) => (
            <button
              key={spd}
              type="button"
              disabled={timeControlsDisabled}
              aria-disabled={timeControlsDisabled}
              data-testid={`speed-btn-${spd}`}
              onClick={() => {
                if (timeControlsDisabled || speed === spd) return;
                onSetSpeed(spd);
              }}
              title={
                timeControlsDisabled
                  ? timeControlsLockReason || 'กำลังเปลี่ยนฉากหรือประมวลผลเวลา...'
                  : `ความเร็ว ${spd}x`
              }
              className={`min-h-[34px] px-2 rounded-[3px] border-2 text-xs font-num font-bold flex items-center gap-1 transition-colors whitespace-nowrap ${
                timeControlsDisabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
              } ${
                speed === spd
                  ? 'bg-[#1d2724] text-[#f6f9f6] border-[#1d2724] shadow-[inset_0_0_0_1px_#f6f9f6]'
                  : 'wox-btn'
              }`}
            >
              {speed === spd && <PixelPlayIcon className="w-2.5 h-2.5" />}
              {spd}x
            </button>
          ))}
          {onToggleBgm && (
            <button
              type="button"
              onClick={onToggleBgm}
              title={bgmEnabled ? 'ปิดเพลงพื้นหลัง' : 'เปิดเพลงพื้นหลัง'}
              className={`min-h-[34px] min-w-[34px] rounded-[3px] border-2 flex items-center justify-center transition-colors cursor-pointer ${
                bgmEnabled
                  ? 'border-[#2c6b59] bg-[#e3f0ea] text-[#1e5b45] shadow-[0_2px_0_#8fb0a1] hover:bg-[#d5e8df]'
                  : 'wox-btn text-[#8b928e]'
              }`}
            >
              <PixelNoteIcon className={`w-3.5 h-3.5 ${bgmEnabled ? '' : 'opacity-45'}`} />
            </button>
          )}
          <button
            type="button"
            onClick={onToggleSound}
            title={gameState.soundEnabled ? 'ปิดเสียง' : 'เปิดเสียง'}
            className="wox-btn min-h-[34px] min-w-[34px] text-[#3e4c46] flex items-center justify-center cursor-pointer"
          >
            {gameState.soundEnabled ? (
              <PixelSoundOnIcon className="w-3.5 h-3.5" />
            ) : (
              <PixelSoundOffIcon className="w-3.5 h-3.5" />
            )}
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            title="ตั้งค่าเกม"
            className="wox-btn min-h-[34px] min-w-[34px] text-[#3e4c46] flex items-center justify-center cursor-pointer"
          >
            <PixelGearIcon className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onSwitchCharacter}
            title="สลับตัวละคร"
            className="wox-btn min-h-[34px] min-w-[34px] text-[#1d2724] flex items-center justify-center cursor-pointer"
          >
            <PixelSwapIcon className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Row 2: Role-Adaptive Progress Bar + Health Bar */}
      <div className="grid grid-cols-2 gap-2.5 mt-2">
        <div title={leftBarTitle} data-qi-overcap={isCultivator && qiProgress.isOverCap ? 'true' : 'false'}>
          <div className="flex items-center justify-between gap-1 text-[11px] mb-0.5">
            <span className={`${leftBarLabelClass} truncate`}>{leftBarLabel}</span>
            <span className={`${leftBarRightClass} shrink-0`}>{leftBarRight}</span>
          </div>
          <div className={`h-2 rounded ${leftBarTrackClass} overflow-hidden transition-shadow duration-300`}>
            <div
              className={`h-full ${leftBarColor} transition-all duration-200`}
              style={{ width: `${leftBarPct}%` }}
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between text-[11px] mb-0.5">
            <span className="font-semibold text-[#a8352a] flex items-center gap-1">
              <PixelHeartIcon className="w-3.5 h-3.5" /> สุขภาพ
            </span>
            <span className="font-num text-[#1d2724]">
              {gameState.health}/{gameState.maxHealth}
            </span>
          </div>
          <div className="h-2 rounded bg-[#c9d6cf] overflow-hidden">
            <div
              className="h-full bg-[#a8352a] transition-all duration-200"
              style={{ width: `${healthPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Row 3: 5 Core Stats */}
      <div className="grid grid-cols-5 gap-1.5 mt-2 pt-2 border-t border-[#c9d6cf] text-center">
        {statOrder.map((key) => {
          const base = gameState.stats[key];
          const total = effStats[key];
          const bonus = total - base;
          return (
            <div key={key} className="leading-tight">
              <div className="text-[10px] text-[#56655f]">{STAT_LABELS[key]}</div>
              <div className="text-xs font-bold font-num text-[#1d2724]">
                {total}
                {bonus > 0 && (
                  <span className="text-[10px] font-medium text-[#2c6b59]">(+{bonus})</span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Row 4: Currencies, Fame, Report/Ticket & Role-Gated Staff Controls */}
      <div className="flex items-center justify-between gap-2 flex-wrap mt-1.5 pt-1.5 border-t border-[#EAE2D3] text-[11px] text-[#55605A]">
        <div className="flex items-center gap-3 flex-wrap">
          <span className="inline-flex items-center gap-1 font-num font-semibold text-[#1D2420]">
            <PixelCoinIcon className="w-3.5 h-3.5" />
            {gameState.silver} ตำลึง
          </span>
          <span className="inline-flex items-center gap-1 font-num font-semibold text-[#1E5B45]">
            <PixelStoneIcon className="w-3.5 h-3.5" />
            {gameState.spiritStones} หินวิญญาณ
          </span>
          <span className="inline-flex items-center gap-1 font-num font-semibold text-[#9B6318]">
            <PixelMedalIcon className="w-3.5 h-3.5" />
            ชื่อเสียง {gameState.fame}
          </span>
          {(gameState.karma !== 0 || gameState.cultivationPath === 'demonic') && (
            <span
              className={`inline-flex items-center gap-1 font-num font-semibold ${
                (gameState.karma ?? 0) < 0 ? 'text-[#9F1239]' : 'text-[#1E5B45]'
              }`}
              title="ค่าความดี (ติดลบเมื่อฝึกวิชามาร เร่งปราณเร็วขึ้นแต่เสี่ยงธาตุไฟเข้าแทรก)"
            >
              ความดี {gameState.karma ?? 0}
            </span>
          )}
          {gameState.breakthroughPillBonus > 0 && (
            <span className="text-[10px] font-semibold text-[#1E5B45] whitespace-nowrap">
              โบนัสทะลวง +{gameState.breakthroughPillBonus}%
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0 ml-auto">
          {onOpenRedeemCode && (
            <button
              type="button"
              data-testid="hud-redeem-code-btn"
              onClick={onOpenRedeemCode}
              title="กรอกโค้ดรับของรางวัล"
              className="wox-btn inline-flex items-center gap-1 px-2 py-1 text-[10px] font-semibold text-[#8a5410] cursor-pointer whitespace-nowrap"
            >
              <PixelGiftIcon className="w-3.5 h-3.5" />
              กรอกโค้ด
            </button>
          )}
          {onOpenUpdates && (
            <button
              type="button"
              onClick={onOpenUpdates}
              title="ดูบันทึกการอัปเดตล่าสุด"
              className="wox-btn inline-flex items-center gap-1 px-2 py-1 text-[10px] font-semibold text-[#2c6b59] cursor-pointer whitespace-nowrap"
            >
              <PixelScrollIcon className="w-3.5 h-3.5" />
              อัปเดต
            </button>
          )}
          {onOpenTickets && (
            <button
              type="button"
              onClick={onOpenTickets}
              className="wox-btn inline-flex items-center gap-1 px-2 py-1 text-[10px] font-semibold text-[#4B554E] cursor-pointer whitespace-nowrap"
            >
              <PixelTicketIcon className="w-3.5 h-3.5" />
              {adminLevel >= 1 ? 'ระบบตั๋ว' : 'รายงาน / ตั๋ว'}
            </button>
          )}
          {/* Level 1-8: Admin / Helper Panel button (Lv.1 opens Staff Roster tab; Lv.2-8 full panel) */}
          {adminLevel >= 1 && onOpenAdmin && (
            <button
              type="button"
              onClick={onOpenAdmin}
              title={`แผงทีมงาน (${adminBadge})`}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-[3px] border-2 text-[10px] font-bold transition-colors cursor-pointer whitespace-nowrap ${adminRankStyle.badgeClass}`}
            >
              <PixelShieldIcon className="w-3.5 h-3.5 shrink-0" />
              {adminBadge}
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
