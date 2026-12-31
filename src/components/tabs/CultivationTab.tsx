import React, { useMemo, useState } from 'react';
import {
  PixelAlertIcon,
  PixelBoltIcon,
  PixelBookIcon,
  PixelCheckIcon,
  PixelCloseIcon,
  PixelFlameIcon,
  PixelFlaskIcon,
  PixelGradCapIcon,
  PixelHammerIcon,
  PixelLockIcon,
  PixelMedalIcon,
  PixelPagodaIcon,
  PixelPlusIcon,
  PixelRoyalCrownIcon,
  PixelScrollIcon,
  PixelSparkleIcon,
  PixelStoreIcon,
  PixelSwordIcon,
  PixelTaijiIcon,
  PixelUpArrowIcon,
} from '../PixelIcons';
import {
  CRAFTING_RECIPES,
  CULTIVATION_STAGES,
  CULTIVATION_STANCES,
  ELEMENT_COLORS,
  ELEMENT_LABELS,
  MANUAL_TIER_META,
  OFFICIAL_EXAM_MAX_AGE,
  RARITY_LABELS,
  SECT_DEFINITIONS,
  SECT_MISSIONS,
  SECT_RANKS,
  SECT_TREASURY_OFFERS,
  STAT_LABELS,
  getExamTierMeta,
  getItemById,
  getManualTierRank,
  getMerchantRankMeta,
  getOfficialRankMeta,
  getProfessionRankTitle,
  getProfessionReqExp,
  getRecommendedManualTierForRealm,
  getRoyalRankMeta,
  getSectById,
  getSectRankMeta,
  getTechniqueById,
} from '../../data/lore';
import {
  canJoinSect,
  findMatchingRecipe,
  getBreakthroughChance,
  getBreakthroughDeathRisk,
  getCraftingSuccessRate,
  getCultivationBreakdown,
  getDemonicQiBonusPct,
  getDynastyPeerageLabel,
  getOfficialSalarySummary,
  getSpiritRootMultiplier,
  getStageTribulationFatalRisk,
  hasFireElement,
} from '../../engine/gameEngine';
import {
  CraftingRecipe,
  CraftingResult,
  CultivationStanceId,
  GameState,
  ManualTier,
  OfficialExamTier,
  OfficialRankLevel,
  ProfessionType,
  SectId,
  StatKey,
  TabId,
} from '../../types/game';

interface CultivationTabProps {
  gameState: GameState;
  mode?: 'cultivation' | 'sect';
  onAttemptBreakthrough: () => void;
  onEnterDemonicPath?: () => void;
  onStartMerchantCareer?: () => void;
  onOpenTitles?: () => void;
  onUseItem?: (itemId: string) => void;
  onSetCultivationStance?: (stance: CultivationStanceId) => void;
  onSecludedRetreat?: () => void;
  onJumpToTab?: (tab: TabId) => void;
  onJoinSect?: (sectId: SectId) => void;
  onLeaveSect?: () => void;
  onPerformSectMission?: (missionId: string) => void;
  onAttendSectSermon?: () => void;
  onSparInSectArena?: () => void;
  onPromoteSectRank?: () => void;
  onBuySectTreasuryOffer?: (offerId: string) => void;
  onExecuteSectMasterDecree?: (decree: 'recruit' | 'tribute' | 'expedition') => void;
  onComprehendLaws?: () => void;
  onRefineEssence?: () => void;
  onCultivateHeavenDefiance?: () => void;
  onEquipTechnique: (techId: string) => void;
  onTrainTechnique: (techId: string) => void;
  onCraftInFurnace: (
    profession: ProfessionType,
    slotItemIds: (string | null)[]
  ) => CraftingResult;
}

type CultivatorInnerTab = 'realm' | 'alchemy' | 'forging';

