import React from 'react';
import {
  PixelBrushIcon,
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
import { FullscreenButton } from './FullscreenButton';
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
  onOpenWardrobe?: () => void;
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
  onOpenWardrobe,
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
      : 'text-[#fff4d9]';

  const isLowHp = healthPct <= 25;

  return (
    <header className="bg-gradient-to-b from-[#1c1513] to-[#140f0e] border-b-2 border-[#5b493b] px-3 py-2.5 select-none shrink-0 text-[#f3ead8]">
      {/* Row 1: Character Identity + Grouped Speed & Utility Controls */}
      <div className="flex items-start sm:items-center justify-between gap-2 flex-wrap">
        <div className="min-w-[145px] flex-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            {adminLevel >= 1 && (
              <span
                title={`${ADMIN_LEVEL_INFO[adminLevel]?.badge || 'Admin'} (Lv.${adminLevel})`}
                className="inline-flex items-center"
              >
                <AdminRankEmblem level={adminLevel} size="sm" />
              </span>
            )}
            <h1 className={`font-xian text-base font-bold truncate ${nameColorClass}`}>
              {gameState.characterName}
            </h1>
            <span className="px-1.5 py-0.5 rounded-[3px] bg-[#14353e] border border-[#4ca9a6]/65 text-[10px] font-bold text-[#a9f5ef] truncate max-w-[165px]">
              {statusLabel}
            </span>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap text-[11px] text-[#b8a896] mt-1">
            <button
              type="button"
              onClick={onOpenTitles}
              title="จัดการฉายา"
              className={
                titleStyle?.hasDragonAura
                  ? 'inline-flex items-center gap-0.5 cursor-pointer max-w-full overflow-hidden'
                  : `inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-[3px] border text-[10px] font-bold transition-colors cursor-pointer max-w-full overflow-hidden ${
                      titleStyle
                        ? titleStyle.badgeClass
                        : 'bg-[#241c18] border-[#665445] text-[#d6c6b2] hover:border-[#d8b261]'
                    }`
              }
            >
              {titleStyle?.hasDragonAura && hasEquippedTitle ? (
                <TitleBadge
                  label={activeTitle?.name || gameState.title}
                  style={titleStyle}
                  brackets
                  className="text-[10px] max-w-[140px]"
                />
              ) : (
                <span className="truncate">
                  {hasEquippedTitle ? `«${activeTitle?.name || gameState.title}»` : 'ไม่มีฉายา'}
                </span>
              )}
              <PixelChevronDownIcon className="w-2.5 h-2.5 shrink-0" />
            </button>
            {onOpenWardrobe && (
              <button
                type="button"
                onClick={onOpenWardrobe}
                title="เปลี่ยนชุด อาภรณ์ สัตว์เลี้ยงวิญญาณ ทรงผม และเอฟเฟกต์พลังเซียน"
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[3px] border border-[#d6ae5a]/70 bg-[#2b2016] hover:bg-[#3a2a1c] text-[10px] font-bold text-[#f6d992] transition-colors cursor-pointer"
              >
                <PixelBrushIcon className="w-2.5 h-2.5 shrink-0" />
                <span>แต่งกาย</span>
              </button>
            )}
            <span
              className="font-num text-[#efe4d0] whitespace-nowrap"
              title={
                gameState.lifespanRevealed
                  ? 'อายุขัยแท้จริงของท่าน'
                  : 'ยังไม่สามารถล่วงรู้อายุขัยได้จนกว่าจะบรรลุขั้นเซียนหรือใช้ตำราดูชะตา'
              }
            >
              อายุ {gameState.ageYears} ปี {gameState.ageMonths} ด. /{' '}
              <span className="text-[#e8c468] font-semibold">{lifespanDisplay}</span>
            </span>
            <span className="whitespace-nowrap text-[#a39484]">· {season}</span>
          </div>
        </div>

        {/* Connected Speed Strip & Compact Utility Cluster */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div className="inline-flex items-center gap-0.5 p-0.5 rounded-[4px] bg-[#110c0b] border border-[#59493d]">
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
              className={`min-h-[30px] min-w-[30px] px-1.5 rounded-[3px] text-xs font-semibold flex items-center justify-center transition-colors ${
                timeControlsDisabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
              } ${
                speed === 0
                  ? 'bg-[#5a1f1f] text-[#ffe8a8] border border-[#e2bc6b]/80 shadow-[inset_0_1px_0_rgba(255,240,200,0.2)]'
                  : 'bg-[#211916] text-[#d6c6b2] hover:bg-[#2f231e]'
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
                className={`min-h-[30px] px-2 rounded-[3px] text-xs font-num font-bold flex items-center gap-0.5 transition-colors whitespace-nowrap ${
                  timeControlsDisabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
                } ${
                  speed === spd
                    ? 'bg-[#5a1f1f] text-[#ffe8a8] border border-[#e2bc6b]/80 shadow-[inset_0_1px_0_rgba(255,240,200,0.2)]'
                    : 'bg-[#211916] text-[#d6c6b2] hover:bg-[#2f231e]'
                }`}
              >
                {speed === spd && <PixelPlayIcon className="w-2.5 h-2.5 text-[#f3cf76]" />}
                {spd}x
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1">
            {onToggleBgm && (
              <button
                type="button"
                onClick={onToggleBgm}
                title={bgmEnabled ? 'ปิดเพลงพื้นหลัง' : 'เปิดเพลงพื้นหลัง'}
                className={`min-h-[32px] min-w-[32px] rounded-[4px] border-[1.5px] flex items-center justify-center transition-colors cursor-pointer ${
                  bgmEnabled
                    ? 'border-[#6ad6cf] bg-[#143740] text-[#b4fff9] shadow-[0_2px_0_#09171c] hover:bg-[#1b4954]'
                    : 'wox-btn text-[#8a7c6e]'
                }`}
              >
                <PixelNoteIcon className={`w-3.5 h-3.5 ${bgmEnabled ? '' : 'opacity-50'}`} />
              </button>
            )}
            <button
              type="button"
              onClick={onToggleSound}
              title={gameState.soundEnabled ? 'ปิดเสียง' : 'เปิดเสียง'}
              className={`wox-btn min-h-[32px] min-w-[32px] flex items-center justify-center cursor-pointer ${
                gameState.soundEnabled ? 'text-[#e2bc6b]' : 'text-[#8a7c6e]'
              }`}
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
              className="wox-btn min-h-[32px] min-w-[32px] text-[#e2bc6b] flex items-center justify-center cursor-pointer"
            >
              <PixelGearIcon className="w-3.5 h-3.5" />
            </button>
            <FullscreenButton variant="hud" />
            <button
              type="button"
              onClick={onSwitchCharacter}
              title="สลับตัวละคร"
              className="wox-btn min-h-[32px] min-w-[32px] text-[#f3ead8] flex items-center justify-center cursor-pointer"
            >
              <PixelSwapIcon className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Row 2: Role-Adaptive Progress Bar + Health Bar */}
      <div className="grid grid-cols-2 gap-2.5 mt-2.5">
        <div title={leftBarTitle} data-qi-overcap={isCultivator && qiProgress.isOverCap ? 'true' : 'false'}>
          <div className="flex items-center justify-between gap-1 text-[11px] mb-1">
            <span className="font-semibold text-[#99eae5] truncate">{leftBarLabel}</span>
            <span className="font-num font-semibold text-[#e8c468] shrink-0 text-[10px]">{leftBarRight}</span>
          </div>
          <div
            className={`h-2.5 wox-progress-track ${
              isCultivator && qiProgress.isOverCap ? leftBarTrackClass : ''
            } transition-shadow duration-300`}
          >
            <div
              className={`h-full transition-all duration-200 ${
                isCultivator && qiProgress.isOverCap
                  ? leftBarColor
                  : isCultivator && qiProgress.isReadyToBreakthrough
                    ? leftBarColor
                    : leftBarColor === 'bg-[#2c6b59]'
                      ? 'wox-progress-fill'
                      : leftBarColor === 'bg-[#9B6318]' || leftBarColor === 'bg-[#8E6F2B]' || leftBarColor === 'bg-[#8A5A1B]'
                        ? 'wox-progress-fill-gold'
                        : leftBarColor
              }`}
              style={{ width: `${leftBarPct}%` }}
            />
            {/* Quarter milestone ticks */}
            <div className="pointer-events-none absolute inset-0 flex justify-evenly">
              <span className="w-px h-full bg-black/30" />
              <span className="w-px h-full bg-black/30" />
              <span className="w-px h-full bg-black/30" />
            </div>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between text-[11px] mb-1">
            <span className={`font-semibold flex items-center gap-1 ${isLowHp ? 'text-[#ff7878] font-bold' : 'text-[#ef8a7f]'}`}>
              <PixelHeartIcon className="w-3.5 h-3.5" /> สุขภาพ
            </span>
            <span className={`font-num text-[10px] font-semibold ${isLowHp ? 'text-[#ff7878]' : 'text-[#f3ead8]'}`}>
              {gameState.health}/{gameState.maxHealth}
            </span>
          </div>
          <div className={`h-2.5 wox-progress-track ${isLowHp ? 'wox-low-hp-pulse border-[#e05252]' : ''}`}>
            <div
              className="wox-progress-fill-crimson"
              style={{ width: `${healthPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Row 3: 5 Core Stats in Dark-Lacquer Recessed Tiles */}
      <div className="grid grid-cols-5 gap-1.5 mt-2.5 pt-2 border-t border-[#42352c] text-center">
        {statOrder.map((key) => {
          const base = gameState.stats[key];
          const total = effStats[key];
          const bonus = total - base;
          return (
            <div
              key={key}
              className="rounded-[4px] bg-[#120d0c] border border-[#4a3d33] py-1 px-0.5 leading-tight shadow-[inset_0_1px_2px_rgba(0,0,0,0.5)]"
            >
              <div className="text-[10px] font-medium text-[#ad9d8c]">{STAT_LABELS[key]}</div>
              <div className="text-xs font-bold font-num text-[#fff4dc] mt-0.5">
                {total}
                {bonus > 0 && (
                  <span className="text-[9px] font-semibold text-[#7cece4] ml-0.5">+{bonus}</span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Row 4: Currencies, Fame, Report/Ticket & Role-Gated Staff Controls */}
      <div className="flex items-center justify-between gap-2 flex-wrap mt-2 pt-2 border-t border-[#42352c] text-[11px] text-[#c7b8a6]">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[3px] bg-[#241b11] border border-[#8f6c2c] font-num font-bold text-[#f7d983]">
            <PixelCoinIcon className="w-3.5 h-3.5" />
            {gameState.silver.toLocaleString()}
          </span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[3px] bg-[#102b32] border border-[#3e8f96] font-num font-bold text-[#8ef7ef]">
            <PixelStoneIcon className="w-3.5 h-3.5" />
            {gameState.spiritStones.toLocaleString()}
          </span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[3px] bg-[#261a14] border border-[#7c5c3e] font-num font-semibold text-[#ebd09c]">
            <PixelMedalIcon className="w-3.5 h-3.5" />
            {gameState.fame.toLocaleString()}
          </span>
          {(gameState.karma !== 0 || gameState.cultivationPath === 'demonic') && (
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-[3px] border font-num font-semibold ${
                (gameState.karma ?? 0) < 0
                  ? 'bg-[#38131d] border-[#b04462] text-[#ffb3c6]'
                  : 'bg-[#122e30] border-[#3d8b85] text-[#92f0e4]'
              }`}
              title="ค่าความดี (ติดลบเมื่อฝึกวิชามาร เร่งปราณเร็วขึ้นแต่เสี่ยงธาตุไฟเข้าแทรก)"
            >
              ความดี {gameState.karma ?? 0}
            </span>
          )}
          {gameState.breakthroughPillBonus > 0 && (
            <span className="px-2 py-0.5 rounded-[3px] bg-[#36260d] border border-[#d8b454] text-[10px] font-bold text-[#ffe699] whitespace-nowrap">
              ทะลวง +{gameState.breakthroughPillBonus}%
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
              className="wox-btn inline-flex items-center gap-1 px-2 py-1 text-[10px] font-semibold text-[#f3cf76] cursor-pointer whitespace-nowrap"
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
              className="wox-btn inline-flex items-center gap-1 px-2 py-1 text-[10px] font-bold text-[#99eae5] cursor-pointer whitespace-nowrap"
            >
              <PixelScrollIcon className="w-3.5 h-3.5" />
              อัปเดต
            </button>
          )}
          {onOpenTickets && (
            <button
              type="button"
              onClick={onOpenTickets}
              className="wox-btn inline-flex items-center gap-1 px-2 py-1 text-[10px] font-bold text-[#e2d4c2] cursor-pointer whitespace-nowrap"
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
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-[4px] border-2 text-[10px] font-bold transition-colors cursor-pointer whitespace-nowrap ${adminRankStyle.badgeClass}`}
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
