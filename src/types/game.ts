export type StatKey = 'body' | 'wisdom' | 'mind' | 'charm' | 'luck';

export type Stats = Record<StatKey, number>;

export type Rarity = 'common' | 'uncommon' | 'rare' | 'legendary';

export type Season = 'ใบไม้ผลิ' | 'ฤดูร้อน' | 'ใบไม้ร่วง' | 'ฤดูหนาว';

export type ElementType = 'wood' | 'fire' | 'earth' | 'metal' | 'water';

export interface SpiritRootInfo {
  inspected: boolean;
  hasRoot: boolean;
  elements: ElementType[];
  elementCount: number;
  tierLabel: string;
}

export type OfficialRankLevel = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

export type OfficialExamTier = 0 | 1 | 2 | 3;

export type OfficialExamHonor = 'none' | 'jinshi' | 'tanhua' | 'bangyan' | 'zhuangyuan';

export type OfficialBranch = 'civil' | 'censor' | 'military';

export interface CourtCaseChoice {
  id: string;
  label: string;
  styleTag: 'ตงฉิน' | 'ปัญญา' | 'ผลประโยชน์';
  hint: string;
  minWisdom?: number;
  minCharm?: number;
  silverCost?: number;
  meritDelta: number;
  approvalDelta: number;
  favorDelta: number;
  integrityDelta: number;
  silverDelta: number;
  fameDelta: number;
  karmaDelta: number;
  resultText: string;
}

export interface CourtCaseDefinition {
  id: string;
  title: string;
  category: string;
  minRank: Exclude<OfficialRankLevel, 0>;
  maxRank: Exclude<OfficialRankLevel, 0>;
  description: string;
  choices: CourtCaseChoice[];
}

export type SectId =
  | 'moon_sword'
  | 'alchemy_valley'
  | 'iron_earth'
  | 'crimson_sun'
  | 'hidden_cloud';

export type SectRankId =
  | 'outer'
  | 'inner'
  | 'core'
  | 'deacon'
  | 'elder'
  | 'grand_elder'
  | 'sect_master';

export type SectAlignment = 'orthodox' | 'neutral' | 'demonic';

export interface SectMembershipState {
  sectId: SectId;
  rankId: SectRankId;
  contribution: number;
  joinedYear: number;
  lastMissionYear: number;
  missionsUsedYear: number;
  lastSermonYear: number;
  lastSparYear: number;
  lastMasterDecreeYear: number;
  sectProsperity: number;
  reputationInSect: number;
}

export interface SectDefinition {
  id: SectId;
  name: string;
  alignment: SectAlignment;
  homeLocationId: LocationId;
  elderName: string;
  motto: string;
  description: string;
  minRealmIndex: number;
  minKarma?: number;
  maxKarma?: number;
  entryFeeStones: number;
  qiBonusPct: number;
  alchemyBonusPct?: number;
  forgingBonusPct?: number;
  swordExpBonusPct?: number;
  breakthroughBonusPct?: number;
  specialtySummary: string;
}

export interface SectRankMeta {
  id: SectRankId;
  order: number;
  name: string;
  requiredContribution: number;
  minRealmIndex: number;
  monthlyStoneStipend: number;
  monthlySilverStipend: number;
  qiBonusPct: number;
  permissionsText: string;
}

export interface SectMissionDefinition {
  id: string;
  title: string;
  tier: 'easy' | 'medium' | 'hard';
  tierLabel: string;
  minRankOrder: number;
  minRealmIndex: number;
  description: string;
  contributionReward: number;
  stonesReward: number;
  silverReward: number;
  fameReward: number;
  bonusItemId?: string;
  failDamage: number;
}

export interface SectTreasuryOffer {
  id: string;
  name: string;
  kind: 'technique' | 'item' | 'stones';
  targetId?: string;
  stonesAmount?: number;
  quantity?: number;
  contributionCost: number;
  minRankOrder: number;
  allowedSectIds?: SectId[];
  description: string;
}

export type ManualTier = 'earth' | 'sky' | 'heaven' | 'immortal' | 'law';

export interface UnsealedManual {
  id: string;
  itemId: string;
  name: string;
  element: ElementType;
  techniqueId: string;
  manualTier?: ManualTier;
  matchesRoot: boolean;
  year: number;
}

export type LifestyleId =
  | 'chore'
  | 'study'
  | 'official_duty'
  | 'merchant'
  | 'meditate'
  | 'alchemy'
  | 'hunt'
  | 'sword'
  | 'social'
  | 'demonic_cultivation';

export type CultivationPath = 'orthodox' | 'demonic';

export type LocationId =
  | 'village'
  | 'bamboo_academy'
  | 'moon_sect'
  | 'alchemy_valley'
  | 'golden_capital'
  | 'royal_bedchamber'
  | 'imperial_palace'
  | 'purple_forest'
  | 'crimson_abyss'
  | 'eclipse_realm';

export type TabId =
  | 'log'
  | 'cultivation'
  | 'sect'
  | 'court'
  | 'relations'
  | 'map'
  | 'inventory'
  | 'world';

export type CultivationStanceId = 'balanced' | 'focused' | 'secluded';

