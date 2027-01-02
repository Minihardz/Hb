import { GAME_EVENTS } from '../data/events.ts';
import {
  CRAFTING_RECIPES,
  CULTIVATION_STAGES,
  CULTIVATION_STANCES,
  DYNASTY_EDICTS,
  DYNASTY_PEERAGE_LABELS,
  ELEMENT_LABELS,
  ELEMENT_LIST,
  EMPEROR_COMMANDS,
  EMPEROR_MONTHLY_ACTIVITIES,
  EXAM_HONOR_META,
  EXAM_TIER_META,
  IMMORTAL_REALM_INDEX,
  IMPERIAL_COURT_CASES,
  IMPERIAL_PETITIONS,
  INITIAL_NPCS,
  ITEMS,
  LIFESTYLES,
  LIFE_STAGE_META,
  LOCATIONS,
  MANUAL_TIER_META,
  MERCHANT_RANKS,
  OFFICIAL_BRANCH_META,
  OFFICIAL_EXAM_MAX_AGE,
  OFFICIAL_RANKS,
  ORIGINS,
  QINGGONG_REALM_INDEX,
  ROYAL_COMMANDS,
  ROYAL_HANDICRAFTS,
  ROYAL_MONTHLY_ACTIVITIES,
  ROYAL_RANK_LADDER,
  SECT_DEFINITIONS,
  SECT_MISSIONS,
  SECT_RANKS,
  SECT_TREASURY_OFFERS,
  SPIRIT_PETS,
  SPIRIT_ROOT_MULTIPLIER_BY_COUNT,
  TALENTS,
  TECHNIQUES,
  TITLES,
  applySoftCapKneeFactor,
  createStarterNpcsForOrigin,
  generateProceduralNpcForLocation,
  getAgeGrowthMultiplier,
  getEligibleLifeFocuses,
  getExamTierMeta,
  getItemById,
  getLifeFocusById,
  getLifeStageForAge,
  getLocationById,
  getManualTierRank,
  getMerchantRankMeta,
  getOfficialRankMeta,
  getOriginChoreConfig,
  getProfessionRankTitle,
  getProfessionReqExp,
  getRealmStatCap,
  getRecommendedManualTierForRealm,
  getRoyalRankMeta,
  getSectById,
  getSectRankMeta,
  getSpiritPetById,
  getSpiritRootTierLabel,
  getTechniqueById,
  getTitleById,
} from '../data/lore.ts';
import { normalizeAppearance } from '../data/appearancePresets.ts';
import {
  ensureHouseOfLegacyState,
  tickHouseOfLegacyMonth,
} from './houseOfLegacyEngine.ts';
import type {
  AdminMutationPayload,
  AuctionLot,
  AuctionSessionState,
  AuctionTier,
  BreakthroughResult,
  CharacterAppearance,
  CourtCaseDefinition,
  CraftingRecipe,
  CraftingResult,
  CultivationStanceId,
  DynastyPeerageId,
  ElementType,
  EventChoice,
  EventLogEntry,
  EventOutcome,
  GameEventDefinition,
  GameState,
  HeirRecord,
  InventoryEntry,
  LifeFocusId,
  LifeStageId,
  LifestyleId,
  LocationId,
  ManualTier,
  Npc,
  OfficialBranch,
  OfficialExamHonor,
  OfficialExamTier,
  OfficialRankLevel,
  PersonalityStats,
  ProfessionType,
  RoyalCommandId,
  RoyalCourtMember,
  RoyalFaction,
  RoyalFactionId,
  RoyalHandicraftId,
  RoyalMonthlyActivityId,
  RoyalRankMeta,
  RoyalRankTier,
  RoyalRetainer,
  RoyalRole,
  RoyalSibling,
  RoyalSuccessionState,
  SectId,
  SectMembershipState,
  SectRankId,
  SlotId,
  SpiritPetId,
  SpiritRootInfo,
  StatKey,
  Stats,
  TravelAuctionSpec,
  TravelState,
  VisualEffectId,
} from '../types/game.ts';

export const SAVE_STORAGE_KEY = 'azure_star_xianxia_save_v1';

const ELEMENT_TECHNIQUE_MAP: Record<ElementType, string> = {
  wood: 'tech_element_wood',
  fire: 'tech_element_fire',
  earth: 'tech_element_earth',
  metal: 'tech_element_metal',
  water: 'tech_element_water',
};

function generatePlayerId(): string {
  return `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

let logIdCounter = 0;

function prependLog(logs: EventLogEntry[], entry: EventLogEntry): EventLogEntry[] {
  let finalId = entry.id || `log_${Date.now().toString(36)}_${++logIdCounter}`;
  if (logs.some((item) => item.id === finalId)) {
    finalId = `${finalId}_${Date.now().toString(36)}_${++logIdCounter}`;
  }
  const safeEntry = finalId === entry.id ? entry : { ...entry, id: finalId };
  return [safeEntry, ...logs].slice(0, 140);
}

function getRoyalRoleDisplay(role?: RoyalRole): string {
  if (role === 'emperor') return 'องค์จักรพรรดิ';
  if (role === 'empress') return 'องค์จักรพรรดินี';
  if (role === 'princess') return 'องค์หญิง';
  if (role === 'prince') return 'องค์ชาย';
  return '';
}

export function getCharacterStatusLabel(state: GameState): string {
  const royalLabel = state.royalSuccession?.isRoyal
    ? getRoyalRoleDisplay(state.royalSuccession.royalRole)
    : '';
  const realmLabel =
    CULTIVATION_STAGES[state.realmIndex]?.fullName || 'รวบรวมลมปราณ · ระดับที่ 1';
  const officialLabel =
    state.officialRank > 0
      ? getOfficialRankMeta(state.officialRank)?.title || `ขุนนางขั้น ${state.officialRank}`
      : '';
  const merchantMeta = getMerchantRankMeta(state.merchantRank);
  const merchantLabel = merchantMeta ? `${merchantMeta.title} (ขั้น ${merchantMeta.rank})` : '';

  const parts: string[] = [];
  if (royalLabel) parts.push(royalLabel);
  if (state.cultivationUnlocked) parts.push(realmLabel);
  if (state.officialRank > 0) parts.push(officialLabel);
  else if (merchantLabel) parts.push(merchantLabel);
  if (parts.length > 0) return parts.join(' · ');

  if (state.ageYears <= 6) return 'เด็กน้อยในหมู่บ้าน';
  if (state.ageYears <= 14) return 'เยาวชนชาวบ้าน';
  return 'ชาวบ้านธรรมดา';
}

export function getCharacterShortStatus(state: GameState): string {
  const royalLabel = state.royalSuccession?.isRoyal
    ? getRoyalRoleDisplay(state.royalSuccession.royalRole)
    : '';
  const majorRealm =
    CULTIVATION_STAGES[state.realmIndex]?.majorRealm || 'รวบรวมลมปราณ';
  const merchantMeta = getMerchantRankMeta(state.merchantRank);

  if (royalLabel) {
    if (state.cultivationUnlocked) return `${royalLabel} · ${majorRealm}`;
    if (state.officialRank > 0) return `${royalLabel} · ขุนนางขั้น ${state.officialRank}`;
    return royalLabel;
  }
  if (state.cultivationUnlocked && state.officialRank > 0) {
    return `${majorRealm} · ขุนนางขั้น ${state.officialRank}`;
  }
  if (state.cultivationUnlocked) {
    return majorRealm;
  }
  if (state.officialRank > 0) {
    return `ขุนนางขั้น ${state.officialRank}`;
  }
  if (merchantMeta) {
    return merchantMeta.title;
  }
  if (state.ageYears <= 6) return 'วัยเยาว์';
  return 'ชาวบ้านธรรมดา';
}

const ROYAL_FATHER_NAMES = [
  'จักรพรรดิมู่หลงเสวียน',
  'จักรพรรดิเฟิงอู๋จี้',
  'จักรพรรดิหลินเจิ้นเทียน',
  'จักรพรรดิเซียวชางเหอ',
];

const ROYAL_GENERAL_NAMES = [
  'แม่ทัพเหลียงเจิ้นอู่',
  'แม่ทัพหยางจวินเฟิง',
  'แม่ทัพเซียวหานซาน',
  'แม่ทัพกวนอี้เฉิง',
];

function pickDifferentGeneralName(current?: string): string {
  const pool = ROYAL_GENERAL_NAMES.filter((name) => name !== current);
  return pool[Math.floor(Math.random() * pool.length)] || ROYAL_GENERAL_NAMES[0];
}

const ROYAL_RETAINER_POOL = [
  'เมิ่งเซียน',
  'หลิงเจินข่าย',
  'เฉินอี้ฟาน',
  'ซูม่อหลาน',
  'เกาจวินอู่',
  'เว่ยจื่อหาน',
];

function buildDefaultCourtMembers(
  fatherName: string,
  crownPrinceName = 'หลงจิ่นอวี่'
): RoyalCourtMember[] {
  return [
    {
      id: 'emperor',
      name: fatherName,
      roleLabel: 'จักรพรรดิ',
      affinity: 32,
      avatarType: 'emperor',
    },
    {
      id: 'empress',
      name: 'เกาฮวาเหมย',
      roleLabel: 'ฮองเฮา',
      affinity: 6,
      avatarType: 'empress',
    },
    {
      id: 'dowager',
      name: 'ซือถูเหลียน',
      roleLabel: 'ไทเฮา',
      affinity: 18,
      avatarType: 'dowager',
    },
    {
      id: 'crown_prince',
      name: crownPrinceName,
      roleLabel: 'รัชทายาท',
      affinity: -10,
      avatarType: 'prince',
    },
  ];
}

const EMPEROR_ACTIVITY_IDS = new Set<RoyalMonthlyActivityId>([
  'imperial_court_review',
  'inspect_provinces',
  'military_inspection',
  'harem_lineage',
  'treasury_audit',
  'secret_spy_network',
]);

const EMPEROR_COMMAND_IDS = new Set<RoyalCommandId>([
  'summon_grand_assembly',
  'imperial_decree_reward',
  'strip_faction_power',
  'dispatch_imperial_guards',
  'amnesty_festival',
  'imperial_sect_tribute',
  'purge_court_traitors',
]);

function buildEmperorCourtMembers(
  isFemale: boolean,
  spouseName?: string,
  generalName?: string
): RoyalCourtMember[] {
  return [
    {
      id: 'empress',
      name: spouseName || (isFemale ? 'หลี่อวิ๋นเซียว' : 'เกาฮวาเหมย'),
      roleLabel: isFemale ? 'พระสวามีคู่บัลลังก์' : 'ฮองเฮาคู่บัลลังก์',
      affinity: 48,
      avatarType: isFemale ? 'prince' : 'empress',
    },
    {
      id: 'dowager',
      name: 'ซือถูเหลียน',
      roleLabel: 'ไทเฮา (พระพันปีหลวง)',
      affinity: 42,
      avatarType: 'dowager',
    },
    {
      id: 'chancellor',
      name: 'ไป๋เฉิน',
      roleLabel: 'อัครมหาเสนาบดีฝ่ายบุ๋น',
      affinity: 36,
      avatarType: 'civil',
    },
    {
      id: 'war_minister',
      name: generalName || 'แม่ทัพหลี่เสวียน',
      roleLabel: 'แม่ทัพใหญ่ฝ่ายกลาโหม',
      affinity: 44,
      avatarType: 'general',
    },
    {
      id: 'chief_eunuch',
      name: 'กงกงเฉา',
      roleLabel: 'หัวหน้าขันทีประจำท้องพระโรง',
      affinity: 52,
      avatarType: 'eunuch',
    },
  ];
}

function appendDynastyChronicle(
  royal: RoyalSuccessionState,
  year: number,
  title: string,
  summary: string
): RoyalSuccessionState['dynastyChronicle'] {
  const prev = Array.isArray(royal.dynastyChronicle) ? royal.dynastyChronicle : [];
  const entry = {
    id: `chr_${year}_${Date.now().toString(36)}_${++logIdCounter}`,
    year,
    title,
    summary,
  };
  return [entry, ...prev].slice(0, 24);
}

function buildDefaultRoyalFactions(crownPrinceName = 'หลงจิ่นอวี่'): RoyalFaction[] {
  return [
    {
      id: 'empress_clan',
      name: 'ตระกูลฮองเฮา',
      leaderName: 'เกาหยุน',
      leaderAvatar: 'noble_woman',
      power: 4,
      maxPower: 6,
      stanceLabel: 'ยืนข้างฮองเฮา',
      supportsPlayer: false,
      affinity: 4,
      bio: 'ตระกูลขุนนางเก่าแก่สายมารดาของฮองเฮา คุมกำลังการคลังและเครือข่ายตำหนักใน',
    },
    {
      id: 'civil_officials',
      name: 'ขุนนางบุ๋น',
      leaderName: 'ไป๋เฉิน',
      leaderAvatar: 'civil',
      power: 4,
      maxPower: 6,
      stanceLabel: `หนุน${crownPrinceName}`,
      supportsPlayer: false,
      affinity: 6,
      bio: 'กลุ่มราชบัณฑิตและเสนาบดีฝ่ายบุ๋นผู้ยึดถือธรรมเนียมสืบสันตติวงศ์ตามลำดับอาวุโส',
    },
    {
      id: 'military_officials',
      name: 'ขุนนางบู๊',
      leaderName: 'เย่เหมยเหมย',
      leaderAvatar: 'general',
      power: 3,
      maxPower: 6,
      stanceLabel: `หนุน${crownPrinceName}`,
      supportsPlayer: false,
      affinity: 8,
      bio: 'ขุนศึกและแม่ทัพชายแดนที่นับถือความเด็ดขาดและศักยภาพทางทหาร',
    },
    {
      id: 'consort_clan',
      name: 'ตระกูลสนมเอก',
      leaderName: 'สวีอ้าวอ้าว',
      leaderAvatar: 'consort',
      power: 3,
      maxPower: 6,
      stanceLabel: 'ฝ่ายของท่าน',
      supportsPlayer: true,
      affinity: 60,
      bio: 'ตระกูลฝ่ายพระมารดาของท่าน คอยช่วยพยุงอิทธิพลไม่ให้ตกต่ำและหนุนหลังท่านอย่างเต็มกำลัง',
    },
    {
      id: 'grand_eunuch',
      name: 'ขันทีใหญ่',
      leaderName: 'เกาเสวียน',
      leaderAvatar: 'eunuch',
      power: 2,
      maxPower: 6,
      stanceLabel: 'ยืนข้างจักรพรรดิ',
      supportsPlayer: false,
      affinity: 14,
      bio: 'หัวหน้าขันทีประจำพระองค์ผู้กุมหูตาและข่าวสารลับทั่วทั้งพระราชวังต้องห้าม',
    },
  ];
}

function buildDefaultRoyalRetainers(): RoyalRetainer[] {
  return [
    {
      id: 'ret_guard_1',
      name: 'เมิ่งเซียน',
      roleLabel: 'องครักษ์',
      loyalty: 84,
      avatarType: 'guard',
    },
    {
      id: 'ret_guard_2',
      name: 'หลิงเจินข่าย',
      roleLabel: 'องครักษ์',
      loyalty: 84,
      avatarType: 'guard',
    },
  ];
}

export function createInitialRoyalSuccession(
  gender: 'male' | 'female',
  playerAge: number
): RoyalSuccessionState {
  const fatherName = ROYAL_FATHER_NAMES[Math.floor(Math.random() * ROYAL_FATHER_NAMES.length)];
  const fatherAge = Math.max(playerAge + 28, 38 + Math.floor(Math.random() * 8));
  const royalRole: RoyalRole = gender === 'female' ? 'princess' : 'prince';

  const siblings: RoyalSibling[] = [
    {
      id: 'sib_elder_prince',
      name: 'หลงจิ่นอวี่',
      gender: 'male',
      roleLabel: 'องค์ชายใหญ่',
      orderLabel: 'พระเชษฐาองค์โต',
      personality: 'ทะเยอทะยาน เฉียบขาด และควบคุมกองทหารราชองครักษ์',
      ageYears: playerAge + 4,
      power: 215 + Math.floor(Math.random() * 45),
      affinity: -15,
      status: 'rival',
      hasSpiritRoot: Math.random() < 0.45,
    },
    {
      id: 'sib_second_princess',
      name: 'หลงชิงเหยา',
      gender: 'female',
      roleLabel: 'องค์หญิงรอง',
      orderLabel: 'พระเชษฐภคินี',
      personality: 'สุขุม เจ้าแผนการ และมีเส้นสายในหมู่เสนาบดีฝ่ายบุ๋น',
      ageYears: playerAge + 2,
      power: 170 + Math.floor(Math.random() * 40),
      affinity: 15,
      status: 'rival',
      hasSpiritRoot: Math.random() < 0.4,
    },
    {
      id: 'sib_younger_prince',
      name: 'หลงจื่อเฉิน',
      gender: 'male',
      roleLabel: 'องค์ชายเล็ก',
      orderLabel: 'พระอนุชา',
      personality: 'มุทะลุ ฝีมือเพลงกระบี่จัดจ้าน แสวงหาการยอมรับในราชสำนัก',
      ageYears: Math.max(0, playerAge - 1),
      power: 125 + Math.floor(Math.random() * 35),
      affinity: 25,
      status: 'rival',
      hasSpiritRoot: Math.random() < 0.35,
    },
  ];

  const elderName = siblings[0]?.name || 'หลงจิ่นอวี่';

  return {
    isRoyal: true,
    royalRole,
    fatherName,
    fatherAge,
    fatherStatus: 'reigning',
    fatherPower: 380 + Math.floor(Math.random() * 60),
    courtSupport: 24,
    siblings,
    usurpCooldownMonths: 0,
    generalName: ROYAL_GENERAL_NAMES[Math.floor(Math.random() * ROYAL_GENERAL_NAMES.length)],
    generalLoyalty: 75,
    generalPower: 260 + Math.floor(Math.random() * 55),
    betrayalCooldownMonths: 0,
    dynastyName: 'ราชวงศ์ดาราทอง',
    peerageId: 'prince',
    treasurySilver: 1200,
    nationalStability: 72,
    militaryPower: 65,
    peopleProsperity: 68,
    mandateOfHeaven: 70,
    reignYears: 0,
    crownHeirId: null,
    lastEdictYear: -1,
    lastTaxYear: -1,
    lastCampaignYear: -1,
    royalRankTier: 1,
    royalInfluence: 10,
    royalFavor: 25,
    backingFactionId: 'consort_clan',
    courtMembers: buildDefaultCourtMembers(fatherName, elderName),
    factions: buildDefaultRoyalFactions(elderName),
    retainers: buildDefaultRoyalRetainers(),
    monthlyActivity: 'auto',
    courtLifeEnabled: true,
    commandCooldowns: {},
    intelStacks: 0,
    handicraftPoints: 4,
    craftedGifts: {},
  };
}

export function hasFireElement(state: GameState): boolean {
  if (state.spiritRoot?.elements?.includes('fire')) return true;
  if (state.openedManuals?.some((m) => m.element === 'fire')) return true;
  return state.techniques.some((lt) => getTechniqueById(lt.id)?.element === 'fire');
}

export function rollSpiritRootForCharacter(luck: number, wisdom: number): SpiritRootInfo {
  // Spirit Roots are genuinely rare (~25% - 34% chance)
  const rootChance = Math.min(0.35, 0.24 + Math.max(0, luck - 10) * 0.004 + Math.max(0, wisdom - 10) * 0.002);
  if (Math.random() > rootChance) {
    return {
      inspected: true,
      hasRoot: false,
      elements: [],
      elementCount: 0,
      tierLabel: getSpiritRootTierLabel(0),
    };
  }

  // Fewer elements = rarer & much faster! 5 -> 4 -> 3 -> 2 -> 1
  const r = Math.random();
  let elementCount = 5;
  if (r < 0.06) {
    elementCount = 1; // 6% of root holders -> ~1.6% overall
  } else if (r < 0.17) {
    elementCount = 2; // 11% of root holders
  } else if (r < 0.36) {
    elementCount = 3; // 19%
  } else if (r < 0.64) {
    elementCount = 4; // 28%
  } else {
    elementCount = 5; // 36%
  }

  const shuffled = [...ELEMENT_LIST].sort(() => Math.random() - 0.5);
  const elements = shuffled.slice(0, elementCount);
  return {
    inspected: true,
    hasRoot: true,
    elements,
    elementCount,
    tierLabel: getSpiritRootTierLabel(elementCount),
  };
}

export function getSpiritRootMultiplier(state: GameState): number {
  if (!state.spiritRoot?.hasRoot || state.spiritRoot.elementCount <= 0) return 0;
  const base = SPIRIT_ROOT_MULTIPLIER_BY_COUNT[state.spiritRoot.elementCount] ?? 0.6;
  const eqTech = state.equippedTechniqueId ? getTechniqueById(state.equippedTechniqueId) : undefined;
  const hasMatchingManual =
    Boolean(state.openedManuals?.some((m) => m.matchesRoot)) ||
    Boolean(eqTech?.element && state.spiritRoot.elements.includes(eqTech.element));
  return hasMatchingManual ? base * 1.4 : base;
}

function clampPersonalityAxis(val: unknown): number {
  const n = typeof val === 'number' && Number.isFinite(val) ? Math.round(val) : 0;
  return Math.max(-100, Math.min(100, n));
}

function normalizePersonality(p?: Partial<PersonalityStats> | null): PersonalityStats {
  return {
    diligent: clampPersonalityAxis(p?.diligent),
    kind: clampPersonalityAxis(p?.kind),
    ambitious: clampPersonalityAxis(p?.ambitious),
    faithful: clampPersonalityAxis(p?.faithful),
  };
}

export function buildStageFocusChoices(state: GameState, targetStage: LifeStageId): EventChoice[] {
  const eligible = getEligibleLifeFocuses(targetStage, state);
  const stageLabel = LIFE_STAGE_META[targetStage]?.label || targetStage;
  return eligible.map((focus) => {
    const isGrabMatch = Boolean(state.grabFocus && state.grabFocus === focus.id);
    return {
      id: `focus_${targetStage}_${focus.id}`,
      label: focus.label,
      hint: focus.description,
      recommendedBadge: isGrabMatch ? 'แนะนำจากพิธีครบขวบ' : undefined,
      resolve: () => ({
        logText: `เข้าสู่ช่วงวัย "${stageLabel}" ท่านตั้งปณิธานมุ่งเน้นไปที่ "${focus.label}" (${focus.description})`,
        setLifeFocus: { focus: focus.id, stage: targetStage },
      }),
    };
  });
}

function triggerStageFocusEvent(
  state: GameState,
  targetStage: LifeStageId
): { nextState: GameState; triggered: boolean } {
  const choices = buildStageFocusChoices(state, targetStage);
  if (choices.length === 0) return { nextState: state, triggered: false };
  const stageMeta = LIFE_STAGE_META[targetStage];
  return {
    triggered: true,
    nextState: {
      ...state,
      monthsSinceChoiceEvent: 0,
      pendingEvent: {
        eventId: `evt_stage_focus_${targetStage}`,
        title: `วิถีชีวิตของช่วง${stageMeta.label}`,
        category: 'ช่วงวัยชีวิต',
        rarity: 'uncommon',
        description: `ช่วงชีวิตใหม่ (${stageMeta.label}) เริ่มต้นแล้ว! ${stageMeta.summary} ท่านจะทุ่มเทให้กับอะไรในช่วงวัยนี้?`,
        sceneVisual: state.royalSuccession?.isRoyal ? 'palace' : 'town',
        year: state.ageYears,
        month: state.ageMonths,
        choices,
      },
    },
  };
}

export function setLifeFocus(state: GameState, focusId: LifeFocusId): GameState {
  const currentStage = getLifeStageForAge(state.ageYears, state.maxLifespan);
  const eligible = getEligibleLifeFocuses(currentStage, state);
  const def = eligible.find((f) => f.id === focusId);
  if (!def) return state;

  const next: GameState = {
    ...state,
    lifeFocus: def.id,
    lifeFocusStage: currentStage,
  };
  if (next.ageYears < 15 && !next.cultivationUnlocked && next.officialRank === 0) {
    if (def.id === 'study') next.lifestyleId = 'study';
    else if (def.id === 'social') next.lifestyleId = 'social';
    else if (def.id === 'body') next.lifestyleId = 'chore';
  }
  return next;
}

export function rehydrateGameState(parsed: GameState): GameState {
  const raw = parsed as GameState & { unlockedTitles?: unknown };
  const next: GameState = { ...parsed };
  if (!next.playerId) next.playerId = generatePlayerId();
  if (next.phase !== 'CREATOR' && next.phase !== 'PLAYING' && next.phase !== 'ENDED') {
    next.phase = 'PLAYING';
  }
  if (typeof next.characterName !== 'string' || !next.characterName.trim()) {
    next.characterName = 'ผู้ฝึกตน';
  }
  if (typeof next.originId !== 'string' || !next.originId.trim()) {
    next.originId = 'village_orphan';
  }
  if (!Array.isArray(next.talentIds) || next.talentIds.length === 0) {
    let seed = 0;
    for (let i = 0; i < next.playerId.length; i++) {
      seed = (seed * 31 + next.playerId.charCodeAt(i)) >>> 0;
    }
    const picked: string[] = [];
    for (let i = 0; i < TALENTS.length && picked.length < 3; i++) {
      const idx = (seed + i * 7) % TALENTS.length;
      const tid = TALENTS[idx]?.id;
      if (tid && !picked.includes(tid)) picked.push(tid);
    }
    next.talentIds = picked;
  }
  const maxRealmIdx = CULTIVATION_STAGES.length - 1;
  if (typeof next.realmIndex !== 'number' || !Number.isFinite(next.realmIndex)) {
    next.realmIndex = 0;
  } else {
    next.realmIndex = Math.max(0, Math.min(maxRealmIdx, Math.floor(next.realmIndex)));
  }
  if (typeof next.qi !== 'number' || !Number.isFinite(next.qi)) next.qi = 0;
  if (typeof next.ageYears !== 'number' || !Number.isFinite(next.ageYears)) next.ageYears = 18;
  if (typeof next.ageMonths !== 'number' || !Number.isFinite(next.ageMonths)) next.ageMonths = 1;
  if (typeof next.maxLifespan !== 'number' || !Number.isFinite(next.maxLifespan)) {
    const stageSpan = CULTIVATION_STAGES[next.realmIndex]?.lifespanGain || 0;
    next.maxLifespan = Math.max(next.ageYears + 40, 80 + stageSpan);
  }
  if (typeof next.maxHealth !== 'number' || !Number.isFinite(next.maxHealth) || next.maxHealth < 1) {
    next.maxHealth = 100;
  }
  if (typeof next.health !== 'number' || !Number.isFinite(next.health)) {
    next.health = next.maxHealth;
  }
  const s = next.stats || ({} as Partial<Stats>);
  next.stats = {
    body: typeof s.body === 'number' && Number.isFinite(s.body) ? s.body : 10,
    wisdom: typeof s.wisdom === 'number' && Number.isFinite(s.wisdom) ? s.wisdom : 10,
    mind: typeof s.mind === 'number' && Number.isFinite(s.mind) ? s.mind : 10,
    charm: typeof s.charm === 'number' && Number.isFinite(s.charm) ? s.charm : 10,
    luck: typeof s.luck === 'number' && Number.isFinite(s.luck) ? s.luck : 10,
  };
  if (typeof next.silver !== 'number' || !Number.isFinite(next.silver)) next.silver = 0;
  if (typeof next.spiritStones !== 'number' || !Number.isFinite(next.spiritStones)) next.spiritStones = 0;
  if (typeof next.fame !== 'number' || !Number.isFinite(next.fame)) next.fame = 0;
  if (!next.locationId) next.locationId = 'village';
  if (!Array.isArray(next.inventory)) {
    next.inventory = [];
  }
  if (!Array.isArray(next.techniques)) {
    next.techniques = [];
  } else {
    next.techniques = next.techniques
      .filter((t) => t && typeof t.id === 'string')
      .map((t) => ({
        id: t.id,
        level: typeof t.level === 'number' && Number.isFinite(t.level) ? Math.max(1, Math.floor(t.level)) : 1,
        exp: typeof t.exp === 'number' && Number.isFinite(t.exp) ? Math.max(0, Math.floor(t.exp)) : 0,
      }));
  }
  if (next.equippedWeaponId === undefined) next.equippedWeaponId = null;
  if (next.equippedTechniqueId === undefined) {
    next.equippedTechniqueId = next.techniques[0]?.id ?? null;
  }
  if (typeof next.breakthroughPillBonus !== 'number' || !Number.isFinite(next.breakthroughPillBonus)) {
    next.breakthroughPillBonus = 0;
  }
  if (!Array.isArray(next.logs)) {
    next.logs = [
      {
        id: `log_rehydrate_${next.playerId}`,
        year: next.ageYears,
        month: next.ageMonths,
        title: 'ก้าวสู่เส้นทางยุทธภพ',
        text: `${next.characterName} กำลังใช้ชีวิตและบำเพ็ญเพียรอยู่ในยุทธภพดาราคราม`,
        category: 'ชีวิต',
        rarity: 'common',
        isMajor: false,
      },
    ];
  }
  if (!Array.isArray(next.triggeredOnceEvents)) {
    next.triggeredOnceEvents = [];
  }
  if (next.pendingEvent === undefined) next.pendingEvent = null;
  if (next.lastBreakthrough === undefined) next.lastBreakthrough = null;
  if (next.deathReason === undefined) next.deathReason = null;
  if (typeof next.soundEnabled !== 'boolean') next.soundEnabled = true;
  if (typeof next.totalEventsExperienced !== 'number' || !Number.isFinite(next.totalEventsExperienced)) {
    next.totalEventsExperienced = 0;
  }
  if (typeof next.tribulationsPassed !== 'number' || !Number.isFinite(next.tribulationsPassed)) {
    next.tribulationsPassed = 0;
  }
  if (!next.cultivationStance) next.cultivationStance = 'balanced';
  if (!next.alchemy) next.alchemy = { level: 1, exp: 0 };
  if (!next.forging) next.forging = { level: 1, exp: 0 };
  if (!Array.isArray(next.unlockedTitleIds)) {
    next.unlockedTitleIds = Array.isArray(raw.unlockedTitles)
      ? raw.unlockedTitles.filter((x): x is string => typeof x === 'string')
      : [];
  }
  if (typeof next.equippedTitleId !== 'string') {
    next.equippedTitleId = '';
  }
  if (typeof next.title !== 'string') {
    next.title = '';
  }
  if (next.equippedTitleId) {
    const equippedDef = getTitleById(next.equippedTitleId);
    if (equippedDef && next.title !== equippedDef.name) {
      next.title = equippedDef.name;
    }
  }
  if (!next.lifestyleId) {
    next.lifestyleId = next.cultivationUnlocked
      ? next.cultivationPath === 'demonic'
        ? 'demonic_cultivation'
        : 'meditate'
      : 'social';
  }
  const rawFx = next.activeEffectId as string | null | undefined;
  if (rawFx === 'effect_celestial_dragon') {
    next.activeEffectId = null;
    if (!next.activePetId) next.activePetId = 'pet_crimson_dragon';
  } else if (rawFx === 'effect_phoenix_flame') {
    next.activeEffectId = null;
    if (!next.activePetId) next.activePetId = 'pet_vermilion_phoenix';
  } else if (next.activeEffectId === undefined) {
    next.activeEffectId = null;
  }
  if (!Array.isArray(next.unlockedPetIds)) {
    next.unlockedPetIds = [];
  } else {
    next.unlockedPetIds = [...next.unlockedPetIds];
  }
  if (next.activePetId === undefined) {
    next.activePetId = null;
  }
  if (next.activePetId && !next.unlockedPetIds.includes(next.activePetId)) {
    next.unlockedPetIds.push(next.activePetId);
  }
  if (!next.petBondLevels || typeof next.petBondLevels !== 'object') {
    next.petBondLevels = {};
  }
  if (!next.petBondExp || typeof next.petBondExp !== 'object') {
    next.petBondExp = {};
  }
  if (!next.petLastInteractYear || typeof next.petLastInteractYear !== 'object') {
    next.petLastInteractYear = {};
  }
  if (!next.petLastSkillYear || typeof next.petLastSkillYear !== 'object') {
    next.petLastSkillYear = {};
  }
  if (next.travelState === undefined) next.travelState = null;
  if (next.activeSceneOverride === undefined) next.activeSceneOverride = null;
  if (typeof next.merchantRank !== 'number') next.merchantRank = 0;
  if (typeof next.merchantExp !== 'number') next.merchantExp = 0;
  if (typeof next.declinedOfficialExam !== 'boolean') next.declinedOfficialExam = false;
  if (typeof next.lastAuctionYear !== 'number') next.lastAuctionYear = -99;
  if (typeof next.auctionsWonCount !== 'number') next.auctionsWonCount = 0;
  if (next.activeAuction === undefined) next.activeAuction = null;
  if (typeof next.monthsSinceChoiceEvent !== 'number') {
    next.monthsSinceChoiceEvent = 0;
  }
  if (next.cultivationPath !== 'orthodox' && next.cultivationPath !== 'demonic') {
    next.cultivationPath = next.lifestyleId === 'demonic_cultivation' ? 'demonic' : 'orthodox';
  }
  if (
    next.redemptionStoryStage !== 0 &&
    next.redemptionStoryStage !== 1 &&
    next.redemptionStoryStage !== 2 &&
    next.redemptionStoryStage !== 3
  ) {
    next.redemptionStoryStage = 0;
  }
  if (typeof next.karma !== 'number' || !Number.isFinite(next.karma)) {
    next.karma = 0;
  }
  next.personality = normalizePersonality(next.personality);
  if (next.grabFocus === undefined) next.grabFocus = null;
  if (next.lifeFocus === undefined) next.lifeFocus = null;
  if (!next.lifeFocusStage) {
    next.lifeFocusStage = getLifeStageForAge(next.ageYears ?? 0, next.maxLifespan ?? 80);
  }
  if (!Array.isArray(next.heirs)) {
    next.heirs = [];
  }
  if (typeof next.lastEncounterYear !== 'number') {
    next.lastEncounterYear = next.ageYears ?? 0;
  }
  if (typeof next.encountersThisYear !== 'number') {
    next.encountersThisYear = 0;
  }

  // Backfill starter family / classroom / lore NPCs without overwriting existing saves' affinity or met flags
  const existingNpcs = Array.isArray(next.npcs) ? next.npcs.map((n) => ({ ...n })) : [];
  const starterPool = createStarterNpcsForOrigin(next.originId || 'village_orphan', next.ageYears ?? 0);
  const existingById = new Map(existingNpcs.map((n) => [n.id, n]));
  const missingStarterNpcs: Npc[] = [];
  for (const starter of starterPool) {
    const existing = existingById.get(starter.id);
    if (!existing) {
      missingStarterNpcs.push(starter);
    } else {
      if (!existing.gender && starter.gender) existing.gender = starter.gender;
      if (existing.age === undefined && starter.age !== undefined) existing.age = starter.age;
      if (!existing.mood && starter.mood) existing.mood = starter.mood;
      if (!existing.dialogueLine && starter.dialogueLine) existing.dialogueLine = starter.dialogueLine;
      if (starter.isFamily && existing.isFamily === undefined) existing.isFamily = true;
      if (starter.isClassmate && existing.isClassmate === undefined) existing.isClassmate = true;
      if (starter.isMaster && existing.isMaster === undefined) existing.isMaster = true;
    }
  }
  if (missingStarterNpcs.length > 0) {
    next.npcs = [...missingStarterNpcs, ...existingNpcs];
  } else {
    next.npcs = existingNpcs;
  }

  // Backward-compatible hydration for new overhaul fields
  if (typeof next.cultivationUnlocked !== 'boolean') {
    next.cultivationUnlocked = (next.realmIndex ?? 0) > 0 || (next.techniques?.length ?? 0) > 0;
  }
  if (!next.spiritRoot || typeof next.spiritRoot.inspected !== 'boolean') {
    if (next.cultivationUnlocked) {
      next.spiritRoot = {
        inspected: true,
        hasRoot: true,
        elements: ['wood', 'fire', 'water'],
        elementCount: 3,
        tierLabel: getSpiritRootTierLabel(3),
      };
    } else {
      next.spiritRoot = {
        inspected: (next.ageYears ?? 0) >= 15,
        hasRoot: false,
        elements: [],
        elementCount: 0,
        tierLabel: (next.ageYears ?? 0) >= 15 ? getSpiritRootTierLabel(0) : 'ยังไม่ตรวจสอบ (รออายุ 15 ปี)',
      };
    }
  }
  if (typeof next.hasCultivationManual !== 'boolean') {
    next.hasCultivationManual = next.cultivationUnlocked;
  }
  if (!Array.isArray(next.openedManuals)) {
    next.openedManuals = [];
  }
  if (!next.manualTier && next.hasCultivationManual) {
    let highest: ManualTier = 'earth';
    for (const m of next.openedManuals) {
      const mTier = m.manualTier || getItemById(m.itemId)?.effects?.manualTier;
      if (mTier && getManualTierRank(mTier) > getManualTierRank(highest)) {
        highest = mTier;
      }
    }
    next.manualTier = highest;
  }
  if (typeof next.lawComprehension !== 'number' || !Number.isFinite(next.lawComprehension)) {
    next.lawComprehension = next.realmIndex >= 35 ? Math.min(100, (next.realmIndex - 33) * 3) : 0;
  }
  if (typeof next.essencePurity !== 'number' || !Number.isFinite(next.essencePurity)) {
    next.essencePurity = next.realmIndex >= 35 ? Math.min(100, (next.realmIndex - 33) * 2.5) : 0;
  }
  if (typeof next.heavenDefiance !== 'number' || !Number.isFinite(next.heavenDefiance)) {
    next.heavenDefiance = next.realmIndex >= 60 ? Math.min(100, (next.realmIndex - 58) * 10) : 0;
  }
  if (typeof next.lifespanRevealed !== 'boolean') {
    next.lifespanRevealed =
      next.cultivationUnlocked && (next.realmIndex ?? 0) >= IMMORTAL_REALM_INDEX;
  }
  if (next.lockedAppearanceAge === undefined) {
    next.lockedAppearanceAge =
      next.cultivationUnlocked && (next.realmIndex ?? 0) >= IMMORTAL_REALM_INDEX
        ? next.ageYears
        : null;
  }
  if (typeof next.studyScore !== 'number') {
    next.studyScore = 0;
  }
  if (typeof next.officialRank !== 'number') {
    next.officialRank = 0;
  }
  if (typeof next.officialMerit !== 'number') {
    next.officialMerit = 0;
  }
  if (next.officialBranch !== 'civil' && next.officialBranch !== 'censor' && next.officialBranch !== 'military') {
    next.officialBranch = 'civil';
  }
  if (!next.examHonor) {
    next.examHonor = 'none';
  }
  if (typeof next.lastExamYear !== 'number') {
    next.lastExamYear = -1;
  }
  if (typeof next.courtApproval !== 'number') {
    next.courtApproval = 55;
  } else {
    next.courtApproval = Math.max(0, Math.min(100, next.courtApproval));
  }
  if (typeof next.imperialFavor !== 'number') {
    next.imperialFavor = 50;
  } else {
    next.imperialFavor = Math.max(0, Math.min(100, next.imperialFavor));
  }
  if (typeof next.courtIntegrity !== 'number') {
    next.courtIntegrity = 20;
  } else {
    next.courtIntegrity = Math.max(-100, Math.min(100, next.courtIntegrity));
  }
  if (typeof next.courtCasesUsedYear !== 'number') {
    next.courtCasesUsedYear = 0;
  }
  if (typeof next.courtCasesLastYear !== 'number') {
    next.courtCasesLastYear = next.ageYears ?? 0;
  }
  if (next.activeCourtCaseId === undefined) {
    next.activeCourtCaseId = null;
  }
  if (typeof next.officialReliefYear !== 'number') {
    next.officialReliefYear = -1;
  }
  if (typeof next.officialAudienceYear !== 'number') {
    next.officialAudienceYear = -1;
  }
  if (typeof next.lastOfficialPromoteYear !== 'number') {
    next.lastOfficialPromoteYear = -99;
  }
  if (typeof next.dualPathGranted !== 'boolean') {
    next.dualPathGranted = false;
  }
  if (next.sectMembership && next.sectMembership.sectId) {
    const validSect = getSectById(next.sectMembership.sectId);
    if (validSect) {
      const rankMeta = getSectRankMeta(next.sectMembership.rankId);
      next.sectMembership = {
        sectId: validSect.id,
        rankId: rankMeta.id,
        contribution: Math.max(0, Math.round(next.sectMembership.contribution ?? 0)),
        joinedYear: next.sectMembership.joinedYear ?? next.ageYears ?? 15,
        lastMissionYear: next.sectMembership.lastMissionYear ?? -1,
        missionsUsedYear: Math.max(0, next.sectMembership.missionsUsedYear ?? 0),
        lastSermonYear: next.sectMembership.lastSermonYear ?? -1,
        lastSparYear: next.sectMembership.lastSparYear ?? -1,
        lastMasterDecreeYear: next.sectMembership.lastMasterDecreeYear ?? -1,
        sectProsperity: Math.max(0, Math.min(100, next.sectMembership.sectProsperity ?? 60)),
        reputationInSect: Math.max(0, Math.min(100, next.sectMembership.reputationInSect ?? 35)),
      };
    } else {
      next.sectMembership = null;
    }
  } else {
    next.sectMembership = null;
  }
  if (typeof next.examTier !== 'number') {
    if (next.officialRank >= 1 && next.officialRank <= 3) {
      next.examTier = 3;
    } else if (next.officialRank >= 4 && next.officialRank <= 6) {
      next.examTier = 2;
    } else if (next.officialRank >= 7 && next.officialRank <= 9) {
      next.examTier = 1;
    } else {
      next.examTier = 0;
    }
  }
  // Remove obsolete official-rank titles replaced by exam-tier titles
  next.unlockedTitleIds = next.unlockedTitleIds.filter(
    (id) => id !== 'title_scholar_official' && id !== 'title_grand_chancellor'
  );
  if (
    next.equippedTitleId === 'title_scholar_official' ||
    next.equippedTitleId === 'title_grand_chancellor'
  ) {
    next.equippedTitleId = '';
    next.title = '';
  }
  // Enforce strict mutual exclusion for normal players (unless Admin granted dual path)
  if (!next.dualPathGranted && next.cultivationUnlocked && next.officialRank > 0) {
    next.officialRank = 0;
    next.officialMerit = 0;
  }

  if (next.originId === 'imperial_royal' && (!next.royalSuccession || !next.royalSuccession.isRoyal)) {
    next.royalSuccession = createInitialRoyalSuccession(
      next.appearance?.gender || 'male',
      next.ageYears || 0
    );
  }
  if (next.royalSuccession?.isRoyal) {
    const isMonarchRole =
      next.royalSuccession.royalRole === 'emperor' ||
      next.royalSuccession.royalRole === 'empress';
    const defaultPeerage: DynastyPeerageId = isMonarchRole
      ? next.cultivationUnlocked && (next.realmIndex ?? 0) >= 27
        ? 'immortal_sovereign'
        : 'monarch'
      : next.royalSuccession.peerageId || 'prince';
    next.royalSuccession = {
      ...next.royalSuccession,
      generalName: next.royalSuccession.generalName || ROYAL_GENERAL_NAMES[0],
      generalLoyalty:
        typeof next.royalSuccession.generalLoyalty === 'number'
          ? Math.max(0, Math.min(100, next.royalSuccession.generalLoyalty))
          : 72,
      generalPower:
        typeof next.royalSuccession.generalPower === 'number'
          ? next.royalSuccession.generalPower
          : 280,
      betrayalCooldownMonths:
        typeof next.royalSuccession.betrayalCooldownMonths === 'number'
          ? next.royalSuccession.betrayalCooldownMonths
          : 0,
      dynastyName: next.royalSuccession.dynastyName || 'ราชวงศ์ดาราทอง',
      peerageId: defaultPeerage,
      treasurySilver: Math.max(0, next.royalSuccession.treasurySilver ?? 1200),
      nationalStability: Math.max(0, Math.min(100, next.royalSuccession.nationalStability ?? 72)),
      militaryPower: Math.max(0, Math.min(100, next.royalSuccession.militaryPower ?? 65)),
      peopleProsperity: Math.max(0, Math.min(100, next.royalSuccession.peopleProsperity ?? 68)),
      mandateOfHeaven: Math.max(0, Math.min(100, next.royalSuccession.mandateOfHeaven ?? 70)),
      reignYears: Math.max(0, next.royalSuccession.reignYears ?? 0),
      crownHeirId: next.royalSuccession.crownHeirId ?? null,
      lastEdictYear: next.royalSuccession.lastEdictYear ?? -1,
      lastTaxYear: next.royalSuccession.lastTaxYear ?? -1,
      lastCampaignYear: next.royalSuccession.lastCampaignYear ?? -1,
      royalRankTier:
        next.royalSuccession.royalRankTier ||
        (next.royalSuccession.peerageId === 'crown_heir' ? 5 : 1),
      royalInfluence:
        typeof next.royalSuccession.royalInfluence === 'number'
          ? Math.max(0, next.royalSuccession.royalInfluence)
          : 10,
      royalFavor:
        typeof next.royalSuccession.royalFavor === 'number'
          ? Math.max(0, Math.min(100, next.royalSuccession.royalFavor))
          : 25,
      backingFactionId: next.royalSuccession.backingFactionId || 'consort_clan',
      courtMembers: (() => {
        const isMonarchNow =
          next.royalSuccession.royalRole === 'emperor' ||
          next.royalSuccession.royalRole === 'empress';
        const existingMembers = Array.isArray(next.royalSuccession.courtMembers)
          ? next.royalSuccession.courtMembers
          : [];
        if (isMonarchNow) {
          const hasSelfEmperor =
            existingMembers.length === 0 || existingMembers.some((m) => m.id === 'emperor');
          if (hasSelfEmperor) {
            const spouse = next.npcs.find((n) => n.isSpouse);
            return buildEmperorCourtMembers(
              next.appearance?.gender === 'female',
              spouse?.name,
              next.royalSuccession.generalName
            );
          }
          return existingMembers;
        }
        return existingMembers.length > 0
          ? existingMembers
          : buildDefaultCourtMembers(
              next.royalSuccession.fatherName || ROYAL_FATHER_NAMES[0],
              next.royalSuccession.siblings?.[0]?.name || 'หลงจิ่นอวี่'
            );
      })(),
      factions:
        Array.isArray(next.royalSuccession.factions) &&
        next.royalSuccession.factions.length > 0
          ? next.royalSuccession.factions
          : buildDefaultRoyalFactions(
              next.royalSuccession.siblings?.[0]?.name || 'หลงจิ่นอวี่'
            ),
      retainers:
        Array.isArray(next.royalSuccession.retainers) &&
        next.royalSuccession.retainers.length > 0
          ? next.royalSuccession.retainers
          : buildDefaultRoyalRetainers(),
      monthlyActivity: (() => {
        const isMonarchNow =
          next.royalSuccession.royalRole === 'emperor' ||
          next.royalSuccession.royalRole === 'empress';
        const cur = next.royalSuccession.monthlyActivity || 'auto';
        if (isMonarchNow && cur !== 'auto' && !EMPEROR_ACTIVITY_IDS.has(cur)) {
          return 'imperial_court_review';
        }
        if (!isMonarchNow && cur !== 'auto' && EMPEROR_ACTIVITY_IDS.has(cur)) {
          return 'auto';
        }
        return cur;
      })(),
      eraName:
        next.royalSuccession.eraName ||
        (next.royalSuccession.royalRole === 'emperor' ||
        next.royalSuccession.royalRole === 'empress'
          ? 'เทียนหมิง'
          : undefined),
      tributaryCount: Math.max(0, next.royalSuccession.tributaryCount ?? 2),
      imperialPetitionsUsedYear: next.royalSuccession.imperialPetitionsUsedYear ?? 0,
      imperialPetitionsLastYear: next.royalSuccession.imperialPetitionsLastYear ?? -1,
      activeImperialPetitionId: next.royalSuccession.activeImperialPetitionId ?? null,
      heirTrainingYear: next.royalSuccession.heirTrainingYear ?? -1,
      dynastyChronicle: Array.isArray(next.royalSuccession.dynastyChronicle)
        ? next.royalSuccession.dynastyChronicle
        : [],
      courtLifeEnabled:
        next.royalSuccession.courtLifeEnabled !== undefined
          ? Boolean(next.royalSuccession.courtLifeEnabled)
          : true,
      commandCooldowns: next.royalSuccession.commandCooldowns || {},
      intelStacks: Math.max(0, next.royalSuccession.intelStacks ?? 0),
      handicraftPoints: Math.max(0, next.royalSuccession.handicraftPoints ?? 4),
      craftedGifts: next.royalSuccession.craftedGifts || {},
    };
  } else if (next.royalSuccession === undefined) {
    next.royalSuccession = null;
  }
  if (!next.cultivationStance) {
    next.cultivationStance = 'balanced';
  }
  if (typeof next.lastSecludedRetreatYear !== 'number') {
    next.lastSecludedRetreatYear = -1;
  }

  next.appearance = normalizeAppearance(next.appearance);

  // Deduplicate any legacy colliding EventLogEntry IDs (e.g., repeated year/month royal scheme logs)
  if (Array.isArray(next.logs) && next.logs.length > 0) {
    const seenIds = new Set<string>();
    next.logs = next.logs.map((entry, idx) => {
      const baseId = entry.id || `log_rehydrated_${idx}`;
      if (!seenIds.has(baseId)) {
        seenIds.add(baseId);
        return entry.id === baseId ? entry : { ...entry, id: baseId };
      }
      let suffix = 1;
      let uniqueId = `${baseId}_dup_${suffix}`;
      while (seenIds.has(uniqueId)) {
        suffix += 1;
        uniqueId = `${baseId}_dup_${suffix}`;
      }
      seenIds.add(uniqueId);
      return { ...entry, id: uniqueId };
    });
  }

  if (next.banInfo?.expiresAt) {
    const expMs = new Date(next.banInfo.expiresAt).getTime();
    if (!Number.isNaN(expMs) && expMs <= Date.now()) {
      next.banInfo = null;
    }
  }
  // Rehydrate pendingEvent choices from GAME_EVENTS (or stage focus generator) since functions aren't serialized
  if (next.pendingEvent) {
    if (next.pendingEvent.eventId.startsWith('evt_stage_focus_')) {
      const targetStage = next.pendingEvent.eventId.replace('evt_stage_focus_', '') as LifeStageId;
      const stageChoices = buildStageFocusChoices(next, targetStage);
      next.pendingEvent =
        stageChoices.length > 0
          ? {
              ...next.pendingEvent,
              choices: stageChoices,
            }
          : null;
    } else {
      const def = GAME_EVENTS.find((e) => e.id === next.pendingEvent?.eventId);
      if (def && def.choices) {
        next.pendingEvent = {
          ...next.pendingEvent,
          choices: def.choices,
        };
      } else {
        next.pendingEvent = null;
      }
    }
  }
  if (!LOCATIONS.some((l) => l.id === next.locationId)) {
    next.locationId = next.royalSuccession?.isRoyal ? 'royal_bedchamber' : 'village';
  }
  if (!next.royalSuccession?.isRoyal && next.locationId === 'royal_bedchamber') {
    next.locationId = 'village';
  }
  if ((next.ageYears ?? 0) >= 18 && next.lifestyleId === 'chore') {
    next.lifestyleId = next.cultivationUnlocked
      ? 'meditate'
      : next.officialRank > 0
        ? 'official_duty'
        : 'social';
  }
  if ((next.health ?? 100) <= 0 || next.phase === 'ENDED') {
    next.phase = 'ENDED';
    next.lifespanRevealed = true;
    if (!next.deathReason) {
      next.deathReason = 'สิ้นอายุขัยหรือบาดเจ็บสาหัสจนชีพจรแตกดับ';
    }
  }
  next.houseOfLegacy = ensureHouseOfLegacyState(next);
  return syncUnlockedTitles(next, true);
}

export function serializeGameState(state: GameState): GameState {
  return {
    ...state,
    pendingEvent: state.pendingEvent
      ? {
          ...state.pendingEvent,
          choices: [], // Choices rehydrated from eventId on load
        }
      : null,
  };
}

export function loadSavedGame(): GameState | null {
  try {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameState;
    if (!parsed || !parsed.characterName) return null;
    return rehydrateGameState(parsed);
  } catch {
    return null;
  }
}

export function saveGame(state: GameState): void {
  try {
    localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(serializeGameState(state)));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearSavedGame(): void {
  try {
    localStorage.removeItem(SAVE_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export function createRandomizedGame(
  name: string,
  options?: { playerId?: string; ownerUid?: string; slotId?: SlotId; appearance?: CharacterAppearance }
): GameState {
  const nonRoyalOrigins = ORIGINS.filter((o) => o.id !== 'imperial_royal');
  const royalOrigin = ORIGINS.find((o) => o.id === 'imperial_royal');
  const rolledOrigin =
    royalOrigin && Math.random() < 0.22
      ? royalOrigin
      : nonRoyalOrigins[Math.floor(Math.random() * nonRoyalOrigins.length)] || ORIGINS[0];
  const shuffledTalents = [...TALENTS].sort(() => Math.random() - 0.5).slice(0, 3);
  return createNewGame(
    name,
    rolledOrigin.id,
    shuffledTalents.map((t) => t.id),
    options
  );
}

export function createNewGame(
  name: string,
  originId: string,
  selectedTalentIds: string[],
  options?: { playerId?: string; ownerUid?: string; slotId?: SlotId; appearance?: CharacterAppearance }
): GameState {
  const origin = ORIGINS.find((o) => o.id === originId) || ORIGINS[0];
  const chosenTalents = TALENTS.filter((t) => selectedTalentIds.includes(t.id)).slice(0, 3);

  const baseStats: Stats = {
    body: 6,
    wisdom: 6,
    mind: 6,
    charm: 6,
    luck: 6,
  };

  for (const [k, v] of Object.entries(origin.statBonus)) {
    baseStats[k as StatKey] += v || 0;
  }

  let talentLifespanBonus = 0;
  for (const t of chosenTalents) {
    for (const [k, v] of Object.entries(t.statBonus)) {
      baseStats[k as StatKey] += v || 0;
    }
    if (t.luckBonus) {
      baseStats.luck += t.luckBonus;
    }
    if (t.lifespanBonus) {
      talentLifespanBonus += t.lifespanBonus;
    }
  }

  // Mortal humans live 70-100 years naturally, plus any innate longevity talent bonus
  const mortalLifespan = 70 + Math.floor(Math.random() * 31) + talentLifespanBonus;

  const inventory: InventoryEntry[] = [];
  for (const itemId of origin.startingItemIds) {
    addItemToList(inventory, itemId, 1);
  }

  const startLocation = getLocationById(origin.startingLocation);

  const defaultAppearance: CharacterAppearance = normalizeAppearance(options?.appearance);

  const isRoyalOrigin = origin.id === 'imperial_royal';
  const royalSuccession = isRoyalOrigin
    ? createInitialRoyalSuccession(defaultAppearance.gender, 0)
    : null;
  const royalRoleLabel =
    royalSuccession?.royalRole === 'princess'
      ? 'องค์หญิง'
      : royalSuccession?.royalRole === 'prince'
        ? 'องค์ชาย'
        : '';

  if (isRoyalOrigin && defaultAppearance.autoOutfit !== false && (!defaultAppearance.outfitIndex || defaultAppearance.outfitIndex === 0)) {
    defaultAppearance.outfitId = 'royal';
    defaultAppearance.outfitIndex = defaultAppearance.gender === 'female' ? 5 : 4;
    defaultAppearance.outfitPrimaryColor = defaultAppearance.gender === 'female' ? '#0F766E' : '#9B1C28';
    defaultAppearance.outfitSecondaryColor = '#FFE07D';
  }

  const introLog: EventLogEntry = {
    id: `log_init_${Date.now()}`,
    year: 0,
    month: 1,
    title: isRoyalOrigin
      ? `กำเนิด${royalRoleLabel} ณ ${startLocation.name}`
      : 'กำเนิดทารกน้อย ณ หมู่บ้านเมฆาอรุณ',
    text: isRoyalOrigin
      ? `${name} ถือกำเนิดในราชวงศ์ดาราทองในฐานะ "${royalRoleLabel}" อายุ 0 ปี ณ ${startLocation.name} เป็นพระโอรส/พระธิดาของ ${royalSuccession?.fatherName} ท่ามกลางพี่น้องร่วมสายเลือดและศึกชิงบัลลังก์ในวันหน้า (พรสวรรค์แฝง: ${chosenTalents.map((t) => t.name).join(', ')})`
      : `${name} (${origin.name}) ลืมตาดูโลกในฐานะ "ชาวบ้านธรรมดา" อายุ 0 ปี ณ ${startLocation.name} ยังไม่รู้ชะตากรรมรากปราณหรืออายุขัยที่แท้จริง (พรสวรรค์แฝง: ${chosenTalents.map((t) => t.name).join(', ')})`,
    rarity: isRoyalOrigin ? 'rare' : 'uncommon',
    category: 'ปฐมบท',
    isMajor: true,
  };

  const initialTitleId = isRoyalOrigin
    ? royalSuccession?.royalRole === 'princess'
      ? 'title_royal_princess'
      : 'title_royal_prince'
    : '';
  const initialTitleName = initialTitleId ? getTitleById(initialTitleId)?.name || '' : '';

  const initialState: GameState = {
    phase: 'PLAYING',
    playerId: options?.playerId || options?.ownerUid || generatePlayerId(),
    ownerUid: options?.ownerUid,
    slotId: options?.slotId,
    characterName: name.trim() || 'เฟิงชิงอวิ๋น',
    title: initialTitleName,
    originId: origin.id,
    talentIds: chosenTalents.map((t) => t.id),
    cultivationUnlocked: false,
    spiritRoot: {
      inspected: false,
      hasRoot: false,
      elements: [],
      elementCount: 0,
      tierLabel: 'ยังไม่ตรวจสอบ (รออายุ 15 ปี)',
    },
    hasCultivationManual: false,
    manualTier: undefined,
    openedManuals: [],
    lawComprehension: 0,
    essencePurity: 0,
    heavenDefiance: 0,
    lifespanRevealed: false,
    lockedAppearanceAge: null,
    studyScore: 0,
    examTier: 0,
    officialRank: 0,
    officialMerit: 0,
    officialBranch: 'civil',
    examHonor: 'none',
    lastExamYear: -1,
    courtApproval: 55,
    imperialFavor: 50,
    courtIntegrity: 20,
    courtCasesUsedYear: 0,
    courtCasesLastYear: 0,
    activeCourtCaseId: null,
    officialReliefYear: -1,
    officialAudienceYear: -1,
    lastOfficialPromoteYear: -99,
    merchantRank: 0,
    merchantExp: 0,
    declinedOfficialExam: false,
    lastAuctionYear: -99,
    auctionsWonCount: 0,
    activeAuction: null,
    dualPathGranted: false,
    sectMembership: null,
    realmIndex: 0,
    qi: 0,
    ageYears: 0,
    ageMonths: 1,
    maxLifespan: mortalLifespan,
    health: 100,
    maxHealth: 100,
    stats: baseStats,
    silver: origin.startingSilver,
    spiritStones: origin.startingStones,
    fame: isRoyalOrigin ? 15 : 2,
    cultivationPath: 'orthodox',
    karma: 0,
    locationId: origin.startingLocation,
    lifestyleId: isRoyalOrigin ? 'study' : 'chore',
    equippedWeaponId: null,
    equippedTechniqueId: null,
    breakthroughPillBonus: 0,
    alchemy: { level: 1, exp: 0 },
    forging: { level: 1, exp: 0 },
    unlockedTitleIds: initialTitleId ? [initialTitleId] : [],
    equippedTitleId: initialTitleId,
    activeEffectId: null,
    activePetId: null,
    unlockedPetIds: [],
    petBondLevels: {},
    petBondExp: {},
    petLastInteractYear: {},
    petLastSkillYear: {},
    travelState: null,
    activeSceneOverride: null,
    techniques: [],
    inventory,
    npcs: createStarterNpcsForOrigin(origin.id, 0),
    heirs: [],
    lastEncounterYear: 0,
    encountersThisYear: 0,
    logs: [introLog],
    triggeredOnceEvents: [],
    pendingEvent: null,
    lastBreakthrough: null,
    deathReason: null,
    soundEnabled: true,
    totalEventsExperienced: 0,
    tribulationsPassed: 0,
    appearance: defaultAppearance,
    royalSuccession,
    monthsSinceChoiceEvent: 0,
    personality: { diligent: 0, kind: 0, ambitious: 0, faithful: 0 },
    grabFocus: null,
    lifeFocus: null,
    lifeFocusStage: 'baby',
  };

  initialState.houseOfLegacy = ensureHouseOfLegacyState(initialState);
  return syncUnlockedTitles(initialState, true);
}

function addItemToList(list: InventoryEntry[], itemId: string, qty: number): void {
  const existing = list.find((entry) => entry.itemId === itemId);
  if (existing) {
    existing.quantity += qty;
  } else {
    list.push({ itemId, quantity: qty });
  }
}

function removeItemFromList(list: InventoryEntry[], itemId: string, qty: number): void {
  const idx = list.findIndex((entry) => entry.itemId === itemId);
  if (idx === -1) return;
  list[idx].quantity -= qty;
  if (list[idx].quantity <= 0) {
    list.splice(idx, 1);
  }
}

export const MAX_PET_BOND_LEVEL = 10;

export function getPetBondLevel(state: GameState, petId: SpiritPetId): number {
  const raw = state.petBondLevels?.[petId] ?? 1;
  return Math.max(1, Math.min(MAX_PET_BOND_LEVEL, Math.floor(raw)));
}

export function getPetBondExpRequired(level: number): number {
  return Math.max(60, Math.floor(level) * 60);
}

export interface SpiritPetBonuses {
  activePetId: SpiritPetId | null;
  bondLevel: number;
  stats: Partial<Record<StatKey, number>>;
  qiBonusPct: number;
  travelSpeedBonusPct: number;
  breakthroughBonusPct: number;
  damageReductionPct: number;
  silverIncomeBonusPct: number;
  alchemyBonusPct: number;
  monthlyHeal: number;
  lifespanBonusYears: number;
  canNirvanaRevive: boolean;
  nirvanaCooldownYearsLeft: number;
}

export function getSpiritPetBonuses(state: GameState): SpiritPetBonuses {
  const petId = state.activePetId ?? null;
  const meta = getSpiritPetById(petId);
  if (!petId || !meta) {
    return {
      activePetId: null,
      bondLevel: 0,
      stats: {},
      qiBonusPct: 0,
      travelSpeedBonusPct: 0,
      breakthroughBonusPct: 0,
      damageReductionPct: 0,
      silverIncomeBonusPct: 0,
      alchemyBonusPct: 0,
      monthlyHeal: 0,
      lifespanBonusYears: 0,
      canNirvanaRevive: false,
      nirvanaCooldownYearsLeft: 0,
    };
  }

  const bondLevel = getPetBondLevel(state, petId);
  const extraLv = bondLevel - 1;
  const stats: Partial<Record<StatKey, number>> = {};
  for (const key of ['body', 'mind', 'wisdom', 'luck', 'charm'] as StatKey[]) {
    const base = meta.baseStats[key] ?? 0;
    const perLv = meta.perLevelStats[key] ?? 0;
    const total = base + extraLv * perLv;
    if (total > 0) stats[key] = total;
  }

  const lastRevive = state.phoenixLastReviveYear;
  const cooldownLeft =
    meta.hasNirvanaRevive && typeof lastRevive === 'number'
      ? Math.max(0, 15 - (state.ageYears - lastRevive))
      : 0;

  return {
    activePetId: petId,
    bondLevel,
    stats,
    qiBonusPct: meta.qiBonusPct + extraLv,
    travelSpeedBonusPct: meta.travelSpeedBonusPct + extraLv * 2,
    breakthroughBonusPct: meta.breakthroughBonusPct + Math.floor(extraLv * 0.7),
    damageReductionPct: Math.min(40, meta.damageReductionPct + Math.floor(extraLv * 0.8)),
    silverIncomeBonusPct: meta.silverIncomeBonusPct > 0 ? meta.silverIncomeBonusPct + extraLv * 2 : 0,
    alchemyBonusPct: meta.alchemyBonusPct > 0 ? meta.alchemyBonusPct + extraLv : 0,
    monthlyHeal:
      meta.monthlyHealBase + (meta.id === 'pet_vermilion_phoenix' ? Math.floor(extraLv * 0.7) : 0),
    lifespanBonusYears:
      meta.lifespanBonusYears > 0 ? meta.lifespanBonusYears + Math.floor(extraLv * 1.5) : 0,
    canNirvanaRevive: meta.hasNirvanaRevive && cooldownLeft <= 0,
    nirvanaCooldownYearsLeft: cooldownLeft,
  };
}

function tryPhoenixNirvanaRevive(next: GameState, causeLabel: string): boolean {
  const petBonus = getSpiritPetBonuses(next);
  if (!petBonus.canNirvanaRevive) return false;
  const restoredHp = Math.max(15, Math.round(next.maxHealth * 0.65));
  next.health = Math.min(next.maxHealth, restoredHp);
  next.phase = 'PLAYING';
  next.deathReason = null;
  next.phoenixLastReviveYear = next.ageYears;
  next.logs = prependLog(next.logs, {
    id: `log_phoenix_nirvana_${Date.now()}_${++logIdCounter}`,
    year: next.ageYears,
    month: next.ageMonths,
    title: 'ปาฏิหาริย์นิพพานคืนชีพ! หงส์เพลิงอมตะช่วยชีวิต',
    text: `ในเสี้ยววินาทีวิกฤตจาก${causeLabel} «หงส์เพลิงฟีนิกซ์อมตะ» สยายปีกเพลิงทองห่อหุ้มร่างท่านไว้ เปลวเพลิงนิพพานเผาผลาญความตายและชุบชีวิตท่านกลับมาพร้อมฟื้นสุขภาพ ${next.health}/${next.maxHealth}! (คูลดาวน์นิพพาน 15 ปี)`,
    rarity: 'legendary',
    category: 'สัตว์เลี้ยงวิญญาณ',
    isMajor: true,
    deltaSummary: ['คืนชีพจากความตาย!', `สุขภาพ ${next.health}/${next.maxHealth}`],
  });
  return true;
}

export function getEffectiveStats(state: GameState): Stats {
  const res: Stats = { ...state.stats };
  if (state.equippedWeaponId) {
    const w = getItemById(state.equippedWeaponId);
    if (w?.effects?.stats) {
      for (const [k, v] of Object.entries(w.effects.stats)) {
        res[k as StatKey] += v || 0;
      }
    }
  }
  for (const lt of state.techniques) {
    const tech = getTechniqueById(lt.id);
    if (tech) {
      for (const [k, v] of Object.entries(tech.statPerLevel)) {
        res[k as StatKey] += (v || 0) * lt.level;
      }
    }
  }
  if (
    state.officialRank > 0 &&
    (!state.cultivationUnlocked || state.dualPathGranted) &&
    state.officialBranch === 'military'
  ) {
    res.body += Math.max(2, Math.ceil((10 - state.officialRank) * 0.75));
  }
  if (state.sectMembership) {
    const rankOrder = getSectRankMeta(state.sectMembership.rankId).order;
    if (state.sectMembership.sectId === 'iron_earth') {
      res.body += 6 + rankOrder;
    } else if (state.sectMembership.sectId === 'hidden_cloud') {
      res.wisdom += 4 + Math.floor(rankOrder / 2);
    } else if (state.sectMembership.sectId === 'crimson_sun') {
      res.body += 3 + Math.floor(rankOrder / 2);
    }
  }
  const petBonus = getSpiritPetBonuses(state);
  for (const [k, v] of Object.entries(petBonus.stats)) {
    if (v) res[k as StatKey] += v;
  }
  return res;
}

export function getDemonicQiBonusPct(state: GameState): number {
  const negKarma = Math.max(0, -(state.karma ?? 0));
  if (
    negKarma === 0 &&
    state.cultivationPath !== 'demonic' &&
    state.lifestyleId !== 'demonic_cultivation'
  ) {
    return 0;
  }
  const fromKarma = Math.min(180, Math.round(negKarma * 0.6));
  const fromPath = state.cultivationPath === 'demonic' ? 10 : 0;
  const fromLifestyle = state.lifestyleId === 'demonic_cultivation' ? 15 : 0;
  return fromKarma + fromPath + fromLifestyle;
}

export function getBreakthroughDeathRisk(state: GameState): number {
  const negKarma = Math.max(0, -(state.karma ?? 0));
  if (
    negKarma === 0 &&
    state.cultivationPath !== 'demonic' &&
    state.lifestyleId !== 'demonic_cultivation'
  ) {
    return 0;
  }
  // Safe during early gathering levels (stages 0..14) so demonic cultivators aren't punished too harshly early
  if (state.realmIndex < QINGGONG_REALM_INDEX) {
    return 0;
  }
  let risk = Math.round(Math.max(0, negKarma - 25) * 0.06);
  if (state.cultivationPath === 'demonic') risk += 2;
  if (state.lifestyleId === 'demonic_cultivation') risk += 2;
  return Math.max(0, Math.min(15, risk));
}

export function getStageTribulationFatalRisk(state: GameState): number {
  if (!state.cultivationUnlocked) return 0;
  const nextStage = CULTIVATION_STAGES[state.realmIndex + 1];
  if (!nextStage) return 0;
  if (nextStage.hasTribulation && (nextStage.fatalOnFailChance ?? 0) > 0) {
    return nextStage.fatalOnFailChance ?? 0;
  }
  return 0;
}

export const MAX_QI_MULTIPLIER = 8.5;

export interface CultivationBreakdown {
  rootMult: number;
  manualFactor: number;
  locBonusPct: number;
  sectBonusPct: number;
  techBonusPct: number;
  statBonusPct: number;
  stanceMult: number;
  totalMultiplier: number;
  monthlyQiGain: number;
  monthsToFull: number | null;
}

export function getCultivationBreakdown(state: GameState): CultivationBreakdown {
  if (!state.cultivationUnlocked || !state.spiritRoot?.hasRoot || !state.hasCultivationManual) {
    return {
      rootMult: 0,
      manualFactor: 0,
      locBonusPct: 0,
      sectBonusPct: 0,
      techBonusPct: 0,
      statBonusPct: 0,
      stanceMult: 1,
      totalMultiplier: 0,
      monthlyQiGain: 0,
      monthsToFull: null,
    };
  }
  const loc = getLocationById(state.locationId);
  const playerTier: ManualTier = state.manualTier || 'earth';
  const recTier = getRecommendedManualTierForRealm(state.realmIndex);
  const playerRank = getManualTierRank(playerTier);
  const recRank = getManualTierRank(recTier);

  let manualFactor = 1.0;
  let realmMasteryBonus = 0;
  if (state.realmIndex < 35) {
    if (playerRank < recRank) {
      manualFactor = Math.max(0.45, 1 - (recRank - playerRank) * 0.22);
    } else {
      manualFactor = MANUAL_TIER_META[playerTier].qiBonusMultiplier;
    }
  } else if (state.realmIndex < 64) {
    manualFactor = playerTier === 'law' ? 1.25 : playerTier === 'immortal' ? 1.15 : 1.0;
    realmMasteryBonus =
      (state.lawComprehension ?? 0) * 0.0025 + (state.essencePurity ?? 0) * 0.0025;
  } else {
    manualFactor = 1.0;
    realmMasteryBonus =
      (state.essencePurity ?? 0) * 0.0025 + (state.heavenDefiance ?? 0) * 0.003;
  }

  const effStats = getEffectiveStats(state);
  const locBonus =
    loc.qiMultiplier >= 1
      ? (loc.qiMultiplier - 1) * 0.6
      : (loc.qiMultiplier - 1) * 0.45;
  const wisdomBonus = Math.min(0.28, effStats.wisdom * 0.003);
  const mindBonus = Math.max(-0.04, Math.min(0.36, (effStats.mind - 10) / 180));

  let talentRaw = 0;
  for (const tid of state.talentIds) {
    const t = TALENTS.find((item) => item.id === tid);
    if (t?.qiMultiplier) talentRaw += t.qiMultiplier;
  }
  const talentBonus = Math.min(0.35, talentRaw * 0.75);

  let techBonus = 0;
  if (state.equippedTechniqueId) {
    const lt = state.techniques.find((t) => t.id === state.equippedTechniqueId);
    const tech = getTechniqueById(state.equippedTechniqueId);
    if (tech && lt) {
      techBonus = Math.min(0.42, (tech.qiBonusPct + (lt.level - 1) * 4) / 160);
    }
  }

  const demonicPct = getDemonicQiBonusPct(state);
  const demonicBonus = demonicPct > 0 ? Math.min(0.45, demonicPct / 190) : 0;
  const diligentBonus = (state.personality?.diligent ?? 0) / 360;
  const focusQiBonus =
    state.lifeFocus === 'cultivation'
      ? 0.16
      : state.lifeFocus === 'demonic' && state.cultivationPath === 'demonic'
        ? 0.18
        : 0;
  let sectQiBonus = 0;
  if (state.sectMembership) {
    const sectDef = getSectById(state.sectMembership.sectId);
    const sectRank = getSectRankMeta(state.sectMembership.rankId);
    if (sectDef) {
      sectQiBonus = (sectDef.qiBonusPct + sectRank.qiBonusPct) / 100;
    }
  }

  const petBonus = getSpiritPetBonuses(state);
  const petQiBonus = petBonus.qiBonusPct / 100;

  const stanceId: CultivationStanceId = state.cultivationStance || 'balanced';
  const stanceDef = CULTIVATION_STANCES.find((s) => s.id === stanceId) || CULTIVATION_STANCES[0];
  const stanceMult =
    stanceId === 'secluded' && state.spiritStones <= 0 ? 1.0 : stanceDef.qiMult;

  const combinedBonus =
    1 +
    locBonus +
    realmMasteryBonus +
    wisdomBonus +
    mindBonus +
    talentBonus +
    techBonus +
    demonicBonus +
    diligentBonus +
    focusQiBonus +
    sectQiBonus +
    petQiBonus;

  const rootMult = getSpiritRootMultiplier(state);
  const rawMultiplier = rootMult * manualFactor * combinedBonus * stanceMult;
  const softCapped =
    rawMultiplier <= 4.5 ? rawMultiplier : 4.5 + (rawMultiplier - 4.5) * 0.45;
  const totalMultiplier = Math.min(MAX_QI_MULTIPLIER, Math.max(0.15, softCapped));

  const stage = CULTIVATION_STAGES[state.realmIndex] || CULTIVATION_STAGES[0];
  const baseLifestyle = LIFESTYLES.find((l) => l.id === state.lifestyleId) || LIFESTYLES[0];
  const stageRatio = Math.max(1, (stage.qiRequired || 260) / 260);
  const realmResonance = Math.pow(stageRatio, 0.78);
  const monthlyQiGain =
    baseLifestyle.qiGain > 0
      ? Math.max(1, Math.round(baseLifestyle.qiGain * totalMultiplier * realmResonance))
      : 0;
  const remainingQi = Math.max(0, stage.qiRequired - state.qi);
  const monthsToFull =
    remainingQi <= 0 ? 0 : monthlyQiGain > 0 ? Math.ceil(remainingQi / monthlyQiGain) : null;

  return {
    rootMult,
    manualFactor,
    locBonusPct: Math.round(locBonus * 100),
    sectBonusPct: Math.round(sectQiBonus * 100),
    techBonusPct: Math.round((techBonus + talentBonus + demonicBonus + petQiBonus) * 100),
    statBonusPct: Math.round((wisdomBonus + mindBonus + realmMasteryBonus + focusQiBonus + diligentBonus) * 100),
    stanceMult,
    totalMultiplier,
    monthlyQiGain,
    monthsToFull,
  };
}

export function getQiMultiplier(state: GameState): number {
  return getCultivationBreakdown(state).totalMultiplier;
}

export function getBreakthroughChance(state: GameState): number {
  if (!state.cultivationUnlocked || !state.spiritRoot?.hasRoot || !state.hasCultivationManual) {
    return 0;
  }
  const stage = CULTIVATION_STAGES[state.realmIndex];
  const nextStage = CULTIVATION_STAGES[state.realmIndex + 1];
  if (!stage || !nextStage) return 0;

  const effStats = getEffectiveStats(state);
  let chance = stage.baseBreakthroughChance;

  // Understanding (wisdom + mind), luck, stage focus & ambition matter throughout all steps
  chance += Math.floor((effStats.mind - 12) * 0.25);
  chance += Math.floor((effStats.wisdom - 12) * 0.22);
  chance += Math.floor((effStats.luck - 12) * 0.16);
  if (state.lifeFocus === 'mind' || state.lifeFocus === 'cultivation') {
    chance += 3;
  }
  chance += Math.round((state.personality?.ambitious ?? 0) / 35);
  chance += state.breakthroughPillBonus;

  const playerTier: ManualTier = state.manualTier || 'earth';
  const playerRank = getManualTierRank(playerTier);
  const recTier = getRecommendedManualTierForRealm(state.realmIndex);
  const recRank = getManualTierRank(recTier);

  if (state.realmIndex < 35) {
    // Step 1: Manuals assist foundation and major step-1 breakthroughs
    if (playerRank < recRank) {
      chance -= (recRank - playerRank) * 8;
    } else {
      chance += MANUAL_TIER_META[playerTier].step1BreakthroughBonus;
    }
    if (state.realmIndex >= 32) {
      // Yin Illusion / Yang True transition also demands solid mind/body foundation
      const avgCore = (effStats.mind + effStats.body) / 2;
      if (avgCore < 28) chance -= 8;
    }
  } else if (state.realmIndex < 64) {
    // Steps 2 & 3: Ordinary manuals have virtually zero effect; Laws & Essence rule!
    if (playerTier === 'law') {
      chance += 2;
    }
    const lawVal = state.lawComprehension ?? 0;
    const essVal = state.essencePurity ?? 0;
    const reqLaw = Math.min(88, Math.round((state.realmIndex - 33) * 2.7));
    const reqEss = Math.min(84, Math.round((state.realmIndex - 33) * 2.4));

    if (lawVal >= reqLaw) {
      chance += Math.min(14, 4 + Math.floor((lawVal - reqLaw) * 0.35));
    } else {
      chance -= Math.min(10, Math.ceil((reqLaw - lawVal) * 0.35));
    }
    if (essVal >= reqEss) {
      chance += Math.min(12, 3 + Math.floor((essVal - reqEss) * 0.3));
    } else {
      chance -= Math.min(8, Math.ceil((reqEss - essVal) * 0.25));
    }
  } else {
    // Pre-Step 4 gate (Quasi-Heaven Trampling -> Heaven Trampling):
    // 100% independent of manual tiers; depends purely on Self-Essence & Heaven Defiance!
    const essVal = state.essencePurity ?? 0;
    const defVal = state.heavenDefiance ?? 0;
    if (essVal >= 75) {
      chance += Math.min(16, 4 + Math.floor((essVal - 75) * 0.48));
    } else {
      chance -= Math.min(10, Math.ceil((75 - essVal) * 0.2));
    }
    if (defVal >= 70) {
      chance += Math.min(20, 5 + Math.floor((defVal - 70) * 0.5));
    } else {
      chance -= Math.min(12, Math.ceil((70 - defVal) * 0.22));
    }
  }

  for (const tid of state.talentIds) {
    const t = TALENTS.find((item) => item.id === tid);
    if (t?.breakthroughBonus) chance += t.breakthroughBonus;
  }
  if (state.sectMembership) {
    const sectDef = getSectById(state.sectMembership.sectId);
    if (sectDef?.breakthroughBonusPct) chance += sectDef.breakthroughBonusPct;
  }
  const petBonus = getSpiritPetBonuses(state);
  if (petBonus.breakthroughBonusPct > 0) {
    chance += petBonus.breakthroughBonusPct;
  }

  const minFloor = state.realmIndex >= 27 ? 5 : 8;
  const maxCap =
    state.realmIndex >= 64
      ? state.breakthroughPillBonus > 0
        ? 82
        : 68
      : state.realmIndex >= 33
        ? state.breakthroughPillBonus > 0
          ? 90
          : 78
        : state.breakthroughPillBonus > 0
          ? 96
          : 88;
  return Math.max(minFloor, Math.min(maxCap, Math.round(chance)));
}

function applyMerchantExpAndPromote(
  next: GameState,
  expGain: number,
  deltas?: string[]
): void {
  if ((next.merchantRank ?? 0) <= 0 || expGain <= 0) return;
  next.merchantExp = (next.merchantExp ?? 0) + expGain;
  if (deltas) {
    deltas.push(`+${expGain} ประสบการณ์การค้า`);
  }
  while ((next.merchantRank ?? 0) >= 1 && (next.merchantRank ?? 0) < 5) {
    const currentMeta = getMerchantRankMeta(next.merchantRank ?? 1);
    if (!currentMeta || currentMeta.expToPromote <= 0) break;
    if ((next.merchantExp ?? 0) < currentMeta.expToPromote) break;
    next.merchantExp = (next.merchantExp ?? 0) - currentMeta.expToPromote;
    const nextRank = ((next.merchantRank ?? 1) + 1) as 1 | 2 | 3 | 4 | 5;
    next.merchantRank = nextRank;
    const nextMeta = getMerchantRankMeta(nextRank);
    next.stats.charm += 2;
    next.stats.wisdom += 1;
    next.fame += 20;
    const titleLabel = nextMeta?.title || `พ่อค้าขั้น ${nextRank}`;
    if (deltas) {
      deltas.push(`เลื่อนระดับหอการค้า: ${titleLabel}`);
    }
    next.logs = prependLog(next.logs, {
      id: `log_merchant_promo_${next.ageYears}_${next.ageMonths}_${nextRank}_${Math.random().toString(36).slice(2, 6)}`,
      year: next.ageYears,
      month: next.ageMonths,
      title: `เลื่อนระดับหอการค้าสู่ «${titleLabel}»!`,
      text: `กิจการค้าขายของ ${next.characterName} เติบโตก้าวกระโดด ได้รับการรับรองเป็น "${titleLabel}" (+2 เสน่ห์, +1 ปัญญา, +20 ชื่อเสียง, รายได้ประจำและโบนัสราคาขายสูงขึ้น)`,
      rarity: nextRank >= 4 ? 'legendary' : 'rare',
      category: 'เส้นทางพ่อค้า',
      isMajor: true,
    });
  }
}

export function applyOutcome(state: GameState, outcome: EventOutcome, title: string, rarity: EventLogEntry['rarity'], category: string, isMajor: boolean): GameState {
  let next: GameState = {
    ...state,
    stats: { ...state.stats },
    inventory: state.inventory.map((e) => ({ ...e })),
    npcs: state.npcs.map((n) => ({ ...n })),
    techniques: state.techniques.map((t) => ({ ...t })),
    openedManuals: [...(state.openedManuals || [])],
    logs: [...state.logs],
  };

  const deltas: string[] = [];

  if (outcome.qiDelta && next.cultivationUnlocked) {
    const stage = CULTIVATION_STAGES[next.realmIndex];
    let adjustedQi = outcome.qiDelta;
    if (adjustedQi > 0) {
      const eventResonance = Math.pow(Math.max(1, (stage.qiRequired || 260) / 260), 0.72);
      adjustedQi = Math.min(
        Math.round(stage.qiRequired * 0.25),
        Math.round(adjustedQi * eventResonance)
      );
    }
    next.qi = Math.max(0, Math.min(stage.qiRequired * 1.5, next.qi + adjustedQi));
    deltas.push(`${adjustedQi > 0 ? '+' : ''}${Math.round(adjustedQi).toLocaleString()} ปราณ`);
  }

  const petOutcomeBonus = getSpiritPetBonuses(next);

  if (outcome.healthDelta) {
    let hDelta = outcome.healthDelta;
    if (hDelta < 0 && next.lifeFocus === 'survival') {
      hDelta = Math.min(-1, Math.round(hDelta * 0.75));
    }
    if (hDelta < 0 && petOutcomeBonus.damageReductionPct > 0) {
      hDelta = Math.min(-1, Math.round(hDelta * (1 - petOutcomeBonus.damageReductionPct / 100)));
    }
    const minSafeHp = !isMajor && hDelta < 0 && state.health >= 12 ? 5 : 0;
    next.health = Math.max(minSafeHp, Math.min(next.maxHealth, next.health + hDelta));
    deltas.push(`${hDelta > 0 ? '+' : ''}${hDelta} สุขภาพ`);
  }

  if (outcome.lifespanDelta) {
    if (next.cultivationUnlocked || outcome.lifespanDelta < 0) {
      next.maxLifespan = Math.max(next.ageYears + 1, next.maxLifespan + outcome.lifespanDelta);
    } else {
      next.maxLifespan = Math.min(100, next.maxLifespan + outcome.lifespanDelta);
    }
    if (next.lifespanRevealed) {
      deltas.push(`${outcome.lifespanDelta > 0 ? '+' : ''}${outcome.lifespanDelta} ปีอายุขัย`);
    }
  }

  if (outcome.becomeMerchant) {
    next.merchantRank = Math.max(1, next.merchantRank ?? 0) as 0 | 1 | 2 | 3 | 4 | 5;
    next.declinedOfficialExam = true;
    if (!next.cultivationUnlocked && next.officialRank === 0) {
      next.lifestyleId = 'merchant';
    }
    const mMeta = getMerchantRankMeta(next.merchantRank);
    deltas.push(`เปิดเส้นทางพ่อค้า (${mMeta?.title || 'ขั้น 1'})`);
  }

  if (outcome.merchantExpDelta && (next.merchantRank ?? 0) > 0) {
    applyMerchantExpAndPromote(next, outcome.merchantExpDelta, deltas);
  }

  if (outcome.silverDelta) {
    const merchMult = (next.merchantRank ?? 0) >= 1 ? 1.15 : 1.0;
    const petSilverMult = 1 + petOutcomeBonus.silverIncomeBonusPct / 100;
    const adjustedSilver =
      outcome.silverDelta > 0
        ? Math.max(4, Math.round(outcome.silverDelta * 0.62 * merchMult * petSilverMult))
        : outcome.silverDelta;
    next.silver = Math.max(0, next.silver + adjustedSilver);
    deltas.push(`${adjustedSilver > 0 ? '+' : ''}${adjustedSilver} ตำลึง`);
  }

  if (outcome.stonesDelta) {
    let adjustedStones = outcome.stonesDelta;
    if (adjustedStones > 0 && next.cultivationUnlocked) {
      const realmStoneMult = 1 + Math.min(2.5, Math.floor(next.realmIndex / 12) * 0.4);
      adjustedStones = Math.max(adjustedStones, Math.round(adjustedStones * realmStoneMult));
    }
    next.spiritStones = Math.max(0, next.spiritStones + adjustedStones);
    deltas.push(`${adjustedStones > 0 ? '+' : ''}${adjustedStones} หินวิญญาณ`);
  }

  if (outcome.fameDelta) {
    next.fame = Math.max(0, next.fame + outcome.fameDelta);
    deltas.push(`${outcome.fameDelta > 0 ? '+' : ''}${outcome.fameDelta} ชื่อเสียง`);
  }

  if (outcome.karmaDelta) {
    next.karma = Math.max(-999, Math.min(999, (next.karma ?? 0) + outcome.karmaDelta));
    deltas.push(`${outcome.karmaDelta > 0 ? '+' : ''}${outcome.karmaDelta} ความดี`);
    const pKindShift = Math.max(-3, Math.min(3, Math.round(outcome.karmaDelta * 0.15)));
    if (pKindShift !== 0) {
      const curr = normalizePersonality(next.personality);
      curr.kind = clampPersonalityAxis(curr.kind + pKindShift);
      next.personality = curr;
    }
  }

  if (outcome.personalityDelta) {
    const curr = normalizePersonality(next.personality);
    const pLabels: Record<keyof PersonalityStats, [string, string]> = {
      diligent: ['ขยัน', 'ขี้เกียจ'],
      kind: ['ใจดี', 'โหดร้าย'],
      ambitious: ['ทะเยอทะยาน', 'สันโดษ'],
      faithful: ['ซื่อสัตย์', 'เจ้าชู้'],
    };
    for (const [k, v] of Object.entries(outcome.personalityDelta)) {
      if (v) {
        const key = k as keyof PersonalityStats;
        curr[key] = clampPersonalityAxis(curr[key] + v);
        deltas.push(`${v > 0 ? pLabels[key][0] : pLabels[key][1]} ${v > 0 ? `+${v}` : v}`);
      }
    }
    next.personality = curr;
  }

  if (outcome.grabFocus) {
    next.grabFocus = outcome.grabFocus;
  }

  if (outcome.setLifeFocus) {
    next.lifeFocus = outcome.setLifeFocus.focus;
    next.lifeFocusStage = outcome.setLifeFocus.stage;
    if (next.ageYears < 15 && !next.cultivationUnlocked && next.officialRank === 0) {
      if (outcome.setLifeFocus.focus === 'study') next.lifestyleId = 'study';
      else if (outcome.setLifeFocus.focus === 'social') next.lifestyleId = 'social';
      else if (outcome.setLifeFocus.focus === 'body') next.lifestyleId = 'chore';
    }
  }

  if (outcome.studyScoreDelta) {
    next.studyScore = Math.max(0, (next.studyScore ?? 0) + outcome.studyScoreDelta);
    deltas.push(`+${outcome.studyScoreDelta} คะแนนความรู้`);
  }

  if (outcome.setExamTier && outcome.setExamTier > (next.examTier ?? 0)) {
    next.examTier = outcome.setExamTier;
    const tMeta = getExamTierMeta(outcome.setExamTier);
    if (tMeta) {
      deltas.push(`สอบผ่าน ${tMeta.shortName}`);
    }
  }

  if (outcome.setOfficialRank !== undefined) {
    if (next.cultivationUnlocked && !next.dualPathGranted) {
      deltas.push('ผู้ฝึกวิถีเซียนไม่สามารถเป็นขุนนางได้');
    } else {
      next.officialRank = outcome.setOfficialRank;
      if (outcome.setOfficialRank > 0) {
        if (!next.cultivationUnlocked) {
          next.lifestyleId = 'official_duty';
        }
        const minTierForRank =
          outcome.setOfficialRank <= 3 ? 3 : outcome.setOfficialRank <= 6 ? 2 : 1;
        if ((next.examTier ?? 0) < minTierForRank) {
          next.examTier = minTierForRank as OfficialExamTier;
        }
        const rMeta = getOfficialRankMeta(outcome.setOfficialRank);
        deltas.push(`รับตำแหน่ง ${rMeta?.title || `ขุนนางขั้น ${outcome.setOfficialRank}`}`);
      }
    }
  }

  if (
    outcome.officialMeritDelta &&
    next.officialRank > 0 &&
    (!next.cultivationUnlocked || next.dualPathGranted)
  ) {
    next.officialMerit = Math.max(0, (next.officialMerit ?? 0) + outcome.officialMeritDelta);
    deltas.push(`+${outcome.officialMeritDelta} ความดีชอบราชการ`);
  }

  if (outcome.inspectSpiritRoot && !next.spiritRoot.inspected) {
    const rolled = rollSpiritRootForCharacter(next.stats.luck, next.stats.wisdom);
    next.spiritRoot = rolled;
    if (rolled.hasRoot) {
      const elNames = rolled.elements.map((e) => ELEMENT_LABELS[e]).join(' · ');
      deltas.push(`พบรากปราณ ${rolled.elementCount} ธาตุ (${elNames})`);
    } else {
      deltas.push('ไร้รากปราณ (ชีวิตมนุษย์ธรรมดา)');
    }
  }

  if (outcome.revealLifespan) {
    next.lifespanRevealed = true;
    deltas.push(`หยั่งรู้อายุขัย: ${next.maxLifespan} ปี`);
  }

  if (outcome.setRedemptionStage !== undefined) {
    next.redemptionStoryStage = outcome.setRedemptionStage;
    if (outcome.setRedemptionStage === 1) {
      deltas.push('ปลุกจิตสำนึกธรรมะ (บทที่ 1/3)');
    } else if (outcome.setRedemptionStage === 2) {
      deltas.push('ชำระชีพจรมารสำเร็จ (บทที่ 2/3)');
    } else if (outcome.setRedemptionStage === 3) {
      deltas.push('บรรลุบทสรุปเส้นทางชำระจิตมาร (3/3)');
    }
  }

  if (outcome.setPath) {
    if (next.cultivationUnlocked) {
      const wasDemonic =
        next.cultivationPath === 'demonic' || next.lifestyleId === 'demonic_cultivation';
      next.cultivationPath = outcome.setPath;
      if (outcome.setPath === 'demonic') {
        next.karma = Math.min(next.karma ?? 0, -10);
        if (!next.dualPathGranted) {
          next.officialRank = 0;
          next.officialMerit = 0;
        }
      } else if (outcome.setPath === 'orthodox') {
        if (next.lifestyleId === 'demonic_cultivation') {
          next.lifestyleId = 'meditate';
        }
        if (next.lifeFocus === 'demonic') {
          next.lifeFocus = 'cultivation';
        }
        next.karma = Math.max(next.karma ?? 0, 25);
        const currentSect = getSectById(next.sectMembership?.sectId);
        if (currentSect?.alignment === 'demonic') {
          next.sectMembership = null;
          deltas.push(`ตัดขาดจาก${currentSect.name}`);
        }
        if (wasDemonic) {
          deltas.push('หวนคืนสู่วิถีธรรมะโดยสมบูรณ์');
        }
      }
    }
  }

  if (outcome.statsDelta) {
    const labelMap: Record<StatKey, string> = {
      body: 'กายา',
      wisdom: 'ปัญญา',
      mind: 'จิตใจ',
      charm: 'เสน่ห์',
      luck: 'โชคลาภ',
    };
    for (const [k, v] of Object.entries(outcome.statsDelta)) {
      if (v) {
        const key = k as StatKey;
        next.stats[key] = Math.max(1, next.stats[key] + v);
        deltas.push(`${v > 0 ? '+' : ''}${v} ${labelMap[key]}`);
      }
    }
  }

  if (outcome.addItemIds) {
    for (const itemId of outcome.addItemIds) {
      addItemToList(next.inventory, itemId, 1);
      const item = getItemById(itemId);
      if (item) deltas.push(`ได้รับ ${item.name}`);
    }
  }

  if (outcome.removeItemIds) {
    for (const itemId of outcome.removeItemIds) {
      removeItemFromList(next.inventory, itemId, 1);
    }
  }

  if (outcome.npcId && outcome.affinityDelta) {
    const npc = next.npcs.find((n) => n.id === outcome.npcId);
    if (npc) {
      npc.met = true;
      npc.affinity = Math.max(-100, Math.min(100, npc.affinity + outcome.affinityDelta));
      npc.lastInteractedYear = next.ageYears;
      deltas.push(`${npc.name} ${outcome.affinityDelta > 0 ? '+' : ''}${outcome.affinityDelta} สัมพันธ์`);
    }
  }

  if (outcome.unlockTechniqueId) {
    const already = next.techniques.find((t) => t.id === outcome.unlockTechniqueId);
    const tech = getTechniqueById(outcome.unlockTechniqueId);
    if (!already && tech) {
      next.techniques.push({ id: tech.id, level: 1, exp: 0 });
      deltas.push(`เรียนรู้ ${tech.name}`);
    } else if (already && tech) {
      already.exp += 40;
      deltas.push(`+${tech.name} (ชำนาญขึ้น)`);
    }
  }

  if (outcome.setTitle) {
    next.title = outcome.setTitle;
    deltas.push(`ฉายาใหม่: ${outcome.setTitle}`);
  }

  if (outcome.moveLocation) {
    next.locationId = outcome.moveLocation;
    next.activeSceneOverride = null;
  }

  if (
    next.royalSuccession?.isRoyal &&
    (outcome.courtSupportDelta ||
      outcome.siblingAffinityDelta ||
      outcome.weakenRivalPower ||
      outcome.fatherPowerDelta ||
      outcome.generalLoyaltyDelta)
  ) {
    const royal: RoyalSuccessionState = {
      ...next.royalSuccession,
      siblings: next.royalSuccession.siblings.map((s) => ({ ...s })),
    };

    if (outcome.courtSupportDelta) {
      const prevSupport = royal.courtSupport;
      royal.courtSupport = Math.max(0, Math.min(100, prevSupport + outcome.courtSupportDelta));
      const actualDelta = royal.courtSupport - prevSupport;
      if (actualDelta !== 0) {
        deltas.push(`${actualDelta > 0 ? '+' : ''}${actualDelta}% เสียงขุนนาง`);
      }
    }

    if (outcome.siblingAffinityDelta) {
      const targetSib =
        royal.siblings.find((s) => s.status === 'rival') ||
        royal.siblings.find((s) => s.status === 'allied');
      if (targetSib) {
        const wasRival = targetSib.status === 'rival';
        targetSib.affinity = Math.max(-100, Math.min(100, targetSib.affinity + outcome.siblingAffinityDelta));
        if (wasRival && targetSib.affinity >= 45) {
          targetSib.status = 'allied';
          deltas.push(`${targetSib.roleLabel} ${targetSib.name} ยอมเป็นพันธมิตร!`);
        } else {
          deltas.push(
            `${targetSib.roleLabel} ${targetSib.name} ${outcome.siblingAffinityDelta > 0 ? '+' : ''}${outcome.siblingAffinityDelta} สัมพันธ์`
          );
        }
      }
    }

    if (outcome.weakenRivalPower && outcome.weakenRivalPower > 0) {
      const rivalPool = royal.siblings
        .filter((s) => s.status === 'rival')
        .sort((a, b) => b.power - a.power);
      const topRival = rivalPool[0];
      if (topRival) {
        const prevPower = topRival.power;
        topRival.power = Math.max(60, topRival.power - outcome.weakenRivalPower);
        const lost = prevPower - topRival.power;
        if (lost > 0) {
          deltas.push(`ลดพลัง ${topRival.roleLabel} ${topRival.name} -${lost}`);
        }
      }
    }

    if (
      outcome.fatherPowerDelta &&
      (royal.fatherStatus === 'reigning' || royal.fatherStatus === 'ill')
    ) {
      const prevFather = royal.fatherPower;
      royal.fatherPower = Math.max(80, royal.fatherPower + outcome.fatherPowerDelta);
      const fDelta = royal.fatherPower - prevFather;
      if (fDelta !== 0) {
        deltas.push(`บารมีจักรพรรดิองค์ก่อน ${fDelta > 0 ? '+' : ''}${fDelta}`);
      }
    }

    if (outcome.generalLoyaltyDelta) {
      const prevLoyalty = royal.generalLoyalty ?? 72;
      royal.generalLoyalty = Math.max(0, Math.min(100, prevLoyalty + outcome.generalLoyaltyDelta));
      const lDelta = royal.generalLoyalty - prevLoyalty;
      if (lDelta !== 0) {
        deltas.push(`${lDelta > 0 ? '+' : ''}${lDelta}% ความภักดีแม่ทัพ`);
      }
    }

    next.royalSuccession = royal;
  }

  let finalLogText = outcome.logText;
  if (outcome.inspectSpiritRoot) {
    if (next.spiritRoot.hasRoot) {
      const elNames = next.spiritRoot.elements.map((e) => ELEMENT_LABELS[e]).join(', ');
      finalLogText = `ศิลาตรวจสอบรากปราณส่องแสงเจิดจ้า! ท่านตรวจพบ "${next.spiritRoot.tierLabel}" [ธาตุ: ${elNames}]! แต่ยังไม่สามารถเดินปราณได้ทันที ต้องออกสำรวจ/ล่าสมบัติเพื่อตามหาและเปิดผนึก "คัมภีร์ฝึกตนลึกลับ" เสียก่อน!`;
    } else {
      finalLogText =
        'ศิลาตรวจสอบรากปราณยังคงสงบนิ่งไร้ประกายแสง... ท่านไม่มีรากปราณในกาย ไม่สามารถฝึกปราณเป็นเซียนได้ แต่วิถีชีวิตชาวบ้าน พ่อค้า ปัญญาชน และขุนนางแห่งราชสำนักยังรอคอยท่านอยู่!';
    }
  }

  const logEntry: EventLogEntry = {
    id: `log_${next.ageYears}_${next.ageMonths}_${Math.random().toString(36).slice(2, 7)}`,
    year: next.ageYears,
    month: next.ageMonths,
    title,
    text: finalLogText,
    rarity,
    category,
    isMajor,
    deltaSummary: deltas.length > 0 ? deltas : undefined,
  };

  next.logs = prependLog(next.logs, logEntry);
  next.totalEventsExperienced += 1;

  if (outcome.startTravel) {
    next = startTravelToLocation(next, outcome.startTravel.locationId, {
      purpose: outcome.startTravel.purpose,
      sceneType: outcome.startTravel.sceneType,
      sceneOverride: outcome.startTravel.sceneOverride ?? null,
      arrivalEventId: outcome.startTravel.arrivalEventId,
      startAuctionOnArrival: outcome.startTravel.startAuctionOnArrival,
      forceEvenIfSameLocation: Boolean(outcome.startTravel.startAuctionOnArrival),
    });
  }

  if (next.health <= 0) {
    if (!tryPhoenixNirvanaRevive(next, 'บาดเจ็บสาหัส')) {
      next.phase = 'ENDED';
      next.qi = 0;
      next.lifespanRevealed = true;
      next.deathReason = 'บาดเจ็บสาหัสจนชีพจรแตกดับ';
    }
  }

  return syncUnlockedTitles(next);
}

function pickWeightedEvent(
  state: GameState,
  mode: 'choice' | 'auto'
): GameEventDefinition | null {
  const isDemonicActive =
    state.cultivationUnlocked &&
    (state.cultivationPath === 'demonic' || state.lifestyleId === 'demonic_cultivation');
  const isOrthodoxActive = state.cultivationUnlocked && !isDemonicActive;
  const hasFireDemonic = isDemonicActive && hasFireElement(state);
  const canDiscoverManualAsRootedMortal =
    !state.cultivationUnlocked &&
    Boolean(state.spiritRoot?.inspected && state.spiritRoot?.hasRoot) &&
    !state.hasCultivationManual &&
    (state.officialRank === 0 || Boolean(state.dualPathGranted));

  const candidates = GAME_EVENTS.filter((evt) => {
    if (evt.weight <= 0) return false;
    const isChoice = Boolean(evt.choices && evt.choices.length > 0);
    if (mode === 'choice' && !isChoice) return false;
    if (mode === 'auto' && isChoice) return false;
    if (evt.onceOnly && state.triggeredOnceEvents.includes(evt.id)) return false;
    if (evt.minAgeYears !== undefined && state.ageYears < evt.minAgeYears) return false;
    if (evt.maxAgeYears !== undefined && state.ageYears > evt.maxAgeYears) return false;

    // 1. Villagers / Officials (Non-Cultivators): strictly block immortal & demonic events
    if (!state.cultivationUnlocked) {
      if (evt.requiresCultivator) return false;
      if (evt.isDemonic || evt.isFireDemonicHunt) return false;
      if (evt.isTreasureManualEvent && !canDiscoverManualAsRootedMortal) return false;
    }

    // 2. Orthodox Cultivators: strictly NO demonic events
    if (isOrthodoxActive && (evt.isDemonic || evt.isFireDemonicHunt)) {
      return false;
    }

    if (evt.requiresOfficial && (state.officialRank <= 0 || (state.cultivationUnlocked && !state.dualPathGranted))) return false;
    if (evt.requiresMerchant && (state.merchantRank ?? 0) <= 0) return false;
    if (evt.maxOfficialRank !== undefined) {
      if (
        state.officialRank <= 0 ||
        state.officialRank > evt.maxOfficialRank ||
        (state.cultivationUnlocked && !state.dualPathGranted)
      ) {
        return false;
      }
    }
    if (evt.requireRoyal && !state.royalSuccession?.isRoyal) return false;
    if (evt.requireRoyalStage) {
      if (!state.royalSuccession?.isRoyal) return false;
      const isMonarch =
        state.royalSuccession.royalRole === 'emperor' ||
        state.royalSuccession.royalRole === 'empress';
      if (evt.requireRoyalStage === 'heir' && isMonarch) return false;
      if (evt.requireRoyalStage === 'monarch' && !isMonarch) return false;
    }
    if (evt.isFireDemonicHunt && !hasFireDemonic) return false;
    if (evt.minRealmIndex !== undefined && (!state.cultivationUnlocked || state.realmIndex < evt.minRealmIndex)) {
      return false;
    }
    if (evt.maxRealmIndex !== undefined && state.realmIndex > evt.maxRealmIndex) return false;
    if (evt.allowedLocations && !evt.allowedLocations.includes(state.locationId)) return false;
    if (evt.condition && !evt.condition(state)) return false;
    return true;
  });

  if (candidates.length === 0) return null;

  const effStats = getEffectiveStats(state);

  const weighted = candidates.map((evt) => {
    let w = evt.weight;
    if (evt.allowedLocations?.includes(state.locationId)) {
      w *= 1.85;
    }
    if (evt.preferredLifestyles?.includes(state.lifestyleId)) w *= 1.9;
    if (
      evt.sceneVisual === 'meadow' &&
      (state.lifestyleId === 'chore' || state.lifestyleId === 'social' || state.lifestyleId === 'hunt')
    ) {
      w *= 1.45;
    }
    if (evt.isTreasureManualEvent && canDiscoverManualAsRootedMortal) {
      w *= 4.5;
    }
    if (evt.id.startsWith('evt_demonic_redemption_') && isDemonicActive) {
      w *= 2.4;
    }
    if (evt.isFireDemonicHunt && hasFireDemonic) {
      w *= 4.2;
    } else if (evt.isDemonic && isDemonicActive) {
      w *= state.lifestyleId === 'demonic_cultivation' ? 4.5 : 3.2;
    }
    // 3. Demonic Cultivators: orthodox events barely ever appear (~1% relative weight)
    if (isDemonicActive && evt.isOrthodox) {
      w *= 0.015;
    }
    if (evt.requiresOfficial && state.officialRank > 0) {
      w *= 2.4;
    }
    if (evt.requiresMerchant && (state.merchantRank ?? 0) >= 1) {
      w *= 2.2;
    }
    if (
      evt.sceneVisual === 'auction' &&
      ((state.merchantRank ?? 0) >= 1 || state.lifestyleId === 'merchant')
    ) {
      w *= 1.7;
    }
    if (evt.maxOfficialRank !== undefined && state.officialRank > 0 && state.officialRank <= evt.maxOfficialRank) {
      w *= 2.8;
    }
    if (evt.requireRoyal && state.royalSuccession?.isRoyal) {
      w *= 1.65;
    }
    if (evt.rarity === 'rare' || evt.rarity === 'legendary') {
      w *= 1 + effStats.luck * 0.015;
    }

    // Way of Xian Life Focus event frequency bias
    const focus = state.lifeFocus;
    if (focus === 'survival') {
      if (evt.isDemonic || evt.id === 'evt_child_fierce_dog' || evt.category.includes('อันตราย') || evt.category.includes('ดวล')) {
        w *= 0.55;
      }
    } else if (focus === 'study') {
      if (evt.preferredLifestyles?.includes('study') || evt.id === 'evt_teen_immortal_tales') w *= 1.45;
    } else if (focus === 'adventure') {
      if (evt.rarity === 'rare' || evt.rarity === 'legendary' || evt.sceneVisual === 'meadow' || evt.sceneVisual === 'ruins') {
        w *= 1.35;
      }
    } else if (focus === 'wealth') {
      if (evt.category.includes('ค้าขาย') || evt.sceneVisual === 'auction') w *= 1.4;
    } else if (focus === 'social' || focus === 'family') {
      if (evt.category.includes('ผู้คน') || evt.category.includes('ความสัมพันธ์') || evt.id === 'evt_child_play_marbles') {
        w *= 1.45;
      }
    } else if (focus === 'virtue') {
      if (evt.isDemonic) w *= 0.4;
      if (evt.isOrthodox || evt.category.includes('ช่วยเหลือ')) w *= 1.35;
    }

    return { evt, w };
  });

  const total = weighted.reduce((acc, item) => acc + item.w, 0);
  let roll = Math.random() * total;
  for (const item of weighted) {
    roll -= item.w;
    if (roll <= 0) return item.evt;
  }
  return weighted[0].evt;
}

function triggerMandatoryMilestone(
  state: GameState,
  eventId: string
): { nextState: GameState; triggered: boolean } {
  const evt = GAME_EVENTS.find((e) => e.id === eventId);
  if (!evt || !evt.choices || evt.choices.length === 0) {
    return { nextState: state, triggered: false };
  }
  const triggeredOnceEvents = state.triggeredOnceEvents.includes(evt.id)
    ? state.triggeredOnceEvents
    : [...state.triggeredOnceEvents, evt.id];

  return {
    triggered: true,
    nextState: {
      ...state,
      triggeredOnceEvents,
      monthsSinceChoiceEvent: 0,
      pendingEvent: {
        eventId: evt.id,
        title: evt.title,
        category: evt.category,
        rarity: evt.rarity,
        description: evt.description,
        sceneVisual: evt.sceneVisual,
        year: state.ageYears,
        month: state.ageMonths,
        choices: evt.choices,
      },
    },
  };
}

export function advanceOneMonth(state: GameState): {
  nextState: GameState;
  triggeredChoice: boolean;
  triggeredRare: boolean;
} {
  if (state.phase !== 'PLAYING' || state.pendingEvent) {
    return { nextState: state, triggeredChoice: false, triggeredRare: false };
  }

  let next: GameState = {
    ...state,
    stats: { ...state.stats },
    inventory: state.inventory.map((e) => ({ ...e })),
    npcs: state.npcs.map((n) => ({ ...n })),
    heirs: (state.heirs || []).map((h) => ({ ...h })),
    techniques: state.techniques.map((t) => ({ ...t })),
    openedManuals: [...(state.openedManuals || [])],
    logs: [...state.logs],
    triggeredOnceEvents: [...state.triggeredOnceEvents],
  };

  // Enforce strict mutual exclusion safety unless admin granted dual path
  if (!next.dualPathGranted && next.cultivationUnlocked && next.officialRank > 0) {
    next.officialRank = 0;
    next.officialMerit = 0;
  }

  // Advance calendar
  next.ageMonths += 1;
  let birthdayReached = false;
  if (next.ageMonths > 12) {
    next.ageMonths = 1;
    next.ageYears += 1;
    birthdayReached = true;
    next.lastEncounterYear = next.ageYears;
    next.encountersThisYear = 0;
    for (const npc of next.npcs) {
      if (typeof npc.age === 'number') {
        npc.age += 1;
      }
    }
    if (next.heirs) {
      for (const heir of next.heirs) {
        heir.ageYears += 1;
      }
    }
    // Yearly reset for Official Court Cases & Imperial Annual Review
    if (next.officialRank > 0 && (!next.cultivationUnlocked || next.dualPathGranted)) {
      next.courtCasesUsedYear = 0;
      next.courtCasesLastYear = next.ageYears;
      const rankNum = next.officialRank as Exclude<OfficialRankLevel, 0>;
      const eligibleCases = IMPERIAL_COURT_CASES.filter(
        (c) => rankNum <= c.minRank && rankNum >= c.maxRank
      );
      if (eligibleCases.length > 0 && !next.activeCourtCaseId) {
        next.activeCourtCaseId = eligibleCases[Math.floor(Math.random() * eligibleCases.length)].id;
      }

      const favor = next.imperialFavor ?? 50;
      const approval = next.courtApproval ?? 55;
      const integrity = next.courtIntegrity ?? 20;
      if (favor >= 78 && approval >= 70) {
        const yearBonusSilver = Math.round((10 - next.officialRank) * 16 + 25);
        const yearBonusMerit = 24;
        next.silver += yearBonusSilver;
        next.officialMerit = (next.officialMerit ?? 0) + yearBonusMerit;
        next.fame += 12;
        next.logs = prependLog(next.logs, {
          id: `log_court_commend_${next.ageYears}`,
          year: next.ageYears,
          month: next.ageMonths,
          title: 'การประเมินราชการดีเด่นประจำปี!',
          text: `ผลงานและศรัทธาจากราษฎรเป็นที่ประจักษ์ ราชสำนักมีพระราชโองการชมเชย (+${yearBonusSilver} ตำลึง, +${yearBonusMerit} ผลงานราชการ, +12 ชื่อเสียง)`,
          rarity: 'rare',
          category: 'ราชสำนัก',
          isMajor: true,
        });
      } else if (
        favor <= 16 ||
        (integrity <= -60 && Math.random() < (next.officialBranch === 'censor' ? 0.18 : 0.34))
      ) {
        if (next.officialRank < 9) {
          const demotedRank = (next.officialRank + 1) as OfficialRankLevel;
          next.officialRank = demotedRank;
          next.imperialFavor = Math.max(25, favor + 12);
          next.logs = prependLog(next.logs, {
            id: `log_court_demote_${next.ageYears}`,
            year: next.ageYears,
            month: next.ageMonths,
            title: `ถูกกรมตรวจการถวายฎีกาฟ้องร้อง: ลดขั้นเป็นขั้น ${demotedRank}`,
            text: `ความโปรดปรานหรือความซื่อสัตย์ตกต่ำเกินขีดอันตราย ราชสำนักจึงสั่งลดตำแหน่งลงเป็นขุนนางขั้น ${demotedRank}!`,
            rarity: 'rare',
            category: 'ราชสำนัก',
            isMajor: true,
          });
        } else if (favor <= 8) {
          next.officialRank = 0;
          next.officialMerit = 0;
          next.activeCourtCaseId = null;
          if (!next.cultivationUnlocked) next.lifestyleId = 'social';
          next.logs = prependLog(next.logs, {
            id: `log_court_dismiss_${next.ageYears}`,
            year: next.ageYears,
            month: next.ageMonths,
            title: 'ถูกปลดออกจากราชการขุนนาง!',
            text: `ข้อหาทุจริตและความไม่โปรดปรานสะสมทำให้ท่านถูกปลดออกจากราชการขั้น 9 กลับเป็นสามัญชน`,
            rarity: 'legendary',
            category: 'ราชสำนัก',
            isMajor: true,
          });
        }
      }
    }
  }

  // Royal Succession Monthly/Yearly Dynamics
  if (next.royalSuccession?.isRoyal) {
    const royal: RoyalSuccessionState = {
      ...next.royalSuccession,
      siblings: next.royalSuccession.siblings.map((s) => ({ ...s })),
    };
    if (royal.usurpCooldownMonths > 0) {
      royal.usurpCooldownMonths = Math.max(0, royal.usurpCooldownMonths - 1);
    }
    if (birthdayReached) {
      if (royal.fatherStatus !== 'deceased') {
        royal.fatherAge += 1;
      }
      for (const sib of royal.siblings) {
        sib.ageYears += 1;
        if (sib.status === 'rival' && sib.ageYears >= 10) {
          sib.power = Math.min(680, sib.power + 6 + Math.floor(Math.random() * 7));
        }
      }
      const isMonarch = royal.royalRole === 'emperor' || royal.royalRole === 'empress';
      if (isMonarch) {
        royal.reignYears = (royal.reignYears ?? 0) + 1;
        royal.peerageId =
          next.cultivationUnlocked && next.realmIndex >= 27
            ? 'immortal_sovereign'
            : 'monarch';
        const passiveTax = Math.round(
          120 + (royal.peopleProsperity ?? 65) * 3.5 + (royal.nationalStability ?? 70) * 2.5
        );
        royal.treasurySilver = (royal.treasurySilver ?? 1200) + passiveTax;
        if ((royal.peopleProsperity ?? 68) >= 75 && (royal.nationalStability ?? 72) >= 75) {
          royal.mandateOfHeaven = Math.min(100, (royal.mandateOfHeaven ?? 70) + 2);
        } else if ((royal.peopleProsperity ?? 68) <= 35) {
          royal.nationalStability = Math.max(0, (royal.nationalStability ?? 72) - 4);
          royal.mandateOfHeaven = Math.max(0, (royal.mandateOfHeaven ?? 70) - 3);
        }
      }
      if (
        royal.fatherStatus === 'reigning' &&
        royal.fatherAge >= 58 &&
        Math.random() < Math.min(0.45, (royal.fatherAge - 56) * 0.1)
      ) {
        royal.fatherStatus = 'ill';
        royal.fatherPower = Math.max(150, Math.round(royal.fatherPower * 0.65));
        next.logs = prependLog(next.logs, {
          id: `log_royal_father_ill_${next.ageYears}`,
          year: next.ageYears,
          month: next.ageMonths,
          title: 'เสด็จพ่อประชวรหนัก ณ ตำหนักมังกร',
          text: `${royal.fatherName} ทรงพระประชวรเรื้อรัง ขุนนางและเหล่าพี่น้องเริ่มเคลื่อนไหวช่วงชิงราชบัลลังก์แล้ว`,
          rarity: 'rare',
          category: 'ราชสำนัก',
          isMajor: true,
        });
      } else if (
        royal.fatherStatus === 'ill' &&
        (royal.fatherAge >= 74 || (royal.fatherAge >= 65 && Math.random() < 0.25))
      ) {
        royal.fatherStatus = 'deceased';
        royal.fatherPower = 0;
        next.logs = prependLog(next.logs, {
          id: `log_royal_father_pass_${next.ageYears}`,
          year: next.ageYears,
          month: next.ageMonths,
          title: 'เสด็จพ่อเสด็จสวรรคต! ราชบัลลังก์ว่างลง',
          text: `${royal.fatherName} เสด็จสวรรคตในวัย ${royal.fatherAge} พรรษา ศึกชิงบัลลังก์ระหว่างเหล่าองค์ชายและองค์หญิงเปิดฉากอย่างเต็มตัว`,
          rarity: 'legendary',
          category: 'ศึกสายเลือด',
          isMajor: true,
        });
      }
    }
    const isMonarch = royal.royalRole === 'emperor' || royal.royalRole === 'empress';
    if (isMonarch) {
      if ((royal.betrayalCooldownMonths ?? 0) > 0) {
        royal.betrayalCooldownMonths = Math.max(0, (royal.betrayalCooldownMonths ?? 0) - 1);
      }
      if (birthdayReached) {
        royal.generalPower = Math.min(620, (royal.generalPower ?? 280) + 4 + Math.floor(Math.random() * 5));
      }

      const currentLoyalty = royal.generalLoyalty ?? 72;
      const driftRoll = Math.random();
      let loyaltyDrop = 0;
      if (royal.courtSupport < 45 || (next.karma ?? 0) <= -80) {
        if (driftRoll < 0.55) loyaltyDrop = Math.random() < 0.4 ? 2 : 1;
      } else if (royal.courtSupport < 75) {
        if (driftRoll < 0.24) loyaltyDrop = 1;
      } else if (driftRoll < 0.08) {
        loyaltyDrop = 1;
      }
      royal.generalLoyalty = Math.max(0, currentLoyalty - loyaltyDrop);

      const metrics = getGeneralBetrayalMetrics({ ...next, royalSuccession: royal });
      if (
        (royal.betrayalCooldownMonths ?? 0) <= 0 &&
        metrics.monthlyBetrayalChancePct > 0 &&
        Math.random() * 100 < metrics.monthlyBetrayalChancePct
      ) {
        const oldGeneralName = royal.generalName || ROYAL_GENERAL_NAMES[0];
        const usurpWon = Math.random() * 100 < metrics.usurpWinChancePct;
        if (usurpWon) {
          next.royalSuccession = royal;
          next.health = 0;
          next.phase = 'ENDED';
          next.lifespanRevealed = true;
          next.deathReason = `${oldGeneralName} ก่อกบฏทรยศและชิงราชบัลลังก์สำเร็จ ท่านสิ้นพระชนม์ทันทีในวัย ${next.ageYears} ปี`;
          next.logs = prependLog(next.logs, {
            id: `log_general_usurp_win_${next.ageYears}_${next.ageMonths}`,
            year: next.ageYears,
            month: next.ageMonths,
            title: `${oldGeneralName} ทรยศชิงบัลลังก์สำเร็จ!`,
            text: `ความภักดีของ ${oldGeneralName} ลดต่ำเหลือ ${metrics.loyalty}% จึงนำทัพหลวงก่อกบฏปิดล้อมพระราชวังและชิงบัลลังก์ได้สำเร็จ พระองค์สิ้นพระชนม์ทันที ณ ท้องพระโรง!`,
            rarity: 'legendary',
            category: 'กบฏชิงบัลลังก์',
            isMajor: true,
          });
          return { nextState: syncUnlockedTitles(next), triggeredChoice: false, triggeredRare: true };
        }

        const nextGeneralName = pickDifferentGeneralName(oldGeneralName);
        royal.generalName = nextGeneralName;
        royal.generalLoyalty = 68;
        royal.generalPower = 240 + Math.floor(Math.random() * 45);
        royal.betrayalCooldownMonths = 12;
        next.health = Math.max(10, next.health - 14);
        next.fame += 32;
        next.logs = prependLog(next.logs, {
          id: `log_general_usurp_fail_${next.ageYears}_${next.ageMonths}`,
          year: next.ageYears,
          month: next.ageMonths,
          title: `ปราบกบฏ ${oldGeneralName} ได้ทันท่วงที!`,
          text: `${oldGeneralName} (ความภักดี ${metrics.loyalty}%) ทรยศยกกำลังหวังชิงบัลลังก์! แต่พระองค์และองครักษ์หลวงสกัดกั้นไว้ได้ทัน ทรงประหารกบฏและแต่งตั้ง "${nextGeneralName}" ขึ้นมาคุมทัพแทน (-14 สุขภาพ, +32 ชื่อเสียง)`,
          rarity: 'legendary',
          category: 'กบฏชิงบัลลังก์',
          isMajor: true,
        });
      }
    }

    // Way of Xian Royal Court Monthly Loop (Cooldowns, Stipend, Influence, Activities)
    if (royal.commandCooldowns) {
      const nextCds: Partial<Record<RoyalCommandId, number>> = {};
      for (const [k, v] of Object.entries(royal.commandCooldowns)) {
        if (typeof v === 'number' && v > 1) {
          nextCds[k as RoyalCommandId] = v - 1;
        }
      }
      royal.commandCooldowns = nextCds;
    }

    const rankMeta = getRoyalRankMeta(royal.royalRankTier);
    if (birthdayReached && !isMonarch) {
      next.silver += rankMeta.annualStipend;
    }
    if (birthdayReached && isMonarch) {
      royal.imperialPetitionsUsedYear = 0;
      royal.imperialPetitionsLastYear = next.ageYears;
      const tributaries = Math.max(0, royal.tributaryCount ?? 0);
      if (tributaries > 0) {
        royal.treasurySilver = (royal.treasurySilver ?? 1000) + tributaries * 95;
      }
    }

    if (isMonarch && (royal.courtLifeEnabled ?? true)) {
      const rawMode = royal.monthlyActivity || 'auto';
      let empPicked: RoyalMonthlyActivityId =
        rawMode === 'auto' || !EMPEROR_ACTIVITY_IDS.has(rawMode)
          ? 'imperial_court_review'
          : rawMode;
      if (rawMode === 'auto') {
        const r = Math.random() * 100;
        if (r < 28) empPicked = 'imperial_court_review';
        else if (r < 48) empPicked = 'inspect_provinces';
        else if (r < 64) empPicked = 'military_inspection';
        else if (r < 80) empPicked = 'treasury_audit';
        else if (r < 90) empPicked = 'secret_spy_network';
        else empPicked = 'harem_lineage';
      }

      const inImperialPalace =
        next.locationId === 'imperial_palace' ||
        next.locationId === 'royal_bedchamber' ||
        next.locationId === 'golden_capital';

      if (empPicked === 'imperial_court_review') {
        if (Math.random() < (inImperialPalace ? 0.65 : 0.35)) {
          royal.nationalStability = Math.min(100, (royal.nationalStability ?? 70) + 1);
        }
        if (Math.random() < 0.45) {
          royal.mandateOfHeaven = Math.min(100, (royal.mandateOfHeaven ?? 75) + 1);
        }
        royal.treasurySilver = (royal.treasurySilver ?? 1000) + (inImperialPalace ? 28 : 14);
      } else if (empPicked === 'inspect_provinces') {
        if (Math.random() < 0.65) {
          royal.peopleProsperity = Math.min(100, (royal.peopleProsperity ?? 68) + 1);
        }
        if (Math.random() < 0.45) {
          royal.mandateOfHeaven = Math.min(100, (royal.mandateOfHeaven ?? 75) + 1);
        }
        next.fame += 2;
      } else if (empPicked === 'military_inspection') {
        if (Math.random() < 0.65) {
          royal.militaryPower = Math.min(100, (royal.militaryPower ?? 70) + 1);
        }
        if (Math.random() < 0.45) {
          royal.generalLoyalty = Math.min(100, (royal.generalLoyalty ?? 75) + 1);
        }
      } else if (empPicked === 'treasury_audit') {
        const auditIncome = 55 + Math.floor((royal.peopleProsperity ?? 65) * 0.45);
        royal.treasurySilver = (royal.treasurySilver ?? 1000) + auditIncome;
        if (Math.random() < 0.18) {
          next.stats.wisdom += 1;
        }
      } else if (empPicked === 'secret_spy_network') {
        if (Math.random() < 0.4) {
          royal.intelStacks = Math.min(5, (royal.intelStacks ?? 0) + 1);
        }
        if (Math.random() < 0.45) {
          royal.nationalStability = Math.min(100, (royal.nationalStability ?? 70) + 1);
        }
      } else if (empPicked === 'harem_lineage') {
        if (royal.courtMembers && royal.courtMembers.length > 0 && Math.random() < 0.55) {
          const idx = Math.floor(Math.random() * Math.min(2, royal.courtMembers.length));
          royal.courtMembers = royal.courtMembers.map((m, i) =>
            i === idx ? { ...m, affinity: Math.min(100, m.affinity + 2) } : m
          );
        }
        if (Math.random() < 0.35) {
          royal.nationalStability = Math.min(100, (royal.nationalStability ?? 70) + 1);
        }
      }

      // Faction balance drag: over-powerful hostile factions undermine stability unless curbed or rewarded
      const hostilePowerFaction = (royal.factions || []).find(
        (f) => f.power >= 5 && f.affinity <= 15
      );
      if (hostilePowerFaction && Math.random() < 0.25) {
        royal.nationalStability = Math.max(10, (royal.nationalStability ?? 70) - 1);
      }
    }

    if (!isMonarch && (royal.courtLifeEnabled ?? true)) {
      const favor = royal.royalFavor ?? 25;
      const favorMult = 1 + favor * 0.006;
      const mode = royal.monthlyActivity || 'auto';
      let picked: Exclude<RoyalMonthlyActivityId, 'auto'> =
        mode === 'auto' || EMPEROR_ACTIVITY_IDS.has(mode) ? 'befriend' : mode;
      if (mode === 'auto') {
        const r = Math.random() * 99;
        if (r < 22) picked = 'audience';
        else if (r < 55) picked = 'befriend';
        else if (r < 66) picked = 'gifts';
        else if (r < 77) picked = 'scheme';
        else picked = 'study';
      }

      const inPalace =
        next.locationId === 'royal_bedchamber' || next.locationId === 'golden_capital';
      let infGain = 0;
      let favorDelta = 0;

      if (picked === 'audience') {
        if (inPalace) {
          infGain = 1.6 * favorMult;
          if (Math.random() < 0.65) favorDelta = 1;
        } else {
          infGain = 0.7 * favorMult;
        }
      } else if (picked === 'befriend') {
        infGain = 1.3 * favorMult;
        if (Math.random() < 0.35) {
          royal.courtSupport = Math.min(100, royal.courtSupport + 1);
        }
        if (royal.factions && royal.factions.length > 0 && Math.random() < 0.4) {
          const idx = Math.floor(Math.random() * royal.factions.length);
          royal.factions = royal.factions.map((f, i) =>
            i === idx ? { ...f, affinity: Math.min(100, f.affinity + 2) } : f
          );
        }
      } else if (picked === 'gifts') {
        if (next.silver >= 2) {
          next.silver -= 2;
          infGain = 2.3 * favorMult;
          if (Math.random() < 0.5) favorDelta = 1;
        } else {
          infGain = 0.8 * favorMult;
        }
      } else if (picked === 'scheme') {
        infGain = 3.2 * favorMult;
        if (Math.random() < 0.16) {
          favorDelta = -4;
          next.logs = prependLog(next.logs, {
            id: `log_royal_scheme_caught_${next.ageYears}_${next.ageMonths}_${Date.now().toString(36)}_${++logIdCounter}`,
            year: next.ageYears,
            month: next.ageMonths,
            title: 'แผนในวังรั่วไหล!',
            text: 'ขันทีเฝ้าตำหนักจับพิรุธแผนการของท่านได้ ความโปรดปรานลดลง -4',
            rarity: 'uncommon',
            category: 'ราชสำนัก',
            isMajor: false,
            deltaSummary: ['-4 ความโปรดปราน'],
          });
        }
      } else if (picked === 'study') {
        infGain = 0.9 * favorMult;
        if (Math.random() < 0.22) {
          next.stats.wisdom += 1;
        }
      } else if (picked === 'craft') {
        infGain = 0.7 * favorMult;
        royal.handicraftPoints = (royal.handicraftPoints ?? 0) + 2;
      }

      const backingFaction = (royal.factions || []).find(
        (f) => f.id === (royal.backingFactionId || 'consort_clan')
      );
      const influenceFloor = backingFaction ? backingFaction.power * 6 : 12;
      const nextFav = Math.max(0, Math.min(100, favor + favorDelta));
      const rawInf = (royal.royalInfluence ?? 10) + infGain;
      const clampedInf = Math.min(
        rankMeta.influenceCap,
        Math.max(Math.min(rankMeta.influenceCap, influenceFloor), Math.round(rawInf * 10) / 10)
      );
      royal.royalFavor = nextFav;
      royal.royalInfluence = Math.floor(clampedInf);
    }

    next.royalSuccession = royal;
  }

  // Sect Monthly Stipend & Yearly Reset
  if (next.sectMembership) {
    const sectRank = getSectRankMeta(next.sectMembership.rankId);
    const updatedSect: SectMembershipState = { ...next.sectMembership };
    if (birthdayReached) {
      updatedSect.missionsUsedYear = 0;
      updatedSect.lastMissionYear = next.ageYears;
    }
    next.spiritStones += sectRank.monthlyStoneStipend;
    next.silver += sectRank.monthlySilverStipend;
    updatedSect.contribution += sectRank.order >= 4 ? 4 : 2;
    next.sectMembership = updatedSect;
  }

  // Check lifespan end (including active Spirit Pet longevity aura)
  const monthlyPetBonus = getSpiritPetBonuses(next);
  const effectiveMaxLifespan = next.maxLifespan + monthlyPetBonus.lifespanBonusYears;
  if (next.ageYears >= effectiveMaxLifespan) {
    next.phase = 'ENDED';
    next.lifespanRevealed = true;
    next.deathReason = `สิ้นอายุขัยตามธรรมชาติในวัย ${next.ageYears} ปี`;
    next.logs = prependLog(next.logs, {
      id: `log_end_${Date.now()}`,
      year: next.ageYears,
      month: next.ageMonths,
      title: 'สิ้นสุดอายุขัยแห่งโลกียวิสัย',
      text: `${next.characterName} หลับตาลงอย่างสงบ ก่อนละสังขารในวัย ${next.ageYears} ปี`,
      rarity: 'legendary',
      category: 'ปิดฉากชีวิต',
      isMajor: true,
    });
    return { nextState: next, triggeredChoice: false, triggeredRare: true };
  }

  // Transition away from childhood chores once character reaches adulthood (age 18+)
  if (next.ageYears >= 18 && next.lifestyleId === 'chore') {
    next.lifestyleId = next.cultivationUnlocked
      ? 'meditate'
      : next.officialRank > 0
        ? 'official_duty'
        : (next.merchantRank ?? 0) > 0
          ? 'merchant'
          : 'social';
    next.logs = prependLog(next.logs, {
      id: `log_adult_chore_${next.ageYears}_${next.ageMonths}`,
      year: next.ageYears,
      month: next.ageMonths,
      title: 'ก้าวสู่วัยผู้ใหญ่เต็มตัว',
      text: `${next.characterName} เติบใหญ่พ้นวัยช่วยงานบ้านแล้ว จึงเปลี่ยนวิถีชีวิตสู่เส้นทางของตนเองอย่างเต็มตัว`,
      rarity: 'common',
      category: 'ชีวิตประจำวัน',
      isMajor: false,
    });
  }

  // Apply lifestyle progression (differentiated chores by originId)
  const baseLifestyle = LIFESTYLES.find((l) => l.id === next.lifestyleId) || LIFESTYLES[0];
  const originChore = next.lifestyleId === 'chore' ? getOriginChoreConfig(next.originId) : null;
  const lifestyle = originChore
    ? {
        ...baseLifestyle,
        name: originChore.name,
        shortName: originChore.shortName,
        description: originChore.description,
        statEffects: originChore.statEffects,
        healthDelta: originChore.healthDelta,
        silverDelta: originChore.silverDelta,
        fameDelta: originChore.fameDelta,
      }
    : baseLifestyle;
  const stage = CULTIVATION_STAGES[next.realmIndex];

  if (next.cultivationUnlocked && next.spiritRoot?.hasRoot && next.hasCultivationManual) {
    const stanceId: CultivationStanceId = next.cultivationStance || 'balanced';
    const stanceDef =
      CULTIVATION_STANCES.find((s) => s.id === stanceId) || CULTIVATION_STANCES[0];

    // Secluded stone-assisted stance consumes 1 spirit stone every 3 months
    if (stanceId === 'secluded' && next.ageMonths % 3 === 0) {
      if (next.spiritStones >= 1) {
        next.spiritStones -= 1;
      } else {
        next.cultivationStance = 'balanced';
      }
    }

    const breakdown = getCultivationBreakdown(next);
    if (lifestyle.qiGain > 0) {
      const gainedQi = Math.max(1, breakdown.monthlyQiGain);
      next.qi = Math.min(stage.qiRequired * 1.4, next.qi + gainedQi);
    }

    if (stanceDef.healthDeltaPerMonth !== 0) {
      next.health = Math.max(
        5,
        Math.min(next.maxHealth, next.health + stanceDef.healthDeltaPerMonth)
      );
    }

    // Mild Qi deviation check only when using 'focused' stance with low Mind
    if (
      stanceId === 'focused' &&
      next.stats.mind < 20 &&
      Math.random() < 0.05
    ) {
      next.health = Math.max(8, next.health - 3);
      next.logs = prependLog(next.logs, {
        id: `log_qi_deviation_${next.ageYears}_${next.ageMonths}`,
        year: next.ageYears,
        month: next.ageMonths,
        title: 'ลมปราณไหลเวียนติดขัด',
        text: 'การเร่งเดินปราณเข้มข้นขณะจิตใจยังไม่นิ่งพอ ทำให้เส้นชีพจรสั่นสะเทือนเล็กน้อย (-3 สุขภาพ)',
        rarity: 'common',
        category: 'ฝึกเดินปราณ',
        isMajor: false,
      });
    }

    if (
      next.realmIndex >= 27 &&
      (next.lifestyleId === 'meditate' ||
        next.lifestyleId === 'sword' ||
        next.lifestyleId === 'demonic_cultivation')
    ) {
      if (Math.random() < 0.24) {
        next.lawComprehension = Math.min(100, (next.lawComprehension ?? 0) + 1);
      }
      if (next.realmIndex >= 35 && Math.random() < 0.2) {
        next.essencePurity = Math.min(100, (next.essencePurity ?? 0) + 1);
      }
      if (next.realmIndex >= 52 && Math.random() < 0.18) {
        next.heavenDefiance = Math.min(100, (next.heavenDefiance ?? 0) + 1);
      }
    }
  }

  const hasMerchantInstinct = next.talentIds.includes('merchant_instinct');
  const hasHumbleFarmer = next.talentIds.includes('humble_farmer');
  const hasLuckyBeggar = next.talentIds.includes('lucky_beggar');
  const hasBeastWhisperer = next.talentIds.includes('beast_whisperer');

  const petSilverMult = 1 + monthlyPetBonus.silverIncomeBonusPct / 100;
  const monthlySilverGain =
    lifestyle.silverDelta > 0
      ? Math.round(lifestyle.silverDelta * (hasMerchantInstinct ? 1.15 : 1.0) * petSilverMult)
      : lifestyle.silverDelta;
  const farmerHpBonus = hasHumbleFarmer && next.health < next.maxHealth ? 1 : 0;
  const petHpBonus = next.health < next.maxHealth ? monthlyPetBonus.monthlyHeal : 0;

  next.health = Math.max(
    1,
    Math.min(next.maxHealth, next.health + lifestyle.healthDelta + farmerHpBonus + petHpBonus)
  );
  next.silver = Math.max(0, next.silver + monthlySilverGain);
  next.fame = Math.max(0, next.fame + lifestyle.fameDelta);

  // Modest adult monthly living upkeep so silver feels earned and meaningful
  if (next.ageYears >= 18 && !next.royalSuccession?.isRoyal && next.lifestyleId !== 'chore') {
    next.silver = Math.max(0, next.silver - 2);
  }

  if (hasLuckyBeggar && Math.random() < 0.1) {
    next.silver += 5 + Math.floor(Math.random() * 8);
  }
  if (hasBeastWhisperer && next.lifestyleId === 'hunt' && Math.random() < 0.15) {
    addItemToList(
      next.inventory,
      Math.random() < 0.45 ? 'treasure_beast_core' : 'herb_spirit_grass',
      1
    );
  }

  // Origin-specific monthly chore micro-perks
  if (next.lifestyleId === 'chore') {
    if (next.originId === 'moon_disciple') {
      next.forging = { ...next.forging, exp: next.forging.exp + 6 };
      if (next.forging.exp >= getProfessionReqExp(next.forging.level)) {
        next.forging.exp -= getProfessionReqExp(next.forging.level);
        next.forging.level += 1;
      }
      if (Math.random() < 0.18) {
        addItemToList(next.inventory, 'ore_azure_iron', 1);
      }
    } else if (next.originId === 'alchemy_heir') {
      next.alchemy = { ...next.alchemy, exp: next.alchemy.exp + 6 };
      if (next.alchemy.exp >= getProfessionReqExp(next.alchemy.level)) {
        next.alchemy.exp -= getProfessionReqExp(next.alchemy.level);
        next.alchemy.level += 1;
      }
      if (Math.random() < 0.18) {
        addItemToList(next.inventory, 'herb_spirit_grass', 1);
      }
    } else if (next.originId === 'imperial_royal' && next.royalSuccession?.isRoyal) {
      if (Math.random() < 0.22) {
        next.royalSuccession = {
          ...next.royalSuccession,
          courtSupport: Math.min(100, next.royalSuccession.courtSupport + 1),
        };
      }
    } else {
      // village_youth & fallback: extra harvest silver + occasional spirit grass + diligence
      next.silver += 2;
      if (Math.random() < 0.18) {
        addItemToList(next.inventory, 'herb_spirit_grass', 1);
      }
      if (Math.random() < 0.2) {
        const p = normalizePersonality(next.personality);
        p.diligent = clampPersonalityAxis(p.diligent + 1);
        next.personality = p;
      }
    }
  }

  // Merchant career monthly trade profit, guild experience, auto-promotion & bargain finds
  if ((next.merchantRank ?? 0) >= 1) {
    const mMeta = getMerchantRankMeta(next.merchantRank ?? 1);
    const effStats = getEffectiveStats(next);
    if (mMeta) {
      if (next.lifestyleId === 'merchant') {
        const rankDeltaSilver = Math.max(0, mMeta.monthlyBaseSilver - lifestyle.silverDelta);
        const skillBonus = Math.floor((effStats.charm + effStats.wisdom) / 14);
        const capitalBonus = next.locationId === 'golden_capital' ? 4 : 0;
        const extraTradeSilver = Math.round(
          (rankDeltaSilver + skillBonus + capitalBonus) * (hasMerchantInstinct ? 1.15 : 1.0)
        );
        next.silver += extraTradeSilver;

        const expGain = 9 + Math.floor(effStats.charm / 10);
        applyMerchantExpAndPromote(next, expGain);

        // 14% chance to snag a bargain item from caravan deals
        if (Math.random() < 0.14) {
          const bargainPool =
            (next.merchantRank ?? 1) >= 4
              ? ['herb_frost_orchid', 'ore_star_silver', 'ore_void_obsidian', 'pill_clear_mind_dew', 'treasure_spirit_pearl']
              : (next.merchantRank ?? 1) >= 2
                ? ['herb_moon_petal', 'ore_star_silver', 'herb_frost_orchid', 'pill_vitality_elixir']
                : ['herb_spirit_grass', 'ore_azure_iron', 'herb_moon_petal', 'pill_healing_jade'];
          const pickedId = bargainPool[Math.floor(Math.random() * bargainPool.length)];
          const pickedItem = getItemById(pickedId);
          if (pickedItem) {
            addItemToList(next.inventory, pickedItem.id, 1);
            next.logs = prependLog(next.logs, {
              id: `log_merchant_bargain_${next.ageYears}_${next.ageMonths}_${Math.random().toString(36).slice(2, 5)}`,
              year: next.ageYears,
              month: next.ageMonths,
              title: `กว้านซื้อของดีราคาถูก: ${pickedItem.name}`,
              text: `สายตาเฉียบคมของพ่อค้าช่วยให้ท่านซื้อ "${pickedItem.name}" ได้ในราคาถูกเป็นพิเศษระหว่างเดินคาราวาน`,
              rarity: pickedItem.rarity,
              category: 'เส้นทางพ่อค้า',
              isMajor: false,
            });
          }
        }
      } else {
        // Passive dividend from managed shops/caravans while focusing on other pursuits
        const passiveDividend = Math.max(2, Math.floor(mMeta.monthlyBaseSilver * 0.25));
        next.silver += passiveDividend;
        applyMerchantExpAndPromote(next, 2);
      }
    }
  }

  if (lifestyle.studyDelta) {
    const academyBoost = next.locationId === 'bamboo_academy' ? 1.65 : 1;
    const diligentBoost = 1 + (next.personality?.diligent ?? 0) / 400;
    const studyFocusBoost = next.lifeFocus === 'study' ? 1.25 : 1;
    next.studyScore =
      (next.studyScore ?? 0) + Math.round(lifestyle.studyDelta * academyBoost * diligentBoost * studyFocusBoost);
    if (next.locationId === 'bamboo_academy' && Math.random() < 0.35) {
      next.stats.wisdom += 1;
    }
  }

  // Official monthly salary & merit progression (or Admin dual-path)
  if (next.officialRank > 0 && (!next.cultivationUnlocked || next.dualPathGranted)) {
    const rankMeta = getOfficialRankMeta(next.officialRank);
    const favorMult =
      (next.imperialFavor ?? 50) >= 80
        ? 1.2
        : (next.imperialFavor ?? 50) <= 25
          ? 0.75
          : 1.0;
    const branchSalaryMult = next.officialBranch === 'civil' ? 1.15 : 1.0;
    const branchMeritMult =
      next.officialBranch === 'censor'
        ? 1.2
        : next.officialBranch === 'military'
          ? 1.1
          : 1.0;
    if (rankMeta) {
      next.silver += Math.max(8, Math.round(rankMeta.monthlySalary * favorMult * branchSalaryMult));
    }
    const rankMeritScale = Math.floor((10 - next.officialRank) * 1.5);
    const baseMonthlyMerit =
      next.lifestyleId === 'official_duty' && lifestyle.meritDelta
        ? lifestyle.meritDelta + rankMeritScale
        : 3 + Math.floor(rankMeritScale * 0.4);
    const wisdomBonusMerit = Math.floor((next.stats.wisdom || 0) / 25);
    next.officialMerit =
      (next.officialMerit ?? 0) + Math.round((baseMonthlyMerit + wisdomBonusMerit) * branchMeritMult);
    if (next.officialBranch === 'military' && next.lifestyleId === 'official_duty' && Math.random() < 0.45) {
      next.fame += 3;
    }
  }

  // Demonic Path / Demonic Cultivation karma & interference balance (softened so passive practice doesn't kill easily)
  if (next.cultivationUnlocked && next.lifestyleId === 'demonic_cultivation') {
    next.cultivationPath = 'demonic';
    const karmaLoss = 3 + Math.floor(Math.random() * 2);
    next.karma = Math.max(-999, (next.karma ?? 0) - karmaLoss);

    if ((next.karma ?? 0) <= -50 && next.health > 28 && Math.random() < 0.08) {
      const backlashDmg = 2 + Math.floor(Math.random() * 3);
      next.health = Math.max(15, next.health - backlashDmg);
      next.logs = prependLog(next.logs, {
        id: `log_demonic_backlash_${next.ageYears}_${next.ageMonths}`,
        year: next.ageYears,
        month: next.ageMonths,
        title: 'ปราณวิชามารแทรกแซงชีพจร',
        text: `ความมืดมิดในจิตใจทำให้ปราณทมิฬตีกลับเล็กน้อย เสียสุขภาพ -${backlashDmg} หน่วย`,
        rarity: 'uncommon',
        category: 'วิถีมาร',
        isMajor: false,
      });
    }
  } else if (next.cultivationUnlocked && next.cultivationPath === 'demonic' && Math.random() < 0.35) {
    next.karma = Math.max(-999, (next.karma ?? 0) - 1);
  }

  // Fractional stat accumulation (Way of Xian Age Curve + Realm Soft-Cap Knee + Stage Focus 1.5x)
  const ageGrowthMult = getAgeGrowthMultiplier(next.ageYears);
  const realmStatCap = getRealmStatCap(next.cultivationUnlocked, next.realmIndex);
  const activeFocusDef = getLifeFocusById(next.lifeFocus);
  for (const [k, rate] of Object.entries(lifestyle.statEffects)) {
    if (!rate) continue;
    const statKey = k as StatKey;
    const kneeFactor = applySoftCapKneeFactor(next.stats[statKey], realmStatCap);
    const focusMult = activeFocusDef?.primaryStats.includes(statKey) ? 1.5 : 1.0;
    const chance = rate * 0.45 * ageGrowthMult * kneeFactor * focusMult;
    if (Math.random() < chance) {
      next.stats[statKey] += 1;
    }
  }

  // Passive Stage Focus monthly perks
  if (next.lifeFocus === 'health' && next.health < next.maxHealth && Math.random() < 0.55) {
    next.health = Math.min(next.maxHealth, next.health + 1);
  } else if (next.lifeFocus === 'wealth' && Math.random() < 0.2) {
    next.silver += 3 + Math.floor(Math.random() * 4);
  } else if (next.lifeFocus === 'virtue' && Math.random() < 0.14) {
    next.karma = Math.min(999, (next.karma ?? 0) + 1);
    const p = normalizePersonality(next.personality);
    p.kind = clampPersonalityAxis(p.kind + 1);
    next.personality = p;
  } else if (next.lifeFocus === 'family' && next.npcs.some((n) => n.met) && Math.random() < 0.15) {
    const metNpc = next.npcs.find((n) => n.isSpouse) || next.npcs.find((n) => n.met);
    if (metNpc) metNpc.affinity = Math.min(100, metNpc.affinity + 1);
  }

  // Lifestyle special passive drops (cultivator actions)
  if (next.cultivationUnlocked && next.lifestyleId === 'hunt' && Math.random() < 0.34) {
    const stones = 1 + Math.min(25, Math.floor(next.realmIndex / 3));
    next.spiritStones += stones;
    const dropRoll = Math.random();
    if (dropRoll < 0.35) {
      addItemToList(next.inventory, 'ore_azure_iron', 1);
    } else if (dropRoll < 0.55) {
      addItemToList(next.inventory, next.realmIndex >= 6 ? 'ore_star_silver' : 'herb_spirit_grass', 1);
    } else if (dropRoll < 0.7 && next.realmIndex >= 9) {
      addItemToList(next.inventory, 'treasure_beast_core', 1);
    } else if (dropRoll < 0.78 && next.realmIndex >= 15) {
      addItemToList(next.inventory, 'ore_phoenix_ember', 1);
    }
  }
  if (next.cultivationUnlocked && next.lifestyleId === 'alchemy' && Math.random() < 0.28) {
    const roll = Math.random();
    if (roll < 0.45) {
      addItemToList(next.inventory, 'herb_spirit_grass', 1);
    } else if (roll < 0.75) {
      addItemToList(next.inventory, 'herb_moon_petal', 1);
    } else {
      addItemToList(next.inventory, 'pill_qi_gathering', 1);
    }
  }
  if (next.cultivationUnlocked && next.lifestyleId === 'sword' && next.equippedTechniqueId) {
    const lt = next.techniques.find((t) => t.id === next.equippedTechniqueId);
    const tech = getTechniqueById(next.equippedTechniqueId);
    if (lt && tech && lt.level < tech.maxLevel) {
      const sectSwordPct = getSectById(next.sectMembership?.sectId)?.swordExpBonusPct ?? 0;
      lt.exp += Math.round(18 * (1 + sectSwordPct / 100));
      if (lt.exp >= lt.level * 50) {
        lt.exp = 0;
        lt.level += 1;
        next.logs = prependLog(next.logs, {
          id: `log_tech_${next.ageYears}_${next.ageMonths}`,
          year: next.ageYears,
          month: next.ageMonths,
          title: `เคล็ดวิชาบรรลุระดับ ${lt.level}`,
          text: `การฝึกฝนอย่างหนักทำให้ "${tech.name}" ก้าวสู่ระดับ ${lt.level}!`,
          rarity: 'uncommon',
          category: 'เคล็ดวิชา',
          isMajor: true,
        });
      }
    }
  }

  // Meet NPCs naturally in current location (boosted in Village Square / Social / Classroom)
  const socialDiscoveryBonus = next.lifestyleId === 'social' ? 0.48 : 0.24;
  let metSomeoneThisMonth = false;
  for (const npc of next.npcs) {
    if (!npc.met && npc.locationId === next.locationId && Math.random() < socialDiscoveryBonus) {
      npc.met = true;
      metSomeoneThisMonth = true;
      next.logs = prependLog(next.logs, {
        id: `log_meet_${npc.id}_${next.ageYears}_${next.ageMonths}`,
        year: next.ageYears,
        month: next.ageMonths,
        title: `พบพานผู้คน: ${npc.name}`,
        text: `ระหว่างพำนัก ณ ${getLocationById(next.locationId).name} ท่านได้ทำความรู้จักกับ "${npc.name}" (${npc.title})`,
        rarity: 'uncommon',
        category: 'ผู้คน',
        isMajor: false,
      });
      break;
    }
  }

  // Classroom classmate / teacher exchange when studying (age >= 3)
  if (next.lifestyleId === 'study' && next.ageYears >= 3 && Math.random() < 0.22) {
    const classroomPeers = next.npcs.filter(
      (n) => n.met && (n.isClassmate || n.role === 'เพื่อนร่วมชั้น' || n.role === 'อาจารย์')
    );
    const pickedPeer = classroomPeers[Math.floor(Math.random() * classroomPeers.length)];
    if (pickedPeer) {
      pickedPeer.affinity = Math.min(100, pickedPeer.affinity + 2);
      next.studyScore = (next.studyScore ?? 0) + 4;
      pickedPeer.dialogueLine =
        pickedPeer.role === 'อาจารย์'
          ? 'ความเพียรในการอ่านตำราของเจ้าก้าวหน้าขึ้นมาก จงตั้งใจต่อไป!'
          : 'มาช่วยกันท่องบทกลอนและทบทวนคำถามก่อนเลิกเรียนกันเถิด!';
      if (Math.random() < 0.45) {
        next.logs = prependLog(next.logs, {
          id: `log_classroom_${pickedPeer.id}_${next.ageYears}_${next.ageMonths}`,
          year: next.ageYears,
          month: next.ageMonths,
          title: `บรรยากาศในห้องเรียน: ${pickedPeer.name}`,
          text: `ระหว่างเล่าเรียนในห้องเรียน ท่านและ ${pickedPeer.name} ร่วมกันอภิปรายตำรา (+4 คะแนนความรู้, +2 มิตรภาพ)`,
          rarity: 'common',
          category: 'ห้องเรียน',
          isMajor: false,
        });
      }
    }
  }

  // Procedural traveler/villager encounter while socializing in Village Market or towns
  if (
    !metSomeoneThisMonth &&
    next.lifestyleId === 'social' &&
    next.ageYears >= 3 &&
    next.npcs.length < 22 &&
    Math.random() < 0.28
  ) {
    const generated = generateProceduralNpcForLocation(
      next.locationId,
      next.ageYears,
      CULTIVATION_STAGES[next.realmIndex]?.fullName || 'คนธรรมดา',
      false,
      next.npcs.length
    );
    next.npcs.push(generated);
    next.logs = prependLog(next.logs, {
      id: `log_meet_proc_${generated.id}`,
      year: next.ageYears,
      month: next.ageMonths,
      title: `พบปะผู้คนใหม่: ${generated.name}`,
      text: `ระหว่างเดินเที่ยวชมและผูกมิตร ณ ${getLocationById(next.locationId).name} ท่านได้รู้จักกับ "${generated.name}" (${generated.title})`,
      rarity: 'common',
      category: 'ผู้คน',
      isMajor: false,
    });
  }

  // Passive harmony from Spouse / Sworn Siblings
  const spouseNpc = next.npcs.find((n) => n.isSpouse);
  if (spouseNpc && next.cultivationUnlocked && Math.random() < 0.35) {
    const spouseQiGain = Math.max(4, Math.round(stage.qiRequired * 0.006));
    next.qi = Math.min(stage.qiRequired * 1.4, next.qi + spouseQiGain);
  }

  // 1. MANDATORY LIFECYCLE MILESTONES (Age 1 Zhuazhou, Age 15 Spirit Root, Age 15 Imperial Exam, Life Stage Focuses)
  if (next.ageYears >= 1 && !next.triggeredOnceEvents.includes('evt_milestone_age_1')) {
    const m = triggerMandatoryMilestone(next, 'evt_milestone_age_1');
    if (m.triggered) {
      return { nextState: syncUnlockedTitles(m.nextState), triggeredChoice: true, triggeredRare: true };
    }
  }
  if (next.ageYears >= 15 && !next.triggeredOnceEvents.includes('evt_milestone_age_15_root')) {
    const m = triggerMandatoryMilestone(next, 'evt_milestone_age_15_root');
    if (m.triggered) {
      return { nextState: syncUnlockedTitles(m.nextState), triggeredChoice: true, triggeredRare: true };
    }
  }
  if (next.ageYears >= 15 && !next.triggeredOnceEvents.includes('evt_milestone_age_15_exam')) {
    if (next.royalSuccession?.isRoyal) {
      next.triggeredOnceEvents.push('evt_milestone_age_15_exam');
      next.logs = prependLog(next.logs, {
        id: `log_royal_skip_exam_${next.ageYears}`,
        year: next.ageYears,
        month: next.ageMonths,
        title: 'อภิสิทธิ์ราชวงศ์: งดเว้นการสอบขุนนางอายุ 15 ปี',
        text: 'ในฐานะเชื้อพระวงศ์แห่งราชวงศ์ดาราทอง ท่านไม่ต้องเข้าสอบคัดเลือกขุนนางเมื่ออายุครบ 15 ปี และสามารถกำหนดชะตาในราชสำนักหรือยุทธภพได้โดยตรง',
        rarity: 'uncommon',
        category: 'ราชวงศ์',
        isMajor: false,
      });
    } else {
      const m = triggerMandatoryMilestone(next, 'evt_milestone_age_15_exam');
      if (m.triggered) {
        return { nextState: syncUnlockedTitles(m.nextState), triggeredChoice: true, triggeredRare: true };
      }
    }
  }

  // Trigger Life Stage Focus selection whenever entering child / teen / young / middle / old / dying
  const currentLifeStage = getLifeStageForAge(next.ageYears, next.maxLifespan);
  if (currentLifeStage !== 'baby' && next.lifeFocusStage !== currentLifeStage) {
    const focusPrompt = triggerStageFocusEvent(next, currentLifeStage);
    if (focusPrompt.triggered) {
      return {
        nextState: syncUnlockedTitles(focusPrompt.nextState),
        triggeredChoice: true,
        triggeredRare: false,
      };
    }
  }

  // 2. Random Event Trigger (keep childhood 0-14 peaceful; more active once >= 15)
  next.monthsSinceChoiceEvent = (next.monthsSinceChoiceEvent ?? 0) + 1;
  let triggeredChoice = false;
  let triggeredRare = false;

  const choiceChance = next.ageYears < 15 ? 0.04 : 0.14;
  const autoChance = next.ageYears < 15 ? 0.14 : 0.24;

  if ((next.monthsSinceChoiceEvent ?? 0) >= 6 && Math.random() < choiceChance) {
    const evt = pickWeightedEvent(next, 'choice');
    if (evt && evt.choices && evt.choices.length > 0) {
      if (evt.onceOnly) {
        next.triggeredOnceEvents.push(evt.id);
      }
      if (evt.rarity === 'rare' || evt.rarity === 'legendary') {
        triggeredRare = true;
      }

      next.monthsSinceChoiceEvent = 0;
      next.pendingEvent = {
        eventId: evt.id,
        title: evt.title,
        category: evt.category,
        rarity: evt.rarity,
        description: evt.description,
        sceneVisual: evt.sceneVisual,
        year: next.ageYears,
        month: next.ageMonths,
        choices: evt.choices,
      };
      triggeredChoice = true;
    }
  } else if (Math.random() < autoChance) {
    const evt = pickWeightedEvent(next, 'auto');
    if (evt && evt.autoOutcome) {
      if (evt.onceOnly) {
        next.triggeredOnceEvents.push(evt.id);
      }
      if (evt.rarity === 'rare' || evt.rarity === 'legendary') {
        triggeredRare = true;
      }
      const outcome = evt.autoOutcome(next);
      next = applyOutcome(
        next,
        outcome,
        evt.title,
        evt.rarity,
        evt.category,
        evt.rarity !== 'common'
      );
    }
  }

  next = tickHouseOfLegacyMonth(next);
  return { nextState: syncUnlockedTitles(next), triggeredChoice, triggeredRare };
}

export function resolveEventChoice(state: GameState, choice: EventChoice): GameState {
  if (!state.pendingEvent) return state;
  const pending = state.pendingEvent;
  const outcome = choice.resolve(state);
  const cleared: GameState = {
    ...state,
    pendingEvent: null,
    activeSceneOverride: state.travelState
      ? null
      : outcome.moveLocation
        ? null
        : state.activeSceneOverride,
  };
  return applyOutcome(
    cleared,
    outcome,
    `${pending.title}: ${choice.label}`,
    pending.rarity,
    pending.category,
    true
  );
}

export function canSelectChoice(state: GameState, choice: EventChoice): boolean {
  const req = choice.requirement;
  if (!req) return true;
  if (req.requireNonCultivator && state.cultivationUnlocked && !state.dualPathGranted) return false;
  if (req.requireRoyal && !state.royalSuccession?.isRoyal) return false;
  if (req.requireMerchant && (state.merchantRank ?? 0) <= 0) return false;
  const eff = getEffectiveStats(state);
  if (req.minStat && eff[req.minStat.key] < req.minStat.value) return false;
  if (req.minStones && state.spiritStones < req.minStones) return false;
  if (req.minSilver && state.silver < req.minSilver) return false;
  if (req.minRealmIndex && (!state.cultivationUnlocked || state.realmIndex < req.minRealmIndex)) return false;
  if (req.requiredItemId) {
    const found = state.inventory.find((i) => i.itemId === req.requiredItemId && i.quantity > 0);
    if (!found) return false;
  }
  return true;
}

export function attemptBreakthrough(state: GameState): GameState {
  if (!state.cultivationUnlocked || !state.spiritRoot?.hasRoot || !state.hasCultivationManual) {
    return state;
  }
  const currentStage = CULTIVATION_STAGES[state.realmIndex];
  const nextStage = CULTIVATION_STAGES[state.realmIndex + 1];
  if (!currentStage || !nextStage || state.qi < currentStage.qiRequired) return state;

  const chance = getBreakthroughChance(state);
  const deathRisk = getBreakthroughDeathRisk(state);
  const roll = Math.random() * 100;
  const success = roll <= chance;

  let next: GameState = {
    ...state,
    stats: { ...state.stats },
    logs: [...state.logs],
    breakthroughPillBonus: 0,
    officialRank: state.dualPathGranted ? state.officialRank : 0,
    officialMerit: state.dualPathGranted ? state.officialMerit : 0,
  };

  const petBtBonus = getSpiritPetBonuses(next);

  // Demonic backlash death only triggers when a breakthrough FAILS (never instakills on success)
  if (!success && deathRisk > 0 && Math.random() * 100 < deathRisk) {
    if (tryPhoenixNirvanaRevive(next, 'ธาตุไฟเข้าแทรกและปราณมารตีกลับ')) {
      next.qi = Math.round(next.qi * 0.55);
      const result: BreakthroughResult = {
        success: false,
        fromRealm: currentStage.fullName,
        toRealm: nextStage.fullName,
        hadTribulation: nextStage.hasTribulation,
        tribulationSurvived: true,
        fatalDemonicBacklash: false,
        damageTaken: Math.round(next.maxHealth * 0.35),
        message: `ปราณมารปะทุย้อนกลับถึงขั้นสิ้นชีพ แต่ «หงส์เพลิงฟีนิกซ์อมตะ» สยายปีกนิพพานชุบชีวิตท่านไว้ได้ทันเวลา!`,
      };
      next.lastBreakthrough = result;
      return next;
    }
    next.health = 0;
    next.qi = 0;
    next.phase = 'ENDED';
    next.lifespanRevealed = true;
    next.deathReason = 'ธาตุไฟเข้าแทรกและถูกปราณมารกลืนกินสิ้นใจระหว่างทะลวงขั้นพลัง';
    const result: BreakthroughResult = {
      success: false,
      fromRealm: currentStage.fullName,
      toRealm: nextStage.fullName,
      hadTribulation: nextStage.hasTribulation,
      tribulationSurvived: false,
      fatalDemonicBacklash: true,
      damageTaken: next.maxHealth,
      message: `ปราณมารอันเข้มข้นและจิตมารปะทุย้อนกลับระหว่างทะลวงขั้นล้มเหลว (ความเสี่ยง ${deathRisk}%) ทำให้ธาตุไฟเข้าแทรกจนจุดตันเถียนแตกสลายสิ้นชีพ!`,
    };
    next.lastBreakthrough = result;
    next.logs = prependLog(next.logs, {
      id: `log_bt_demon_death_${Date.now()}`,
      year: next.ageYears,
      month: next.ageMonths,
      title: 'ธาตุไฟเข้าแทรกสิ้นใจระหว่างทะลวงขั้น!',
      text: result.message,
      rarity: 'legendary',
      category: 'วิถีมาร',
      isMajor: true,
    });
    return next;
  }

  // Trigger tribulation strictly when entering a tribulation stage (fixes double-tribulation bug)
  if (nextStage.hasTribulation) {
    // Major realm tribulation!
    const activeTribStage = nextStage;
    const eff = getEffectiveStats(next);
    let mitigation = Math.min(0.45, (eff.body + eff.mind) * 0.004);
    if (next.sectMembership?.sectId === 'iron_earth') {
      mitigation = Math.min(0.55, mitigation + 0.1);
    }
    if (petBtBonus.damageReductionPct > 0) {
      mitigation = Math.min(0.68, mitigation + petBtBonus.damageReductionPct / 100);
    }
    const pctDamage = Math.round(next.maxHealth * (activeTribStage.tribulationPct || 0));
    const rawDamage = Math.max(activeTribStage.tribulationDamage, pctDamage);
    const damageTaken = Math.max(12, Math.round(rawDamage * (1 - mitigation)));

    if (success) {
      const demonicStrain = deathRisk > 0 ? Math.max(4, Math.round(next.maxHealth * 0.06)) : 0;
      const totalSuccessDmg = Math.round(damageTaken * 0.55) + demonicStrain;
      next.health = Math.max(1, next.health - totalSuccessDmg);
      next.realmIndex += 1;
      next.qi = Math.min(nextStage.qiRequired * 1.4, Math.max(0, next.qi - currentStage.qiRequired));
      next.maxLifespan += nextStage.lifespanGain;
      next.maxHealth += 18;
      next.health = Math.min(next.maxHealth, next.health + 22);
      next.fame += 35;
      next.tribulationsPassed += 1;
      next.stats.body += 3;
      next.stats.mind += 3;

      if (next.realmIndex >= IMMORTAL_REALM_INDEX) {
        next.lifespanRevealed = true;
        if (next.lockedAppearanceAge === null) {
          next.lockedAppearanceAge = next.ageYears;
        }
      }

      const freezeNote =
        next.realmIndex >= IMMORTAL_REALM_INDEX
          ? ' และก้าวสู่ระดับเซียนแปรเปลี่ยนวิญญาณ! รูปลักษณ์ถูกแช่แข็งคงความเยาว์วัยตลอดกาลและล่วงรู้อายุขัยแท้จริงแล้ว'
          : '';

      const result: BreakthroughResult = {
        success: true,
        fromRealm: currentStage.fullName,
        toRealm: nextStage.fullName,
        hadTribulation: true,
        tribulationSurvived: true,
        damageTaken: totalSuccessDmg,
        message: `สายฟ้าทัณฑ์สวรรค์ฟาดลงเก้าสาย! ท่านต้านทานไว้ได้และทะลวงสู่ "${nextStage.fullName}" อายุขัยเพิ่มขึ้น +${nextStage.lifespanGain} ปี${freezeNote}!`,
      };
      next.lastBreakthrough = result;
      next.logs = prependLog(next.logs, {
        id: `log_bt_${Date.now()}`,
        year: next.ageYears,
        month: next.ageMonths,
        title: `ฝ่าทัณฑ์สวรรค์สู่ ${nextStage.fullName}`,
        text: result.message,
        rarity: 'legendary',
        category: 'ทะลวงขั้นพลัง',
        isMajor: true,
      });
    } else {
      next.health = Math.max(0, next.health - damageTaken);
      next.qi = Math.round(next.qi * 0.58);

      const fatalChance = activeTribStage.fatalOnFailChance ?? 0;
      const fatalTriggered = fatalChance > 0 && Math.random() * 100 < fatalChance;
      let died = next.health <= 0 || fatalTriggered;
      let revivedByPhoenix = false;
      if (died && tryPhoenixNirvanaRevive(next, `ทัณฑ์สวรรค์ขั้น ${activeTribStage.fullName}`)) {
        died = false;
        revivedByPhoenix = true;
      }
      if (died) {
        next.health = 0;
        next.qi = 0;
        next.phase = 'ENDED';
        next.lifespanRevealed = true;
        if (activeTribStage.index === 33 || activeTribStage.index === 34) {
          next.deathReason = `ถูกทัณฑ์มรณะในด่าน "${activeTribStage.majorRealm}" กลืนกินจนวิญญาณแตกสลายสิ้นชีพทันที`;
        } else if (activeTribStage.index >= 44 && activeTribStage.index <= 48) {
          next.deathReason = `มอดไหม้ดับสูญภายใต้ "${activeTribStage.fullName}" ระหว่างเปลี่ยนผ่านสู่ก้าวที่ 3`;
        } else if (activeTribStage.index === 49) {
          next.deathReason = `ถูกความว่างเปล่าฉีกกระชากสิ้นใจ ณ ประตูสู่ก้าวที่ 3 (${activeTribStage.fullName})`;
        } else if (activeTribStage.index === 64 || activeTribStage.index === 65) {
          next.deathReason = 'พ่ายแพ้ต่อทัณฑ์สวรรค์เหนือสะพานขั้นที่ 9 ก่อนเข้าสู่ก้าวที่ 4 จนดับสูญชั่วนิรันดร์';
        } else {
          next.deathReason = `ดับสูญภายใต้ทัณฑ์สวรรค์แห่งดาราคราม ณ ขั้น "${activeTribStage.fullName}"`;
        }
      } else if (Math.random() < 0.35) {
        next.stats.mind += 1;
      }

      const result: BreakthroughResult = {
        success: false,
        fromRealm: currentStage.fullName,
        toRealm: nextStage.fullName,
        hadTribulation: true,
        tribulationSurvived: !died,
        fatalTribulation: died,
        damageTaken: died ? next.maxHealth : damageTaken,
        message: died
          ? next.deathReason || 'ทัณฑ์สวรรค์สายสุดท้ายทำลายจุดตันเถียนจนหมดสิ้น...'
          : revivedByPhoenix
            ? `ทัณฑ์สวรรค์ฟาดลงหมายปลิดชีวิต แต่ «หงส์เพลิงฟีนิกซ์อมตะ» กางปีกนิพพานช่วยชุบชีวิตท่านไว้ได้ทันเวลา!`
            : `ทัณฑ์สวรรค์รุนแรงเกินต้าน ท่านบาดเจ็บ (${damageTaken} หน่วย) และสูญเสียปราณไปบางส่วน ต้องพักฟื้นก่อนลองใหม่`,
      };
      next.lastBreakthrough = result;
      next.logs = prependLog(next.logs, {
        id: `log_bt_fail_${Date.now()}`,
        year: next.ageYears,
        month: next.ageMonths,
        title: died ? `ดับสูญในด่านทัณฑ์: ${activeTribStage.fullName}` : 'ฝ่าทัณฑ์สวรรค์ล้มเหลว',
        text: result.message,
        rarity: died ? 'legendary' : 'rare',
        category: 'ทะลวงขั้นพลัง',
        isMajor: true,
      });
    }
    return syncUnlockedTitles(next);
  }

  // Standard sub-stage breakthrough
  if (success) {
    next.realmIndex += 1;
    next.qi = Math.min(nextStage.qiRequired * 1.4, Math.max(0, next.qi - currentStage.qiRequired));
    next.maxLifespan += nextStage.lifespanGain;
    next.maxHealth += 5;
    next.health = Math.min(next.maxHealth, next.health + 10);
    next.fame += 12;
    next.stats.mind += 1;
    next.stats.body += 1;

    if (next.realmIndex >= IMMORTAL_REALM_INDEX) {
      next.lifespanRevealed = true;
      if (next.lockedAppearanceAge === null) {
        next.lockedAppearanceAge = next.ageYears;
      }
    }

    const result: BreakthroughResult = {
      success: true,
      fromRealm: currentStage.fullName,
      toRealm: nextStage.fullName,
      hadTribulation: false,
      tribulationSurvived: true,
      damageTaken: 0,
      message: `ชีพจรปราณหลอมรวมเป็นหนึ่ง! ท่านทะลวงสู่ขั้น "${nextStage.fullName}" สำเร็จ (+${nextStage.lifespanGain} ปีอายุขัย)`,
    };
    next.lastBreakthrough = result;
    next.logs = prependLog(next.logs, {
      id: `log_bt_${Date.now()}`,
      year: next.ageYears,
      month: next.ageMonths,
      title: `ทะลวงสู่ ${nextStage.fullName}`,
      text: result.message,
      rarity: 'rare',
      category: 'ทะลวงขั้นพลัง',
      isMajor: true,
    });
  } else {
    next.qi = Math.round(next.qi * 0.78);
    next.health = Math.max(1, next.health - 10);
    const temperedMind = Math.random() < 0.3;
    if (temperedMind) {
      next.stats.mind += 1;
    }
    const result: BreakthroughResult = {
      success: false,
      fromRealm: currentStage.fullName,
      toRealm: nextStage.fullName,
      hadTribulation: false,
      tribulationSurvived: true,
      damageTaken: 10,
      message: temperedMind
        ? 'ลมปราณตีกลับเล็กน้อยทำให้ทะลวงขั้นไม่สำเร็จ เสียสุขภาพ 10 หน่วย แต่จิตใจแกร่งขึ้น (+1 จิตใจ)'
        : 'ลมปราณตีกลับเล็กน้อยทำให้ทะลวงขั้นไม่สำเร็จ เสียสุขภาพ 10 หน่วย และปราณลดลงบางส่วน',
    };
    next.lastBreakthrough = result;
    next.logs = prependLog(next.logs, {
      id: `log_bt_fail_${Date.now()}`,
      year: next.ageYears,
      month: next.ageMonths,
      title: 'ทะลวงขั้นล้มเหลว',
      text: result.message,
      rarity: 'uncommon',
      category: 'ทะลวงขั้นพลัง',
      isMajor: false,
    });
  }

  return syncUnlockedTitles(next);
}

export function unsealMysteryManual(state: GameState, itemId: string): GameState {
  const item = getItemById(itemId);
  const entry = state.inventory.find((i) => i.itemId === itemId);
  if (!item || !item.effects?.unsealMysteryManual || !entry || entry.quantity <= 0) {
    return state;
  }

  if (!state.spiritRoot?.inspected) {
    return {
      ...state,
      logs: prependLog(state.logs, {
        id: `log_unseal_early_${Date.now()}`,
        year: state.ageYears,
        month: state.ageMonths,
        title: 'ยังไม่ถึงวัยเปิดผนึกคัมภีร์',
        text: 'ต้องรออายุครบ 15 ปีเพื่อตรวจสอบรากปราณในกายก่อน จึงจะเปิดผนึกคัมภีร์ฝึกตนได้',
        rarity: 'common',
        category: 'วิถีฝึกตน',
        isMajor: false,
      }),
    };
  }

  if (!state.spiritRoot?.hasRoot) {
    return {
      ...state,
      logs: prependLog(state.logs, {
        id: `log_unseal_noroot_${Date.now()}`,
        year: state.ageYears,
        month: state.ageMonths,
        title: 'ไร้รากปราณ ไม่อาจดูดซับคัมภีร์',
        text: 'ท่านไม่มีรากปราณในกาย จึงไม่สามารถเปิดผนึกและสัมผัสพลังปราณจากคัมภีร์เซียนได้',
        rarity: 'uncommon',
        category: 'วิถีฝึกตน',
        isMajor: true,
      }),
    };
  }

  let next: GameState = {
    ...state,
    stats: { ...state.stats },
    inventory: state.inventory.map((e) => ({ ...e })),
    techniques: state.techniques.map((t) => ({ ...t })),
    openedManuals: [...(state.openedManuals || [])],
    logs: [...state.logs],
  };

  removeItemFromList(next.inventory, itemId, 1);

  const wasOfficial = next.officialRank > 0 && !next.dualPathGranted;
  if (wasOfficial) {
    next.officialRank = 0;
    next.officialMerit = 0;
  }

  const rolledElement = ELEMENT_LIST[Math.floor(Math.random() * ELEMENT_LIST.length)];
  const techId = ELEMENT_TECHNIQUE_MAP[rolledElement];
  const techDef = getTechniqueById(techId);
  const matchesRoot = next.spiritRoot.elements.includes(rolledElement);

  if (techDef) {
    const existing = next.techniques.find((t) => t.id === techId);
    if (existing) {
      existing.exp += 60;
    } else {
      next.techniques.push({ id: techId, level: 1, exp: 0 });
    }
    if (!next.equippedTechniqueId || next.equippedTechniqueId === 'tech_morning_breath') {
      next.equippedTechniqueId = techId;
    }
  }

  if (!next.techniques.some((t) => t.id === 'tech_morning_breath')) {
    next.techniques.push({ id: 'tech_morning_breath', level: 1, exp: 0 });
  }

  if (item.effects.stats) {
    for (const [k, v] of Object.entries(item.effects.stats)) {
      if (v) next.stats[k as StatKey] += v;
    }
  }

  const itemTier: ManualTier = item.effects.manualTier || 'earth';
  const tierMeta = MANUAL_TIER_META[itemTier];
  const prevRank = getManualTierRank(next.manualTier);
  const newRank = getManualTierRank(itemTier);
  const wasAlreadyUnlocked = next.cultivationUnlocked;
  const upgradedTier = newRank > prevRank;

  if (!next.manualTier || upgradedTier) {
    next.manualTier = itemTier;
  }

  next.cultivationUnlocked = true;
  next.hasCultivationManual = true;
  next.openedManuals.push({
    id: `manual_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    itemId: item.id,
    name: techDef ? `${item.name} (${techDef.name})` : item.name,
    element: rolledElement,
    techniqueId: techId,
    manualTier: itemTier,
    matchesRoot,
    year: next.ageYears,
  });

  if (next.lifestyleId === 'chore' || next.lifestyleId === 'study' || next.lifestyleId === 'official_duty') {
    next.lifestyleId = 'meditate';
  }

  const elLabel = ELEMENT_LABELS[rolledElement];
  const resonanceText = matchesRoot
    ? `สอดคล้องกับรากปราณในกาย (+40% ความเร็วดูดซับปราณ)!`
    : 'แม้ต่างธาตุจากรากปราณหลัก แต่ก็เพียงพอขับเคลื่อนเส้นชีพจรปราณ!';
  const tierUpgradeNote = wasAlreadyUnlocked
    ? upgradedTier
      ? ` อัปเกรดหนังสือวิชารวมปราณเป็น "${tierMeta.label}" สำเร็จ!`
      : ` ดูดซับหลักการเพิ่มเติมจากวิชาระดับ "${tierMeta.label}"`
    : ` ใช้หนังสือวิชารวมปราณ "${tierMeta.label}" เปิดเส้นทางเซียนสำเร็จ!`;
  const abdicateNote = wasOfficial
    ? ' (สละตำแหน่งขุนนางราชสำนักอย่างถาวร เพราะผู้ฝึกเซียนไม่อาจเป็นขุนนางได้)'
    : '';

  next.logs = prependLog(next.logs, {
    id: `log_unseal_${Date.now()}`,
    year: next.ageYears,
    month: next.ageMonths,
    title: upgradedTier && wasAlreadyUnlocked
      ? `เลื่อนระดับหนังสือวิชารวมปราณ: ${tierMeta.label}`
      : `เปิดผนึกหนังสือวิชารวมปราณ (${tierMeta.label}): ธาตุ${elLabel}`,
    text: `ผนึกแห่ง "${item.name}" คลี่ออก! สุ่มได้วิชาสายธาตุ${elLabel} "${techDef?.name || elLabel}" ${resonanceText}${tierUpgradeNote}${abdicateNote}`,
    rarity: matchesRoot || newRank >= 3 ? 'legendary' : 'rare',
    category: 'หนังสือวิชารวมปราณ',
    isMajor: true,
    deltaSummary: [
      tierMeta.label,
      `ธาตุ${elLabel}`,
      matchesRoot ? 'เข้ากัน +40%' : 'เสริมชีพจรปราณ',
    ],
  });

  return syncUnlockedTitles(next);
}

export function useInventoryItem(state: GameState, itemId: string): GameState {
  const item = getItemById(itemId);
  const entry = state.inventory.find((i) => i.itemId === itemId);
  if (!item || !entry || entry.quantity <= 0) return state;

  if (item.effects?.unsealMysteryManual) {
    return unsealMysteryManual(state, itemId);
  }

  if (item.effects?.unlockSpiritPetId) {
    const res = unlockSpiritPet(state, item.effects.unlockSpiritPetId, 'egg');
    return res.nextState;
  }

  let next: GameState = {
    ...state,
    stats: { ...state.stats },
    inventory: state.inventory.map((e) => ({ ...e })),
    techniques: state.techniques.map((t) => ({ ...t })),
    logs: [...state.logs],
  };

  if (item.category === 'weapon') {
    next.equippedWeaponId = next.equippedWeaponId === item.id ? null : item.id;
    return next;
  }

  removeItemFromList(next.inventory, itemId, 1);

  const fx = item.effects || {};
  const details: string[] = [];

  if (fx.qi) {
    if (next.cultivationUnlocked) {
      const stage = CULTIVATION_STAGES[next.realmIndex];
      const itemResonance = Math.pow(Math.max(1, (stage.qiRequired || 260) / 260), 0.72);
      const scaledQi = Math.max(
        fx.qi,
        Math.min(Math.round(stage.qiRequired * 0.35), Math.round(fx.qi * itemResonance))
      );
      next.qi = Math.min(stage.qiRequired * 1.5, next.qi + scaledQi);
      details.push(`+${scaledQi.toLocaleString()} ปราณ`);
    } else {
      details.push('ยังไม่เปิดเส้นปราณจึงซึมซับปราณได้น้อย');
    }
  }
  if (fx.maxHealth) {
    next.maxHealth += fx.maxHealth;
    details.push(`+${fx.maxHealth} สุขภาพสูงสุด`);
  }
  if (fx.health) {
    next.health = Math.min(next.maxHealth, next.health + fx.health);
    details.push(`+${fx.health} สุขภาพ`);
  }
  if (fx.lifespan) {
    if (next.cultivationUnlocked) {
      next.maxLifespan += fx.lifespan;
      details.push(`+${fx.lifespan} ปีอายุขัย`);
    } else {
      const capped = Math.min(100, next.maxLifespan + fx.lifespan);
      next.maxLifespan = capped;
      details.push('บำรุงอายุขัยแห่งปุถุชน (สูงสุด 100 ปี)');
    }
  }
  if (fx.revealLifespan) {
    next.lifespanRevealed = true;
    details.push(`ล่วงรู้อายุขัยชะตาชีวิต (${next.maxLifespan} ปี)`);
  }
  if (fx.breakthroughBoost) {
    next.breakthroughPillBonus = Math.min(45, next.breakthroughPillBonus + fx.breakthroughBoost);
    details.push(`+${fx.breakthroughBoost}% โอกาสทะลวง`);
  }
  if (fx.stats) {
    for (const [k, v] of Object.entries(fx.stats)) {
      if (v) {
        next.stats[k as StatKey] += v;
      }
    }
    details.push('เพิ่มค่าพลังถาวร');
  }
  if (fx.unlockTechniqueId) {
    const tech = getTechniqueById(fx.unlockTechniqueId);
    const existingTech = next.techniques.find((t) => t.id === fx.unlockTechniqueId);
    if (tech && !existingTech) {
      next.techniques.push({ id: tech.id, level: 1, exp: 0 });
      details.push(`เรียนรู้วิชา ${tech.name}`);
    } else if (tech && existingTech) {
      existingTech.exp += 60;
      details.push(`เพิ่มความชำนาญ ${tech.name}`);
    }
  }

  next.logs = prependLog(next.logs, {
    id: `log_use_${Date.now()}_${++logIdCounter}`,
    year: next.ageYears,
    month: next.ageMonths,
    title: `ใช้งาน ${item.name}`,
    text: `ท่านใช้ "${item.name}" (${details.join(', ')})`,
    rarity: item.rarity,
    category: 'กระเป๋าสมบัติ',
    isMajor: Boolean(fx.revealLifespan),
    deltaSummary: details,
  });

  return syncUnlockedTitles(next);
}

export function getOfficialSalarySummary(state: GameState): {
  baseSalary: number;
  effectiveSalary: number;
  favorMultPct: number;
  branchBonusPct: number;
} {
  const rankMeta = state.officialRank > 0 ? getOfficialRankMeta(state.officialRank) : null;
  if (!rankMeta) {
    return { baseSalary: 0, effectiveSalary: 0, favorMultPct: 0, branchBonusPct: 0 };
  }
  const favor = state.imperialFavor ?? 50;
  const favorMult = favor >= 80 ? 1.2 : favor <= 25 ? 0.75 : 1.0;
  const branchMult = state.officialBranch === 'civil' ? 1.15 : 1.0;
  const effectiveSalary = Math.max(10, Math.round(rankMeta.monthlySalary * favorMult * branchMult));
  return {
    baseSalary: rankMeta.monthlySalary,
    effectiveSalary,
    favorMultPct: Math.round((favorMult - 1) * 100),
    branchBonusPct: Math.round((branchMult - 1) * 100),
  };
}

export function getImperialExamOdds(state: GameState, targetTier: Exclude<OfficialExamTier, 0>): {
  canAttempt: boolean;
  overAge: boolean;
  reason?: string;
  passChance: number;
  tierMeta: NonNullable<ReturnType<typeof getExamTierMeta>>;
} {
  const tierMeta = getExamTierMeta(targetTier)!;
  const eff = getEffectiveStats(state);
  if (state.ageYears < 15) {
    return { canAttempt: false, overAge: false, reason: 'ต้องอายุครบ 15 ปีขึ้นไป', passChance: 0, tierMeta };
  }
  if (state.ageYears > OFFICIAL_EXAM_MAX_AGE) {
    return {
      canAttempt: false,
      overAge: true,
      reason: `อายุเกินเกณฑ์สอบขุนนางแล้ว (เปิดสอบเฉพาะอายุ 15–${OFFICIAL_EXAM_MAX_AGE} ปี)`,
      passChance: 0,
      tierMeta,
    };
  }
  if (state.cultivationUnlocked && !state.dualPathGranted) {
    return {
      canAttempt: false,
      overAge: false,
      reason: 'ผู้ฝึกเซียนปกติไม่อาจเข้าสอบขุนนาง (ยกเว้นผู้ได้รับสิทธิ์สองเส้นทาง)',
      passChance: 0,
      tierMeta,
    };
  }
  if ((state.examTier ?? 0) >= targetTier) {
    return { canAttempt: false, overAge: false, reason: `สอบผ่าน ${tierMeta.shortName} แล้ว`, passChance: 100, tierMeta };
  }
  if ((state.examTier ?? 0) + 1 !== targetTier) {
    return { canAttempt: false, overAge: false, reason: 'ต้องสอบผ่านระดับก่อนหน้าเสียก่อน', passChance: 0, tierMeta };
  }
  if ((state.lastExamYear ?? -1) === state.ageYears) {
    return {
      canAttempt: false,
      overAge: false,
      reason: 'ปีนี้เข้าสอบไปแล้ว (เปิดสอบอีกครั้งเมื่ออายุเพิ่มขึ้นในรอบปีหน้า)',
      passChance: 0,
      tierMeta,
    };
  }
  if (tierMeta.requiresCapital && state.locationId !== 'golden_capital') {
    return {
      canAttempt: false,
      overAge: false,
      reason: 'ต้องเดินทางมาสอบ ณ เมืองหลวงดาราทอง เท่านั้น',
      passChance: 0,
      tierMeta,
    };
  }
  if (state.silver < tierMeta.silverFee) {
    return {
      canAttempt: false,
      overAge: false,
      reason: `ต้องใช้ค่าสมัครสอบ ${tierMeta.silverFee} ตำลึง`,
      passChance: 0,
      tierMeta,
    };
  }

  const wisdomDiff = eff.wisdom - tierMeta.minWisdom;
  const studyDiff = (state.studyScore ?? 0) - tierMeta.minStudyScore;
  if (wisdomDiff < -4 || studyDiff < -15) {
    return {
      canAttempt: true,
      overAge: false,
      reason: 'ปัญญาหรือคะแนนศึกษาเล่าเรียนยังไม่ถึงเกณฑ์แนะนำ (โอกาสสอบติดต่ำ)',
      passChance: Math.max(8, Math.min(26, 20 + wisdomDiff * 2 + Math.floor(studyDiff * 0.4))),
      tierMeta,
    };
  }

  let chance = 58 + wisdomDiff * 3.0 + studyDiff * 0.42 + (eff.luck - 10) * 0.5;
  if (state.locationId === 'bamboo_academy') chance += 6;
  chance = Math.max(10, Math.min(96, Math.round(chance)));
  return { canAttempt: true, overAge: false, passChance: chance, tierMeta };
}

export function attemptImperialExam(
  state: GameState,
  targetTier?: Exclude<OfficialExamTier, 0>
): GameState {
  const desiredTier = (targetTier ?? Math.min(3, (state.examTier ?? 0) + 1)) as Exclude<
    OfficialExamTier,
    0
  >;
  const odds = getImperialExamOdds(state, desiredTier);
  if (!odds.canAttempt) {
    return {
      ...state,
      logs: prependLog(state.logs, {
        id: `log_exam_blocked_${Date.now()}`,
        year: state.ageYears,
        month: state.ageMonths,
        title: `ไม่สามารถเข้าสอบ ${odds.tierMeta.shortName}`,
        text: odds.reason || 'เงื่อนไขยังไม่ครบถ้วน',
        rarity: 'common',
        category: 'การสอบขุนนาง',
        isMajor: false,
      }),
    };
  }

  const eff = getEffectiveStats(state);
  const passed = Math.random() * 100 <= odds.passChance;

  const next: GameState = {
    ...state,
    stats: { ...state.stats },
    silver: Math.max(0, state.silver - odds.tierMeta.silverFee),
    lastExamYear: state.ageYears,
    logs: [...state.logs],
  };

  if (passed) {
    next.examTier = desiredTier;
    if (next.officialRank === 0) {
      next.officialRank = 9;
      next.lastOfficialPromoteYear = next.ageYears;
      next.courtApproval = next.courtApproval ?? 55;
      next.imperialFavor = next.imperialFavor ?? 52;
      next.courtIntegrity = next.courtIntegrity ?? 25;
      if (!next.cultivationUnlocked) {
        next.lifestyleId = 'official_duty';
      }
    }
    if (next.locationId === 'golden_capital') {
      next.activeSceneOverride = 'exam_hall';
    }

    let silverReward = desiredTier === 1 ? 65 : desiredTier === 2 ? 190 : 320;
    let fameReward = desiredTier === 1 ? 25 : desiredTier === 2 ? 65 : 100;
    const meritReward = desiredTier === 1 ? 25 : desiredTier === 2 ? 70 : 120;
    let honorLabel = odds.tierMeta.shortName;

    if (desiredTier === 3) {
      const score = eff.wisdom * 1.4 + (next.studyScore ?? 0) * 0.45 + eff.charm * 0.6 + Math.random() * 25;
      let honor: OfficialExamHonor = 'jinshi';
      if (score >= 155) honor = 'zhuangyuan';
      else if (score >= 132) honor = 'bangyan';
      else if (score >= 112) honor = 'tanhua';

      next.examHonor = honor;
      const honorMeta = EXAM_HONOR_META[honor];
      honorLabel = honorMeta.label;
      silverReward = honorMeta.silverBonus;
      fameReward = honorMeta.fameBonus;
      next.imperialFavor = Math.min(100, (next.imperialFavor ?? 50) + 10 + honorMeta.rankBonus * 3);
      // Cap direct exam rank boost realistically: at most rank 7 (or rank 6 if age >= 26)
      if (honorMeta.rankBonus > 0 && next.officialRank > 7) {
        const capMinRank = next.ageYears >= 26 ? 6 : 7;
        const boosted = Math.max(capMinRank, next.officialRank - Math.min(2, honorMeta.rankBonus)) as OfficialRankLevel;
        if (boosted < next.officialRank) {
          next.officialRank = boosted;
          next.lastOfficialPromoteYear = next.ageYears;
        }
      }
    }

    next.silver += silverReward;
    next.fame += fameReward;
    next.officialMerit = (next.officialMerit ?? 0) + meritReward;
    next.stats.wisdom += 2;

    if (!next.activeCourtCaseId && next.officialRank > 0) {
      const r = next.officialRank as Exclude<OfficialRankLevel, 0>;
      const pool = IMPERIAL_COURT_CASES.filter((c) => r <= c.minRank && r >= c.maxRank);
      if (pool.length > 0) {
        next.activeCourtCaseId = pool[Math.floor(Math.random() * pool.length)].id;
      }
    }

    next.logs = prependLog(next.logs, {
      id: `log_exam_pass_${Date.now()}`,
      year: next.ageYears,
      month: next.ageMonths,
      title: `สอบผ่าน ${honorLabel}!`,
      text: `ด้วยปัญญา ${eff.wisdom} และความรู้ที่สั่งสม ท่านสอบผ่าน "${odds.tierMeta.name}" (${honorLabel}) เปิดสิทธิ์ตำแหน่ง ${odds.tierMeta.unlockRankRange}! (+${silverReward} ตำลึง, +${fameReward} ชื่อเสียง, +${meritReward} ผลงาน)`,
      rarity: desiredTier === 3 ? 'legendary' : desiredTier === 2 ? 'rare' : 'uncommon',
      category: 'ราชสำนัก',
      isMajor: true,
      deltaSummary: [honorLabel, `+${silverReward} ตำลึง`, `+${fameReward} ชื่อเสียง`],
    });
  } else {
    next.stats.wisdom += 1;
    next.studyScore = (next.studyScore ?? 0) + 8;
    next.logs = prependLog(next.logs, {
      id: `log_exam_fail_${Date.now()}`,
      year: next.ageYears,
      month: next.ageMonths,
      title: `พลาดหวังจากการสอบ ${odds.tierMeta.shortName}`,
      text: `การแข่งขันดุเดือดยิ่งนัก รอเปิดสนามสอบใหม่อีกครั้งในปีหน้า ระหว่างนี้ได้ทบทวนตำรา (+1 ปัญญา, +8 คะแนนความรู้)`,
      rarity: 'common',
      category: 'การสอบขุนนาง',
      isMajor: true,
      deltaSummary: ['+1 ปัญญา', '+8 คะแนนความรู้'],
    });
  }

  return syncUnlockedTitles(next);
}

export function getOfficialPromotionStatus(state: GameState): {
  canPromote: boolean;
  blockedReason: string | null;
  yearsSinceLastPromote: number;
  tenureCooldownYears: number;
  currentMeta: ReturnType<typeof getOfficialRankMeta>;
  nextMeta: ReturnType<typeof getOfficialRankMeta>;
} {
  const tenureCooldownYears = 2;
  const yearsSinceLastPromote = state.ageYears - (state.lastOfficialPromoteYear ?? -99);
  if ((state.cultivationUnlocked && !state.dualPathGranted) || state.officialRank <= 1) {
    return {
      canPromote: false,
      blockedReason: state.officialRank === 1 ? 'ถึงตำแหน่งสูงสุดแล้ว' : 'ไม่มีสิทธิ์เลื่อนขั้น',
      yearsSinceLastPromote,
      tenureCooldownYears,
      currentMeta: getOfficialRankMeta(state.officialRank),
      nextMeta: null,
    };
  }
  const currentMeta = getOfficialRankMeta(state.officialRank);
  const nextRank = (state.officialRank - 1) as OfficialRankLevel;
  const nextMeta = getOfficialRankMeta(nextRank);
  if (!currentMeta || !nextMeta) {
    return {
      canPromote: false,
      blockedReason: 'ไม่พบข้อมูลขั้นถัดไป',
      yearsSinceLastPromote,
      tenureCooldownYears,
      currentMeta,
      nextMeta,
    };
  }

  const eff = getEffectiveStats(state);
  let blockedReason: string | null = null;
  if (state.officialMerit < currentMeta.meritToPromote) {
    blockedReason = `สะสมผลงานให้ครบ ${currentMeta.meritToPromote}`;
  } else if ((state.examTier ?? 0) < nextMeta.requiredExamTier) {
    blockedReason = `ต้องสอบผ่าน ${getExamTierMeta(nextMeta.requiredExamTier)?.shortName} ก่อน`;
  } else if (state.ageYears < nextMeta.minAge) {
    blockedReason = `ต้องมีอายุอย่างน้อย ${nextMeta.minAge} ปี (อาวุโสราชการ)`;
  } else if (yearsSinceLastPromote < tenureCooldownYears) {
    const left = tenureCooldownYears - yearsSinceLastPromote;
    blockedReason = `ต้องรับราชการในขั้นปัจจุบันอีก ${left} ปีจึงขอเลื่อนขั้นได้`;
  } else if (eff.wisdom < nextMeta.minWisdom) {
    blockedReason = `ต้องมีปัญญาอย่างน้อย ${nextMeta.minWisdom}`;
  } else if ((state.imperialFavor ?? 50) < nextMeta.minFavor) {
    blockedReason = `ต้องมีความโปรดปรานอย่างน้อย ${nextMeta.minFavor}`;
  } else if ((state.courtApproval ?? 55) < nextMeta.minApproval) {
    blockedReason = `ต้องมีศรัทธาราษฎร์อย่างน้อย ${nextMeta.minApproval}`;
  }

  return {
    canPromote: blockedReason === null,
    blockedReason,
    yearsSinceLastPromote,
    tenureCooldownYears,
    currentMeta,
    nextMeta,
  };
}

export function promoteOfficialRank(state: GameState): GameState {
  const status = getOfficialPromotionStatus(state);
  if (!status.canPromote || !status.currentMeta || !status.nextMeta) {
    return state;
  }

  const nextRank = status.nextMeta.rank;
  const promoSilver = 120 + (10 - nextRank) * 45;
  const promoFame = 30 + (10 - nextRank) * 8;
  const next: GameState = {
    ...state,
    officialRank: nextRank,
    officialMerit: Math.max(0, state.officialMerit - status.currentMeta.meritToPromote),
    lastOfficialPromoteYear: state.ageYears,
    imperialFavor: Math.min(100, (state.imperialFavor ?? 50) + 6),
    stats: {
      ...state.stats,
      wisdom: state.stats.wisdom + 2,
    },
    silver: state.silver + promoSilver,
    fame: state.fame + promoFame,
    logs: prependLog(state.logs, {
      id: `log_promote_official_${Date.now()}`,
      year: state.ageYears,
      month: state.ageMonths,
      title: `รับพระราชโองการเลื่อนขั้นเป็น ${status.nextMeta.title}`,
      text: `ด้วยผลงานราชการ วัยวุฒิ และปัญญาอันโดดเด่น องค์จักรพรรดิจึงโปรดเกล้าฯ แต่งตั้งเป็น "${status.nextMeta.title}" เบี้ยหวัด ${status.nextMeta.monthlySalary} ตำลึง/เดือน (+${promoSilver} ตำลึง, +${promoFame} ชื่อเสียง, +2 ปัญญา)`,
      rarity: nextRank <= 3 ? 'legendary' : 'rare',
      category: 'ราชสำนัก',
      isMajor: true,
      deltaSummary: [`ขั้น ${nextRank}`, `+${promoSilver} ตำลึง`, `+${promoFame} ชื่อเสียง`, '+2 ปัญญา'],
    }),
  };
  return syncUnlockedTitles(next);
}

export function getActiveCourtCase(state: GameState): CourtCaseDefinition | null {
  if (!state.activeCourtCaseId) return null;
  return IMPERIAL_COURT_CASES.find((c) => c.id === state.activeCourtCaseId) || null;
}

export function drawCourtCase(state: GameState): GameState {
  if (state.officialRank <= 0 || (state.cultivationUnlocked && !state.dualPathGranted)) return state;
  const sameYear = (state.courtCasesLastYear ?? -1) === state.ageYears;
  const used = sameYear ? state.courtCasesUsedYear ?? 0 : 0;
  if (used >= 3) return state;
  if (state.activeCourtCaseId) return state;

  const rankNum = state.officialRank as Exclude<OfficialRankLevel, 0>;
  const pool = IMPERIAL_COURT_CASES.filter((c) => rankNum <= c.minRank && rankNum >= c.maxRank);
  const picked = (pool.length > 0 ? pool : IMPERIAL_COURT_CASES)[
    Math.floor(Math.random() * (pool.length > 0 ? pool.length : IMPERIAL_COURT_CASES.length))
  ];
  return {
    ...state,
    courtCasesLastYear: state.ageYears,
    courtCasesUsedYear: used,
    activeCourtCaseId: picked.id,
  };
}

export function resolveCourtCase(
  state: GameState,
  choiceId: string
): { nextState: GameState; message: string } {
  const courtCase = getActiveCourtCase(state);
  if (!courtCase || state.officialRank <= 0) {
    return { nextState: state, message: 'ยังไม่มีฎีการาชการรอพิจารณา' };
  }
  const choice = courtCase.choices.find((c) => c.id === choiceId);
  if (!choice) return { nextState: state, message: 'ไม่พบคำสั่งที่เลือก' };

  const eff = getEffectiveStats(state);
  if (choice.minWisdom && eff.wisdom < choice.minWisdom) {
    return { nextState: state, message: `ต้องใช้ปัญญาอย่างน้อย ${choice.minWisdom}` };
  }
  if (choice.minCharm && eff.charm < choice.minCharm) {
    return { nextState: state, message: `ต้องใช้เสน่ห์อย่างน้อย ${choice.minCharm}` };
  }
  if (choice.silverCost && state.silver < choice.silverCost) {
    return { nextState: state, message: `ต้องใช้เงิน ${choice.silverCost} ตำลึง` };
  }

  const sameYear = (state.courtCasesLastYear ?? -1) === state.ageYears;
  const used = sameYear ? state.courtCasesUsedYear ?? 0 : 0;
  const branch = state.officialBranch || 'civil';
  const meritBonus = branch === 'censor' ? Math.round(choice.meritDelta * 1.2) : choice.meritDelta;
  const fameBonus =
    branch === 'military' && choice.fameDelta > 0 ? Math.round(choice.fameDelta * 1.2) : choice.fameDelta;

  const next: GameState = {
    ...state,
    silver: Math.max(0, state.silver + choice.silverDelta),
    officialMerit: Math.max(0, (state.officialMerit ?? 0) + meritBonus),
    courtApproval: Math.max(0, Math.min(100, (state.courtApproval ?? 55) + choice.approvalDelta)),
    imperialFavor: Math.max(0, Math.min(100, (state.imperialFavor ?? 50) + choice.favorDelta)),
    courtIntegrity: Math.max(-100, Math.min(100, (state.courtIntegrity ?? 20) + choice.integrityDelta)),
    fame: Math.max(0, state.fame + fameBonus),
    karma: Math.max(-999, Math.min(999, (state.karma ?? 0) + choice.karmaDelta)),
    courtCasesLastYear: state.ageYears,
    courtCasesUsedYear: used + 1,
    activeCourtCaseId: null,
    logs: prependLog(state.logs, {
      id: `log_case_${courtCase.id}_${Date.now()}`,
      year: state.ageYears,
      month: state.ageMonths,
      title: `สะสางฎีกา: ${courtCase.title}`,
      text: `${choice.label} — ${choice.resultText}`,
      rarity: choice.styleTag === 'ผลประโยชน์' ? 'common' : 'uncommon',
      category: 'ราชสำนัก',
      isMajor: false,
      deltaSummary: [
        meritBonus ? `+${meritBonus} ผลงาน` : '',
        choice.silverDelta > 0 ? `+${choice.silverDelta} ตำลึง` : '',
        choice.approvalDelta !== 0 ? `${choice.approvalDelta > 0 ? '+' : ''}${choice.approvalDelta} ศรัทธา` : '',
      ].filter(Boolean),
    }),
  };

  return {
    nextState: syncUnlockedTitles(next),
    message: choice.resultText,
  };
}

export function conductProvincialRelief(state: GameState): { nextState: GameState; message: string } {
  if (state.officialRank <= 0 || (state.cultivationUnlocked && !state.dualPathGranted)) {
    return { nextState: state, message: 'ต้องดำรงตำแหน่งขุนนางก่อนจึงออกตรวจราษฎรได้' };
  }
  if ((state.officialReliefYear ?? -1) === state.ageYears) {
    return { nextState: state, message: 'ปีนี้ออกตรวจบรรเทาทุกข์ราษฎรแล้ว รอปีหน้า' };
  }
  const cost = Math.max(25, (10 - state.officialRank) * 20);
  if (state.silver < cost) {
    return { nextState: state, message: `ต้องใช้เงินจัดหาเสบียงบรรเทาทุกข์ ${cost} ตำลึง` };
  }

  const branchBonus = state.officialBranch === 'civil' ? 4 : 0;
  const approvalGain = 10 + branchBonus;
  const meritGain = 22 + (10 - state.officialRank) * 4;
  const next: GameState = {
    ...state,
    silver: state.silver - cost,
    officialMerit: (state.officialMerit ?? 0) + meritGain,
    courtApproval: Math.min(100, (state.courtApproval ?? 55) + approvalGain),
    imperialFavor: Math.min(100, (state.imperialFavor ?? 50) + 5),
    courtIntegrity: Math.min(100, (state.courtIntegrity ?? 20) + 6),
    karma: Math.min(999, (state.karma ?? 0) + 8),
    fame: state.fame + 14,
    officialReliefYear: state.ageYears,
    logs: prependLog(state.logs, {
      id: `log_relief_${Date.now()}`,
      year: state.ageYears,
      month: state.ageMonths,
      title: 'ออกตรวจราชการและบรรเทาทุกข์ราษฎร',
      text: `ท่านสละทรัพย์ ${cost} ตำลึงซื้อเสบียงแจกจ่ายชาวบ้าน (+${meritGain} ผลงาน, +${approvalGain} ศรัทธาราษฎร์, +5 ความโปรดปราน, +14 ชื่อเสียง)`,
      rarity: 'uncommon',
      category: 'ราชสำนัก',
      isMajor: false,
    }),
  };
  return {
    nextState: syncUnlockedTitles(next),
    message: `บรรเทาทุกข์สำเร็จ (+${approvalGain} ศรัทธา, +${meritGain} ผลงาน)`,
  };
}

export function attendImperialAudience(state: GameState): { nextState: GameState; message: string } {
  if (state.officialRank <= 0 || (state.cultivationUnlocked && !state.dualPathGranted)) {
    return { nextState: state, message: 'ต้องดำรงตำแหน่งขุนนางก่อน' };
  }
  if ((state.officialAudienceYear ?? -1) === state.ageYears) {
    return { nextState: state, message: 'ปีนี้เข้าเฝ้าถวายรายงานหน้าพระที่นั่งแล้ว' };
  }
  const eff = getEffectiveStats(state);
  const favorGain = 6 + Math.floor(eff.charm * 0.25) + ((state.courtApproval ?? 55) >= 70 ? 4 : 0);
  const meritGain = 15 + Math.floor(eff.wisdom * 0.35);
  const bonusSilver = state.officialRank <= 5 ? 35 + (6 - state.officialRank) * 15 : 0;

  const next: GameState = {
    ...state,
    imperialFavor: Math.min(100, (state.imperialFavor ?? 50) + favorGain),
    officialMerit: (state.officialMerit ?? 0) + meritGain,
    silver: state.silver + bonusSilver,
    fame: state.fame + 10,
    officialAudienceYear: state.ageYears,
    activeSceneOverride: state.locationId === 'golden_capital' ? 'throne_hall' : state.activeSceneOverride,
    logs: prependLog(state.logs, {
      id: `log_audience_${Date.now()}`,
      year: state.ageYears,
      month: state.ageMonths,
      title: 'เข้าเฝ้าถวายรายงานหน้าพระที่นั่ง',
      text: `ท่านกราบทูลสรุปผลงานราชการได้อย่างคล่องแคล่ว (+${favorGain} ความโปรดปราน, +${meritGain} ผลงาน${bonusSilver > 0 ? `, พระราชทาน +${bonusSilver} ตำลึง` : ''})`,
      rarity: bonusSilver > 0 ? 'rare' : 'uncommon',
      category: 'ราชสำนัก',
      isMajor: false,
    }),
  };
  return {
    nextState: syncUnlockedTitles(next),
    message: `เข้าเฝ้าสำเร็จ (+${favorGain} ความโปรดปราน, +${meritGain} ผลงาน)`,
  };
}

export function collectCorruptGraft(state: GameState): {
  nextState: GameState;
  exposed: boolean;
  message: string;
} {
  if (state.officialRank <= 0 || (state.cultivationUnlocked && !state.dualPathGranted)) {
    return { nextState: state, exposed: false, message: 'ต้องดำรงตำแหน่งขุนนางก่อน' };
  }
  if ((state.lastGraftYear ?? -1) === state.ageYears) {
    return {
      nextState: state,
      exposed: false,
      message: 'ปีนี้ยักย้ายส่วยภาษีไปแล้ว หากทำซ้ำทันทีจะถูกผู้ตรวจการจับได้ (รอปีถัดไป)',
    };
  }
  const rankScale = 10 - state.officialRank;
  const silverGain = 40 + rankScale * 30;
  const censorMitigation = state.officialBranch === 'censor' ? 10 : 0;
  const exposeRisk = Math.max(
    12,
    Math.min(75, 45 - Math.floor((state.imperialFavor ?? 50) * 0.35) + Math.max(0, -(state.courtIntegrity ?? 0)) * 0.25 - censorMitigation)
  );
  const exposed = Math.random() * 100 < exposeRisk;

  const next: GameState = {
    ...state,
    silver: state.silver + silverGain,
    lastGraftYear: state.ageYears,
    courtApproval: Math.max(0, (state.courtApproval ?? 55) - (exposed ? 16 : 9)),
    courtIntegrity: Math.max(-100, (state.courtIntegrity ?? 20) - 18),
    imperialFavor: Math.max(0, (state.imperialFavor ?? 50) - (exposed ? 20 : 4)),
    officialMerit: exposed ? Math.max(0, (state.officialMerit ?? 0) - 35) : state.officialMerit,
    karma: Math.max(-999, (state.karma ?? 0) - 14),
    logs: prependLog(state.logs, {
      id: `log_graft_${Date.now()}`,
      year: state.ageYears,
      month: state.ageMonths,
      title: exposed ? 'ถูกจับพิรุธรับสินบนในกรม!' : 'รับส่วยเงียบเข้ากระเป๋าส่วนตน',
      text: exposed
        ? `แม้ได้เงิน +${silverGain} ตำลึง แต่ผู้ตรวจการจับพิรุธบัญชีได้ทัน (-20 ความโปรดปราน, -35 ผลงาน, -16 ศรัทธาราษฎร์)`
        : `ท่านแอบยักย้ายส่วยภาษีได้เงิน +${silverGain} ตำลึง (-9 ศรัทธาราษฎร์, -18 ความซื่อสัตย์)`,
      rarity: exposed ? 'rare' : 'common',
      category: 'ราชสำนัก',
      isMajor: exposed,
    }),
  };

  return {
    nextState: syncUnlockedTitles(next),
    exposed,
    message: exposed
      ? `ถูกตรวจพบพิรุธ! (+${silverGain} ตำลึง แต่ -20 ความโปรดปราน)`
      : `รับส่วยสำเร็จ +${silverGain} ตำลึง`,
  };
}

export function switchOfficialBranch(state: GameState, branch: OfficialBranch): GameState {
  if (state.officialRank <= 0 || state.officialBranch === branch) return state;
  const meta = OFFICIAL_BRANCH_META.find((b) => b.id === branch);
  return {
    ...state,
    officialBranch: branch,
    logs: prependLog(state.logs, {
      id: `log_branch_${Date.now()}`,
      year: state.ageYears,
      month: state.ageMonths,
      title: `โยกย้ายสังกัด: ${meta?.shortName || branch}`,
      text: `ท่านย้ายสังกัดราชการเข้าสู่ "${meta?.name || branch}" (${meta?.bonusText || ''})`,
      rarity: 'common',
      category: 'ราชสำนัก',
      isMajor: false,
    }),
  };
}

export function resignOfficialPost(state: GameState): GameState {
  if (state.officialRank <= 0) return state;
  const next: GameState = {
    ...state,
    officialRank: 0,
    officialMerit: 0,
    activeCourtCaseId: null,
    lifestyleId: state.cultivationUnlocked
      ? 'meditate'
      : (state.merchantRank ?? 0) > 0
        ? 'merchant'
        : 'social',
    logs: prependLog(state.logs, {
      id: `log_resign_${Date.now()}`,
      year: state.ageYears,
      month: state.ageMonths,
      title: 'ทูลเกล้าฯ ขอลาออกจากตำแหน่งขุนนาง',
      text: `${state.characterName} วางตราหยกประจำตำแหน่งลงอย่างสง่างาม กลับคืนสู่ชีวิตอิสระไร้พันธนาการราชสำนัก`,
      rarity: 'uncommon',
      category: 'ราชสำนัก',
      isMajor: true,
    }),
  };
  return syncUnlockedTitles(next);
}

export function sellInventoryItem(state: GameState, itemId: string): GameState {
  const item = getItemById(itemId);
  const entry = state.inventory.find((i) => i.itemId === itemId);
  if (!item || !entry || entry.quantity <= 0) return state;

  const next: GameState = {
    ...state,
    inventory: state.inventory.map((e) => ({ ...e })),
    logs: [...state.logs],
  };

  if (next.equippedWeaponId === itemId && entry.quantity === 1) {
    next.equippedWeaponId = null;
  }

  removeItemFromList(next.inventory, itemId, 1);
  const talentMult = state.talentIds.includes('merchant_instinct') ? 1.15 : 1.0;
  const mMeta = (state.merchantRank ?? 0) > 0 ? getMerchantRankMeta(state.merchantRank ?? 0) : null;
  const rankMult = 1 + (mMeta?.sellBonusPct ?? 0) / 100;
  const sellStones = Math.max(1, Math.floor(item.priceStones * 0.45));
  const sellSilver = Math.max(2, Math.floor(item.priceSilver * 0.18 * talentMult * rankMult));
  next.spiritStones += sellStones;
  next.silver += sellSilver;

  next.logs = prependLog(next.logs, {
    id: `log_sell_${Date.now()}`,
    year: next.ageYears,
    month: next.ageMonths,
    title: `ขาย ${item.name}`,
    text: `นำ "${item.name}" ไปแลกเปลี่ยนที่ตลาด ได้รับ ${sellStones} หินวิญญาณ และ ${sellSilver} ตำลึง`,
    rarity: 'common',
    category: 'ค้าขาย',
    isMajor: false,
  });

  return next;
}

export function buyShopItem(state: GameState, itemId: string): GameState {
  const item = getItemById(itemId);
  if (!item || state.spiritStones < item.priceStones) return state;

  const next: GameState = {
    ...state,
    spiritStones: state.spiritStones - item.priceStones,
    inventory: state.inventory.map((e) => ({ ...e })),
    logs: [...state.logs],
  };
  addItemToList(next.inventory, itemId, 1);

  next.logs = prependLog(next.logs, {
    id: `log_buy_${Date.now()}`,
    year: next.ageYears,
    month: next.ageMonths,
    title: `ซื้อ ${item.name}`,
    text: `ท่านใช้ ${item.priceStones} หินวิญญาณ ซื้อ "${item.name}" จากหอสมบัติ`,
    rarity: item.rarity,
    category: 'ค้าขาย',
    isMajor: false,
  });

  return next;
}

export function syncUnlockedTitles(state: GameState, silent = false): GameState {
  const existingIds = Array.isArray(state.unlockedTitleIds) ? [...state.unlockedTitleIds] : [];
  const newlyUnlocked: string[] = [];

  for (const t of TITLES) {
    if (t.adminOnly) continue;
    if (!existingIds.includes(t.id) && t.checkUnlocked(state)) {
      existingIds.push(t.id);
      newlyUnlocked.push(t.name);
    }
  }

  if (newlyUnlocked.length === 0 && Array.isArray(state.unlockedTitleIds)) {
    return state;
  }

  let nextLogs = state.logs;
  if (!silent && newlyUnlocked.length > 0) {
    for (const titleName of newlyUnlocked) {
      nextLogs = prependLog(nextLogs, {
        id: `log_title_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        year: state.ageYears,
        month: state.ageMonths,
        title: `ปลดล็อกฉายาใหม่: ${titleName}`,
        text: `วีรกรรมและระดับพลังของท่านเป็นที่ประจักษ์ ได้รับฉายา "${titleName}" สามารถกดเปลี่ยนสวมใส่ได้จากแถบข้อมูลด้านบน`,
        rarity: 'rare',
        category: 'ฉายาเกียรติยศ',
        isMajor: true,
      });
    }
  }

  return {
    ...state,
    unlockedTitleIds: existingIds,
    logs: nextLogs,
  };
}

export function equipTitle(state: GameState, titleId: string): GameState {
  if (!titleId) {
    return {
      ...state,
      equippedTitleId: '',
      title: '',
    };
  }
  if (!state.unlockedTitleIds.includes(titleId)) return state;
  const def = getTitleById(titleId);
  if (!def) return state;
  return {
    ...state,
    equippedTitleId: def.id,
    title: def.name,
  };
}

export function applyAdminMutation(state: GameState, mutation: AdminMutationPayload): GameState {
  let next: GameState = {
    ...state,
    stats: { ...state.stats },
    inventory: state.inventory.map((e) => ({ ...e })),
    techniques: state.techniques.map((t) => ({ ...t })),
    unlockedTitleIds: [...(state.unlockedTitleIds || [])],
    logs: [...state.logs],
  };

  const actorLabel = mutation.byAdminName || 'ผู้ดูแลระบบ';
  let logText = '';

  if (mutation.type === 'edit_profile') {
    if (mutation.stats) {
      for (const key of ['body', 'wisdom', 'mind', 'charm', 'luck'] as StatKey[]) {
        const val = mutation.stats[key];
        if (typeof val === 'number' && Number.isFinite(val)) {
          next.stats[key] = Math.max(1, Math.min(99999, Math.floor(val)));
        }
      }
    }
    if (typeof mutation.silver === 'number' && Number.isFinite(mutation.silver)) {
      next.silver = Math.max(0, Math.floor(mutation.silver));
    }
    if (typeof mutation.spiritStones === 'number' && Number.isFinite(mutation.spiritStones)) {
      next.spiritStones = Math.max(0, Math.floor(mutation.spiritStones));
    }
    if (typeof mutation.fame === 'number' && Number.isFinite(mutation.fame)) {
      next.fame = Math.max(0, Math.floor(mutation.fame));
    }
    if (typeof mutation.maxHealth === 'number' && Number.isFinite(mutation.maxHealth)) {
      next.maxHealth = Math.max(50, Math.floor(mutation.maxHealth));
    }
    if (typeof mutation.health === 'number' && Number.isFinite(mutation.health)) {
      next.health = Math.max(1, Math.min(next.maxHealth, Math.floor(mutation.health)));
    }
    if (typeof mutation.qi === 'number' && Number.isFinite(mutation.qi)) {
      next.qi = Math.max(0, Math.floor(mutation.qi));
    }
    logText = `${actorLabel} ปรับปรุงข้อมูลตัวละครของท่านเรียบร้อยแล้ว`;
  } else if (mutation.type === 'spawn_item' && mutation.itemId) {
    const item = getItemById(mutation.itemId);
    const qty = Math.max(1, Math.min(99, Math.floor(mutation.quantity || 1)));
    if (item) {
      addItemToList(next.inventory, item.id, qty);
      logText = `${actorLabel} เสกไอเทม "${item.name}" x${qty} ส่งเข้ากระเป๋าท่านแล้ว`;
    }
  } else if (mutation.type === 'spawn_realm' && typeof mutation.realmIndex === 'number') {
    const clamped = Math.max(0, Math.min(CULTIVATION_STAGES.length - 1, Math.floor(mutation.realmIndex)));
    const targetStage = CULTIVATION_STAGES[clamped];
    next.cultivationUnlocked = true;
    next.hasCultivationManual = true;
    next.manualTier = 'law';
    // Admin realm-spawning grants Dual Path so character can hold BOTH Official Rank and Immortal Realm!
    next.dualPathGranted = true;
    if (!next.spiritRoot?.hasRoot) {
      next.spiritRoot = {
        inspected: true,
        hasRoot: true,
        elements: ['fire'],
        elementCount: 1,
        tierLabel: getSpiritRootTierLabel(1),
      };
    }
    next.realmIndex = clamped;
    next.qi = Math.min(next.qi, targetStage.qiRequired);
    if (clamped >= 35) {
      next.lawComprehension = Math.max(next.lawComprehension ?? 0, Math.min(100, (clamped - 33) * 3));
      next.essencePurity = Math.max(next.essencePurity ?? 0, Math.min(100, (clamped - 33) * 3));
    }
    if (clamped >= 56) {
      next.heavenDefiance = Math.max(next.heavenDefiance ?? 0, Math.min(100, (clamped - 55) * 10));
    }
    const totalStageLifespan = CULTIVATION_STAGES.slice(0, clamped + 1).reduce(
      (sum, st) => sum + (st.lifespanGain || 0),
      0
    );
    next.maxLifespan = Math.max(next.maxLifespan, 80 + totalStageLifespan);
    next.maxHealth = Math.max(next.maxHealth, 100 + clamped * 12);
    next.health = next.maxHealth;
    if (clamped >= IMMORTAL_REALM_INDEX) {
      next.lifespanRevealed = true;
      if (next.lockedAppearanceAge === null) {
        next.lockedAppearanceAge = next.ageYears;
      }
    }
    logText = `${actorLabel} เสกพลังทะลวงสู่ขั้น "${targetStage.fullName}" ให้แก่ท่าน! (ได้รับสิทธิ์พิเศษสามารถเป็นได้ทั้งขุนนางและเซียนพร้อมกัน)`;
  } else if (mutation.type === 'spawn_official_rank' && typeof mutation.officialRank === 'number') {
    const rank = Math.max(0, Math.min(9, Math.floor(mutation.officialRank))) as OfficialRankLevel;
    next.officialRank = rank;
    if (rank > 0) {
      const reqTier = rank <= 3 ? 3 : rank <= 6 ? 2 : 1;
      if ((next.examTier ?? 0) < reqTier) {
        next.examTier = reqTier as OfficialExamTier;
      }
      if (next.cultivationUnlocked) {
        next.dualPathGranted = true;
      } else {
        next.lifestyleId = 'official_duty';
      }
      const rMeta = getOfficialRankMeta(rank);
      logText = `${actorLabel} แต่งตั้งยศ "${rMeta?.title || `ขุนนางขั้น ${rank}`}" ให้แก่ท่าน${next.cultivationUnlocked ? ' (เปิดสิทธิ์ครองสองเส้นทาง เซียน + ขุนนาง)' : ''}!`;
    } else {
      logText = `${actorLabel} ถอดถอนตำแหน่งขุนนางของท่านออกแล้ว`;
    }
  } else if (mutation.type === 'spawn_technique' && mutation.techniqueId) {
    const tech = getTechniqueById(mutation.techniqueId);
    if (tech) {
      const existing = next.techniques.find((t) => t.id === tech.id);
      if (existing) {
        existing.level = tech.maxLevel;
        existing.exp = 0;
      } else {
        next.techniques.push({ id: tech.id, level: tech.maxLevel, exp: 0 });
      }
      logText = `${actorLabel} ถ่ายทอดเคล็ดวิชา "${tech.name}" ระดับสูงสุดให้แก่ท่าน!`;
    }
  } else if (mutation.type === 'spawn_title' && mutation.titleId) {
    const titleDef = getTitleById(mutation.titleId);
    if (titleDef) {
      if (!next.unlockedTitleIds.includes(titleDef.id)) {
        next.unlockedTitleIds.push(titleDef.id);
      }
      next.equippedTitleId = titleDef.id;
      next.title = titleDef.name;
      logText = `${actorLabel} ประทานฉายา "${titleDef.name}" ให้แก่ท่าน!`;
    }
  } else if (mutation.type === 'spawn_effect') {
    next.activeEffectId = mutation.effectId ?? null;
    logText = next.activeEffectId
      ? `${actorLabel} เสกเอฟเฟคพลังเซียนพิเศษลงบนตัวท่าน!`
      : `${actorLabel} ถอดเอฟเฟคพิเศษออกจากตัวท่าน`;
  } else if (mutation.type === 'set_origin' && mutation.originId) {
    const origin = ORIGINS.find((o) => o.id === mutation.originId);
    if (origin) {
      next.originId = origin.id;
      if (origin.id === 'imperial_royal') {
        const gender = next.appearance?.gender || 'male';
        if (!next.royalSuccession || !next.royalSuccession.isRoyal) {
          next.royalSuccession = createInitialRoyalSuccession(gender, next.ageYears);
        }
        const isMonarch =
          next.royalSuccession.royalRole === 'emperor' ||
          next.royalSuccession.royalRole === 'empress';
        next.locationId = isMonarch || next.ageYears >= 15 ? 'imperial_palace' : 'royal_bedchamber';
        next.activeSceneOverride = null;
        const royalTitleId = gender === 'female' ? 'title_royal_princess' : 'title_royal_prince';
        if (!next.unlockedTitleIds.includes(royalTitleId)) {
          next.unlockedTitleIds.push(royalTitleId);
        }
        if (
          next.royalSuccession.royalRole !== 'emperor' &&
          next.royalSuccession.royalRole !== 'empress'
        ) {
          next.equippedTitleId = royalTitleId;
          next.title = getTitleById(royalTitleId)?.name || '';
        }
        if (next.appearance && (!next.appearance.outfitIndex || next.appearance.outfitIndex < 4)) {
          next.appearance = {
            ...next.appearance,
            outfitId: 'royal',
            outfitIndex: gender === 'female' ? 5 : 4,
            outfitPrimaryColor: gender === 'female' ? '#0F766E' : '#9B1C28',
            outfitSecondaryColor: '#FFE07D',
          };
        }
        logText = `${actorLabel} ปรับชาติกำเนิดของท่านเป็น «${origin.name}» พร้อมอัญเชิญเข้าสู่เขตพระราชฐานดาราทอง!`;
      } else {
        next.royalSuccession = null;
        const royalTitleIds = new Set([
          'title_royal_prince',
          'title_royal_princess',
          'title_imperial_emperor',
          'title_imperial_empress',
        ]);
        next.unlockedTitleIds = next.unlockedTitleIds.filter((id) => !royalTitleIds.has(id));
        if (royalTitleIds.has(next.equippedTitleId)) {
          next.equippedTitleId = '';
          next.title = '';
        }
        if (next.locationId === 'imperial_palace' || next.locationId === 'royal_bedchamber') {
          next.locationId = origin.startingLocation;
          next.activeSceneOverride = null;
        }
        logText = `${actorLabel} ปรับชาติกำเนิดของท่านเป็น «${origin.name}» เรียบร้อยแล้ว`;
      }
    }
  } else if (mutation.type === 'spawn_spirit_root' && mutation.spiritRoot) {
    const validSet = new Set<ElementType>(ELEMENT_LIST);
    const cleanElements = Array.from(
      new Set((mutation.spiritRoot.elements || []).filter((el): el is ElementType => validSet.has(el)))
    );
    const hasRoot = Boolean(mutation.spiritRoot.hasRoot && cleanElements.length > 0);
    next.spiritRoot = {
      inspected: true,
      hasRoot,
      elements: hasRoot ? cleanElements : [],
      elementCount: hasRoot ? cleanElements.length : 0,
      tierLabel: getSpiritRootTierLabel(hasRoot ? cleanElements.length : 0),
    };
    next.openedManuals = (next.openedManuals || []).map((m) => ({
      ...m,
      matchesRoot: hasRoot && cleanElements.includes(m.element),
    }));
    if (hasRoot) {
      const elemLabels = cleanElements.map((el) => ELEMENT_LABELS[el]).join(' · ');
      logText = `${actorLabel} เสกรากปราณใหม่ให้ท่านเป็น «${next.spiritRoot.tierLabel}» (${elemLabels})!`;
    } else {
      logText = `${actorLabel} ปรับสถานะรากปราณของท่านเป็น "ไร้รากปราณ"`;
    }
  } else if (mutation.type === 'set_age_stage' && typeof mutation.ageYears === 'number') {
    const clampedAge = Math.max(0, Math.min(999, Math.floor(mutation.ageYears)));
    next.ageYears = clampedAge;
    next.ageMonths =
      typeof mutation.ageMonths === 'number' && Number.isFinite(mutation.ageMonths)
        ? Math.max(0, Math.min(11, Math.floor(mutation.ageMonths)))
        : 0;
    // Sync visual age immediately for both mortal and high-realm immortal characters
    if (next.cultivationUnlocked && next.realmIndex >= IMMORTAL_REALM_INDEX) {
      next.lockedAppearanceAge = clampedAge;
    } else {
      next.lockedAppearanceAge = null;
    }
    // Ensure lifespan cushion so setting elderly age never triggers instant old-age death
    if (next.maxLifespan < clampedAge + 20) {
      next.maxLifespan = clampedAge + 25;
    }
    const stageLabel =
      clampedAge <= 2
        ? 'วัยทารก'
        : clampedAge <= 8
          ? 'วัยเด็ก'
          : clampedAge <= 15
            ? 'วัยเยาว์'
            : clampedAge >= 55
              ? 'วัยชรา'
              : 'วัยผู้ใหญ่';
    logText = `${actorLabel} ปรับช่วงอายุของท่านเป็น ${clampedAge} ปี (${stageLabel}) เรียบร้อยแล้ว`;
  } else if (mutation.type === 'ban_state') {
    next.banInfo = mutation.banInfo && mutation.banInfo.banned ? mutation.banInfo : null;
    logText = next.banInfo
      ? `${actorLabel} ระงับบัญชี/ตัวละครของท่าน (${next.banInfo.reason})`
      : `${actorLabel} ปลดแบนให้ตัวละครของท่านแล้ว`;
  }

  if (logText) {
    next.logs = prependLog(next.logs, {
      id: `log_admin_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      year: next.ageYears,
      month: next.ageMonths,
      title: 'โองการจากผู้ดูแลระบบ',
      text: logText,
      rarity: 'legendary',
      category: 'ผู้ดูแลระบบ',
      isMajor: true,
    });
  }

  return syncUnlockedTitles(next, true);
}

export interface LocationAccessStatus {
  unlocked: boolean;
  reason?: string;
  unlockHint?: string;
}

export function getLocationAccessStatus(
  state: GameState,
  locMinRealm: number,
  locationId: LocationId
): LocationAccessStatus {
  const isRoyal = Boolean(state.royalSuccession?.isRoyal);
  const reqStage = CULTIVATION_STAGES[locMinRealm];

  if (locationId === 'royal_bedchamber') {
    if (isRoyal) return { unlocked: true };
    return {
      unlocked: false,
      reason: 'เฉพาะเชื้อพระวงศ์เท่านั้น',
      unlockHint: 'ต้องมีฐานะเชื้อพระวงศ์แห่งราชวงศ์ดาราทอง',
    };
  }

  if (locationId === 'imperial_palace') {
    const isHighOfficial = state.officialRank >= 1 && state.officialRank <= 5;
    const isStrongCultivator = state.cultivationUnlocked && state.realmIndex >= 15;
    if (isRoyal || isHighOfficial || Boolean(state.dualPathGranted) || isStrongCultivator) {
      return { unlocked: true };
    }
    const foundationStage = CULTIVATION_STAGES[15];
    return {
      unlocked: false,
      reason: `เฉพาะเชื้อพระวงศ์ ขุนนางขั้น 5 ขึ้นไป หรือผู้ฝึกตนขั้น ${foundationStage?.fullName || 'สร้างฐานปราณ · ขั้นต้น'}`,
      unlockHint: 'เลื่อนยศถึงขุนนางขั้น 5 · เจ้ากรมโยธา หรือบรรลุสร้างฐานปราณ',
    };
  }

  if (locationId === 'golden_capital') {
    if (
      (state.cultivationUnlocked && state.realmIndex >= locMinRealm) ||
      (state.examTier ?? 0) >= 1 ||
      state.officialRank > 0 ||
      (state.merchantRank ?? 0) >= 1 ||
      isRoyal ||
      Boolean(state.dualPathGranted)
    ) {
      return { unlocked: true };
    }
    return {
      unlocked: false,
      reason: `ต้องถึง ${reqStage?.fullName || 'รวบรวมลมปราณ · ระดับที่ 7'} หรือสอบผ่านวุฒิซิ่วไฉ / เป็นพ่อค้า / รับตำแหน่งขุนนาง`,
      unlockHint: 'สอบจอหงวนให้ผ่านระดับซิ่วไฉ เลือกเส้นทางพ่อค้า หรือฝึกตนถึงรวบรวมลมปราณระดับ 7',
    };
  }

  if (locMinRealm <= 0) {
    return { unlocked: true };
  }

  if (state.cultivationUnlocked && state.realmIndex >= locMinRealm) {
    return { unlocked: true };
  }

  return {
    unlocked: false,
    reason: !state.cultivationUnlocked
      ? `ต้องเปิดวิถีฝึกตนและถึง ${reqStage?.fullName || 'ขอบเขตที่กำหนด'}`
      : `ต้องถึง ${reqStage?.fullName || 'ขอบเขตที่กำหนด'}`,
  };
}

export function canVisitLocation(state: GameState, locMinRealm: number, locationId: LocationId): boolean {
  return getLocationAccessStatus(state, locMinRealm, locationId).unlocked;
}

function pickRandomMeadowEncounterEvent() {
  const pool = GAME_EVENTS.filter(
    (e) => e.sceneVisual === 'meadow' && e.choices && e.choices.length > 0
  );
  if (pool.length === 0) return null;
  return pool[Math.floor(Math.random() * pool.length)];
}

export function startTravelToLocation(
  state: GameState,
  locationId: LocationId,
  options?: {
    purpose?: string;
    sceneType?: TravelState['sceneType'];
    sceneOverride?: 'cave' | 'ruins' | 'auction' | 'exam_hall' | 'throne_hall' | 'meadow' | null;
    arrivalEventId?: string;
    startAuctionOnArrival?: TravelAuctionSpec;
    forceEvenIfSameLocation?: boolean;
  }
): GameState {
  const loc = LOCATIONS.find((l) => l.id === locationId);
  if (!loc || state.travelState) return state;

  const isAuctionMarketPass =
    Boolean(options?.startAuctionOnArrival) &&
    (locationId === 'village' ||
      locationId === 'bamboo_academy' ||
      locationId === 'golden_capital' ||
      locationId === 'alchemy_valley');

  if (!isAuctionMarketPass && !canVisitLocation(state, loc.minRealmIndex, locationId)) {
    return state;
  }
  if (
    state.locationId === locationId &&
    !options?.arrivalEventId &&
    !options?.startAuctionOnArrival &&
    !options?.forceEvenIfSameLocation
  ) {
    return state;
  }

  return {
    ...state,
    activeSceneOverride: null,
    travelState: {
      fromLocationId: state.locationId,
      toLocationId: locationId,
      purpose: options?.purpose || `เดินทางสู่ ${loc.name}`,
      progress: 0,
      sceneType: options?.sceneType || 'travel',
      sceneOverride: options?.sceneOverride ?? (options?.startAuctionOnArrival ? 'auction' : null),
      arrivalEventId: options?.arrivalEventId,
      startAuctionOnArrival: options?.startAuctionOnArrival,
    },
  };
}

export function advanceTravelStep(state: GameState): {
  nextState: GameState;
  arrived: boolean;
  triggeredChoice: boolean;
} {
  if (!state.travelState || state.pendingEvent || state.activeAuction) {
    return { nextState: state, arrived: false, triggeredChoice: false };
  }

  const travel = state.travelState;
  const travelPetBonus = getSpiritPetBonuses(state);
  const progressStep = Math.max(
    14,
    Math.round(14 * (1 + travelPetBonus.travelSpeedBonusPct / 100))
  );
  const nextProgress = Math.min(100, travel.progress + progressStep);

  if (nextProgress < 100) {
    // Regardless of social origin or realm, travelers have a chance to encounter the lotus meadow mid-journey
    if (
      travel.progress < 56 &&
      nextProgress >= 56 &&
      !travel.arrivalEventId &&
      !travel.startAuctionOnArrival &&
      !travel.sceneOverride &&
      Math.random() < 0.34
    ) {
      const meadowEvt = pickRandomMeadowEncounterEvent();
      if (meadowEvt && meadowEvt.choices) {
        return {
          nextState: {
            ...state,
            activeSceneOverride: 'meadow',
            travelState: {
              ...travel,
              progress: nextProgress,
            },
            monthsSinceChoiceEvent: 0,
            pendingEvent: {
              eventId: meadowEvt.id,
              title: meadowEvt.title,
              category: meadowEvt.category,
              rarity: meadowEvt.rarity,
              description: meadowEvt.description,
              sceneVisual: meadowEvt.sceneVisual,
              year: state.ageYears,
              month: state.ageMonths,
              choices: meadowEvt.choices,
            },
          },
          arrived: false,
          triggeredChoice: true,
        };
      }
    }

    return {
      nextState: {
        ...state,
        travelState: {
          ...travel,
          progress: nextProgress,
        },
      },
      arrived: false,
      triggeredChoice: false,
    };
  }

  // Arrived at destination!
  const destLoc = getLocationById(travel.toLocationId);
  let next: GameState = {
    ...state,
    locationId: travel.toLocationId,
    travelState: null,
    activeSceneOverride: travel.startAuctionOnArrival ? 'auction' : (travel.sceneOverride ?? null),
    logs: prependLog(state.logs, {
      id: `log_travel_${Date.now()}`,
      year: state.ageYears,
      month: state.ageMonths,
      title: travel.purpose,
      text: travel.startAuctionOnArrival
        ? `ท่านเดินทางมาถึง "${travel.startAuctionOnArrival.title}" ณ ${travel.startAuctionOnArrival.hostLocationName || destLoc.name} แล้ว! โคมทองแห่งหอประมูลกำลังสว่างไสวพร้อมเปิดประมูลสมบัติ`
        : `ท่านเดินทางมาถึง "${destLoc.name}" (${destLoc.regionTag}) ความเข้มข้นปราณ ${Math.round(destLoc.qiMultiplier * 100)}%`,
      rarity: travel.arrivalEventId || travel.startAuctionOnArrival ? 'uncommon' : 'common',
      category: travel.startAuctionOnArrival ? 'หอประมูล' : 'การเดินทาง',
      isMajor: Boolean(travel.arrivalEventId || travel.startAuctionOnArrival),
    }),
  };

  let triggeredChoice = false;
  if (travel.startAuctionOnArrival) {
    next.activeAuction = createAuctionSession(next, travel.startAuctionOnArrival);
    next.lastAuctionYear = next.ageYears;
    next.activeSceneOverride = 'auction';
    triggeredChoice = true;
  } else if (travel.arrivalEventId) {
    const evt = GAME_EVENTS.find((e) => e.id === travel.arrivalEventId);
    if (evt) {
      if (evt.choices && evt.choices.length > 0) {
        next.monthsSinceChoiceEvent = 0;
        next.pendingEvent = {
          eventId: evt.id,
          title: evt.title,
          category: evt.category,
          rarity: evt.rarity,
          description: evt.description,
          sceneVisual: evt.sceneVisual,
          year: next.ageYears,
          month: next.ageMonths,
          choices: evt.choices,
        };
        triggeredChoice = true;
      } else if (evt.autoOutcome) {
        const outcome = evt.autoOutcome(next);
        next = applyOutcome(next, outcome, evt.title, evt.rarity, evt.category, true);
      }
    }
  } else if (
    !travel.sceneOverride &&
    travel.toLocationId !== 'royal_bedchamber' &&
    travel.toLocationId !== 'imperial_palace' &&
    Math.random() < 0.22
  ) {
    const meadowEvt = pickRandomMeadowEncounterEvent();
    if (meadowEvt && meadowEvt.choices) {
      next.activeSceneOverride = 'meadow';
      next.monthsSinceChoiceEvent = 0;
      next.pendingEvent = {
        eventId: meadowEvt.id,
        title: meadowEvt.title,
        category: meadowEvt.category,
        rarity: meadowEvt.rarity,
        description: meadowEvt.description,
        sceneVisual: meadowEvt.sceneVisual,
        year: next.ageYears,
        month: next.ageMonths,
        choices: meadowEvt.choices,
      };
      triggeredChoice = true;
    }
  }

  return {
    nextState: syncUnlockedTitles(next),
    arrived: true,
    triggeredChoice,
  };
}

export function clearSceneOverride(state: GameState): GameState {
  if (!state.activeSceneOverride) return state;
  return {
    ...state,
    activeSceneOverride: null,
  };
}

export function travelToLocation(state: GameState, locationId: LocationId): GameState {
  const loc = LOCATIONS.find((l) => l.id === locationId);
  if (!loc || !canVisitLocation(state, loc.minRealmIndex, locationId) || state.locationId === locationId) return state;

  const moved: GameState = {
    ...state,
    locationId,
    activeSceneOverride: null,
    logs: prependLog(state.logs, {
      id: `log_travel_${Date.now()}`,
      year: state.ageYears,
      month: state.ageMonths,
      title: `เดินทางสู่ ${loc.name}`,
      text: `ท่านออกเดินทางมายัง "${loc.name}" (${loc.regionTag}) ความเข้มข้นปราณ ${Math.round(loc.qiMultiplier * 100)}%`,
      rarity: 'common',
      category: 'การเดินทาง',
      isMajor: false,
    }),
  };
  return syncUnlockedTitles(moved);
}

export function trainTechnique(state: GameState, techId: string): GameState {
  const lt = state.techniques.find((t) => t.id === techId);
  const tech = getTechniqueById(techId);
  if (!lt || !tech || lt.level >= tech.maxLevel || state.spiritStones < 3) return state;

  const next: GameState = {
    ...state,
    spiritStones: state.spiritStones - 3,
    techniques: state.techniques.map((t) => ({ ...t })),
    logs: [...state.logs],
  };

  const target = next.techniques.find((t) => t.id === techId)!;
  target.exp += 35 + Math.floor(state.stats.wisdom * 0.5);
  const reqExp = target.level * 50;
  let logText = `ท่านทุ่มเทฝึกฝน "${tech.name}" จนความชำนาญเพิ่มขึ้น`;
  if (target.exp >= reqExp) {
    target.exp = 0;
    target.level += 1;
    logText = `ท่านบรรลุ "${tech.name}" สู่ระดับที่ ${target.level}! ค่าพลังประจำวิชาเพิ่มขึ้น`;
  }

  next.logs = prependLog(next.logs, {
    id: `log_train_${Date.now()}`,
    year: next.ageYears,
    month: next.ageMonths,
    title: `ฝึกเคล็ดวิชา ${tech.name}`,
    text: logText,
    rarity: tech.rarity,
    category: 'เคล็ดวิชา',
    isMajor: false,
  });

  return next;
}

export type NpcInteractionAction =
  | 'talk'
  | 'gift'
  | 'gift_item'
  | 'study_together'
  | 'spar'
  | 'sworn'
  | 'mentor'
  | 'bond'
  | 'dual_cultivate'
  | 'conceive_heir'
  | 'reconcile';

const HEIR_MALE_NAMES = ['เฟิงชาง', 'เฟิงอวิ๋น', 'หลงเอ๋อร์', 'จื่อหาน', 'อวี้เฉิน', 'เซียวเหยา'];
const HEIR_FEMALE_NAMES = ['หลินซี', 'เสวี่ยหลาน', 'ชิงเหยา', 'ซินเยว่', 'อวิ๋นซู', 'มู่หลิง'];

export function scoutNpcEncounter(state: GameState): {
  nextState: GameState;
  encounteredNpc: Npc | null;
  limitReached: boolean;
} {
  const sameYear = state.lastEncounterYear === state.ageYears;
  const usedCount = sameYear ? state.encountersThisYear ?? 0 : 0;
  if (usedCount >= 3) {
    return { nextState: state, encounteredNpc: null, limitReached: true };
  }

  const next: GameState = {
    ...state,
    stats: { ...state.stats },
    npcs: state.npcs.map((n) => ({ ...n })),
    logs: [...state.logs],
    lastEncounterYear: state.ageYears,
    encountersThisYear: usedCount + 1,
  };

  const preferClassroom = next.lifestyleId === 'study' && next.ageYears >= 3;
  const loc = getLocationById(next.locationId);
  const unmetHere = next.npcs.filter((n) => !n.met && n.locationId === next.locationId);
  const unmetAny = next.npcs.filter((n) => !n.met);

  let targetNpc: Npc | null = null;
  if (unmetHere.length > 0 && (!preferClassroom || Math.random() < 0.45)) {
    targetNpc = unmetHere[Math.floor(Math.random() * unmetHere.length)];
    targetNpc.met = true;
    targetNpc.mood = 'ยินดีที่ได้พบ';
  } else if (!preferClassroom && unmetAny.length > 0 && Math.random() < 0.32 && next.npcs.length >= 16) {
    targetNpc = unmetAny[Math.floor(Math.random() * unmetAny.length)];
    targetNpc.met = true;
    targetNpc.mood = 'แปลกใจที่ได้พบ';
  } else {
    const realmName = next.cultivationUnlocked
      ? CULTIVATION_STAGES[next.realmIndex]?.fullName || 'รวบรวมลมปราณ'
      : 'คนธรรมดา';
    const procedural = generateProceduralNpcForLocation(
      next.locationId,
      next.ageYears,
      realmName,
      preferClassroom,
      next.npcs.length
    );
    next.npcs = [procedural, ...next.npcs];
    targetNpc = procedural;
  }

  next.stats.charm += 1;
  next.fame += 1;

  const sceneDesc = preferClassroom
    ? 'ห้องเรียนสำนักศึกษาอักษรศาสตร์'
    : next.locationId === 'village'
      ? 'ลานตลาดหมู่บ้านเมฆาอรุณ'
      : loc.name;

  next.logs = prependLog(next.logs, {
    id: `log_scout_${targetNpc.id}_${Date.now()}`,
    year: next.ageYears,
    month: next.ageMonths,
    title: `พบปะผู้คน ณ ${sceneDesc}: ${targetNpc.name}`,
    text: `ระหว่างเดินเที่ยวชมและพบปะผู้คน ณ ${sceneDesc} ท่านได้ทำความรู้จักกับ "${targetNpc.name}" (${targetNpc.role} · ${targetNpc.title}) (+1 เสน่ห์, +1 ชื่อเสียง)`,
    rarity: targetNpc.role === 'ผู้อาวุโส' || targetNpc.role === 'ผู้ฝึกตนลึกลับ' ? 'rare' : 'uncommon',
    category: preferClassroom ? 'ห้องเรียน' : 'ผู้คน',
    isMajor: false,
  });

  return {
    nextState: syncUnlockedTitles(next),
    encounteredNpc: targetNpc,
    limitReached: false,
  };
}

export function interactWithNpc(
  state: GameState,
  npcId: string,
  action: NpcInteractionAction,
  itemId?: string
): GameState {
  const npc = state.npcs.find((n) => n.id === npcId);
  if (!npc) return state;

  const next: GameState = {
    ...state,
    stats: { ...state.stats },
    inventory: state.inventory.map((e) => ({ ...e })),
    npcs: state.npcs.map((n) => ({ ...n })),
    heirs: (state.heirs || []).map((h) => ({ ...h })),
    logs: [...state.logs],
  };

  const target = next.npcs.find((n) => n.id === npcId)!;
  target.met = true;

  const faithfulBonus = Math.max(0, Math.round((next.personality?.faithful ?? 0) / 35));
  const jadeCharmBonus = next.talentIds.includes('jade_appearance') ? 2 : 0;

  if (action === 'talk') {
    if (target.lastInteractedYear === next.ageYears) {
      return next;
    }
    const gain = 6 + Math.floor(next.stats.charm * 0.25) + faithfulBonus + jadeCharmBonus;
    target.affinity = Math.min(100, target.affinity + gain);
    target.lastInteractedYear = next.ageYears;
    target.mood = target.isRival ? 'ระแวดระวัง' : target.affinity >= 60 ? 'สนิทสนม' : 'อารมณ์ดี';
    const talkReplies = target.isRival
      ? ['อย่าคิดว่าจะเอาชนะข้าได้ง่ายๆ จงหมั่นฝึกให้ดีเถิด!', 'วันหน้าบนเวทีประลอง ข้าจะพิสูจน์ว่าผู้ใดเหนือกว่า']
      : target.isFamily
        ? ['ดูแลสุขภาพด้วยนะ ไม่ว่าจะเหนื่อยเพียงใดบ้านเรายังรอเจ้าอยู่เสมอ', 'เห็นเจ้าเติบโตขึ้นทุกวัน พ่อแม่ก็พลอยอุ่นใจไปด้วย']
        : target.role === 'อาจารย์'
          ? ['ปัญญาเกิดจากการถามไถ่และฝึกตรึกตรอง วันนี้เจ้าเข้าใจเนื้อหาดีขึ้นมาก', 'อ่านตำราให้แตกฉานแล้วชื่อเสียงจะตามมาเอง']
          : [
              'ได้สนทนากับเจ้าวันนี้ทำให้จิตใจเบิกบานขึ้นมาก!',
              'หากมีเรื่องอันใดในตลาดหรือสำนัก ให้รีบบอกข้าได้ทุกเมื่อ',
            ];
    target.dialogueLine = talkReplies[Math.floor(Math.random() * talkReplies.length)];
    next.logs = prependLog(next.logs, {
      id: `log_npc_talk_${Date.now()}`,
      year: next.ageYears,
      month: next.ageMonths,
      title: `สนทนากับ ${target.name}`,
      text: `ท่านแลกเปลี่ยนเรื่องราวและสารทุกข์สุกดิบกับ ${target.name} ความสัมพันธ์เพิ่มขึ้น +${gain}`,
      rarity: 'common',
      category: 'ผู้คน',
      isMajor: false,
    });
  } else if (action === 'gift') {
    if (next.silver < 50 || target.lastGiftYear === next.ageYears) return next;
    next.silver -= 50;
    const gain = 14 + Math.floor(next.stats.charm * 0.2) + faithfulBonus + jadeCharmBonus;
    target.affinity = Math.min(100, target.affinity + gain);
    target.lastGiftYear = next.ageYears;
    target.mood = 'ปลาบปลื้ม';
    target.dialogueLine = 'ของฝากชิ้นนี้ถูกใจข้ายิ่งนัก ขอบใจน้ำใจของเจ้ามาก!';
    next.logs = prependLog(next.logs, {
      id: `log_npc_gift_${Date.now()}`,
      year: next.ageYears,
      month: next.ageMonths,
      title: `มอบของขวัญให้ ${target.name}`,
      text: `ท่านซื้อของฝากชั้นดีมูลค่า 50 ตำลึงมอบให้ ${target.name} ทำให้ความสัมพันธ์เพิ่มขึ้น +${gain}`,
      rarity: 'uncommon',
      category: 'ผู้คน',
      isMajor: false,
    });
  } else if (action === 'gift_item' && itemId) {
    if (target.lastGiftYear === next.ageYears) return next;
    const invEntry = next.inventory.find((e) => e.itemId === itemId && e.quantity > 0);
    const itemDef = getItemById(itemId);
    if (!invEntry || !itemDef) return next;
    if (next.equippedWeaponId === itemId && invEntry.quantity <= 1) return next;
    removeItemFromList(next.inventory, itemId, 1);

    const rarityGainMap = {
      common: 16,
      uncommon: 24,
      rare: 36,
      legendary: 50,
    } as const;
    const gain = rarityGainMap[itemDef.rarity] + faithfulBonus + jadeCharmBonus;
    target.affinity = Math.min(100, target.affinity + gain);
    target.lastGiftYear = next.ageYears;
    target.mood = itemDef.rarity === 'legendary' || itemDef.rarity === 'rare' ? 'ซาบซึ้งยิ่งนัก' : 'ยินดี';
    target.dialogueLine = `โอ้โห! "${itemDef.name}" ช่างล้ำค่านัก ข้าขอรับน้ำใจนี้ไว้ด้วยความซาบซึ้ง!`;
    next.logs = prependLog(next.logs, {
      id: `log_npc_gift_item_${Date.now()}`,
      year: next.ageYears,
      month: next.ageMonths,
      title: `มอบ "${itemDef.name}" ให้ ${target.name}`,
      text: `ท่านมอบ "${itemDef.name}" จากถุงเฉียนคุนให้ ${target.name} ความสัมพันธ์พุ่งขึ้น +${gain}`,
      rarity: itemDef.rarity,
      category: 'ผู้คน',
      isMajor: itemDef.rarity === 'rare' || itemDef.rarity === 'legendary',
    });
  } else if (action === 'study_together') {
    if (target.isRival || target.lastStudyYear === next.ageYears) return next;
    const bonusStudy = target.role === 'อาจารย์' ? 10 : target.isClassmate || target.role === 'เพื่อนร่วมชั้น' ? 8 : 6;
    next.studyScore = (next.studyScore ?? 0) + bonusStudy;
    next.stats.wisdom += 1;
    target.affinity = Math.min(100, target.affinity + 7);
    target.lastStudyYear = next.ageYears;
    target.mood = 'ใฝ่รู้';
    target.dialogueLine = 'การร่วมกันขบคิดตำราเช่นนี้ช่วยให้มองเห็นแง่มุมใหม่ได้ดียิ่งขึ้น!';
    next.logs = prependLog(next.logs, {
      id: `log_npc_study_${Date.now()}`,
      year: next.ageYears,
      month: next.ageMonths,
      title: `ร่วมศึกษาตำรากับ ${target.name}`,
      text: `ท่านและ ${target.name} ร่วมอ่านและถกปัญญาในห้องเรียน (+${bonusStudy} คะแนนความรู้, +1 ปัญญา, +7 ความสัมพันธ์)`,
      rarity: 'uncommon',
      category: 'ห้องเรียน',
      isMajor: false,
    });
  } else if (action === 'spar') {
    if (target.lastSparYear === next.ageYears) return next;
    const stage = CULTIVATION_STAGES[next.realmIndex] || CULTIVATION_STAGES[0];
    const qiReward = next.cultivationUnlocked
      ? Math.max(45, Math.round(stage.qiRequired * 0.02))
      : 0;
    if (qiReward > 0) {
      next.qi = Math.min(stage.qiRequired * 1.4, next.qi + qiReward);
    }
    next.stats.body += 1;
    target.lastSparYear = next.ageYears;
    target.affinity = Math.min(100, target.affinity + (target.isRival ? 4 : 7));
    target.mood = 'ฮึกเหิม';
    target.dialogueLine = 'กระบวนท่าของเจ้ารวดเร็วและเฉียบคมขึ้นกว่าครั้งก่อนมาก!';
    next.logs = prependLog(next.logs, {
      id: `log_npc_spar_${Date.now()}`,
      year: next.ageYears,
      month: next.ageMonths,
      title: `ประลองแลกเปลี่ยนกับ ${target.name}`,
      text: `ท่านและ ${target.name} ประลองฝีมือกันอย่างดุเดือด ได้รับ ${qiReward > 0 ? `+${qiReward.toLocaleString()} ปราณ และ ` : ''}+1 กายา`,
      rarity: 'uncommon',
      category: 'ประลอง',
      isMajor: false,
    });
  } else if (action === 'sworn') {
    if (target.affinity < 60 || target.isSworn || target.isFamily || target.isSpouse || target.isRival) {
      return next;
    }
    target.isSworn = true;
    target.role = 'พี่น้องร่วมสาบาน';
    target.affinity = Math.min(100, target.affinity + 12);
    target.mood = 'ภักดีดุจพี่น้อง';
    target.dialogueLine = 'ตั้งแต่วันนี้เป็นต้นไป แม้ฟ้าถล่มดินทลาย พวกเราก็จะร่วมฟันฝ่าไปด้วยกัน!';
    next.fame += 12;
    next.stats.charm += 2;
    next.logs = prependLog(next.logs, {
      id: `log_npc_sworn_${Date.now()}`,
      year: next.ageYears,
      month: next.ageMonths,
      title: `สาบานเป็นพี่น้องร่วมสาบานกับ ${target.name}`,
      text: `ท่ามกลางควันธูปและสุราไห ท่านและ ${target.name} กรีดเลือดสาบานเป็นพี่น้องร่วมสาบานตลอดชีวิต (+12 ชื่อเสียง, +2 เสน่ห์)!`,
      rarity: 'rare',
      category: 'ความสัมพันธ์',
      isMajor: true,
    });
  } else if (action === 'mentor') {
    if (
      target.affinity < 45 ||
      target.isMaster ||
      target.isFamily ||
      target.isSpouse ||
      (target.role !== 'ผู้อาวุโส' && target.role !== 'อาจารย์' && target.role !== 'ผู้ฝึกตนลึกลับ')
    ) {
      return next;
    }
    target.isMaster = true;
    target.affinity = Math.min(100, target.affinity + 12);
    target.mood = 'ภาคภูมิใจในศิษย์';
    target.dialogueLine = 'ตั้งแต่นี้เจ้าคือศิษย์ในสายของข้า จงหมั่นเพียรอย่าทำให้สายวิชาเสื่อมเสีย!';
    next.stats.wisdom += 2;
    if (next.cultivationUnlocked) {
      const stage = CULTIVATION_STAGES[next.realmIndex] || CULTIVATION_STAGES[0];
      const mentorQi = Math.max(60, Math.round(stage.qiRequired * 0.04));
      next.qi = Math.min(stage.qiRequired * 1.4, next.qi + mentorQi);
    }
    next.logs = prependLog(next.logs, {
      id: `log_npc_mentor_${Date.now()}`,
      year: next.ageYears,
      month: next.ageMonths,
      title: `ยกน้ำชาคารวะ ${target.name} เป็นอาจารย์`,
      text: `ท่านคุกเข่ายกน้ำชากราบ ${target.name} เป็นอาจารย์ชี้แนะวิถี ได้รับ +2 ปัญญา${next.cultivationUnlocked ? ' และพลังปราณอันบริสุทธิ์' : ''}!`,
      rarity: 'rare',
      category: 'ศิษย์อาจารย์',
      isMajor: true,
    });
  } else if (action === 'bond') {
    if (next.ageYears < 16 || target.affinity < 75 || target.isSpouse || target.isFamily || target.isRival) {
      return next;
    }
    target.isSpouse = true;
    target.role = 'คู่ครอง';
    target.affinity = 100;
    target.mood = 'เปี่ยมรัก';
    target.dialogueLine = 'ไม่ว่าทางข้างหน้าจะเป็นมนุษย์หรือเซียน ข้ายินดีเดินเคียงข้างเจ้าไปชั่วนิรันดร์';
    next.fame += 25;
    next.stats.mind += 3;
    next.logs = prependLog(next.logs, {
      id: `log_npc_bond_${Date.now()}`,
      year: next.ageYears,
      month: next.ageMonths,
      title: `ผูกวาสนาร่วมวิถีกับ ${target.name}`,
      text: `ใต้แสงจันทร์อันงดงาม ท่านและ ${target.name} สาบานเป็นคู่ครองร่วมเดินทางเคียงบ่าเคียงไหล่ชั่วนิรันดร์!`,
      rarity: 'legendary',
      category: 'ความสัมพันธ์',
      isMajor: true,
    });
  } else if (action === 'dual_cultivate') {
    if (!target.isSpouse || !next.cultivationUnlocked || target.lastDualCultivateYear === next.ageYears) {
      return next;
    }
    const stage = CULTIVATION_STAGES[next.realmIndex] || CULTIVATION_STAGES[0];
    const baseDualQi = 95 + next.realmIndex * 28 + Math.floor(next.stats.mind * 1.5);
    const qiGain = Math.max(baseDualQi, Math.round(stage.qiRequired * 0.08));
    next.qi = Math.min(stage.qiRequired * 1.4, next.qi + qiGain);
    next.stats.mind += 1;
    target.lastDualCultivateYear = next.ageYears;
    target.mood = 'หลอมรวมจิตวิญญาณ';
    target.dialogueLine = 'ปราณหยินหยางของพวกเราประสานกันอย่างลงตัวยิ่งนัก พลังบริสุทธิ์หลั่งไหลไม่ขาดสาย!';
    next.logs = prependLog(next.logs, {
      id: `log_npc_dual_${Date.now()}`,
      year: next.ageYears,
      month: next.ageMonths,
      title: `บำเพ็ญเพียรคู่กับ ${target.name}`,
      text: `ท่านและคู่ครอง ${target.name} ร่วมประสานปราณหยินหยางอย่างลึกซึ้ง ได้รับ +${qiGain.toLocaleString()} ปราณ และ +1 จิตใจ!`,
      rarity: 'rare',
      category: 'บำเพ็ญคู่',
      isMajor: false,
    });
  } else if (action === 'conceive_heir') {
    if (
      !target.isSpouse ||
      next.ageYears < 18 ||
      (next.heirs?.length ?? 0) >= 3 ||
      next.lastConceiveYear === next.ageYears
    ) {
      return next;
    }
    next.lastConceiveYear = next.ageYears;
    const gender: 'male' | 'female' = Math.random() < 0.5 ? 'male' : 'female';
    const namePool = gender === 'male' ? HEIR_MALE_NAMES : HEIR_FEMALE_NAMES;
    const baseChildName = namePool[(next.heirs?.length ?? 0) % namePool.length];
    const hasRootChance = next.cultivationUnlocked ? 0.85 : 0.35;
    const hasHeirRoot = Math.random() < hasRootChance;
    const heirRootLabels = ['รากปราณสวรรค์', 'รากปราณคู่บริสุทธิ์', 'รากปราณสามธาตุ', 'รากปราณสี่ธาตุ'];
    const heirTalentLabels = ['อัจฉริยะเหนือสามัญ', 'ปัญญาเฉียบแหลม', 'กายาแกร่งกล้า', 'วาสนาชะตาฟ้า'];
    const newHeir: HeirRecord = {
      id: `heir_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: `${baseChildName}`,
      gender,
      birthYear: next.ageYears,
      ageYears: 0,
      talentLabel: heirTalentLabels[Math.floor(Math.random() * heirTalentLabels.length)],
      spiritRootSummary: hasHeirRoot
        ? heirRootLabels[Math.floor(Math.random() * heirRootLabels.length)]
        : 'ยังไม่ปรากฏรากปราณ',
      affinity: 85,
      lastTrainedYear: next.ageYears,
    };
    next.heirs = [...(next.heirs || []), newHeir];
    next.fame += 15;
    target.mood = 'เปี่ยมสุข';
    target.dialogueLine = `ลูกของเรา "${newHeir.name}" ลืมตาดูโลกแล้ว! ช่างน่ารักและเปี่ยมด้วยความหวังยิ่งนัก`;
    next.logs = prependLog(next.logs, {
      id: `log_heir_birth_${newHeir.id}`,
      year: next.ageYears,
      month: next.ageMonths,
      title: `กำเนิดทายาทแห่งตระกูล: ${newHeir.name}`,
      text: `ท่านและ ${target.name} ให้กำเนิด${gender === 'male' ? 'บุตรชาย' : 'บุตรสาว'} นามว่า "${newHeir.name}" (${newHeir.talentLabel} · ${newHeir.spiritRootSummary})!`,
      rarity: 'legendary',
      category: 'ทายาท',
      isMajor: true,
    });
  } else if (action === 'reconcile') {
    if (!target.isRival && target.affinity >= 10) return next;
    const cost = Math.max(20, 80 - Math.min(40, Math.floor(next.stats.charm * 0.6)));
    if (next.silver < cost) return next;
    next.silver -= cost;
    target.affinity = Math.min(100, target.affinity + 26);
    if (target.affinity >= 20) {
      target.isRival = false;
      target.role = 'สหายร่วมสำนัก';
      target.mood = 'ยอมรับฝีมือ';
      target.dialogueLine = 'เรื่องในอดีตให้แล้วต่อกันไปเถิด นับจากนี้พวกเราเป็นมิตรสหายกัน!';
    } else {
      target.mood = 'ท่าทีอ่อนลง';
      target.dialogueLine = 'แม้ข้าจะยังไม่ลืมความแค้นเดิมทั้งหมด แต่ก็ขอนับถือใจกว้างของเจ้า';
    }
    next.logs = prependLog(next.logs, {
      id: `log_npc_reconcile_${Date.now()}`,
      year: next.ageYears,
      month: next.ageMonths,
      title: `เจรจาสงบศึกกับ ${target.name}`,
      text: `ท่านเชิญ ${target.name} ร่วมดื่มชาเจรจาปรับความเข้าใจ (ใช้ ${cost} ตำลึง) ความสัมพันธ์เพิ่มขึ้นเป็น ${target.affinity}`,
      rarity: 'uncommon',
      category: 'ผู้คน',
      isMajor: false,
    });
  }

  return syncUnlockedTitles(next);
}

export function interactWithHeir(
  state: GameState,
  heirId: string,
  action: 'nurture' | 'teach'
): GameState {
  const heirs = state.heirs || [];
  const target = heirs.find((h) => h.id === heirId);
  if (!target || target.lastTrainedYear === state.ageYears) return state;

  const next: GameState = {
    ...state,
    stats: { ...state.stats },
    heirs: heirs.map((h) => ({ ...h })),
    logs: [...state.logs],
  };

  const nextHeir = next.heirs!.find((h) => h.id === heirId)!;
  nextHeir.lastTrainedYear = next.ageYears;
  nextHeir.affinity = Math.min(100, nextHeir.affinity + 8);

  if (action === 'nurture') {
    next.stats.mind += 1;
    next.fame += 4;
    next.logs = prependLog(next.logs, {
      id: `log_heir_nurture_${Date.now()}`,
      year: next.ageYears,
      month: next.ageMonths,
      title: `ดูแลอบรม ${nextHeir.name}`,
      text: `ท่านใช้เวลาเล่านิทานและดูแล "${nextHeir.name}" อย่างใกล้ชิด (+8 ความผูกพัน, +1 จิตใจ, +4 ชื่อเสียง)`,
      rarity: 'common',
      category: 'ทายาท',
      isMajor: false,
    });
  } else {
    next.stats.wisdom += 1;
    next.studyScore = (next.studyScore ?? 0) + 5;
    next.fame += 6;
    next.logs = prependLog(next.logs, {
      id: `log_heir_teach_${Date.now()}`,
      year: next.ageYears,
      month: next.ageMonths,
      title: `ถ่ายทอดความรู้แก่ ${nextHeir.name}`,
      text: `ท่านสอนอักษรและเคล็ดวิชาพื้นฐานแก่ "${nextHeir.name}" (+8 ความผูกพัน, +1 ปัญญา, +6 ชื่อเสียง)`,
      rarity: 'uncommon',
      category: 'ทายาท',
      isMajor: false,
    });
  }

  return syncUnlockedTitles(next);
}

export function enterDemonicPath(state: GameState): GameState {
  if (!state.cultivationUnlocked) return state;
  if (state.cultivationPath === 'demonic') {
    return syncUnlockedTitles(state);
  }
  const next: GameState = {
    ...state,
    cultivationPath: 'demonic',
    redemptionStoryStage: state.redemptionStoryStage === 3 ? 0 : state.redemptionStoryStage ?? 0,
    officialRank: state.dualPathGranted ? state.officialRank : 0,
    officialMerit: state.dualPathGranted ? state.officialMerit : 0,
    karma: Math.min(state.karma ?? 0, -15),
    logs: prependLog(state.logs, {
      id: `log_demonic_enter_${Date.now()}`,
      year: state.ageYears,
      month: state.ageMonths,
      title: 'ก้าวเข้าสู่เส้นทาง "วิถีมาร"',
      text: `${state.characterName} ละทิ้งกฎเกณฑ์คุณธรรมจอมปลอม ก้าวเข้าสู่เส้นทางวิถีมารเพื่อเร่งความเร็วปราณ ปลดล็อกฉายา «มาร» ทันที!`,
      rarity: 'rare',
      category: 'วิถีมาร',
      isMajor: true,
    }),
  };
  return syncUnlockedTitles(next);
}

export function setLifestyle(state: GameState, lifestyleId: LifestyleId): GameState {
  if (lifestyleId === 'chore' && state.ageYears >= 18) return state;
  const def = LIFESTYLES.find((l) => l.id === lifestyleId);
  if (!def) return state;
  if (def.requiresCultivator && !state.cultivationUnlocked) return state;
  if (def.requiresOfficial && ((state.cultivationUnlocked && !state.dualPathGranted) || state.officialRank <= 0)) {
    return state;
  }
  if (def.requiresMerchant && (state.merchantRank ?? 0) <= 0) {
    return state;
  }

  const updated: GameState = {
    ...state,
    lifestyleId,
  };
  if (lifestyleId === 'demonic_cultivation' && state.cultivationPath !== 'demonic') {
    return enterDemonicPath(updated);
  }
  return syncUnlockedTitles(updated);
}

export function startMerchantCareer(state: GameState): GameState {
  if (state.ageYears < 15) return state;
  if ((state.merchantRank ?? 0) > 0) return state;
  if (state.officialRank > 0 && !state.dualPathGranted) return state;

  const next: GameState = {
    ...state,
    stats: { ...state.stats, charm: state.stats.charm + 2, wisdom: state.stats.wisdom + 1 },
    inventory: state.inventory.map((e) => ({ ...e })),
    merchantRank: 1,
    merchantExp: 0,
    declinedOfficialExam: true,
    lifestyleId: state.cultivationUnlocked ? state.lifestyleId : 'merchant',
    logs: [...state.logs],
  };

  if (!next.inventory.some((i) => i.itemId === 'weapon_merchant_abacus')) {
    addItemToList(next.inventory, 'weapon_merchant_abacus', 1);
  }

  next.logs = prependLog(next.logs, {
    id: `log_start_merchant_${Date.now()}`,
    year: next.ageYears,
    month: next.ageMonths,
    title: 'เปิดเส้นทางพ่อค้าแห่งทวีปดาราคราม!',
    text: `${next.characterName} ตัดสินใจไม่พึ่งพาเส้นทางราชการ หันมาตั้งแผงค้าและเดินคาราวานสร้างฐานะด้วยตนเอง (+2 เสน่ห์, +1 ปัญญา, ปลดล็อกวิถี "ค้าขายเดินคาราวาน" และสิทธิ์เข้าเมืองหลวงดาราทอง)`,
    rarity: 'rare',
    category: 'เส้นทางพ่อค้า',
    isMajor: true,
  });

  return syncUnlockedTitles(next);
}

const AUCTION_RIVAL_NAMES = [
  'เถ้าแก่ซุนแห่งหอการค้าเหนือ',
  'คุณชายเฟิงตระกูลเศรษฐี',
  'ผู้อาวุโสลึกลับเสื้อคลุมดำ',
  'แม่นางหลิวแห่งหอหยก',
  'พ่อค้าผ้าไหมเมืองหลวง',
  'จอมยุทธ์พเนจรหมวกสาน',
  'ตัวแทนสำนักเพลิงสุริยัน',
  'เจ้าสำนักหอโอสถบูรพา',
];

function pickUniqueIds(pool: string[], count: number, rng: () => number): string[] {
  const valid = pool.filter((id) => Boolean(getItemById(id)));
  const copy = [...valid];
  const picked: string[] = [];
  while (picked.length < count && copy.length > 0) {
    const idx = Math.floor(rng() * copy.length);
    picked.push(copy.splice(idx, 1)[0]);
  }
  return picked;
}

export function createAuctionSession(
  state: GameState,
  spec: TravelAuctionSpec,
  rng: () => number = Math.random
): AuctionSessionState {
  const regionalSilverPool = [
    'pill_healing_jade',
    'pill_vitality_elixir',
    'pill_clear_mind_dew',
    'herb_moon_petal',
    'herb_frost_orchid',
    'ore_star_silver',
    'weapon_iron_sword',
    'weapon_merchant_abacus',
    'weapon_crimson_saber',
    'treasure_merchant_seal',
    'treasure_beast_core',
  ];
  const regionalStonePool = [
    'pill_foundation_dew',
    'weapon_jade_flute',
    'manual_merchant_ledger',
    'treasure_spirit_pearl',
    'manual_conceal_qi',
  ];

  const imperialSilverPool = [
    'weapon_merchant_abacus',
    'weapon_phoenix_fan',
    'treasure_merchant_seal',
    'treasure_spirit_pearl',
    'manual_merchant_ledger',
    'pill_clear_mind_dew',
    'ore_void_obsidian',
    'herb_frost_orchid',
  ];
  const imperialStonePool = [
    'pill_star_breakthrough',
    'pill_blood_lotus_demonic',
    'pill_dragon_marrow',
    'weapon_azure_lotus_sword',
    'weapon_shadow_demonic_blade',
    'ore_celestial_gold',
    'treasure_demonic_talisman',
    'manual_fate_reading',
    'herb_soul_lotus_seed',
    'item_crimson_dragon_egg',
    'item_golden_dragon_seal',
    'item_phoenix_nirvana_egg',
  ];

  const mysticSilverPool = [
    'herb_frost_orchid',
    'ore_void_obsidian',
    'pill_clear_mind_dew',
    'treasure_spirit_pearl',
    'weapon_phoenix_fan',
  ];
  const mysticStonePool = [
    'pill_star_breakthrough',
    'pill_blood_lotus_demonic',
    'pill_dragon_marrow',
    'herb_soul_lotus_seed',
    'ore_celestial_gold',
    'weapon_shadow_demonic_blade',
    'weapon_celestial_jade_sword',
    'treasure_demonic_talisman',
    'manual_moon_sword',
    'manual_lotus_alchemy',
    'manual_eclipse_sky',
    'item_crimson_dragon_egg',
    'item_golden_dragon_seal',
    'item_phoenix_nirvana_egg',
  ];

  const plan: Array<{ itemId: string; currency: 'silver' | 'stones'; highlightTag?: string }> = [];
  if (spec.tier === 'regional') {
    for (const id of pickUniqueIds(regionalSilverPool, 3, rng)) {
      plan.push({ itemId: id, currency: 'silver' });
    }
    for (const id of pickUniqueIds(regionalStonePool, 1, rng)) {
      plan.push({ itemId: id, currency: 'stones', highlightTag: 'ของดีปิดท้ายประจำรอบ' });
    }
  } else if (spec.tier === 'imperial') {
    for (const id of pickUniqueIds(imperialSilverPool, 2, rng)) {
      plan.push({ itemId: id, currency: 'silver' });
    }
    const stIds = pickUniqueIds(imperialStonePool, 2, rng);
    stIds.forEach((id, i) => {
      plan.push({
        itemId: id,
        currency: 'stones',
        highlightTag: i === stIds.length - 1 ? 'สมบัติเอกเมืองหลวง' : 'ของหายากชั้นสูง',
      });
    });
  } else {
    for (const id of pickUniqueIds(mysticSilverPool, 1, rng)) {
      plan.push({ itemId: id, currency: 'silver' });
    }
    const stIds = pickUniqueIds(mysticStonePool, 3, rng);
    stIds.forEach((id, i) => {
      plan.push({
        itemId: id,
        currency: 'stones',
        highlightTag: i === stIds.length - 1 ? 'มหาสมบัติเร้นลับ' : 'ของล้ำค่าสายเซียน',
      });
    });
  }

  // Fallback guarantee if any pool was empty
  if (plan.length === 0 && ITEMS.length > 0) {
    plan.push({ itemId: ITEMS[0].id, currency: 'silver' });
  }

  const merchantPrestigeDiscountSteps = (state.merchantRank ?? 0) >= 3 ? 1 : 0;

  const lots: AuctionLot[] = plan.map((entry, idx) => {
    const item = getItemById(entry.itemId) || ITEMS[0];
    const rivalName = AUCTION_RIVAL_NAMES[Math.floor(rng() * AUCTION_RIVAL_NAMES.length)];

    if (entry.currency === 'silver') {
      // Starting bid 32%-45% of nominal silver price (always above max sell yield ~25.8%)
      const rawStart = Math.round((item.priceSilver * (0.32 + rng() * 0.13)) / 5) * 5;
      const startingBid = Math.max(30, rawStart);
      const minIncrement = Math.max(10, Math.round((startingBid * 0.15) / 5) * 5);
      const extraSteps = Math.max(0, 1 + Math.floor(rng() * 3) - merchantPrestigeDiscountSteps);
      const rivalMaxBid = startingBid + minIncrement * extraSteps;
      return {
        id: `lot_${idx + 1}_${item.id}`,
        itemId: item.id,
        currency: 'silver',
        startingBid,
        currentBid: startingBid,
        minIncrement,
        rivalMaxBid,
        highestBidder: 'none',
        rivalName,
        status: 'active',
        round: 0,
        highlightTag: entry.highlightTag,
      };
    }

    // Spirit stones lot: 58%-74% of shop stone price (always above 45% sell yield, cheaper than shop)
    const startingBid = Math.max(4, Math.round(item.priceStones * (0.58 + rng() * 0.16)));
    const minIncrement = Math.max(2, Math.round(startingBid * 0.14));
    const extraSteps = Math.max(0, 1 + Math.floor(rng() * 3) - merchantPrestigeDiscountSteps);
    const maxCap = Math.max(startingBid + minIncrement, Math.round(item.priceStones * 0.96));
    const rivalMaxBid = Math.min(maxCap, startingBid + minIncrement * extraSteps);
    return {
      id: `lot_${idx + 1}_${item.id}`,
      itemId: item.id,
      currency: 'stones',
      startingBid,
      currentBid: startingBid,
      minIncrement,
      rivalMaxBid,
      highestBidder: 'none',
      rivalName,
      status: 'active',
      round: 0,
      highlightTag: entry.highlightTag,
    };
  });

  const firstItem = lots[0] ? getItemById(lots[0].itemId) : null;
  const firstUnit = lots[0]?.currency === 'stones' ? 'หินวิญญาณ' : 'ตำลึง';

  return {
    id: `auc_${Date.now()}_${Math.floor(rng() * 9999)}`,
    title: spec.title,
    hostLocationId: spec.hostLocationId,
    hostLocationName: spec.hostLocationName,
    tier: spec.tier,
    lots,
    currentLotIndex: 0,
    completed: false,
    historyLogs: [
      `ฆ้องทองดังกังวาน! ยินดีต้อนรับสู่ «${spec.title}» ณ ${spec.hostLocationName}`,
      firstItem
        ? `รายการที่ 1/${lots.length}: "${firstItem.name}" เปิดราคาเริ่มต้นที่ ${lots[0].startingBid.toLocaleString()} ${firstUnit}!`
        : 'เริ่มการประมูลรอบแรก!',
    ],
  };
}

export function placeAuctionBid(state: GameState): {
  nextState: GameState;
  status: 'outbid' | 'won' | 'insufficient' | 'invalid';
  message: string;
} {
  const session = state.activeAuction;
  if (!session || session.completed) {
    return { nextState: state, status: 'invalid', message: 'ไม่มีรอบการประมูลที่กำลังดำเนินอยู่' };
  }
  const lotIdx = session.currentLotIndex;
  const lot = session.lots[lotIdx];
  if (!lot || lot.status !== 'active') {
    return { nextState: state, status: 'invalid', message: 'รายการนี้สิ้นสุดการประมูลแล้ว' };
  }

  const item = getItemById(lot.itemId);
  const unitLabel = lot.currency === 'stones' ? 'หินวิญญาณ' : 'ตำลึง';
  const bidAmount = lot.highestBidder === 'none' ? lot.startingBid : lot.currentBid + lot.minIncrement;
  const wallet = lot.currency === 'stones' ? state.spiritStones : state.silver;

  if (wallet < bidAmount) {
    return {
      nextState: state,
      status: 'insufficient',
      message: `${unitLabel}ไม่พอสำหรับการเสนอราคา ${bidAmount.toLocaleString()} ${unitLabel}`,
    };
  }

  const nextLots = session.lots.map((l) => ({ ...l }));
  const cur = nextLots[lotIdx];
  cur.currentBid = bidAmount;
  cur.highestBidder = 'player';
  cur.round += 1;

  const nextHistory = [
    ...session.historyLogs,
    `ท่านชูป้ายเสนอราคา ${bidAmount.toLocaleString()} ${unitLabel} สำหรับ "${item?.name || lot.itemId}"`,
  ];

  // Rival decides whether to counter-bid or yield
  const rivalCounterBid = bidAmount + cur.minIncrement;
  const rivalCanCounter = cur.round < 3 && rivalCounterBid <= cur.rivalMaxBid;

  if (rivalCanCounter) {
    cur.currentBid = rivalCounterBid;
    cur.highestBidder = 'rival';
    nextHistory.push(
      `${cur.rivalName} ชูป้ายสู้ราคาขึ้นมาที่ ${rivalCounterBid.toLocaleString()} ${unitLabel}!`
    );
    const nextState: GameState = {
      ...state,
      activeAuction: {
        ...session,
        lots: nextLots,
        historyLogs: nextHistory.slice(-12),
      },
    };
    return {
      nextState,
      status: 'outbid',
      message: `${cur.rivalName} สู้ราคาขึ้นมาที่ ${rivalCounterBid.toLocaleString()} ${unitLabel}!`,
    };
  }

  // Player wins the lot!
  cur.status = 'won';
  const nextIndex = lotIdx + 1;
  const isAllDone = nextIndex >= nextLots.length;
  nextHistory.push(
    `เคาะค้อนสามครั้ง! ท่านชนะการประมูล "${item?.name || lot.itemId}" ในราคา ${bidAmount.toLocaleString()} ${unitLabel}!`
  );
  if (!isAllDone) {
    const nextLot = nextLots[nextIndex];
    const nextItem = getItemById(nextLot.itemId);
    const nextUnit = nextLot.currency === 'stones' ? 'หินวิญญาณ' : 'ตำลึง';
    nextHistory.push(
      `รายการที่ ${nextIndex + 1}/${nextLots.length}: "${nextItem?.name || nextLot.itemId}" เปิดราคา ${nextLot.startingBid.toLocaleString()} ${nextUnit}`
    );
  }

  const next: GameState = {
    ...state,
    stats: { ...state.stats },
    inventory: state.inventory.map((e) => ({ ...e })),
    logs: [...state.logs],
    silver: lot.currency === 'silver' ? Math.max(0, state.silver - bidAmount) : state.silver,
    spiritStones: lot.currency === 'stones' ? Math.max(0, state.spiritStones - bidAmount) : state.spiritStones,
    fame: state.fame + (item?.rarity === 'legendary' ? 18 : 10),
    auctionsWonCount: (state.auctionsWonCount ?? 0) + 1,
    activeAuction: {
      ...session,
      lots: nextLots,
      currentLotIndex: isAllDone ? lotIdx : nextIndex,
      completed: isAllDone,
      historyLogs: nextHistory.slice(-12),
    },
  };

  addItemToList(next.inventory, lot.itemId, 1);
  if ((next.merchantRank ?? 0) > 0) {
    applyMerchantExpAndPromote(next, 14);
  }

  next.logs = prependLog(next.logs, {
    id: `log_auc_win_${Date.now()}_${lotIdx}`,
    year: next.ageYears,
    month: next.ageMonths,
    title: `ชนะประมูล: ${item?.name || lot.itemId}`,
    text: `ณ ${session.title} ท่านประมูลชนะ "${item?.name || lot.itemId}" ด้วยราคา ${bidAmount.toLocaleString()} ${unitLabel}`,
    rarity: item?.rarity || 'rare',
    category: 'หอประมูล',
    isMajor: true,
    deltaSummary: [
      `-${bidAmount.toLocaleString()} ${unitLabel}`,
      `ได้รับ ${item?.name || lot.itemId}`,
    ],
  });

  return {
    nextState: syncUnlockedTitles(next),
    status: 'won',
    message: `ยินดีด้วย! ชนะประมูล "${item?.name || lot.itemId}" ในราคา ${bidAmount.toLocaleString()} ${unitLabel}`,
  };
}

export function passAuctionLot(state: GameState): GameState {
  const session = state.activeAuction;
  if (!session || session.completed) return state;

  const lotIdx = session.currentLotIndex;
  const lot = session.lots[lotIdx];
  if (!lot || lot.status !== 'active') return state;

  const item = getItemById(lot.itemId);
  const unitLabel = lot.currency === 'stones' ? 'หินวิญญาณ' : 'ตำลึง';
  const nextLots = session.lots.map((l) => ({ ...l }));
  nextLots[lotIdx].status = 'passed';
  nextLots[lotIdx].highestBidder = 'rival';

  const nextIndex = lotIdx + 1;
  const isAllDone = nextIndex >= nextLots.length;
  const nextHistory = [
    ...session.historyLogs,
    `ท่านเลือกไม่ประมูลรายการนี้ — ${lot.rivalName} คว้า "${item?.name || lot.itemId}" ไปในราคา ${lot.currentBid.toLocaleString()} ${unitLabel}`,
  ];
  if (!isAllDone) {
    const nextLot = nextLots[nextIndex];
    const nextItem = getItemById(nextLot.itemId);
    const nextUnit = nextLot.currency === 'stones' ? 'หินวิญญาณ' : 'ตำลึง';
    nextHistory.push(
      `รายการที่ ${nextIndex + 1}/${nextLots.length}: "${nextItem?.name || nextLot.itemId}" เปิดราคา ${nextLot.startingBid.toLocaleString()} ${nextUnit}`
    );
  }

  return {
    ...state,
    activeAuction: {
      ...session,
      lots: nextLots,
      currentLotIndex: isAllDone ? lotIdx : nextIndex,
      completed: isAllDone,
      historyLogs: nextHistory.slice(-12),
    },
  };
}

export function closeAuctionSession(state: GameState): GameState {
  const session = state.activeAuction;
  if (!session) return state;
  const wonCount = session.lots.filter((l) => l.status === 'won').length;
  const next: GameState = {
    ...state,
    activeAuction: null,
    activeSceneOverride: state.activeSceneOverride === 'auction' ? null : state.activeSceneOverride,
    logs: prependLog(state.logs, {
      id: `log_auc_end_${Date.now()}`,
      year: state.ageYears,
      month: state.ageMonths,
      title: `สิ้นสุดการร่วมงาน ${session.title}`,
      text:
        wonCount > 0
          ? `ท่านเดินออกจากหอประมูลพร้อมสมบัติที่ประมูลชนะรวม ${wonCount} รายการ`
          : `ท่านเยี่ยมชมบรรยากาศและศึกษาราคาสมบัติในงานประมูลก่อนเดินทางกลับ`,
      rarity: wonCount > 0 ? 'uncommon' : 'common',
      category: 'หอประมูล',
      isMajor: false,
    }),
  };
  return syncUnlockedTitles(next);
}

export function getNextMilestone(state: GameState): {
  title: string;
  subtitle: string;
  current: number;
  target: number;
} {
  if (state.ageYears < 1) {
    return {
      title: 'ก้าวแรกในวัยเยาว์',
      subtitle: 'เติบโตจนครบ 1 ขวบปีเพื่อเลือกแนวทางชีวิตวัยเด็ก',
      current: state.ageMonths,
      target: 12,
    };
  }

  if (state.ageYears < 15) {
    if (state.royalSuccession?.isRoyal) {
      return {
        title: 'พิธีตรวจรากปราณแห่งราชวงศ์ (อายุ 15 ปี)',
        subtitle: 'สะสมบารมี ปัญญา และร่างกายให้พร้อม (เชื้อพระวงศ์งดเว้นการสอบขุนนาง)',
        current: state.ageYears,
        target: 15,
      };
    }
    return {
      title: 'ทางแยกชีวิตวัย 15 ปี (ตรวจรากปราณ / สอบขุนนาง / พ่อค้า)',
      subtitle: 'สะสมความรู้ เสน่ห์ และร่างกายให้พร้อมสำหรับเส้นทางวัยผู้ใหญ่',
      current: state.ageYears,
      target: 15,
    };
  }

  if (!state.cultivationUnlocked) {
    if (state.officialRank > 0) {
      const rankMeta = getOfficialRankMeta(state.officialRank);
      if (state.officialRank === 1) {
        return {
          title: rankMeta?.title || 'อัครมหาเสนาบดี',
          subtitle: 'ท่านก้าวสู่ตำแหน่งสูงสุดแห่งราชสำนักแล้ว',
          current: 100,
          target: 100,
        };
      }
      const nextMeta = getOfficialRankMeta((state.officialRank - 1) as OfficialRankLevel);
      const reqTierName = nextMeta ? getExamTierMeta(nextMeta.requiredExamTier)?.shortName : '';
      return {
        title: `เลื่อนตำแหน่ง: ${nextMeta?.title || `ขุนนางขั้น ${state.officialRank - 1}`}`,
        subtitle: `ต้องใช้ ${reqTierName || 'วุฒิสอบ'}, ปัญญา ${nextMeta?.minWisdom || 20}+ และความดีชอบ ${rankMeta?.meritToPromote || 140}`,
        current: Math.min(rankMeta?.meritToPromote || 140, state.officialMerit),
        target: rankMeta?.meritToPromote || 140,
      };
    }

    if ((state.merchantRank ?? 0) > 0) {
      const mMeta = getMerchantRankMeta(state.merchantRank ?? 1);
      if ((state.merchantRank ?? 1) >= 5) {
        return {
          title: mMeta?.title || 'มหาเศรษฐีแห่งทวีปดาราคราม',
          subtitle: 'ท่านก้าวขึ้นเป็นเจ้าสัวอันดับหนึ่งแห่งหอการค้าทั่วทวีปแล้ว',
          current: 100,
          target: 100,
        };
      }
      const nextMerchant = getMerchantRankMeta((state.merchantRank ?? 1) + 1);
      const targetExp = mMeta?.expToPromote || 160;
      return {
        title: `เลื่อนระดับพ่อค้า: ${nextMerchant?.title || 'พ่อค้าขั้นถัดไป'}`,
        subtitle: `ค้าขายเดินคาราวานและร่วมงานประมูลเพื่อสะสมประสบการณ์การค้า (${state.merchantExp ?? 0}/${targetExp})`,
        current: Math.min(targetExp, state.merchantExp ?? 0),
        target: targetExp,
      };
    }

    if (state.spiritRoot?.hasRoot && !state.hasCultivationManual) {
      return {
        title: 'ตามหาและเปิดผนึกคัมภีร์ฝึกตน',
        subtitle: `ตรวจพบ${state.spiritRoot.tierLabel}แล้ว! ออกผจญภัยหาคัมภีร์ลึกลับแล้วเปิดผนึกจากกระเป๋า`,
        current: state.inventory.some((i) => getItemById(i.itemId)?.effects?.unsealMysteryManual) ? 1 : 0,
        target: 1,
      };
    }

    return {
      title: 'วิถีชีวิตชาวบ้าน พ่อค้า และการสอบขุนนาง',
      subtitle: 'เลือกสอบวุฒิซิ่วไฉเป็นขุนนาง หรือเปิดเส้นทางพ่อค้าสร้างฐานะในทวีปดาราคราม',
      current: Math.min(35, state.studyScore ?? 0),
      target: 35,
    };
  }

  const stage = CULTIVATION_STAGES[state.realmIndex];
  const nextStage = CULTIVATION_STAGES[state.realmIndex + 1];

  if (nextStage) {
    return {
      title: `ทะลวงสู่: ${nextStage.fullName}`,
      subtitle: nextStage.hasTribulation
        ? 'เตรียมรับทัณฑ์สวรรค์เมื่อปราณเต็ม 100%'
        : 'สะสมปราณให้ครบเพื่อเลื่อนขั้นพลัง',
      current: Math.min(stage.qiRequired, Math.round(state.qi)),
      target: stage.qiRequired,
    };
  }

  return {
    title: 'ยอดยุทธ์ผู้เป็นนิรันดร์',
    subtitle: 'ท่านบรรลุถึงจุดสูงสุดแห่งทวีปดาราครามแล้ว',
    current: 100,
    target: 100,
  };
}

export function findMatchingRecipe(
  profession: ProfessionType,
  slotItemIds: (string | null)[]
): CraftingRecipe | null {
  const counts: Record<string, number> = {};
  let totalPlaced = 0;
  for (const id of slotItemIds) {
    if (!id) continue;
    counts[id] = (counts[id] || 0) + 1;
    totalPlaced += 1;
  }
  if (totalPlaced === 0) return null;

  for (const recipe of CRAFTING_RECIPES) {
    if (recipe.profession !== profession) continue;
    const recipeTotal = recipe.ingredients.reduce((sum, ing) => sum + ing.quantity, 0);
    if (recipeTotal !== totalPlaced) continue;

    const allMatch = recipe.ingredients.every(
      (ing) => (counts[ing.itemId] || 0) === ing.quantity
    );
    if (allMatch) return recipe;
  }

  return null;
}

export function getCraftingSuccessRate(
  state: GameState,
  profession: ProfessionType,
  recipe: CraftingRecipe | null
): number {
  const prof = profession === 'alchemy' ? state.alchemy : state.forging;
  const eff = getEffectiveStats(state);
  let rate = recipe ? recipe.baseSuccessRate : 68;
  rate += (prof.level - 1) * 5;
  rate += Math.floor((eff.wisdom - 10) * 0.4);
  rate += Math.floor((eff.luck - 10) * 0.25);

  const sectDef = getSectById(state.sectMembership?.sectId);
  if (profession === 'alchemy') {
    for (const tid of state.talentIds) {
      const t = TALENTS.find((item) => item.id === tid);
      if (t?.alchemyBonus) rate += Math.round(t.alchemyBonus * 100);
    }
    if (state.locationId === 'alchemy_valley') rate += 8;
    if (sectDef?.alchemyBonusPct) rate += sectDef.alchemyBonusPct;
    const petCraftBonus = getSpiritPetBonuses(state);
    if (petCraftBonus.alchemyBonusPct > 0) rate += petCraftBonus.alchemyBonusPct;
  } else {
    if (state.locationId === 'moon_sect' || state.locationId === 'golden_capital') rate += 5;
    if (sectDef?.forgingBonusPct) rate += sectDef.forgingBonusPct;
  }

  return Math.max(25, Math.min(98, rate));
}

export function craftInFurnace(
  state: GameState,
  profession: ProfessionType,
  slotItemIds: (string | null)[]
): { nextState: GameState; result: CraftingResult } {
  const placed = slotItemIds.filter((id): id is string => Boolean(id));
  if (placed.length < 2) {
    return {
      nextState: state,
      result: {
        success: false,
        profession,
        expGained: 0,
        leveledUp: false,
        newLevel: (profession === 'alchemy' ? state.alchemy : state.forging).level,
        message: 'กรุณาวางวัตถุดิบลงในเตาหลอมอย่างน้อย 2 ชิ้น',
      },
    };
  }

  // Verify player owns enough of each placed ingredient
  const needed: Record<string, number> = {};
  for (const id of placed) {
    needed[id] = (needed[id] || 0) + 1;
  }
  for (const [id, qty] of Object.entries(needed)) {
    const inv = state.inventory.find((entry) => entry.itemId === id);
    if (!inv || inv.quantity < qty) {
      return {
        nextState: state,
        result: {
          success: false,
          profession,
          expGained: 0,
          leveledUp: false,
          newLevel: (profession === 'alchemy' ? state.alchemy : state.forging).level,
          message: 'วัตถุดิบในกระเป๋าไม่เพียงพอ',
        },
      };
    }
  }

  const matchedRecipe = findMatchingRecipe(profession, slotItemIds);

  // For free-form crafting (unmatched recipes), reject invalid material categories
  if (!matchedRecipe) {
    const allowedCats = profession === 'alchemy' ? ['herb', 'treasure'] : ['ore', 'treasure'];
    const hasInvalidMat = placed.some((id) => {
      const def = getItemById(id);
      return !def || !allowedCats.includes(def.category);
    });
    if (hasInvalidMat) {
      return {
        nextState: state,
        result: {
          success: false,
          profession,
          expGained: 0,
          leveledUp: false,
          newLevel: (profession === 'alchemy' ? state.alchemy : state.forging).level,
          message:
            profession === 'alchemy'
              ? 'การปรุงโอสถนอกตำราต้องใช้สมุนไพรหรือแก่นพลังเท่านั้น'
              : 'การหลอมศาสตรานอกตำราต้องใช้แร่วิญญาณหรือแก่นพลังเท่านั้น',
        },
      };
    }
  }

  const stonesCost = matchedRecipe ? matchedRecipe.stonesCost : 4;
  if (state.spiritStones < stonesCost) {
    return {
      nextState: state,
      result: {
        success: false,
        profession,
        expGained: 0,
        leveledUp: false,
        newLevel: (profession === 'alchemy' ? state.alchemy : state.forging).level,
        message: `ต้องใช้ ${stonesCost} หินวิญญาณเพื่อจุดเพลิงหลอม`,
      },
    };
  }

  const profProgress = profession === 'alchemy' ? { ...state.alchemy } : { ...state.forging };
  if (matchedRecipe && profProgress.level < matchedRecipe.minProfLevel) {
    return {
      nextState: state,
      result: {
        success: false,
        profession,
        expGained: 0,
        leveledUp: false,
        newLevel: profProgress.level,
        message: `สูตร "${matchedRecipe.name}" ต้องใช้ความชำนาญระดับ ${matchedRecipe.minProfLevel} ขึ้นไป`,
      },
    };
  }

  const next: GameState = {
    ...state,
    spiritStones: state.spiritStones - stonesCost,
    inventory: state.inventory.map((e) => ({ ...e })),
    stats: { ...state.stats },
    logs: [...state.logs],
    alchemy: { ...state.alchemy },
    forging: { ...state.forging },
  };

  for (const [id, qty] of Object.entries(needed)) {
    removeItemFromList(next.inventory, id, qty);
  }

  const chance = getCraftingSuccessRate(state, profession, matchedRecipe);
  const success = Math.random() * 100 <= chance;

  // Determine result item (matched recipe or safe Tier-1 free-form synthesis fallback)
  let resultItemId: string;
  if (matchedRecipe) {
    resultItemId = matchedRecipe.resultItemId;
  } else if (profession === 'alchemy') {
    resultItemId = 'pill_qi_gathering';
  } else {
    resultItemId = 'weapon_iron_sword';
  }

  const resultItem = getItemById(resultItemId)!;
  const baseExp = matchedRecipe ? matchedRecipe.expGain : 20;
  const expGained = success ? baseExp : Math.max(8, Math.floor(baseExp * 0.45));

  const targetProf = profession === 'alchemy' ? next.alchemy : next.forging;
  targetProf.exp += expGained;
  let leveledUp = false;
  while (targetProf.level < 5 && targetProf.exp >= getProfessionReqExp(targetProf.level)) {
    targetProf.exp -= getProfessionReqExp(targetProf.level);
    targetProf.level += 1;
    leveledUp = true;
  }
  if (targetProf.level >= 5) {
    targetProf.exp = Math.min(targetProf.exp, getProfessionReqExp(5));
  }

  const profLabel = profession === 'alchemy' ? 'หลอมโอสถ' : 'หลอมศาสตรา';
  const rankTitle = getProfessionRankTitle(profession, targetProf.level);

  let message: string;
  if (success) {
    addItemToList(next.inventory, resultItemId, 1);
    next.fame += resultItem.rarity === 'legendary' ? 20 : resultItem.rarity === 'rare' ? 10 : 3;
    if (profession === 'alchemy') {
      next.stats.wisdom += Math.random() < 0.4 ? 1 : 0;
    } else {
      next.stats.body += Math.random() < 0.4 ? 1 : 0;
    }
    message = `จุดเพลิง${profLabel}สำเร็จ! ได้รับ "${resultItem.name}" (+${expGained} ความชำนาญ)${
      leveledUp ? ` เลื่อนขั้นเป็น ${rankTitle} Lv.${targetProf.level}!` : ''
    }`;
    next.logs = prependLog(next.logs, {
      id: `log_craft_${Date.now()}`,
      year: next.ageYears,
      month: next.ageMonths,
      title: `${profLabel}สำเร็จ: ${resultItem.name}`,
      text: message,
      rarity: resultItem.rarity,
      category: profLabel,
      isMajor: resultItem.rarity === 'rare' || resultItem.rarity === 'legendary' || leveledUp,
      deltaSummary: [`ได้รับ ${resultItem.name}`, `+${expGained} ความชำนาญ`],
    });
  } else {
    message = `เปลวเพลิงแปรปรวนระหว่าง${profLabel} วัตถุดิบสลายเป็นเถ้าถ่าน (+${expGained} ความชำนาญจากประสบการณ์)`;
    next.logs = prependLog(next.logs, {
      id: `log_craft_fail_${Date.now()}`,
      year: next.ageYears,
      month: next.ageMonths,
      title: `${profLabel}ล้มเหลว`,
      text: message,
      rarity: 'common',
      category: profLabel,
      isMajor: false,
    });
  }

  return {
    nextState: syncUnlockedTitles(next),
    result: {
      success,
      profession,
      resultItemId: success ? resultItemId : undefined,
      resultItemName: success ? resultItem.name : undefined,
      expGained,
      leveledUp,
      newLevel: targetProf.level,
      message,
    },
  };
}

export function getRoyalPowerScore(state: GameState): number {
  const eff = getEffectiveStats(state);
  const royal = state.royalSuccession;
  const statPower = Math.round(
    eff.wisdom * 2.3 + eff.charm * 2.0 + eff.body * 2.0 + eff.mind * 1.8
  );
  const realmBonus = state.cultivationUnlocked ? (state.realmIndex + 1) * 48 : 0;
  const officialBonus = state.officialRank > 0 ? (10 - state.officialRank) * 26 : 0;
  const supportBonus = royal ? Math.round(royal.courtSupport * 2.5) : 0;
  const allyBonus = royal
    ? royal.siblings.filter((s) => s.status === 'allied').length * 48
    : 0;
  return statPower + realmBonus + officialBonus + supportBonus + allyBonus;
}

export function getRoyalThroneChallengeOdds(
  state: GameState,
  method: 'coup' | 'duel' | 'claim_succession'
): { chance: number; playerPower: number; targetPower: number; blockedReason?: string } {
  const royal = state.royalSuccession;
  if (!royal || !royal.isRoyal) {
    return { chance: 0, playerPower: 0, targetPower: 0, blockedReason: 'ไม่ใช่เชื้อพระวงศ์' };
  }
  if (royal.royalRole === 'emperor' || royal.royalRole === 'empress') {
    return { chance: 100, playerPower: getRoyalPowerScore(state), targetPower: 0, blockedReason: 'ขึ้นครองราชย์แล้ว' };
  }
  if (state.ageYears < 12) {
    return { chance: 0, playerPower: getRoyalPowerScore(state), targetPower: royal.fatherPower, blockedReason: 'ต้องมีอายุอย่างน้อย 12 ปี' };
  }
  if (royal.usurpCooldownMonths > 0) {
    return {
      chance: 0,
      playerPower: getRoyalPowerScore(state),
      targetPower: royal.fatherPower,
      blockedReason: `รอฟื้นฟูกำลังอีก ${royal.usurpCooldownMonths} เดือน`,
    };
  }

  const activeRivals = royal.siblings.filter((s) => s.status === 'rival');
  const rivalCombined = activeRivals.reduce((sum, s) => sum + Math.round(s.power * 0.48), 0);
  const fatherAliveAndRuling =
    royal.fatherStatus === 'reigning' || royal.fatherStatus === 'ill';

  if (method === 'claim_succession' && fatherAliveAndRuling) {
    return {
      chance: 0,
      playerPower: getRoyalPowerScore(state),
      targetPower: royal.fatherPower + rivalCombined,
      blockedReason: 'เสด็จพ่อยังทรงครองราชย์อยู่ (ต้องชิงบัลลังก์โดยตรง)',
    };
  }
  if (method !== 'claim_succession' && !fatherAliveAndRuling) {
    return {
      chance: 0,
      playerPower: getRoyalPowerScore(state),
      targetPower: rivalCombined,
      blockedReason: 'ราชบัลลังก์ว่างลงแล้ว ให้กดสถาปนาขึ้นครองราชย์ได้เลย',
    };
  }

  const eff = getEffectiveStats(state);
  let playerPower = getRoyalPowerScore(state);
  if (method === 'coup') {
    playerPower += Math.round(eff.wisdom * 1.4 + royal.courtSupport * 1.5);
  } else if (method === 'duel') {
    playerPower += Math.round(eff.body * 1.5 + eff.mind * 1.2 + (state.cultivationUnlocked ? (state.realmIndex + 1) * 20 : 0));
  } else {
    playerPower += Math.round(royal.courtSupport * 2.0 + eff.charm * 1.5);
  }

  const fatherDefense = fatherAliveAndRuling
    ? royal.fatherStatus === 'ill'
      ? Math.round(royal.fatherPower * 0.6)
      : royal.fatherPower
    : 0;
  const targetPower = Math.max(80, fatherDefense + rivalCombined);
  const ratio = playerPower / Math.max(1, playerPower + targetPower);
  const chance = Math.max(8, Math.min(95, Math.round(ratio * 112)));
  return { chance, playerPower, targetPower };
}

export function getRoyalSiblingOdds(
  state: GameState,
  sibling: RoyalSibling,
  action: 'ally' | 'scheme' | 'duel'
): { chance: number; playerPower: number; targetPower: number } {
  const eff = getEffectiveStats(state);
  const basePower = getRoyalPowerScore(state);
  let playerPower = basePower;
  if (action === 'ally') {
    playerPower += Math.round(eff.charm * 3 + Math.max(0, sibling.affinity) * 2);
  } else if (action === 'scheme') {
    playerPower += Math.round(eff.wisdom * 2.6 + (state.royalSuccession?.courtSupport || 0) * 1.6);
  } else {
    playerPower += Math.round(eff.body * 2.5 + eff.mind * 1.8);
  }
  const targetPower = Math.max(60, sibling.power);
  const ratio = playerPower / Math.max(1, playerPower + targetPower);
  const chance = Math.max(12, Math.min(94, Math.round(ratio * 116)));
  return { chance, playerPower, targetPower };
}

export function buildRoyalCourtSupport(state: GameState): {
  nextState: GameState;
  message: string;
} {
  const royal = state.royalSuccession;
  if (!royal || !royal.isRoyal) {
    return { nextState: state, message: 'ต้องเป็นเชื้อพระวงศ์จึงจะรวบรวมฐานขุนนางในวังได้' };
  }
  if (royal.courtSupport >= 100) {
    return { nextState: state, message: 'ฐานขุนนางในราชสำนักสนับสนุนท่านเต็ม 100% แล้ว' };
  }
  const cost = 50;
  if (state.silver < cost) {
    return { nextState: state, message: `ต้องใช้ ${cost} ตำลึงในการจัดเลี้ยงและประสานสัมพันธ์ขุนนาง` };
  }

  const eff = getEffectiveStats(state);
  const gain = Math.min(
    100 - royal.courtSupport,
    6 + Math.floor(eff.charm * 0.14 + eff.wisdom * 0.1) + Math.floor(Math.random() * 4)
  );
  const nextRoyal: RoyalSuccessionState = {
    ...royal,
    courtSupport: Math.min(100, royal.courtSupport + gain),
  };

  const next: GameState = {
    ...state,
    silver: state.silver - cost,
    fame: state.fame + 8,
    stats: {
      ...state.stats,
      charm: state.stats.charm + (Math.random() < 0.45 ? 1 : 0),
      wisdom: state.stats.wisdom + (Math.random() < 0.35 ? 1 : 0),
    },
    royalSuccession: nextRoyal,
    logs: prependLog(state.logs, {
      id: `log_royal_court_${Date.now()}`,
      year: state.ageYears,
      month: state.ageMonths,
      title: 'รวบรวมฐานอำนาจขุนนางในวัง',
      text: `ท่านจัดงานพบปะเสนาบดีและแม่ทัพในราชสำนัก เสีย ${cost} ตำลึง ได้รับแรงสนับสนุนขุนนางเพิ่ม +${gain}% (รวม ${nextRoyal.courtSupport}%)`,
      rarity: 'uncommon',
      category: 'ราชสำนัก',
      isMajor: false,
      deltaSummary: [`+${gain}% เสียงขุนนาง`, `-${cost} ตำลึง`],
    }),
  };

  return {
    nextState: syncUnlockedTitles(next),
    message: `สร้างฐานขุนนางสำเร็จ! เสียงสนับสนุนเพิ่ม +${gain}% (${nextRoyal.courtSupport}%)`,
  };
}

export function interactRoyalSibling(
  state: GameState,
  siblingId: string,
  action: 'ally' | 'scheme' | 'duel'
): { nextState: GameState; success: boolean; message: string } {
  const royal = state.royalSuccession;
  if (!royal || !royal.isRoyal) {
    return { nextState: state, success: false, message: 'ไม่ใช่เชื้อพระวงศ์' };
  }
  if (state.ageYears < 10) {
    return {
      nextState: state,
      success: false,
      message: 'ต้องเติบโตจนอายุอย่างน้อย 10 ปี จึงจะเคลื่อนไหวกับพี่น้องในวังได้',
    };
  }
  const target = royal.siblings.find((s) => s.id === siblingId);
  if (!target) {
    return { nextState: state, success: false, message: 'ไม่พบข้อมูลพี่น้องที่เลือก' };
  }
  if (target.status !== 'rival') {
    return { nextState: state, success: false, message: `${target.roleLabel} ${target.name} มิได้เป็นคู่แข่งแล้ว` };
  }

  const nextRoyal: RoyalSuccessionState = {
    ...royal,
    siblings: royal.siblings.map((s) => ({ ...s })),
  };
  const sib = nextRoyal.siblings.find((s) => s.id === siblingId)!;

  if (action === 'ally') {
    const cost = 80;
    if (state.silver < cost) {
      return { nextState: state, success: false, message: `ต้องใช้ ${cost} ตำลึงเพื่อส่งของกำนัลผูกมิตร` };
    }
    const { chance } = getRoyalSiblingOdds(state, sib, 'ally');
    const gain = 18 + Math.floor(Math.random() * 12) + (Math.random() * 100 <= chance ? 8 : 0);
    sib.affinity = Math.min(100, sib.affinity + gain);
    let becameAlly = false;
    if (sib.affinity >= 45) {
      sib.status = 'allied';
      becameAlly = true;
    }
    const msg = becameAlly
      ? `${sib.roleLabel} ${sib.name} ประทับใจในไมตรีของท่านและประกาศตัวเป็น "พันธมิตร" ร่วมหนุนหลังชิงบัลลังก์!`
      : `มอบของกำนัลแก่ ${sib.roleLabel} ${sib.name} ความสัมพันธ์เพิ่ม +${gain} (ต้องถึง 45 จึงจะยอมเป็นพันธมิตร)`;

    const next: GameState = {
      ...state,
      silver: state.silver - cost,
      fame: state.fame + (becameAlly ? 18 : 6),
      royalSuccession: nextRoyal,
      logs: prependLog(state.logs, {
        id: `log_royal_ally_${Date.now()}`,
        year: state.ageYears,
        month: state.ageMonths,
        title: becameAlly ? `พันธมิตรสายเลือด: ${sib.name}` : `ผูกมิตร ${sib.roleLabel}`,
        text: msg,
        rarity: becameAlly ? 'rare' : 'common',
        category: 'ศึกสายเลือด',
        isMajor: becameAlly,
      }),
    };
    return { nextState: syncUnlockedTitles(next), success: true, message: msg };
  }

  const { chance } = getRoyalSiblingOdds(state, sib, action);
  const won = Math.random() * 100 <= chance;
  let nextHealth = state.health;
  let nextFame = state.fame;
  let msg = '';

  if (action === 'scheme') {
    if (won) {
      sib.status = 'imprisoned';
      sib.affinity = Math.max(-100, sib.affinity - 40);
      nextRoyal.courtSupport = Math.min(100, nextRoyal.courtSupport + 10);
      nextFame += 18;
      msg = `วางกลยุทธ์สำเร็จ! ท่านเปิดโปงแผนลับของ ${sib.roleLabel} ${sib.name} จนถูกกักบริเวณในตำหนักเย็น (+10% เสียงขุนนาง)`;
    } else {
      sib.affinity = Math.max(-100, sib.affinity - 18);
      nextRoyal.courtSupport = Math.max(0, nextRoyal.courtSupport - 5);
      msg = `อุบายรั่วไหล! ${sib.roleLabel} ${sib.name} รู้ทันแผนของท่าน ทำให้เสียคะแนนขุนนาง -5%`;
    }
  } else {
    if (won) {
      sib.status = 'defeated';
      sib.affinity = Math.max(-100, sib.affinity - 25);
      nextRoyal.courtSupport = Math.min(100, nextRoyal.courtSupport + 12);
      nextFame += 24;
      msg = `ปราบปรามสำเร็จ! ท่านเอาชนะ ${sib.roleLabel} ${sib.name} ในการประลองชี้ขาดจนยอมถอนตัวจากศึกบัลลังก์ (+12% เสียงขุนนาง)`;
    } else {
      nextHealth = Math.max(12, state.health - 12);
      nextRoyal.courtSupport = Math.max(0, nextRoyal.courtSupport - 4);
      msg = `พ่ายแพ้ในการปะทะกับ ${sib.roleLabel} ${sib.name}! บาดเจ็บ -12 สุขภาพ และเสียแรงสนับสนุน -4%`;
    }
  }

  const next: GameState = {
    ...state,
    health: nextHealth,
    fame: nextFame,
    royalSuccession: nextRoyal,
    logs: prependLog(state.logs, {
      id: `log_royal_sib_${Date.now()}`,
      year: state.ageYears,
      month: state.ageMonths,
      title: won ? `พิชิตคู่แข่งบัลลังก์: ${sib.name}` : `เสียเปรียบ ${sib.roleLabel} ${sib.name}`,
      text: msg,
      rarity: won ? 'rare' : 'uncommon',
      category: 'ศึกสายเลือด',
      isMajor: won,
    }),
  };
  return { nextState: syncUnlockedTitles(next), success: won, message: msg };
}

export function attemptThroneSuccession(
  state: GameState,
  method: 'coup' | 'duel' | 'claim_succession'
): { nextState: GameState; success: boolean; message: string } {
  const odds = getRoyalThroneChallengeOdds(state, method);
  if (odds.blockedReason || !state.royalSuccession) {
    return {
      nextState: state,
      success: false,
      message: odds.blockedReason || 'ไม่สามารถชิงบัลลังก์ได้ในขณะนี้',
    };
  }

  const royal = state.royalSuccession;
  const won = Math.random() * 100 <= odds.chance;
  const nextRoyal: RoyalSuccessionState = {
    ...royal,
    siblings: royal.siblings.map((s) => ({ ...s })),
  };

  if (won) {
    const isFemale = state.appearance?.gender === 'female';
    const newRole: RoyalRole = isFemale ? 'empress' : 'emperor';
    const roleTitle = isFemale ? 'องค์จักรพรรดินี' : 'องค์จักรพรรดิ';
    const emperorTitleId = isFemale ? 'title_imperial_empress' : 'title_imperial_emperor';
    const emperorTitleDef = getTitleById(emperorTitleId);

    nextRoyal.royalRole = newRole;
    nextRoyal.peerageId =
      state.cultivationUnlocked && state.realmIndex >= 27 ? 'immortal_sovereign' : 'monarch';
    nextRoyal.ascendedYear = state.ageYears;
    nextRoyal.reignYears = 1;
    nextRoyal.dynastyName = nextRoyal.dynastyName || 'ราชวงศ์ดาราทอง';
    nextRoyal.eraName = nextRoyal.eraName || 'เทียนหมิง';
    nextRoyal.tributaryCount = Math.max(2, nextRoyal.tributaryCount ?? 2);
    nextRoyal.treasurySilver = Math.max(1500, nextRoyal.treasurySilver ?? 1200);
    nextRoyal.nationalStability = Math.max(70, nextRoyal.nationalStability ?? 72);
    nextRoyal.militaryPower = Math.max(70, nextRoyal.militaryPower ?? 65);
    nextRoyal.peopleProsperity = Math.max(68, nextRoyal.peopleProsperity ?? 68);
    nextRoyal.mandateOfHeaven = Math.max(75, nextRoyal.mandateOfHeaven ?? 70);
    nextRoyal.courtSupport = Math.max(nextRoyal.courtSupport, 88);
    nextRoyal.generalName = nextRoyal.generalName || ROYAL_GENERAL_NAMES[0];
    nextRoyal.generalLoyalty = method === 'coup' ? 68 : 76;
    nextRoyal.generalPower = nextRoyal.generalPower ?? (270 + Math.floor(Math.random() * 50));
    nextRoyal.betrayalCooldownMonths = 6;
    nextRoyal.monthlyActivity = 'imperial_court_review';
    const spouse = state.npcs.find((n) => n.isSpouse);
    nextRoyal.courtMembers = buildEmperorCourtMembers(isFemale, spouse?.name, nextRoyal.generalName);
    nextRoyal.imperialPetitionsUsedYear = 0;
    nextRoyal.imperialPetitionsLastYear = state.ageYears;
    nextRoyal.activeImperialPetitionId = null;
    nextRoyal.dynastyChronicle = appendDynastyChronicle(
      nextRoyal,
      state.ageYears,
      `พระราชพิธีบรมราชาภิเษก (${roleTitle})`,
      `ขึ้นครองราชบัลลังก์แห่ง${nextRoyal.dynastyName} สถาปนารัชศก "${nextRoyal.eraName}" ปีที่ 1`
    );
    if (royal.fatherStatus === 'reigning' || royal.fatherStatus === 'ill') {
      nextRoyal.fatherStatus = method === 'coup' && royal.courtSupport >= 75 ? 'abdicated' : 'deposed';
    }
    for (const sib of nextRoyal.siblings) {
      if (sib.status === 'rival') {
        sib.status = 'defeated';
      }
    }

    const msg =
      method === 'claim_succession'
        ? `พระราชพิธีบรมราชาภิเษกเสร็จสมบูรณ์! ${state.characterName} เอาชนะคู่แข่งสายเลือดทั้งปวง เสด็จขึ้นครองบัลลังก์มังกรในฐานะ "${roleTitle}" แห่งราชวงศ์ดาราทอง!`
        : `พลิกแผ่นดินสำเร็จ! ${state.characterName} นำกำลังเข้ายึดท้องพระโรงและชิงราชบัลลังก์จาก ${royal.fatherName} พร้อมสยบพี่น้องทั้งปวง ขึ้นครองราชย์เป็น "${roleTitle}" แล้ว!`;

    const nextUnlocked = state.unlockedTitleIds.includes(emperorTitleId)
      ? [...state.unlockedTitleIds]
      : [...state.unlockedTitleIds, emperorTitleId];

    const nextAppearance = state.appearance
      ? {
          ...state.appearance,
          outfitId: 'royal' as const,
          outfitIndex: 6,
          outfitPrimaryColor: '#C2820A',
          outfitSecondaryColor: '#FFF3B0',
        }
      : undefined;

    const next: GameState = {
      ...state,
      locationId: 'imperial_palace',
      activeSceneOverride: null,
      fame: state.fame + 160,
      silver: state.silver + 600,
      unlockedTitleIds: nextUnlocked,
      equippedTitleId: emperorTitleDef?.id || state.equippedTitleId,
      title: emperorTitleDef?.name || state.title,
      appearance: nextAppearance,
      royalSuccession: nextRoyal,
      logs: prependLog(state.logs, {
        id: `log_throne_ascend_${Date.now()}`,
        year: state.ageYears,
        month: state.ageMonths,
        title: `ขึ้นครองราชย์เป็น${roleTitle}!`,
        text: msg,
        rarity: 'legendary',
        category: 'ราชบัลลังก์',
        isMajor: true,
        deltaSummary: ['ขึ้นครองบัลลังก์มังกร', '+160 ชื่อเสียง', '+600 ตำลึง'],
      }),
    };

    return { nextState: syncUnlockedTitles(next), success: true, message: msg };
  }

  nextRoyal.courtSupport = Math.max(0, nextRoyal.courtSupport - 10);
  nextRoyal.usurpCooldownMonths = 6;
  const nextHealth = Math.max(12, state.health - 20);
  const failMsg =
    method === 'claim_succession'
      ? `ศึกชิงราชบัลลังก์พลาดท่า! เหล่าพี่น้องร่วมมือกันต้านทานไว้ได้ ท่านบาดเจ็บ -20 สุขภาพ และต้องพักฟื้นอีก 6 เดือน`
      : `การรัฐประหารชิงบัลลังก์ถูก ${royal.fatherName} และองครักษ์หลวงสกัดกั้นไว้ได้! ท่านบาดเจ็บ -20 สุขภาพ (-10% เสียงขุนนาง)`;

  const next: GameState = {
    ...state,
    health: nextHealth,
    royalSuccession: nextRoyal,
    logs: prependLog(state.logs, {
      id: `log_throne_fail_${Date.now()}`,
      year: state.ageYears,
      month: state.ageMonths,
      title: 'ศึกชิงบัลลังก์ไม่สำเร็จ',
      text: failMsg,
      rarity: 'rare',
      category: 'ศึกสายเลือด',
      isMajor: true,
    }),
  };

  return { nextState: syncUnlockedTitles(next), success: false, message: failMsg };
}

export function getGeneralBetrayalMetrics(state: GameState): {
  generalName: string;
  loyalty: number;
  generalPower: number;
  monthlyBetrayalChancePct: number;
  usurpWinChancePct: number;
  riskLabel: 'ภักดีมั่นคง' | 'เริ่มไม่พอใจ' | 'ส่อแววทรยศ' | 'วิกฤตกบฏ';
} {
  const royal = state.royalSuccession;
  const generalName = royal?.generalName || ROYAL_GENERAL_NAMES[0];
  const loyalty = Math.max(0, Math.min(100, royal?.generalLoyalty ?? 72));
  const generalPower = royal?.generalPower ?? 280;

  let monthlyBetrayalChancePct = 0;
  if (loyalty < 75) {
    monthlyBetrayalChancePct = Math.min(38, Math.max(1, Math.round(((75 - loyalty) ** 2) / 140)));
  }

  const generalCoupPower =
    generalPower +
    Math.max(0, 75 - loyalty) * 3.5 +
    Math.max(0, 60 - (royal?.courtSupport ?? 50)) * 2.5;
  const monarchDefensePower = getRoyalPowerScore(state) + Math.round(loyalty * 1.4);
  const ratio = generalCoupPower / Math.max(1, generalCoupPower + monarchDefensePower);
  const usurpWinChancePct = Math.max(18, Math.min(92, Math.round(ratio * 112)));

  const riskLabel =
    loyalty >= 75
      ? 'ภักดีมั่นคง'
      : loyalty >= 55
        ? 'เริ่มไม่พอใจ'
        : loyalty >= 30
          ? 'ส่อแววทรยศ'
          : 'วิกฤตกบฏ';

  return {
    generalName,
    loyalty,
    generalPower,
    monthlyBetrayalChancePct,
    usurpWinChancePct,
    riskLabel,
  };
}

export function manageRoyalGeneral(
  state: GameState,
  action: 'reward' | 'replace'
): { nextState: GameState; success: boolean; message: string } {
  const royal = state.royalSuccession;
  if (
    !royal ||
    !royal.isRoyal ||
    (royal.royalRole !== 'emperor' && royal.royalRole !== 'empress')
  ) {
    return {
      nextState: state,
      success: false,
      message: 'ต้องขึ้นครองราชย์เป็นองค์จักรพรรดิ/จักรพรรดินีก่อน จึงจะบริหารแม่ทัพหลวงได้',
    };
  }

  const nextRoyal: RoyalSuccessionState = {
    ...royal,
    siblings: royal.siblings.map((s) => ({ ...s })),
  };
  const currentName = nextRoyal.generalName || ROYAL_GENERAL_NAMES[0];
  const currentLoyalty = nextRoyal.generalLoyalty ?? 72;

  if (action === 'reward') {
    const cost = 120;
    if (currentLoyalty >= 100) {
      return { nextState: state, success: false, message: `${currentName} ภักดีต่อราชบัลลังก์เต็ม 100% แล้ว` };
    }
    if (state.silver < cost) {
      return { nextState: state, success: false, message: `ต้องใช้ ${cost} ตำลึงในการปูนบำเหน็จกองทัพ` };
    }

    const eff = getEffectiveStats(state);
    const gain = Math.min(
      100 - currentLoyalty,
      11 + Math.floor(eff.charm * 0.14) + Math.floor(Math.random() * 5)
    );
    nextRoyal.generalLoyalty = Math.min(100, currentLoyalty + gain);
    nextRoyal.courtSupport = Math.min(100, nextRoyal.courtSupport + 2);

    const msg = `พระราชทานรางวัลแก่ ${currentName} และกองทัพหลวง (-${cost} ตำลึง) ความภักดีแม่ทัพเพิ่ม +${gain}% (เป็น ${nextRoyal.generalLoyalty}%)`;
    const next: GameState = {
      ...state,
      silver: state.silver - cost,
      fame: state.fame + 10,
      royalSuccession: nextRoyal,
      logs: prependLog(state.logs, {
        id: `log_general_reward_${Date.now()}`,
        year: state.ageYears,
        month: state.ageMonths,
        title: `ปูนบำเหน็จ ${currentName}`,
        text: msg,
        rarity: 'uncommon',
        category: 'ราชบัลลังก์',
        isMajor: false,
        deltaSummary: [`+${gain}% ความภักดีแม่ทัพ`, `-${cost} ตำลึง`],
      }),
    };
    return { nextState: syncUnlockedTitles(next), success: true, message: msg };
  }

  const replaceCost = 260;
  if (state.silver < replaceCost) {
    return { nextState: state, success: false, message: `ต้องใช้ ${replaceCost} ตำลึงเพื่อปลดระวางและสับเปลี่ยนแม่ทัพหลวง` };
  }

  const newGeneralName = pickDifferentGeneralName(currentName);
  nextRoyal.generalName = newGeneralName;
  nextRoyal.generalLoyalty = 74;
  nextRoyal.generalPower = 240 + Math.floor(Math.random() * 45);
  nextRoyal.betrayalCooldownMonths = 6;

  const msg = `มีพระราชโองการสับเปลี่ยนแม่ทัพหลวง! ปลด ${currentName} และแต่งตั้ง "${newGeneralName}" คุมกองทัพแทน (ความภักดีเริ่มต้น 74%)`;
  const next: GameState = {
    ...state,
    silver: state.silver - replaceCost,
    royalSuccession: nextRoyal,
    logs: prependLog(state.logs, {
      id: `log_general_replace_${Date.now()}`,
      year: state.ageYears,
      month: state.ageMonths,
      title: `แต่งตั้งแม่ทัพหลวงคนใหม่: ${newGeneralName}`,
      text: msg,
      rarity: 'rare',
      category: 'ราชบัลลังก์',
      isMajor: true,
      deltaSummary: [`แม่ทัพใหม่: ${newGeneralName}`, `74% ความภักดี`, `-${replaceCost} ตำลึง`],
    }),
  };
  return { nextState: syncUnlockedTitles(next), success: true, message: msg };
}

export function comprehendHeavenlyLaws(state: GameState): {
  nextState: GameState;
  message: string;
} {
  if (!state.cultivationUnlocked || !state.spiritRoot?.hasRoot) {
    return { nextState: state, message: 'ต้องเปิดวิถีฝึกตนก่อน จึงจะหยั่งรู้กฎแห่งฟ้าดินได้' };
  }
  const current = state.lawComprehension ?? 0;
  if (current >= 100) {
    return { nextState: state, message: 'ท่านหยั่งรู้กฎแห่งฟ้าดินครบ 100% แล้ว' };
  }
  const cost = 15;
  if (state.spiritStones < cost) {
    return { nextState: state, message: `ต้องใช้ ${cost} หินวิญญาณเพื่อสร้างค่ายกลหยั่งรู้กฎฟ้าดิน` };
  }

  const eff = getEffectiveStats(state);
  const gain = Math.min(
    100 - current,
    4 + Math.floor(eff.wisdom * 0.08 + eff.mind * 0.06) + Math.floor(Math.random() * 3)
  );
  const nextVal = Math.min(100, current + gain);
  const msg = `นั่งสมาธิหยั่งรู้กฎแห่งธรรมชาติ (-${cost} หินวิญญาณ) ความเข้าใจกฎฟ้าดินเพิ่ม +${gain}% (รวม ${nextVal}%)`;

  const next: GameState = {
    ...state,
    spiritStones: state.spiritStones - cost,
    lawComprehension: nextVal,
    stats: {
      ...state.stats,
      wisdom: state.stats.wisdom + (Math.random() < 0.45 ? 1 : 0),
    },
    logs: prependLog(state.logs, {
      id: `log_law_${Date.now()}`,
      year: state.ageYears,
      month: state.ageMonths,
      title: 'หยั่งรู้กฎแห่งฟ้าดิน',
      text: msg,
      rarity: 'rare',
      category: 'มรรคาก้าวที่ 2–3',
      isMajor: false,
      deltaSummary: [`+${gain}% หยั่งรู้กฎ`, `-${cost} หินวิญญาณ`],
    }),
  };
  return { nextState: syncUnlockedTitles(next), message: msg };
}

export function refineDaoEssence(state: GameState): {
  nextState: GameState;
  message: string;
} {
  if (!state.cultivationUnlocked || !state.spiritRoot?.hasRoot) {
    return { nextState: state, message: 'ต้องเปิดวิถีฝึกตนก่อน จึงจะกลั่นแก่นแท้ได้' };
  }
  const current = state.essencePurity ?? 0;
  if (current >= 100) {
    return { nextState: state, message: 'แก่นแท้ของท่านบริสุทธิ์สมบูรณ์ 100% แล้ว' };
  }
  const cost = 20;
  if (state.spiritStones < cost) {
    return { nextState: state, message: `ต้องใช้ ${cost} หินวิญญาณเพื่อกลั่นแก่นแท้ในตันเถียน` };
  }

  const eff = getEffectiveStats(state);
  const gain = Math.min(
    100 - current,
    4 + Math.floor(eff.mind * 0.08 + eff.body * 0.05) + Math.floor(Math.random() * 3)
  );
  const nextVal = Math.min(100, current + gain);
  const msg = `กลั่นแก่นแท้แห่งมรรคา (-${cost} หินวิญญาณ) แก่นแท้ของตนเองเพิ่ม +${gain}% (รวม ${nextVal}%)`;

  const next: GameState = {
    ...state,
    spiritStones: state.spiritStones - cost,
    essencePurity: nextVal,
    stats: {
      ...state.stats,
      mind: state.stats.mind + (Math.random() < 0.45 ? 1 : 0),
    },
    logs: prependLog(state.logs, {
      id: `log_essence_${Date.now()}`,
      year: state.ageYears,
      month: state.ageMonths,
      title: 'กลั่นแก่นแท้ของตนเอง',
      text: msg,
      rarity: 'rare',
      category: 'มรรคาก้าวที่ 2–4',
      isMajor: false,
      deltaSummary: [`+${gain}% แก่นแท้`, `-${cost} หินวิญญาณ`],
    }),
  };
  return { nextState: syncUnlockedTitles(next), message: msg };
}

export function cultivateHeavenDefiance(state: GameState): {
  nextState: GameState;
  message: string;
} {
  if (!state.cultivationUnlocked || state.realmIndex < 52) {
    return {
      nextState: state,
      message: 'ต้องบรรลุก้าวที่ 3 ขั้น "ก้าวข้ามความว่างเปล่า" ขึ้นไป จึงจะเดินบนเส้นทางฝืนลิขิตสวรรค์ได้',
    };
  }
  const current = state.heavenDefiance ?? 0;
  if (current >= 100) {
    return { nextState: state, message: 'เจตจำนงฝืนลิขิตสวรรค์ของท่านถึงขีดสุด 100% แล้ว' };
  }
  const cost = 35;
  if (state.spiritStones < cost) {
    return { nextState: state, message: `ต้องใช้ ${cost} หินวิญญาณในการหลอมเจตจำนงฝืนสวรรค์` };
  }

  const eff = getEffectiveStats(state);
  const gain = Math.min(
    100 - current,
    5 + Math.floor((eff.mind + eff.body) * 0.04) + Math.floor(Math.random() * 3)
  );
  const nextVal = Math.min(100, current + gain);
  const msg = `ฝืนลิขิตสวรรค์ท้าทายกฎเกณฑ์ (-${cost} หินวิญญาณ) เจตจำนงฝืนสวรรค์เพิ่ม +${gain}% (รวม ${nextVal}%)`;

  const next: GameState = {
    ...state,
    spiritStones: state.spiritStones - cost,
    heavenDefiance: nextVal,
    fame: state.fame + 15,
    logs: prependLog(state.logs, {
      id: `log_defiance_${Date.now()}`,
      year: state.ageYears,
      month: state.ageMonths,
      title: 'บ่มเพาะเส้นทางฝืนลิขิตสวรรค์',
      text: msg,
      rarity: 'legendary',
      category: 'ก่อนก้าวที่ 4',
      isMajor: true,
      deltaSummary: [`+${gain}% ฝืนลิขิตสวรรค์`, `-${cost} หินวิญญาณ`],
    }),
  };
  return { nextState: syncUnlockedTitles(next), message: msg };
}

// ============================================================
// SECT SYSTEM (ระบบสำนักยุทธภพตามแบบ Way of Xian)
// ============================================================

export function canJoinSect(
  state: GameState,
  sectId: SectId
): { canJoin: boolean; reason: string | null } {
  const sect = getSectById(sectId);
  if (!sect) return { canJoin: false, reason: 'ไม่พบข้อมูลสำนัก' };
  if (state.royalSuccession?.isRoyal || state.originId === 'imperial_royal') {
    return {
      canJoin: false,
      reason: 'เชื้อพระวงศ์แห่งราชวงศ์ไม่สามารถสมัครเข้าสังกัดสำนักอื่นได้',
    };
  }
  if ((state.officialRank ?? 0) > 0) {
    return {
      canJoin: false,
      reason: 'ขุนนางในราชสำนักไม่สามารถสมัครเข้าสังกัดสำนักยุทธ์ได้',
    };
  }
  if (!state.cultivationUnlocked || !state.spiritRoot?.hasRoot) {
    return { canJoin: false, reason: 'ต้องตรวจพบรากปราณและเปิดวิถีฝึกตนก่อนจึงจะเข้าสำนักได้' };
  }
  if (state.sectMembership) {
    const cur = getSectById(state.sectMembership.sectId);
    return {
      canJoin: false,
      reason: `ท่านสังกัดอยู่กับ "${cur?.name || 'สำนักปัจจุบัน'}" แล้ว (ต้องถอนตัวก่อนจึงจะย้ายสำนักได้)`,
    };
  }
  if (state.realmIndex < sect.minRealmIndex) {
    const reqStage = CULTIVATION_STAGES[sect.minRealmIndex]?.fullName || `ขั้นที่ ${sect.minRealmIndex + 1}`;
    return { canJoin: false, reason: `ต้องบรรลุระดับพลัง "${reqStage}" ขึ้นไป` };
  }
  if (sect.minKarma !== undefined && state.karma < sect.minKarma) {
    return { canJoin: false, reason: `สำนักธรรมะต้องการค่าความดีอย่างน้อย ${sect.minKarma}` };
  }
  if (sect.maxKarma !== undefined && state.karma > sect.maxKarma) {
    return { canJoin: false, reason: `นิกายสายมารรับเฉพาะผู้มีค่าความดีไม่เกิน ${sect.maxKarma}` };
  }
  if (state.spiritStones < sect.entryFeeStones) {
    return { canJoin: false, reason: `ต้องใช้หินวิญญาณ ${sect.entryFeeStones} ก้อนเป็นค่าแรกเข้าสำนัก` };
  }
  return { canJoin: true, reason: null };
}

export function joinSect(
  state: GameState,
  sectId: SectId
): { nextState: GameState; success: boolean; message: string } {
  const check = canJoinSect(state, sectId);
  const sect = getSectById(sectId);
  if (!check.canJoin || !sect) {
    return { nextState: state, success: false, message: check.reason || 'ไม่สามารถเข้าสำนักได้' };
  }

  const membership: SectMembershipState = {
    sectId: sect.id,
    rankId: 'outer',
    contribution: 0,
    joinedYear: state.ageYears,
    lastMissionYear: state.ageYears,
    missionsUsedYear: 0,
    lastSermonYear: -1,
    lastSparYear: -1,
    lastMasterDecreeYear: -1,
    sectProsperity: 60,
    reputationInSect: 15,
  };

  const nextPath =
    sect.alignment === 'demonic' && state.cultivationPath !== 'demonic'
      ? 'demonic'
      : state.cultivationPath;

  const msg = `คำนับป้ายวิญญาณและเจ้าสำนัก "${sect.elderName}" เข้าร่วม "${sect.name}" ในฐานะศิษย์นอกสำนักสำเร็จ! (-${sect.entryFeeStones} หินวิญญาณ)`;
  const next: GameState = {
    ...state,
    spiritStones: state.spiritStones - sect.entryFeeStones,
    fame: state.fame + 15,
    cultivationPath: nextPath,
    sectMembership: membership,
    logs: prependLog(state.logs, {
      id: `log_join_sect_${Date.now()}`,
      year: state.ageYears,
      month: state.ageMonths,
      title: `เข้าสังกัด ${sect.name}`,
      text: msg,
      rarity: 'rare',
      category: 'สำนักยุทธภพ',
      isMajor: true,
      deltaSummary: [`เข้าสังกัด ${sect.name}`, `-${sect.entryFeeStones} หินวิญญาณ`, '+15 ชื่อเสียง'],
    }),
  };
  return { nextState: syncUnlockedTitles(next), success: true, message: msg };
}

export function leaveSect(state: GameState): { nextState: GameState; message: string } {
  const mem = state.sectMembership;
  if (!mem) {
    return { nextState: state, message: 'ท่านมิได้สังกัดสำนักใดอยู่ในขณะนี้' };
  }
  const sect = getSectById(mem.sectId);
  const fameLoss = Math.min(state.fame, 25);
  const msg = `ประกาศถอนตัวออกจาก "${sect?.name || 'สำนัก'}" เป็นผู้ฝึกตนอิสระ (เสียชื่อเสียง -${fameLoss})`;
  const next: GameState = {
    ...state,
    fame: Math.max(0, state.fame - fameLoss),
    sectMembership: null,
    logs: prependLog(state.logs, {
      id: `log_leave_sect_${Date.now()}`,
      year: state.ageYears,
      month: state.ageMonths,
      title: `ถอนตัวจาก ${sect?.name || 'สำนัก'}`,
      text: msg,
      rarity: 'uncommon',
      category: 'สำนักยุทธภพ',
      isMajor: true,
      deltaSummary: ['เป็นผู้ฝึกตนอิสระ', `-${fameLoss} ชื่อเสียง`],
    }),
  };
  return { nextState: syncUnlockedTitles(next), message: msg };
}

export function performSectMission(
  state: GameState,
  missionId: string
): { nextState: GameState; success: boolean; message: string } {
  const mem = state.sectMembership;
  if (!mem) {
    return { nextState: state, success: false, message: 'ต้องเข้าสังกัดสำนักก่อนจึงจะรับภารกิจได้' };
  }
  const sect = getSectById(mem.sectId);
  const rankMeta = getSectRankMeta(mem.rankId);
  const mission = SECT_MISSIONS.find((m) => m.id === missionId);
  if (!sect || !mission) {
    return { nextState: state, success: false, message: 'ไม่พบภารกิจที่เลือก' };
  }

  const used = mem.lastMissionYear === state.ageYears ? mem.missionsUsedYear : 0;
  if (used >= 3) {
    return { nextState: state, success: false, message: 'ปีนี้ทำภารกิจสำนักครบ 3/3 ครั้งแล้ว รอขึ้นปีใหม่' };
  }
  if (rankMeta.order < mission.minRankOrder) {
    const reqRank = SECT_RANKS.find((r) => r.order === mission.minRankOrder);
    return {
      nextState: state,
      success: false,
      message: `ต้องมีตำแหน่งอย่างน้อย "${reqRank?.name || `ระดับ ${mission.minRankOrder}`}"`,
    };
  }
  if (state.realmIndex < mission.minRealmIndex) {
    const reqStage = CULTIVATION_STAGES[mission.minRealmIndex]?.fullName || `ขั้นที่ ${mission.minRealmIndex + 1}`;
    return { nextState: state, success: false, message: `ต้องบรรลุ "${reqStage}" ก่อนจึงรับภารกิจนี้ได้` };
  }

  const eff = getEffectiveStats(state);
  const realmAdv = Math.max(0, state.realmIndex - mission.minRealmIndex);
  const baseSuccess =
    mission.tier === 'easy'
      ? 92
      : mission.tier === 'medium'
        ? 78
        : 65;
  const successChance = Math.min(
    98,
    Math.max(45, baseSuccess + realmAdv * 4 + Math.floor((eff.body + eff.wisdom + eff.luck) * 0.08))
  );
  const succeeded = Math.random() * 100 <= successChance;

  const nextMem: SectMembershipState = {
    ...mem,
    lastMissionYear: state.ageYears,
    missionsUsedYear: used + 1,
  };

  if (succeeded) {
    const demonicMult = sect.alignment === 'demonic' ? 1.15 : 1;
    const contribGain = Math.round(mission.contributionReward * demonicMult);
    const stonesGain = Math.round(mission.stonesReward * demonicMult);
    const silverGain = Math.round(mission.silverReward * demonicMult);

    nextMem.contribution += contribGain;
    nextMem.reputationInSect = Math.min(100, mem.reputationInSect + (mission.tier === 'hard' ? 6 : 3));
    nextMem.sectProsperity = Math.min(100, (mem.sectProsperity ?? 60) + (mission.tier === 'hard' ? 3 : 1));

    const nextInv = state.inventory.map((e) => ({ ...e }));
    let bonusLabel = '';
    if (mission.bonusItemId && Math.random() < 0.65) {
      addItemToList(nextInv, mission.bonusItemId, 1);
      const bonusItem = getItemById(mission.bonusItemId);
      if (bonusItem) bonusLabel = ` และพบ "${bonusItem.name}"`;
    }

    const msg = `ปฏิบัติภารกิจ "${mission.title}" สำเร็จ! (+${contribGain} คุณูปการสำนัก, +${stonesGain} หินวิญญาณ, +${silverGain} ตำลึง${bonusLabel})`;
    const next: GameState = {
      ...state,
      spiritStones: state.spiritStones + stonesGain,
      silver: state.silver + silverGain,
      fame: state.fame + mission.fameReward,
      inventory: nextInv,
      sectMembership: nextMem,
      logs: prependLog(state.logs, {
        id: `log_sect_mission_${Date.now()}`,
        year: state.ageYears,
        month: state.ageMonths,
        title: `ภารกิจสำนักสำเร็จ: ${mission.title}`,
        text: msg,
        rarity: mission.tier === 'hard' ? 'rare' : 'uncommon',
        category: sect.name,
        isMajor: mission.tier === 'hard',
        deltaSummary: [`+${contribGain} คุณูปการ`, `+${stonesGain} หินวิญญาณ`, `+${silverGain} ตำลึง`],
      }),
    };
    return { nextState: syncUnlockedTitles(next), success: true, message: msg };
  }

  const partialContrib = Math.max(10, Math.floor(mission.contributionReward * 0.25));
  nextMem.contribution += partialContrib;
  const dmg = Math.max(2, mission.failDamage);
  const msg = `ภารกิจ "${mission.title}" ประสบอุปสรรค! บาดเจ็บ -${dmg} สุขภาพ แต่ได้รับคุณูปการปลอบใจ +${partialContrib}`;
  const next: GameState = {
    ...state,
    health: Math.max(5, state.health - dmg),
    sectMembership: nextMem,
    logs: prependLog(state.logs, {
      id: `log_sect_mission_fail_${Date.now()}`,
      year: state.ageYears,
      month: state.ageMonths,
      title: `ภารกิจสำนักติดขัด: ${mission.title}`,
      text: msg,
      rarity: 'common',
      category: sect.name,
      isMajor: false,
      deltaSummary: [`-${dmg} สุขภาพ`, `+${partialContrib} คุณูปการ`],
    }),
  };
  return { nextState: syncUnlockedTitles(next), success: false, message: msg };
}

export function attendSectSermon(state: GameState): {
  nextState: GameState;
  success: boolean;
  message: string;
} {
  const mem = state.sectMembership;
  if (!mem) {
    return { nextState: state, success: false, message: 'ต้องเข้าสังกัดสำนักก่อน' };
  }
  const sect = getSectById(mem.sectId);
  if ((mem.lastSermonYear ?? -1) === state.ageYears) {
    return { nextState: state, success: false, message: 'ปีนี้เข้าฟังบรรยายธรรมของผู้อาวุโสแล้ว รอปีหน้า' };
  }

  const eff = getEffectiveStats(state);
  const stage = CULTIVATION_STAGES[state.realmIndex] || CULTIVATION_STAGES[0];
  const qiGain = Math.max(
    45,
    Math.round(stage.qiRequired * 0.14 + eff.wisdom * 1.4 + eff.mind * 1.1)
  );
  const contribGain = 35;

  const nextMem: SectMembershipState = {
    ...mem,
    contribution: mem.contribution + contribGain,
    lastSermonYear: state.ageYears,
  };

  const msg = `เข้าฟังบรรยายธรรมจาก ${sect?.elderName || 'เจ้าสำนัก'} จิตใจปลอดโปร่ง (+${qiGain} ปราณ, +${contribGain} คุณูปการ, +1 ปัญญา/จิตใจ)`;
  const next: GameState = {
    ...state,
    qi: state.qi + qiGain,
    stats: {
      ...state.stats,
      wisdom: state.stats.wisdom + 1,
      mind: state.stats.mind + 1,
    },
    sectMembership: nextMem,
    logs: prependLog(state.logs, {
      id: `log_sect_sermon_${Date.now()}`,
      year: state.ageYears,
      month: state.ageMonths,
      title: `ฟังบรรยายธรรม ณ ${sect?.name || 'สำนัก'}`,
      text: msg,
      rarity: 'uncommon',
      category: sect?.name || 'สำนักยุทธภพ',
      isMajor: false,
      deltaSummary: [`+${qiGain} ปราณ`, `+${contribGain} คุณูปการ`, '+1 ปัญญา', '+1 จิตใจ'],
    }),
  };
  return { nextState: syncUnlockedTitles(next), success: true, message: msg };
}

export function sparInSectArena(state: GameState): {
  nextState: GameState;
  won: boolean;
  message: string;
} {
  const mem = state.sectMembership;
  if (!mem) {
    return { nextState: state, won: false, message: 'ต้องเข้าสังกัดสำนักก่อน' };
  }
  const sect = getSectById(mem.sectId);
  if ((mem.lastSparYear ?? -1) === state.ageYears) {
    return { nextState: state, won: false, message: 'ปีนี้ประลองในลานประลองสำนักแล้ว รอปีหน้า' };
  }

  const eff = getEffectiveStats(state);
  const rankMeta = getSectRankMeta(mem.rankId);
  let techCombatBonus = 0;
  if (state.equippedTechniqueId) {
    const lt = state.techniques.find((t) => t.id === state.equippedTechniqueId);
    const tech = getTechniqueById(state.equippedTechniqueId);
    if (tech && lt) {
      techCombatBonus = Math.min(14, Math.floor((tech.combatPower + (lt.level - 1) * 12) / 15));
    }
  }
  const winChance = Math.min(
    94,
    Math.max(35, 45 + Math.round((eff.body + eff.mind) * 0.25) + rankMeta.order * 4 + techCombatBonus)
  );
  const won = Math.random() * 100 <= winChance;
  const contribGain = won ? 65 : 22;
  const stonesGain = won ? 6 + rankMeta.order * 2 : 0;
  const fameGain = won ? 14 : 3;

  const nextMem: SectMembershipState = {
    ...mem,
    contribution: mem.contribution + contribGain,
    reputationInSect: Math.min(100, mem.reputationInSect + (won ? 5 : 1)),
    lastSparYear: state.ageYears,
  };

  const msg = won
    ? `คว้าชัยบนลานประลองศิษย์แห่ง ${sect?.name || 'สำนัก'}! (+${contribGain} คุณูปการ, +${stonesGain} หินวิญญาณ, +${fameGain} ชื่อเสียง, +1 กายา)`
    : `ประลองแลกเปลี่ยนเพลงกระบี่กับศิษย์พี่อย่างสูสี ได้ประสบการณ์ (+${contribGain} คุณูปการ, +${fameGain} ชื่อเสียง)`;

  const next: GameState = {
    ...state,
    spiritStones: state.spiritStones + stonesGain,
    fame: state.fame + fameGain,
    health: won ? state.health : Math.max(10, state.health - 6),
    stats: {
      ...state.stats,
      body: state.stats.body + (won ? 1 : Math.random() < 0.5 ? 1 : 0),
    },
    sectMembership: nextMem,
    logs: prependLog(state.logs, {
      id: `log_sect_spar_${Date.now()}`,
      year: state.ageYears,
      month: state.ageMonths,
      title: won ? 'ชนะการประลองลานศิษย์สำนัก' : 'ประลองฝึกฝีมือในสำนัก',
      text: msg,
      rarity: won ? 'rare' : 'common',
      category: sect?.name || 'สำนักยุทธภพ',
      isMajor: won,
      deltaSummary: won
        ? [`+${contribGain} คุณูปการ`, `+${stonesGain} หินวิญญาณ`, '+1 กายา']
        : [`+${contribGain} คุณูปการ`, '-6 สุขภาพ'],
    }),
  };
  return { nextState: syncUnlockedTitles(next), won, message: msg };
}

export function promoteSectRank(state: GameState): {
  nextState: GameState;
  success: boolean;
  message: string;
} {
  const mem = state.sectMembership;
  if (!mem) {
    return { nextState: state, success: false, message: 'ยังมิได้เข้าสังกัดสำนักใด' };
  }
  const sect = getSectById(mem.sectId);
  const currentRank = getSectRankMeta(mem.rankId);
  const nextRank = SECT_RANKS.find((r) => r.order === currentRank.order + 1);
  if (!nextRank) {
    return { nextState: state, success: false, message: 'ท่านดำรงตำแหน่งสูงสุดเป็น "เจ้าสำนัก" แล้ว!' };
  }
  if (mem.contribution < nextRank.requiredContribution) {
    return {
      nextState: state,
      success: false,
      message: `ต้องสะสมแต้มคุณูปการให้ครบ ${nextRank.requiredContribution} (ปัจจุบันมี ${mem.contribution})`,
    };
  }
  if (state.realmIndex < nextRank.minRealmIndex) {
    const reqStage = CULTIVATION_STAGES[nextRank.minRealmIndex]?.fullName || `ขั้นที่ ${nextRank.minRealmIndex + 1}`;
    return {
      nextState: state,
      success: false,
      message: `ต้องบรรลุระดับพลัง "${reqStage}" ก่อนจึงรับตำแหน่ง "${nextRank.name}" ได้`,
    };
  }

  const nextMem: SectMembershipState = {
    ...mem,
    rankId: nextRank.id,
    contribution: Math.max(0, mem.contribution - nextRank.requiredContribution),
    reputationInSect: Math.min(100, mem.reputationInSect + 10),
  };

  const bonusStones = nextRank.order * 8;
  const msg = `ได้รับแต่งตั้งเป็น "${nextRank.name}" แห่ง ${sect?.name || 'สำนัก'}! เบี้ยหวัดใหม่ ${nextRank.monthlyStoneStipend} หินวิญญาณ/เดือน (+${bonusStones} หินวิญญาณรางวัลเลื่อนตำแหน่ง)`;
  const next: GameState = {
    ...state,
    spiritStones: state.spiritStones + bonusStones,
    fame: state.fame + nextRank.order * 15,
    sectMembership: nextMem,
    logs: prependLog(state.logs, {
      id: `log_sect_promote_${Date.now()}`,
      year: state.ageYears,
      month: state.ageMonths,
      title: `เลื่อนตำแหน่งสำนัก: ${nextRank.name}`,
      text: msg,
      rarity: nextRank.order >= 5 ? 'legendary' : 'rare',
      category: sect?.name || 'สำนักยุทธภพ',
      isMajor: true,
      deltaSummary: [nextRank.name, `+${bonusStones} หินวิญญาณ`],
    }),
  };
  return { nextState: syncUnlockedTitles(next), success: true, message: msg };
}

export function buySectTreasuryOffer(
  state: GameState,
  offerId: string
): { nextState: GameState; success: boolean; message: string } {
  const mem = state.sectMembership;
  if (!mem) {
    return { nextState: state, success: false, message: 'ต้องเข้าสังกัดสำนักก่อนจึงเบิกคลังสมบัติได้' };
  }
  const sect = getSectById(mem.sectId);
  const rankMeta = getSectRankMeta(mem.rankId);
  const offer = SECT_TREASURY_OFFERS.find((o) => o.id === offerId);
  if (!offer) {
    return { nextState: state, success: false, message: 'ไม่พบรายการแลกของในคลังสำนัก' };
  }
  if (offer.allowedSectIds && !offer.allowedSectIds.includes(mem.sectId)) {
    return { nextState: state, success: false, message: 'รายการนี้สงวนไว้เฉพาะสำนักที่กำหนดเท่านั้น' };
  }
  if (rankMeta.order < offer.minRankOrder) {
    const reqRank = SECT_RANKS.find((r) => r.order === offer.minRankOrder);
    return {
      nextState: state,
      success: false,
      message: `ต้องมีตำแหน่งอย่างน้อย "${reqRank?.name || `ระดับ ${offer.minRankOrder}`}"`,
    };
  }
  if (mem.contribution < offer.contributionCost) {
    return {
      nextState: state,
      success: false,
      message: `แต้มคุณูปการไม่พอ (ต้องการ ${offer.contributionCost} มีอยู่ ${mem.contribution})`,
    };
  }

  const nextMem: SectMembershipState = {
    ...mem,
    contribution: mem.contribution - offer.contributionCost,
  };

  if (offer.kind === 'stones') {
    const amount = offer.stonesAmount ?? 12;
    const msg = `เบิกหินวิญญาณจากคลังสำนัก +${amount} ก้อน (-${offer.contributionCost} คุณูปการ)`;
    const next: GameState = {
      ...state,
      spiritStones: state.spiritStones + amount,
      sectMembership: nextMem,
      logs: prependLog(state.logs, {
        id: `log_sect_buy_${Date.now()}`,
        year: state.ageYears,
        month: state.ageMonths,
        title: `เบิกคลังสำนัก: ${offer.name}`,
        text: msg,
        rarity: 'uncommon',
        category: sect?.name || 'คลังสำนัก',
        isMajor: false,
      }),
    };
    return { nextState: syncUnlockedTitles(next), success: true, message: msg };
  }

  if (offer.kind === 'technique' && offer.targetId) {
    const tech = getTechniqueById(offer.targetId);
    if (!tech) {
      return { nextState: state, success: false, message: 'ไม่พบวิชาที่ระบุ' };
    }
    if (state.techniques.some((t) => t.id === tech.id)) {
      return { nextState: state, success: false, message: `ท่านเรียนรู้วิชา "${tech.name}" ไปแล้ว` };
    }
    const msg = `แลกคัมภีร์ลับคลังสำนัก! บรรลุเคล็ดวิชา "${tech.name}" Lv.1 (-${offer.contributionCost} คุณูปการ)`;
    const next: GameState = {
      ...state,
      techniques: [...state.techniques, { id: tech.id, level: 1, exp: 0 }],
      equippedTechniqueId: state.equippedTechniqueId || tech.id,
      sectMembership: nextMem,
      logs: prependLog(state.logs, {
        id: `log_sect_tech_${Date.now()}`,
        year: state.ageYears,
        month: state.ageMonths,
        title: `เรียนรู้วิชาลับสำนัก: ${tech.name}`,
        text: msg,
        rarity: tech.rarity,
        category: sect?.name || 'คลังสำนัก',
        isMajor: true,
      }),
    };
    return { nextState: syncUnlockedTitles(next), success: true, message: msg };
  }

  if (offer.kind === 'item' && offer.targetId) {
    const item = getItemById(offer.targetId);
    if (!item) {
      return { nextState: state, success: false, message: 'ไม่พบไอเทมที่ระบุ' };
    }
    const qty = offer.quantity ?? 1;
    const nextInv = state.inventory.map((e) => ({ ...e }));
    addItemToList(nextInv, item.id, qty);
    const msg = `แลกสมบัติสำนักได้รับ "${item.name}" x${qty} (-${offer.contributionCost} คุณูปการ)`;
    const next: GameState = {
      ...state,
      inventory: nextInv,
      sectMembership: nextMem,
      logs: prependLog(state.logs, {
        id: `log_sect_item_${Date.now()}`,
        year: state.ageYears,
        month: state.ageMonths,
        title: `แลกคลังสำนัก: ${item.name}`,
        text: msg,
        rarity: item.rarity,
        category: sect?.name || 'คลังสำนัก',
        isMajor: item.rarity === 'legendary',
      }),
    };
    return { nextState: syncUnlockedTitles(next), success: true, message: msg };
  }

  return { nextState: state, success: false, message: 'ไม่สามารถทำรายการแลกของได้' };
}

export function executeSectMasterDecree(
  state: GameState,
  decree: 'recruit' | 'tribute' | 'expedition'
): { nextState: GameState; success: boolean; message: string } {
  const mem = state.sectMembership;
  if (!mem || mem.rankId !== 'sect_master') {
    return { nextState: state, success: false, message: 'สงวนไว้เฉพาะเจ้าสำนักเท่านั้น' };
  }
  const sect = getSectById(mem.sectId);
  if ((mem.lastMasterDecreeYear ?? -1) === state.ageYears) {
    return { nextState: state, success: false, message: 'ปีนี้ประกาศโองการเจ้าสำนักไปแล้ว รอปีหน้า' };
  }

  const nextMem: SectMembershipState = {
    ...mem,
    lastMasterDecreeYear: state.ageYears,
  };

  if (decree === 'recruit') {
    const cost = 200;
    if (state.silver < cost) {
      return { nextState: state, success: false, message: `ต้องใช้ ${cost} ตำลึงในการเปิดรับศิษย์รุ่นใหม่` };
    }
    nextMem.reputationInSect = Math.min(100, nextMem.reputationInSect + 15);
    nextMem.sectProsperity = Math.min(100, (mem.sectProsperity ?? 60) + 10);
    nextMem.contribution += 160;
    const msg = `ประกาศโองการรับศิษย์ทั่วหล้าสู่ "${sect?.name || 'สำนัก'}" (-${cost} ตำลึง) ชื่อเสียง +45, บารมีสำนัก +15%, คุณูปการ +160`;
    const next: GameState = {
      ...state,
      silver: state.silver - cost,
      fame: state.fame + 45,
      sectMembership: nextMem,
      logs: prependLog(state.logs, {
        id: `log_sect_decree_recruit_${Date.now()}`,
        year: state.ageYears,
        month: state.ageMonths,
        title: `โองการเจ้าสำนัก: รับศิษย์ใหญ่`,
        text: msg,
        rarity: 'rare',
        category: sect?.name || 'สำนักยุทธภพ',
        isMajor: true,
      }),
    };
    return { nextState: syncUnlockedTitles(next), success: true, message: msg };
  }

  if (decree === 'tribute') {
    const stonesGain = 38 + Math.floor(mem.reputationInSect * 0.35);
    const silverGain = 360 + Math.floor(mem.reputationInSect * 3);
    nextMem.reputationInSect = Math.max(0, nextMem.reputationInSect - 5);
    const msg = `เรียกเก็บบรรณาการจากสาขาย่อยและเมืองใต้พิทักษ์ ได้รับ +${stonesGain} หินวิญญาณ และ +${silverGain} ตำลึง`;
    const next: GameState = {
      ...state,
      spiritStones: state.spiritStones + stonesGain,
      silver: state.silver + silverGain,
      sectMembership: nextMem,
      logs: prependLog(state.logs, {
        id: `log_sect_decree_tribute_${Date.now()}`,
        year: state.ageYears,
        month: state.ageMonths,
        title: `โองการเจ้าสำนัก: เก็บบรรณาการสาขา`,
        text: msg,
        rarity: 'uncommon',
        category: sect?.name || 'สำนักยุทธภพ',
        isMajor: true,
      }),
    };
    return { nextState: syncUnlockedTitles(next), success: true, message: msg };
  }

  // expedition
  const nextInv = state.inventory.map((e) => ({ ...e }));
  const lootPool = ['pill_golden_lotus', 'ore_phoenix_ember', 'treasure_beast_core', 'pill_foundation_dew'];
  const pickedId = lootPool[Math.floor(Math.random() * lootPool.length)];
  addItemToList(nextInv, pickedId, 1);
  const lootItem = getItemById(pickedId);
  const stonesGain = 24;
  nextMem.contribution += 120;
  const msg = `ส่งขบวนผู้อาวุโสสำรวจแดนลับ ค้นพบ "${lootItem?.name || 'สมบัติวิญญาณ'}" และ +${stonesGain} หินวิญญาณ (+120 คุณูปการ)`;
  const next: GameState = {
    ...state,
    spiritStones: state.spiritStones + stonesGain,
    fame: state.fame + 30,
    inventory: nextInv,
    sectMembership: nextMem,
    logs: prependLog(state.logs, {
      id: `log_sect_decree_exp_${Date.now()}`,
      year: state.ageYears,
      month: state.ageMonths,
      title: `โองการเจ้าสำนัก: ส่งกองสำรวจแดนลับ`,
      text: msg,
      rarity: 'rare',
      category: sect?.name || 'สำนักยุทธภพ',
      isMajor: true,
    }),
  };
  return { nextState: syncUnlockedTitles(next), success: true, message: msg };
}

// ============================================================
// DYNASTY SYSTEM (ระบบราชวงศ์และปกครองอาณาจักรตามแบบ Way of Xian)
// ============================================================

export function getDynastyPeerageLabel(state: GameState): string {
  const royal = state.royalSuccession;
  if (!royal || !royal.isRoyal) return DYNASTY_PEERAGE_LABELS.none;
  if (royal.royalRole === 'emperor' || royal.royalRole === 'empress') {
    if (state.cultivationUnlocked && state.realmIndex >= 27) {
      return DYNASTY_PEERAGE_LABELS.immortal_sovereign;
    }
    return royal.royalRole === 'empress' ? 'องค์จักรพรรดินี' : 'องค์จักรพรรดิ';
  }
  const peerage = royal.peerageId || 'prince';
  if (peerage === 'prince') {
    return royal.royalRole === 'princess' ? 'องค์หญิงแห่งราชวงศ์' : 'องค์ชายแห่งราชวงศ์';
  }
  return DYNASTY_PEERAGE_LABELS[peerage] || DYNASTY_PEERAGE_LABELS.prince;
}

export function claimCrownHeirTitle(state: GameState): {
  nextState: GameState;
  success: boolean;
  message: string;
} {
  const royal = state.royalSuccession;
  if (!royal || !royal.isRoyal) {
    return { nextState: state, success: false, message: 'ต้องเป็นเชื้อพระวงศ์จึงขอสถาปนาเป็นรัชทายาทได้' };
  }
  if (royal.royalRole === 'emperor' || royal.royalRole === 'empress') {
    return { nextState: state, success: false, message: 'ท่านครองราชย์เป็นประมุขสูงสุดแล้ว' };
  }
  if (royal.peerageId === 'crown_heir') {
    return { nextState: state, success: false, message: 'ท่านได้รับการสถาปนาเป็นองค์รัชทายาท (ไท่จื่อ) แล้ว' };
  }
  if (state.ageYears < 15) {
    return { nextState: state, success: false, message: 'ต้องมีอายุอย่างน้อย 15 ปีจึงทูลขอตำแหน่งองค์รัชทายาทได้' };
  }
  if (royal.courtSupport < 65) {
    return {
      nextState: state,
      success: false,
      message: `ต้องมีเสียงสนับสนุนขุนนางอย่างน้อย 65% (ปัจจุบัน ${royal.courtSupport}%)`,
    };
  }
  const activeRivals = royal.siblings.filter((s) => s.status === 'rival').length;
  if (activeRivals > 1) {
    return {
      nextState: state,
      success: false,
      message: `ยังมีพี่น้องคู่แข่งบัลลังก์มากเกินไป (เหลือคู่แข่งได้ไม่เกิน 1 พระองค์ ปัจจุบันเหลือ ${activeRivals})`,
    };
  }

  const nextRoyal: RoyalSuccessionState = {
    ...royal,
    peerageId: 'crown_heir',
    courtSupport: Math.min(100, royal.courtSupport + 8),
    mandateOfHeaven: Math.min(100, (royal.mandateOfHeaven ?? 70) + 10),
  };

  const msg = `มีพระราชโองการสถาปนาท่านขึ้นเป็น "องค์รัชทายาท (ไท่จื่อ)" แห่ง${royal.dynastyName || 'ราชวงศ์ดาราทอง'}!`;
  const next: GameState = {
    ...state,
    fame: state.fame + 85,
    royalSuccession: nextRoyal,
    logs: prependLog(state.logs, {
      id: `log_crown_heir_${Date.now()}`,
      year: state.ageYears,
      month: state.ageMonths,
      title: 'ได้รับสถาปนาเป็นองค์รัชทายาท',
      text: msg,
      rarity: 'legendary',
      category: 'ราชวงศ์',
      isMajor: true,
      deltaSummary: ['องค์รัชทายาท', '+85 ชื่อเสียง', '+8% เสียงขุนนาง'],
    }),
  };
  return { nextState: syncUnlockedTitles(next), success: true, message: msg };
}

export function canFoundNewDynasty(state: GameState): {
  eligible: boolean;
  reason: string | null;
} {
  if (state.royalSuccession?.isRoyal) {
    return { eligible: false, reason: 'ท่านอยู่ในราชวงศ์อยู่แล้ว' };
  }
  if (state.ageYears < 20) {
    return { eligible: false, reason: 'ต้องมีอายุอย่างน้อย 20 ปี' };
  }
  const byOfficial = state.officialRank >= 1 && state.officialRank <= 2;
  const byCultivation = state.cultivationUnlocked && state.realmIndex >= 15;
  const byFame = state.fame >= 450;
  if (!byOfficial && !byCultivation && !byFame) {
    return {
      eligible: false,
      reason: 'ต้องเป็นขุนนางขั้น 1–2 หรือผู้ฝึกตนขั้นหลอมแก่นปราณขึ้นไป หรือมีชื่อเสียงครบ 450',
    };
  }
  if (state.silver < 1500) {
    return { eligible: false, reason: 'ต้องมีทุนทรัพย์ส่วนตัวอย่างน้อย 1,500 ตำลึงสำหรับตั้งราชสำนักใหม่' };
  }
  return { eligible: true, reason: null };
}

export function foundNewDynasty(
  state: GameState,
  customDynastyName?: string
): { nextState: GameState; success: boolean; message: string } {
  const check = canFoundNewDynasty(state);
  if (!check.eligible) {
    return { nextState: state, success: false, message: check.reason || 'ยังไม่เข้าเกณฑ์สถาปนาราชวงศ์' };
  }

  const gender = state.appearance?.gender || 'male';
  const cleanName = customDynastyName?.trim();
  const dynastyName = cleanName
    ? cleanName.startsWith('ราชวงศ์')
      ? cleanName
      : `ราชวงศ์${cleanName}`
    : `ราชวงศ์${state.characterName.slice(0, 6)}`;
  const role: RoyalRole = gender === 'female' ? 'empress' : 'emperor';
  const roleTitle = role === 'empress' ? 'องค์จักรพรรดินีปฐมกษัตริย์' : 'องค์จักรพรรดิปฐมกษัตริย์';
  const founderPower = Math.max(420, getRoyalPowerScore(state));

  const spouse = state.npcs.find((n) => n.isSpouse);
  const founderGeneral = pickDifferentGeneralName();
  const royalState: RoyalSuccessionState = {
    isRoyal: true,
    royalRole: role,
    fatherName: state.characterName,
    fatherAge: state.ageYears,
    fatherStatus: 'abdicated',
    fatherPower: founderPower,
    courtSupport: 86,
    siblings: [],
    usurpCooldownMonths: 0,
    ascendedYear: state.ageYears,
    generalName: founderGeneral,
    generalLoyalty: 84,
    generalPower: 280,
    betrayalCooldownMonths: 6,
    dynastyName,
    eraName: 'ปฐมดารา',
    tributaryCount: 1,
    peerageId: state.cultivationUnlocked && state.realmIndex >= 27 ? 'immortal_sovereign' : 'monarch',
    treasurySilver: 1600,
    nationalStability: 72,
    militaryPower: 70,
    peopleProsperity: 68,
    mandateOfHeaven: 82,
    reignYears: 1,
    crownHeirId: null,
    courtMembers: buildEmperorCourtMembers(gender === 'female', spouse?.name, founderGeneral),
    factions: buildDefaultRoyalFactions(state.characterName),
    retainers: buildDefaultRoyalRetainers(),
    monthlyActivity: 'imperial_court_review',
    courtLifeEnabled: true,
    commandCooldowns: {},
    intelStacks: 1,
    imperialPetitionsUsedYear: 0,
    imperialPetitionsLastYear: state.ageYears,
    activeImperialPetitionId: null,
    dynastyChronicle: [
      {
        id: `chr_found_${Date.now()}`,
        year: state.ageYears,
        title: `สถาปนา${dynastyName}`,
        summary: `ประกาศสถาปนา${dynastyName} รัชศก "ปฐมดารา" ปีที่ 1`,
      },
    ],
  };

  const msg = `ประกาศสถาปนา "${dynastyName}" อย่างยิ่งใหญ่! ท่านเถลิงถวัลยราชสมบัติเป็น ${roleTitle} เปิดศักราชใหม่แห่งแผ่นดิน! (-1,500 ตำลึง)`;
  const next: GameState = {
    ...state,
    silver: state.silver - 1500,
    fame: state.fame + 260,
    officialRank: 0,
    officialMerit: 0,
    royalSuccession: royalState,
    unlockedTitleIds: state.unlockedTitleIds.includes('title_dynasty_founder')
      ? state.unlockedTitleIds
      : [...state.unlockedTitleIds, 'title_dynasty_founder'],
    logs: prependLog(state.logs, {
      id: `log_found_dynasty_${Date.now()}`,
      year: state.ageYears,
      month: state.ageMonths,
      title: `สถาปนา ${dynastyName}!`,
      text: msg,
      rarity: 'legendary',
      category: 'ราชวงศ์',
      isMajor: true,
      deltaSummary: [dynastyName, roleTitle, '+260 ชื่อเสียง', '-1,500 ตำลึง'],
    }),
  };
  return { nextState: syncUnlockedTitles(next), success: true, message: msg };
}

export function issueImperialEdict(
  state: GameState,
  edictId: 'tax_cut' | 'levy_tax' | 'drill_army' | 'purge_corrupt'
): { nextState: GameState; success: boolean; message: string } {
  const royal = state.royalSuccession;
  if (!royal || !royal.isRoyal || (royal.royalRole !== 'emperor' && royal.royalRole !== 'empress')) {
    return { nextState: state, success: false, message: 'ต้องครองราชย์เป็นประมุขราชวงศ์ก่อนจึงออกราชโองการได้' };
  }
  const edict = DYNASTY_EDICTS.find((e) => e.id === edictId);
  if (!edict) return { nextState: state, success: false, message: 'ไม่พบราชโองการที่เลือก' };
  if ((royal.lastEdictYear ?? -1) === state.ageYears) {
    return { nextState: state, success: false, message: 'ปีนี้ประกาศพระราชโองการใหญ่ไปแล้ว รอขึ้นปีใหม่' };
  }

  const treasury = royal.treasurySilver ?? 800;
  if (treasury < edict.treasuryCost) {
    return {
      nextState: state,
      success: false,
      message: `เงินในพระคลังหลวงไม่พอ (ต้องการ ${edict.treasuryCost} ตำลึง มีอยู่ ${treasury} ตำลึง)`,
    };
  }

  const nextRoyal: RoyalSuccessionState = {
    ...royal,
    treasurySilver: treasury - edict.treasuryCost,
    lastEdictYear: state.ageYears,
  };
  let fameGain = 20;
  let msg = '';

  if (edictId === 'tax_cut') {
    nextRoyal.peopleProsperity = Math.min(100, (royal.peopleProsperity ?? 65) + 12);
    nextRoyal.nationalStability = Math.min(100, (royal.nationalStability ?? 70) + 6);
    nextRoyal.mandateOfHeaven = Math.min(100, (royal.mandateOfHeaven ?? 75) + 5);
    fameGain = 35;
    msg = `ประกาศราชโองการ "${edict.title}" (-${edict.treasuryCost} ตำลึงคลังหลวง) ความผาสุกไพร่ฟ้า +12, เสถียรภาพ +6, อาณัติสวรรค์ +5`;
  } else if (edictId === 'levy_tax') {
    nextRoyal.treasurySilver = (nextRoyal.treasurySilver ?? 0) + 480;
    nextRoyal.peopleProsperity = Math.max(0, (royal.peopleProsperity ?? 65) - 8);
    nextRoyal.nationalStability = Math.max(0, (royal.nationalStability ?? 70) - 3);
    fameGain = 5;
    msg = `ประกาศราชโองการ "${edict.title}" พระคลังหลวงรับเพิ่ม +480 ตำลึง (ความผาสุก -8, เสถียรภาพ -3)`;
  } else if (edictId === 'drill_army') {
    nextRoyal.militaryPower = Math.min(100, (royal.militaryPower ?? 65) + 12);
    nextRoyal.generalPower = (royal.generalPower ?? 240) + 30;
    nextRoyal.nationalStability = Math.min(100, (royal.nationalStability ?? 70) + 6);
    fameGain = 25;
    msg = `ประกาศราชโองการ "${edict.title}" (-${edict.treasuryCost} ตำลึงคลังหลวง) แสนยานุภาพ +12, พลังทัพหลวง +30, เสถียรภาพ +6`;
  } else {
    nextRoyal.mandateOfHeaven = Math.min(100, (royal.mandateOfHeaven ?? 75) + 10);
    nextRoyal.nationalStability = Math.min(100, (royal.nationalStability ?? 70) + 8);
    nextRoyal.generalLoyalty = Math.min(100, (royal.generalLoyalty ?? 80) + 10);
    nextRoyal.courtSupport = Math.min(100, royal.courtSupport + 5);
    fameGain = 28;
    msg = `ประกาศราชโองการ "${edict.title}" (-${edict.treasuryCost} ตำลึงคลังหลวง) อาณัติสวรรค์ +10, เสถียรภาพ +8, ความภักดีแม่ทัพ +10%`;
  }

  const next: GameState = {
    ...state,
    fame: state.fame + fameGain,
    royalSuccession: nextRoyal,
    logs: prependLog(state.logs, {
      id: `log_dynasty_edict_${Date.now()}`,
      year: state.ageYears,
      month: state.ageMonths,
      title: `ราชโองการ: ${edict.title}`,
      text: msg,
      rarity: 'rare',
      category: royal.dynastyName || 'ราชวงศ์',
      isMajor: true,
    }),
  };
  return { nextState: syncUnlockedTitles(next), success: true, message: msg };
}

export function collectDynastyTaxAndTribute(state: GameState): {
  nextState: GameState;
  success: boolean;
  message: string;
} {
  const royal = state.royalSuccession;
  if (!royal || !royal.isRoyal || (royal.royalRole !== 'emperor' && royal.royalRole !== 'empress')) {
    return { nextState: state, success: false, message: 'ต้องครองราชย์เป็นประมุขราชวงศ์ก่อน' };
  }
  if ((royal.lastTaxYear ?? -1) === state.ageYears) {
    return { nextState: state, success: false, message: 'ปีนี้จัดเก็บภาษีและบรรณาการประจำปีไปแล้ว' };
  }

  const prosperity = royal.peopleProsperity ?? 65;
  const stability = royal.nationalStability ?? 70;
  const taxSilver = Math.max(180, Math.round(160 + prosperity * 3.2 + stability * 2.4));
  const tributeStones = Math.max(4, Math.floor((royal.mandateOfHeaven ?? 75) / 14) + Math.floor(stability / 25));

  const nextRoyal: RoyalSuccessionState = {
    ...royal,
    treasurySilver: (royal.treasurySilver ?? 800) + taxSilver,
    lastTaxYear: state.ageYears,
  };

  const msg = `จัดเก็บภาษีหลวงและเครื่องบรรณาการประจำปีเข้าพระคลัง +${taxSilver} ตำลึง และถวายหินวิญญาณส่วนพระองค์ +${tributeStones} ก้อน`;
  const next: GameState = {
    ...state,
    spiritStones: state.spiritStones + tributeStones,
    royalSuccession: nextRoyal,
    logs: prependLog(state.logs, {
      id: `log_dynasty_tax_${Date.now()}`,
      year: state.ageYears,
      month: state.ageMonths,
      title: 'จัดเก็บภาษีและบรรณาการประจำปี',
      text: msg,
      rarity: 'uncommon',
      category: royal.dynastyName || 'ราชวงศ์',
      isMajor: false,
      deltaSummary: [`+${taxSilver} คลังหลวง`, `+${tributeStones} หินวิญญาณ`],
    }),
  };
  return { nextState: syncUnlockedTitles(next), success: true, message: msg };
}

export function transferDynastyTreasury(
  state: GameState,
  direction: 'to_personal' | 'to_treasury',
  amount = 300
): { nextState: GameState; success: boolean; message: string } {
  const royal = state.royalSuccession;
  if (!royal || !royal.isRoyal || (royal.royalRole !== 'emperor' && royal.royalRole !== 'empress')) {
    return { nextState: state, success: false, message: 'ต้องครองราชย์เป็นประมุขราชวงศ์ก่อน' };
  }
  if ((royal.lastTreasuryTransferYear ?? -1) === state.ageYears) {
    return {
      nextState: state,
      success: false,
      message: 'ปีนี้ได้โอนย้ายทรัพย์พระคลังหลวงไปแล้ว (ดำเนินการได้ปีละ 1 ครั้ง)',
    };
  }
  const safeAmt = Math.max(50, Math.round(amount));
  const currentTreasury = royal.treasurySilver ?? 800;

  if (direction === 'to_personal') {
    if (currentTreasury < safeAmt) {
      return { nextState: state, success: false, message: `พระคลังหลวงมีเงินไม่ถึง ${safeAmt} ตำลึง` };
    }
    const nextRoyal: RoyalSuccessionState = {
      ...royal,
      treasurySilver: currentTreasury - safeAmt,
      nationalStability: Math.max(0, (royal.nationalStability ?? 70) - 4),
      courtSupport: Math.max(0, royal.courtSupport - 3),
      lastTreasuryTransferYear: state.ageYears,
    };
    const msg = `เบิกเงินจากพระคลังหลวงมาใช้ส่วนพระองค์ +${safeAmt} ตำลึง (เสถียรภาพ -4, เสียงขุนนาง -3%)`;
    const next: GameState = {
      ...state,
      silver: state.silver + safeAmt,
      royalSuccession: nextRoyal,
      logs: prependLog(state.logs, {
        id: `log_treasury_draw_${Date.now()}`,
        year: state.ageYears,
        month: state.ageMonths,
        title: 'เบิกจ่ายพระคลังหลวง',
        text: msg,
        rarity: 'common',
        category: royal.dynastyName || 'ราชวงศ์',
        isMajor: false,
      }),
    };
    return { nextState: syncUnlockedTitles(next), success: true, message: msg };
  }

  if (state.silver < safeAmt) {
    return { nextState: state, success: false, message: `ท่านมีเงินส่วนตัวไม่ถึง ${safeAmt} ตำลึง` };
  }
  const qualifiesForBonus = safeAmt >= 300;
  const stabGain = qualifiesForBonus ? 3 : 1;
  const prosGain = qualifiesForBonus ? 2 : 1;
  const fameGain = qualifiesForBonus ? 8 : 2;
  const nextRoyal: RoyalSuccessionState = {
    ...royal,
    treasurySilver: currentTreasury + safeAmt,
    nationalStability: Math.min(100, (royal.nationalStability ?? 70) + stabGain),
    peopleProsperity: Math.min(100, (royal.peopleProsperity ?? 65) + prosGain),
    lastTreasuryTransferYear: state.ageYears,
  };
  const msg = `บริจาคทรัพย์ส่วนพระองค์ ${safeAmt} ตำลึงเข้าพระคลังหลวง (+${stabGain} เสถียรภาพ, +${prosGain} ความผาสุก)`;
  const next: GameState = {
    ...state,
    silver: state.silver - safeAmt,
    fame: state.fame + fameGain,
    royalSuccession: nextRoyal,
    logs: prependLog(state.logs, {
      id: `log_treasury_inject_${Date.now()}`,
      year: state.ageYears,
      month: state.ageMonths,
      title: 'เติมทรัพย์เข้าพระคลังหลวง',
      text: msg,
      rarity: 'uncommon',
      category: royal.dynastyName || 'ราชวงศ์',
      isMajor: false,
    }),
  };
  return { nextState: syncUnlockedTitles(next), success: true, message: msg };
}

export function launchDynastyCampaign(state: GameState): {
  nextState: GameState;
  won: boolean;
  message: string;
} {
  const royal = state.royalSuccession;
  if (!royal || !royal.isRoyal || (royal.royalRole !== 'emperor' && royal.royalRole !== 'empress')) {
    return { nextState: state, won: false, message: 'ต้องครองราชย์เป็นประมุขราชวงศ์ก่อน' };
  }
  if ((royal.lastCampaignYear ?? -1) === state.ageYears) {
    return { nextState: state, won: false, message: 'ปีนี้เปิดศึกขยายอาณาเขตไปแล้ว รอปีหน้า' };
  }
  const treasuryCost = 350;
  const currentTreasury = royal.treasurySilver ?? 800;
  if (currentTreasury < treasuryCost) {
    return {
      nextState: state,
      won: false,
      message: `ต้องใช้งบจากพระคลังหลวงอย่างน้อย ${treasuryCost} ตำลึงในการเคลื่อนทัพ`,
    };
  }

  const military = royal.militaryPower ?? 65;
  const genLoyalty = royal.generalLoyalty ?? 80;
  const winChance = Math.min(92, Math.max(30, Math.round(35 + military * 0.45 + genLoyalty * 0.18)));
  const won = Math.random() * 100 <= winChance;

  const nextRoyal: RoyalSuccessionState = {
    ...royal,
    treasurySilver: currentTreasury - treasuryCost,
    lastCampaignYear: state.ageYears,
  };

  if (won) {
    const spoilsTreasury = 680;
    const spoilsStones = 18;
    nextRoyal.treasurySilver = (nextRoyal.treasurySilver ?? 0) + spoilsTreasury;
    nextRoyal.mandateOfHeaven = Math.min(100, (royal.mandateOfHeaven ?? 75) + 10);
    nextRoyal.militaryPower = Math.min(100, military + 5);
    const msg = `กรีฑาทัพหลวงได้รับชัยชนะเหนือแคว้นชายแดน! ริบทรัพย์ศึกเข้าพระคลัง +${spoilsTreasury} ตำลึง, ถวาย +${spoilsStones} หินวิญญาณ, อาณัติสวรรค์ +10`;
    const next: GameState = {
      ...state,
      spiritStones: state.spiritStones + spoilsStones,
      fame: state.fame + 75,
      royalSuccession: nextRoyal,
      logs: prependLog(state.logs, {
        id: `log_dynasty_war_win_${Date.now()}`,
        year: state.ageYears,
        month: state.ageMonths,
        title: 'ชัยชนะทัพหลวงขยายอาณาเขต!',
        text: msg,
        rarity: 'legendary',
        category: royal.dynastyName || 'ราชวงศ์',
        isMajor: true,
        deltaSummary: [`+${spoilsTreasury} คลังหลวง`, `+${spoilsStones} หินวิญญาณ`, '+75 ชื่อเสียง'],
      }),
    };
    return { nextState: syncUnlockedTitles(next), won: true, message: msg };
  }

  nextRoyal.militaryPower = Math.max(15, military - 10);
  nextRoyal.nationalStability = Math.max(10, (royal.nationalStability ?? 70) - 8);
  nextRoyal.mandateOfHeaven = Math.max(10, (royal.mandateOfHeaven ?? 75) - 6);
  const msg = `การศึกชายแดนติดหล่มและถอยทัพกลับ! (-${treasuryCost} คลังหลวง, -10 แสนยานุภาพ, -8 เสถียรภาพ)`;
  const next: GameState = {
    ...state,
    royalSuccession: nextRoyal,
    logs: prependLog(state.logs, {
      id: `log_dynasty_war_lose_${Date.now()}`,
      year: state.ageYears,
      month: state.ageMonths,
      title: 'ทัพหลวงถอยร่นจากศึกชายแดน',
      text: msg,
      rarity: 'uncommon',
      category: royal.dynastyName || 'ราชวงศ์',
      isMajor: true,
    }),
  };
  return { nextState: syncUnlockedTitles(next), won: false, message: msg };
}

export function designateRoyalCrownHeir(
  state: GameState,
  heirId: string
): { nextState: GameState; success: boolean; message: string } {
  const royal = state.royalSuccession;
  if (!royal || !royal.isRoyal || (royal.royalRole !== 'emperor' && royal.royalRole !== 'empress')) {
    return { nextState: state, success: false, message: 'ต้องครองราชย์เป็นประมุขราชวงศ์ก่อนจึงแต่งตั้งรัชทายาทได้' };
  }
  const heir = (state.heirs || []).find((h) => h.id === heirId);
  if (!heir) {
    return { nextState: state, success: false, message: 'ไม่พบข้อมูลบุตรที่เลือก' };
  }
  if (royal.crownHeirId === heir.id) {
    return { nextState: state, success: false, message: `${heir.name} ดำรงตำแหน่งองค์รัชทายาทอยู่แล้ว` };
  }

  const nextRoyal: RoyalSuccessionState = {
    ...royal,
    crownHeirId: heir.id,
    nationalStability: Math.min(100, (royal.nationalStability ?? 70) + 6),
    mandateOfHeaven: Math.min(100, (royal.mandateOfHeaven ?? 75) + 5),
  };
  const msg = `มีพระราชโองการแต่งตั้ง "${heir.name}" ขึ้นเป็นองค์รัชทายาทผู้สืบสันตติวงศ์แห่ง ${royal.dynastyName || 'ราชวงศ์'} (+6 เสถียรภาพ, +5 อาณัติสวรรค์)`;
  const next: GameState = {
    ...state,
    fame: state.fame + 35,
    royalSuccession: nextRoyal,
    logs: prependLog(state.logs, {
      id: `log_designate_heir_${Date.now()}`,
      year: state.ageYears,
      month: state.ageMonths,
      title: `สถาปนารัชทายาท: ${heir.name}`,
      text: msg,
      rarity: 'rare',
      category: royal.dynastyName || 'ราชวงศ์',
      isMajor: true,
    }),
  };
  return { nextState: syncUnlockedTitles(next), success: true, message: msg };
}

// ============================================================
// WAY OF XIAN ROYAL COURT DEPTH ACTIONS & QI STANCE ACTIONS
// ============================================================

export function getRoyalRankPromotionInfo(state: GameState): {
  currentMeta: RoyalRankMeta;
  nextMeta: RoyalRankMeta | null;
  influence: number;
  favor: number;
  favorMultiplier: number;
  influenceFloor: number;
  backingFaction: RoyalFaction | null;
  hasInfluence: boolean;
  hasFavor: boolean;
  hasAge: boolean;
  canPromote: boolean;
  passChance: number;
} {
  const royal = state.royalSuccession;
  const currentMeta = getRoyalRankMeta(royal?.royalRankTier || 1);
  const nextMeta =
    currentMeta.tier < 5
      ? ROYAL_RANK_LADDER.find((r) => r.tier === currentMeta.tier + 1) || null
      : null;
  const influence = Math.floor(royal?.royalInfluence ?? 10);
  const favor = Math.round(royal?.royalFavor ?? 25);
  const favorMultiplier = Number((1 + favor * 0.006).toFixed(2));
  const backingFaction =
    (royal?.factions || []).find((f) => f.id === (royal?.backingFactionId || 'consort_clan')) ||
    null;
  const influenceFloor = backingFaction ? backingFaction.power * 6 : 12;

  const hasInfluence = Boolean(nextMeta && influence >= nextMeta.reqInfluence);
  const hasFavor = Boolean(nextMeta && favor >= nextMeta.reqFavor);
  const hasAge = Boolean(nextMeta && state.ageYears >= nextMeta.reqAge);
  const canPromote = Boolean(nextMeta && hasInfluence && hasFavor && hasAge);

  const eff = getEffectiveStats(state);
  const supportingPower = (royal?.factions || [])
    .filter((f) => f.supportsPlayer)
    .reduce((acc, f) => acc + f.power, 0);
  const passChance = nextMeta
    ? Math.min(
        96,
        Math.max(
          28,
          Math.round(
            38 +
              favor * 0.45 +
              supportingPower * 3.5 +
              (eff.charm + eff.wisdom) * 0.14 -
              (nextMeta.tier - 2) * 8
          )
        )
      )
    : 100;

  return {
    currentMeta,
    nextMeta,
    influence,
    favor,
    favorMultiplier,
    influenceFloor,
    backingFaction,
    hasInfluence,
    hasFavor,
    hasAge,
    canPromote,
    passChance,
  };
}

export function attemptRoyalRankPromotion(state: GameState): {
  nextState: GameState;
  success: boolean;
  message: string;
} {
  const royal = state.royalSuccession;
  if (!royal || !royal.isRoyal) {
    return { nextState: state, success: false, message: 'ต้องเป็นเชื้อพระวงศ์จึงเลื่อนยศวังหลวงได้' };
  }
  if (royal.royalRole === 'emperor' || royal.royalRole === 'empress') {
    return { nextState: state, success: false, message: 'ท่านครองราชย์เป็นประมุขสูงสุดแล้ว' };
  }
  const info = getRoyalRankPromotionInfo(state);
  if (!info.nextMeta) {
    return { nextState: state, success: false, message: 'ท่านบรรลุยศสูงสุดในพระราชวัง (ขั้น 5/5) แล้ว!' };
  }
  if (!info.canPromote) {
    const missing: string[] = [];
    if (!info.hasInfluence) missing.push(`อิทธิพล ${info.influence}/${info.nextMeta.reqInfluence}`);
    if (!info.hasFavor) missing.push(`ความโปรดปราน ${info.favor}/${info.nextMeta.reqFavor}`);
    if (!info.hasAge) missing.push(`อายุยังไม่ถึง ${info.nextMeta.reqAge} ปี`);
    return {
      nextState: state,
      success: false,
      message: `เงื่อนไขยังไม่ครบ: ${missing.join(' · ')}`,
    };
  }

  const passed = Math.random() * 100 <= info.passChance;
  const isFemale = royal.royalRole === 'princess';
  const nextTitle = isFemale ? info.nextMeta.femaleTitle : info.nextMeta.maleTitle;

  if (passed) {
    const nextPeerage: DynastyPeerageId =
      info.nextMeta.tier === 5
        ? 'crown_heir'
        : info.nextMeta.tier === 4
          ? 'regent'
          : 'prince';
    const nextRoyal: RoyalSuccessionState = {
      ...royal,
      royalRankTier: info.nextMeta.tier,
      peerageId: nextPeerage,
      courtSupport: Math.min(100, royal.courtSupport + 10),
      royalFavor: Math.min(100, (royal.royalFavor ?? 25) + 5),
    };
    const msg = `มีพระราชโองการเลื่อนพระอิสริยยศขึ้นเป็น "${nextTitle}" (ขั้นที่ ${info.nextMeta.tier}/5)! พระราชทานที่พำนักใหม่ "${info.nextMeta.residenceName}" เบี้ยหวัด ${info.nextMeta.annualStipend} ตำลึง/ปี`;
    const next: GameState = {
      ...state,
      fame: state.fame + info.nextMeta.tier * 20,
      royalSuccession: nextRoyal,
      logs: prependLog(state.logs, {
        id: `log_royal_rank_up_${Date.now()}`,
        year: state.ageYears,
        month: state.ageMonths,
        title: `เลื่อนยศราชวงศ์: ${nextTitle}`,
        text: msg,
        rarity: info.nextMeta.tier >= 4 ? 'legendary' : 'rare',
        category: 'ราชสำนัก',
        isMajor: true,
        deltaSummary: [nextTitle, `ที่พำนัก: ${info.nextMeta.residenceName}`],
      }),
    };
    return { nextState: syncUnlockedTitles(next), success: true, message: msg };
  }

  const nextRoyal: RoyalSuccessionState = {
    ...royal,
    royalInfluence: Math.max(info.influenceFloor, (royal.royalInfluence ?? 10) - 6),
    royalFavor: Math.max(0, (royal.royalFavor ?? 25) - 3),
  };
  const msg = `ฎีกาขอเลื่อนยศเป็น "${nextTitle}" ถูกฝ่ายตรงข้ามทัดทานในท้องพระโรง! (เสียอิทธิพล -6, ความโปรดปราน -3)`;
  const next: GameState = {
    ...state,
    royalSuccession: nextRoyal,
    logs: prependLog(state.logs, {
      id: `log_royal_rank_fail_${Date.now()}`,
      year: state.ageYears,
      month: state.ageMonths,
      title: `คำขอเลื่อนยศถูกทัดทาน`,
      text: msg,
      rarity: 'common',
      category: 'ราชสำนัก',
      isMajor: false,
    }),
  };
  return { nextState: next, success: false, message: msg };
}

export function setRoyalMonthlyActivity(
  state: GameState,
  activity: RoyalMonthlyActivityId
): GameState {
  if (!state.royalSuccession?.isRoyal) return state;
  return {
    ...state,
    royalSuccession: {
      ...state.royalSuccession,
      monthlyActivity: activity,
    },
  };
}

export function toggleRoyalCourtLife(state: GameState, enabled: boolean): GameState {
  if (!state.royalSuccession?.isRoyal) return state;
  return {
    ...state,
    royalSuccession: {
      ...state.royalSuccession,
      courtLifeEnabled: enabled,
    },
  };
}

export function getRoyalSlanderSuccessChance(state: GameState): number {
  const eff = getEffectiveStats(state);
  const intel = state.royalSuccession?.intelStacks ?? 0;
  return Math.min(
    88,
    Math.max(25, Math.round(30 + eff.wisdom * 0.25 + eff.charm * 0.15 + intel * 8))
  );
}

export function executeRoyalCommand(
  state: GameState,
  commandId: RoyalCommandId
): { nextState: GameState; success: boolean; message: string } {
  const royal = state.royalSuccession;
  if (!royal || !royal.isRoyal) {
    return { nextState: state, success: false, message: 'ต้องเป็นเชื้อพระวงศ์จึงใช้คำสั่งราชสำนักได้' };
  }
  const isMonarch = royal.royalRole === 'emperor' || royal.royalRole === 'empress';
  const isEmpCmd = EMPEROR_COMMAND_IDS.has(commandId);
  if (isMonarch && !isEmpCmd) {
    return {
      nextState: state,
      success: false,
      message: 'ท่านครองราชย์เป็นองค์จักรพรรดิแล้ว กรุณาใช้พระราชโองการและคำสั่งของจักรพรรดิ',
    };
  }
  if (!isMonarch && isEmpCmd) {
    return {
      nextState: state,
      success: false,
      message: 'คำสั่งนี้สงวนไว้เฉพาะองค์จักรพรรดิหรือองค์จักรพรรดินีเท่านั้น',
    };
  }

  const cmd = isEmpCmd
    ? EMPEROR_COMMANDS.find((c) => c.id === commandId)
    : ROYAL_COMMANDS.find((c) => c.id === commandId);
  if (!cmd) return { nextState: state, success: false, message: 'ไม่พบคำสั่งที่เลือก' };

  const currentTier = royal.royalRankTier || 1;
  if (!isMonarch && currentTier < cmd.minRankTier) {
    return {
      nextState: state,
      success: false,
      message: cmd.lockMessage || `ต้องมียศอย่างน้อยขั้นที่ ${cmd.minRankTier}`,
    };
  }
  const cdLeft = royal.commandCooldowns?.[commandId] ?? 0;
  if (cdLeft > 0) {
    return {
      nextState: state,
      success: false,
      message: `คำสั่ง "${cmd.name}" ยังติดระยะรออีก ${cdLeft} เดือน`,
    };
  }
  const inf = Math.floor(royal.royalInfluence ?? 10);
  if (!isMonarch && inf < cmd.influenceCost) {
    return {
      nextState: state,
      success: false,
      message: `อิทธิพลไม่พอ (ต้องการ ${cmd.influenceCost} มีอยู่ ${inf})`,
    };
  }
  const treasury = royal.treasurySilver ?? 0;
  if (isMonarch) {
    if (treasury < cmd.silverCost) {
      return {
        nextState: state,
        success: false,
        message: `เงินในพระคลังหลวงไม่พอ (ต้องการ ${cmd.silverCost} ตำลึง มีอยู่ ${treasury} ตำลึง)`,
      };
    }
  } else if (state.silver < cmd.silverCost) {
    return {
      nextState: state,
      success: false,
      message: `เงินตำลึงไม่พอ (ต้องการ ${cmd.silverCost} ตำลึง)`,
    };
  }

  const nextRoyal: RoyalSuccessionState = {
    ...royal,
    royalInfluence: isMonarch ? royal.royalInfluence : Math.max(0, inf - cmd.influenceCost),
    treasurySilver: isMonarch ? Math.max(0, treasury - cmd.silverCost) : royal.treasurySilver,
    commandCooldowns: {
      ...(royal.commandCooldowns || {}),
      [commandId]: cmd.cooldownMonths,
    },
    siblings: royal.siblings.map((s) => ({ ...s })),
    factions: (royal.factions || []).map((f) => ({ ...f })),
    retainers: (royal.retainers || []).map((r) => ({ ...r })),
    courtMembers: (royal.courtMembers || []).map((m) => ({ ...m })),
  };
  let nextSilver = isMonarch ? state.silver : state.silver - cmd.silverCost;
  let nextFame = state.fame;
  let nextStones = state.spiritStones;
  let msg = '';
  let rarity: 'common' | 'uncommon' | 'rare' = 'uncommon';

  // --- Emperor-exclusive commands ---
  if (commandId === 'summon_grand_assembly') {
    nextRoyal.nationalStability = Math.min(100, (royal.nationalStability ?? 70) + 6);
    nextRoyal.courtSupport = Math.min(100, royal.courtSupport + 5);
    nextRoyal.factions = (nextRoyal.factions || []).map((f) => ({
      ...f,
      affinity: Math.min(100, f.affinity + 5),
    }));
    rarity = 'rare';
    msg = 'เปิดมหาสมาคมขุนนางใหญ่ ณ ท้องพระโรง! (+6 เสถียรภาพแผ่นดิน, +5 ไมตรีทุกฝ่ายในราชสำนัก)';
  } else if (commandId === 'imperial_decree_reward') {
    nextRoyal.generalLoyalty = Math.min(100, (royal.generalLoyalty ?? 75) + 10);
    nextRoyal.retainers = (nextRoyal.retainers || []).map((r) => ({
      ...r,
      loyalty: Math.min(100, r.loyalty + 10),
    }));
    nextRoyal.factions = (nextRoyal.factions || []).map((f) => ({
      ...f,
      affinity: Math.min(100, f.affinity + 7),
    }));
    nextFame += 30;
    rarity = 'rare';
    msg = 'พระราชทานบรรดาศักดิ์และบำเหน็จแก่ขุนนางและแม่ทัพหลวง (+10 ความภักดีแม่ทัพ, +7 ไมตรีทุกฝ่าย, +30 ชื่อเสียง)';
  } else if (commandId === 'dispatch_imperial_guards') {
    nextRoyal.intelStacks = Math.min(5, (royal.intelStacks ?? 0) + 2);
    nextRoyal.nationalStability = Math.min(100, (royal.nationalStability ?? 70) + 3);
    msg = `องครักษ์เสื้อแพรออกสืบราชการลับทั่วพระนครสำเร็จ! ข่าวกรองจักรวรรดิเพิ่มเป็น ${nextRoyal.intelStacks}/5 (+3 เสถียรภาพ)`;
  } else if (commandId === 'amnesty_festival') {
    nextRoyal.peopleProsperity = Math.min(100, (royal.peopleProsperity ?? 68) + 9);
    nextRoyal.mandateOfHeaven = Math.min(100, (royal.mandateOfHeaven ?? 75) + 7);
    nextFame += 55;
    nextRoyal.dynastyChronicle = appendDynastyChronicle(
      nextRoyal,
      state.ageYears,
      'พระราชทานอภัยโทษและมหาเทศกาลโคมหลวง',
      'ไพร่ฟ้าทั่วหล้าเฉลิมฉลอง แซ่ซ้องพระบารมี (+9 ความผาสุก, +7 อาณัติสวรรค์)'
    );
    rarity = 'rare';
    msg = 'ประกาศนิรโทษกรรมและจัดงานเทศกาลโคมหลวงทั่วพระนคร! (+9 ความผาสุก, +7 อาณัติสวรรค์, +55 ชื่อเสียง)';
  } else if (commandId === 'imperial_sect_tribute') {
    const tributaries = Math.max(1, royal.tributaryCount ?? 2);
    const tributeSilver = 180 + tributaries * 75;
    const tributeStones = state.cultivationUnlocked ? 8 + tributaries * 4 : 0;
    nextRoyal.treasurySilver = (nextRoyal.treasurySilver ?? 0) + tributeSilver;
    nextStones += tributeStones;
    nextRoyal.peopleProsperity = Math.max(0, (royal.peopleProsperity ?? 68) - 2);
    rarity = 'rare';
    msg = `หัวเมืองและ ${tributaries} ประเทศราชส่งเครื่องบรรณาการเข้าวังหลวง! (+${tributeSilver} คลังหลวง${tributeStones > 0 ? `, +${tributeStones} หินวิญญาณ` : ''})`;
  } else if (commandId === 'strip_faction_power') {
    const targetFaction = [...(nextRoyal.factions || [])]
      .filter((f) => f.power > 1)
      .sort((a, b) => a.affinity - b.affinity || b.power - a.power)[0];
    if (targetFaction) {
      targetFaction.power = Math.max(1, targetFaction.power - 1);
      targetFaction.affinity = Math.max(-100, targetFaction.affinity - 10);
      nextRoyal.treasurySilver = (nextRoyal.treasurySilver ?? 0) + 180;
      nextRoyal.nationalStability = Math.min(100, (royal.nationalStability ?? 70) + 4);
      nextRoyal.dynastyChronicle = appendDynastyChronicle(
        nextRoyal,
        state.ageYears,
        `ปลดอำนาจ${targetFaction.name}`,
        `ลดอิทธิพล${targetFaction.name} เหลือระดับ ${targetFaction.power}/${targetFaction.maxPower} และยึดทรัพย์เข้าพระคลังหลวง`
      );
      rarity = 'rare';
      msg = `มีพระราชโองการปลดอำนาจ "${targetFaction.name}" (กำลังลดลงเหลือ ${targetFaction.power}/${targetFaction.maxPower}) และริบทรัพย์เข้าคลังหลวง +180 ตำลึง!`;
    } else {
      nextRoyal.treasurySilver = (nextRoyal.treasurySilver ?? 0) + 100;
      msg = 'อำนาจทุกฝ่ายอยู่ในกรอบเรียบร้อยแล้ว เก็บเงินค่าปรับเข้าพระคลังหลวง +100 ตำลึง';
    }
  } else if (commandId === 'purge_court_traitors') {
    const intel = royal.intelStacks ?? 0;
    nextRoyal.intelStacks = Math.max(0, intel - 1);
    const bonus = intel > 0 ? 4 : 0;
    nextRoyal.nationalStability = Math.min(100, (royal.nationalStability ?? 70) + 7 + bonus);
    nextRoyal.mandateOfHeaven = Math.min(100, (royal.mandateOfHeaven ?? 75) + 5);
    nextRoyal.generalLoyalty = Math.min(100, (royal.generalLoyalty ?? 75) + 5);
    nextRoyal.treasurySilver = (nextRoyal.treasurySilver ?? 0) + 140;
    rarity = 'rare';
    msg = `กวาดล้างขุนนางกังฉินสำเร็จ${intel > 0 ? ' (ใช้หลักฐานจากข่าวกรองจักรวรรดิ!)' : ''}! (+${7 + bonus} เสถียรภาพ, +5 อาณัติสวรรค์, +140 คลังหลวง)`;
  } else if (commandId === 'gather_intel') {
    nextRoyal.intelStacks = Math.min(5, (royal.intelStacks ?? 0) + 1);
    nextRoyal.courtSupport = Math.min(100, royal.courtSupport + 2);
    msg = `ส่งสายลับสืบข่าวในพระราชวังสำเร็จ! สะสมข่าวกรองเป็น ${nextRoyal.intelStacks}/5 ขั้น (+2% เสียงขุนนาง)`;
  } else if (commandId === 'send_letter') {
    nextRoyal.royalFavor = Math.min(100, (royal.royalFavor ?? 25) + 4);
    if (nextRoyal.courtMembers && nextRoyal.courtMembers.length > 0) {
      nextRoyal.courtMembers[0].affinity = Math.min(100, nextRoyal.courtMembers[0].affinity + 6);
    }
    msg = 'ส่งสาส์นถวายพระพรและสานสัมพันธ์ในราชสำนัก ความโปรดปราน +4, สัมพันธ์จักรพรรดิ +6';
  } else if (commandId === 'summon_guard') {
    if ((nextRoyal.retainers?.length ?? 0) < 5) {
      const usedNames = new Set((nextRoyal.retainers || []).map((r) => r.name));
      const newName =
        ROYAL_RETAINER_POOL.find((n) => !usedNames.has(n)) ||
        `องครักษ์${(nextRoyal.retainers?.length ?? 0) + 1}`;
      nextRoyal.retainers = [
        ...(nextRoyal.retainers || []),
        {
          id: `ret_guard_${Date.now()}`,
          name: newName,
          roleLabel: 'องครักษ์',
          loyalty: 82,
          avatarType: 'guard',
        },
      ];
      msg = `เรียกตัวองครักษ์ "${newName}" เข้าประจำตำหนักสำเร็จ! (บริวารรวม ${nextRoyal.retainers.length} คน)`;
    } else {
      nextRoyal.retainers = (nextRoyal.retainers || []).map((r) => ({
        ...r,
        loyalty: Math.min(100, r.loyalty + 8),
      }));
      msg = 'จัดเลี้ยงบำรุงขวัญกององครักษ์ประจำตำหนัก บริวารทุกคนภักดีเพิ่มขึ้น +8!';
    }
  } else if (commandId === 'request_resources') {
    const grantSilver = 45 + currentTier * 30;
    const grantStones = state.cultivationUnlocked ? 4 + currentTier * 2 : 0;
    nextSilver += grantSilver;
    nextStones += grantStones;
    msg = `กรมพระคลังในอนุมัติเบิกจ่ายทรัพยากรประจำตำหนัก ได้รับ +${grantSilver} ตำลึง${grantStones > 0 ? ` และ +${grantStones} หินวิญญาณ` : ''}!`;
  } else if (commandId === 'submit_memorial') {
    nextRoyal.royalFavor = Math.min(100, (royal.royalFavor ?? 25) + 7);
    nextRoyal.courtSupport = Math.min(100, royal.courtSupport + 5);
    nextFame += 22;
    rarity = 'rare';
    msg = 'ฎีกาที่ถวายได้รับคำชมเชยหน้าท้องพระโรง! (+7 ความโปรดปราน, +5% เสียงขุนนาง, +22 ชื่อเสียง)';
  } else if (commandId === 'arrange_marriage') {
    const topRival = nextRoyal.siblings
      .filter((s) => s.status === 'rival')
      .sort((a, b) => b.power - a.power)[0];
    if (topRival) {
      topRival.power = Math.max(60, topRival.power - 45);
    }
    nextRoyal.courtSupport = Math.min(100, royal.courtSupport + 12);
    nextRoyal.royalFavor = Math.min(100, (royal.royalFavor ?? 25) + 6);
    rarity = 'rare';
    msg = topRival
      ? `จัดงานเสกสมรสเชื่อมสัมพันธ์ระหว่างตระกูลสำเร็จ! ตัดกำลัง ${topRival.roleLabel} ${topRival.name} (-45 พลัง) และเพิ่มเสียงขุนนาง +12%`
      : 'จัดงานเชื่อมสัมพันธ์ตระกูลใหญ่ในราชสำนักสำเร็จ! เสียงสนับสนุนขุนนาง +12%, ความโปรดปราน +6';
  } else if (commandId === 'slander_rival') {
    const chance = getRoyalSlanderSuccessChance(state);
    const won = Math.random() * 100 <= chance;
    nextRoyal.intelStacks = Math.max(0, (royal.intelStacks ?? 0) - 1);
    const topRival = nextRoyal.siblings
      .filter((s) => s.status === 'rival')
      .sort((a, b) => b.power - a.power)[0];
    if (won) {
      if (topRival) {
        topRival.power = Math.max(55, topRival.power - 35);
      }
      const enemyFaction = (nextRoyal.factions || []).find((f) => !f.supportsPlayer && f.power > 1);
      if (enemyFaction) {
        enemyFaction.power = Math.max(1, enemyFaction.power - 1);
      }
      nextRoyal.courtSupport = Math.min(100, royal.courtSupport + 6);
      rarity = 'rare';
      msg = `ปล่อยข่าวลือใส่ร้ายคู่แข่งสำเร็จ! (โอกาส ${chance}%) บั่นทอนกำลัง${topRival ? ` ${topRival.name} (-35 พลัง)` : 'ฝ่ายตรงข้าม'} และเพิ่มเสียงสนับสนุน +6%`;
    } else {
      nextRoyal.royalFavor = Math.max(0, (royal.royalFavor ?? 25) - 9);
      nextRoyal.courtSupport = Math.max(0, royal.courtSupport - 4);
      rarity = 'common';
      msg = `แผนใส่ร้ายคู่แข่งถูกจับได้กลางราชสำนัก! (โอกาส ${chance}%) เสียความโปรดปราน -9 และเสียงขุนนาง -4%`;
    }
  }

  const next: GameState = {
    ...state,
    silver: Math.max(0, nextSilver),
    spiritStones: nextStones,
    fame: nextFame,
    royalSuccession: nextRoyal,
    logs: prependLog(state.logs, {
      id: `log_royal_cmd_${commandId}_${Date.now()}`,
      year: state.ageYears,
      month: state.ageMonths,
      title: `${isMonarch ? 'พระราชโองการ' : 'คำสั่งราชสำนัก'}: ${cmd.name}`,
      text: msg,
      rarity,
      category: 'ราชสำนัก',
      isMajor: rarity === 'rare',
    }),
  };
  return { nextState: syncUnlockedTitles(next), success: true, message: msg };
}

export function interactRoyalCourtMember(
  state: GameState,
  memberId: RoyalCourtMember['id']
): { nextState: GameState; success: boolean; message: string } {
  const royal = state.royalSuccession;
  if (!royal || !royal.isRoyal) {
    return { nextState: state, success: false, message: 'ต้องเป็นเชื้อพระวงศ์จึงดำเนินการได้' };
  }
  const isMonarch = royal.royalRole === 'emperor' || royal.royalRole === 'empress';
  const currentMonthKey = state.ageYears * 12 + state.ageMonths;
  if ((royal.lastCourtSummonMonthKey ?? -1) === currentMonthKey) {
    return {
      nextState: state,
      success: false,
      message: isMonarch
        ? 'เดือนนี้เรียกขุนนางเข้าเฝ้าหารือราชกิจไปแล้ว (รอเดือนถัดไป)'
        : 'เดือนนี้เข้าเฝ้าบุคคลสำคัญในราชสำนักไปแล้ว (รอเดือนถัดไป)',
    };
  }
  const members = (royal.courtMembers || []).map((m) => ({ ...m }));
  const target = members.find((m) => m.id === memberId);
  if (!target) return { nextState: state, success: false, message: 'ไม่พบบุคคลในราชสำนัก' };

  if (isMonarch) {
    if (memberId === 'emperor') {
      return { nextState: state, success: false, message: 'ท่านคือองค์จักรพรรดิผู้ครองบัลลังก์อยู่แล้ว' };
    }
    const affGain = 7 + Math.floor(Math.random() * 5);
    target.affinity = Math.min(100, target.affinity + affGain);
    const nextRoyal: RoyalSuccessionState = {
      ...royal,
      courtMembers: members,
      lastCourtSummonMonthKey: currentMonthKey,
    };
    let bonusLabel = '';
    if (memberId === 'chancellor') {
      nextRoyal.nationalStability = Math.min(100, (royal.nationalStability ?? 70) + 2);
      bonusLabel = ', +2 เสถียรภาพแผ่นดิน';
    } else if (memberId === 'war_minister') {
      nextRoyal.militaryPower = Math.min(100, (royal.militaryPower ?? 70) + 2);
      nextRoyal.generalLoyalty = Math.min(100, (royal.generalLoyalty ?? 75) + 3);
      bonusLabel = ', +2 แสนยานุภาพ, +3 ภักดีทัพหลวง';
    } else if (memberId === 'chief_eunuch') {
      nextRoyal.intelStacks = Math.min(5, (royal.intelStacks ?? 0) + 1);
      bonusLabel = ', +1 ข่าวกรองจักรวรรดิ';
    } else {
      nextRoyal.mandateOfHeaven = Math.min(100, (royal.mandateOfHeaven ?? 75) + 2);
      bonusLabel = ', +2 อาณัติสวรรค์';
    }
    const msg = `มีรับสั่งเรียก "${target.name}" (${target.roleLabel}) เข้าเฝ้าหารือราชกิจ สัมพันธ์ +${affGain}${bonusLabel}`;
    const next: GameState = {
      ...state,
      royalSuccession: nextRoyal,
      logs: prependLog(state.logs, {
        id: `log_emperor_summon_${Date.now()}`,
        year: state.ageYears,
        month: state.ageMonths,
        title: `เรียกเข้าเฝ้า ${target.name}`,
        text: msg,
        rarity: 'common',
        category: 'ราชสำนัก',
        isMajor: false,
      }),
    };
    return { nextState: next, success: true, message: msg };
  }

  const cost = 8;
  if (state.silver < cost) {
    return { nextState: state, success: false, message: `ต้องเตรียมของถวายอย่างน้อย ${cost} ตำลึง` };
  }

  const affGain = 6 + Math.floor(Math.random() * 5);
  target.affinity = Math.min(100, target.affinity + affGain);
  const favorGain = memberId === 'emperor' || memberId === 'dowager' ? 4 : 2;
  const infGain = 3;
  const rankMeta = getRoyalRankMeta(royal.royalRankTier);

  const nextRoyal: RoyalSuccessionState = {
    ...royal,
    courtMembers: members,
    royalFavor: Math.min(100, (royal.royalFavor ?? 25) + favorGain),
    royalInfluence: Math.min(rankMeta.influenceCap, (royal.royalInfluence ?? 10) + infGain),
    lastCourtSummonMonthKey: currentMonthKey,
  };
  const msg = `เข้าเฝ้าถวายบังคม "${target.name}" (${target.roleLabel}) (-${cost} ตำลึง) สัมพันธ์ +${affGain}, ความโปรดปราน +${favorGain}, อิทธิพล +${infGain}`;
  const next: GameState = {
    ...state,
    silver: state.silver - cost,
    royalSuccession: nextRoyal,
    logs: prependLog(state.logs, {
      id: `log_royal_member_${Date.now()}`,
      year: state.ageYears,
      month: state.ageMonths,
      title: `เข้าเฝ้า ${target.name}`,
      text: msg,
      rarity: 'common',
      category: 'ราชสำนัก',
      isMajor: false,
    }),
  };
  return { nextState: next, success: true, message: msg };
}

export function wooRoyalFaction(
  state: GameState,
  factionId: RoyalFactionId
): { nextState: GameState; success: boolean; message: string } {
  const royal = state.royalSuccession;
  if (!royal || !royal.isRoyal) {
    return { nextState: state, success: false, message: 'ต้องเป็นเชื้อพระวงศ์จึงเจรจากับฝ่ายต่างๆ ได้' };
  }
  const factions = (royal.factions || []).map((f) => ({ ...f }));
  const target = factions.find((f) => f.id === factionId);
  if (!target) return { nextState: state, success: false, message: 'ไม่พบฝ่ายที่เลือก' };

  const silverCost = 18;
  if (state.silver < silverCost) {
    return { nextState: state, success: false, message: `ต้องใช้เงินรับรองฝ่ายอย่างน้อย ${silverCost} ตำลึง` };
  }

  target.affinity = Math.min(100, target.affinity + 12);
  let extraMsg = '';
  let supportGain = 3;

  if (target.supportsPlayer) {
    if (target.power < target.maxPower && target.affinity >= 55) {
      target.power += 1;
      extraMsg = ` และเสริมกำลังฝ่ายขึ้นเป็น ${target.power}/${target.maxPower}!`;
      supportGain = 5;
    }
  } else if (target.affinity >= 55) {
    target.supportsPlayer = true;
    target.stanceLabel = 'ฝ่ายของท่าน';
    extraMsg = ' และยอมแปรพักตร์มาเป็นฝ่ายสนับสนุนท่านเต็มตัว!';
    supportGain = 10;
  }

  const nextRoyal: RoyalSuccessionState = {
    ...royal,
    factions,
    courtSupport: Math.min(100, royal.courtSupport + supportGain),
    royalInfluence: Math.min(
      getRoyalRankMeta(royal.royalRankTier).influenceCap,
      (royal.royalInfluence ?? 10) + 4
    ),
  };

  const msg = `พบปะเจรจากับ "${target.leaderName}" แห่ง${target.name} (-${silverCost} ตำลึง) ความสัมพันธ์ +12, เสียงสนับสนุน +${supportGain}%${extraMsg}`;
  const next: GameState = {
    ...state,
    silver: state.silver - silverCost,
    royalSuccession: nextRoyal,
    logs: prependLog(state.logs, {
      id: `log_royal_faction_${Date.now()}`,
      year: state.ageYears,
      month: state.ageMonths,
      title: `ผูกมิตร${target.name}`,
      text: msg,
      rarity: extraMsg ? 'rare' : 'uncommon',
      category: 'ราชสำนัก',
      isMajor: Boolean(extraMsg),
    }),
  };
  return { nextState: syncUnlockedTitles(next), success: true, message: msg };
}

export function craftRoyalHandicraft(
  state: GameState,
  craftId: RoyalHandicraftId
): { nextState: GameState; success: boolean; message: string } {
  const royal = state.royalSuccession;
  if (!royal || !royal.isRoyal) {
    return { nextState: state, success: false, message: 'สงวนไว้สำหรับเชื้อพระวงศ์' };
  }
  const def = ROYAL_HANDICRAFTS.find((h) => h.id === craftId);
  if (!def) return { nextState: state, success: false, message: 'ไม่พบแบบงานฝีมือ' };

  const pts = royal.handicraftPoints ?? 0;
  if (pts < def.craftPointCost) {
    return {
      nextState: state,
      success: false,
      message: `แต้มหัตถกรรมไม่พอ (ต้องการ ${def.craftPointCost} มีอยู่ ${pts} — เลือกกิจกรรม "งานหัตถกรรม" เพื่อสะสม)`,
    };
  }
  if (state.silver < def.silverCost) {
    return { nextState: state, success: false, message: `ต้องใช้วัสดุราคา ${def.silverCost} ตำลึง` };
  }

  const nextGifts = { ...(royal.craftedGifts || {}) };
  nextGifts[craftId] = (nextGifts[craftId] ?? 0) + 1;

  const nextRoyal: RoyalSuccessionState = {
    ...royal,
    handicraftPoints: pts - def.craftPointCost,
    craftedGifts: nextGifts,
  };
  const msg = `รังสรรค์งานฝีมือ "${def.name}" สำเร็จ 1 ชิ้น! สามารถนำไปถวายราชบัลลังก์หรือมอบให้ฝ่ายต่างๆ ได้`;
  const next: GameState = {
    ...state,
    silver: state.silver - def.silverCost,
    royalSuccession: nextRoyal,
    logs: prependLog(state.logs, {
      id: `log_royal_craft_${Date.now()}`,
      year: state.ageYears,
      month: state.ageMonths,
      title: `ประดิษฐ์งานฝีมือ: ${def.name}`,
      text: msg,
      rarity: 'uncommon',
      category: 'งานฝีมือวังหลวง',
      isMajor: false,
    }),
  };
  return { nextState: next, success: true, message: msg };
}

export function presentRoyalHandicraft(
  state: GameState,
  craftId: RoyalHandicraftId,
  target: 'throne' | RoyalFactionId
): { nextState: GameState; success: boolean; message: string } {
  const royal = state.royalSuccession;
  if (!royal || !royal.isRoyal) {
    return { nextState: state, success: false, message: 'สงวนไว้สำหรับเชื้อพระวงศ์' };
  }
  const def = ROYAL_HANDICRAFTS.find((h) => h.id === craftId);
  if (!def) return { nextState: state, success: false, message: 'ไม่พบงานฝีมือ' };
  const owned = royal.craftedGifts?.[craftId] ?? 0;
  if (owned <= 0) {
    return { nextState: state, success: false, message: `ยังไม่มี "${def.name}" ในคลังงานฝีมือ` };
  }

  const nextGifts = { ...(royal.craftedGifts || {}), [craftId]: owned - 1 };
  const rankMeta = getRoyalRankMeta(royal.royalRankTier);
  const nextRoyal: RoyalSuccessionState = {
    ...royal,
    craftedGifts: nextGifts,
    royalFavor: Math.min(100, (royal.royalFavor ?? 25) + def.favorReward),
    royalInfluence: Math.min(
      rankMeta.influenceCap,
      (royal.royalInfluence ?? 10) + def.influenceReward
    ),
    factions: (royal.factions || []).map((f) => ({ ...f })),
  };

  let msg = '';
  if (target === 'throne') {
    nextRoyal.courtSupport = Math.min(100, royal.courtSupport + 3);
    msg = `นำ "${def.name}" ขึ้นทูลเกล้าฯ ถวายต่อหน้าพระพักตร์! (+${def.favorReward} ความโปรดปราน, +${def.influenceReward} อิทธิพล)`;
  } else {
    const fac = nextRoyal.factions?.find((f) => f.id === target);
    if (fac) {
      fac.affinity = Math.min(100, fac.affinity + def.affinityReward);
      if (!fac.supportsPlayer && fac.affinity >= 55) {
        fac.supportsPlayer = true;
        fac.stanceLabel = 'ฝ่ายของท่าน';
      }
      nextRoyal.courtSupport = Math.min(100, royal.courtSupport + 5);
      msg = `มอบ "${def.name}" เป็นของกำนัลแก่ "${fac.leaderName}" แห่ง${fac.name}! (+${def.affinityReward} ไมตรี, +5% เสียงสนับสนุน)`;
    }
  }

  const next: GameState = {
    ...state,
    fame: state.fame + 10,
    royalSuccession: nextRoyal,
    logs: prependLog(state.logs, {
      id: `log_royal_present_${Date.now()}`,
      year: state.ageYears,
      month: state.ageMonths,
      title: `มอบงานฝีมือ: ${def.name}`,
      text: msg,
      rarity: 'rare',
      category: 'ราชสำนัก',
      isMajor: false,
    }),
  };
  return { nextState: next, success: true, message: msg };
}

export function setCultivationStance(
  state: GameState,
  stance: CultivationStanceId
): GameState {
  if (!state.cultivationUnlocked) return state;
  return {
    ...state,
    cultivationStance: stance,
  };
}

export function performSecludedRetreat(state: GameState): {
  nextState: GameState;
  success: boolean;
  message: string;
} {
  if (!state.cultivationUnlocked || !state.spiritRoot?.hasRoot || !state.hasCultivationManual) {
    return { nextState: state, success: false, message: 'ต้องเปิดวิถีฝึกตนและมีคัมภีร์ฝึกปราณก่อน' };
  }
  if ((state.lastSecludedRetreatYear ?? -1) === state.ageYears) {
    return { nextState: state, success: false, message: 'ปีนี้ปิดด่านบำเพ็ญไปแล้ว รอขึ้นปีใหม่จึงเข้าสมาธิลึกได้อีก' };
  }
  const stage = CULTIVATION_STAGES[state.realmIndex] || CULTIVATION_STAGES[0];
  const stoneCost = Math.min(30, 5 + Math.floor(state.realmIndex / 4) * 2);
  if (state.spiritStones < stoneCost) {
    return {
      nextState: state,
      success: false,
      message: `ต้องใช้หินวิญญาณ ${stoneCost} ก้อนในการตั้งค่ายกลปิดด่านบำเพ็ญ`,
    };
  }

  const breakdown = getCultivationBreakdown(state);
  const baseGain = Math.max(
    65,
    Math.round(stage.qiRequired * 0.22 * Math.min(1.5, Math.max(0.75, breakdown.totalMultiplier / 1.5)))
  );
  const nextQi = Math.min(stage.qiRequired * 1.4, state.qi + baseGain);

  const next: GameState = {
    ...state,
    spiritStones: state.spiritStones - stoneCost,
    qi: nextQi,
    lastSecludedRetreatYear: state.ageYears,
    stats: {
      ...state.stats,
      mind: state.stats.mind + 1,
    },
    lawComprehension:
      state.realmIndex >= 27 ? Math.min(100, (state.lawComprehension ?? 0) + 2) : state.lawComprehension,
    logs: prependLog(state.logs, {
      id: `log_secluded_retreat_${Date.now()}`,
      year: state.ageYears,
      month: state.ageMonths,
      title: 'ปิดด่านเดินปราณเร่งรัดสำเร็จ',
      text: `ตั้งค่ายกลดูดซับปราณจากหินวิญญาณ ${stoneCost} ก้อน ได้รับปราณบริสุทธิ์ +${baseGain.toLocaleString()} หน่วย และจิตใจสงบมั่นคง +1`,
      rarity: 'rare',
      category: 'ฝึกเดินปราณ',
      isMajor: false,
      deltaSummary: [`+${baseGain.toLocaleString()} ปราณ`, `-${stoneCost} หินวิญญาณ`, '+1 จิตใจ'],
    }),
  };
  return {
    nextState: syncUnlockedTitles(next),
    success: true,
    message: `ปิดด่านเดินปราณสำเร็จ! ได้รับ +${baseGain.toLocaleString()} ปราณ (-${stoneCost} หินวิญญาณ)`,
  };
}

export function drawImperialPetition(
  state: GameState
): { nextState: GameState; success: boolean; message: string } {
  const royal = state.royalSuccession;
  if (!royal || !royal.isRoyal || (royal.royalRole !== 'emperor' && royal.royalRole !== 'empress')) {
    return { nextState: state, success: false, message: 'ต้องครองราชย์เป็นจักรพรรดิก่อนจึงเปิดฎีกาแผ่นดินได้' };
  }
  const used = royal.imperialPetitionsLastYear === state.ageYears ? royal.imperialPetitionsUsedYear ?? 0 : 0;
  if (used >= 3) {
    return { nextState: state, success: false, message: 'ปีนี้ทรงวินิจฉัยฎีกาแผ่นดินครบ 3 ฉบับแล้ว รอขึ้นปีใหม่' };
  }
  if (royal.activeImperialPetitionId) {
    return { nextState: state, success: true, message: 'มีฎีกาแผ่นดินรอทรงวินิจฉัยอยู่บนโต๊ะทรงพระอักษรแล้ว' };
  }
  const picked = IMPERIAL_PETITIONS[Math.floor(Math.random() * IMPERIAL_PETITIONS.length)];
  const nextRoyal: RoyalSuccessionState = {
    ...royal,
    activeImperialPetitionId: picked.id,
    imperialPetitionsLastYear: state.ageYears,
    imperialPetitionsUsedYear: used,
  };
  return {
    nextState: { ...state, royalSuccession: nextRoyal },
    success: true,
    message: `เปิดฎีกาแผ่นดิน: "${picked.title}" จาก ${picked.sender}`,
  };
}

export function resolveImperialPetition(
  state: GameState,
  choiceId: string
): { nextState: GameState; success: boolean; message: string } {
  const royal = state.royalSuccession;
  if (!royal || !royal.isRoyal || (royal.royalRole !== 'emperor' && royal.royalRole !== 'empress')) {
    return { nextState: state, success: false, message: 'ต้องครองราชย์เป็นจักรพรรดิก่อนจึงวินิจฉัยฎีกาได้' };
  }
  const petition = IMPERIAL_PETITIONS.find((p) => p.id === royal.activeImperialPetitionId);
  if (!petition) {
    return { nextState: state, success: false, message: 'ไม่มีฎีกาแผ่นดินที่รอทรงวินิจฉัยในขณะนี้' };
  }
  const choice = petition.choices.find((c) => c.id === choiceId);
  if (!choice) {
    return { nextState: state, success: false, message: 'ไม่พบแนวทางพระราชวินิจฉัยที่เลือก' };
  }

  const treasury = royal.treasurySilver ?? 0;
  const cost = choice.treasuryDelta && choice.treasuryDelta < 0 ? Math.abs(choice.treasuryDelta) : 0;
  if (cost > 0 && treasury < cost) {
    return {
      nextState: state,
      success: false,
      message: `เงินในพระคลังหลวงไม่พอ (ต้องการ ${cost} ตำลึง มีอยู่ ${treasury} ตำลึง)`,
    };
  }

  const used = royal.imperialPetitionsLastYear === state.ageYears ? royal.imperialPetitionsUsedYear ?? 0 : 0;
  const nextFactions = (royal.factions || []).map((f) =>
    choice.factionId && f.id === choice.factionId && choice.factionAffinityDelta
      ? { ...f, affinity: Math.max(-100, Math.min(100, f.affinity + choice.factionAffinityDelta)) }
      : { ...f }
  );

  const nextRoyal: RoyalSuccessionState = {
    ...royal,
    treasurySilver: Math.max(0, treasury + (choice.treasuryDelta ?? 0)),
    nationalStability: Math.max(0, Math.min(100, (royal.nationalStability ?? 70) + (choice.stabilityDelta ?? 0))),
    militaryPower: Math.max(0, Math.min(100, (royal.militaryPower ?? 70) + (choice.militaryDelta ?? 0))),
    peopleProsperity: Math.max(0, Math.min(100, (royal.peopleProsperity ?? 68) + (choice.prosperityDelta ?? 0))),
    mandateOfHeaven: Math.max(0, Math.min(100, (royal.mandateOfHeaven ?? 75) + (choice.mandateDelta ?? 0))),
    tributaryCount: Math.max(0, (royal.tributaryCount ?? 0) + (choice.tributaryDelta ?? 0)),
    factions: nextFactions,
    activeImperialPetitionId: null,
    imperialPetitionsLastYear: state.ageYears,
    imperialPetitionsUsedYear: used + 1,
    dynastyChronicle: appendDynastyChronicle(
      royal,
      state.ageYears,
      `ทรงวินิจฉัย: ${petition.title}`,
      `${choice.label} — ${choice.outcomeText}`
    ),
  };

  const msg = `พระราชวินิจฉัย "${petition.title}": ${choice.outcomeText}`;
  const next: GameState = {
    ...state,
    fame: state.fame + (choice.fameDelta ?? 0),
    royalSuccession: nextRoyal,
    logs: prependLog(state.logs, {
      id: `log_imp_petition_${Date.now()}`,
      year: state.ageYears,
      month: state.ageMonths,
      title: `ฎีกาแผ่นดิน: ${petition.title}`,
      text: msg,
      rarity: 'rare',
      category: 'ว่าราชการ',
      isMajor: true,
    }),
  };
  return { nextState: syncUnlockedTitles(next), success: true, message: msg };
}

export function manageImperialFaction(
  state: GameState,
  factionId: RoyalFactionId,
  mode: 'reward' | 'curb'
): { nextState: GameState; success: boolean; message: string } {
  const royal = state.royalSuccession;
  if (!royal || !royal.isRoyal || (royal.royalRole !== 'emperor' && royal.royalRole !== 'empress')) {
    return { nextState: state, success: false, message: 'ต้องครองราชย์เป็นจักรพรรดิก่อนจึงถ่วงดุลอำนาจฝ่ายได้' };
  }
  const factions = (royal.factions || []).map((f) => ({ ...f }));
  const target = factions.find((f) => f.id === factionId);
  if (!target) return { nextState: state, success: false, message: 'ไม่พบฝ่ายที่เลือก' };

  const treasury = royal.treasurySilver ?? 0;
  if (mode === 'reward') {
    const cost = 80;
    if (treasury < cost) {
      return { nextState: state, success: false, message: `เงินพระคลังหลวงไม่พอปูนบำเหน็จ (ต้องการ ${cost} ตำลึง)` };
    }
    target.affinity = Math.min(100, target.affinity + 14);
    target.supportsPlayer = target.affinity >= 35;
    target.stanceLabel = target.supportsPlayer ? 'ภักดีต่อราชบัลลังก์' : 'รอสังเกตท่าที';
    const nextRoyal: RoyalSuccessionState = {
      ...royal,
      treasurySilver: treasury - cost,
      nationalStability: Math.min(100, (royal.nationalStability ?? 70) + 3),
      factions,
    };
    const msg = `พระราชทานบำเหน็จแก่ "${target.name}" (-${cost} คลังหลวง) ไมตรี +14, เสถียรภาพ +3`;
    return {
      nextState: {
        ...state,
        royalSuccession: nextRoyal,
        logs: prependLog(state.logs, {
          id: `log_emp_fac_reward_${Date.now()}`,
          year: state.ageYears,
          month: state.ageMonths,
          title: `ปูนบำเหน็จ ${target.name}`,
          text: msg,
          rarity: 'uncommon',
          category: 'ราชสำนัก',
          isMajor: false,
        }),
      },
      success: true,
      message: msg,
    };
  }

  if (target.power <= 1) {
    return { nextState: state, success: false, message: `"${target.name}" มีกำลังต่ำสุดแล้ว ไม่จำเป็นต้องคานอำนาจเพิ่ม` };
  }
  const useIntel = (royal.intelStacks ?? 0) > 0;
  const cost = useIntel ? 20 : 70;
  if (treasury < cost) {
    return { nextState: state, success: false, message: `เงินพระคลังหลวงไม่พอคานอำนาจ (ต้องการ ${cost} ตำลึง)` };
  }
  target.power = Math.max(1, target.power - 1);
  target.affinity = Math.max(-100, target.affinity - 8);
  const nextRoyal: RoyalSuccessionState = {
    ...royal,
    treasurySilver: treasury - cost,
    intelStacks: useIntel ? Math.max(0, (royal.intelStacks ?? 0) - 1) : royal.intelStacks,
    nationalStability: Math.min(100, (royal.nationalStability ?? 70) + 5),
    factions,
  };
  const msg = `ทรงคานอำนาจ "${target.name}" ลดกำลังเหลือ ${target.power}/${target.maxPower} (-${cost} คลังหลวง${useIntel ? ', ใช้ 1 ข่าวกรอง' : ''}, +5 เสถียรภาพ)`;
  return {
    nextState: {
      ...state,
      royalSuccession: nextRoyal,
      logs: prependLog(state.logs, {
        id: `log_emp_fac_curb_${Date.now()}`,
        year: state.ageYears,
        month: state.ageMonths,
        title: `คานอำนาจ ${target.name}`,
        text: msg,
        rarity: 'uncommon',
        category: 'ราชสำนัก',
        isMajor: false,
      }),
    },
    success: true,
    message: msg,
  };
}

export function tutorCrownHeir(
  state: GameState
): { nextState: GameState; success: boolean; message: string } {
  const royal = state.royalSuccession;
  if (!royal || !royal.isRoyal || (royal.royalRole !== 'emperor' && royal.royalRole !== 'empress')) {
    return { nextState: state, success: false, message: 'ต้องครองราชย์เป็นจักรพรรดิก่อนจึงอบรมรัชทายาทได้' };
  }
  if (!royal.crownHeirId) {
    return { nextState: state, success: false, message: 'กรุณาแต่งตั้งองค์รัชทายาทก่อนทำการอบรม' };
  }
  if ((royal.heirTrainingYear ?? -1) === state.ageYears) {
    return { nextState: state, success: false, message: 'ปีนี้ทรงอบรมองค์รัชทายาทไปแล้ว รอขึ้นปีใหม่' };
  }
  const heirIndex = (state.heirs || []).findIndex((h) => h.id === royal.crownHeirId);
  if (heirIndex < 0 || !state.heirs) {
    return { nextState: state, success: false, message: 'ไม่พบข้อมูลองค์รัชทายาทที่แต่งตั้งไว้' };
  }

  const nextHeirs = state.heirs.map((h, i) =>
    i === heirIndex
      ? {
          ...h,
          affinity: Math.min(100, h.affinity + 14),
          lastTrainedYear: state.ageYears,
          talentLabel: h.talentLabel.includes('ราชทายาท')
            ? h.talentLabel
            : `${h.talentLabel} · ราชทายาททรงปรีชา`,
        }
      : h
  );
  const heir = nextHeirs[heirIndex];
  const nextRoyal: RoyalSuccessionState = {
    ...royal,
    heirTrainingYear: state.ageYears,
    mandateOfHeaven: Math.min(100, (royal.mandateOfHeaven ?? 75) + 4),
    nationalStability: Math.min(100, (royal.nationalStability ?? 70) + 3),
    dynastyChronicle: appendDynastyChronicle(
      royal,
      state.ageYears,
      `ทรงอบรมองค์รัชทายาท ${heir.name}`,
      'ถ่ายทอดศาสตร์การปกครองและเคล็ดวิชาประจำราชวงศ์ (+ความผูกพันรัชทายาท +อาณัติสวรรค์)'
    ),
  };
  const msg = `ทรงอบรมองค์รัชทายาท "${heir.name}" ด้วยพระองค์เอง! ความผูกพัน +14, อาณัติสวรรค์ +4, เสถียรภาพ +3, ปัญญา +2`;
  return {
    nextState: {
      ...state,
      stats: {
        ...state.stats,
        wisdom: state.stats.wisdom + 2,
      },
      heirs: nextHeirs,
      royalSuccession: nextRoyal,
      logs: prependLog(state.logs, {
        id: `log_tutor_heir_${Date.now()}`,
        year: state.ageYears,
        month: state.ageMonths,
        title: `อบรมองค์รัชทายาท ${heir.name}`,
        text: msg,
        rarity: 'rare',
        category: 'ราชวงศ์',
        isMajor: true,
      }),
    },
    success: true,
    message: msg,
  };
}

export function setImperialEraName(
  state: GameState,
  eraName: string
): { nextState: GameState; success: boolean; message: string } {
  const royal = state.royalSuccession;
  if (!royal || !royal.isRoyal || (royal.royalRole !== 'emperor' && royal.royalRole !== 'empress')) {
    return { nextState: state, success: false, message: 'ต้องครองราชย์เป็นจักรพรรดิก่อนจึงเปลี่ยนรัชศกได้' };
  }
  const clean = eraName.trim().slice(0, 24);
  if (!clean) {
    return { nextState: state, success: false, message: 'กรุณาระบุชื่อรัชศกที่ต้องการ' };
  }
  const nextRoyal: RoyalSuccessionState = {
    ...royal,
    eraName: clean,
    dynastyChronicle: appendDynastyChronicle(
      royal,
      state.ageYears,
      `ประกาศเปลี่ยนรัชศกเป็น "${clean}"`,
      `ทรงเปลี่ยนนามรัชศกแห่ง${royal.dynastyName || 'ราชวงศ์ดาราทอง'} เป็น "รัชศก${clean}"`
    ),
  };
  const msg = `ประกาศใช้รัชศกใหม่ "รัชศก${clean}" ทั่วทั้งจักรวรรดิ!`;
  return {
    nextState: {
      ...state,
      royalSuccession: nextRoyal,
      logs: prependLog(state.logs, {
        id: `log_era_name_${Date.now()}`,
        year: state.ageYears,
        month: state.ageMonths,
        title: `ประกาศรัชศก${clean}`,
        text: msg,
        rarity: 'rare',
        category: 'ราชวงศ์',
        isMajor: true,
      }),
    },
    success: true,
    message: msg,
  };
}

export function updateCharacterAppearance(
  state: GameState,
  patch: Partial<CharacterAppearance>,
  activeEffectId?: VisualEffectId | null,
  activePetId?: SpiritPetId | null
): GameState {
  const merged = normalizeAppearance({
    ...(state.appearance || {}),
    ...patch,
  });
  const nextPetId = activePetId !== undefined ? activePetId : state.activePetId ?? null;
  const existingUnlocked = Array.isArray(state.unlockedPetIds) ? state.unlockedPetIds : [];
  const unlockedPetIds =
    nextPetId && !existingUnlocked.includes(nextPetId)
      ? [...existingUnlocked, nextPetId]
      : existingUnlocked;
  return {
    ...state,
    appearance: merged,
    activeEffectId: activeEffectId !== undefined ? activeEffectId : state.activeEffectId,
    activePetId: nextPetId,
    unlockedPetIds,
  };
}

export interface SpiritPetUnlockStatus {
  petId: SpiritPetId;
  isUnlocked: boolean;
  isActive: boolean;
  hasEggItem: boolean;
  eggItemId: string;
  eggItemName: string;
  milestoneMet: boolean;
  milestoneProgressText: string;
  stoneCost: number;
  silverCost: number | null;
  canAffordStones: boolean;
  canAffordSilver: boolean;
  canUnlockViaEgg: boolean;
  canUnlockViaStones: boolean;
  canUnlockViaSilver: boolean;
  canUnlock: boolean;
}

export type SpiritPetInteractAction = 'pet' | 'feed_stone' | 'feed_herb' | 'blessing';

const PET_FEEDABLE_ITEM_IDS = [
  'herb_spirit_grass',
  'herb_moon_petal',
  'herb_crimson_ginseng',
  'herb_frost_orchid',
  'pill_qi_gathering',
  'pill_healing_jade',
  'pill_vitality_elixir',
];

function addPetBondExp(
  state: GameState,
  petId: SpiritPetId,
  gainExp: number
): {
  petBondLevels: Partial<Record<SpiritPetId, number>>;
  petBondExp: Partial<Record<SpiritPetId, number>>;
  level: number;
  exp: number;
  leveledUp: boolean;
} {
  let level = getPetBondLevel(state, petId);
  let exp = Math.max(0, state.petBondExp?.[petId] ?? 0) + gainExp;
  let leveledUp = false;

  while (level < MAX_PET_BOND_LEVEL) {
    const req = getPetBondExpRequired(level);
    if (exp < req) break;
    exp -= req;
    level += 1;
    leveledUp = true;
  }
  if (level >= MAX_PET_BOND_LEVEL) {
    exp = 0;
  }

  return {
    petBondLevels: { ...(state.petBondLevels || {}), [petId]: level },
    petBondExp: { ...(state.petBondExp || {}), [petId]: exp },
    level,
    exp,
    leveledUp,
  };
}

export function getSpiritPetUnlockStatus(
  state: GameState,
  petId: SpiritPetId
): SpiritPetUnlockStatus {
  const meta = getSpiritPetById(petId);
  if (!meta) {
    return {
      petId,
      isUnlocked: false,
      isActive: false,
      hasEggItem: false,
      eggItemId: '',
      eggItemName: '',
      milestoneMet: false,
      milestoneProgressText: '',
      stoneCost: 999,
      silverCost: null,
      canAffordStones: false,
      canAffordSilver: false,
      canUnlockViaEgg: false,
      canUnlockViaStones: false,
      canUnlockViaSilver: false,
      canUnlock: false,
    };
  }

  const unlockedList = Array.isArray(state.unlockedPetIds) ? state.unlockedPetIds : [];
  const isUnlocked = unlockedList.includes(petId) || state.activePetId === petId;
  const isActive = state.activePetId === petId;
  const eggItem = getItemById(meta.eggItemId);
  const hasEggItem = Boolean(
    state.inventory.find((entry) => entry.itemId === meta.eggItemId && entry.quantity > 0)
  );
  const effStats = getEffectiveStats(state);
  const hasBeastWhisperer = state.talentIds.includes('beast_whisperer');

  let milestoneMet = false;
  let milestoneProgressText = '';
  let discounted = hasBeastWhisperer;

  if (petId === 'pet_crimson_dragon') {
    const realmOk = state.cultivationUnlocked && state.realmIndex >= 9;
    const bodyOk = effStats.body >= 40;
    milestoneMet = realmOk || bodyOk;
    milestoneProgressText = milestoneMet
      ? 'ผ่านเงื่อนไขพลังแล้ว (สร้างรากฐาน ขั้น 10+ หรือ กายา ≥ 40)'
      : `ต้องบรรลุขั้นสร้างรากฐาน (ขั้น ${state.cultivationUnlocked ? state.realmIndex + 1 : 0}/10) หรือ กายา ${effStats.body}/40`;
  } else if (petId === 'pet_golden_dragon') {
    const royalOk = Boolean(state.royalSuccession?.isRoyal);
    const officialOk = state.officialRank >= 1 && state.officialRank <= 3;
    const merchantOk = (state.merchantRank ?? 0) >= 4;
    const realmOk = state.cultivationUnlocked && state.realmIndex >= 18;
    milestoneMet = royalOk || officialOk || merchantOk || realmOk;
    milestoneProgressText = milestoneMet
      ? 'ผ่านเงื่อนไขบารมีแล้ว (เชื้อพระวงศ์ / ขุนนางขั้น 3+ / พ่อค้าขั้น 4+ / แก่นทองคำ+)'
      : `ต้องเป็นเชื้อพระวงศ์ หรือ ขุนนางขั้น 3 ขึ้นไป หรือ พ่อค้าขั้น 4+ (${state.merchantRank ?? 0}/4) หรือ เซียนขั้น 19+ (${state.cultivationUnlocked ? state.realmIndex + 1 : 0}/19)`;
  } else {
    const realmOk = state.cultivationUnlocked && state.realmIndex >= 11;
    const alchemyOk = (state.alchemy?.level ?? 1) >= 3;
    const mindOk = effStats.mind >= 42;
    if (alchemyOk) discounted = true;
    milestoneMet = realmOk || alchemyOk || mindOk;
    milestoneProgressText = milestoneMet
      ? 'ผ่านเงื่อนไขจิตวิญญาณแล้ว (ขั้น 12+ / นักปรุงโอสถระดับ 3+ / จิตใจ ≥ 42)'
      : `ต้องบรรลุขั้น 12+ (${state.cultivationUnlocked ? state.realmIndex + 1 : 0}/12) หรือ นักปรุงโอสถ Lv.${state.alchemy?.level ?? 1}/3 หรือ จิตใจ ${effStats.mind}/42`;
  }

  const stoneCost =
    discounted && meta.awakeningDiscountedStones
      ? meta.awakeningDiscountedStones
      : meta.awakeningStoneCost;
  const silverCost = meta.awakeningSilverCost ?? null;
  const canAffordStones = state.spiritStones >= stoneCost;
  const canAffordSilver = Boolean(silverCost && state.silver >= silverCost);

  const canUnlockViaEgg = !isUnlocked && hasEggItem;
  const canUnlockViaStones = !isUnlocked && milestoneMet && canAffordStones;
  const canUnlockViaSilver = !isUnlocked && milestoneMet && canAffordSilver;

  return {
    petId,
    isUnlocked,
    isActive,
    hasEggItem,
    eggItemId: meta.eggItemId,
    eggItemName: eggItem?.name || 'ไข่สัตว์เทพ',
    milestoneMet,
    milestoneProgressText,
    stoneCost,
    silverCost,
    canAffordStones,
    canAffordSilver,
    canUnlockViaEgg,
    canUnlockViaStones,
    canUnlockViaSilver,
    canUnlock: canUnlockViaEgg || canUnlockViaStones || canUnlockViaSilver,
  };
}

export function getAllSpiritPetUnlockStatuses(state: GameState): SpiritPetUnlockStatus[] {
  return SPIRIT_PETS.map((pet) => getSpiritPetUnlockStatus(state, pet.id));
}

export function unlockSpiritPet(
  state: GameState,
  petId: SpiritPetId,
  preferredMode?: 'egg' | 'ritual_stones' | 'ritual_silver'
): { nextState: GameState; success: boolean; message: string } {
  const meta = getSpiritPetById(petId);
  if (!meta) {
    return { nextState: state, success: false, message: 'ไม่พบข้อมูลสัตว์เลี้ยงวิญญาณ' };
  }

  const status = getSpiritPetUnlockStatus(state, petId);
  const inventoryCopy = state.inventory.map((e) => ({ ...e }));

  // If already unlocked and player uses a duplicate egg/seal, convert into huge Bond EXP!
  if (status.isUnlocked) {
    if (preferredMode === 'egg' && status.hasEggItem) {
      removeItemFromList(inventoryCopy, meta.eggItemId, 1);
      const bond = addPetBondExp(state, petId, 120);
      const msg = `ดูดซับพลังจาก «${status.eggItemName}» เสริมสายสัมพันธ์ของ ${meta.name} (+120 EXP ความผูกพัน · Lv.${bond.level}${bond.leveledUp ? ' เลื่อนระดับ!' : ''})`;
      return {
        nextState: {
          ...state,
          inventory: inventoryCopy,
          petBondLevels: bond.petBondLevels,
          petBondExp: bond.petBondExp,
          logs: prependLog(state.logs, {
            id: `log_pet_dup_egg_${Date.now()}_${++logIdCounter}`,
            year: state.ageYears,
            month: state.ageMonths,
            title: `หลอมพลังเสริมสัตว์เลี้ยง: ${meta.name}`,
            text: msg,
            rarity: 'legendary',
            category: 'สัตว์เลี้ยงวิญญาณ',
            isMajor: bond.leveledUp,
          }),
        },
        success: true,
        message: msg,
      };
    }
    return { nextState: state, success: false, message: `ท่านปลดล็อก ${meta.name} แล้ว` };
  }

  let mode: 'egg' | 'ritual_stones' | 'ritual_silver' | null = null;
  if (preferredMode === 'egg' && status.canUnlockViaEgg) {
    mode = 'egg';
  } else if (preferredMode === 'ritual_stones' && status.canUnlockViaStones) {
    mode = 'ritual_stones';
  } else if (preferredMode === 'ritual_silver' && status.canUnlockViaSilver) {
    mode = 'ritual_silver';
  } else if (!preferredMode) {
    if (status.canUnlockViaEgg) mode = 'egg';
    else if (status.canUnlockViaStones) mode = 'ritual_stones';
    else if (status.canUnlockViaSilver) mode = 'ritual_silver';
  }

  if (!mode) {
    return {
      nextState: state,
      success: false,
      message: status.milestoneMet
        ? `ทรัพยากรไม่เพียงพอสำหรับพิธีอัญเชิญ ${meta.name}`
        : `ยังไม่ผ่านเงื่อนไขปลดล็อก ${meta.name} (${status.milestoneProgressText})`,
    };
  }

  let nextStones = state.spiritStones;
  let nextSilver = state.silver;
  let methodNote = '';

  if (mode === 'egg') {
    removeItemFromList(inventoryCopy, meta.eggItemId, 1);
    methodNote = `ฟัก «${status.eggItemName}» สำเร็จ`;
  } else if (mode === 'ritual_stones') {
    nextStones = Math.max(0, state.spiritStones - status.stoneCost);
    methodNote = `ประกอบพิธีอัญเชิญด้วย ${status.stoneCost} หินวิญญาณสำเร็จ`;
  } else if (mode === 'ritual_silver' && status.silverCost) {
    nextSilver = Math.max(0, state.silver - status.silverCost);
    methodNote = `ประกอบพิธีบวงสรวงด้วย ${status.silverCost.toLocaleString()} ตำลึงสำเร็จ`;
  }

  const unlockedPetIds = Array.from(new Set([...(state.unlockedPetIds || []), petId]));
  const nextActivePetId = state.activePetId ?? petId;
  const msg = `${methodNote}! สัตว์เทพ «${meta.name}» ยอมรับท่านเป็นนายและผูกพันธสัญญาวิญญาณแล้ว (ชื่อเสียง +50)`;

  const nextState: GameState = {
    ...state,
    inventory: inventoryCopy,
    spiritStones: nextStones,
    silver: nextSilver,
    fame: state.fame + 50,
    unlockedPetIds,
    activePetId: nextActivePetId,
    petBondLevels: { ...(state.petBondLevels || {}), [petId]: 1 },
    petBondExp: { ...(state.petBondExp || {}), [petId]: 0 },
    logs: prependLog(state.logs, {
      id: `log_pet_unlock_${petId}_${Date.now()}_${++logIdCounter}`,
      year: state.ageYears,
      month: state.ageMonths,
      title: `ผูกพันธสัญญาสัตว์เทพ: ${meta.name}!`,
      text: msg,
      rarity: 'legendary',
      category: 'สัตว์เลี้ยงวิญญาณ',
      isMajor: true,
      deltaSummary: [`ปลดล็อก ${meta.name}`, '+50 ชื่อเสียง'],
    }),
  };

  return {
    nextState: syncUnlockedTitles(nextState),
    success: true,
    message: msg,
  };
}

export function equipSpiritPet(state: GameState, petId: SpiritPetId | null): GameState {
  if (petId === null) {
    if (!state.activePetId) return state;
    const prevMeta = getSpiritPetById(state.activePetId);
    return {
      ...state,
      activePetId: null,
      logs: prependLog(state.logs, {
        id: `log_pet_dismiss_${Date.now()}_${++logIdCounter}`,
        year: state.ageYears,
        month: state.ageMonths,
        title: `เรียกเก็บสัตว์เลี้ยง: ${prevMeta?.name || 'สัตว์เทพ'}`,
        text: `ท่านเรียก «${prevMeta?.name || 'สัตว์เลี้ยงวิญญาณ'}» กลับเข้ามิติพักผ่อนชั่วคราว`,
        rarity: 'common',
        category: 'สัตว์เลี้ยงวิญญาณ',
        isMajor: false,
      }),
    };
  }

  const unlocked = Array.isArray(state.unlockedPetIds) ? state.unlockedPetIds : [];
  if (!unlocked.includes(petId)) {
    return state;
  }
  const meta = getSpiritPetById(petId);
  if (!meta || state.activePetId === petId) return state;

  return {
    ...state,
    activePetId: petId,
    logs: prependLog(state.logs, {
      id: `log_pet_summon_${petId}_${Date.now()}_${++logIdCounter}`,
      year: state.ageYears,
      month: state.ageMonths,
      title: `อัญเชิญเคียงข้าง: ${meta.name}`,
      text: `«${meta.name}» ปรากฏกายเคียงข้างท่าน พร้อมออกเดินทางเหาะเหินและแผ่พลังสัตว์เทพ!`,
      rarity: 'rare',
      category: 'สัตว์เลี้ยงวิญญาณ',
      isMajor: false,
    }),
  };
}

export function findFeedablePetItem(state: GameState): { itemId: string; name: string; quantity: number } | null {
  for (const id of PET_FEEDABLE_ITEM_IDS) {
    const entry = state.inventory.find((e) => e.itemId === id && e.quantity > 0);
    if (entry) {
      const def = getItemById(id);
      if (def) return { itemId: id, name: def.name, quantity: entry.quantity };
    }
  }
  return null;
}

export function interactSpiritPet(
  state: GameState,
  petId: SpiritPetId,
  action: SpiritPetInteractAction
): { nextState: GameState; success: boolean; message: string; leveledUp?: boolean } {
  const unlocked = Array.isArray(state.unlockedPetIds) ? state.unlockedPetIds : [];
  if (!unlocked.includes(petId) && state.activePetId !== petId) {
    return { nextState: state, success: false, message: 'ยังไม่ได้ปลดล็อกสัตว์เลี้ยงตัวนี้' };
  }
  const meta = getSpiritPetById(petId);
  if (!meta) {
    return { nextState: state, success: false, message: 'ไม่พบข้อมูลสัตว์เลี้ยง' };
  }

  const currentBond = getPetBondLevel(state, petId);

  if (action === 'pet') {
    if (state.petLastInteractYear?.[petId] === state.ageYears) {
      return {
        nextState: state,
        success: false,
        message: `ปีนี้ท่านลูบหัวสื่อจิตกับ ${meta.name} ไปแล้ว`,
      };
    }
    const bond = addPetBondExp(state, petId, 30);
    const reaction =
      meta.petReactionLines[(state.ageYears + state.ageMonths) % meta.petReactionLines.length];
    const nextStats = { ...state.stats };
    const bonusNote =
      nextStats.mind < 90
        ? ((nextStats.mind += 1), '+1 จิตใจ')
        : '+5 สุขภาพ';
    const nextHealth =
      bonusNote === '+5 สุขภาพ' ? Math.min(state.maxHealth, state.health + 5) : state.health;
    const msg = `${reaction} (+30 EXP ความผูกพัน · ${bonusNote}${bond.leveledUp ? ` · เลื่อนเป็น Lv.${bond.level}!` : ''})`;

    return {
      nextState: {
        ...state,
        stats: nextStats,
        health: nextHealth,
        petBondLevels: bond.petBondLevels,
        petBondExp: bond.petBondExp,
        petLastInteractYear: { ...(state.petLastInteractYear || {}), [petId]: state.ageYears },
        logs: prependLog(state.logs, {
          id: `log_pet_care_${petId}_${Date.now()}_${++logIdCounter}`,
          year: state.ageYears,
          month: state.ageMonths,
          title: `สื่อจิตสัตว์เลี้ยง: ${meta.name}`,
          text: msg,
          rarity: bond.leveledUp ? 'rare' : 'uncommon',
          category: 'สัตว์เลี้ยงวิญญาณ',
          isMajor: bond.leveledUp,
        }),
      },
      success: true,
      message: msg,
      leveledUp: bond.leveledUp,
    };
  }

  if (action === 'feed_stone') {
    if (currentBond >= MAX_PET_BOND_LEVEL) {
      return {
        nextState: state,
        success: false,
        message: `ความผูกพันของ ${meta.name} ถึงระดับสูงสุด (Lv.${MAX_PET_BOND_LEVEL}) แล้ว`,
      };
    }
    const cost = 10;
    if (state.spiritStones < cost) {
      return {
        nextState: state,
        success: false,
        message: `ต้องการหินวิญญาณ ${cost} ก้อนเพื่อป้อน ${meta.name}`,
      };
    }
    const bond = addPetBondExp(state, petId, 55);
    const msg = `ป้อนหินวิญญาณ 10 ก้อนให้ ${meta.name} (+55 EXP ความผูกพัน · Lv.${bond.level}${bond.leveledUp ? ' เลื่อนระดับพลังสัตว์เทพ!' : ''})`;
    return {
      nextState: {
        ...state,
        spiritStones: state.spiritStones - cost,
        petBondLevels: bond.petBondLevels,
        petBondExp: bond.petBondExp,
        logs: prependLog(state.logs, {
          id: `log_pet_feed_${petId}_${Date.now()}_${++logIdCounter}`,
          year: state.ageYears,
          month: state.ageMonths,
          title: `ป้อนหินวิญญาณให้ ${meta.name}`,
          text: msg,
          rarity: bond.leveledUp ? 'rare' : 'common',
          category: 'สัตว์เลี้ยงวิญญาณ',
          isMajor: bond.leveledUp,
        }),
      },
      success: true,
      message: msg,
      leveledUp: bond.leveledUp,
    };
  }

  if (action === 'feed_herb') {
    if (currentBond >= MAX_PET_BOND_LEVEL) {
      return {
        nextState: state,
        success: false,
        message: `ความผูกพันของ ${meta.name} ถึงระดับสูงสุด (Lv.${MAX_PET_BOND_LEVEL}) แล้ว`,
      };
    }
    const found = findFeedablePetItem(state);
    if (!found) {
      return {
        nextState: state,
        success: false,
        message: 'ไม่มีสมุนไพรหรือโอสถพื้นฐานในกระเป๋าสำหรับป้อนสัตว์เลี้ยง',
      };
    }
    const invCopy = state.inventory.map((e) => ({ ...e }));
    removeItemFromList(invCopy, found.itemId, 1);
    const bond = addPetBondExp(state, petId, 45);
    const msg = `ป้อน «${found.name}» ให้ ${meta.name} (+45 EXP ความผูกพัน · Lv.${bond.level}${bond.leveledUp ? ' เลื่อนระดับพลังสัตว์เทพ!' : ''})`;
    return {
      nextState: {
        ...state,
        inventory: invCopy,
        petBondLevels: bond.petBondLevels,
        petBondExp: bond.petBondExp,
        logs: prependLog(state.logs, {
          id: `log_pet_herb_${petId}_${Date.now()}_${++logIdCounter}`,
          year: state.ageYears,
          month: state.ageMonths,
          title: `บำรุงสัตว์เลี้ยง: ${meta.name}`,
          text: msg,
          rarity: bond.leveledUp ? 'rare' : 'common',
          category: 'สัตว์เลี้ยงวิญญาณ',
          isMajor: bond.leveledUp,
        }),
      },
      success: true,
      message: msg,
      leveledUp: bond.leveledUp,
    };
  }

  // Annual Active Signature Skill ('blessing')
  if (state.petLastSkillYear?.[petId] === state.ageYears) {
    return {
      nextState: state,
      success: false,
      message: `ปีนี้ท่านใช้พลังพิเศษ «${meta.activeSkillName}» ของ ${meta.name} ไปแล้ว`,
    };
  }

  const next: GameState = {
    ...state,
    stats: { ...state.stats },
    alchemy: { ...state.alchemy },
    logs: [...state.logs],
    petLastSkillYear: { ...(state.petLastSkillYear || {}), [petId]: state.ageYears },
  };
  const bond = addPetBondExp(next, petId, 20);
  next.petBondLevels = bond.petBondLevels;
  next.petBondExp = bond.petBondExp;

  const stage = CULTIVATION_STAGES[next.realmIndex] || CULTIVATION_STAGES[0];
  const deltas: string[] = [];
  let detailMsg = '';

  if (petId === 'pet_crimson_dragon') {
    const healAmt = 25 + currentBond * 3;
    next.health = Math.min(next.maxHealth, next.health + healAmt);
    next.stats.body += 2;
    deltas.push(`+${healAmt} สุขภาพ`, '+2 กายาถาวร');
    if (next.cultivationUnlocked) {
      const qiGain = Math.max(45, Math.round(stage.qiRequired * 0.12));
      next.qi = Math.min(stage.qiRequired * 1.5, next.qi + qiGain);
      deltas.push(`+${qiGain.toLocaleString()} ปราณ`);
    }
    detailMsg = `«${meta.name}» ปลดปล่อย «${meta.activeSkillName}» ชำระชีพจรด้วยเพลิงมังกร (${deltas.join(', ')})!`;
  } else if (petId === 'pet_golden_dragon') {
    const silverGain = 80 + currentBond * 20;
    next.silver += silverGain;
    next.fame += 35;
    next.breakthroughPillBonus = Math.min(45, next.breakthroughPillBonus + 6);
    deltas.push(`+${silverGain} ตำลึง`, '+35 ชื่อเสียง', '+6% โอกาสทะลวงขั้น');
    detailMsg = `«${meta.name}» แผ่รัศมี «${meta.activeSkillName}» ดึงดูดวาสนาและทรัพย์สมบัติ (${deltas.join(', ')})!`;
  } else {
    next.maxHealth += 6;
    next.health = next.maxHealth;
    next.alchemy.exp += 40;
    while (next.alchemy.exp >= getProfessionReqExp(next.alchemy.level)) {
      next.alchemy.exp -= getProfessionReqExp(next.alchemy.level);
      next.alchemy.level += 1;
    }
    deltas.push('ฟื้นสุขภาพ 100%', '+6 สุขภาพสูงสุด', '+40 EXP ปรุงโอสถ');
    if (next.cultivationUnlocked) {
      const qiGain = Math.max(35, Math.round(stage.qiRequired * 0.1));
      next.qi = Math.min(stage.qiRequired * 1.5, next.qi + qiGain);
      deltas.push(`+${qiGain.toLocaleString()} ปราณ`);
    }
    detailMsg = `«${meta.name}» กางปีกปลดปล่อย «${meta.activeSkillName}» อาบไล้ร่างด้วยเปลวไฟนิพพาน (${deltas.join(', ')})!`;
  }

  next.logs = prependLog(next.logs, {
    id: `log_pet_skill_${petId}_${Date.now()}_${++logIdCounter}`,
    year: next.ageYears,
    month: next.ageMonths,
    title: `พลังสัตว์เทพ: ${meta.activeSkillName}`,
    text: detailMsg,
    rarity: 'legendary',
    category: 'สัตว์เลี้ยงวิญญาณ',
    isMajor: true,
    deltaSummary: deltas,
  });

  return {
    nextState: syncUnlockedTitles(next),
    success: true,
    message: detailMsg,
    leveledUp: bond.leveledUp,
  };
}



