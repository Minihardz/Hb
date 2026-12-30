import React, { useState } from 'react';
import {
  PixelAlertIcon,
  PixelCheckIcon,
  PixelCloseIcon,
  PixelCourtPortrait,
  PixelGradCapIcon,
  PixelHandshakeIcon,
  PixelNavigationIcon,
  PixelRoyalCrownIcon,
  PixelScrollIcon,
  PixelSwordIcon,
} from '../PixelIcons';
import {
  DYNASTY_EDICTS,
  EMPEROR_COMMANDS,
  EMPEROR_MONTHLY_ACTIVITIES,
  EXAM_HONOR_META,
  EXAM_TIER_META,
  IMPERIAL_PETITIONS,
  OFFICIAL_BRANCH_META,
  OFFICIAL_EXAM_MAX_AGE,
  ROYAL_COMMANDS,
  ROYAL_HANDICRAFTS,
  ROYAL_MONTHLY_ACTIVITIES,
  ROYAL_RANK_LADDER,
  getExamTierMeta,
  getOfficialRankMeta,
} from '../../data/lore';
import {
  canFoundNewDynasty,
  canVisitLocation,
  getActiveCourtCase,
  getDynastyPeerageLabel,
  getEffectiveStats,
  getGeneralBetrayalMetrics,
  getImperialExamOdds,
  getOfficialPromotionStatus,
  getOfficialSalarySummary,
  getRoyalPowerScore,
  getRoyalRankPromotionInfo,
  getRoyalSiblingOdds,
  getRoyalSlanderSuccessChance,
  getRoyalThroneChallengeOdds,
} from '../../engine/gameEngine';
import {
  GameState,
  LocationId,
  OfficialBranch,
  OfficialExamTier,
  OfficialRankLevel,
  RoyalCommandId,
  RoyalCourtMember,
  RoyalFactionId,
  RoyalHandicraftId,
  RoyalMonthlyActivityId,
} from '../../types/game';
import { LegacyDynastySystemPanel } from '../legacy/LegacyDynastySystemPanel';
import type { HouseOfLegacyHandlers } from '../legacy/legacyActionsType';

interface RoyalCourtTabProps {
  gameState: GameState;
  // Official / Exam handlers
  onPromoteOfficial?: () => void;
  onAttemptExam?: (targetTier: Exclude<OfficialExamTier, 0>) => void;
  onDrawCourtCase?: () => void;
  onResolveCourtCase?: (choiceId: string) => void;
  onConductRelief?: () => void;
  onAttendAudience?: () => void;
  onCollectGraft?: () => void;
  onSwitchOfficialBranch?: (branch: OfficialBranch) => void;
  onResignOfficial?: () => void;
  onTravelToLocation?: (locationId: LocationId) => void;
  // Royal Court Depth handlers
  onAttemptRoyalRankPromote?: () => void;
  onSetRoyalMonthlyActivity?: (activity: RoyalMonthlyActivityId) => void;
  onToggleRoyalCourtLife?: (enabled: boolean) => void;
  onExecuteRoyalCommand?: (commandId: RoyalCommandId) => void;
  onInteractRoyalCourtMember?: (memberId: RoyalCourtMember['id']) => void;
  onWooRoyalFaction?: (factionId: RoyalFactionId) => void;
  onCraftRoyalHandicraft?: (craftId: RoyalHandicraftId) => void;
  onPresentRoyalHandicraft?: (craftId: RoyalHandicraftId, target: 'throne' | RoyalFactionId) => void;
  // Succession & Monarch Reign handlers
  onBuildRoyalCourtSupport?: () => void;
  onInteractRoyalSibling?: (siblingId: string, action: 'ally' | 'scheme' | 'duel') => void;
  onAttemptThroneSuccession?: (method: 'coup' | 'duel' | 'claim_succession') => void;
  onManageRoyalGeneral?: (action: 'reward' | 'replace') => void;
  onClaimCrownHeir?: () => void;
  onFoundNewDynasty?: (customName?: string) => void;
  onIssueImperialEdict?: (edictId: 'tax_cut' | 'levy_tax' | 'drill_army' | 'purge_corrupt') => void;
  onCollectDynastyTax?: () => void;
  onTransferDynastyTreasury?: (direction: 'to_personal' | 'to_treasury', amount?: number) => void;
  onLaunchDynastyCampaign?: () => void;
  onDesignateCrownHeir?: (heirId: string) => void;
  onDrawImperialPetition?: () => void;
  onResolveImperialPetition?: (choiceId: string) => void;
  onManageImperialFaction?: (factionId: RoyalFactionId, mode: 'reward' | 'curb') => void;
  onTutorCrownHeir?: () => void;
  onSetImperialEraName?: (eraName: string) => void;
  legacyActions?: HouseOfLegacyHandlers;
}

type RoyalSubTab =
  | 'rank'
  | 'provinces'
  | 'court'
  | 'residence'
  | 'commands'
  | 'crafts'
  | 'schemes'
  | 'path';

const ROYAL_SUB_TABS: { id: RoyalSubTab; label: string }[] = [
  { id: 'rank', label: 'ยศ' },
  { id: 'provinces', label: 'มณฑลและกบฏ' },
  { id: 'court', label: 'ราชสำนัก' },
  { id: 'residence', label: 'ที่พำนัก' },
  { id: 'commands', label: 'คำสั่ง' },
  { id: 'crafts', label: 'งานฝีมือ' },
  { id: 'schemes', label: 'กลอุบาย' },
  { id: 'path', label: 'เส้นทาง' },
];