export type GameSpeed = 0 | 1 | 2 | 5;

export interface Talent {
  id: string;
  name: string;
  rarity: Rarity;
  description: string;
  statBonus: Partial<Stats>;
  qiMultiplier?: number;
  lifespanBonus?: number;
  luckBonus?: number;
  breakthroughBonus?: number;
  alchemyBonus?: number;
}

export interface OriginBackground {
  id: string;
  name: string;
  title: string;
  description: string;
  statBonus: Partial<Stats>;
  startingSilver: number;
  startingStones: number;
  startingLocation: LocationId;
  startingItemIds: string[];
}

export interface CultivationStage {
  index: number;
  majorRealm: string;
  subStage: string;
  fullName: string;
  stepNumber?: 1 | 2 | 3 | 4;
  stepTitle?: string;
  description?: string;
  qiRequired: number;
  lifespanGain: number;
  baseBreakthroughChance: number;
  hasTribulation: boolean;
  tribulationDamage: number;
  tribulationPct?: number;
  fatalOnFailChance?: number;
  robeColor: string;
  auraColor: string;
}

export interface Lifestyle {
  id: LifestyleId;
  name: string;
  shortName: string;
  description: string;
  qiGain: number;
  statEffects: Partial<Stats>;
  healthDelta: number;
  silverDelta: number;
  fameDelta: number;
  requiresCultivator?: boolean;
  requiresOfficial?: boolean;
  requiresMerchant?: boolean;
  studyDelta?: number;
  meritDelta?: number;
}

export interface LocationInfo {
  id: LocationId;
  name: string;
  regionTag: string;
  description: string;
  minRealmIndex: number;
  qiMultiplier: number;
  dangerLevel: 'ปลอดภัย' | 'ระวังภัย' | 'อันตรายสูง' | 'หฤโหด';
  specialties: string[];
  canvasTheme:
    | 'village'
    | 'academy'
    | 'sect'
    | 'valley'
    | 'capital'
    | 'royal_chamber'
    | 'palace'
    | 'forest'
    | 'abyss'
    | 'eclipse';
}

export type ItemCategory = 'pill' | 'weapon' | 'herb' | 'ore' | 'manual' | 'treasure';

export interface GameItem {
  id: string;
  name: string;
  category: ItemCategory;
  rarity: Rarity;
  description: string;
  priceStones: number;
  priceSilver: number;
  effects?: {
    qi?: number;
    health?: number;
    maxHealth?: number;
    lifespan?: number;
    breakthroughBoost?: number;
    stats?: Partial<Stats>;
    unlockTechniqueId?: string;
    unsealMysteryManual?: boolean;
    manualTier?: ManualTier;
    revealLifespan?: boolean;
    unlockSpiritPetId?: SpiritPetId;
  };
}

export interface InventoryEntry {
  itemId: string;
  quantity: number;
}

export interface Technique {
  id: string;
  name: string;
  category: 'ปราณ' | 'กระบี่' | 'กายา' | 'โอสถ';
  element?: ElementType;
  manualTier?: ManualTier;
  rarity: Rarity;
  description: string;
  qiBonusPct: number;
  combatPower: number;
  statPerLevel: Partial<Stats>;
  maxLevel: number;
}

export interface LearnedTechnique {
  id: string;
  level: number;
  exp: number;
}

export type NpcRole =
  | 'บิดา'
  | 'มารดา'
  | 'ครอบครัว'
  | 'เพื่อนร่วมชั้น'
  | 'อาจารย์'
  | 'สหายร่วมสำนัก'
  | 'พี่น้องร่วมสาบาน'
  | 'ผู้อาวุโส'
  | 'คู่แข่ง'
  | 'คนรัก'
  | 'คู่ครอง'
  | 'พ่อค้าพเนจร'
  | 'ผู้ฝึกตนลึกลับ'
  | 'ศิษย์เอก';

export interface Npc {
  id: string;
  name: string;
  title: string;
  role: NpcRole;
  realmName: string;
  sect: string;
  locationId: LocationId;
  affinity: number; // -100 to 100
  met: boolean;
  isSpouse: boolean;
  isRival: boolean;
  avatarHairColor: string;
  avatarRobeColor: string;
  personality: string;
  lastInteractedYear: number;
  gender?: 'male' | 'female';
  age?: number;
  isFamily?: boolean;
  isSworn?: boolean;
  isMaster?: boolean;
  isDisciple?: boolean;
  isClassmate?: boolean;
  mood?: string;
  dialogueLine?: string;
  lastGiftYear?: number;
  lastStudyYear?: number;
  lastDualCultivateYear?: number;
  lastSparYear?: number;
}

export interface HeirRecord {
  id: string;
  name: string;
  gender: 'male' | 'female';
  birthYear: number;
  ageYears: number;
  talentLabel: string;
  spiritRootSummary: string;
  affinity: number;
  lastTrainedYear: number;
}

export type LifeStageId = 'baby' | 'child' | 'teen' | 'young' | 'middle' | 'old' | 'dying';

export type LifeFocusId =
  | 'study'
  | 'body'
  | 'mind'
  | 'social'
  | 'wealth'
  | 'adventure'
  | 'cultivation'
  | 'virtue'
  | 'health'
  | 'family'
  | 'survival'
  | 'demonic';