export const CultivationTab: React.FC<CultivationTabProps> = ({
  gameState,
  mode = 'cultivation',
  onAttemptBreakthrough,
  onEnterDemonicPath,
  onStartMerchantCareer,
  onOpenTitles,
  onUseItem,
  onSetCultivationStance,
  onSecludedRetreat,
  onJumpToTab,
  onJoinSect,
  onLeaveSect,
  onPerformSectMission,
  onAttendSectSermon,
  onSparInSectArena,
  onPromoteSectRank,
  onBuySectTreasuryOffer,
  onExecuteSectMasterDecree,
  onComprehendLaws,
  onRefineEssence,
  onCultivateHeavenDefiance,
  onEquipTechnique,
  onTrainTechnique,
  onCraftInFurnace,
}) => {
  const [innerTab, setInnerTab] = useState<CultivatorInnerTab>('realm');
  const [slots, setSlots] = useState<(string | null)[]>([null, null, null]);
  const [lastCraftResult, setLastCraftResult] = useState<CraftingResult | null>(null);

  const isCultivator = Boolean(gameState.cultivationUnlocked);
  const stage = CULTIVATION_STAGES[gameState.realmIndex] || CULTIVATION_STAGES[0];
  const nextStage = CULTIVATION_STAGES[gameState.realmIndex + 1];
  const canBreakthrough = Boolean(
    isCultivator &&
      gameState.spiritRoot?.hasRoot &&
      gameState.hasCultivationManual &&
      nextStage &&
      gameState.qi >= stage.qiRequired
  );

  const chance = getBreakthroughChance(gameState);
  const breakdown = getCultivationBreakdown(gameState);
  const rootMult = getSpiritRootMultiplier(gameState);
  const demonicQiBonusPct = getDemonicQiBonusPct(gameState);
  const deathRiskPct = getBreakthroughDeathRisk(gameState);
  const tribulationFatalRisk = getStageTribulationFatalRisk(gameState);
  const isDemonicPath = gameState.cultivationPath === 'demonic';
  const hasFire = hasFireElement(gameState);
  const karmaVal = gameState.karma ?? 0;

  const activeStanceId: CultivationStanceId = gameState.cultivationStance || 'balanced';
  const secludedDoneThisYear = (gameState.lastSecludedRetreatYear ?? -1) === gameState.ageYears;

  const activeManualTier: ManualTier = gameState.manualTier || 'earth';
  const activeManualMeta = MANUAL_TIER_META[activeManualTier];
  const recManualTier = getRecommendedManualTierForRealm(gameState.realmIndex);
  const recManualMeta = MANUAL_TIER_META[recManualTier];
  const isManualUnderleveled =
    isCultivator &&
    gameState.realmIndex < 35 &&
    getManualTierRank(activeManualTier) < getManualTierRank(recManualTier);

  const lawPct = Math.round(gameState.lawComprehension ?? 0);
  const essencePct = Math.round(gameState.essencePurity ?? 0);
  const defiancePct = Math.round(gameState.heavenDefiance ?? 0);

  const sealedManualEntries = useMemo(
    () =>
      gameState.inventory.filter((entry) => {
        const it = getItemById(entry.itemId);
        return Boolean(entry.quantity > 0 && it?.effects?.unsealMysteryManual);
      }),
    [gameState.inventory]
  );

  const activeSect = getSectById(gameState.sectMembership?.sectId);
  const activeSectRank = gameState.sectMembership
    ? getSectRankMeta(gameState.sectMembership.rankId)
    : null;
  const nextSectRank = activeSectRank
    ? SECT_RANKS.find((r) => r.order === activeSectRank.order + 1) || null
    : null;
  const sectMissionsUsed =
    gameState.sectMembership &&
    gameState.sectMembership.lastMissionYear === gameState.ageYears
      ? gameState.sectMembership.missionsUsedYear
      : 0;
  const sectMissionsLeft = Math.max(0, 3 - sectMissionsUsed);
  const sectSermonDone =
    Boolean(gameState.sectMembership) &&
    (gameState.sectMembership?.lastSermonYear ?? -1) === gameState.ageYears;
  const sectSparDone =
    Boolean(gameState.sectMembership) &&
    (gameState.sectMembership?.lastSparYear ?? -1) === gameState.ageYears;
  const sectDecreeDone =
    Boolean(gameState.sectMembership) &&
    (gameState.sectMembership?.lastMasterDecreeYear ?? -1) === gameState.ageYears;

  const activeProfession: ProfessionType = innerTab === 'forging' ? 'forging' : 'alchemy';
  const profProgress =
    activeProfession === 'alchemy' ? gameState.alchemy : gameState.forging;
  const profReqExp = getProfessionReqExp(profProgress.level);
  const profPct =
    profProgress.level >= 5
      ? 100
      : Math.min(100, Math.round((profProgress.exp / profReqExp) * 100));
  const profTitle = getProfessionRankTitle(activeProfession, profProgress.level);

  const availableMaterials = useMemo(() => {
    const allowedCategories =
      activeProfession === 'alchemy' ? ['herb', 'treasure'] : ['ore', 'treasure'];
    const placedCounts: Record<string, number> = {};
    for (const id of slots) {
      if (id) placedCounts[id] = (placedCounts[id] || 0) + 1;
    }

    return gameState.inventory
      .map((entry) => {
        const item = getItemById(entry.itemId);
        if (!item || !allowedCategories.includes(item.category)) return null;
        if (item.id === 'treasure_fortune_coin') return null;
        const remaining = entry.quantity - (placedCounts[entry.itemId] || 0);
        return { item, totalQty: entry.quantity, remaining };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x && x.totalQty > 0));
  }, [gameState.inventory, activeProfession, slots]);

  const matchedRecipe = useMemo(
    () => findMatchingRecipe(activeProfession, slots),
    [activeProfession, slots]
  );

  const placedCount = slots.filter(Boolean).length;
  const craftingChance = getCraftingSuccessRate(gameState, activeProfession, matchedRecipe);
  const stonesCost = matchedRecipe ? matchedRecipe.stonesCost : 4;
  const recipesForTab = CRAFTING_RECIPES.filter((r) => r.profession === activeProfession);

  const handleSwitchInnerTab = (tab: CultivatorInnerTab) => {
    setInnerTab(tab);
    setSlots([null, null, null]);
    setLastCraftResult(null);
  };

  const handlePlaceMaterial = (itemId: string) => {
    const emptyIdx = slots.findIndex((s) => s === null);
    if (emptyIdx === -1) return;
    const nextSlots = [...slots];
    nextSlots[emptyIdx] = itemId;
    setSlots(nextSlots);
    setLastCraftResult(null);
  };

  const handleRemoveSlot = (index: number) => {
    const nextSlots = [...slots];
    nextSlots[index] = null;
    setSlots(nextSlots);
  };

  const handleLoadRecipe = (recipe: CraftingRecipe) => {
    const filled: (string | null)[] = [null, null, null];
    let idx = 0;
    for (const ing of recipe.ingredients) {
      for (let q = 0; q < ing.quantity; q++) {
        if (idx < 3) {
          filled[idx] = ing.itemId;
          idx += 1;
        }
      }
    }
    setSlots(filled);
    setLastCraftResult(null);
  };

  const handleForge = () => {
    const res = onCraftInFurnace(activeProfession, slots);
    setLastCraftResult(res);
    if (res.expGained > 0) {
      setSlots([null, null, null]);
    }
  };

  const currentStepNum =
    gameState.realmIndex >= 65
      ? 4
      : gameState.realmIndex >= 49
        ? 3
        : gameState.realmIndex >= 35
          ? 2
          : 1;
  const stepArcs = [
    { num: 1, label: 'ก้าวที่ 1 · กายและวิญญาณ' },
    { num: 2, label: 'ก้าวที่ 2 · กฎแห่งฟ้าดิน' },
    { num: 3, label: 'ก้าวที่ 3 · สี่ขอบเขตว่างเปล่า' },
    { num: 4, label: 'ก้าวที่ 4 · ย่ำสวรรค์' },
  ];

  // ===========================================================================
  // DEDICATED SECT TAB WORKSPACE (`สังกัด`)
  // ===========================================================================
  if (mode === 'sect') {
    return (
      <div className="p-3.5 space-y-4">
        {!gameState.sectMembership &&
        (Boolean(gameState.royalSuccession?.isRoyal) ||
          gameState.originId === 'imperial_royal' ||
          (gameState.officialRank ?? 0) > 0) ? (
          <div className="bg-[#fdf6ec] border border-[#d8b882] rounded-xl p-4 space-y-2 text-xs text-[#6b4f1d]">
            <div className="flex items-center gap-2 text-sm font-bold text-[#7D581B]">
              <PixelLockIcon className="w-4 h-4 text-[#9A6E24]" />
              <span>
                {Boolean(gameState.royalSuccession?.isRoyal) || gameState.originId === 'imperial_royal'
                  ? 'เชื้อพระวงศ์ไม่สามารถสมัครเข้าสำนักอื่นได้'
                  : 'ขุนนางราชสำนักไม่สามารถสมัครเข้าสำนักยุทธ์ได้'}
              </span>
            </div>
            <p className="leading-relaxed">
              {Boolean(gameState.royalSuccession?.isRoyal) || gameState.originId === 'imperial_royal'
                ? 'ด้วยฐานันดรศักดิ์แห่งราชวงศ์ ท่านมีสังกัดอยู่ใต้เบื้องพระยุคลบาทแล้ว จึงมิอาจฝากตัวเป็นศิษย์สำนักยุทธ์ภายนอกได้'
                : 'ผู้รับราชการเป็นขุนนางในราชสำนักต้องถือสัตย์ต่อแผ่นดินและองค์จักรพรรดิ จึงไม่สามารถสมัครเข้าสังกัดสำนักยุทธ์อื่นได้'}
            </p>
          </div>
        ) : !isCultivator || !gameState.spiritRoot?.hasRoot ? (
          <div className="bg-[#f6f9f6] border border-[#c9d6cf] rounded-xl p-4 space-y-2 text-xs text-[#56655f]">
            <div className="flex items-center gap-2 text-sm font-bold text-[#1d2724]">
              <PixelLockIcon className="w-4 h-4 text-[#7A6855]" />
              <span>ระบบสำนักเปิดรับเฉพาะผู้มีรากปราณและเปิดวิถีฝึกตนแล้ว</span>
            </div>
            <p className="leading-relaxed">
              รอพิธีตรวจรากปราณเมื่ออายุ 15 ปี และเปิดผนึกคัมภีร์วิชารวมปราณเสียก่อน จึงจะสามารถฝากตัวเป็นศิษย์สำนักใหญ่ในยุทธภพได้
            </p>
          </div>
        ) : !gameState.sectMembership || !activeSect || !activeSectRank ? (
          <div className="space-y-3">
            <div className="bg-[#f6f9f6] border border-[#c9d6cf] rounded-xl p-4 space-y-1.5">
              <div className="text-[11px] font-semibold text-[#214e4a]">
                หอรับศิษย์ห้ามหาสำนักแห่งทวีปดาราคราม
              </div>
              <h3 className="text-base font-bold text-[#1d2724]">
                เลือกสังกัดสำนักเพื่อรับเบี้ยหวัด ภารกิจ และคัมภีร์ประจำสำนัก
              </h3>
              <p className="text-xs text-[#56655f] leading-relaxed">
                แต่ละสำนักมอบโบนัสการดูดซับปราณ วิชาเฉพาะทาง และคลังสมบัติต่างกัน สามารถไต่เต้าจากศิษย์นอกจนถึงเจ้าสำนักได้
              </p>
            </div>

            <div className="space-y-2.5">
              {SECT_DEFINITIONS.map((sect) => {
                const joinCheck = canJoinSect(gameState, sect.id);
                const alignLabel =
                  sect.alignment === 'demonic'
                    ? 'สายมาร'
                    : sect.alignment === 'neutral'
                      ? 'สายกลาง'
                      : 'สายธรรมะ';
                const alignColor =
                  sect.alignment === 'demonic'
                    ? 'text-[#9F1239]'
                    : sect.alignment === 'neutral'
                      ? 'text-[#7D581B]'
                      : 'text-[#1E5B45]';

                return (
                  <div
                    key={sect.id}
                    className="bg-[#f6f9f6] border border-[#c9d6cf] rounded-xl p-3.5 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2 flex-wrap">
                      <div>
                        <div className={`text-[11px] font-bold ${alignColor}`}>
                          {alignLabel} · เจ้าสำนัก {sect.elderName}
                        </div>
                        <h4 className="text-sm font-bold text-[#1d2724]">{sect.name}</h4>
                        <div className="text-[11px] italic text-[#56655f] mt-0.5">
                          “{sect.motto}”
                        </div>
                      </div>
                      <div className="text-right text-xs font-num">
                        <div className="text-[#56655f]">ค่าแรกเข้า</div>
                        <div className="font-bold text-[#2c6b59]">{sect.entryFeeStones} หินวิญญาณ</div>
                      </div>
                    </div>

                    <p className="text-xs text-[#3D4641] leading-relaxed">{sect.description}</p>
                    <div className="text-[11px] font-semibold text-[#214e4a] bg-[#e9efea] border border-[#c9d6cf] rounded-lg px-2.5 py-1.5">
                      จุดเด่น: {sect.specialtySummary}
                    </div>

                    {joinCheck.reason && (
                      <div className="text-[11px] font-medium text-[#9F1239]">{joinCheck.reason}</div>
                    )}

                    <button
                      type="button"
                      disabled={!joinCheck.canJoin || !onJoinSect}
                      onClick={() => onJoinSect && onJoinSect(sect.id)}
                      className="wox-btn-primary w-full min-h-[40px] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <PixelPagodaIcon className="w-3.5 h-3.5" />
                      สมัครเข้าสังกัด {sect.name}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <>
            {/* 1. Sect Crest & Monthly Stipends */}
            <div className="bg-[#f6f9f6] border-2 border-[#7CA69B] rounded-xl p-4 space-y-3">
              <div className="flex items-start justify-between gap-2 flex-wrap">
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-[#214e4a]">
                    สำนักสังกัด · ตำแหน่งระดับ {activeSectRank.order}/7
                  </div>
                  <h3 className="text-base font-bold text-[#1d2724] truncate">{activeSect.name}</h3>
                  <div className="text-xs text-[#56655f] mt-0.5">
                    ตำแหน่ง: <strong className="text-[#2c6b59]">{activeSectRank.name}</strong> · สิทธิ์:{' '}
                    {activeSectRank.permissionsText}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-[10px] text-[#56655f]">เบี้ยหวัดรายเดือน</div>
                  <div className="text-xs font-bold font-num text-[#2c6b59]">
                    +{activeSectRank.monthlyStoneStipend} หิน · +{activeSectRank.monthlySilverStipend} ตำลึง
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#c9d6cf] text-xs">
                <div>
                  <div className="text-[11px] text-[#56655f]">คุณูปการสำนัก</div>
                  <div className="font-num font-bold text-[#1d2724] text-sm">
                    {gameState.sectMembership.contribution.toLocaleString()}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[#56655f]">โบนัสปราณสำนัก</div>
                  <div className="font-num font-bold text-[#2c6b59] text-sm">
                    +{activeSect.qiBonusPct + activeSectRank.qiBonusPct}%
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[#56655f]">บารมีในสำนัก</div>
                  <div className="font-num font-bold text-[#7D581B] text-sm">
                    {gameState.sectMembership.reputationInSect}/100
                  </div>
                </div>
              </div>

              {/* Promotion Ladder inside Sect */}
              <div className="pt-2 border-t border-[#c9d6cf] space-y-2">
                {nextSectRank ? (
                  <>
                    <div className="flex items-center justify-between text-xs gap-2">
                      <span className="font-semibold text-[#1d2724]">
                        เลื่อนตำแหน่งถัดไป: {nextSectRank.name}
                      </span>
                      <span className="font-num font-bold text-[#214e4a]">
                        {gameState.sectMembership.contribution} / {nextSectRank.requiredContribution} แต้ม
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#dce6e1] overflow-hidden">
                      <div
                        className="h-full bg-[#2c6b59] transition-all duration-200"
                        style={{
                          width: `${Math.min(
                            100,
                            Math.round(
                              (gameState.sectMembership.contribution /
                                Math.max(1, nextSectRank.requiredContribution)) *
                                100
                            )
                          )}%`,
                        }}
                      />
                    </div>
                    <div className="text-[11px] text-[#56655f]">
                      เงื่อนไขระดับพลัง:{' '}
                      <strong
                        className={
                          gameState.realmIndex >= nextSectRank.minRealmIndex
                            ? 'text-[#2c6b59]'
                            : 'text-[#9F1239]'
                        }
                      >
                        {CULTIVATION_STAGES[nextSectRank.minRealmIndex]?.fullName}
                      </strong>
                    </div>
                    <button
                      type="button"
                      disabled={
                        !onPromoteSectRank ||
                        gameState.sectMembership.contribution < nextSectRank.requiredContribution ||
                        gameState.realmIndex < nextSectRank.minRealmIndex
                      }
                      onClick={onPromoteSectRank}
                      className="wox-btn-primary w-full min-h-[42px] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <PixelUpArrowIcon className="w-4 h-4" />
                      เลื่อนตำแหน่งเป็น {nextSectRank.name}
                    </button>
                  </>
                ) : (
                  <div className="text-xs font-bold text-[#7D581B]">
                    ท่านขึ้นครองตำแหน่งสูงสุดเป็น &ldquo;เจ้าสำนัก&rdquo; แห่ง {activeSect.name} แล้ว!
                  </div>
                )}

                {onLeaveSect && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={onLeaveSect}
                      className="text-xs font-semibold text-[#8F352A] hover:underline py-1 cursor-pointer"
                    >
                      ถอนตัวออกจากสำนัก (เป็นผู้ฝึกตนอิสระ)
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* 2. Sect Master Decrees */}
            {gameState.sectMembership.rankId === 'sect_master' && onExecuteSectMasterDecree && (
              <div className="bg-[#FDF4DE] border border-[#DFC078] rounded-xl p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-sm font-bold text-[#7D581B]">โองการเจ้าสำนักประจำปี</h4>
                  <span className="text-[11px] font-semibold text-[#6B5023]">
                    {sectDecreeDone ? 'ประกาศครบแล้วในปีนี้' : 'สิทธิ์ 1 ครั้ง/ปี'}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <button
                    type="button"
                    disabled={sectDecreeDone || gameState.silver < 200}
                    onClick={() => onExecuteSectMasterDecree('recruit')}
                    className="wox-btn min-h-[44px] px-2.5 py-2 text-left text-xs cursor-pointer disabled:opacity-50"
                  >
                    <div className="font-bold text-[#1d2724]">รับศิษย์ใหญ่ (200 ตำลึง)</div>
                    <div className="text-[10px] text-[#56655f]">+45 ชื่อเสียง · +160 คุณูปการ</div>
                  </button>
                  <button
                    type="button"
                    disabled={sectDecreeDone}
                    onClick={() => onExecuteSectMasterDecree('tribute')}
                    className="wox-btn min-h-[44px] px-2.5 py-2 text-left text-xs cursor-pointer disabled:opacity-50"
                  >
                    <div className="font-bold text-[#2c6b59]">เก็บบรรณาการสาขา</div>
                    <div className="text-[10px] text-[#56655f]">รับหินวิญญาณและตำลึงจำนวนมาก</div>
                  </button>
                  <button
                    type="button"
                    disabled={sectDecreeDone}
                    onClick={() => onExecuteSectMasterDecree('expedition')}
                    className="wox-btn min-h-[44px] px-2.5 py-2 text-left text-xs cursor-pointer disabled:opacity-50"
                  >
                    <div className="font-bold text-[#7D581B]">ส่งกองสำรวจแดนลับ</div>
                    <div className="text-[10px] text-[#56655f]">ลุ้นโอสถ/แร่ระดับหายาก +24 หิน</div>
                  </button>
                </div>
              </div>
            )}

            {/* 3. Annual Sect Activities + Missions */}
            <div className="bg-[#f6f9f6] border border-[#c9d6cf] rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-[#1d2724]">ศาลาภารกิจและการฝึกฝนในสำนัก</h4>
                <span className="text-xs font-num font-bold text-[#214e4a]">
                  เหลือ {sectMissionsLeft}/3 ภารกิจปีนี้
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {onAttendSectSermon && (
                  <button
                    type="button"
                    disabled={sectSermonDone}
                    onClick={onAttendSectSermon}
                    className="wox-btn min-h-[42px] px-3 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <PixelBookIcon className="w-3.5 h-3.5" />
                    {sectSermonDone ? 'ฟังบรรยายธรรมแล้วปีนี้' : 'ฟังบรรยายธรรมอาวุโส (1/ปี)'}
                  </button>
                )}
                {onSparInSectArena && (
                  <button
                    type="button"
                    disabled={sectSparDone}
                    onClick={onSparInSectArena}
                    className="wox-btn min-h-[42px] px-3 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <PixelSwordIcon className="w-3.5 h-3.5" />
                    {sectSparDone ? 'ประลองลานศิษย์แล้วปีนี้' : 'ท้าประลองลานศิษย์ (1/ปี)'}
                  </button>
                )}
              </div>

              <div className="space-y-2 pt-1">
                {SECT_MISSIONS.map((m) => {
                  const lockedRank = activeSectRank.order < m.minRankOrder;
                  const lockedRealm = gameState.realmIndex < m.minRealmIndex;
                  const disabled = sectMissionsLeft <= 0 || lockedRank || lockedRealm || !onPerformSectMission;
                  return (
                    <div
                      key={m.id}
                      className="p-3 rounded-lg bg-white border border-[#c9d6cf] flex items-center justify-between gap-2 flex-wrap"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 text-xs">
                          <span className="font-bold text-[#1d2724]">{m.title}</span>
                          <span className="text-[11px] font-semibold text-[#214e4a]">({m.tierLabel})</span>
                        </div>
                        <p className="text-[11px] text-[#56655f] mt-0.5">{m.description}</p>
                        <div className="text-[11px] font-num text-[#2c6b59] mt-1">
                          รางวัล: +{m.contributionReward} คุณูปการ · +{m.stonesReward} หิน · +{m.silverReward} ตำลึง
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => onPerformSectMission && onPerformSectMission(m.id)}
                        className="wox-btn-primary min-h-[40px] px-3 text-xs font-bold shrink-0 cursor-pointer disabled:opacity-50 whitespace-nowrap"
                      >
                        {lockedRank
                          ? `ต้องระดับ ${m.minRankOrder}`
                          : lockedRealm
                            ? 'พลังไม่ถึง'
                            : 'รับภารกิจ'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 4. Sect Treasury Contribution Exchange */}
            <div className="bg-[#f6f9f6] border border-[#c9d6cf] rounded-xl p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-[#1d2724] flex items-center gap-1.5">
                  <PixelStoreIcon className="w-4 h-4 text-[#214e4a]" />
                  คลังสมบัติแลกคุณูปการสำนัก
                </h4>
                <span className="text-xs font-num font-bold text-[#7D581B]">
                  มี {gameState.sectMembership.contribution.toLocaleString()} แต้ม
                </span>
              </div>

              <div className="space-y-2">
                {SECT_TREASURY_OFFERS.filter(
                  (o) => !o.allowedSectIds || o.allowedSectIds.includes(activeSect.id)
                ).map((offer) => {
                  const lockedRank = activeSectRank.order < offer.minRankOrder;
                  const notEnoughPts = gameState.sectMembership!.contribution < offer.contributionCost;
                  const alreadyTech =
                    offer.kind === 'technique' &&
                    offer.targetId &&
                    gameState.techniques.some((t) => t.id === offer.targetId);
                  const disabled =
                    lockedRank || notEnoughPts || Boolean(alreadyTech) || !onBuySectTreasuryOffer;

                  return (
                    <div
                      key={offer.id}
                      className="p-2.5 rounded-lg bg-white border border-[#c9d6cf] flex items-center justify-between gap-2 flex-wrap"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold text-[#1d2724]">{offer.name}</div>
                        <div className="text-[11px] text-[#56655f]">{offer.description}</div>
                        <div className="text-[11px] font-num font-semibold text-[#7D581B] mt-0.5">
                          ใช้ {offer.contributionCost} คุณูปการ · ขั้นต่ำตำแหน่งระดับ {offer.minRankOrder}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => onBuySectTreasuryOffer && onBuySectTreasuryOffer(offer.id)}
                        className="wox-btn min-h-[40px] px-3 text-xs font-bold text-[#2c6b59] shrink-0 cursor-pointer disabled:opacity-50 whitespace-nowrap"
                      >
                        {alreadyTech ? 'เรียนรู้แล้ว' : lockedRank ? `ขั้น ${offer.minRankOrder}` : 'แลกเปลี่ยน'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </div>
    );
  }

  // ===========================================================================
  // ROLE-AWARE NON-CULTIVATOR VIEW (`วิถี` tab when NOT a cultivator yet)
  // ===========================================================================
  const isRoyal = Boolean(gameState.royalSuccession?.isRoyal);
  const officialMeta =
    gameState.officialRank > 0
      ? getOfficialRankMeta(gameState.officialRank as OfficialRankLevel)
      : undefined;
  const currentExamTier = (gameState.examTier ?? 0) as OfficialExamTier;
  const currentExamMeta = getExamTierMeta(currentExamTier);
  const salarySummary = getOfficialSalarySummary(gameState);
  const merchantRank = gameState.merchantRank ?? 0;
  const merchantMeta = merchantRank > 0 ? getMerchantRankMeta(merchantRank) : undefined;
  const nextMerchantMeta =
    merchantRank > 0 && merchantRank < 5 ? getMerchantRankMeta(merchantRank + 1) : undefined;

  if (!isCultivator) {
    const royal = gameState.royalSuccession;
    const royalTier = royal?.royalRankTier ?? 1;
    const royalRankMeta = getRoyalRankMeta(royalTier);
    const isMonarch = Boolean(
      royal && (royal.royalRole === 'emperor' || royal.royalRole === 'empress')
    );
    const royalTitle = royal
      ? royal.royalRole === 'princess' || royal.royalRole === 'empress'
        ? royalRankMeta.femaleTitle
        : royalRankMeta.maleTitle
      : '';
    const royalInfluence = Math.round(royal?.royalInfluence ?? 10);
    const royalFavor = Math.round(royal?.royalFavor ?? 25);
    const ageProgressPct = Math.min(100, Math.round((gameState.ageYears / 15) * 100));
    const merchantExpTarget = merchantMeta?.expToPromote || 1;
    const merchantExpPct =
      merchantRank >= 5
        ? 100
        : Math.min(100, Math.round(((gameState.merchantExp ?? 0) / merchantExpTarget) * 100));

    return (
      <div className="p-3.5 space-y-3.5">
        {/* Role-specific Primary Identity Card */}
        {isRoyal && royal ? (
          <div className="bg-[#f6f9f6] border border-[#c9d6cf] rounded-xl p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[11px] font-semibold text-[#765A1E]">
                  วิถีปัจจุบัน · สายเลือดเชื้อพระวงศ์
                </div>
                <h3 className="text-lg font-bold text-[#1d2724] mt-0.5 leading-snug">
                  {isMonarch ? getDynastyPeerageLabel(gameState) : royalTitle}
                </h3>
                <p className="text-xs text-[#56655f] mt-0.5">
                  {royal.dynastyName || 'ราชวงศ์ดาราทอง'} · ขั้นที่ {royalTier}/5 · เบี้ยหวัด {royalRankMeta.annualStipend} ตำลึง/ปี
                </p>
              </div>
              <PixelRoyalCrownIcon className="w-7 h-7 shrink-0" />
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-[#d8e2dc]">
              <div className="bg-[#e9efea] rounded-lg p-2.5 border border-[#c9d6cf]">
                <div className="text-[11px] text-[#56655f]">อิทธิพลในวัง</div>
                <div className="text-sm font-bold font-num text-[#765A1E]">
                  {royalInfluence} / {royalRankMeta.influenceCap}
                </div>
              </div>
              <div className="bg-[#e9efea] rounded-lg p-2.5 border border-[#c9d6cf]">
                <div className="text-[11px] text-[#56655f]">ความโปรดปราน</div>
                <div className="text-sm font-bold font-num text-[#2c6b59]">
                  {royalFavor} / 100
                </div>
              </div>
            </div>

            {onJumpToTab && (
              <button
                type="button"
                onClick={() => onJumpToTab('court')}
                className="w-full min-h-[44px] px-4 rounded-xl bg-[#765A1E] hover:bg-[#5E4716] text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <PixelRoyalCrownIcon className="w-4 h-4" />
                เข้าสู่หน้าราชสำนัก (ยศ · ขุนนาง · คำสั่ง · กลอุบาย)
              </button>
            )}
          </div>
        ) : officialMeta ? (
          <div className="bg-[#f6f9f6] border border-[#c9d6cf] rounded-xl p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[11px] font-semibold text-[#7A232D]">
                  วิถีปัจจุบัน · ขุนนางราชสำนักขั้น {gameState.officialRank}
                </div>
                <h3 className="text-lg font-bold text-[#1d2724] mt-0.5 leading-snug">
                  {officialMeta.title}
                </h3>
                <p className="text-xs text-[#56655f] mt-0.5">
                  {officialMeta.courtRole} · เบี้ยหวัด +{salarySummary.effectiveSalary} ตำลึง/เดือน
                </p>
              </div>
              <PixelGradCapIcon className="w-7 h-7 shrink-0 text-[#7A232D]" />
            </div>

            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#d8e2dc] text-xs">
              <div>
                <div className="text-[11px] text-[#56655f]">ผลงานราชการ</div>
                <div className="font-num font-bold text-[#1d2724]">
                  {Math.round(gameState.officialMerit ?? 0)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#56655f]">ศรัทธาราษฎร์</div>
                <div className="font-num font-bold text-[#2c6b59]">
                  {Math.round(gameState.courtApproval ?? 55)}/100
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#56655f]">ความโปรดปราน</div>
                <div className="font-num font-bold text-[#7A232D]">
                  {Math.round(gameState.imperialFavor ?? 50)}/100
                </div>
              </div>
            </div>

            {onJumpToTab && (
              <button
                type="button"
                onClick={() => onJumpToTab('court')}
                className="w-full min-h-[44px] px-4 rounded-xl bg-[#275A4E] hover:bg-[#1E473D] text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <PixelRoyalCrownIcon className="w-4 h-4" />
                เข้าสู่ศาลาราชสำนัก (ฎีกา · เลื่อนขั้น · สอบคัดเลือก)
              </button>
            )}
          </div>
        ) : merchantMeta ? (
          <div className="wox-card p-4 space-y-3 border-l-4 border-l-[#c89128]">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[11px] font-bold text-[#8f5c0d]">
                  วิถีปัจจุบัน · เส้นทางพ่อค้าขั้น {merchantMeta.rank}/5
                </div>
                <h3 className="text-lg font-bold text-[#1d2724] mt-0.5 leading-snug">
                  {merchantMeta.title}
                </h3>
                <p className="text-xs text-[#56655f] mt-0.5">
                  {merchantMeta.guildRole} · กำไรการค้าฐาน +{merchantMeta.monthlyBaseSilver} ตำลึง/เดือน
                </p>
              </div>
              <PixelStoreIcon className="w-7 h-7 shrink-0 text-[#9c6914]" />
            </div>

            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#d8e2dc] text-xs">
              <div>
                <div className="text-[11px] text-[#56655f]">โบนัสราคาขาย</div>
                <div className="font-num font-bold text-[#2c6b59]">
                  +{merchantMeta.sellBonusPct}%
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#56655f]">ชนะประมูลแล้ว</div>
                <div className="font-num font-bold text-[#8f5c0d]">
                  {gameState.auctionsWonCount ?? 0} ชิ้น
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#56655f]">เมืองหลวง</div>
                <div className="font-bold text-[#1d2724]">เปิดสิทธิ์เข้าแล้ว</div>
              </div>
            </div>

            {nextMerchantMeta ? (
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[#56655f]">
                    ความคืบหน้าสู่ «{nextMerchantMeta.title}»
                  </span>
                  <span className="font-num font-bold text-[#8f5c0d]">
                    {gameState.merchantExp ?? 0} / {merchantMeta.expToPromote}
                  </span>
                </div>
                <div className="wox-progress-track h-2">
                  <div
                    className="h-full bg-[#c89128] transition-all duration-200"
                    style={{ width: `${merchantExpPct}%` }}
                  />
                </div>
              </div>
            ) : (
              <div className="text-xs font-bold text-[#8f5c0d] bg-[#fdf5e0] border border-[#e3c678] rounded-[3px] px-3 py-1.5">
                ท่านบรรลุระดับสูงสุดแห่งหอการค้าทั่วทวีปดาราครามแล้ว!
              </div>
            )}

            <p className="text-[11px] text-[#56655f] leading-relaxed">
              เลือกวิถี <strong>&ldquo;ค้าขาย&rdquo;</strong> ด้านล่างฉากเพื่อเร่งเก็บกำไรและเลื่อนขั้น พร้อมเพิ่มโอกาสรับเทียบเชิญเข้า <strong>งานประมูลสมบัติ</strong> ตามหัวเมือง! (ตั้งแต่ขั้น 3 ขึ้นไป คู่แข่งในงานประมูลจะยอมถอยราคาเร็วขึ้น)
            </p>
          </div>
        ) : (
          <div className="bg-[#f6f9f6] border border-[#c9d6cf] rounded-xl p-4 space-y-3">
            <div>
              <div className="text-[11px] font-semibold text-[#56655f]">
                วิถีชีวิตปัจจุบัน
              </div>
              <h3 className="text-lg font-bold text-[#1d2724] mt-0.5 leading-snug">
                {gameState.ageYears < 15
                  ? 'วัยเยาว์ · เตรียมตัวรอทางแยกชีวิตวัย 15 ปี'
                  : gameState.spiritRoot?.hasRoot
                    ? 'ผู้มีรากปราณ · รอเปิดผนึกคัมภีร์วิชารวมปราณ'
                    : currentExamMeta
                      ? `บัณฑิตสามัญ · ${currentExamMeta.name}`
                      : 'วิถีปุถุชนแห่งทวีปดาราคราม'}
              </h3>
            </div>

            {gameState.ageYears < 15 ? (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#56655f]">ความคืบหน้าสู่วัย 15 ปี (ตรวจรากปราณ · สอบขุนนาง · พ่อค้า)</span>
                  <span className="font-num font-bold text-[#2c6b59]">
                    {gameState.ageYears} / 15 ปี
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-[#d6e0da] overflow-hidden">
                  <div
                    className="h-full bg-[#2c6b59] transition-all duration-200"
                    style={{ width: `${ageProgressPct}%` }}
                  />
                </div>
                <p className="text-xs text-[#56655f] leading-relaxed pt-1">
                  หมั่นตั้งใจเรียน ฝึกกาย หรือช่วยงานครอบครัวเพื่อสะสมค่าสถานะพื้นฐาน เมื่ออายุครบ 15 ปี ท่านสามารถเลือกสอบขุนนาง หรือไม่สอบแล้วเปิดเส้นทางพ่อค้าได้อย่างอิสระ!
                </p>
              </div>
            ) : !gameState.spiritRoot?.hasRoot ? (
              <div className="space-y-2.5">
                <p className="text-xs text-[#56655f] leading-relaxed">
                  ร่างกายของท่านไร้รากปราณจึงไม่อาจดูดซับพลังเซียนได้ แต่ท่านสามารถเลือก <strong>เปิดเส้นทางพ่อค้า</strong> ค้าขายและร่วมงานประมูล หรือมุ่งหน้าสู่สนามสอบขุนนางและสถาปนาราชวงศ์ของตนเองได้เต็มที่!
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {onStartMerchantCareer && (
                    <button
                      type="button"
                      onClick={onStartMerchantCareer}
                      className="wox-btn-gold w-full min-h-[42px] px-3 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <PixelStoreIcon className="w-4 h-4" />
                      เปิดเส้นทางพ่อค้า (ค้าขายสร้างตัว)
                    </button>
                  )}
                  {onJumpToTab && gameState.ageYears <= OFFICIAL_EXAM_MAX_AGE && (
                    <button
                      type="button"
                      onClick={() => onJumpToTab('court')}
                      className="wox-btn-primary w-full min-h-[42px] px-3 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <PixelRoyalCrownIcon className="w-4 h-4" />
                      สนามสอบขุนนาง &amp; ราชสำนัก
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                <p className="text-xs text-[#2c6b59] bg-[#e6f0ea] border border-[#b7d1c3] rounded-lg p-3 leading-relaxed">
                  ตรวจพบรากปราณแล้ว! หาซื้อหรือค้นหา <strong>&ldquo;หนังสือวิชารวมปราณ&rdquo;</strong> จากหอสมบัติในเมืองหรือการผจญภัย แล้วกดเปิดผนึกด้านล่างเพื่อปลดล็อกวิถีเซียน หลอมยา หลอมอาวุธ และระบบสำนัก
                </p>
                {onStartMerchantCareer && (
                  <button
                    type="button"
                    onClick={onStartMerchantCareer}
                    className="wox-btn-gold w-full min-h-[40px] px-3 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <PixelStoreIcon className="w-4 h-4" />
                    เปิดเส้นทางพ่อค้าหาทุนระหว่างรอคัมภีร์
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Spirit Root & Sealed Manual Unsealing Card (always cleanly visible so players can unlock cultivation) */}
        <div className="bg-[#f6f9f6] border border-[#c9d6cf] rounded-xl p-4 space-y-2.5">
          <div className="flex items-start justify-between gap-2 flex-wrap">
            <div>
              <div className="text-[11px] text-[#56655f]">รากปราณในกาย &amp; คัมภีร์เปิดเส้นชีพจร</div>
              <div className="text-sm font-bold text-[#1d2724] mt-0.5">
                {!gameState.spiritRoot?.inspected
                  ? 'ยังไม่ตรวจสอบ (รอพิธีตรวจรากปราณเมื่ออายุ 15 ปี)'
                  : gameState.spiritRoot.hasRoot
                    ? gameState.spiritRoot.tierLabel
                    : 'ไร้รากปราณ (ปุถุชนธรรมดา)'}
              </div>
            </div>
            {gameState.spiritRoot?.inspected && gameState.spiritRoot.hasRoot && (
              <div className="text-right">
                <div className="text-[10px] text-[#56655f]">ตัวคูณรากปราณ</div>
                <div className="text-xs font-bold font-num text-[#2c6b59]">
                  x{rootMult.toFixed(2)} ({gameState.spiritRoot.elementCount} ธาตุ)
                </div>
              </div>
            )}
          </div>

          {gameState.spiritRoot?.inspected && gameState.spiritRoot.hasRoot && (
            <div className="flex items-center gap-2 flex-wrap text-xs">
              <span className="text-[#56655f]">ธาตุประจำตัว:</span>
              {gameState.spiritRoot.elements.map((el) => (
                <span key={el} className="font-bold" style={{ color: ELEMENT_COLORS[el] }}>
                  ธาตุ{ELEMENT_LABELS[el]}
                </span>
              ))}
            </div>
          )}

          {sealedManualEntries.length > 0 && onUseItem && (
            <div className="pt-2 border-t border-[#d8e2dc] space-y-2">
              <div className="text-xs font-bold text-[#2c6b59] flex items-center gap-1.5">
                <PixelScrollIcon className="w-3.5 h-3.5" />
                หนังสือวิชารวมปราณที่ยังปิดผนึก ({sealedManualEntries.reduce((s, e) => s + e.quantity, 0)} เล่ม)
              </div>
              {gameState.officialRank > 0 && !gameState.dualPathGranted && (
                <div className="text-[11px] text-[#8C4518] bg-[#FDF3E7] border border-[#EACBA4] px-2.5 py-2 rounded-lg">
                  คำเตือน: ผู้ฝึกเซียนไม่สามารถดำรงตำแหน่งขุนนางได้ หากเปิดผนึกหนังสือวิชารวมปราณ ท่านจะสละตำแหน่งขุนนางทันที
                </div>
              )}
              <div className="space-y-1.5">
                {sealedManualEntries.map((entry) => {
                  const item = getItemById(entry.itemId);
                  if (!item) return null;
                  const canUnseal = Boolean(gameState.spiritRoot?.inspected && gameState.spiritRoot?.hasRoot);
                  const entryTierMeta = item.effects?.manualTier
                    ? MANUAL_TIER_META[item.effects.manualTier]
                    : null;
                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-[#e9efea] border border-[#c9d6cf]"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#1d2724] truncate">
                          {item.name} (x{entry.quantity})
                        </div>
                        <div className="text-[11px] text-[#56655f]">
                          {entryTierMeta ? `${entryTierMeta.label} · ` : ''}
                          เปิดผนึกเพื่อปลดล็อกวิถีเซียนและสุ่มธาตุวิชา
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!canUnseal}
                        onClick={() => onUseItem(item.id)}
                        className="wox-btn-primary min-h-[38px] px-3 text-xs font-bold shrink-0 cursor-pointer whitespace-nowrap"
                      >
                        {!gameState.spiritRoot?.inspected
                          ? 'รออายุ 15'
                          : !gameState.spiritRoot?.hasRoot
                            ? 'ไร้รากปราณ'
                            : 'เปิดผนึกสุ่มธาตุ'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ===========================================================================
  // CULTIVATOR WORKSPACE (`วิถี` tab when cultivation IS unlocked)
  // ===========================================================================
  const qiPct = nextStage ? Math.min(100, Math.round((gameState.qi / stage.qiRequired) * 100)) : 100;

  return (
    <div className="p-3.5 space-y-3.5">
      {/* Unified Celadon Pixel-Ink 3-tab switcher for Cultivators */}
      <div className="flex items-center overflow-x-auto pb-0.5">
        <div className="wox-tab-bar">
          <button
            type="button"
            onClick={() => handleSwitchInnerTab('realm')}
            className={`wox-tab-btn inline-flex items-center gap-1.5 whitespace-nowrap ${
              innerTab === 'realm' ? 'wox-tab-btn-active' : ''
            }`}
          >
            <PixelTaijiIcon className="w-3.5 h-3.5 shrink-0" />
            ฝึกเดินปราณ
          </button>
          <button
            type="button"
            onClick={() => handleSwitchInnerTab('alchemy')}
            className={`wox-tab-btn inline-flex items-center gap-1.5 whitespace-nowrap ${
              innerTab === 'alchemy' ? 'wox-tab-btn-active' : ''
            }`}
          >
            <PixelFlaskIcon className="w-3.5 h-3.5 shrink-0" />
            หลอมยา
          </button>
          <button
            type="button"
            onClick={() => handleSwitchInnerTab('forging')}
            className={`min-h-[32px] px-3 rounded-[2px] text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
              innerTab === 'forging'
                ? 'bg-[#7d5b18] text-[#fff8e6] shadow-[inset_0_1px_0_rgba(255,232,168,0.45)]'
                : 'text-[#44544d] hover:text-[#1d2724] hover:bg-white/60'
            }`}
          >
            <PixelHammerIcon className="w-3.5 h-3.5 shrink-0" />
            หลอมอาวุธ
          </button>
        </div>
      </div>

      {innerTab === 'realm' ? (
        <>
          {/* 1. Primary Realm, Rebalanced Qi Circulation & Breakthrough Panel */}
          <div className="wox-card p-4 space-y-3">
            {/* Step Arc Path Header */}
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] pb-2 border-b border-[#c9d6cf]">
              {stepArcs.map((arc, idx) => {
                const isCurrent = currentStepNum === arc.num;
                const isPassed = currentStepNum > arc.num;
                return (
                  <React.Fragment key={arc.num}>
                    {idx > 0 && <span className="text-[#8fa098]" aria-hidden="true">→</span>}
                    <span
                      className={
                        isCurrent
                          ? 'font-bold text-[#2c6b59]'
                          : isPassed
                            ? 'font-semibold text-[#1d2724]'
                            : 'text-[#56655f]'
                      }
                    >
                      {arc.label}
                    </span>
                  </React.Fragment>
                );
              })}
            </div>

            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[11px] font-semibold text-[#56655f]">
                  {stage.stepTitle
                    ? `${stage.stepTitle} · ขั้นที่ ${gameState.realmIndex + 1}/66`
                    : 'ระดับขั้นพลังปัจจุบัน'}
                </div>
                <h3 className="text-lg font-bold text-[#1d2724] mt-0.5 leading-snug">
                  {stage.fullName}
                </h3>
                {stage.description && (
                  <p className="text-xs text-[#56655f] mt-1 leading-relaxed">
                    {stage.description}
                  </p>
                )}
              </div>
              <div className="text-right shrink-0">
                <div className="text-[11px] text-[#56655f]">อัตราดูดซับปราณ</div>
                <div className="text-sm font-bold font-num text-[#2c6b59]">
                  {Math.round(breakdown.totalMultiplier * 100)}%{' '}
                  <span className="text-[10px] font-normal text-[#56655f]">/ 450%</span>
                </div>
                <div className="text-[11px] font-num font-semibold text-[#765A1E]">
                  +{breakdown.monthlyQiGain.toLocaleString()} ปราณ/เดือน
                </div>
              </div>
            </div>

            {nextStage ? (
              <>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs gap-2">
                    <span className="text-[#56655f] truncate">
                      ขั้นถัดไป: <strong className="text-[#1d2724]">{nextStage.fullName}</strong>
                    </span>
                    <span className="font-num font-semibold text-[#1d2724] shrink-0">
                      {Math.round(gameState.qi).toLocaleString()} / {stage.qiRequired.toLocaleString()}
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-[#c9d6cf] overflow-hidden">
                    <div
                      className="h-full bg-[#2c6b59] transition-all duration-200"
                      style={{ width: `${qiPct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[#56655f] font-num flex-wrap">
                    <span>
                      ราก x{breakdown.rootMult.toFixed(2)} · คัมภีร์ x{breakdown.manualFactor.toFixed(2)} · สถานที่ +{breakdown.locBonusPct}% · สำนัก +{breakdown.sectBonusPct}% · โหมด x{breakdown.stanceMult.toFixed(2)}
                    </span>
                    <span className="shrink-0 font-semibold text-[#2c6b59]">
                      {breakdown.monthsToFull === 0
                        ? 'เต็มขั้นแล้ว'
                        : breakdown.monthsToFull !== null
                          ? `~${breakdown.monthsToFull} เดือน`
                          : 'หยุดเดินปราณ'}
                    </span>
                  </div>
                </div>

                {/* Rebalanced Qi Circulation Stances + Annual Secluded Retreat */}
                <div className="bg-[#e9efea] border border-[#c9d6cf] rounded-lg p-3 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="text-xs font-bold text-[#1d2724]">
                      จังหวะการฝึกเดินปราณ
                    </div>
                    {onSecludedRetreat && (() => {
                      const retreatCost = Math.min(30, 5 + Math.floor(gameState.realmIndex / 4) * 2);
                      return (
                        <button
                          type="button"
                          disabled={secludedDoneThisYear || gameState.spiritStones < retreatCost}
                          onClick={onSecludedRetreat}
                          className="min-h-[34px] px-3 rounded-lg bg-[#275A4E] hover:bg-[#1E473D] disabled:opacity-45 text-white text-[11px] font-bold cursor-pointer whitespace-nowrap transition-colors"
                        >
                          {secludedDoneThisYear
                            ? 'ปิดด่านแล้วปีนี้'
                            : `ปิดด่านเดินปราณเร่งรัด (${retreatCost} หิน · 1/ปี)`}
                        </button>
                      );
                    })()}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {CULTIVATION_STANCES.map((st) => {
                      const active = activeStanceId === st.id;
                      return (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => onSetCultivationStance && onSetCultivationStance(st.id)}
                          className={`p-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#275A4E] text-white border-[#1E473D]'
                              : 'bg-white text-[#1d2724] border-[#c9d6cf] hover:bg-[#f2f7f4]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-xs font-bold">{st.name}</span>
                            <span
                              className={`text-[11px] font-num font-bold ${
                                active ? 'text-[#E7D49D]' : 'text-[#2c6b59]'
                              }`}
                            >
                              x{st.qiMult.toFixed(2)}
                            </span>
                          </div>
                          <div
                            className={`text-[10px] mt-0.5 leading-snug ${
                              active ? 'text-white/85' : 'text-[#56655f]'
                            }`}
                          >
                            {st.summary}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Laws, Self-Essence & Heaven Defiance (Step 2 - Step 4 Progression) */}
                {gameState.realmIndex >= 27 && (
                  <div className="bg-[#e9efea] border border-[#c9d6cf] rounded-lg p-3 space-y-2.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="text-xs font-bold text-[#1d2724]">
                        {gameState.realmIndex >= 64
                          ? 'เงื่อนไขก่อนก้าวที่ 4: แก่นแท้และเส้นทางฝืนลิขิตสวรรค์'
                          : gameState.realmIndex >= 35
                            ? 'มรรคาก้าวที่ 2–3: หยั่งรู้กฎฟ้าดินและกลั่นแก่นแท้'
                            : 'เตรียมรากฐานสู่ก้าวที่ 2: หยั่งรู้กฎและกลั่นแก่นแท้'}
                      </div>
                      <span className="text-[11px] font-semibold text-[#56655f]">
                        {gameState.realmIndex >= 64
                          ? 'ตำราวิชาไร้ผล 100%'
                          : gameState.realmIndex >= 35
                            ? 'ตำราทั่วไปไร้ผล'
                            : 'เสริมโอกาสฝ่าด่าน'}
                      </span>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-semibold text-[#1d2724]">หยั่งรู้กฎแห่งฟ้าดิน</span>
                            <span className="font-num font-bold text-[#2c6b59]">{lawPct}%</span>
                          </div>
                          <div className="h-1.5 rounded bg-[#c9d6cf] overflow-hidden mt-1">
                            <div className="h-full bg-[#2c6b59]" style={{ width: `${lawPct}%` }} />
                          </div>
                        </div>
                        {onComprehendLaws && (
                          <button
                            type="button"
                            disabled={gameState.spiritStones < 15 || lawPct >= 100}
                            onClick={onComprehendLaws}
                            className="wox-btn h-8 px-2.5 text-[11px] font-bold shrink-0 cursor-pointer whitespace-nowrap"
                          >
                            {lawPct >= 100 ? 'ครบ 100%' : 'หยั่งรู้กฎ (15 หิน)'}
                          </button>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-2 text-xs">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-semibold text-[#1d2724]">กลั่นแก่นแท้ของตนเอง</span>
                            <span className="font-num font-bold text-[#7a5a0c]">{essencePct}%</span>
                          </div>
                          <div className="h-1.5 rounded bg-[#c9d6cf] overflow-hidden mt-1">
                            <div className="h-full bg-[#7a5a0c]" style={{ width: `${essencePct}%` }} />
                          </div>
                        </div>
                        {onRefineEssence && (
                          <button
                            type="button"
                            disabled={gameState.spiritStones < 20 || essencePct >= 100}
                            onClick={onRefineEssence}
                            className="wox-btn h-8 px-2.5 text-[11px] font-bold shrink-0 cursor-pointer whitespace-nowrap"
                          >
                            {essencePct >= 100 ? 'ครบ 100%' : 'กลั่นแก่นแท้ (20 หิน)'}
                          </button>
                        )}
                      </div>

                      {gameState.realmIndex >= 52 && (
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="font-semibold text-[#a8352a]">เส้นทางฝืนลิขิตสวรรค์</span>
                              <span className="font-num font-bold text-[#a8352a]">{defiancePct}%</span>
                            </div>
                            <div className="h-1.5 rounded bg-[#e2cbc8] overflow-hidden mt-1">
                              <div className="h-full bg-[#a8352a]" style={{ width: `${defiancePct}%` }} />
                            </div>
                          </div>
                          {onCultivateHeavenDefiance && (
                            <button
                              type="button"
                              disabled={gameState.spiritStones < 35 || defiancePct >= 100}
                              onClick={onCultivateHeavenDefiance}
                              className="wox-btn h-8 px-2.5 text-[11px] font-bold shrink-0 cursor-pointer whitespace-nowrap"
                            >
                              {defiancePct >= 100 ? 'ครบ 100%' : 'ฝืนลิขิต (35 หิน)'}
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Breakthrough Chance & Warnings */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs bg-[#e9efea] px-3 py-2 rounded-lg border border-[#c9d6cf]">
                    <span className="text-[#56655f]">โอกาสทะลวงสำเร็จ</span>
                    <span className="font-num font-bold text-[#2c6b59]">{chance}%</span>
                  </div>
                  {tribulationFatalRisk > 0 && (
                    <div className="flex items-start gap-2 text-xs text-[#7F1D1D] bg-[#FEF2F2] border border-[#FCA5A5] px-3 py-2 rounded-lg">
                      <PixelAlertIcon className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>
                        <strong>ด่านมรณะ:</strong> การทะลวงขั้นนี้โหดเหี้ยมอย่างยิ่ง หากล้มเหลวมีโอกาส{' '}
                        <strong className="font-num">เสียชีวิตทันที {tribulationFatalRisk}%</strong>!
                      </span>
                    </div>
                  )}
                  {deathRiskPct > 0 && (
                    <div className="flex items-start gap-2 text-xs text-[#881337] bg-[#FFF1F2] border border-[#FDA4AF] px-3 py-2 rounded-lg">
                      <PixelAlertIcon className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>
                        คำเตือนวิชามาร: ค่าความดีติดลบ ({karmaVal}) ทำให้มีความเสี่ยง{' '}
                        <strong className="font-num">เสียชีวิตทันทีเมื่อทะลวงขั้น {deathRiskPct}%</strong>!
                      </span>
                    </div>
                  )}
                  {nextStage.hasTribulation && (
                    <div className="flex items-start gap-2 text-xs text-[#7a5a0c] bg-[#FDF6E4] border border-[#DEC487] px-3 py-2 rounded-lg">
                      <PixelBoltIcon className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>
                        คำเตือน: การทะลวงสู่ขอบเขตใหญ่ครั้งนี้จะกระตุ้น <strong>ทัณฑ์สวรรค์</strong>{' '}
                        ควรฟื้นฟูสุขภาพและใช้โอสถเสริมโอกาสก่อนลงมือ
                      </span>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  disabled={!canBreakthrough}
                  onClick={onAttemptBreakthrough}
                  className={`w-full min-h-[44px] px-4 text-sm flex items-center justify-center gap-2 cursor-pointer ${
                    deathRiskPct > 0 || tribulationFatalRisk >= 40 ? 'wox-btn-danger' : 'wox-btn-primary'
                  }`}
                >
                  <PixelSparkleIcon className="w-4 h-4" />
                  {canBreakthrough ? 'เริ่มทะลวงระดับขั้นพลัง' : 'สะสมปราณให้เต็ม 100% ก่อน'}
                </button>
              </>
            ) : (
              <div className="text-xs text-[#2c6b59] font-semibold bg-[#e1ede6] border border-[#9ac0af] p-3 rounded-lg">
                ท่านได้บรรลุถึงขอบเขตสูงสุดแห่งทวีปดาราครามแล้ว!
              </div>
            )}
          </div>

          {/* 2. Spirit Root & Manual Mastery Card */}
          <div className="bg-[#f6f9f6] border border-[#c9d6cf] rounded-xl p-3.5 space-y-2.5">
            <div className="flex items-start justify-between gap-2 flex-wrap">
              <div>
                <div className="text-[11px] text-[#56655f]">รากปราณในกาย &amp; คัมภีร์รวมปราณ</div>
                <div className="text-sm font-bold text-[#1d2724] mt-0.5">
                  {gameState.spiritRoot?.tierLabel || 'รากปราณเบญจธาตุ'}
                </div>
              </div>
              {gameState.spiritRoot?.hasRoot && (
                <div className="text-right">
                  <div className="text-[10px] text-[#56655f]">ตัวคูณรากปราณ</div>
                  <div className="text-xs font-bold font-num text-[#2c6b59]">
                    x{rootMult.toFixed(2)} ({gameState.spiritRoot.elementCount} ธาตุ)
                  </div>
                </div>
              )}
            </div>

            {gameState.spiritRoot?.hasRoot && (
              <div className="flex items-center gap-2 flex-wrap text-xs">
                <span className="text-[#56655f]">ธาตุประจำตัว:</span>
                {gameState.spiritRoot.elements.map((el) => (
                  <span key={el} className="font-bold" style={{ color: ELEMENT_COLORS[el] }}>
                    ธาตุ{ELEMENT_LABELS[el]}
                  </span>
                ))}
              </div>
            )}

            {gameState.hasCultivationManual && (
              <div className="pt-2 border-t border-[#d8e2dc] space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-[#56655f]">ระดับหนังสือวิชารวมปราณปัจจุบัน</span>
                  <span className="font-bold text-[#2c6b59]">
                    {activeManualMeta.label}
                  </span>
                </div>
                <div className="text-[11px] text-[#56655f] leading-relaxed">
                  {gameState.realmIndex < 35
                    ? activeManualMeta.summary
                    : gameState.realmIndex < 64
                      ? 'เข้าสู่ก้าวที่ 2–3 แล้ว: ตำราวิชาทั่วไปแทบไร้ผลต่อการทะลวงขั้น ต้องพึ่งการหยั่งรู้กฎฟ้าดินและกลั่นแก่นแท้เป็นหลัก'
                      : 'ด่านก่อนก้าวที่ 4: ขึ้นอยู่กับแก่นแท้ของตนเองและเส้นทางฝืนลิขิตสวรรค์โดยสมบูรณ์'}
                </div>
                {isManualUnderleveled && (
                  <div className="text-[11px] text-[#9A3A2E] bg-[#FFF1F2] border border-[#FDA4AF] px-2.5 py-1.5 rounded-lg">
                    คำเตือนก้าวที่ 1: ขั้นพลังนี้ควรใช้หนังสือวิชารวมปราณ <strong>{recManualMeta.label}</strong> ขึ้นไป
                  </div>
                )}
              </div>
            )}

            {sealedManualEntries.length > 0 && onUseItem && (
              <div className="pt-2 border-t border-[#d8e2dc] space-y-2">
                <div className="text-xs font-bold text-[#2c6b59] flex items-center gap-1.5">
                  <PixelScrollIcon className="w-3.5 h-3.5" />
                  หนังสือวิชารวมปราณรอเปิดผนึก ({sealedManualEntries.reduce((s, e) => s + e.quantity, 0)} เล่ม)
                </div>
                <div className="space-y-1.5">
                  {sealedManualEntries.map((entry) => {
                    const item = getItemById(entry.itemId);
                    if (!item) return null;
                    const entryTierMeta = item.effects?.manualTier
                      ? MANUAL_TIER_META[item.effects.manualTier]
                      : null;
                    return (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-[#e9efea] border border-[#c9d6cf]"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#1d2724] truncate">
                            {item.name} (x{entry.quantity})
                          </div>
                          <div className="text-[11px] text-[#56655f]">
                            {entryTierMeta ? `${entryTierMeta.label} · ` : ''}
                            เปิดผนึกเพื่ออัปเกรดระดับหนังสือวิชารวมปราณและสุ่มเสริมธาตุวิชา
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onUseItem(item.id)}
                          className="wox-btn-primary min-h-[38px] px-3 text-xs font-bold shrink-0 cursor-pointer whitespace-nowrap"
                        >
                          อัปเกรด/เปิดผนึก
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {gameState.openedManuals && gameState.openedManuals.length > 0 && (
              <div className="pt-2 border-t border-[#d8e2dc] space-y-1">
                <div className="text-[11px] font-semibold text-[#56655f]">
                  หนังสือวิชารวมปราณที่เปิดผนึกแล้ว:
                </div>
                {gameState.openedManuals.map((m, idx) => (
                  <div key={`${m.itemId}_${idx}`} className="text-xs text-[#1d2724] flex items-center justify-between gap-2">
                    <span className="truncate">
                      · {m.name} (<strong style={{ color: ELEMENT_COLORS[m.element] }}>ธาตุ{ELEMENT_LABELS[m.element]}</strong>)
                    </span>
                    <span className="text-[11px] font-semibold text-[#2c6b59] shrink-0">
                      {m.matchesRoot ? 'เข้ากัน +40%' : 'เปิดเส้นปราณ'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 3. Cultivation Path & Karma Card */}
          <div
            className={`rounded-xl border p-3.5 space-y-2.5 ${
              isDemonicPath
                ? 'bg-[#210A12] border-[#9F1239] text-[#FCE7F3]'
                : 'bg-[#f6f9f6] border-[#c9d6cf] text-[#1d2724]'
            }`}
          >
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 min-w-0">
                <PixelFlameIcon className="w-4 h-4 shrink-0" />
                <div className="min-w-0">
                  <div className={`text-[11px] ${isDemonicPath ? 'text-[#FDA4AF]' : 'text-[#56655f]'}`}>
                    เส้นทางวิถีเซียน
                  </div>
                  <div className="text-sm font-bold">
                    {isDemonicPath ? 'วิถีมาร (สายมารบรรพกาล)' : 'วิถีธรรมะดาราคราม'}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 text-right">
                <div>
                  <div className={`text-[10px] ${isDemonicPath ? 'text-[#FDA4AF]' : 'text-[#56655f]'}`}>
                    ค่าความดี
                  </div>
                  <div
                    className={`text-xs font-bold font-num ${
                      karmaVal < 0
                        ? isDemonicPath
                          ? 'text-[#FCA5A5]'
                          : 'text-[#9F1239]'
                        : isDemonicPath
                          ? 'text-white'
                          : 'text-[#2c6b59]'
                    }`}
                  >
                    {karmaVal}
                  </div>
                </div>
                {demonicQiBonusPct > 0 && (
                  <div>
                    <div className="text-[10px] text-[#FDA4AF]">เร่งปราณมาร</div>
                    <div className="text-xs font-bold font-num text-[#FDE68A]">
                      +{demonicQiBonusPct}%
                    </div>
                  </div>
                )}
                {deathRiskPct > 0 && (
                  <div>
                    <div className="text-[10px] text-[#FDA4AF]">เสี่ยงตายทะลวงขั้น</div>
                    <div className="text-xs font-bold font-num text-[#FF6B6B]">
                      {deathRiskPct}%
                    </div>
                  </div>
                )}
              </div>
            </div>

            {hasFire && isDemonicPath && (
              <div className="flex items-start gap-2 text-xs text-[#FFE4E6] bg-[#4C0519] border border-[#E11D48] px-3 py-2 rounded-lg">
                <PixelFlameIcon className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  <strong>เพลิงมารต้องห้าม (ธาตุไฟ + วิถีมาร):</strong> สำนักธรรมะและนักล่าค่าหัวจะออกตามล่าท่านบ่อยเป็นพิเศษ!
                </span>
              </div>
            )}

            {!isDemonicPath ? (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-[#c9d6cf]">
                <p className="text-[11px] text-[#56655f] leading-relaxed">
                  ก้าวเข้าสู่ <strong>วิถีมาร</strong> เพื่อปลดล็อกฉายา <strong>«มาร»</strong>{' '}
                  และเร่งปราณตามค่าความดีติดลบ (แลกกับความเสี่ยงธาตุไฟเข้าแทรก)
                </p>
                {onEnterDemonicPath && (
                  <button
                    type="button"
                    onClick={onEnterDemonicPath}
                    className="wox-btn-danger min-h-[38px] px-3.5 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer shrink-0"
                  >
                    <PixelFlameIcon className="w-3.5 h-3.5" />
                    เข้าสู่วิถีมาร
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-2 pt-2 border-t border-[#6B1D34]">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <p className="text-[11px] text-[#FECDD3] leading-relaxed">
                    ยิ่งฝึกวิชามารจนค่าความดีติดลบมาก ปราณยิ่งฟื้นเร็วขึ้น แต่เสี่ยงตายเมื่อทะลวงขั้นสูงขึ้น
                  </p>
                  {onOpenTitles && (
                    <button
                      type="button"
                      onClick={onOpenTitles}
                      className="wox-btn-danger min-h-[38px] px-3 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer shrink-0"
                    >
                      <PixelMedalIcon className="w-3.5 h-3.5" />
                      สวมฉายา «มาร»
                    </button>
                  )}
                </div>

                {(gameState.redemptionStoryStage ?? 0) > 0 && (gameState.redemptionStoryStage ?? 0) < 3 ? (
                  <div className="text-[11px] text-[#FEF3C7] bg-[#3B1822] border border-[#D97706] px-3 py-2 rounded-lg leading-relaxed">
                    <strong>เหตุการณ์สำคัญ · เส้นทางชำระจิตมาร (บทที่ {gameState.redemptionStoryStage}/3):</strong>{' '}
                    {gameState.redemptionStoryStage === 1
                      ? 'จิตสำนึกธรรมะตื่นขึ้นแล้ว จงออกผจญภัยต่อไปเพื่อตามหา "สระบัวหยกพิสุทธิ์"'
                      : 'ชำระชีพจรสำเร็จแล้ว จงรอรับ "อสนีชำระมลทิน" เพื่อหวนคืนสู่สายธรรมะโดยสมบูรณ์'}
                  </div>
                ) : (
                  <div className="text-[11px] text-[#FBCFE8]/85 leading-relaxed">
                    ข่าวลือยุทธภพ: ผู้เดินบนวิถีมารอาจพบ <strong>เหตุการณ์สำคัญวัดโบราณ</strong>{' '}
                    เพื่อเริ่มบททดสอบชำระจิตมารและหวนคืนสู่สายธรรมะได้
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 4. Techniques Section */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#1d2724] flex items-center gap-1.5">
                <PixelBookIcon className="w-4 h-4" />
                เคล็ดวิชาที่ฝึกฝน ({gameState.techniques.length})
              </h3>
              <span className="text-[11px] text-[#56655f]">ฝึกเร่งด่วนใช้ 3 หินวิญญาณ</span>
            </div>

            <div className="space-y-2.5">
              {gameState.techniques.map((lt) => {
                const tech = getTechniqueById(lt.id);
                if (!tech) return null;
                const isEquipped = gameState.equippedTechniqueId === tech.id;
                const isMax = lt.level >= tech.maxLevel;
                const reqExp = lt.level * 50;
                const expPct = isMax ? 100 : Math.min(100, Math.round((lt.exp / Math.max(1, reqExp)) * 100));

                return (
                  <div
                    key={tech.id}
                    className={`wox-card wox-rarity-${tech.rarity} p-3.5 transition-colors ${
                      isEquipped ? 'bg-[#edf7f2] border-[#2c6b59]' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5 flex-wrap text-xs">
                          <span className="font-bold text-[#1d2724] text-sm">{tech.name}</span>
                          <span className="text-[#56655f]">· {tech.category}</span>
                          <span className="text-[#2c6b59] font-bold">
                            {RARITY_LABELS[tech.rarity]}
                          </span>
                        </div>
                        <p className="text-xs text-[#56655f] mt-1">{tech.description}</p>
                      </div>
                      <span className="px-2 py-0.5 rounded-[3px] bg-[#e9efea] border border-[#c4d3cb] text-xs font-num font-bold text-[#1d2724] shrink-0">
                        Lv.{lt.level}/{tech.maxLevel}
                      </span>
                    </div>

                    <div className="mt-2 space-y-1.5 text-[11px]">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-num font-semibold text-[#1c4b3d]">
                          ปราณ +{tech.qiBonusPct + (lt.level - 1) * 4}% ·{' '}
                          {Object.entries(tech.statPerLevel)
                            .map(([k, v]) => `${STAT_LABELS[k as StatKey]} +${(v || 0) * lt.level}`)
                            .join(' · ')}
                        </span>
                        <span className="font-num text-[#56655f]">
                          {isMax ? 'เชี่ยวชาญสูงสุด' : `ความชำนาญ ${lt.exp}/${reqExp}`}
                        </span>
                      </div>
                      <div className="wox-progress-track h-1.5">
                        <div
                          className={`h-full transition-all duration-200 ${
                            isMax ? 'wox-progress-fill-gold' : 'wox-progress-fill'
                          }`}
                          style={{ width: `${expPct}%` }}
                        />
                      </div>
                    </div>

                    <div className="mt-2.5 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onEquipTechnique(tech.id)}
                        className={`h-9 px-3 text-xs font-bold flex items-center gap-1 cursor-pointer ${
                          isEquipped ? 'wox-btn-primary' : 'wox-btn'
                        }`}
                      >
                        {isEquipped && <PixelCheckIcon className="w-3.5 h-3.5" />}
                        {isEquipped ? 'กำลังโคจรวิชา' : 'เลือกโคจร'}
                      </button>

                      {!isMax && (
                        <button
                          type="button"
                          disabled={gameState.spiritStones < 3}
                          onClick={() => onTrainTechnique(tech.id)}
                          className="wox-btn h-9 px-3 text-xs font-bold text-[#1d2724] flex items-center gap-1 cursor-pointer"
                        >
                          <PixelUpArrowIcon className="w-3.5 h-3.5 text-[#2c6b59]" />
                          ฝึกฝน (3 หิน)
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      ) : (
        /* ALCHEMY & ARTIFACT FORGING WORKBENCH */
        <div className="space-y-4">
          <div className="wox-card p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-[11px] font-semibold text-[#56655f]">
                  {activeProfession === 'alchemy' ? 'สายอาชีพปรุงยา' : 'สายอาชีพหลอมศาสตรา'}
                </div>
                <div className="text-sm font-bold text-[#1d2724]">
                  {profTitle} · ระดับ {profProgress.level}/5
                </div>
              </div>
              <div className="text-right">
                <div className="text-[11px] text-[#56655f]">โบนัสความสำเร็จ</div>
                <div className="text-xs font-num font-bold text-[#2c6b59]">
                  +{(profProgress.level - 1) * 5}%
                </div>
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[11px] font-num text-[#56655f]">
                <span>ความชำนาญ</span>
                <span>
                  {profProgress.level >= 5
                    ? 'ระดับสูงสุด'
                    : `${profProgress.exp} / ${profReqExp}`}
                </span>
              </div>
              <div className="wox-progress-track h-2">
                <div
                  className={`h-full transition-all duration-200 ${
                    activeProfession === 'alchemy' ? 'wox-progress-fill' : 'wox-progress-fill-gold'
                  }`}
                  style={{ width: `${profPct}%` }}
                />
              </div>
            </div>
          </div>

          {/* Interactive 3-Slot Furnace */}
          <div className="wox-card p-4 space-y-3.5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#1d2724] flex items-center gap-1.5">
                <PixelFlameIcon className="w-4 h-4 text-[#c86428]" />
                {activeProfession === 'alchemy' ? 'เตาหลอมโอสถ' : 'เตาหลอมศาสตรา'}
              </h3>
              <span className="text-[11px] text-[#56655f]">
                จัดวางวัตถุดิบ 2–3 ชิ้นเพื่อหลอม
              </span>
            </div>

            <div
              className={`p-3 rounded-[4px] border-2 shadow-inner ${
                activeProfession === 'alchemy'
                  ? 'bg-[#152d25] border-[#3d6859]'
                  : 'bg-[#2a1d14] border-[#8c6430]'
              }`}
            >
              <div className="grid grid-cols-3 gap-2.5">
                {slots.map((itemId, idx) => {
                  const item = itemId ? getItemById(itemId) : null;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => item && handleRemoveSlot(idx)}
                      className={`min-h-[72px] p-2 rounded-[3px] border-2 flex flex-col items-center justify-center text-center transition-all ${
                        item
                          ? activeProfession === 'alchemy'
                            ? 'bg-[#e6f5ee] border-[#6ee7b7] cursor-pointer hover:bg-[#d5eee2] shadow-[0_0_10px_rgba(110,231,183,0.22)]'
                            : 'bg-[#fdf5e2] border-[#e2b45a] cursor-pointer hover:bg-[#faebc8] shadow-[0_0_10px_rgba(226,180,90,0.25)]'
                          : 'bg-black/25 border-dashed border-white/25 text-[#c7d9d0]'
                      }`}
                    >
                      {item ? (
                        <>
                          <div className="flex items-center gap-1 text-[11px] font-bold text-[#1d2724] leading-tight">
                            <span>{item.name}</span>
                          </div>
                          <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-[#8c2d1e] mt-1">
                            <PixelCloseIcon className="w-3 h-3" /> นำออก
                          </span>
                        </>
                      ) : (
                        <>
                          <PixelPlusIcon className="w-4 h-4 mb-0.5 opacity-70" />
                          <span className="text-[11px]">ช่องที่ {idx + 1}</span>
                        </>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="wox-card-inset p-3 text-xs space-y-1">
              {placedCount < 2 ? (
                <div className="text-[#56655f]">
                  เลือก{activeProfession === 'alchemy' ? 'สมุนไพรหรือสมบัติ' : 'แร่วิญญาณหรือสมบัติ'}ด้านล่างเพื่อใส่ลงเตาหลอมอย่างน้อย 2 ชิ้น
                </div>
              ) : matchedRecipe ? (
                <>
                  <div className="flex items-center justify-between font-bold text-[#1d2724]">
                    <span>สูตรที่ตรงกัน: {matchedRecipe.name}</span>
                    <span className="font-num text-[#2c6b59]">โอกาส {craftingChance}%</span>
                  </div>
                  <div className="text-[11px] text-[#56655f]">{matchedRecipe.description}</div>
                  {profProgress.level < matchedRecipe.minProfLevel && (
                    <div className="text-[11px] font-semibold text-[#9a3a2e]">
                      ต้องการความชำนาญระดับ {matchedRecipe.minProfLevel} ขึ้นไป
                    </div>
                  )}
                </>
              ) : (
                <div className="flex items-center justify-between">
                  <span className="text-[#1d2724] font-semibold">
                    หลอมทดลองสูตรอิสระ ({placedCount} วัตถุดิบ)
                  </span>
                  <span className="font-num text-[#2c6b59] font-bold">
                    โอกาส {craftingChance}%
                  </span>
                </div>
              )}
            </div>

            {lastCraftResult && (
              <div
                className={`p-3 rounded-[3px] border text-xs leading-relaxed ${
                  lastCraftResult.success
                    ? 'bg-[#e7f3ec] border-[#8ec2a9] text-[#164231]'
                    : 'bg-[#fdf0ed] border-[#e0b1a8] text-[#7a2f24]'
                }`}
              >
                {lastCraftResult.message}
              </div>
            )}

            <button
              type="button"
              disabled={
                placedCount < 2 ||
                gameState.spiritStones < stonesCost ||
                Boolean(matchedRecipe && profProgress.level < matchedRecipe.minProfLevel)
              }
              onClick={handleForge}
              className={`${activeProfession === 'forging' ? 'wox-btn-gold' : 'wox-btn-primary'} w-full h-11 text-sm font-bold flex items-center justify-center gap-2 cursor-pointer`}
            >
              <PixelFlameIcon className="w-4 h-4" />
              จุดเพลิงหลอม (ใช้ {stonesCost} หินวิญญาณ)
            </button>

            <div className="pt-2 border-t border-[#d8e2dc] space-y-2">
              <div className="text-xs font-semibold text-[#56655f]">
                วัตถุดิบในกระเป๋า (แตะเพื่อใส่ลงเตา)
              </div>
              {availableMaterials.length === 0 ? (
                <div className="text-xs text-[#6A736E] py-2">
                  ยังไม่มีสมุนไพรหรือแร่วิญญาณ — หาได้จากการล่าอสูร ปรุงโอสถ เหตุการณ์ หรือหอสมบัติ
                </div>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {availableMaterials.map(({ item, remaining }) => (
                    <button
                      key={item.id}
                      type="button"
                      disabled={remaining <= 0 || slots.every((s) => s !== null)}
                      onClick={() => handlePlaceMaterial(item.id)}
                      className="min-h-[38px] px-3 py-1.5 rounded-lg bg-white border border-[#c9d6cf] hover:border-[#2c6b59] hover:bg-[#EAF3EE] disabled:opacity-45 text-xs font-semibold text-[#1d2724] flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <span>{item.name}</span>
                      <span className="font-num text-[#2c6b59]">x{remaining}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Recipe Reference Book */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold text-[#1d2724]">
              ตำราสูตร{activeProfession === 'alchemy' ? 'หลอมโอสถ' : 'หลอมศาสตรา'} (
              {recipesForTab.length})
            </h4>
            <div className="space-y-2">
              {recipesForTab.map((recipe) => {
                const locked = profProgress.level < recipe.minProfLevel;
                const hasAll = recipe.ingredients.every((ing) => {
                  const inv = gameState.inventory.find((i) => i.itemId === ing.itemId);
                  return (inv?.quantity || 0) >= ing.quantity;
                });

                return (
                  <div
                    key={recipe.id}
                    className="p-3 rounded-xl bg-[#f6f9f6] border border-[#c9d6cf] flex items-start justify-between gap-2.5"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap text-xs">
                        <span className="font-bold text-[#1d2724]">{recipe.name}</span>
                        <span className="text-[#56655f] font-num">
                          · ขั้นต่ำ Lv.{recipe.minProfLevel} · {recipe.stonesCost} หิน
                        </span>
                      </div>
                      <p className="text-[11px] text-[#56655f] mt-0.5">{recipe.description}</p>
                      <div className="text-[11px] text-[#2c6b59] font-medium mt-1">
                        วัตถุดิบ:{' '}
                        {recipe.ingredients
                          .map((ing) => `${getItemById(ing.itemId)?.name || ing.itemId} x${ing.quantity}`)
                          .join(' + ')}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={locked || !hasAll}
                      onClick={() => handleLoadRecipe(recipe)}
                      className="min-h-[38px] px-3 rounded-lg bg-[#e9efea] hover:bg-[#dce6e1] disabled:opacity-45 text-xs font-semibold text-[#1d2724] shrink-0 cursor-pointer whitespace-nowrap border border-[#c9d6cf]"
                    >
                      {locked ? `Lv.${recipe.minProfLevel}` : 'บรรจุลงเตา'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