export const RoyalCourtTab: React.FC<RoyalCourtTabProps> = ({
  gameState,
  onPromoteOfficial,
  onAttemptExam,
  onDrawCourtCase,
  onResolveCourtCase,
  onConductRelief,
  onAttendAudience,
  onCollectGraft,
  onSwitchOfficialBranch,
  onResignOfficial,
  onTravelToLocation,
  onAttemptRoyalRankPromote,
  onSetRoyalMonthlyActivity,
  onToggleRoyalCourtLife,
  onExecuteRoyalCommand,
  onInteractRoyalCourtMember,
  onWooRoyalFaction,
  onCraftRoyalHandicraft,
  onPresentRoyalHandicraft,
  onBuildRoyalCourtSupport,
  onInteractRoyalSibling,
  onAttemptThroneSuccession,
  onManageRoyalGeneral,
  onClaimCrownHeir,
  onFoundNewDynasty,
  onIssueImperialEdict,
  onCollectDynastyTax,
  onTransferDynastyTreasury,
  onLaunchDynastyCampaign,
  onDesignateCrownHeir,
  onDrawImperialPetition,
  onResolveImperialPetition,
  onManageImperialFaction,
  onTutorCrownHeir,
  onSetImperialEraName,
  legacyActions,
}) => {
  const isRoyal = Boolean(gameState.royalSuccession?.isRoyal);
  const [royalSubTab, setRoyalSubTab] = useState<RoyalSubTab>('rank');
  const [expandedFactions, setExpandedFactions] = useState<Record<string, boolean>>({});
  const [expandedCommands, setExpandedCommands] = useState<Record<string, boolean>>({});
  const [showResidenceDetail, setShowResidenceDetail] = useState(false);
  const [showActivityDetail, setShowActivityDetail] = useState(false);
  const [showCourtLifeDetail, setShowCourtLifeDetail] = useState(false);
  const [dynastyNameInput, setDynastyNameInput] = useState('');
  const [eraNameInput, setEraNameInput] = useState('');

  // ============================================================
  // BRANCH A: ROYAL COURT WORKSPACE (WAY OF XIAN EXACT STYLE)
  // ============================================================
  if (isRoyal && gameState.royalSuccession) {
    const royal = gameState.royalSuccession;
    const isMonarch = royal.royalRole === 'emperor' || royal.royalRole === 'empress';
    const isFemale = royal.royalRole === 'princess' || royal.royalRole === 'empress';
    const promo = getRoyalRankPromotionInfo(gameState);
    const currentRankTitle = isMonarch
      ? getDynastyPeerageLabel(gameState)
      : isFemale
        ? promo.currentMeta.femaleTitle
        : promo.currentMeta.maleTitle;
    const nextRankTitle = promo.nextMeta
      ? isFemale
        ? promo.nextMeta.femaleTitle
        : promo.nextMeta.maleTitle
      : null;
    const dynastyName = royal.dynastyName || 'ราชวงศ์ดาราทอง';
    const royalPower = getRoyalPowerScore(gameState);
    const slanderChance = getRoyalSlanderSuccessChance(gameState);
    const activeActivity = royal.monthlyActivity || 'auto';
    const courtLifeEnabled = royal.courtLifeEnabled ?? true;

    const fatherAlive =
      royal.fatherStatus === 'reigning' || royal.fatherStatus === 'ill';
    const fatherStatusLabel =
      royal.fatherStatus === 'reigning'
        ? 'ทรงครองราชย์ (แข็งแรง)'
        : royal.fatherStatus === 'ill'
          ? 'ประชวรหนัก (กำลังอ่อนแอ)'
          : royal.fatherStatus === 'abdicated'
            ? 'สละราชสมบัติแล้ว'
            : royal.fatherStatus === 'deposed'
              ? 'ถูกโค่นล้มจากบัลลังก์'
              : 'เสด็จสวรรคตแล้ว';

    const coupOdds = getRoyalThroneChallengeOdds(gameState, 'coup');
    const duelOdds = getRoyalThroneChallengeOdds(gameState, 'duel');
    const claimOdds = getRoyalThroneChallengeOdds(gameState, 'claim_succession');

    return (
      <div className="p-3.5 space-y-3.5 bg-[#e9efea] min-h-full">
        {/* Imperial Jade-Gold Pixel Sub-Tab Bar */}
        <div
          role="tablist"
          aria-label="หมวดหมู่ราชสำนัก"
          className="flex items-center gap-1 overflow-x-auto pb-1 no-scrollbar"
        >
          <div className="wox-tab-bar">
            {ROYAL_SUB_TABS.map((t) => {
              const active = royalSubTab === t.id;
              const tabLabel =
                isMonarch && t.id === 'schemes'
                  ? 'ว่าราชการ'
                  : isMonarch && t.id === 'commands'
                    ? 'พระราชโองการ'
                    : t.label;
              return (
                <button
                  key={t.id}
                  role="tab"
                  aria-selected={active}
                  type="button"
                  onClick={() => setRoyalSubTab(t.id)}
                  className={`min-h-[34px] px-3 rounded-[2px] text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#7d5b18] text-[#fff8e6] shadow-[inset_0_1px_0_rgba(255,232,168,0.45)]'
                      : 'text-[#44544d] hover:text-[#1d2724] hover:bg-white/60'
                  }`}
                >
                  {tabLabel}
                </button>
              );
            })}
          </div>
        </div>

        {/* SUB-TAB 1: ยศ (RANK, INFLUENCE, FAVOR, BACKING FACTION, NEXT STEP) */}
        {royalSubTab === 'rank' && (
          <div className="space-y-3">
            {/* Current Title & Residence Card */}
            <div className="bg-[#F6F9F6] border border-[#C9D6CF] rounded-xl p-4 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-bold text-[#1D2724]">{currentRankTitle}</h3>
                <span className="text-xs font-semibold text-[#765A1E]">{dynastyName}</span>
              </div>
              <div className="text-xs text-[#56655F]">
                {isMonarch
                  ? `ประมุขสูงสุด · รัชศก "${royal.eraName || 'เทียนหมิง'}" ปีที่ ${royal.reignYears ?? 1} · ประเทศราช ${royal.tributaryCount ?? 2} แคว้น`
                  : `ขั้นที่ ${promo.currentMeta.tier}/5 · ในพระราชวัง`}
              </div>
              <div className="text-xs text-[#56655F] pt-0.5">
                {isMonarch
                  ? `ที่พำนัก: พระที่นั่งไท่เหอ · พระคลังหลวง ${(royal.treasurySilver ?? 800).toLocaleString()} ตำลึง`
                  : `ที่พำนัก: ${promo.currentMeta.residenceName} · เบี้ยหวัด ${promo.currentMeta.annualStipend} ตำลึง/ปี`}
              </div>
            </div>

            {isMonarch ? (
              <div className="space-y-3">
                <div className="bg-[#F6F9F6] border border-[#C9D6CF] rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[#1D2724]">สถานะแผ่นดินปัจจุบัน</span>
                    <span className="font-num font-bold text-[#765A1E]">
                      อำนาจบารมี {royalPower}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                    <div>
                      <div className="text-[11px] text-[#56655F]">เสถียรภาพ</div>
                      <div className="font-num font-bold text-[#1D2724]">
                        {royal.nationalStability ?? 70}/100
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[#56655F]">แสนยานุภาพ</div>
                      <div className="font-num font-bold text-[#8F352A]">
                        {royal.militaryPower ?? 65}/100
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[#56655F]">ความผาสุก</div>
                      <div className="font-num font-bold text-[#2C6B59]">
                        {royal.peopleProsperity ?? 65}/100
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[#56655F]">อาณัติสวรรค์</div>
                      <div className="font-num font-bold text-[#765A1E]">
                        {royal.mandateOfHeaven ?? 75}/100
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setRoyalSubTab('schemes')}
                    className="w-full min-h-[42px] rounded-lg bg-[#275A4E] hover:bg-[#1E473D] text-white text-xs font-bold cursor-pointer"
                  >
                    เปิดโต๊ะว่าราชการแผ่นดินและวินิจฉัยฎีกา
                  </button>
                </div>

                {/* Reign Era Name Customization */}
                {onSetImperialEraName && (
                  <div className="bg-[#F6F9F6] border border-[#C9D6CF] rounded-xl p-4 space-y-2">
                    <div className="text-xs font-bold text-[#1D2724]">
                      ประกาศนามรัชศก (ปัจจุบัน: รัชศก{royal.eraName || 'เทียนหมิง'})
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        maxLength={24}
                        value={eraNameInput}
                        onChange={(e) => setEraNameInput(e.target.value)}
                        placeholder="ตั้งนามรัชศกใหม่ เช่น กวงหมิง, เทียนอวี่..."
                        className="flex-1 min-h-[38px] px-3 rounded-lg bg-[#FAFBF9] border border-[#C9D6CF] text-xs text-[#1D2724] focus:outline-none focus:border-[#765A1E]"
                      />
                      <button
                        type="button"
                        disabled={!eraNameInput.trim()}
                        onClick={() => {
                          onSetImperialEraName(eraNameInput);
                          setEraNameInput('');
                        }}
                        className="min-h-[38px] px-3.5 rounded-lg bg-[#765A1E] hover:bg-[#5E4717] disabled:bg-[#CED9D3] disabled:text-[#66756F] text-white text-xs font-bold shrink-0 cursor-pointer"
                      >
                        เปลี่ยนรัชศก
                      </button>
                    </div>
                  </div>
                )}

                {/* Dynasty Chronicle */}
                <div className="bg-[#F6F9F6] border border-[#C9D6CF] rounded-xl p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-xs font-bold text-[#1D2724]">
                      พงศาวดารรัชกาล ({(royal.dynastyChronicle || []).length} เหตุการณ์)
                    </div>
                    <span className="text-[11px] text-[#56655F]">
                      รายได้บรรณาการ +{(royal.tributaryCount ?? 2) * 95} คลัง/ปี
                    </span>
                  </div>
                  {(royal.dynastyChronicle || []).length === 0 ? (
                    <div className="text-xs text-[#56655F]">
                      บันทึกเหตุการณ์สำคัญของรัชสมัยจะปรากฏที่นี่เมื่อออกราชโองการหรือวินิจฉัยฎีกา
                    </div>
                  ) : (
                    <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                      {(royal.dynastyChronicle || []).slice(0, 8).map((entry) => (
                        <div
                          key={entry.id}
                          className="p-2.5 rounded-lg bg-[#FAFBF9] border border-[#DCE4DF] text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-[#1D2724]">{entry.title}</span>
                            <span className="text-[10px] font-num text-[#765A1E] shrink-0">
                              พระชนมายุ {entry.year} พรรษา
                            </span>
                          </div>
                          <div className="text-[11px] text-[#56655F] mt-0.5 leading-snug">
                            {entry.summary}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <>
                {/* Influence & Favor Card */}
                <div className="bg-[#F6F9F6] border border-[#C9D6CF] rounded-xl p-4 space-y-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm font-bold text-[#1D2724]">
                      <span>อิทธิพล</span>
                      <span className="font-num">
                        {promo.influence} / {promo.currentMeta.influenceCap}
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-[#DCE4DF] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#8E6F2B] transition-all duration-200"
                        style={{
                          width: `${Math.min(
                            100,
                            Math.round((promo.influence / Math.max(1, promo.currentMeta.influenceCap)) * 100)
                          )}%`,
                        }}
                      />
                    </div>
                    <div className="text-xs text-[#56655F]">
                      ความโปรดปรานคูณผลที่ได้{' '}
                      <span className="font-num font-semibold text-[#1D2724]">
                        ×{promo.favorMultiplier.toFixed(2)}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1.5 pt-1">
                    <div className="flex items-center justify-between text-sm font-bold text-[#1D2724]">
                      <span>ความโปรดปราน</span>
                      <span className="font-num">{promo.favor}</span>
                    </div>
                    <div className="h-2.5 rounded-full bg-[#DCE4DF] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#8E6F2B] transition-all duration-200"
                        style={{ width: `${Math.min(100, promo.favor)}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Backing Faction Support Floor Card */}
                {promo.backingFaction && (
                  <div className="bg-[#F6F9F6] border border-[#C9D6CF] rounded-xl p-4 space-y-2">
                    <div className="text-sm font-bold text-[#1D2724]">
                      ฝ่ายที่หนุนท่าน: {promo.backingFaction.name}
                    </div>
                    <div className="h-2 rounded-full bg-[#DCE4DF] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#8E6F2B] transition-all duration-200"
                        style={{
                          width: `${Math.min(
                            100,
                            Math.round(
                              (promo.backingFaction.power / promo.backingFaction.maxPower) * 100
                            )
                          )}%`,
                        }}
                      />
                    </div>
                    <div className="text-xs text-[#56655F]">
                      กำลัง{' '}
                      <span className="font-num font-semibold text-[#1D2724]">
                        {promo.backingFaction.power}/{promo.backingFaction.maxPower}
                      </span>{' '}
                      รองรับอิทธิพลไม่ให้ตกต่ำกว่า{' '}
                      <span className="font-num font-semibold text-[#1D2724]">
                        {promo.influenceFloor}
                      </span>
                    </div>
                  </div>
                )}

                {/* Next Rank Progression Card */}
                {promo.nextMeta && nextRankTitle ? (
                  <div className="bg-[#F6F9F6] border border-[#C9D6CF] rounded-xl p-4 space-y-2.5">
                    <div className="text-sm font-bold text-[#1D2724]">
                      ขั้นถัดไป: {nextRankTitle}
                    </div>
                    <div className="space-y-1 text-xs">
                      <div
                        className={`flex items-center gap-1.5 font-medium ${
                          promo.hasInfluence ? 'text-[#2C6B59]' : 'text-[#A8382B]'
                        }`}
                      >
                        {promo.hasInfluence ? (
                          <PixelCheckIcon className="w-3.5 h-3.5" />
                        ) : (
                          <PixelCloseIcon className="w-3.5 h-3.5" />
                        )}
                        <span className="font-num">
                          อิทธิพล {promo.influence}/{promo.nextMeta.reqInfluence}
                        </span>
                      </div>
                      <div
                        className={`flex items-center gap-1.5 font-medium ${
                          promo.hasFavor ? 'text-[#2C6B59]' : 'text-[#A8382B]'
                        }`}
                      >
                        {promo.hasFavor ? (
                          <PixelCheckIcon className="w-3.5 h-3.5" />
                        ) : (
                          <PixelCloseIcon className="w-3.5 h-3.5" />
                        )}
                        <span className="font-num">
                          ความโปรดปราน {promo.favor}/{promo.nextMeta.reqFavor}
                        </span>
                      </div>
                      <div
                        className={`flex items-center gap-1.5 font-medium ${
                          promo.hasAge ? 'text-[#2C6B59]' : 'text-[#A8382B]'
                        }`}
                      >
                        {promo.hasAge ? (
                          <PixelCheckIcon className="w-3.5 h-3.5" />
                        ) : (
                          <PixelCloseIcon className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {promo.hasAge
                            ? `อายุครบเกณฑ์ (${gameState.ageYears}/${promo.nextMeta.reqAge} ปี)`
                            : `อายุยังไม่ถึง ${promo.nextMeta.reqAge} ปี (ปัจจุบัน ${gameState.ageYears} ปี)`}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-1.5 pt-1">
                      <div className="flex items-center justify-between text-xs font-bold text-[#1D2724]">
                        <span>โอกาสผ่านด่าน</span>
                        <span className="font-num">{promo.passChance}%</span>
                      </div>
                      <div className="h-2.5 rounded-full bg-[#DCE4DF] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#8E6F2B] transition-all duration-200"
                          style={{ width: `${promo.passChance}%` }}
                        />
                      </div>
                    </div>

                    {onAttemptRoyalRankPromote && (
                      <button
                        type="button"
                        disabled={!promo.canPromote}
                        onClick={onAttemptRoyalRankPromote}
                        className="w-full min-h-[42px] rounded-lg bg-[#275A4E] hover:bg-[#1E473D] disabled:bg-[#CED9D3] disabled:text-[#66756F] text-white text-xs font-bold transition-colors cursor-pointer"
                      >
                        {promo.canPromote
                          ? `ยื่นขอเลื่อนยศเป็น "${nextRankTitle}"`
                          : 'สะสมอิทธิพล ความโปรดปราน และอายุให้ครบก่อน'}
                      </button>
                    )}

                    <div className="text-[11px] text-[#56655F] pt-1">
                      ชุดวังตามยศ ระดับ {promo.currentMeta.wardrobeTier}/5 ปรับอัตโนมัติตามพระอิสริยยศ
                    </div>
                  </div>
                ) : (
                  <div className="bg-[#F6F9F6] border border-[#C9D6CF] rounded-xl p-4 space-y-2">
                    <div className="text-sm font-bold text-[#765A1E]">
                      บรรลุยศสูงสุดในพระราชวัง (ขั้นที่ 5/5 · องค์รัชทายาท)
                    </div>
                    <p className="text-xs text-[#56655F]">
                      สามารถไปยังแท็บ «กลอุบาย» เพื่อจัดการศึกชิงบัลลังก์หรือขึ้นครองราชย์เป็นองค์จักรพรรดิ/จักรพรรดินีได้
                    </p>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* SUB-TAB 2: ราชสำนัก (THE THRONE / IMPERIAL COUNCIL & 5 COURT FACTIONS) */}
        {royalSubTab === 'court' && (
          <div className="space-y-4">
            {/* The Throne / Emperor's Inner Council */}
            <div className="space-y-2">
              <div className="flex items-center justify-between px-0.5">
                <h3 className="text-sm font-bold text-[#1D2724]">
                  {isMonarch ? 'พระบรมวงศานุวงศ์และเสนาบดีคู่พระทัย' : 'ราชบัลลังก์'}
                </h3>
                {isMonarch && (
                  <span className="text-[11px] text-[#765A1E] font-semibold">
                    รับสั่งเรียกเข้าเฝ้าได้โดยตรง
                  </span>
                )}
              </div>
              <div className="space-y-2">
                {(royal.courtMembers || [])
                  .filter((m) => !(isMonarch && m.id === 'emperor'))
                  .map((m) => {
                    const relationLabel =
                      m.affinity >= 25 ? 'ภักดี/สนิท' : m.affinity <= -5 ? 'ระแวง' : 'เป็นกลาง';
                    const relationTone =
                      m.affinity >= 25
                        ? 'text-[#2C6B59]'
                        : m.affinity <= -5
                          ? 'text-[#A8382B]'
                          : 'text-[#56655F]';
                    return (
                      <div
                        key={m.id}
                        className="bg-[#FAFBF9] border border-[#C9D6CF] rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <PixelCourtPortrait variant={m.avatarType} className="w-9 h-9" />
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-[#1D2724] truncate">
                              {m.name}
                            </div>
                            <div className="text-xs text-[#56655F]">
                              {m.roleLabel} · สัมพันธ์{' '}
                              <span className={`font-num font-semibold ${relationTone}`}>
                                {m.affinity} ({relationLabel})
                              </span>
                            </div>
                          </div>
                        </div>
                        {onInteractRoyalCourtMember && (
                          <button
                            type="button"
                            disabled={!isMonarch && gameState.silver < 8}
                            onClick={() => onInteractRoyalCourtMember(m.id)}
                            className="min-h-[38px] px-3 rounded-lg bg-[#275A4E] hover:bg-[#1E473D] disabled:bg-[#D4DED8] disabled:text-[#66756F] text-white text-xs font-bold shrink-0 cursor-pointer whitespace-nowrap"
                          >
                            {isMonarch ? 'เรียกเข้าเฝ้าหารือ' : 'เข้าเฝ้า (8 ตำลึง)'}
                          </button>
                        )}
                      </div>
                    );
                  })}
              </div>
            </div>

            {/* Court Factions */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between px-0.5">
                <h3 className="text-sm font-bold text-[#1D2724]">
                  {isMonarch ? 'สมดุลอำนาจ 5 ฝ่ายในราชสำนัก' : 'ฝ่ายต่างๆ'}
                </h3>
                {isMonarch && (
                  <span className="text-[11px] font-num text-[#56655F]">
                    คลังหลวง {(royal.treasurySilver ?? 0).toLocaleString()} ตำลึง
                  </span>
                )}
              </div>
              {(royal.factions || []).map((fac) => {
                const isExpanded = Boolean(expandedFactions[fac.id]);
                const pct = Math.min(100, Math.round((fac.power / fac.maxPower) * 100));
                const isRebellionRisk = isMonarch && fac.power >= 5 && fac.affinity <= 20;
                const treasurySilver = royal.treasurySilver ?? 0;
                const curbCost = (royal.intelStacks ?? 0) > 0 ? 20 : 70;
                return (
                  <div
                    key={fac.id}
                    className={`rounded-xl p-3.5 space-y-2.5 border ${
                      isRebellionRisk
                        ? 'bg-[#FDF4F2] border-[#D98C82]'
                        : 'bg-[#F6F9F6] border-[#C9D6CF]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-sm font-bold text-[#1D2724]">
                        {fac.name}
                        {!isMonarch && fac.supportsPlayer ? ' · ฝ่ายของท่าน' : ''}
                        {isRebellionRisk && (
                          <span className="ml-2 text-[10px] font-bold text-[#A8382B]">
                            · เสี่ยงกระด้างกระเดื่อง!
                          </span>
                        )}
                      </div>
                      <span className="text-xs font-num text-[#56655F]">
                        ไมตรี {fac.affinity}/100
                      </span>
                    </div>

                    <div className="h-2 rounded-full bg-[#DCE4DF] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-200 ${
                          isRebellionRisk ? 'bg-[#A8382B]' : 'bg-[#8E6F2B]'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    <div className="text-xs text-[#56655F]">
                      กำลัง{' '}
                      <span className="font-num font-semibold text-[#1D2724]">
                        {fac.power}/{fac.maxPower}
                      </span>{' '}
                      · {isMonarch ? (fac.affinity >= 35 ? 'ภักดีต่อราชบัลลังก์' : 'ต้องจับตาดู') : fac.stanceLabel}
                    </div>

                    <div className="bg-[#FAFBF9] border border-[#C9D6CF] rounded-lg px-3 py-2 flex items-center justify-between gap-2.5 flex-wrap">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <PixelCourtPortrait variant={fac.leaderAvatar} className="w-8 h-8" />
                        <span className="text-sm font-bold text-[#1D2724] truncate">
                          {fac.leaderName}
                        </span>
                      </div>
                      {isMonarch && onManageImperialFaction ? (
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            disabled={treasurySilver < 80}
                            onClick={() => onManageImperialFaction(fac.id, 'reward')}
                            className="min-h-[34px] px-2.5 rounded-lg bg-[#275A4E] hover:bg-[#1E473D] disabled:bg-[#D4DED8] disabled:text-[#66756F] text-white text-[11px] font-bold cursor-pointer whitespace-nowrap"
                          >
                            ปูนบำเหน็จ (80 คลัง)
                          </button>
                          <button
                            type="button"
                            disabled={fac.power <= 1 || treasurySilver < curbCost}
                            onClick={() => onManageImperialFaction(fac.id, 'curb')}
                            className="min-h-[34px] px-2.5 rounded-lg bg-[#8F352A] hover:bg-[#732820] disabled:bg-[#D4DED8] disabled:text-[#66756F] text-white text-[11px] font-bold cursor-pointer whitespace-nowrap"
                          >
                            คานอำนาจ ({curbCost} คลัง)
                          </button>
                        </div>
                      ) : (
                        onWooRoyalFaction && (
                          <button
                            type="button"
                            disabled={gameState.silver < 18}
                            onClick={() => onWooRoyalFaction(fac.id)}
                            className="min-h-[36px] px-3 rounded-lg bg-[#275A4E] hover:bg-[#1E473D] disabled:bg-[#D4DED8] disabled:text-[#66756F] text-white text-xs font-bold shrink-0 cursor-pointer whitespace-nowrap"
                          >
                            {fac.supportsPlayer ? 'เสริมกำลัง (18 ตำลึง)' : 'ดึงเข้าฝ่าย (18 ตำลึง)'}
                          </button>
                        )
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setExpandedFactions((prev) => ({ ...prev, [fac.id]: !prev[fac.id] }))
                      }
                      className="text-xs font-semibold text-[#56655F] hover:text-[#1D2724] cursor-pointer"
                    >
                      {isExpanded ? '▾ ซ่อนประวัติ' : '▸ ประวัติ'}
                    </button>
                    {isExpanded && (
                      <p className="text-xs text-[#4C5A54] leading-relaxed pt-0.5">{fac.bio}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* SUB-TAB 3: ที่พำนัก (RESIDENCE, RETAINERS & MONTHLY ACTIVITIES) */}
        {royalSubTab === 'residence' && (
          <div className="space-y-4">
            {/* Residence Info Card */}
            <div className="bg-[#F6F9F6] border border-[#C9D6CF] rounded-xl p-4 space-y-1.5">
              <div className="text-sm font-bold text-[#1D2724]">
                ที่พำนัก: {isMonarch ? 'พระที่นั่งไท่เหอ' : promo.currentMeta.residenceName}
              </div>
              <button
                type="button"
                onClick={() => setShowResidenceDetail((v) => !v)}
                className="text-xs text-[#56655F] underline decoration-dotted cursor-pointer"
              >
                {showResidenceDetail ? '▾ ซ่อนรายละเอียด' : '▸ รายละเอียด'}
              </button>
              {showResidenceDetail && (
                <p className="text-xs text-[#4C5A54] leading-relaxed pt-1">
                  {isMonarch
                    ? 'ศูนย์กลางพระราชอำนาจแห่งจักรวรรดิ มีองครักษ์หลวงอารักขาแน่นหนา'
                    : promo.currentMeta.residenceDesc}
                </p>
              )}
            </div>

            {/* Retainers List */}
            <div className="space-y-2">
              <h3 className="text-sm font-bold text-[#1D2724] px-0.5">
                บริวาร {(royal.retainers || []).length} คน
              </h3>
              {(royal.retainers || []).map((ret) => (
                <div
                  key={ret.id}
                  className="bg-[#FAFBF9] border border-[#C9D6CF] rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <PixelCourtPortrait variant={ret.avatarType} className="w-9 h-9" />
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#1D2724] truncate">{ret.name}</div>
                      <div className="text-xs text-[#56655F]">{ret.roleLabel}</div>
                    </div>
                  </div>
                  <div className="w-28 shrink-0 space-y-1">
                    <div className="h-2 rounded-full bg-[#DCE4DF] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#8E6F2B]"
                        style={{ width: `${Math.min(100, ret.loyalty)}%` }}
                      />
                    </div>
                    <div className="text-[11px] font-num text-[#56655F] text-right">
                      ภักดี {ret.loyalty}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Monthly Court Activities Selector */}
            <div className="space-y-2">
              <div>
                <h3 className="text-sm font-bold text-[#1D2724] px-0.5">
                  {isMonarch ? 'พระราชกรณียกิจประจำเดือน' : 'กิจกรรมประจำเดือน'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowActivityDetail((v) => !v)}
                  className="text-xs text-[#56655F] underline decoration-dotted px-0.5 mt-0.5 cursor-pointer"
                >
                  {showActivityDetail ? '▾ ซ่อนรายละเอียด' : '▸ รายละเอียด'}
                </button>
                {showActivityDetail && (
                  <p className="text-xs text-[#4C5A54] px-0.5 mt-1 leading-relaxed">
                    {isMonarch
                      ? 'เลือกพระราชกรณียกิจที่ทรงเน้นในแต่ละเดือน เพื่อบริหารเสถียรภาพแผ่นดิน กองทัพ พระคลังหลวง หรือข่าวกรองจักรวรรดิ'
                      : 'เลือกกิจกรรมที่ต้องการเน้นในแต่ละเดือนเพื่อเพิ่มอิทธิพล ความโปรดปราน หรือแต้มหัตถกรรม หากไม่เลือก ระบบจะสุ่มทำตามสัดส่วนอัตโนมัติ'}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                {(isMonarch ? EMPEROR_MONTHLY_ACTIVITIES : ROYAL_MONTHLY_ACTIVITIES).map((act) => {
                  const selected = activeActivity === act.id;
                  const pctDisplay =
                    activeActivity === 'auto'
                      ? `${act.defaultPct}%`
                      : selected
                        ? '100%'
                        : '0%';
                  return (
                    <button
                      key={act.id}
                      type="button"
                      onClick={() => onSetRoyalMonthlyActivity && onSetRoyalMonthlyActivity(act.id)}
                      className={`w-full text-left rounded-xl border px-3.5 py-3 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#EEF5F0] border-[#275A4E]'
                          : 'bg-[#F6F9F6] border-[#C9D6CF] hover:bg-[#EDF3EE]'
                      }`}
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <span
                          className={`mt-1 w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                            selected ? 'border-[#275A4E]' : 'border-[#8FA098]'
                          }`}
                        >
                          {selected && <span className="w-2 h-2 rounded-full bg-[#275A4E]" />}
                        </span>
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-[#1D2724]">{act.name}</div>
                          <div className="text-xs text-[#56655F] mt-0.5 leading-snug">
                            {act.description}
                          </div>
                        </div>
                      </div>
                      <span className="text-xs font-num font-semibold text-[#56655F] shrink-0">
                        {pctDisplay}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="text-center pt-1">
                <button
                  type="button"
                  onClick={() => onSetRoyalMonthlyActivity && onSetRoyalMonthlyActivity('auto')}
                  className="text-xs font-semibold text-[#56655F] hover:text-[#1D2724] underline decoration-dotted py-1.5 cursor-pointer"
                >
                  ใช้ค่าตามปกติ (ไม่เน้นอะไร)
                </button>
              </div>

              {/* Court Life Toggle */}
              <div className="bg-[#F6F9F6] border border-[#C9D6CF] rounded-xl px-3.5 py-3 space-y-1.5">
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={courtLifeEnabled}
                    onChange={(e) =>
                      onToggleRoyalCourtLife && onToggleRoyalCourtLife(e.target.checked)
                    }
                    className="w-4 h-4 accent-[#275A4E] cursor-pointer"
                  />
                  <span className="text-sm font-bold text-[#1D2724]">
                    {isMonarch ? 'ทรงปฏิบัติพระราชกรณียกิจอัตโนมัติ' : 'ชีวิตในราชสำนัก'}
                  </span>
                </label>
                <button
                  type="button"
                  onClick={() => setShowCourtLifeDetail((v) => !v)}
                  className="text-xs text-[#56655F] cursor-pointer"
                >
                  {showCourtLifeDetail ? '▾ ซ่อนรายละเอียด' : '▸ รายละเอียด'}
                </button>
                {showCourtLifeDetail && (
                  <p className="text-xs text-[#4C5A54] leading-relaxed">
                    {isMonarch
                      ? 'เมื่อเปิดไว้ องค์จักรพรรดิจะทรงว่าราชการและดูแลแผ่นดินอัตโนมัติทุกเดือน หากต้องการปลีกวิเวกบำเพ็ญเซียนสามารถปิดชั่วคราวได้'
                      : 'เมื่อเปิดไว้ ตัวละครจะดำเนินกิจกรรมราชสำนักอัตโนมัติทุกเดือนเพื่อสะสมอิทธิพลและความโปรดปราน หากต้องการเก็บตัวฝึกเซียนหรือออกเดินทางเงียบๆ สามารถปิดชั่วคราวได้'}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* SUB-TAB 4: คำสั่ง / พระราชโองการ */}
        {royalSubTab === 'commands' && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs text-[#56655F] px-0.5">
              <span>
                {isMonarch ? 'พระคลังหลวง:' : 'อิทธิพลคงเหลือ:'}{' '}
                <strong className="font-num text-[#1D2724]">
                  {isMonarch
                    ? `${(royal.treasurySilver ?? 0).toLocaleString()} ตำลึง`
                    : promo.influence}
                </strong>
              </span>
              <span>
                {isMonarch ? 'ข่าวกรองจักรวรรดิ:' : 'ข่าวกรองสะสม:'}{' '}
                <strong className="font-num text-[#765A1E]">
                  {royal.intelStacks ?? 0}/5 ขั้น
                </strong>
              </span>
            </div>

            {(isMonarch ? EMPEROR_COMMANDS : ROYAL_COMMANDS).map((cmd) => {
              const currentTier = royal.royalRankTier || 1;
              const lockedByRank = !isMonarch && currentTier < cmd.minRankTier;
              const cdLeft = royal.commandCooldowns?.[cmd.id] ?? 0;
              const lackInf = !isMonarch && promo.influence < cmd.influenceCost;
              const treasurySilver = royal.treasurySilver ?? 0;
              const lackMoney = isMonarch
                ? treasurySilver < cmd.silverCost
                : gameState.silver < cmd.silverCost;
              const canRun = !lockedByRank && cdLeft === 0 && !lackInf && !lackMoney;
              const isOpen = Boolean(expandedCommands[cmd.id]);

              return (
                <div
                  key={cmd.id}
                  className="bg-[#F6F9F6] border border-[#C9D6CF] rounded-xl p-3.5 space-y-2.5"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedCommands((prev) => ({ ...prev, [cmd.id]: !prev[cmd.id] }))
                    }
                    className="w-full flex items-center justify-between gap-2 text-left cursor-pointer"
                  >
                    <span className="text-sm font-bold text-[#1D2724]">{cmd.name}</span>
                    <span className="text-xs text-[#56655F] shrink-0">
                      {isOpen ? '▴' : '▾'}
                    </span>
                  </button>

                  {isOpen && (
                    <p className="text-xs text-[#4C5A54] leading-relaxed">{cmd.description}</p>
                  )}

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#56655F] font-num">
                    {!isMonarch && (
                      <span className={lackInf ? 'text-[#A8382B] font-semibold' : ''}>
                        อิทธิพล {cmd.influenceCost}
                      </span>
                    )}
                    {cmd.silverCost > 0 ? (
                      <>
                        {!isMonarch && <span aria-hidden="true">·</span>}
                        <span className={lackMoney ? 'text-[#A8382B] font-semibold' : ''}>
                          {cmd.silverCost} {isMonarch ? 'คลังหลวง' : 'ตำลึง'}
                        </span>
                      </>
                    ) : (
                      isMonarch && <span className="text-[#2C6B59] font-semibold">ไม่มีค่าใช้จ่าย</span>
                    )}
                    <span aria-hidden="true">·</span>
                    <span>รอ {cmd.cooldownMonths} เดือน</span>
                    {cmd.id === 'slander_rival' && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-[#1D2724]">
                          สำเร็จราว {slanderChance}%
                        </span>
                      </>
                    )}
                  </div>

                  {lockedByRank ? (
                    <div className="text-xs text-[#56655F] flex items-center gap-1.5">
                      <PixelAlertIcon className="w-3.5 h-3.5 shrink-0" />
                      <span>{cmd.lockMessage || `ต้องถึงยศขั้น ${cmd.minRankTier}`}</span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={!canRun || !onExecuteRoyalCommand}
                      onClick={() => onExecuteRoyalCommand && onExecuteRoyalCommand(cmd.id)}
                      className="min-h-[40px] px-5 rounded-lg bg-[#275A4E] hover:bg-[#1E473D] disabled:bg-[#CED9D3] disabled:text-[#66756F] text-white text-xs font-bold transition-colors cursor-pointer"
                    >
                      {cdLeft > 0 ? `รออีก ${cdLeft} เดือน` : isMonarch ? 'มีพระราชโองการ' : 'สั่ง'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* SUB-TAB 5: งานฝีมือ (PALACE HANDICRAFTS & GIFTING) */}
        {royalSubTab === 'crafts' && (
          <div className="space-y-3">
            <div className="bg-[#F6F9F6] border border-[#C9D6CF] rounded-xl p-4 flex items-center justify-between gap-2">
              <div>
                <div className="text-sm font-bold text-[#1D2724]">หอหัตถกรรมตำหนักใน</div>
                <div className="text-xs text-[#56655F]">
                  เลือกกิจกรรมประจำเดือน «งานหัตถกรรม» เพื่อสะสมแต้มประดิษฐ์ของกำนัลชั้นสูง
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="text-[11px] text-[#56655F]">แต้มหัตถกรรม</div>
                <div className="text-base font-bold font-num text-[#765A1E]">
                  {royal.handicraftPoints ?? 0}
                </div>
              </div>
            </div>

            {ROYAL_HANDICRAFTS.map((hc) => {
              const owned = royal.craftedGifts?.[hc.id] ?? 0;
              const canCraft =
                (royal.handicraftPoints ?? 0) >= hc.craftPointCost &&
                gameState.silver >= hc.silverCost;
              const targetFaction =
                (royal.factions || []).find((f) => !f.supportsPlayer) || royal.factions?.[0];

              return (
                <div
                  key={hc.id}
                  className="bg-[#F6F9F6] border border-[#C9D6CF] rounded-xl p-3.5 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-bold text-[#1D2724]">{hc.name}</div>
                      <p className="text-xs text-[#56655F] mt-0.5 leading-relaxed">
                        {hc.description}
                      </p>
                    </div>
                    <span className="text-xs font-num font-bold text-[#275A4E] shrink-0">
                      มี {owned} ชิ้น
                    </span>
                  </div>

                  <div className="text-xs text-[#56655F] font-num">
                    ใช้แต้ม {hc.craftPointCost} · วัสดุ {hc.silverCost} ตำลึง · ถวายได้ +{hc.favorReward} โปรดปราน / +{hc.influenceReward} อิทธิพล
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {onCraftRoyalHandicraft && (
                      <button
                        type="button"
                        disabled={!canCraft}
                        onClick={() => onCraftRoyalHandicraft(hc.id)}
                        className="min-h-[38px] px-4 rounded-lg bg-[#275A4E] hover:bg-[#1E473D] disabled:bg-[#CED9D3] disabled:text-[#66756F] text-white text-xs font-bold cursor-pointer"
                      >
                        ประดิษฐ์
                      </button>
                    )}
                    {owned > 0 && onPresentRoyalHandicraft && (
                      <>
                        <button
                          type="button"
                          onClick={() => onPresentRoyalHandicraft(hc.id, 'throne')}
                          className="min-h-[38px] px-3.5 rounded-lg bg-[#765A1E] hover:bg-[#5E4717] text-white text-xs font-bold cursor-pointer"
                        >
                          ถวายราชบัลลังก์
                        </button>
                        {targetFaction && (
                          <button
                            type="button"
                            onClick={() => onPresentRoyalHandicraft(hc.id, targetFaction.id)}
                            className="min-h-[38px] px-3.5 rounded-lg bg-[#FAFBF9] border border-[#C9D6CF] hover:bg-[#EDF3EE] text-[#1D2724] text-xs font-bold cursor-pointer"
                          >
                            มอบให้{targetFaction.name}
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* SUB-TAB 6: กลอุบาย (SUCCESSION STRUGGLE OR MONARCH GOVERNANCE) */}
        {royalSubTab === 'schemes' && (
          <div className="space-y-3">
            {isMonarch ? (
              (() => {
                const treasurySilver = royal.treasurySilver ?? 800;
                const edictDone = (royal.lastEdictYear ?? -1) === gameState.ageYears;
                const taxDone = (royal.lastTaxYear ?? -1) === gameState.ageYears;
                const campaignDone = (royal.lastCampaignYear ?? -1) === gameState.ageYears;
                const generalMetrics = getGeneralBetrayalMetrics(gameState);
                const loyaltyBarColor =
                  generalMetrics.loyalty >= 75
                    ? 'bg-[#2C6B59]'
                    : generalMetrics.loyalty >= 55
                      ? 'bg-[#8E6F2B]'
                      : 'bg-[#A8382B]';

                const petitionsUsed =
                  royal.imperialPetitionsLastYear === gameState.ageYears
                    ? royal.imperialPetitionsUsedYear ?? 0
                    : 0;
                const activePetition = IMPERIAL_PETITIONS.find(
                  (p) => p.id === royal.activeImperialPetitionId
                );
                const heirTrainedThisYear = (royal.heirTrainingYear ?? -1) === gameState.ageYears;

                return (
                  <>
                    {/* Imperial Throne-Room Petitions (3 per year) */}
                    <div className="bg-[#FAF8F1] border border-[#D4C39A] rounded-xl p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <PixelScrollIcon className="w-4 h-4 text-[#765A1E]" />
                          <h4 className="text-sm font-bold text-[#1D2724]">
                            ฎีกาแผ่นดินรอทรงวินิจฉัย
                          </h4>
                        </div>
                        <span className="text-xs font-num font-bold text-[#765A1E]">
                          {petitionsUsed}/3 ฉบับปีนี้
                        </span>
                      </div>

                      {activePetition ? (
                        <div className="space-y-2.5">
                          <div className="p-3 rounded-lg bg-white border border-[#DFD2B0] space-y-1">
                            <div className="text-xs font-bold text-[#765A1E]">
                              {activePetition.title} · จาก {activePetition.sender}
                            </div>
                            <p className="text-xs text-[#2B3732] leading-relaxed">
                              {activePetition.summary}
                            </p>
                          </div>
                          <div className="space-y-1.5">
                            {activePetition.choices.map((ch) => {
                              const cost =
                                ch.treasuryDelta && ch.treasuryDelta < 0
                                  ? Math.abs(ch.treasuryDelta)
                                  : 0;
                              const cantAfford = cost > treasurySilver;
                              return (
                                <button
                                  key={ch.id}
                                  type="button"
                                  disabled={cantAfford || !onResolveImperialPetition}
                                  onClick={() =>
                                    onResolveImperialPetition && onResolveImperialPetition(ch.id)
                                  }
                                  className="w-full text-left p-2.5 rounded-lg bg-white hover:bg-[#F3EFE2] border border-[#C9D6CF] disabled:opacity-50 cursor-pointer transition-colors"
                                >
                                  <div className="text-xs font-bold text-[#1D2724]">{ch.label}</div>
                                  <div className="text-[11px] text-[#56655F] mt-0.5">{ch.hint}</div>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <p className="text-xs text-[#56655F]">
                            เหล่าขุนนางและเจ้าเมืองทั่วแผ่นดินถวายฎีการายงานสถานการณ์บ้านเมือง ทรงเปิดตรวจและตัดสินชะตาจักรวรรดิได้ปีละ 3 ฉบับ
                          </p>
                          {onDrawImperialPetition && (
                            <button
                              type="button"
                              disabled={petitionsUsed >= 3}
                              onClick={onDrawImperialPetition}
                              className="w-full min-h-[40px] rounded-lg bg-[#765A1E] hover:bg-[#5E4717] disabled:bg-[#CED9D3] disabled:text-[#66756F] text-white text-xs font-bold cursor-pointer"
                            >
                              {petitionsUsed >= 3
                                ? 'ทรงวินิจฉัยฎีกาแผ่นดินครบ 3 ฉบับแล้วในปีนี้'
                                : 'เปิดฎีกาแผ่นดินฉบับถัดไป'}
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Edicts & Treasury */}
                    <div className="bg-[#F6F9F6] border border-[#C9D6CF] rounded-xl p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="text-sm font-bold text-[#1D2724]">
                          ว่าราชการแผ่นดินและพระราชโองการ
                        </h4>
                        <span className="text-xs font-semibold text-[#765A1E]">
                          {edictDone ? 'ออกโองการแล้วปีนี้' : 'โองการใหญ่ 1/ปี'}
                        </span>
                      </div>

                      {onIssueImperialEdict && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {DYNASTY_EDICTS.map((edict) => (
                            <button
                              key={edict.id}
                              type="button"
                              disabled={edictDone || treasurySilver < edict.treasuryCost}
                              onClick={() => onIssueImperialEdict(edict.id)}
                              className="bg-[#FAFBF9] hover:bg-[#EEF4EF] border border-[#C9D6CF] rounded-lg min-h-[54px] p-3 text-left cursor-pointer disabled:opacity-50"
                            >
                              <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#1D2724]">
                                <span>{edict.title}</span>
                                <span className="font-num text-[#765A1E]">
                                  {edict.treasuryCost > 0 ? `${edict.treasuryCost} คลัง` : 'รับรายได้'}
                                </span>
                              </div>
                              <div className="text-[11px] text-[#2C6B59] mt-0.5">
                                {edict.effectSummary}
                              </div>
                            </button>
                          ))}
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 border-t border-[#D6E0DA]">
                        {onCollectDynastyTax && (
                          <button
                            type="button"
                            disabled={taxDone}
                            onClick={onCollectDynastyTax}
                            className="min-h-[42px] px-3 rounded-lg bg-[#275A4E] hover:bg-[#1E473D] disabled:bg-[#CED9D3] disabled:text-[#66756F] text-white text-xs font-bold cursor-pointer"
                          >
                            {taxDone ? 'เก็บภาษีประจำปีแล้ว' : 'เก็บภาษีและบรรณาการ (1/ปี)'}
                          </button>
                        )}
                        {onLaunchDynastyCampaign && (
                          <button
                            type="button"
                            disabled={campaignDone || treasurySilver < 350}
                            onClick={onLaunchDynastyCampaign}
                            className="min-h-[42px] px-3 rounded-lg bg-[#8F352A] hover:bg-[#732820] disabled:bg-[#CED9D3] disabled:text-[#66756F] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <PixelSwordIcon className="w-3.5 h-3.5" />
                            {campaignDone ? 'ยกทัพแล้วปีนี้' : 'ยกทัพขยายอาณาเขต (350 คลัง)'}
                          </button>
                        )}
                      </div>

                      {onTransferDynastyTreasury && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <button
                            type="button"
                            disabled={treasurySilver < 300}
                            onClick={() => onTransferDynastyTreasury('to_personal', 300)}
                            className="min-h-[40px] px-3 rounded-lg bg-[#FAFBF9] border border-[#C9D6CF] text-[#1D2724] text-xs font-bold cursor-pointer disabled:opacity-50"
                          >
                            เบิกคลังหลวง 300 ตำลึง
                          </button>
                          <button
                            type="button"
                            disabled={gameState.silver < 300}
                            onClick={() => onTransferDynastyTreasury('to_treasury', 300)}
                            className="min-h-[40px] px-3 rounded-lg bg-[#FAFBF9] border border-[#C9D6CF] text-[#275A4E] text-xs font-bold cursor-pointer disabled:opacity-50"
                          >
                            เติมทรัพย์เข้าคลัง 300 ตำลึง
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Crown Heir Designation */}
                    <div className="bg-[#F6F9F6] border border-[#C9D6CF] rounded-xl p-4 space-y-2.5">
                      <div className="text-sm font-bold text-[#1D2724]">
                        แต่งตั้งองค์รัชทายาทผู้สืบสันตติวงศ์
                      </div>
                      {(gameState.heirs || []).length === 0 ? (
                        <div className="text-xs text-[#56655F]">
                          ยังไม่มีบุตรธิดาในสายเลือด (สามารถมีบุตรร่วมกับคู่ครองได้ที่แท็บผู้คน)
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {gameState.heirs!.map((heir) => {
                            const isHeir = royal.crownHeirId === heir.id;
                            return (
                              <div
                                key={heir.id}
                                className="p-3 rounded-lg bg-[#FAFBF9] border border-[#C9D6CF] flex items-center justify-between gap-2 flex-wrap"
                              >
                                <div>
                                  <div className="text-xs font-bold text-[#1D2724]">
                                    {heir.name} ({heir.ageYears} ปี) · {heir.talentLabel}
                                  </div>
                                  <div className="text-[11px] text-[#56655F]">
                                    {heir.spiritRootSummary} · ความผูกพัน {heir.affinity}
                                  </div>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  {isHeir && onTutorCrownHeir && (
                                    <button
                                      type="button"
                                      disabled={heirTrainedThisYear}
                                      onClick={onTutorCrownHeir}
                                      className="min-h-[38px] px-3 rounded-lg bg-[#275A4E] hover:bg-[#1E473D] disabled:bg-[#CED9D3] disabled:text-[#66756F] text-white text-xs font-bold cursor-pointer"
                                    >
                                      {heirTrainedThisYear ? 'อบรมแล้วปีนี้' : 'อบรมรัชทายาท (1/ปี)'}
                                    </button>
                                  )}
                                  {onDesignateCrownHeir && (
                                    <button
                                      type="button"
                                      disabled={isHeir}
                                      onClick={() => onDesignateCrownHeir(heir.id)}
                                      className={`min-h-[38px] px-3 rounded-lg text-xs font-bold cursor-pointer ${
                                        isHeir
                                          ? 'bg-[#765A1E] text-white'
                                          : 'bg-[#275A4E] text-white'
                                      }`}
                                    >
                                      {isHeir ? 'องค์รัชทายาทปัจจุบัน' : 'ตั้งเป็นรัชทายาท'}
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Imperial General Loyalty Card */}
                    <div className="bg-[#F6F9F6] border border-[#C9D6CF] rounded-xl p-4 space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-xs text-[#56655F]">ผู้บัญชาการทัพหลวง</div>
                          <div className="text-sm font-bold text-[#1D2724]">
                            {generalMetrics.generalName}
                          </div>
                        </div>
                        <div className="text-right text-xs font-num">
                          <div className="font-bold text-[#1D2724]">
                            ภักดี {generalMetrics.loyalty}% · {generalMetrics.riskLabel}
                          </div>
                          <div className="text-[#56655F]">
                            พลังกองทัพ {generalMetrics.generalPower}
                          </div>
                        </div>
                      </div>
                      <div className="h-2 rounded-full bg-[#DCE4DF] overflow-hidden">
                        <div
                          className={`h-full rounded-full ${loyaltyBarColor}`}
                          style={{ width: `${generalMetrics.loyalty}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-xs text-[#56655F] font-num">
                        <span>โอกาสทรยศ/เดือน: {generalMetrics.monthlyBetrayalChancePct}%</span>
                        <span>โอกาสชิงบัลลังก์ชนะ: {generalMetrics.usurpWinChancePct}%</span>
                      </div>
                      {onManageRoyalGeneral && (
                        <div className="grid grid-cols-2 gap-2 pt-1">
                          <button
                            type="button"
                            disabled={gameState.silver < 120 || generalMetrics.loyalty >= 100}
                            onClick={() => onManageRoyalGeneral('reward')}
                            className="min-h-[40px] rounded-lg bg-[#765A1E] hover:bg-[#5E4717] disabled:bg-[#CED9D3] disabled:text-[#66756F] text-white text-xs font-bold cursor-pointer"
                          >
                            ปูนบำเหน็จ (120 ตำลึง)
                          </button>
                          <button
                            type="button"
                            disabled={gameState.silver < 260}
                            onClick={() => onManageRoyalGeneral('replace')}
                            className="min-h-[40px] rounded-lg bg-[#1D2724] hover:bg-[#323F3B] disabled:bg-[#CED9D3] disabled:text-[#66756F] text-white text-xs font-bold cursor-pointer"
                          >
                            เปลี่ยนแม่ทัพ (260 ตำลึง)
                          </button>
                        </div>
                      )}
                    </div>
                  </>
                );
              })()
            ) : (
              <>
                {/* Throne & Support Summary */}
                <div className="bg-[#F6F9F6] border border-[#C9D6CF] rounded-xl p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-bold text-[#1D2724]">
                        เสด็จพ่อ: {royal.fatherName} ({royal.fatherAge} พรรษา)
                      </div>
                      <div className="text-xs text-[#56655F]">สถานะ: {fatherStatusLabel}</div>
                    </div>
                    {fatherAlive && (
                      <span className="text-xs font-num font-bold text-[#8F352A]">
                        พลังเสด็จพ่อ{' '}
                        {royal.fatherStatus === 'ill'
                          ? Math.round(royal.fatherPower * 0.6)
                          : royal.fatherPower}
                      </span>
                    )}
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-bold text-[#1D2724]">
                      <span>เสียงสนับสนุนขุนนางในท้องพระโรง</span>
                      <span className="font-num">{royal.courtSupport}%</span>
                    </div>
                    <div className="h-2.5 rounded-full bg-[#DCE4DF] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#8E6F2B]"
                        style={{ width: `${Math.min(100, royal.courtSupport)}%` }}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {onBuildRoyalCourtSupport && (
                      <button
                        type="button"
                        disabled={gameState.silver < 35}
                        onClick={onBuildRoyalCourtSupport}
                        className="min-h-[40px] rounded-lg bg-[#275A4E] hover:bg-[#1E473D] disabled:bg-[#CED9D3] disabled:text-[#66756F] text-white text-xs font-bold cursor-pointer"
                      >
                        สร้างฐานเสียงขุนนาง (35 ตำลึง)
                      </button>
                    )}
                    {onClaimCrownHeir && royal.peerageId !== 'crown_heir' && (
                      <button
                        type="button"
                        disabled={gameState.ageYears < 15 || royal.courtSupport < 65}
                        onClick={onClaimCrownHeir}
                        className="min-h-[40px] rounded-lg bg-[#765A1E] hover:bg-[#5E4717] disabled:bg-[#CED9D3] disabled:text-[#66756F] text-white text-xs font-bold cursor-pointer"
                      >
                        ขอสถาปนาเป็นองค์รัชทายาท
                      </button>
                    )}
                  </div>
                </div>

                {/* Siblings Rivalry */}
                <div className="space-y-2">
                  <h3 className="text-sm font-bold text-[#1D2724] px-0.5">
                    พี่น้องร่วมสายเลือดและคู่แข่งบัลลังก์
                  </h3>
                  {royal.siblings.map((sib) => {
                    const schemeOdds = getRoyalSiblingOdds(gameState, sib, 'scheme');
                    const duelOddsSib = getRoyalSiblingOdds(gameState, sib, 'duel');
                    const statusText =
                      sib.status === 'allied'
                        ? 'พันธมิตร'
                        : sib.status === 'defeated'
                          ? 'พ่ายแพ้แล้ว'
                          : sib.status === 'imprisoned'
                            ? 'ถูกจองจำ'
                            : 'คู่แข่ง';
                    return (
                      <div
                        key={sib.id}
                        className="bg-[#F6F9F6] border border-[#C9D6CF] rounded-xl p-3.5 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-sm font-bold text-[#1D2724]">
                              {sib.roleLabel} {sib.name} ({sib.ageYears} ปี)
                            </div>
                            <div className="text-xs text-[#56655F]">{sib.personality}</div>
                          </div>
                          <div className="text-right text-xs font-num shrink-0">
                            <div className="font-bold text-[#765A1E]">{statusText}</div>
                            <div className="text-[#56655F]">
                              พลัง {sib.power} · สัมพันธ์ {sib.affinity}
                            </div>
                          </div>
                        </div>

                        {sib.status === 'rival' && onInteractRoyalSibling && (
                          <div className="grid grid-cols-3 gap-1.5 pt-1">
                            <button
                              type="button"
                              disabled={gameState.silver < 25}
                              onClick={() => onInteractRoyalSibling(sib.id, 'ally')}
                              className="min-h-[36px] rounded-lg bg-[#275A4E] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                            >
                              ผูกมิตร (25)
                            </button>
                            <button
                              type="button"
                              disabled={gameState.silver < 35}
                              onClick={() => onInteractRoyalSibling(sib.id, 'scheme')}
                              className="min-h-[36px] rounded-lg bg-[#765A1E] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                            >
                              อุบาย ({schemeOdds.chance}%)
                            </button>
                            <button
                              type="button"
                              disabled={gameState.ageYears < 14}
                              onClick={() => onInteractRoyalSibling(sib.id, 'duel')}
                              className="min-h-[36px] rounded-lg bg-[#8F352A] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                            >
                              ประลอง ({duelOddsSib.chance}%)
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Throne Ascension Actions */}
                {onAttemptThroneSuccession && (
                  <div className="bg-[#F6F9F6] border border-[#C9D6CF] rounded-xl p-4 space-y-2.5">
                    <div className="text-sm font-bold text-[#1D2724]">
                      ศึกชิงราชบัลลังก์ (พลังปัจจุบัน {royalPower})
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <button
                        type="button"
                        disabled={Boolean(claimOdds.blockedReason)}
                        onClick={() => onAttemptThroneSuccession('claim_succession')}
                        className="min-h-[42px] px-3 rounded-lg bg-[#275A4E] hover:bg-[#1E473D] disabled:bg-[#CED9D3] disabled:text-[#66756F] text-white text-xs font-bold cursor-pointer"
                      >
                        รับราชสมบัติ ({claimOdds.chance}%)
                      </button>
                      <button
                        type="button"
                        disabled={Boolean(coupOdds.blockedReason)}
                        onClick={() => onAttemptThroneSuccession('coup')}
                        className="min-h-[42px] px-3 rounded-lg bg-[#765A1E] hover:bg-[#5E4717] disabled:bg-[#CED9D3] disabled:text-[#66756F] text-white text-xs font-bold cursor-pointer"
                      >
                        ก่อรัฐประหาร ({coupOdds.chance}%)
                      </button>
                      <button
                        type="button"
                        disabled={Boolean(duelOdds.blockedReason)}
                        onClick={() => onAttemptThroneSuccession('duel')}
                        className="min-h-[42px] px-3 rounded-lg bg-[#8F352A] hover:bg-[#732820] disabled:bg-[#CED9D3] disabled:text-[#66756F] text-white text-xs font-bold cursor-pointer"
                      >
                        ท้าชิงบัลลังก์ ({duelOdds.chance}%)
                      </button>
                    </div>
                    {(claimOdds.blockedReason || coupOdds.blockedReason) && (
                      <div className="text-xs text-[#56655F]">
                        {claimOdds.blockedReason || coupOdds.blockedReason}
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* SUB-TAB 7: เส้นทาง (ROYAL PROGRESSION ROADMAP) */}
        {royalSubTab === 'path' && (
          <div className="space-y-2.5">
            <div className="bg-[#F6F9F6] border border-[#C9D6CF] rounded-xl p-4 space-y-1">
              <h3 className="text-sm font-bold text-[#1D2724]">เส้นทางราชวงศ์ ({dynastyName})</h3>
              <p className="text-xs text-[#56655F]">
                สะสมอิทธิพลและความโปรดปรานเพื่อเลื่อนพระอิสริยยศทั้ง 5 ขั้น สู่บัลลังก์องค์จักรพรรดิ
              </p>
            </div>

            {ROYAL_RANK_LADDER.map((tierMeta) => {
              const currentTier = royal.royalRankTier || 1;
              const passed = isMonarch || currentTier > tierMeta.tier;
              const isCurr = !isMonarch && currentTier === tierMeta.tier;
              const label = isFemale ? tierMeta.femaleTitle : tierMeta.maleTitle;
              return (
                <div
                  key={tierMeta.tier}
                  className={`rounded-xl border p-3.5 space-y-1 ${
                    isCurr
                      ? 'bg-[#EEF5F0] border-[#275A4E]'
                      : passed
                        ? 'bg-[#F6F9F6] border-[#C9D6CF]'
                        : 'bg-[#F6F9F6]/70 border-[#D5DFD9]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-sm font-bold text-[#1D2724]">
                      ขั้น {tierMeta.tier}/5 · {label}
                    </div>
                    <span
                      className={`text-xs font-bold ${
                        isCurr
                          ? 'text-[#275A4E]'
                          : passed
                            ? 'text-[#765A1E]'
                            : 'text-[#7A8781]'
                      }`}
                    >
                      {isCurr ? 'ขั้นปัจจุบัน' : passed ? 'ผ่านแล้ว' : 'ยังไม่ถึง'}
                    </span>
                  </div>
                  <div className="text-xs text-[#56655F]">
                    ที่พำนัก: {tierMeta.residenceName} · เบี้ยหวัด {tierMeta.annualStipend} ตำลึง/ปี · เพดานอิทธิพล {tierMeta.influenceCap}
                  </div>
                  {tierMeta.tier > 1 && (
                    <div className="text-[11px] font-num text-[#66756F]">
                      เงื่อนไข: อิทธิพล {tierMeta.reqInfluence} · ความโปรดปราน {tierMeta.reqFavor} · อายุ {tierMeta.reqAge} ปี
                    </div>
                  )}
                </div>
              );
            })}

            <div
              className={`rounded-xl border p-3.5 space-y-1 ${
                isMonarch ? 'bg-[#FDF4DE] border-[#DFC078]' : 'bg-[#F6F9F6]/70 border-[#D5DFD9]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="text-sm font-bold text-[#765A1E]">
                  จุดสูงสุด · {isFemale ? 'องค์จักรพรรดินี' : 'องค์จักรพรรดิ'}แห่งแผ่นดิน
                </div>
                <span className="text-xs font-bold text-[#765A1E]">
                  {isMonarch ? 'ครองราชย์แล้ว' : 'เป้าหมายสูงสุด'}
                </span>
              </div>
              <div className="text-xs text-[#56655F]">
                ปลดล็อกอำนาจออกพระราชโองการ บริหารพระคลังหลวง กรีฑาทัพ และแต่งตั้งทายาทสืบสันตติวงศ์
              </div>
            </div>
          </div>
        )}

        {royalSubTab === 'provinces' && (
          <LegacyDynastySystemPanel gameState={gameState} legacyActions={legacyActions} />
        )}
      </div>
    );
  }

  // ============================================================
  // BRANCH B: OFFICIAL COURT + IMPERIAL EXAM + DYNASTY FOUNDING
  // (Shown for Officials, Scholars/Mortals aged 15+, or Powerhouses)
  // ============================================================
  const isCultivator = Boolean(gameState.cultivationUnlocked);
  const canParticipateOfficial = !isCultivator || Boolean(gameState.dualPathGranted);
  const effStats = getEffectiveStats(gameState);
  const currentExamTier = (gameState.examTier ?? 0) as OfficialExamTier;
  const currentExamMeta = getExamTierMeta(currentExamTier);
  const nextExamTier =
    currentExamTier < 3 ? ((currentExamTier + 1) as Exclude<OfficialExamTier, 0>) : null;
  const nextExamOdds = nextExamTier ? getImperialExamOdds(gameState, nextExamTier) : null;
  const canVisitCapital = canVisitLocation(gameState, 2, 'golden_capital');
  const isExamOpenByAge = gameState.ageYears <= OFFICIAL_EXAM_MAX_AGE;

  const officialMeta =
    canParticipateOfficial && gameState.officialRank > 0
      ? getOfficialRankMeta(gameState.officialRank as OfficialRankLevel)
      : undefined;
  const nextOfficialMeta =
    canParticipateOfficial && gameState.officialRank > 1
      ? getOfficialRankMeta((gameState.officialRank - 1) as OfficialRankLevel)
      : undefined;

  const officialPromoStatus = getOfficialPromotionStatus(gameState);
  const meritRequired = officialMeta?.meritToPromote ?? 0;
  const hasEnoughMerit = Boolean(officialMeta && (gameState.officialMerit ?? 0) >= meritRequired);
  const hasRequiredExamTier = Boolean(
    nextOfficialMeta && currentExamTier >= nextOfficialMeta.requiredExamTier
  );
  const hasRequiredWisdom = Boolean(
    nextOfficialMeta && effStats.wisdom >= nextOfficialMeta.minWisdom
  );
  const hasRequiredAge = Boolean(nextOfficialMeta && gameState.ageYears >= nextOfficialMeta.minAge);
  const hasRequiredFavor = Boolean(
    nextOfficialMeta && (gameState.imperialFavor ?? 50) >= nextOfficialMeta.minFavor
  );
  const hasRequiredApproval = Boolean(
    nextOfficialMeta && (gameState.courtApproval ?? 55) >= nextOfficialMeta.minApproval
  );
  const hasRequiredTenure =
    officialPromoStatus.yearsSinceLastPromote >= officialPromoStatus.tenureCooldownYears;
  const activeCourtCase = getActiveCourtCase(gameState);
  const salarySummary = getOfficialSalarySummary(gameState);
  const courtCasesUsed =
    (gameState.courtCasesLastYear ?? -1) === gameState.ageYears
      ? gameState.courtCasesUsedYear ?? 0
      : 0;
  const courtCasesLeft = Math.max(0, 3 - courtCasesUsed);
  const reliefUsedThisYear = (gameState.officialReliefYear ?? -1) === gameState.ageYears;
  const audienceUsedThisYear = (gameState.officialAudienceYear ?? -1) === gameState.ageYears;
  const reliefCost =
    gameState.officialRank > 0 ? Math.max(25, (10 - gameState.officialRank) * 20) : 25;
  const courtApprovalVal = Math.round(gameState.courtApproval ?? 55);
  const imperialFavorVal = Math.round(gameState.imperialFavor ?? 50);
  const courtIntegrityVal = Math.round(gameState.courtIntegrity ?? 20);
  const examHonorMeta = EXAM_HONOR_META[gameState.examHonor || 'none'];
  const foundCheck = canFoundNewDynasty(gameState);

  return (
    <div className="p-3.5 space-y-4 bg-[#E9EFEA] min-h-full">
      {/* House of Legacy Deep Clan, Provinces, Fiefs, Military & 2-Path Dynasty System */}
      <LegacyDynastySystemPanel gameState={gameState} legacyActions={legacyActions} />

      {/* Official Career Desk (if Official or eligible Mortal) */}
      {canParticipateOfficial && (
        <>
          {officialMeta && (
            <div className="bg-[#F6F9F6] border border-[#C9D6CF] rounded-xl p-4 space-y-3">
              <div className="flex items-start justify-between gap-2 flex-wrap">
                <div>
                  <div className="text-xs text-[#765A1E] font-semibold">
                    ขุนนางราชสำนัก · ขั้น {officialMeta.rank}
                  </div>
                  <h3 className="text-base font-bold text-[#1D2724] mt-0.5">
                    {officialMeta.title} ({officialMeta.courtRole})
                  </h3>
                  <div className="text-xs text-[#56655F] mt-0.5">
                    เบี้ยหวัด{' '}
                    <strong className="font-num text-[#765A1E]">
                      {salarySummary.effectiveSalary} ตำลึง/เดือน
                    </strong>{' '}
                    · สายงาน{' '}
                    {OFFICIAL_BRANCH_META.find(
                      (b) => b.id === (gameState.officialBranch || 'civil')
                    )?.shortName || 'สายพลเรือน'}
                  </div>
                </div>
                {onSwitchOfficialBranch && (
                  <div className="flex items-center gap-1 flex-wrap">
                    {OFFICIAL_BRANCH_META.map((branchMeta) => (
                      <button
                        key={branchMeta.id}
                        type="button"
                        onClick={() => onSwitchOfficialBranch(branchMeta.id)}
                        className={`min-h-[34px] px-2.5 rounded-full text-[11px] font-bold border cursor-pointer whitespace-nowrap ${
                          (gameState.officialBranch || 'civil') === branchMeta.id
                            ? 'bg-[#765A1E] text-white border-[#5C4515]'
                            : 'bg-[#FAFBF9] text-[#56655F] border-[#C9D6CF]'
                        }`}
                      >
                        {branchMeta.shortName}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#DCE4DF] text-xs">
                <div>
                  <div className="text-[11px] text-[#56655F]">ความโปรดปราน</div>
                  <div className="font-num font-bold text-[#765A1E]">{imperialFavorVal}/100</div>
                </div>
                <div>
                  <div className="text-[11px] text-[#56655F]">ศรัทธาประชาชน</div>
                  <div className="font-num font-bold text-[#2C6B59]">{courtApprovalVal}/100</div>
                </div>
                <div>
                  <div className="text-[11px] text-[#56655F]">ความซื่อสัตย์</div>
                  <div className="font-num font-bold text-[#1D2724]">{courtIntegrityVal}</div>
                </div>
              </div>

              {/* Active Court Case */}
              {activeCourtCase && onResolveCourtCase ? (
                <div className="bg-[#FAFBF9] border border-[#D4CBB8] rounded-lg p-3 space-y-2">
                  <div className="text-xs font-bold text-[#765A1E]">
                    ฎีการอตัดสิน: {activeCourtCase.title}
                  </div>
                  <p className="text-xs text-[#4C5A54] leading-relaxed">
                    {activeCourtCase.description}
                  </p>
                  <div className="space-y-1.5">
                    {activeCourtCase.choices.map((ch) => (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => onResolveCourtCase(ch.id)}
                        className="w-full text-left p-2.5 rounded-lg bg-[#F6F9F6] hover:bg-[#E9EFEA] border border-[#C9D6CF] text-xs cursor-pointer"
                      >
                        <div className="font-bold text-[#1D2724]">{ch.label}</div>
                        <div className="text-[11px] text-[#56655F] mt-0.5">{ch.hint}</div>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                onDrawCourtCase && (
                  <button
                    type="button"
                    disabled={courtCasesLeft <= 0}
                    onClick={onDrawCourtCase}
                    className="w-full min-h-[42px] rounded-lg bg-[#275A4E] hover:bg-[#1E473D] disabled:bg-[#CED9D3] disabled:text-[#66756F] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <PixelScrollIcon className="w-4 h-4" />
                    {courtCasesLeft > 0
                      ? `เปิดอ่านฎีการาชการ (เหลือ ${courtCasesLeft}/3 ครั้งปีนี้)`
                      : 'สะสางฎีกาประจำปีครบแล้ว รอขึ้นปีใหม่'}
                  </button>
                )
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  disabled={reliefUsedThisYear || gameState.silver < reliefCost || !onConductRelief}
                  onClick={onConductRelief}
                  className="min-h-[40px] px-3 rounded-lg bg-[#FAFBF9] border border-[#C9D6CF] text-xs font-bold text-[#1D2724] flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <PixelHandshakeIcon className="w-3.5 h-3.5" />
                  {reliefUsedThisYear ? 'ตรวจราษฎรแล้วปีนี้' : `บรรเทาทุกข์ (${reliefCost} ตำลึง)`}
                </button>
                <button
                  type="button"
                  disabled={audienceUsedThisYear || !onAttendAudience}
                  onClick={onAttendAudience}
                  className="min-h-[40px] px-3 rounded-lg bg-[#FAFBF9] border border-[#C9D6CF] text-xs font-bold text-[#1D2724] flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <PixelRoyalCrownIcon className="w-3.5 h-3.5" />
                  {audienceUsedThisYear ? 'เข้าเฝ้าแล้วปีนี้' : 'เข้าเฝ้าถวายรายงาน'}
                </button>
                <button
                  type="button"
                  disabled={!onCollectGraft}
                  onClick={onCollectGraft}
                  className="min-h-[40px] px-3 rounded-lg bg-[#FAFBF9] border border-[#DFC0B8] text-xs font-bold text-[#8F352A] flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <PixelAlertIcon className="w-3.5 h-3.5" />
                  รับส่วยใต้โต๊ะ
                </button>
              </div>

              {/* Promotion Ladder */}
              <div className="pt-2 border-t border-[#DCE4DF] space-y-2">
                {nextOfficialMeta ? (
                  <>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[#1D2724]">
                        เลื่อนขั้นถัดไป: {nextOfficialMeta.title}
                      </span>
                      <span className="font-num font-bold text-[#765A1E]">
                        {Math.round(gameState.officialMerit)} / {meritRequired} ผลงาน
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#DCE4DF] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#8E6F2B]"
                        style={{
                          width: `${Math.min(
                            100,
                            Math.round((gameState.officialMerit / Math.max(1, meritRequired)) * 100)
                          )}%`,
                        }}
                      />
                    </div>
                    <div className="text-[11px] text-[#56655F] flex flex-wrap gap-x-2.5 gap-y-1 font-num">
                      <span className={hasEnoughMerit ? 'text-[#2C6B59] font-semibold' : ''}>
                        ผลงาน {Math.round(gameState.officialMerit)}/{meritRequired}
                      </span>
                      <span>·</span>
                      <span className={hasRequiredExamTier ? 'text-[#2C6B59] font-semibold' : 'text-[#A8382B]'}>
                        {getExamTierMeta(nextOfficialMeta.requiredExamTier)?.shortName}
                      </span>
                      <span>·</span>
                      <span className={hasRequiredAge ? 'text-[#2C6B59] font-semibold' : 'text-[#A8382B]'}>
                        อายุ {gameState.ageYears}/{nextOfficialMeta.minAge} ปี
                      </span>
                      <span>·</span>
                      <span className={hasRequiredTenure ? 'text-[#2C6B59] font-semibold' : 'text-[#A8382B]'}>
                        อายุงานขั้นนี้ {Math.max(0, officialPromoStatus.yearsSinceLastPromote)}/
                        {officialPromoStatus.tenureCooldownYears} ปี
                      </span>
                      <span>·</span>
                      <span className={hasRequiredWisdom ? 'text-[#2C6B59] font-semibold' : 'text-[#A8382B]'}>
                        ปัญญา {effStats.wisdom}/{nextOfficialMeta.minWisdom}
                      </span>
                      <span>·</span>
                      <span className={hasRequiredFavor ? 'text-[#2C6B59] font-semibold' : 'text-[#A8382B]'}>
                        โปรดปราน {imperialFavorVal}/{nextOfficialMeta.minFavor}
                      </span>
                      <span>·</span>
                      <span className={hasRequiredApproval ? 'text-[#2C6B59] font-semibold' : 'text-[#A8382B]'}>
                        ศรัทธา {courtApprovalVal}/{nextOfficialMeta.minApproval}
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={!officialPromoStatus.canPromote || !onPromoteOfficial}
                      onClick={onPromoteOfficial}
                      className="w-full min-h-[42px] rounded-lg bg-[#765A1E] hover:bg-[#5E4717] disabled:bg-[#CED9D3] disabled:text-[#66756F] text-white text-xs font-bold cursor-pointer"
                    >
                      {officialPromoStatus.canPromote
                        ? `รับพระราชโองการเลื่อนเป็นขั้น ${gameState.officialRank - 1}`
                        : officialPromoStatus.blockedReason || 'สะสมคุณสมบัติให้ครบก่อน'}
                    </button>
                  </>
                ) : (
                  <div className="text-xs font-bold text-[#765A1E]">
                    ท่านดำรงตำแหน่งขุนนางขั้น 1 อัครมหาเสนาบดีสูงสุดแห่งราชสำนักแล้ว!
                  </div>
                )}

                {onResignOfficial && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={onResignOfficial}
                      className="text-xs font-semibold text-[#8F352A] hover:underline py-1 cursor-pointer"
                    >
                      ทูลเกล้าฯ ขอลาออกจากตำแหน่งขุนนาง
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Imperial Exam Hall — Hidden completely when ageYears > OFFICIAL_EXAM_MAX_AGE (35) */}
          {isExamOpenByAge && (
            <div className="bg-[#F6F9F6] border border-[#C9D6CF] rounded-xl p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <PixelGradCapIcon className="w-4 h-4 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[11px] text-[#56655F]">
                      สนามสอบคัดเลือกขุนนาง (เปิดสอบถึงอายุ {OFFICIAL_EXAM_MAX_AGE} ปี)
                    </div>
                    <div className="text-sm font-bold text-[#1D2724]">
                      {currentExamMeta ? currentExamMeta.name : 'ยังไม่มีวุฒิสอบราชสำนัก'}
                    </div>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-[10px] text-[#56655F]">ปัญญา / ความรู้เรียน</div>
                  <div className="text-xs font-bold font-num text-[#2C6B59]">
                    {effStats.wisdom} / {gameState.studyScore ?? 0}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-1.5 text-center">
                {EXAM_TIER_META.map((em) => {
                  const passed = currentExamTier >= em.tier;
                  return (
                    <div
                      key={em.tier}
                      className={`px-2 py-2 rounded-lg border text-xs font-semibold ${
                        passed
                          ? 'bg-[#EAF3EE] border-[#8EC2A9] text-[#2C6B59]'
                          : 'bg-[#FAFBF9] border-[#C9D6CF] text-[#56655F]'
                      }`}
                    >
                      <div className="truncate">{em.shortName}</div>
                      <div className="text-[10px] font-normal truncate mt-0.5">
                        {passed ? 'สอบผ่านแล้ว' : em.requiresCapital ? 'เมืองหลวง' : 'ทุกพื้นที่'}
                      </div>
                    </div>
                  );
                })}
              </div>

              {nextExamTier && nextExamOdds ? (
                <div className="bg-[#FAFBF9] border border-[#C9D6CF] rounded-lg p-3 space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="font-bold text-[#1D2724]">
                      การสอบถัดไป: {nextExamOdds.tierMeta.name}
                    </span>
                    <span className="font-num font-bold text-[#2C6B59]">
                      โอกาสสอบติด ~{nextExamOdds.passChance}%
                    </span>
                  </div>
                  <p className="text-[11px] text-[#56655F] leading-relaxed">
                    {nextExamOdds.tierMeta.description}
                  </p>
                  <div className="text-[11px] text-[#3D4641] flex flex-wrap gap-x-3 gap-y-1 font-num">
                    <span>
                      ปัญญา {effStats.wisdom}/{nextExamOdds.tierMeta.minWisdom}
                    </span>
                    <span>·</span>
                    <span>
                      ความรู้เรียน {gameState.studyScore ?? 0}/{nextExamOdds.tierMeta.minStudyScore}
                    </span>
                    <span>·</span>
                    <span>ค่าสมัคร {nextExamOdds.tierMeta.silverFee} ตำลึง</span>
                  </div>
                  {nextExamOdds.reason && (
                    <div className="text-[11px] text-[#A8382B] font-medium">
                      {nextExamOdds.reason}
                    </div>
                  )}
                  <div className="flex items-center gap-2 flex-wrap pt-1">
                    {onAttemptExam && (
                      <button
                        type="button"
                        disabled={!nextExamOdds.canAttempt}
                        onClick={() => onAttemptExam(nextExamTier)}
                        className="flex-1 min-h-[42px] px-3 rounded-lg bg-[#275A4E] hover:bg-[#1E473D] disabled:bg-[#CED9D3] disabled:text-[#66756F] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <PixelGradCapIcon className="w-4 h-4" />
                        เข้าสอบ{nextExamOdds.tierMeta.shortName}
                      </button>
                    )}
                    {nextExamOdds.tierMeta.requiresCapital &&
                      gameState.locationId !== 'golden_capital' &&
                      onTravelToLocation &&
                      canVisitCapital && (
                        <button
                          type="button"
                          disabled={Boolean(gameState.travelState)}
                          onClick={() => onTravelToLocation('golden_capital')}
                          className="min-h-[42px] px-3 rounded-lg bg-[#FAFBF9] border border-[#C9D6CF] text-[#765A1E] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <PixelNavigationIcon className="w-3.5 h-3.5" />
                          ไปเมืองหลวง
                        </button>
                      )}
                  </div>
                </div>
              ) : (
                <div className="text-xs font-semibold text-[#2C6B59] bg-[#EAF3EE] px-3 py-2.5 rounded-lg">
                  สอบผ่านครบทุกวุฒิราชสำนักแล้ว! ({examHonorMeta.label})
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* Found New Dynasty (for qualified Officials / Cultivators / High Fame aged 20+) */}
      {gameState.ageYears >= 20 && (
        <div className="bg-[#FAFBF9] border border-[#DFC078] rounded-xl p-4 space-y-3">
          <div>
            <div className="text-xs font-semibold text-[#765A1E]">
              สถาปนาราชวงศ์ใหม่แห่งทวีปดาราคราม
            </div>
            <h3 className="text-sm font-bold text-[#1D2724] mt-0.5">
              ประกาศตั้งราชวงศ์ของตนเองและเถลิงถวัลยราชสมบัติ
            </h3>
          </div>
          <div className="text-xs text-[#56655F] space-y-1 font-num">
            <div>
              เงื่อนไข: อายุ 20+ ({gameState.ageYears} ปี) · ขุนนางขั้น 1–2 หรือ หลอมแก่นปราณ+ หรือ ชื่อเสียง 450+ (มี {gameState.fame}) · เงิน 1,500 ตำลึง
            </div>
          </div>
          <input
            type="text"
            value={dynastyNameInput}
            onChange={(e) => setDynastyNameInput(e.target.value)}
            maxLength={24}
            placeholder={`ตั้งชื่อราชวงศ์ (เช่น ราชวงศ์${gameState.characterName.slice(0, 6)})`}
            className="w-full min-h-[40px] px-3 rounded-lg border border-[#C9D6CF] bg-white text-xs text-[#1D2724]"
          />
          {foundCheck.reason && (
            <div className="text-xs text-[#A8382B] font-medium">{foundCheck.reason}</div>
          )}
          <button
            type="button"
            disabled={!foundCheck.eligible || !onFoundNewDynasty}
            onClick={() => onFoundNewDynasty && onFoundNewDynasty(dynastyNameInput)}
            className="w-full min-h-[42px] rounded-lg bg-[#765A1E] hover:bg-[#5E4717] disabled:bg-[#CED9D3] disabled:text-[#66756F] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <PixelRoyalCrownIcon className="w-4 h-4" />
            ประกาศสถาปนาราชวงศ์ใหม่ (1,500 ตำลึง)
          </button>
        </div>
      )}
    </div>
  );
};