export interface PersonalityStats {
  diligent: number; // ขี้เกียจ (-100) <-> ขยัน (+100)
  kind: number; // โหดร้าย (-100) <-> ใจดี (+100)
  ambitious: number; // สันโดษ (-100) <-> ทะเยอทะยาน (+100)
  faithful: number; // เจ้าชู้ (-100) <-> ซื่อสัตย์ (+100)
}

export interface EventOutcome {
  logText: string;
  qiDelta?: number;
  healthDelta?: number;
  lifespanDelta?: number;
  silverDelta?: number;
  stonesDelta?: number;
  fameDelta?: number;
  karmaDelta?: number;
  studyScoreDelta?: number;
  officialMeritDelta?: number;
  setOfficialRank?: OfficialRankLevel;
  setExamTier?: OfficialExamTier;
  becomeMerchant?: boolean;
  merchantExpDelta?: number;
  inspectSpiritRoot?: boolean;
  revealLifespan?: boolean;
  statsDelta?: Partial<Stats>;
  personalityDelta?: Partial<PersonalityStats>;
  grabFocus?: LifeFocusId;
  setLifeFocus?: { focus: LifeFocusId; stage: LifeStageId };
  addItemIds?: string[];
  removeItemIds?: string[];
  npcId?: string;
  affinityDelta?: number;
  unlockTechniqueId?: string;
  setTitle?: string;
  setPath?: CultivationPath;
  setRedemptionStage?: 0 | 1 | 2 | 3;
  moveLocation?: LocationId;
  startTravel?: {
    locationId: LocationId;
    purpose: string;
    sceneType?: TravelState['sceneType'];
    sceneOverride?: TravelState['sceneOverride'];
    arrivalEventId?: string;
    startAuctionOnArrival?: TravelAuctionSpec;
  };
  courtSupportDelta?: number;
  siblingAffinityDelta?: number;
  weakenRivalPower?: number;
  fatherPowerDelta?: number;
  generalLoyaltyDelta?: number;
}

export interface EventChoice {
  id: string;
  label: string;
  hint?: string;
  recommendedBadge?: string;
  requirement?: {
    minStat?: { key: StatKey; value: number };
    minStones?: number;
    minSilver?: number;
    minRealmIndex?: number;
    requiredItemId?: string;
    requireNonCultivator?: boolean;
    requireRoyal?: boolean;
    requireMerchant?: boolean;
  };
  resolve: (state: GameState) => EventOutcome;
}

export interface GameEventDefinition {
  id: string;
  title: string;
  category: string;
  rarity: Rarity;
  description: string;
  sceneVisual:
    | 'pavilion'
    | 'forest'
    | 'auction'
    | 'elder'
    | 'duel'
    | 'alchemy'
    | 'romance'
    | 'ruins'
    | 'town'
    | 'exam_hall'
    | 'palace'
    | 'meadow';
  weight: number;
  minAgeYears?: number;
  maxAgeYears?: number;
  minRealmIndex?: number;
  maxRealmIndex?: number;
  requiresCultivator?: boolean;
  requiresOfficial?: boolean;
  requiresMerchant?: boolean;
  maxOfficialRank?: OfficialRankLevel;
  requireRoyal?: boolean;
  requireRoyalStage?: 'heir' | 'monarch';
  isFireDemonicHunt?: boolean;
  isTreasureManualEvent?: boolean;
  allowedLocations?: LocationId[];
  preferredLifestyles?: LifestyleId[];
  isDemonic?: boolean;
  isOrthodox?: boolean;
  onceOnly?: boolean;
  condition?: (state: GameState) => boolean;
  choices?: EventChoice[];
  autoOutcome?: (state: GameState) => EventOutcome;
}

export interface ActivePendingEvent {
  eventId: string;
  title: string;
  category: string;
  rarity: Rarity;
  description: string;
  sceneVisual: GameEventDefinition['sceneVisual'];
  year: number;
  month: number;
  choices: EventChoice[];
}

export interface EventLogEntry {
  id: string;
  year: number;
  month: number;
  title: string;
  text: string;
  rarity: Rarity;
  category: string;
  isMajor: boolean;
  deltaSummary?: string[];
}

export interface BreakthroughResult {
  success: boolean;
  fromRealm: string;
  toRealm: string;
  hadTribulation: boolean;
  tribulationSurvived: boolean;
  fatalDemonicBacklash?: boolean;
  fatalTribulation?: boolean;
  damageTaken: number;
  message: string;
}

export type ProfessionType = 'alchemy' | 'forging';

export interface ProfessionProgress {
  level: number;
  exp: number;
}

export interface CraftingRecipe {
  id: string;
  profession: ProfessionType;
  name: string;
  resultItemId: string;
  ingredients: { itemId: string; quantity: number }[];
  stonesCost: number;
  minProfLevel: number;
  baseSuccessRate: number;
  expGain: number;
  description: string;
}

export type TitleVisualVariant = 'badge' | 'gradient' | 'animated';

export interface TitleDefinition {
  id: string;
  name: string;
  rarity: Rarity;
  visualVariant?: TitleVisualVariant;
  adminOnly?: boolean;
  description: string;
  unlockConditionText: string;
  checkUnlocked: (state: GameState) => boolean;
}

export type AuctionTier = 'regional' | 'imperial' | 'mystic';

export interface TravelAuctionSpec {
  hostLocationId: LocationId;
  hostLocationName: string;
  tier: AuctionTier;
  title: string;
}

export interface AuctionLot {
  id: string;
  itemId: string;
  currency: 'silver' | 'stones';
  startingBid: number;
  currentBid: number;
  minIncrement: number;
  rivalMaxBid: number;
  highestBidder: 'none' | 'player' | 'rival';
  rivalName: string;
  status: 'active' | 'won' | 'lost' | 'passed';
  round: number;
  highlightTag?: string;
}

export interface AuctionSessionState {
  id: string;
  title: string;
  hostLocationId: LocationId;
  hostLocationName: string;
  tier: AuctionTier;
  lots: AuctionLot[];
  currentLotIndex: number;
  completed: boolean;
  historyLogs: string[];
}

export interface MerchantRankMeta {
  rank: number;
  title: string;
  guildRole: string;
  monthlyBaseSilver: number;
  expToPromote: number;
  sellBonusPct: number;
}

export interface TravelState {
  fromLocationId: LocationId;
  toLocationId: LocationId;
  purpose: string;
  progress: number; // 0 to 100
  sceneType:
    | 'travel'
    | 'cave'
    | 'academy'
    | 'forest'
    | 'capital'
    | 'palace'
    | 'sect'
    | 'valley'
    | 'abyss'
    | 'eclipse';
  sceneOverride?: 'cave' | 'ruins' | 'auction' | 'exam_hall' | 'throne_hall' | 'meadow' | null;
  arrivalEventId?: string;
  startAuctionOnArrival?: TravelAuctionSpec;
}

export type WorldChatChannel = 'world' | 'gathering' | 'rumors';

export interface WorldChatMessage {
  id: string;
  channel: WorldChatChannel;
  playerId?: string;
  playerName: string;
  realmIndex: number;
  realmTier: string;
  titleId?: string;
  title: string;
  titleRarity: Rarity;
  adminLevel?: AdminLevel;
  message: string;
  createdAt: string;
  isPlayer?: boolean;
  isSystem?: boolean;
  sharedBadge?: {
    kind: 'item' | 'technique';
    id: string;
    name: string;
    rarity: Rarity;
    summary: string;
  };
}

export type AdminLevel = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export type VisualEffectId =
  | 'effect_celestial_lightning'
  | 'effect_golden_lotus'
  | 'effect_crimson_sword_aura'
  | 'effect_void_eclipse'
  | 'effect_jade_immortal_mist';

export type SpiritPetId =
  | 'pet_crimson_dragon'
  | 'pet_golden_dragon'
  | 'pet_vermilion_phoenix';

export type SpiritPetPose = 'stand' | 'walk' | 'fly' | 'sleep' | 'mount_fly';

export interface SupportTicketReply {
  id: string;
  authorId: string;
  authorName: string;
  authorAdminLevel: AdminLevel;
  message: string;
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  playerId: string;
  playerName: string;
  subject: string;
  category: 'แจ้งบั๊ก' | 'ร้องเรียนผู้เล่น' | 'ขอความช่วยเหลือ' | 'อื่นๆ';
  message: string;
  status: 'open' | 'in_progress' | 'closed';
  createdAt: string;
  updatedAt?: string;
  replies: SupportTicketReply[];
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actorId: string;
  actorName: string;
  actorLevel: AdminLevel;
  action: string;
  targetId?: string;
  targetName?: string;
  summary: string;
  details?: string;
  isSensitive?: boolean;
}

export interface PlayerAccountProof {
  inventory: Array<{ itemId: string; name: string; quantity: number }>;
  techniques: Array<{ id: string; name: string; level: number }>;
  unlockedTitleIds: string[];
  equippedWeaponName: string | null;
  recentLogs: Array<{ year: number; month: number; title: string; text: string }>;
  monthsPlayedByBot: number;
  lastPlayAction?: string;
}

export interface ConnectedPlayerSummary {
  playerId: string;
  characterName: string;
  realmIndex: number;
  realmName: string;
  title: string;
  adminLevel: AdminLevel;
  online: boolean;
  mutedUntil: number | null;
  banned: boolean;
  stats: Stats;
  silver: number;
  spiritStones: number;
  fame: number;
  health: number;
  maxHealth: number;
  qi: number;
  locationId: LocationId;
  activeEffectId: VisualEffectId | null;
  activePetId?: SpiritPetId | null;
  originId?: string;
  royalRole?: RoyalRole;
  accountProof?: PlayerAccountProof;
}

export type BotQaReportKind = 'bug' | 'balance' | 'feature_request';
export type BotQaSeverity = 'high' | 'medium' | 'low';
export type BotQaStatus = 'new' | 'acknowledged' | 'resolved' | 'dismissed';

export interface BotQaReport {
  id: string;
  kind: BotQaReportKind;
  severity: BotQaSeverity;
  status: BotQaStatus;
  reporterUid: string;
  reporterName: string;
  reporterRealm: string;
  title: string;
  summary: string;
  evidence: string;
  suggestedFix: string;
  relatedFiles: string[];
  monthsSimulated: number;
  createdAt: string;
  updatedAt: string;
  adminNote?: string;
}

export interface BotQaOverview {
  summary: {
    totalReports: number;
    newCount: number;
    bugCount: number;
    balanceCount: number;
    featureCount: number;
    lastRunAt: string | null;
    totalMonthsSimulated: number;
    totalAnomaliesFound: number;
    codebaseVersion: string;
    totalFilesIndexed: number;
    dataIntegrityWarnings: string[];
    qaBusy: boolean;
    groundedPassedCount: number;
    groundedBlockedCount: number;
  };
  reports: BotQaReport[];
  liveBots: Array<{
    uid: string;
    characterName: string;
    realmName: string;
    cultivationUnlocked: boolean;
    cultivationPath: 'orthodox' | 'demonic';
    locationName: string;
    ageYears: number;
    silver: number;
    spiritStones: number;
    inventoryCount: number;
    techniqueCount: number;
    monthsPlayedByBot: number;
    lastPlayAction: string;
    latestLogTitle: string;
    online: boolean;
  }>;
  codebaseFiles: Array<{ relPath: string; category: string; lines: number }>;
}

export interface BanInfo {
  banned: boolean;
  reason: string;
  durationLabel: string;
  bannedAt: string;
  expiresAt: string | null;
  bannedBy?: string;
}

export interface AdminMutationPayload {
  type:
    | 'edit_profile'
    | 'spawn_item'
    | 'spawn_realm'
    | 'spawn_official_rank'
    | 'spawn_technique'
    | 'spawn_title'
    | 'spawn_effect'
    | 'spawn_spirit_root'
    | 'set_admin_level'
    | 'set_origin'
    | 'set_age_stage'
    | 'ban_state';
  stats?: Partial<Stats>;
  silver?: number;
  spiritStones?: number;
  fame?: number;
  health?: number;
  maxHealth?: number;
  qi?: number;
  ageYears?: number;
  ageMonths?: number;
  itemId?: string;
  quantity?: number;
  realmIndex?: number;
  officialRank?: OfficialRankLevel;
  techniqueId?: string;
  titleId?: string;
  originId?: string;
  effectId?: VisualEffectId | null;
  spiritRoot?: {
    hasRoot: boolean;
    elements: ElementType[];
  };
  adminLevel?: AdminLevel;
  banInfo?: BanInfo | null;
  byAdminName?: string;
}

export interface CraftingResult {
  success: boolean;
  profession: ProfessionType;
  resultItemId?: string;
  resultItemName?: string;
  expGained: number;
  leveledUp: boolean;
  newLevel: number;
  message: string;
}

export type SlotId = 'slot_1' | 'slot_2' | 'slot_3';

export interface CloudCharacterSlot {
  slotId: SlotId;
  ownerUid: string;
  characterName: string;
  realmIndex: number;
  realmName: string;
  ageYears: number;
  title: string;
  saveData: GameState;
  updatedAt?: unknown;
}

export interface UserAccountSummary {
  uid: string;
  displayName: string;
  slotCount: number;
  adminLevel: AdminLevel;
}

export interface GameState {
  phase: 'CREATOR' | 'PLAYING' | 'ENDED';
  playerId: string;
  ownerUid?: string;
  slotId?: SlotId;
  characterName: string;
  title: string;
  originId: string;
  talentIds: string[];
  cultivationUnlocked: boolean;
  spiritRoot: SpiritRootInfo;
  hasCultivationManual: boolean;
  manualTier?: ManualTier;
  openedManuals: UnsealedManual[];
  lawComprehension?: number;
  essencePurity?: number;
  heavenDefiance?: number;
  lifespanRevealed: boolean;
  lockedAppearanceAge: number | null;
  studyScore: number;
  examTier: OfficialExamTier;
  officialRank: OfficialRankLevel;
  officialMerit: number;
  officialBranch?: OfficialBranch;
  examHonor?: OfficialExamHonor;
  lastExamYear?: number;
  courtApproval?: number;
  imperialFavor?: number;
  courtIntegrity?: number;
  courtCasesUsedYear?: number;
  courtCasesLastYear?: number;
  activeCourtCaseId?: string | null;
  officialReliefYear?: number;
  officialAudienceYear?: number;
  lastOfficialPromoteYear?: number;
  lastGraftYear?: number;
  lastConceiveYear?: number;
  merchantRank?: number; // 0 = not merchant, 1..5 merchant tiers
  merchantExp?: number;
  declinedOfficialExam?: boolean;
  lastAuctionYear?: number;
  auctionsWonCount?: number;
  activeAuction?: AuctionSessionState | null;
  dualPathGranted?: boolean;
  sectMembership?: SectMembershipState | null;
  cultivationStance?: CultivationStanceId;
  lastSecludedRetreatYear?: number;
  realmIndex: number;
  qi: number;
  ageYears: number;
  ageMonths: number;
  maxLifespan: number;
  health: number;
  maxHealth: number;
  stats: Stats;
  silver: number;
  spiritStones: number;
  fame: number;
  cultivationPath: CultivationPath;
  redemptionStoryStage?: 0 | 1 | 2 | 3;
  karma: number;
  locationId: LocationId;
  lifestyleId: LifestyleId;
  equippedWeaponId: string | null;
  equippedTechniqueId: string | null;
  breakthroughPillBonus: number;
  alchemy: ProfessionProgress;
  forging: ProfessionProgress;
  unlockedTitleIds: string[];
  equippedTitleId: string;
  activeEffectId: VisualEffectId | null;
  activePetId?: SpiritPetId | null;
  unlockedPetIds?: SpiritPetId[];
  petBondLevels?: Partial<Record<SpiritPetId, number>>;
  petBondExp?: Partial<Record<SpiritPetId, number>>;
  petLastInteractYear?: Partial<Record<SpiritPetId, number>>;
  petLastSkillYear?: Partial<Record<SpiritPetId, number>>;
  phoenixLastReviveYear?: number;
  travelState: TravelState | null;
  activeSceneOverride: 'cave' | 'ruins' | 'auction' | 'exam_hall' | 'throne_hall' | 'meadow' | null;
  techniques: LearnedTechnique[];
  inventory: InventoryEntry[];
  npcs: Npc[];
  heirs?: HeirRecord[];
  lastEncounterYear?: number;
  encountersThisYear?: number;
  logs: EventLogEntry[];
  triggeredOnceEvents: string[];
  pendingEvent: ActivePendingEvent | null;
  lastBreakthrough: BreakthroughResult | null;
  deathReason: string | null;
  soundEnabled: boolean;
  totalEventsExperienced: number;
  tribulationsPassed: number;
  monthsSinceChoiceEvent?: number;
  banInfo?: BanInfo | null;
  appearance?: CharacterAppearance;
  royalSuccession?: RoyalSuccessionState | null;
  personality?: PersonalityStats;
  grabFocus?: LifeFocusId | null;
  lifeFocus?: LifeFocusId | null;
  lifeFocusStage?: LifeStageId | null;
  houseOfLegacy?: HouseOfLegacyState | null;
}

export type RoyalRole = 'prince' | 'princess' | 'emperor' | 'empress';
export type RoyalFatherStatus = 'reigning' | 'ill' | 'abdicated' | 'deposed' | 'deceased';
export type RoyalSiblingStatus = 'rival' | 'allied' | 'defeated' | 'imprisoned';
export type DynastyPeerageId =
  | 'none'
  | 'duke'
  | 'prince'
  | 'crown_heir'
  | 'regent'
  | 'monarch'
  | 'immortal_sovereign';

export interface RoyalSibling {
  id: string;
  name: string;
  gender: 'male' | 'female';
  roleLabel: string;
  orderLabel: string;
  personality: string;
  ageYears: number;
  power: number;
  affinity: number;
  status: RoyalSiblingStatus;
  hasSpiritRoot: boolean;
}

export type RoyalRankTier = 1 | 2 | 3 | 4 | 5;

export type RoyalMonthlyActivityId =
  | 'auto'
  | 'audience'
  | 'befriend'
  | 'gifts'
  | 'scheme'
  | 'study'
  | 'craft'
  // Emperor / Empress exclusive monthly imperial duties
  | 'imperial_court_review'
  | 'inspect_provinces'
  | 'military_inspection'
  | 'harem_lineage'
  | 'treasury_audit'
  | 'secret_spy_network';

export type RoyalFactionId =
  | 'empress_clan'
  | 'civil_officials'
  | 'military_officials'
  | 'consort_clan'
  | 'grand_eunuch';

export type RoyalCommandId =
  | 'arrange_marriage'
  | 'gather_intel'
  | 'send_letter'
  | 'summon_guard'
  | 'request_resources'
  | 'submit_memorial'
  | 'slander_rival'
  // Emperor / Empress exclusive imperial commands
  | 'summon_grand_assembly'
  | 'imperial_decree_reward'
  | 'strip_faction_power'
  | 'dispatch_imperial_guards'
  | 'amnesty_festival'
  | 'imperial_sect_tribute'
  | 'purge_court_traitors';

export type RoyalHandicraftId =
  | 'imperial_poem'
  | 'dragon_sachet'
  | 'mist_painting'
  | 'jade_pendant';

export interface RoyalCourtMember {
  id:
    | 'emperor'
    | 'empress'
    | 'dowager'
    | 'crown_prince'
    | 'chancellor'
    | 'war_minister'
    | 'chief_eunuch';
  name: string;
  roleLabel: string;
  affinity: number; // -100..100
  avatarType: 'emperor' | 'empress' | 'dowager' | 'prince' | 'civil' | 'general' | 'eunuch';
}

export interface ImperialChronicleEntry {
  id: string;
  year: number;
  title: string;
  summary: string;
}

export interface ImperialPetitionChoice {
  id: string;
  label: string;
  hint: string;
  treasuryDelta?: number;
  stabilityDelta?: number;
  militaryDelta?: number;
  prosperityDelta?: number;
  mandateDelta?: number;
  fameDelta?: number;
  tributaryDelta?: number;
  factionId?: RoyalFactionId;
  factionAffinityDelta?: number;
  outcomeText: string;
}

export interface ImperialPetitionDef {
  id: string;
  title: string;
  sender: string;
  summary: string;
  choices: ImperialPetitionChoice[];
}

export interface RoyalFaction {
  id: RoyalFactionId;
  name: string;
  leaderName: string;
  leaderAvatar: 'noble_woman' | 'civil' | 'general' | 'consort' | 'eunuch';
  power: number; // 1..6
  maxPower: number; // 6
  stanceLabel: string;
  supportsPlayer: boolean;
  affinity: number; // -100..100
  bio: string;
}

export interface RoyalRetainer {
  id: string;
  name: string;
  roleLabel: string;
  loyalty: number; // 0..100
  avatarType: 'guard' | 'maid' | 'advisor';
}

export interface RoyalRankMeta {
  tier: RoyalRankTier;
  maleTitle: string;
  femaleTitle: string;
  residenceName: string;
  residenceDesc: string;
  annualStipend: number;
  influenceCap: number;
  reqInfluence: number;
  reqFavor: number;
  reqAge: number;
  wardrobeTier: number;
}

export interface RoyalSuccessionState {
  isRoyal: boolean;
  royalRole: RoyalRole;
  fatherName: string;
  fatherAge: number;
  fatherStatus: RoyalFatherStatus;
  fatherPower: number;
  courtSupport: number;
  siblings: RoyalSibling[];
  usurpCooldownMonths: number;
  ascendedYear?: number;
  generalName?: string;
  generalLoyalty?: number;
  generalPower?: number;
  betrayalCooldownMonths?: number;
  dynastyName?: string;
  eraName?: string;
  peerageId?: DynastyPeerageId;
  treasurySilver?: number;
  nationalStability?: number;
  militaryPower?: number;
  peopleProsperity?: number;
  mandateOfHeaven?: number;
  reignYears?: number;
  tributaryCount?: number;
  crownHeirId?: string | null;
  lastEdictYear?: number;
  lastTaxYear?: number;
  lastCampaignYear?: number;
  imperialPetitionsUsedYear?: number;
  imperialPetitionsLastYear?: number;
  activeImperialPetitionId?: string | null;
  heirTrainingYear?: number;
  dynastyChronicle?: ImperialChronicleEntry[];
  // Way of Xian Royal Court Depth
  royalRankTier?: RoyalRankTier;
  royalInfluence?: number;
  royalFavor?: number; // 0..100
  backingFactionId?: RoyalFactionId;
  courtMembers?: RoyalCourtMember[];
  factions?: RoyalFaction[];
  retainers?: RoyalRetainer[];
  monthlyActivity?: RoyalMonthlyActivityId;
  courtLifeEnabled?: boolean;
  commandCooldowns?: Partial<Record<RoyalCommandId, number>>;
  intelStacks?: number;
  handicraftPoints?: number;
  craftedGifts?: Partial<Record<RoyalHandicraftId, number>>;
  lastTreasuryTransferYear?: number;
  lastCourtSummonMonthKey?: number;
}

export type FaceShapeId = 'round' | 'sharp' | 'slender' | 'noble';
export type EyeShapeId = 'round' | 'sharp' | 'gentle' | 'smile' | 'mystic';
export type HairFrontId = 'front_parted' | 'front_bangs' | 'front_swept' | 'front_wispy' | 'front_spiky';
export type HairBackId =
  | 'back_short'
  | 'back_long_flow'
  | 'back_high_ponytail'
  | 'back_topknot'
  | 'back_twin_buns'
  | 'back_twin_tails';
export type HeadgearId =
  | 'auto'
  | 'none'
  | 'ribbon'
  | 'guan'
  | 'hairpin'
  | 'straw_hat'
  | 'official_hat'
  | 'gold_circlet'
  | 'royal_crown';
export type OutfitArchetypeId =
  | 'peasant'
  | 'scholar'
  | 'merchant'
  | 'swordsman'
  | 'official'
  | 'cultivator'
  | 'demonic'
  | 'celestial'
  | 'noble_elder'
  | 'royal';
export type CharacterPose = 'idle' | 'walk' | 'sleep' | 'meditate' | 'sword' | 'qinggong' | 'sword_flight';

export interface CharacterAppearance {
  gender: 'male' | 'female';
  hairstyleId: string;
  hairFrontId?: HairFrontId;
  hairBackId?: HairBackId;
  headgearId?: HeadgearId;
  hairColorId: string;
  hairColor: string;
  skinColorId: string;
  skinColor: string;
  faceShape?: FaceShapeId;
  eyeShape: string;
  eyeColorId: string;
  eyeColor: string;
  mouth: string;
  hairstyleIndex?: number;
  skinToneIndex?: number;
  eyeShapeIndex?: number;
  mouthIndex?: number;
  outfitId?: OutfitArchetypeId;
  outfitIndex?: number;
  outfitPrimaryColor?: string;
  outfitSecondaryColor?: string;
  autoOutfit?: boolean;
  childHairIndex?: number;
  childEyeIndex?: number;
  childBrowIndex?: number;
  childMouthIndex?: number;
  childWearOutfit?: boolean;
  adultEyeIndex?: number;
  adultBrowIndex?: number;
  adultMouthIndex?: number;
  adultHairIndex?: number;
}

export interface PlazaAvatarState {
  playerId: string;
  characterName: string;
  realmIndex: number;
  realmName: string;
  cultivationUnlocked: boolean;
  cultivationPath: CultivationPath;
  officialRank: OfficialRankLevel;
  titleId: string;
  title: string;
  adminLevel: AdminLevel;
  activeEffectId: VisualEffectId | null;
  activePetId?: SpiritPetId | null;
  equippedWeaponId: string | null;
  outfitIndex?: number;
  royalRole?: RoyalRole;
  visualAge?: number;
  nearDeathWhiteHair?: boolean;
  appearance?: CharacterAppearance;
  x: number;
  y: number;
  facing: 'left' | 'right';
  flyingSword: boolean;
  updatedAt: number;
}

export interface FriendEntry {
  uid: string;
  friendUid: string;
  characterName: string;
  title: string;
  realmName: string;
  addedAt?: string;
}

export interface FriendRequestEntry {
  id: string;
  fromUid: string;
  fromName: string;
  fromTitle: string;
  fromRealm: string;
  toUid: string;
  toName: string;
  status: 'pending' | 'accepted' | 'declined';
  createdAt?: string;
}

export type LegacyProvinceId =
  | 'imperial_capital'
  | 'beijiang_pass'
  | 'yanzhou_east'
  | 'xiliang_pass'
  | 'zhongyuan_plain'
  | 'donghai_port'
  | 'shuzhou_gorge'
  | 'jingzhou_terrace'
  | 'yangzhou_delta';

export type LegacyProvinceFaction = 'imperial' | 'rebel' | 'clan';

export type LegacyMilitaryRankId =
  | 'none'
  | 'yihui'
  | 'guide'
  | 'cavalry_general'
  | 'xuanwei_general';

export type LegacyNobleTitleId = 'none' | 'earl' | 'marquis' | 'duke';

export type FiefBuildingKey = 'farms' | 'market' | 'barracks' | 'walls';

export type RoyalGuardSeatId =
  | 'zuolin'
  | 'youlin'
  | 'zuoxiao'
  | 'youxiao'
  | 'zuowu'
  | 'youwu'
  | 'zuotun'
  | 'youtun'
  | 'zuohou'
  | 'youhou'
  | 'zuoyu'
  | 'youyu';

export interface LegacyFiefBuildings {
  farms: number;
  market: number;
  barracks: number;
  walls: number;
}

export interface LegacyProvinceState {
  id: LegacyProvinceId;
  faction: LegacyProvinceFaction;
  garrison: number;
  training: number; // 0..100 combat quality
  prosperity: number; // 0..100
  unrest: number; // 0..100
  rebelName?: string;
  governorMemberId?: string | null;
  buildings: LegacyFiefBuildings;
  isRebellionFlashpoint?: boolean;
}

export interface LegacyClanMember {
  id: string;
  name: string;
  relationLabel: string;
  isPlayer: boolean;
  might: number; // 10..100
  wisdom: number; // 10..100
  loyalty: number; // 0..100
  careerTrack: 'none' | 'civil' | 'military';
  civilExamDone: boolean; // House of Legacy one-shot final placement
  civilHonor: OfficialExamHonor;
  civilRank: OfficialRankLevel;
  militaryExamTier: 0 | 1 | 2 | 3;
  militaryRank: LegacyMilitaryRankId;
  militaryMerit: number;
  provincesReclaimed: number;
  nobleTitle: LegacyNobleTitleId;
  assignedGuardSeatId: RoyalGuardSeatId | null;
  assignedFiefId: LegacyProvinceId | null;
  status: 'idle' | 'campaign' | 'guard_duty' | 'governing';
}

export interface RoyalGuardSeatState {
  seatId: RoyalGuardSeatId;
  holderName: string;
  controlledByClan: boolean;
  clanMemberId: string | null;
}

export interface LegacyRebellionCrisis {
  id: string;
  provinceId: LegacyProvinceId;
  rebelName: string;
  rebelStrength: number;
  startedYear: number;
  startedMonth: number;
  resolved: boolean;
}

export interface LegacyCampaignLogEntry {
  id: string;
  year: number;
  month: number;
  title: string;
  detail: string;
  tone: 'victory' | 'rebel' | 'fief' | 'coup' | 'imperial';
}

export interface HouseOfLegacyState {
  clanName: string;
  grain: number;
  courtClout: number; // 0..100 political influence in Six Ministries & War Ministry
  rebelAlliance: number; // 0..100 secret trust with rebel factions
  rebellionDeclared: boolean;
  dynastyFoundedVia?: 'conquest' | 'court_coup' | null;
  provinces: LegacyProvinceState[];
  clanMembers: LegacyClanMember[];
  royalGuardSeats: RoyalGuardSeatState[];
  activeCrisis: LegacyRebellionCrisis | null;
  campaignLogs: LegacyCampaignLogEntry[];
  lastMonthTicked?: number;
}

