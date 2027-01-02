import type {
  AdminLevel,
  CourtCaseDefinition,
  CraftingRecipe,
  DynastyPeerageId,
  ElementType,
  GameItem,
  GameState,
  ImperialPetitionDef,
  LifeFocusId,
  LifeStageId,
  Lifestyle,
  LocationId,
  LocationInfo,
  ManualTier,
  MerchantRankMeta,
  Npc,
  NpcRole,
  OfficialBranch,
  OfficialExamHonor,
  OfficialExamTier,
  OfficialRankLevel,
  OriginBackground,
  PersonalityStats,
  ProfessionType,
  CultivationStanceId,
  Rarity,
  RoyalCommandId,
  RoyalHandicraftId,
  RoyalMonthlyActivityId,
  RoyalRankMeta,
  RoyalRankTier,
  Season,
  SectDefinition,
  SectId,
  SectMissionDefinition,
  SectRankId,
  SectRankMeta,
  SectTreasuryOffer,
  SpiritPetId,
  StatKey,
  Talent,
  Technique,
  TitleDefinition,
  VisualEffectId,
} from '../types/game.ts';
import {
  CULTIVATION_STAGES,
  IMMORTAL_REALM_INDEX,
  MAX_REALM_INDEX,
  QINGGONG_REALM_INDEX,
  SWORD_FLIGHT_REALM_INDEX,
  getRealmVisualTier,
} from './cultivationStages.ts';

export {
  CULTIVATION_STAGES,
  IMMORTAL_REALM_INDEX,
  MAX_REALM_INDEX,
  QINGGONG_REALM_INDEX,
  SWORD_FLIGHT_REALM_INDEX,
  getRealmVisualTier,
};

export const SEASONS: Season[] = ['ใบไม้ผลิ', 'ฤดูร้อน', 'ใบไม้ร่วง', 'ฤดูหนาว'];

export function getSeasonForMonth(month: number): Season {
  if (month <= 3) return 'ใบไม้ผลิ';
  if (month <= 6) return 'ฤดูร้อน';
  if (month <= 9) return 'ใบไม้ร่วง';
  return 'ฤดูหนาว';
}

export const RARITY_LABELS: Record<Rarity, string> = {
  common: 'ธรรมดา',
  uncommon: 'ไม่ธรรมดา',
  rare: 'หายาก',
  legendary: 'ตำนาน',
};

export const STAT_LABELS: Record<'body' | 'wisdom' | 'mind' | 'charm' | 'luck', string> = {
  body: 'กายา',
  wisdom: 'ปัญญา',
  mind: 'จิตใจ',
  charm: 'เสน่ห์',
  luck: 'โชคลาภ',
};

export const ELEMENT_LIST: ElementType[] = ['wood', 'fire', 'earth', 'metal', 'water'];

export const ELEMENT_LABELS: Record<ElementType, string> = {
  wood: 'ไม้',
  fire: 'ไฟ',
  earth: 'ดิน',
  metal: 'ทอง',
  water: 'น้ำ',
};

export const ELEMENT_COLORS: Record<ElementType, string> = {
  wood: '#1E5B45',
  fire: '#C2410C',
  earth: '#8A5A2B',
  metal: '#B4821E',
  water: '#1D5E8A',
};

export const SPIRIT_ROOT_MULTIPLIER_BY_COUNT: Record<number, number> = {
  1: 1.80,
  2: 1.35,
  3: 1.00,
  4: 0.80,
  5: 0.65,
};

export function getSpiritRootTierLabel(elementCount: number): string {
  if (elementCount === 1) return 'รากปราณสวรรค์เอกธาตุ · หายากที่สุด';
  if (elementCount === 2) return 'รากปราณคู่บริสุทธิ์ · ชั้นยอด';
  if (elementCount === 3) return 'รากปราณไตรธาตุ · ฝึกยาก';
  if (elementCount === 4) return 'รากปราณจตุธาตุ · ฝึกยากมาก';
  if (elementCount === 5) return 'รากปราณเบญจธาตุ · ช้าและยากที่สุด';
  return 'ไร้รากปราณ';
}

export interface ManualTierMeta {
  tier: ManualTier;
  rank: number;
  label: string;
  qiBonusMultiplier: number;
  step1BreakthroughBonus: number;
  maxEffectiveRealm: number;
  summary: string;
}

export const MANUAL_TIER_META: Record<ManualTier, ManualTierMeta> = {
  earth: {
    tier: 'earth',
    rank: 1,
    label: 'ระดับปฐพี',
    qiBonusMultiplier: 1.0,
    step1BreakthroughBonus: 0,
    maxEffectiveRealm: 17,
    summary: 'เหมาะสำหรับปูพื้นฐานช่วงรวบรวมลมปราณถึงสร้างฐานปราณ',
  },
  sky: {
    tier: 'sky',
    rank: 2,
    label: 'ระดับฟ้า',
    qiBonusMultiplier: 1.12,
    step1BreakthroughBonus: 4,
    maxEffectiveRealm: 23,
    summary: 'ช่วยควบแน่นปราณช่วงหลอมแก่นปราณถึงก่อวิญญาณแรกกำเนิด',
  },
  heaven: {
    tier: 'heaven',
    rank: 3,
    label: 'ระดับสวรรค์',
    qiBonusMultiplier: 1.24,
    step1BreakthroughBonus: 7,
    maxEffectiveRealm: 32,
    summary: 'ตำราชั้นสูงของแคว้นใหญ่ เหมาะถึงขั้นแปลงวิญญาณและหยั่งรู้จุดสูงสุด',
  },
  immortal: {
    tier: 'immortal',
    rank: 4,
    label: 'ระดับเซียน',
    qiBonusMultiplier: 1.36,
    step1BreakthroughBonus: 10,
    maxEffectiveRealm: 34,
    summary: 'ศิลาคัมภีร์ระดับเซียน ใช้ฝ่าด่านหยินมายาและหยางแท้จริงในก้าวที่ 1',
  },
  law: {
    tier: 'law',
    rank: 5,
    label: 'ระดับกฎเกณฑ์',
    qiBonusMultiplier: 1.48,
    step1BreakthroughBonus: 12,
    maxEffectiveRealm: 48,
    summary: 'แฝงรอยจารึกแห่งกฎฟ้าดิน ในก้าวที่ 2–3 ช่วยเสริมเฉพาะการหยั่งรู้เล็กน้อยเท่านั้น',
  },
};

export function getManualTierRank(tier?: ManualTier): number {
  if (!tier) return 0;
  return MANUAL_TIER_META[tier]?.rank ?? 0;
}

export function getRecommendedManualTierForRealm(realmIndex: number): ManualTier {
  if (realmIndex <= 17) return 'earth';
  if (realmIndex <= 23) return 'sky';
  if (realmIndex <= 32) return 'heaven';
  if (realmIndex <= 34) return 'immortal';
  return 'law';
}

export const OFFICIAL_EXAM_MAX_AGE = 35;

export interface OfficialRankMeta {
  rank: Exclude<OfficialRankLevel, 0>;
  title: string;
  courtRole: string;
  monthlySalary: number;
  meritToPromote: number;
  requiredExamTier: Exclude<OfficialExamTier, 0>;
  minWisdom: number;
  minAge: number;
  minFavor: number;
  minApproval: number;
  robeColor: string;
  trimColor: string;
}

export interface ExamTierMeta {
  tier: Exclude<OfficialExamTier, 0>;
  name: string;
  shortName: string;
  titleId: string;
  requiresCapital: boolean;
  locationLabel: string;
  minWisdom: number;
  minStudyScore: number;
  unlockRankRange: string;
  silverFee: number;
  description: string;
}

export const EXAM_TIER_META: ExamTierMeta[] = [
  {
    tier: 1,
    name: 'สอบระดับมณฑล · วุฒิซิ่วไฉ',
    shortName: 'วุฒิซิ่วไฉ',
    titleId: 'title_exam_xiucai',
    requiresCapital: false,
    locationLabel: 'สอบได้ทุกพื้นที่ (หมู่บ้าน / สำนักศึกษาไผ่เขียว / เมืองหลวง)',
    minWisdom: 18,
    minStudyScore: 30,
    unlockRankRange: 'ขั้น 9 – ขั้น 7',
    silverFee: 15,
    description: 'สนามสอบท้องถิ่นและสำนักศึกษา ผู้สอบผ่านจะได้รับบรรจุเป็นขุนนางขั้น 9 พร้อมสิทธิ์เข้าสอบระดับจวี่เหริน',
  },
  {
    tier: 2,
    name: 'สอบคัดเลือกเมืองหลวง · วุฒิจวี่เหริน',
    shortName: 'วุฒิจวี่เหริน',
    titleId: 'title_exam_juren',
    requiresCapital: true,
    locationLabel: 'ต้องเดินทางมาสอบ ณ เมืองหลวงดาราทอง',
    minWisdom: 28,
    minStudyScore: 60,
    unlockRankRange: 'ขั้น 6 – ขั้น 4',
    silverFee: 60,
    description: 'สนามสอบใหญ่ระดับมณฑลหน้าลานหลวง เปิดประตูสู่ตำแหน่งผู้ตรวจการ เจ้ากรม และตุลาการศาลต้าหลี่',
  },
  {
    tier: 3,
    name: 'สอบหน้าพระที่นั่ง · วุฒิจิ้นซื่อ',
    shortName: 'วุฒิจิ้นซื่อ',
    titleId: 'title_exam_jinshi',
    requiresCapital: true,
    locationLabel: 'ต้องเดินทางมาสอบหน้าพระที่นั่ง ณ เมืองหลวงดาราทอง',
    minWisdom: 42,
    minStudyScore: 100,
    unlockRankRange: 'ขั้น 3 – ขั้น 1 (อัครมหาเสนาบดี)',
    silverFee: 160,
    description: 'การสอบสูงสุดต่อหน้าองค์จักรพรรดิ คะแนนสูงมีสิทธิ์คว้าเกียรติยศ ถ้ำฮวา ปั๋งเหยี่ยน หรือ จอหงวน!',
  },
];

export function getExamTierMeta(tier: OfficialExamTier): ExamTierMeta | null {
  if (!tier) return null;
  return EXAM_TIER_META.find((e) => e.tier === tier) || null;
}

export const EXAM_HONOR_META: Record<
  OfficialExamHonor,
  { label: string; rankBonus: number; silverBonus: number; fameBonus: number }
> = {
  none: { label: 'ยังไม่มีอันดับหน้าพระที่นั่ง', rankBonus: 0, silverBonus: 0, fameBonus: 0 },
  jinshi: { label: 'จิ้นซื่อสามัญ', rankBonus: 0, silverBonus: 140, fameBonus: 80 },
  tanhua: { label: 'ถ้ำฮวา (อันดับ 3 แผ่นดิน)', rankBonus: 1, silverBonus: 230, fameBonus: 140 },
  bangyan: { label: 'ปั๋งเหยี่ยน (อันดับ 2 แผ่นดิน)', rankBonus: 2, silverBonus: 340, fameBonus: 200 },
  zhuangyuan: { label: 'จอหงวนเอก (อันดับ 1 แผ่นดิน)', rankBonus: 3, silverBonus: 520, fameBonus: 300 },
};

export const MERCHANT_RANKS: MerchantRankMeta[] = [
  {
    rank: 1,
    title: 'พ่อค้าเร่ฝึกหัด',
    guildRole: 'รับซื้อขายสินค้าท้องถิ่นตามตลาดหมู่บ้านและเมืองใกล้เคียง',
    monthlyBaseSilver: 11,
    expToPromote: 110,
    sellBonusPct: 10,
  },
  {
    rank: 2,
    title: 'หัวหน้าคาราวานสินค้า',
    guildRole: 'คุมขบวนเกวียนค้าขายข้ามมณฑลและแลกเปลี่ยนสมุนไพรหายาก',
    monthlyBaseSilver: 20,
    expToPromote: 240,
    sellBonusPct: 16,
  },
  {
    rank: 3,
    title: 'เถ้าแก่หอการค้า',
    guildRole: 'เปิดกิจการร้านค้าและคลังสินค้าประจำหัวเมืองใหญ่',
    monthlyBaseSilver: 34,
    expToPromote: 450,
    sellBonusPct: 22,
  },
  {
    rank: 4,
    title: 'วาณิชย์ทองคำ',
    guildRole: 'พ่อค้าผู้ทรงอิทธิพลร่วมประมูลสมบัติล้ำค่าในเมืองหลวงดาราทอง',
    monthlyBaseSilver: 56,
    expToPromote: 780,
    sellBonusPct: 28,
  },
  {
    rank: 5,
    title: 'มหาเศรษฐีแห่งทวีปดาราคราม',
    guildRole: 'ผู้กุมเส้นทางการค้าและเครือข่ายหอประมูลทั่วทั้งทวีป',
    monthlyBaseSilver: 88,
    expToPromote: 0,
    sellBonusPct: 35,
  },
];

export function getMerchantRankMeta(rank?: number): MerchantRankMeta | null {
  if (!rank || rank <= 0) return null;
  return MERCHANT_RANKS.find((m) => m.rank === rank) || MERCHANT_RANKS[MERCHANT_RANKS.length - 1];
}

export interface OfficialBranchMeta {
  id: OfficialBranch;
  name: string;
  shortName: string;
  description: string;
  bonusText: string;
}

export const OFFICIAL_BRANCH_META: OfficialBranchMeta[] = [
  {
    id: 'civil',
    name: 'กรมการปกครองและพระคลัง (สายพลเรือน)',
    shortName: 'สายพลเรือน-คลัง',
    description: 'กำกับดูแลภาษี การเกษตร การบรรเทาทุกข์ราษฎร และบริหารบ้านเมือง',
    bonusText: '+15% เบี้ยหวัดรายเดือน · +10% ศรัทธาเมื่อตรวจราชการ',
  },
  {
    id: 'censor',
    name: 'กรมตรวจการและศาลต้าหลี่ (สายตุลาการ)',
    shortName: 'สายตุลาการ-ตรวจการ',
    description: 'ไต่สวนคดีความ ตรวจสอบขุนนางทุจริต และธำรงความยุติธรรมแห่งราชสำนัก',
    bonusText: '+20% อัตราสะสมผลงานรายเดือน · ป้องกันการถูกใส่ร้ายได้ดีขึ้น',
  },
  {
    id: 'military',
    name: 'กรมกลาโหมและเสนาธิการ (สายทหาร)',
    shortName: 'สายเสนาธิการทหาร',
    description: 'วางยุทธศาสตร์ชายแดน คุมกำลังป้องกันมณฑล และปราบปรามโจรผู้ร้าย',
    bonusText: '+12% พลังประลองและกายา · +20% ชื่อเสียงจากราชการ',
  },
];

export const OFFICIAL_RANKS: OfficialRankMeta[] = [
  {
    rank: 9,
    title: 'ขุนนางขั้น 9 · เสมียนศาลมณฑล',
    courtRole: 'เสมียนฝึกหัดกรมพิธีการและศาลมณฑล',
    monthlySalary: 12,
    meritToPromote: 240,
    requiredExamTier: 1,
    minWisdom: 18,
    minAge: 15,
    minFavor: 0,
    minApproval: 0,
    robeColor: '#3B566E',
    trimColor: '#D6D3CD',
  },
  {
    rank: 8,
    title: 'ขุนนางขั้น 8 · ปลัดอำเภอ',
    courtRole: 'ผู้ช่วยนายอำเภอรับผิดชอบทะเบียนราษฎร์',
    monthlySalary: 22,
    meritToPromote: 380,
    requiredExamTier: 1,
    minWisdom: 23,
    minAge: 18,
    minFavor: 35,
    minApproval: 30,
    robeColor: '#314F6B',
    trimColor: '#D6D3CD',
  },
  {
    rank: 7,
    title: 'ขุนนางขั้น 7 · นายอำเภอ',
    courtRole: 'เจ้าเมืองปกครองท้องถิ่นและตัดสินคดีราษฎร์',
    monthlySalary: 36,
    meritToPromote: 560,
    requiredExamTier: 1,
    minWisdom: 28,
    minAge: 22,
    minFavor: 40,
    minApproval: 38,
    robeColor: '#2A4A5E',
    trimColor: '#E5C675',
  },
  {
    rank: 6,
    title: 'ขุนนางขั้น 6 · ผู้ตรวจการกรมคลัง',
    courtRole: 'ขุนนางตรวจสอบส่วยภาษีและเสบียงหลวง',
    monthlySalary: 58,
    meritToPromote: 820,
    requiredExamTier: 2,
    minWisdom: 34,
    minAge: 26,
    minFavor: 45,
    minApproval: 42,
    robeColor: '#1F5C4B',
    trimColor: '#E5C675',
  },
  {
    rank: 5,
    title: 'ขุนนางขั้น 5 · เจ้ากรมโยธา',
    courtRole: 'เจ้ากรมระดับกลางประจำเมืองหลวงดาราทอง',
    monthlySalary: 90,
    meritToPromote: 1150,
    requiredExamTier: 2,
    minWisdom: 40,
    minAge: 30,
    minFavor: 50,
    minApproval: 48,
    robeColor: '#194D3E',
    trimColor: '#F3C969',
  },
  {
    rank: 4,
    title: 'ขุนนางขั้น 4 · ตุลาการศาลต้าหลี่',
    courtRole: 'ตุลาการผู้ตัดสินคดีใหญ่แห่งราชสำนัก',
    monthlySalary: 130,
    meritToPromote: 1600,
    requiredExamTier: 2,
    minWisdom: 45,
    minAge: 35,
    minFavor: 55,
    minApproval: 52,
    robeColor: '#5B2D4E',
    trimColor: '#F3C969',
  },
  {
    rank: 3,
    title: 'ขุนนางขั้น 3 · รองเสนาบดีกรมพิธี',
    courtRole: 'เสนาบดีชั้นผู้ใหญ่ผู้มีสิทธิ์เข้าเฝ้าทุกเช้า',
    monthlySalary: 195,
    meritToPromote: 2200,
    requiredExamTier: 3,
    minWisdom: 50,
    minAge: 39,
    minFavor: 62,
    minApproval: 58,
    robeColor: '#7A232D',
    trimColor: '#F7D277',
  },
  {
    rank: 2,
    title: 'ขุนนางขั้น 2 · เสนาบดีกลาโหม',
    courtRole: 'ขุนนางผู้ใหญ่กุมอำนาจทหารและการปกครองแผ่นดิน',
    monthlySalary: 285,
    meritToPromote: 3000,
    requiredExamTier: 3,
    minWisdom: 58,
    minAge: 44,
    minFavor: 68,
    minApproval: 62,
    robeColor: '#8B1E28',
    trimColor: '#FFE07D',
  },
  {
    rank: 1,
    title: 'ขุนนางขั้น 1 · อัครมหาเสนาบดี',
    courtRole: 'ยอดขุนนางอันดับหนึ่งเหนือปวงขุนนางทั้งราชอาณาจักร',
    monthlySalary: 420,
    meritToPromote: 0,
    requiredExamTier: 3,
    minWisdom: 66,
    minAge: 48,
    minFavor: 75,
    minApproval: 65,
    robeColor: '#9E1C26',
    trimColor: '#FFE58F',
  },
];

export function getOfficialRankMeta(rank: OfficialRankLevel): OfficialRankMeta | null {
  if (!rank) return null;
  return OFFICIAL_RANKS.find((r) => r.rank === rank) || null;
}

export const IMPERIAL_COURT_CASES: CourtCaseDefinition[] = [
  {
    id: 'case_grain_tax',
    title: 'ฎีกาลดภาษีข้าวเปลือกฤดูแล้ง',
    category: 'ปกครองท้องถิ่น',
    minRank: 9,
    maxRank: 6,
    description:
      'ปีนี้ฝนแล้งในตำบลชายป่า ชาวนาเก็บเกี่ยวข้าวได้เพียงครึ่งเดียว แต่เจ้าเมืองข้างเคียงเร่งให้เก็บส่วยเต็มจำนวนตามโควตา',
    choices: [
      {
        id: 'remit_tax',
        label: 'ขอยกเว้นภาษีและเปิดยุ้งฉางแจกจ่ายชาวบ้าน',
        styleTag: 'ตงฉิน',
        hint: '+28 ผลงาน · +12 ศรัทธา · +6 ความซื่อสัตย์ · +8 ความดี',
        meritDelta: 28,
        approvalDelta: 12,
        favorDelta: 3,
        integrityDelta: 6,
        silverDelta: 0,
        fameDelta: 10,
        karmaDelta: 8,
        resultText: 'ราษฎรแซ่ซ้องสรรเสริญความเมตตาของท่าน ผลงานบริหารท้องถิ่นถูกบันทึกส่งไปยังเมืองหลวง',
      },
      {
        id: 'smart_trade_tax',
        label: 'ใช้วิชาเศรษฐศาสตร์แลกสมุนไพรป่าชดเชยภาษีแทนข้าว',
        styleTag: 'ปัญญา',
        hint: 'ต้องใช้ปัญญา 24+ · +38 ผลงาน · +8 ศรัทธา · +8 ความโปรดปราน',
        minWisdom: 24,
        meritDelta: 38,
        approvalDelta: 8,
        favorDelta: 8,
        integrityDelta: 4,
        silverDelta: 45,
        fameDelta: 12,
        karmaDelta: 4,
        resultText: 'ท่านเสนอแผนเก็บภาษีด้วยสมุนไพรและแร่ป่า ทำให้ชาวนารอดพ้นวิกฤตและคลังหลวงยังมีรายได้ครบถ้วน!',
      },
      {
        id: 'squeeze_peasants',
        label: 'เร่งรัดเก็บภาษีเต็มอัตราและแบ่งส่วนเกินเข้ากระเป๋า',
        styleTag: 'ผลประโยชน์',
        hint: '+110 ตำลึง · +15 ผลงาน · -16 ศรัทธา · -12 ความซื่อสัตย์',
        meritDelta: 15,
        approvalDelta: -16,
        favorDelta: 2,
        integrityDelta: -12,
        silverDelta: 110,
        fameDelta: -4,
        karmaDelta: -10,
        resultText: 'ยอดภาษีส่งถึงเมืองหลวงตรงเวลาพร้อมเงินเข้ากระเป๋าส่วนตน แต่เสียงก่นด่าจากราษฎรดังไปทั่วตำบล',
      },
    ],
  },
  {
    id: 'case_merchant_guild',
    title: 'ข้อพิพาทส่วยลับจากสมาคมการค้า',
    category: 'กรมพระคลัง',
    minRank: 9,
    maxRank: 4,
    description:
      'พ่อค้าใหญ่ประจำตลาดเสนอทองคำลับ 150 ตำลึงเพื่อแลกกับการละเว้นการตรวจสินค้าต้องห้ามที่ด่านตรวจเมือง',
    choices: [
      {
        id: 'confiscate_guild',
        label: 'จับกุมและยึดของเถื่อนเข้าพระคลังหลวงทั้งหมด',
        styleTag: 'ตงฉิน',
        hint: '+35 ผลงาน · +10 ความโปรดปราน · +10 ความซื่อสัตย์',
        meritDelta: 35,
        approvalDelta: 8,
        favorDelta: 10,
        integrityDelta: 10,
        silverDelta: 30,
        fameDelta: 12,
        karmaDelta: 6,
        resultText: 'ขุนนางตรวจการชื่นชมความซื่อตรงของท่านอย่างยิ่ง ชื่อเสียงความตงฉินเลื่องลือไปทั่ว',
      },
      {
        id: 'regulate_guild',
        label: 'ตั้งค่าอากรการค้าอย่างเป็นทางการให้ถูกต้องตามกฎหมาย',
        styleTag: 'ปัญญา',
        hint: 'ต้องใช้เสน่ห์ 18+ · +42 ผลงาน · +60 ตำลึง · +8 ศรัทธา',
        minCharm: 18,
        meritDelta: 42,
        approvalDelta: 8,
        favorDelta: 7,
        integrityDelta: 5,
        silverDelta: 60,
        fameDelta: 10,
        karmaDelta: 3,
        resultText: 'ท่านเจรจาดึงสมาคมการค้าเข้าสู่ระบบภาษีถูกต้อง ทั้งพ่อค้าและคลังหลวงต่างได้ประโยชน์ร่วมกัน',
      },
      {
        id: 'accept_merchant_bribe',
        label: 'หลับตาข้างเดียวรับเงินกำนัล 160 ตำลึงอย่างเงียบเชียบ',
        styleTag: 'ผลประโยชน์',
        hint: '+160 ตำลึง · -8 ความโปรดปราน · -16 ความซื่อสัตย์',
        meritDelta: 8,
        approvalDelta: -8,
        favorDelta: -8,
        integrityDelta: -16,
        silverDelta: 160,
        fameDelta: 0,
        karmaDelta: -12,
        resultText: 'ถุงเงินถูกส่งมาถึงเรือนหลังยามวิกาล แต่ผู้ตรวจการลับเริ่มจับตามองบัญชีของท่านแล้ว',
      },
    ],
  },
  {
    id: 'case_river_levee',
    title: 'โครงการซ่อมพนังกั้นน้ำแม่น้ำมรกต',
    category: 'กรมโยธา',
    minRank: 8,
    maxRank: 3,
    description:
      'ฤดูฝนใกล้มาถึง พนังกั้นน้ำยาวสิบลี้เริ่มแตกร้าว งบหลวงมีจำกัดและต้องจัดสรรแรงงานให้ทันก่อนน้ำหลาก',
    choices: [
      {
        id: 'solid_levee',
        label: 'คุมงานก่อสร้างด้วยตนเองและสมทบเงินส่วนตัว 40 ตำลึง',
        styleTag: 'ตงฉิน',
        hint: 'ใช้ 40 ตำลึง · +48 ผลงาน · +15 ศรัทธา · +10 ความโปรดปราน',
        silverCost: 40,
        meritDelta: 48,
        approvalDelta: 15,
        favorDelta: 10,
        integrityDelta: 10,
        silverDelta: -40,
        fameDelta: 16,
        karmaDelta: 10,
        resultText: 'พนังหินแข็งแรงทนทานต้านน้ำหลากได้สมบูรณ์ ชาวบ้านสร้างป้ายหินจารึกคุณความดีของท่าน!',
      },
      {
        id: 'hydraulic_plan',
        label: 'ขุดคลองระบายน้ำสาขาคู่ขนานเพื่อลดแรงดันน้ำอย่างยั่งยืน',
        styleTag: 'ปัญญา',
        hint: 'ต้องใช้ปัญญา 32+ · +54 ผลงาน · +12 ศรัทธา · +10 ความโปรดปราน',
        minWisdom: 32,
        meritDelta: 54,
        approvalDelta: 12,
        favorDelta: 10,
        integrityDelta: 6,
        silverDelta: 0,
        fameDelta: 18,
        karmaDelta: 8,
        resultText: 'แบบแปลนชลประทานของท่านแก้ปัญหาน้ำท่วมได้ถาวร องค์จักรพรรดิทรงชมเชยในท้องพระโรง!',
      },
      {
        id: 'cut_corners',
        label: 'ลดปริมาณหินปูนซ่อมพอเป็นพิธีและยักยอกงบส่วนต่าง',
        styleTag: 'ผลประโยชน์',
        hint: '+220 ตำลึง · -18 ศรัทธา · -12 ความโปรดปราน · -20 ความซื่อสัตย์',
        meritDelta: 10,
        approvalDelta: -18,
        favorDelta: -12,
        integrityDelta: -20,
        silverDelta: 220,
        fameDelta: -8,
        karmaDelta: -16,
        resultText: 'งบซ่อมแซมไหลเข้าคลังส่วนตัวเป็นกอบเป็นกำ แต่ชาวบ้านริมน้ำต่างหวั่นวิตกต่อพายุที่กำลังมา',
      },
    ],
  },
  {
    id: 'case_corrupt_magistrate',
    title: 'สำนวนฟ้องร้องเจ้าเมืองทุจริตเบี้ยหวัดทหาร',
    category: 'ศาลต้าหลี่',
    minRank: 6,
    maxRank: 1,
    description:
      'หลักฐานชี้ชัดว่าเจ้าเมืองคนสนิทของเสนาบดีผู้ใหญ่ยักยอกเบี้ยเลี้ยงทหารชายแดน เสนาบดีผู้นั้นส่งคนมาขอให้ท่านปิดคดีเสีย',
    choices: [
      {
        id: 'impeach_now',
        label: 'ถวายฎีกาดำเนินคดีโดยไม่หวั่นเกรงอิทธิพลฝ่ายใด',
        styleTag: 'ตงฉิน',
        hint: '+65 ผลงาน · +14 ศรัทธา · +12 ความโปรดปราน · +15 ความซื่อสัตย์',
        meritDelta: 65,
        approvalDelta: 14,
        favorDelta: 12,
        integrityDelta: 15,
        silverDelta: 0,
        fameDelta: 25,
        karmaDelta: 12,
        resultText: 'องค์จักรพรรดิทรงกริ้วเจ้าเมืองทุจริตและสั่งยึดทรัพย์เข้าหลวง พร้อมยกย่องความกล้าหาญของท่าน!',
      },
      {
        id: 'audit_negotiate',
        label: 'บีบให้คืนทรัพย์ทั้งหมดเข้าหลวงโดยแลกกับการลดโทษประหาร',
        styleTag: 'ปัญญา',
        hint: 'ต้องใช้ปัญญา 38+ · +58 ผลงาน · +10 ความโปรดปราน · +90 ตำลึงรางวัล',
        minWisdom: 38,
        meritDelta: 58,
        approvalDelta: 8,
        favorDelta: 10,
        integrityDelta: 5,
        silverDelta: 90,
        fameDelta: 18,
        karmaDelta: 4,
        resultText: 'เงินหลวงที่สูญหายกลับคืนครบถ้วนโดยไม่ก่อศัตรูในราชสำนัก ราชสำนักสรรเสริญความรอบคอบของท่าน',
      },
      {
        id: 'bury_dossier',
        label: 'เผาสำนวนทิ้งแลกเงินปิดปากและสัมพันธ์ลับกับขุนนางใหญ่',
        styleTag: 'ผลประโยชน์',
        hint: '+360 ตำลึง · +4 ความโปรดปราน · -14 ศรัทธา · -22 ความซื่อสัตย์',
        meritDelta: 12,
        approvalDelta: -14,
        favorDelta: 4,
        integrityDelta: -22,
        silverDelta: 360,
        fameDelta: -6,
        karmaDelta: -18,
        resultText: 'เสนาบดีใหญ่พึงพอใจและมอบหีบเงินตอบแทน ทว่านายทหารชายแดนต่างขุ่นเคืองต่อความอยุติธรรม',
      },
    ],
  },
  {
    id: 'case_imperial_border',
    title: 'บัญชาการเสบียงศึกและขวัญกำลังใจชายแดนเหนือ',
    category: 'ราชสำนักระดับสูง',
    minRank: 4,
    maxRank: 1,
    description:
      'กองทัพชายแดนเหนือขาดแคลนเสบียงและยาสมานแผล ท่ามกลางฤดูหนาวที่กำลังคืบคลานเข้ามา',
    choices: [
      {
        id: 'expedite_army_supply',
        label: 'จัดขบวนรถม้าหลวงขนส่งเสบียงและโอสถฝ่าหิมะด้วยตนเอง',
        styleTag: 'ตงฉิน',
        hint: '+90 ผลงาน · +16 ความโปรดปราน · +12 ศรัทธา · +30 ชื่อเสียง',
        meritDelta: 90,
        approvalDelta: 12,
        favorDelta: 16,
        integrityDelta: 12,
        silverDelta: 0,
        fameDelta: 30,
        karmaDelta: 12,
        resultText: 'เสบียงส่งถึงค่ายชายแดนทันเวลา แม่ทัพใหญ่ถวายฎีกาชื่นชมความจงรักภักดีของท่านต่อองค์จักรพรรดิ!',
      },
      {
        id: 'logistics_reform',
        label: 'ตั้งสถานีพักม้าและคลังเสบียงท้องถิ่นลดต้นทุนได้ครึ่งหนึ่ง',
        styleTag: 'ปัญญา',
        hint: 'ต้องใช้ปัญญา 48+ · +105 ผลงาน · +18 ความโปรดปราน · +180 ตำลึง',
        minWisdom: 48,
        meritDelta: 105,
        approvalDelta: 10,
        favorDelta: 18,
        integrityDelta: 8,
        silverDelta: 180,
        fameDelta: 35,
        karmaDelta: 8,
        resultText: 'ระบบขนส่งใหม่ช่วยให้กองทัพมั่นคงระยะยาว องค์จักรพรรดิทรงประทานรางวัลใหญ่แก่ท่าน!',
      },
      {
        id: 'skim_war_fund',
        label: 'ส่งเสบียงคุณภาพต่ำไปก่อนและเบิกงบเกินจริงเข้ากระเป๋า',
        styleTag: 'ผลประโยชน์',
        hint: '+550 ตำลึง · -18 ความโปรดปราน · -24 ความซื่อสัตย์',
        meritDelta: 15,
        approvalDelta: -15,
        favorDelta: -18,
        integrityDelta: -24,
        silverDelta: 550,
        fameDelta: -12,
        karmaDelta: -22,
        resultText: 'ทองคำเต็มหีบตกเป็นของท่าน ทว่าข่าวการขาดแคลนเสบียงที่ชายแดนอาจย้อนกลับมาทำลายตำแหน่งได้ทุกเมื่อ!',
      },
    ],
  },
];

// CULTIVATION_STAGES is defined in ./cultivationStages.ts and re-exported above.

export const TALENTS: Talent[] = [
  {
    id: 'celestial_root',
    name: 'รากวิญญาณดาราคราม',
    rarity: 'legendary',
    description: 'ดูดซับปราณฟ้าดินได้ไวกว่าคนทั่วไป 30% และเพิ่มปัญญาแต่กำเนิด',
    statBonus: { wisdom: 8, mind: 6 },
    qiMultiplier: 0.3,
  },
  {
    id: 'iron_lotus_body',
    name: 'กายาบัวเหล็กหมื่นปี',
    rarity: 'rare',
    description: 'ร่างกายแข็งแกร่งดุจศิลา ทนทานต่อทัณฑ์สวรรค์และบาดเจ็บยากขึ้น',
    statBonus: { body: 12, mind: 4 },
    breakthroughBonus: 6,
  },
  {
    id: 'longevity_turtle',
    name: 'ชีพจรเต่าพันอายุ',
    rarity: 'rare',
    description: 'อายุขัยพื้นฐานยืนยาวกว่าคนทั่วไป +25 ปี',
    statBonus: { body: 5, mind: 5 },
    lifespanBonus: 25,
  },
  {
    id: 'star_fortune',
    name: 'ดวงชะตาดาวมงคล',
    rarity: 'legendary',
    description: 'มักพบเจอวาสนาลึกลับและรอดพ้นภัยพิบัติอย่างน่าอัศจรรย์',
    statBonus: { luck: 14, charm: 4 },
    luckBonus: 10,
  },
  {
    id: 'sword_heart',
    name: 'จิตกระบี่บริสุทธิ์',
    rarity: 'rare',
    description: 'เข้าใจเคล็ดวิชากระบี่ได้ลึกซึ้ง เพิ่มจิตใจและพลังทะลวงด่าน',
    statBonus: { mind: 10, body: 6 },
    breakthroughBonus: 8,
  },
  {
    id: 'alchemy_flame',
    name: 'เปลวอัคคีพันบุปผา',
    rarity: 'uncommon',
    description: 'มีพรสวรรค์ในการควบคุมเตาหลอม ปรุงโอสถได้ผลลัพธ์ดียิ่งขึ้น',
    statBonus: { wisdom: 9, luck: 3 },
    alchemyBonus: 0.25,
  },
  {
    id: 'jade_appearance',
    name: 'โฉมงามหยกขาว',
    rarity: 'uncommon',
    description: 'สง่างามน่าคบหา สร้างมิตรภาพและได้รับความเอ็นดูจากผู้อาวุโส',
    statBonus: { charm: 12, luck: 3 },
  },
  {
    id: 'merchant_instinct',
    name: 'สายตาพ่อค้าทองคำ',
    rarity: 'uncommon',
    description: 'มองเห็นมูลค่าของวิเศษ หาตำลึงและหินวิญญาณได้คล่องตัว',
    statBonus: { wisdom: 6, charm: 6, luck: 4 },
  },
  {
    id: 'quiet_zen',
    name: 'จิตสงบดุจสายน้ำ',
    rarity: 'common',
    description: 'ลดโอกาสธาตุไฟเข้าแทรกขณะฝึกตน เพิ่มจิตใจและปัญญา',
    statBonus: { mind: 7, wisdom: 4 },
    breakthroughBonus: 4,
  },
  {
    id: 'mountain_walker',
    name: 'ฝีเท้าทะยานเมฆ',
    rarity: 'common',
    description: 'คล่องแคล่วในป่าเขาลำเนาไพร กายาและโชคลาภสมดุล',
    statBonus: { body: 6, luck: 5 },
  },
  {
    id: 'bookworm_scholar',
    name: 'หนอนตำราหอศิลา',
    rarity: 'common',
    description: 'อ่านคัมภีร์โบราณเข้าใจง่ายกว่าผู้อื่น เพิ่มปัญญา +8',
    statBonus: { wisdom: 8, mind: 2 },
    qiMultiplier: 0.1,
  },
  {
    id: 'beast_whisperer',
    name: 'จิตสื่อสารอสูร',
    rarity: 'uncommon',
    description: 'สัตว์อสูรมักไม่จู่โจมทันที และล่าสัตว์วิญญาณได้วัตถุดิบดีขึ้น',
    statBonus: { charm: 7, luck: 6, body: 3 },
  },
  {
    id: 'crimson_bloodline',
    name: 'สายเลือดสุริยันโบราณ',
    rarity: 'legendary',
    description: 'พลังปราณแฝงเร้นรุนแรง เพิ่มกายา จิตใจ และโบนัสปราณ 20%',
    statBonus: { body: 10, mind: 10 },
    qiMultiplier: 0.2,
    breakthroughBonus: 10,
  },
  {
    id: 'humble_farmer',
    name: 'รากฐานชาวนาอดทน',
    rarity: 'common',
    description: 'อดทนต่อความลำบาก สุขภาพฟื้นตัวเร็วและกายาแข็งแรง',
    statBonus: { body: 8, mind: 3 },
    lifespanBonus: 8,
  },
  {
    id: 'night_moon_soul',
    name: 'วิญญาณจันทราเร้นลับ',
    rarity: 'rare',
    description: 'ดูดซับปราณยามค่ำคืนได้ยอดเยี่ยม ทะลวงขั้นพลังมั่นคงขึ้น',
    statBonus: { mind: 9, wisdom: 7 },
    qiMultiplier: 0.18,
    breakthroughBonus: 7,
  },
  {
    id: 'lucky_beggar',
    name: 'วาสนาคนพเนจร',
    rarity: 'uncommon',
    description: 'มักเก็บของตกหล่นหรือได้ลาภลอยกลางตลาดยุทธภพ',
    statBonus: { luck: 10, body: 2 },
  },
];

export const ORIGINS: OriginBackground[] = [
  {
    id: 'village_youth',
    name: 'บุตรชาวนาเชิงเขาเมฆา',
    title: 'ชาวบ้านธรรมดา',
    description: 'ถือกำเนิดในครอบครัวชาวบ้านเรียบง่าย ร่างกายแข็งแรงและคุ้นเคยกับงานไร่นา',
    statBonus: { body: 5, luck: 5, mind: 3 },
    startingSilver: 12,
    startingStones: 0,
    startingLocation: 'village',
    startingItemIds: ['herb_spirit_grass'],
  },
  {
    id: 'moon_disciple',
    name: 'บุตรช่างตีเหล็กประจำหมู่บ้าน',
    title: 'ชาวบ้านธรรมดา',
    description: 'เติบโตในโรงตีเหล็กท้ายหมู่บ้าน คุ้นเคยกับแร่โลหะและความอดทนเป็นเลิศ',
    statBonus: { mind: 5, body: 6, wisdom: 3 },
    startingSilver: 15,
    startingStones: 0,
    startingLocation: 'village',
    startingItemIds: ['ore_azure_iron'],
  },
  {
    id: 'alchemy_heir',
    name: 'บุตรหมอยาสามัญชน',
    title: 'ชาวบ้านธรรมดา',
    description: 'เติบโตท่ามกลางกลิ่นสมุนไพรและตำราพื้นบ้าน เฉลียวฉลาดและใฝ่เรียนรู้',
    statBonus: { wisdom: 6, charm: 4, mind: 3 },
    startingSilver: 18,
    startingStones: 0,
    startingLocation: 'village',
    startingItemIds: ['herb_spirit_grass', 'pill_healing_jade'],
  },
  {
    id: 'imperial_royal',
    name: 'เชื้อพระวงศ์ราชวงศ์ดาราทอง',
    title: 'องค์ชาย/องค์หญิง',
    description:
      'ถือกำเนิดในตำหนักบรรทมองค์ชาย/องค์หญิงแห่งพระราชวังหลวงดาราทอง มีสิทธิ์ชิงราชบัลลังก์จากเสด็จพ่อและเหล่าพี่น้องเพื่อขึ้นครองราชย์',
    statBonus: { charm: 8, wisdom: 6, mind: 5, body: 4 },
    startingSilver: 120,
    startingStones: 2,
    startingLocation: 'royal_bedchamber',
    startingItemIds: ['pill_healing_jade', 'herb_moon_petal'],
  },
];

export const LIFESTYLES: Lifestyle[] = [
  {
    id: 'chore',
    name: 'ทำงานช่วยครอบครัว',
    shortName: 'ช่วยงานบ้าน',
    description: 'ฝึกความขยันและช่วยงานพ่อแม่ในหมู่บ้าน เพิ่มกายาเล็กน้อยและได้รับเบี้ยเลี้ยงประทังชีพ',
    qiGain: 0,
    statEffects: { body: 0.7, mind: 0.2 },
    healthDelta: 1,
    silverDelta: 4,
    fameDelta: 0,
  },
  {
    id: 'study',
    name: 'อ่านตำราตั้งใจเรียน',
    shortName: 'ตั้งใจเรียน',
    description: 'ขยันศึกษาอักษรศาสตร์และตำราบ้านเมือง เพิ่มปัญญาและคะแนนเตรียมสอบขุนนาง (ที่สำนักศึกษาไผ่เขียวได้ผลดียิ่งขึ้น)',
    qiGain: 0,
    statEffects: { wisdom: 1.0, mind: 0.3 },
    healthDelta: 0,
    silverDelta: 0,
    fameDelta: 1,
    studyDelta: 6,
  },
  {
    id: 'official_duty',
    name: 'ว่าราชการดูแลราษฎร',
    shortName: 'ว่าราชการ',
    description: 'ปฏิบัติหน้าที่ขุนนางราชสำนัก สร้างคุณูปการ (ความดีชอบ) รับเบี้ยหวัดและชื่อเสียง',
    qiGain: 0,
    statEffects: { wisdom: 0.5, charm: 0.6 },
    healthDelta: 0,
    silverDelta: 4,
    fameDelta: 3,
    requiresOfficial: true,
    meritDelta: 9,
  },
  {
    id: 'merchant',
    name: 'ค้าขายเดินคาราวาน',
    shortName: 'ค้าขาย',
    description: 'เจรจาค้าขายแลกเปลี่ยนสินค้าตามหัวเมือง สะสมกำไรตำลึง เลื่อนระดับหอการค้า และเพิ่มโอกาสพบข่าวโรงประมูล',
    qiGain: 0,
    statEffects: { charm: 0.85, wisdom: 0.55, luck: 0.45 },
    healthDelta: 0,
    silverDelta: 11,
    fameDelta: 2,
    requiresMerchant: true,
  },
  {
    id: 'social',
    name: 'เดินตลาดพบผู้คน',
    shortName: 'พบผู้คน',
    description: 'พูดคุยแลกเปลี่ยนข่าวสารในหมู่บ้านและโรงเตี๊ยม เพิ่มเสน่ห์ โชคลาภ และตำลึงเล็กน้อย',
    qiGain: 2,
    statEffects: { charm: 0.8, luck: 0.5 },
    healthDelta: 1,
    silverDelta: 5,
    fameDelta: 2,
  },
  {
    id: 'meditate',
    name: 'นั่งสมาธิเดินปราณ',
    shortName: 'เดินปราณ',
    description: 'ดูดซับปราณฟ้าดินอย่างสงบ เพิ่มปราณและจิตใจ พร้อมฟื้นฟูสุขภาพ (ต้องเปิดคัมภีร์ฝึกตนก่อน)',
    qiGain: 18,
    statEffects: { mind: 0.55, wisdom: 0.28 },
    healthDelta: 2,
    silverDelta: 0,
    fameDelta: 0,
    requiresCultivator: true,
  },
  {
    id: 'sword',
    name: 'ฝึกเพลงกระบี่',
    shortName: 'ฝึกกระบี่',
    description: 'ขัดเกลากายาและปราณกระบี่ เพิ่มพลังกาย จิตใจ และค่าประสบการณ์เคล็ดวิชา',
    qiGain: 13,
    statEffects: { body: 0.75, mind: 0.45 },
    healthDelta: 0,
    silverDelta: 0,
    fameDelta: 1,
    requiresCultivator: true,
  },
  {
    id: 'alchemy',
    name: 'ปรุงโอสถหลอมยา',
    shortName: 'ปรุงโอสถ',
    description: 'ฝึกควบคุมเพลิงหลอมยา เพิ่มปัญญา โอกาสได้โอสถและตำลึงเล็กน้อยจากการขายยา',
    qiGain: 11,
    statEffects: { wisdom: 0.85, luck: 0.25 },
    healthDelta: 0,
    silverDelta: 6,
    fameDelta: 1,
    requiresCultivator: true,
  },
  {
    id: 'hunt',
    name: 'ออกล่าสัตว์อสูร',
    shortName: 'ล่าอสูร',
    description: 'ต่อสู้กับอสูรในไพร เพื่อเก็บหินวิญญาณ ชื่อเสียง และเพิ่มกายาอย่างรวดเร็ว',
    qiGain: 12,
    statEffects: { body: 0.9, luck: 0.3 },
    healthDelta: -2,
    silverDelta: 7,
    fameDelta: 3,
    requiresCultivator: true,
  },
  {
    id: 'demonic_cultivation',
    name: 'ฝึกวิชามาร',
    shortName: 'ฝึกวิชามาร',
    description: 'ดูดกลืนปราณทมิฬอย่างรวดเร็ว ลดค่าความดีและชื่อเสียงทางธรรม แต่เพิ่มปราณไวกว่าสายธรรมะ',
    qiGain: 26,
    statEffects: { body: 0.7, mind: 0.7 },
    healthDelta: 0,
    silverDelta: 3,
    fameDelta: -2,
    requiresCultivator: true,
  },
];

export interface OriginChoreConfig {
  name: string;
  shortName: string;
  description: string;
  statEffects: Lifestyle['statEffects'];
  healthDelta: number;
  silverDelta: number;
  fameDelta: number;
}

export function getOriginChoreConfig(originId?: string): OriginChoreConfig {
  if (originId === 'moon_disciple') {
    return {
      name: 'ช่วยพ่อตีเหล็กสูบเตาหลอม',
      shortName: 'ช่วยตีเหล็ก',
      description: 'ช่วยพัดเตาหลอมและคัดแร่ในโรงตีเหล็ก เพิ่มกายา จิตใจ ค่าหลอมศาสตรา และมีโอกาสเก็บแร่',
      statEffects: { body: 0.85, mind: 0.35 },
      healthDelta: 0,
      silverDelta: 6,
      fameDelta: 1,
    };
  }
  if (originId === 'alchemy_heir') {
    return {
      name: 'ช่วยคัดสมุนไพรและบดยา',
      shortName: 'ช่วยตากสมุนไพร',
      description: 'ช่วยตากและคัดแยกสมุนไพรในเรือนยา เพิ่มปัญญา เสน่ห์ ค่าปรุงโอสถ และมีโอกาสได้สมุนไพร',
      statEffects: { wisdom: 0.75, charm: 0.3, luck: 0.15 },
      healthDelta: 1,
      silverDelta: 5,
      fameDelta: 1,
    };
  }
  if (originId === 'imperial_royal') {
    return {
      name: 'ฝึกมารยาทราชสำนักและถวายงาน',
      shortName: 'ถวายงานในวัง',
      description: 'เรียนรู้ธรรมเนียมขัตติยะและช่วยงานในวังหลวง เพิ่มเสน่ห์ ปัญญา และโอกาสได้แรงสนับสนุนขุนนาง',
      statEffects: { charm: 0.65, wisdom: 0.55, mind: 0.25 },
      healthDelta: 0,
      silverDelta: 10,
      fameDelta: 2,
    };
  }
  return {
    name: 'ต้อนกระบือทำนาช่วยครอบครัว',
    shortName: 'ทำนาช่วยบ้าน',
    description: 'จูงกระบือลงท้องนาและช่วยงานบ้าน เพิ่มกายา อดทน และได้รับเบี้ยเลี้ยงประทังชีพ',
    statEffects: { body: 0.8, mind: 0.2 },
    healthDelta: 1,
    silverDelta: 4,
    fameDelta: 0,
  };
}

export const LOCATIONS: LocationInfo[] = [
  {
    id: 'village',
    name: 'หมู่บ้านเมฆาอรุณ',
    regionTag: 'ชายแดนสงบ',
    description: 'หมู่บ้านกลางทุ่งนาและเนินเขาอันเงียบสงบ เหมาะสำหรับเริ่มต้นรากฐานชีวิต',
    minRealmIndex: 0,
    qiMultiplier: 1.0,
    dangerLevel: 'ปลอดภัย',
    specialties: ['เริ่มต้นชีวิต', 'ตำลึงจากการช่วยเหลือชาวบ้าน', 'เหตุการณ์อบอุ่น'],
    canvasTheme: 'village',
  },
  {
    id: 'bamboo_academy',
    name: 'สำนักศึกษาไผ่เขียว',
    regionTag: 'ศาลาบัณฑิตเชิงเขา',
    description: 'สำนักศึกษาเก่าแก่กลางป่าไผ่เขียวชอุ่ม ศูนย์รวมบัณฑิตและตำราเตรียมสอบขุนนาง',
    minRealmIndex: 0,
    qiMultiplier: 1.1,
    dangerLevel: 'ปลอดภัย',
    specialties: ['โบนัสคะแนนสอบขุนนาง', 'เพิ่มปัญญาไวขึ้น', 'อภิปรายตำราราชสำนัก'],
    canvasTheme: 'academy',
  },
  {
    id: 'moon_sect',
    name: 'สำนักกระบี่จันทรา',
    regionTag: 'ยอดเขาหมอกเงิน',
    description: 'สำนักกระบี่อันดับหนึ่งแห่งทวีปดาราคราม ปราณกระบี่เข้มข้นและมีศิษย์มากฝีมือ',
    minRealmIndex: 0,
    qiMultiplier: 1.35,
    dangerLevel: 'ปลอดภัย',
    specialties: ['โบนัสปราณ +35%', 'ฝึกเพลงกระบี่ไวขึ้น', 'ประลองศิษย์ร่วมสำนัก'],
    canvasTheme: 'sect',
  },
  {
    id: 'alchemy_valley',
    name: 'หุบเขาโอสถหมื่นบุปผา',
    regionTag: 'หุบเขามรกต',
    description: 'หุบเขาที่อบอวลด้วยกลิ่นสมุนไพรและน้ำตกหยก ศูนย์รวมยอดนักปรุงโอสถ',
    minRealmIndex: 3,
    qiMultiplier: 1.4,
    dangerLevel: 'ปลอดภัย',
    specialties: ['โบนัสปราณ +40%', 'ปรุงโอสถสำเร็จสูง', 'พบสมุนไพรหายาก'],
    canvasTheme: 'valley',
  },
  {
    id: 'golden_capital',
    name: 'เมืองหลวงดาราทอง',
    regionTag: 'ราชธานีศูนย์กลางแผ่นดิน',
    description: 'มหานครแห่งพระราชวัง หอสอบขุนนางชั้นสูง หอประมูลสมบัติ และข่าวสารทั่วหล้า',
    minRealmIndex: 6,
    qiMultiplier: 1.25,
    dangerLevel: 'ระวังภัย',
    specialties: ['สนามสอบจวี่เหริน/จิ้นซื่อ', 'หอประมูลสมบัติ', 'รายได้ตำลึงสูง'],
    canvasTheme: 'capital',
  },
  {
    id: 'royal_bedchamber',
    name: 'ตำหนักบรรทมองค์ชายองค์หญิง',
    regionTag: 'เขตพระราชฐานชั้นใน',
    description:
      'ห้องบรรทมส่วนพระองค์ภายในพระราชวังหลวงดาราทอง ตกแต่งด้วยเสาไม้แดง โคมมังกรทอง และหน้าต่างวงเดือนชมสวนหลวง เป็นสถานที่ถือกำเนิดขององค์ชายและองค์หญิง',
    minRealmIndex: 0,
    qiMultiplier: 1.3,
    dangerLevel: 'ปลอดภัย',
    specialties: ['สถานที่กำเนิดเชื้อพระวงศ์', 'ฝึกปราณและอ่านตำราอย่างสงบ', 'ปลอดภัยจากภัยภายนอก'],
    canvasTheme: 'royal_chamber',
  },
  {
    id: 'imperial_palace',
    name: 'พระราชวังหลวงดาราทอง',
    regionTag: 'เขตพระราชฐานราชวงศ์ดาราทอง',
    description:
      'พระราชวังหลวงอันโอ่อ่าตระการตา ศูนย์กลางอำนาจขององค์จักรพรรดิ เหล่าองค์ชายองค์หญิง และขุนนางผู้ใหญ่',
    minRealmIndex: 0,
    qiMultiplier: 1.35,
    dangerLevel: 'ระวังภัย',
    specialties: ['ศึกชิงบัลลังก์ราชวงศ์', 'รวบรวมฐานขุนนาง', 'ท้องพระโรงมังกรทอง'],
    canvasTheme: 'palace',
  },
  {
    id: 'purple_forest',
    name: 'ป่าอสูรหมอกม่วง',
    regionTag: 'เขตอสูรดึกดำบรรพ์',
    description: 'ป่าลึกที่เต็มไปด้วยสัตว์อสูรและสมุนไพรอายุพันปี อันตรายแต่คุ้มค่ามหาศาล',
    minRealmIndex: 12,
    qiMultiplier: 1.75,
    dangerLevel: 'อันตรายสูง',
    specialties: ['โบนัสปราณ +75%', 'ล่าหินวิญญาณ', 'แก่นอสูรล้ำค่า'],
    canvasTheme: 'forest',
  },
  {
    id: 'crimson_abyss',
    name: 'หุบเหวโลหิตอสูร',
    regionTag: 'รอยแยกมารบรรพกาล',
    description: 'หุบเหวลึกที่เต็มไปด้วยผลึกโลหิตและปราณทมิฬเข้มข้น เหมาะแก่การฝึกวิชามารและล่าสมบัติต้องห้าม',
    minRealmIndex: 15,
    qiMultiplier: 2.05,
    dangerLevel: 'หฤโหด',
    specialties: ['โบนัสปราณ +105%', 'แท่นศิลาสายมาร', 'ผลึกโลหิตล้ำค่า'],
    canvasTheme: 'abyss',
  },
  {
    id: 'eclipse_realm',
    name: 'ดินแดนลับสุริยคราส',
    regionTag: 'มิติโบราณลอยฟ้า',
    description: 'ซากอารยธรรมเซียนโบราณที่เปิดออกเป็นครั้งคราว มีมรดกตำนานและทัณฑ์สวรรค์รออยู่',
    minRealmIndex: 27,
    qiMultiplier: 2.4,
    dangerLevel: 'หฤโหด',
    specialties: ['โบนัสปราณ +140%', 'คัมภีร์ระดับตำนาน', 'สมบัติวิเศษ'],
    canvasTheme: 'eclipse',
  },
];

export const ITEMS: GameItem[] = [
  {
    id: 'pill_qi_gathering',
    name: 'โอสถรวมปราณ',
    category: 'pill',
    rarity: 'common',
    description: 'เม็ดยาสีเขียวมรกต ช่วยรวบรวมปราณฟ้าดินเข้าสู่จุดตันเถียน (ปราณขยายตามขอบเขตพลัง)',
    priceStones: 5,
    priceSilver: 65,
    effects: { qi: 95 },
  },
  {
    id: 'pill_healing_jade',
    name: 'โอสถหยกสมานแผล',
    category: 'pill',
    rarity: 'common',
    description: 'ฟื้นฟูอาการบาดเจ็บภายในและเพิ่มพลังชีวิต (+30 สุขภาพ)',
    priceStones: 3,
    priceSilver: 45,
    effects: { health: 30 },
  },
  {
    id: 'pill_foundation_dew',
    name: 'โอสถน้ำค้างรากฐาน',
    category: 'pill',
    rarity: 'uncommon',
    description: 'ช่วยทะลวงด่านพลังขั้นถัดไป (+15% โอกาสทะลวง และเพิ่มปราณตามขอบเขต)',
    priceStones: 16,
    priceSilver: 240,
    effects: { qi: 180, breakthroughBoost: 15 },
  },
  {
    id: 'pill_golden_lotus',
    name: 'โอสถบัวทองคำพันกลีบ',
    category: 'pill',
    rarity: 'rare',
    description: 'โอสถล้ำค่าจากหุบเขาหมื่นบุปผา (+22% โอกาสทะลวง และปราณเข้มข้นขยายตามขอบเขต)',
    priceStones: 65,
    priceSilver: 950,
    effects: { qi: 650, breakthroughBoost: 22, health: 25 },
  },
  {
    id: 'pill_longevity_peach',
    name: 'ผลท้อเมฆาอายุยืน',
    category: 'pill',
    rarity: 'legendary',
    description: 'ผลไม้วิเศษจากดินแดนลับ เพิ่มอายุขัย +30 ปี และเพิ่มพลังกาย/จิตใจ',
    priceStones: 120,
    priceSilver: 2000,
    effects: { lifespan: 30, health: 40, stats: { body: 5, mind: 5 } },
  },
  {
    id: 'pill_wisdom_tea',
    name: 'ชาใบหลิวตื่นรู้',
    category: 'pill',
    rarity: 'uncommon',
    description: 'ชงดื่มยามนั่งสมาธิ เพิ่มปัญญา +4 และจิตใจ +3 อย่างถาวร',
    priceStones: 18,
    priceSilver: 260,
    effects: { stats: { wisdom: 4, mind: 3 }, qi: 80 },
  },
  {
    id: 'herb_spirit_grass',
    name: 'หญ้าวิญญาณเจ็ดแฉก',
    category: 'herb',
    rarity: 'common',
    description: 'สมุนไพรพื้นฐานของนักปรุงยา ใช้กลั่นรับปราณอ่อนๆ หรือขายได้ราคาดี',
    priceStones: 2,
    priceSilver: 35,
    effects: { qi: 40 },
  },
  {
    id: 'herb_moon_petal',
    name: 'กลีบบุปผาจันทรา',
    category: 'herb',
    rarity: 'uncommon',
    description: 'บานเฉพาะคืนเดือนเพ็ญ เติมเต็มจิตใจ +3 และปราณบริสุทธิ์',
    priceStones: 6,
    priceSilver: 110,
    effects: { qi: 110, stats: { mind: 3 } },
  },
  {
    id: 'herb_crimson_ginseng',
    name: 'โสมโลหิตห้าร้อยปี',
    category: 'herb',
    rarity: 'rare',
    description: 'สมุนไพรหายากจากป่าอสูร เพิ่มกายา +6 สุขภาพสูงสุด +10 และฟื้นฟูเต็มที่',
    priceStones: 28,
    priceSilver: 440,
    effects: { health: 60, maxHealth: 10, stats: { body: 6 } },
  },
  {
    id: 'weapon_iron_sword',
    name: 'กระบี่เหล็กกล้าจันทรา',
    category: 'weapon',
    rarity: 'common',
    description: 'กระบี่มาตรฐานของศิษย์สายนอก สำนักกระบี่จันทรา (สวมใส่เพื่อเพิ่มกายา +6)',
    priceStones: 10,
    priceSilver: 160,
    effects: { stats: { body: 6, mind: 2 } },
  },
  {
    id: 'weapon_jade_flute',
    name: 'ขลุ่ยหยกสะท้อนเมฆ',
    category: 'weapon',
    rarity: 'uncommon',
    description: 'อาวุธวิเศษสายเสียง เพิ่มเสน่ห์ +8 และจิตใจ +6 เมื่อพกพา',
    priceStones: 28,
    priceSilver: 420,
    effects: { stats: { charm: 8, mind: 6 } },
  },
  {
    id: 'weapon_starlight_blade',
    name: 'กระบี่ประกายดาราคราม',
    category: 'weapon',
    rarity: 'rare',
    description: 'ตีจากเหล็กอุกกาบาต สะท้อนแสงดาว เพิ่มกายา +16 ปัญญา +8',
    priceStones: 75,
    priceSilver: 1100,
    effects: { stats: { body: 16, wisdom: 8 } },
  },
  {
    id: 'weapon_eclipse_halberd',
    name: 'ทวนสุริยคราสโบราณ',
    category: 'weapon',
    rarity: 'legendary',
    description: 'ศัสตราวุธระดับตำนาน แผ่อำนาจสยบอสูร เพิ่มกายา +28 จิตใจ +15 โชค +10',
    priceStones: 220,
    priceSilver: 3500,
    effects: { stats: { body: 28, mind: 15, luck: 10 } },
  },
  {
    id: 'treasure_beast_core',
    name: 'แก่นอสูรระดับกลาง',
    category: 'treasure',
    rarity: 'uncommon',
    description: 'แก่นพลังจากสัตว์อสูร ดูดซับเพื่อเพิ่มปราณตามขอบเขต หรือนำไปหลอมโอสถ/ศาสตรา',
    priceStones: 14,
    priceSilver: 230,
    effects: { qi: 260 },
  },
  {
    id: 'treasure_fortune_coin',
    name: 'เหรียญหยกพยากรณ์',
    category: 'treasure',
    rarity: 'rare',
    description: 'เครื่องรางโบราณ เพิ่มโชคลาภ +8 และปราณเมื่อใช้งาน',
    priceStones: 45,
    priceSilver: 680,
    effects: { qi: 120, stats: { luck: 8 } },
  },
  {
    id: 'manual_sealed_cultivation',
    name: 'หนังสือวิชารวมปราณ · ระดับปฐพี',
    category: 'manual',
    rarity: 'uncommon',
    description:
      'หนังสือวิชารวมปราณพื้นฐานระดับปฐพี ใช้เปิดเส้นชีพจรปราณและสุ่มธาตุวิชาสำหรับผู้มีรากปราณ',
    priceStones: 28,
    priceSilver: 380,
    effects: { unsealMysteryManual: true, manualTier: 'earth' },
  },
  {
    id: 'manual_gathering_sky',
    name: 'หนังสือวิชารวมปราณ · ระดับฟ้า',
    category: 'manual',
    rarity: 'rare',
    description:
      'ตำราวิชารวมปราณระดับฟ้าของสำนักใหญ่ เพิ่มความเร็วดูดซับปราณถึงขั้นก่อวิญญาณแรกกำเนิด',
    priceStones: 75,
    priceSilver: 1150,
    effects: { unsealMysteryManual: true, manualTier: 'sky', stats: { mind: 1 } },
  },
  {
    id: 'manual_gathering_heaven',
    name: 'หนังสือวิชารวมปราณ · ระดับสวรรค์',
    category: 'manual',
    rarity: 'rare',
    description:
      'คัมภีร์วิชารวมปราณระดับสวรรค์ เสริมฐานปราณจนถึงจุดสูงสุดของก้าวที่ 1',
    priceStones: 165,
    priceSilver: 2600,
    effects: { unsealMysteryManual: true, manualTier: 'heaven', stats: { mind: 2, wisdom: 1 } },
  },
  {
    id: 'manual_sealed_ancient',
    name: 'ศิลาวิชารวมปราณ · ระดับเซียน',
    category: 'manual',
    rarity: 'legendary',
    description:
      'ตำราวิชารวมปราณระดับเซียนจากโบราณสถาน รองรับการฝ่าด่านหยินมายาและหยางแท้จริง',
    priceStones: 340,
    priceSilver: 5200,
    effects: { unsealMysteryManual: true, manualTier: 'immortal', stats: { mind: 3, wisdom: 2 } },
  },
  {
    id: 'manual_gathering_law',
    name: 'คัมภีร์วิชารวมปราณ · ระดับกฎเกณฑ์',
    category: 'manual',
    rarity: 'legendary',
    description:
      'สุดยอดตำราวิชารวมปราณระดับกฎเกณฑ์ บันทึกเศษเสี้ยวแห่งกฎฟ้าดิน ช่วยให้เข้าใจมรรคาได้ดียิ่งขึ้น',
    priceStones: 780,
    priceSilver: 12000,
    effects: { unsealMysteryManual: true, manualTier: 'law', stats: { mind: 4, wisdom: 4 } },
  },
  {
    id: 'manual_conceal_qi',
    name: 'ม้วนวิชาซ่อนปราณไร้ร่องรอย',
    category: 'manual',
    rarity: 'uncommon',
    description: 'เทคนิคเฉพาะทางช่วงก้าวที่ 1 ช่วยซ่อนระดับพลังและควบคุมปราณให้เสถียรยิ่งขึ้น',
    priceStones: 32,
    priceSilver: 480,
    effects: { unlockTechniqueId: 'tech_conceal_qi' },
  },
  {
    id: 'manual_fate_reading',
    name: 'คัมภีร์เนตรหยั่งชะตาดารา',
    category: 'manual',
    rarity: 'rare',
    description: 'วิชาพยากรณ์ดวงชะตาฟ้าดิน เมื่อศึกษาแล้วจะมองเห็นอายุขัยที่แท้จริงของตนเอง',
    priceStones: 45,
    priceSilver: 650,
    effects: { revealLifespan: true, stats: { wisdom: 3, mind: 2 } },
  },
  {
    id: 'manual_moon_sword',
    name: 'คัมภีร์กระบี่เจ็ดดารา',
    category: 'manual',
    rarity: 'rare',
    description: 'เรียนรู้เคล็ดวิชา "เพลงกระบี่เจ็ดดารา" ของสำนักกระบี่จันทรา',
    priceStones: 55,
    priceSilver: 850,
    effects: { unlockTechniqueId: 'tech_seven_stars_sword' },
  },
  {
    id: 'manual_lotus_alchemy',
    name: 'ตำราหลอมโอสถบัวมรกต',
    category: 'manual',
    rarity: 'rare',
    description: 'เรียนรู้เคล็ดวิชา "เพลิงบัวมรกต" (ธาตุไฟ) เพิ่มประสิทธิภาพการฝึกปราณและปัญญา',
    priceStones: 50,
    priceSilver: 800,
    effects: { unlockTechniqueId: 'tech_emerald_lotus_art' },
  },
  {
    id: 'manual_eclipse_sky',
    name: 'คัมภีร์โคจรสุริยคราส',
    category: 'manual',
    rarity: 'legendary',
    description: 'สุดยอดวิชาโบราณที่สาบสูญ ปลดล็อก "วิถีโคจรสุริยคราส"',
    priceStones: 180,
    priceSilver: 2800,
    effects: { unlockTechniqueId: 'tech_eclipse_orbit' },
  },
  // Spirit Ores for Artifact Forging
  {
    id: 'ore_azure_iron',
    name: 'เหล็กครามพันปี',
    category: 'ore',
    rarity: 'common',
    description: 'แร่เหล็กสีครามเข้ม ทนทานต่อเพลิงหลอม ใช้ตีศาสตราวิเศษ',
    priceStones: 3,
    priceSilver: 50,
  },
  {
    id: 'ore_star_silver',
    name: 'เงินดาราบริสุทธิ์',
    category: 'ore',
    rarity: 'uncommon',
    description: 'โลหะส่องประกายแสงดาว เพิ่มความเฉียบคมและปราณให้ศาสตราวุธ',
    priceStones: 11,
    priceSilver: 180,
  },
  {
    id: 'ore_phoenix_ember',
    name: 'ศิลาเพลิงหงสา',
    category: 'ore',
    rarity: 'rare',
    description: 'ผลึกแร่ร้อนแรงจากปล่องภูเขาไฟโบราณ วัตถุดิบชั้นยอดสำหรับศาสตราระดับสูง',
    priceStones: 35,
    priceSilver: 520,
  },
  // Craftable Special Pills & Weapons
  {
    id: 'pill_vitality_elixir',
    name: 'โอสถมรกตคืนชีพ',
    category: 'pill',
    rarity: 'uncommon',
    description: 'ยาเม็ดสีเขียวหยก ฟื้นฟูสุขภาพอย่างฉับพลัน (+55 สุขภาพ และเพิ่มปราณตามขอบเขต)',
    priceStones: 13,
    priceSilver: 200,
    effects: { health: 55, qi: 140 },
  },
  {
    id: 'pill_star_breakthrough',
    name: 'โอสถทะลวงดารา',
    category: 'pill',
    rarity: 'rare',
    description: 'โอสถกลั่นบริสุทธิ์เพื่อการทะลวงขั้นพลัง (+28% โอกาสทะลวง และเพิ่มปราณตามขอบเขต)',
    priceStones: 55,
    priceSilver: 850,
    effects: { qi: 420, breakthroughBoost: 28 },
  },
  {
    id: 'weapon_crimson_saber',
    name: 'ดาบศิลาเพลิง',
    category: 'weapon',
    rarity: 'uncommon',
    description: 'ดาบหลอมจากเหล็กครามและแก่นอสูร สวมใส่เพิ่มกายา +11 จิตใจ +4',
    priceStones: 26,
    priceSilver: 400,
    effects: { stats: { body: 11, mind: 4 } },
  },
  {
    id: 'weapon_azure_lotus_sword',
    name: 'กระบี่บัวครามดารา',
    category: 'weapon',
    rarity: 'rare',
    description: 'กระบี่วิเศษสลักลายดอกบัว สวมใส่เพิ่มกายา +18 ปัญญา +10 จิตใจ +8',
    priceStones: 85,
    priceSilver: 1300,
    effects: { stats: { body: 18, wisdom: 10, mind: 8 } },
  },
  {
    id: 'weapon_celestial_jade_sword',
    name: 'กระบี่หยกสวรรค์เก้าชั้นฟ้า',
    category: 'weapon',
    rarity: 'legendary',
    description: 'สุดยอดศัสตราแห่งทวีปดาราคราม สวมใส่เพิ่มกายา +30 ปัญญา +16 จิตใจ +16 โชค +12',
    priceStones: 240,
    priceSilver: 3800,
    effects: { stats: { body: 30, wisdom: 16, mind: 16, luck: 12 } },
  },
  // Expanded Pills, Herbs, Ores, Weapons, Merchant Relics & Demonic Artifacts
  {
    id: 'pill_clear_mind_dew',
    name: 'โอสถน้ำค้างกระจ่างจิต',
    category: 'pill',
    rarity: 'uncommon',
    description: 'กลั่นจากน้ำค้างยอดเขาหิมะ ชำระจิตใจให้แจ่มใส (+5 จิตใจ, +3 ปัญญา และเติมปราณตามขอบเขต)',
    priceStones: 20,
    priceSilver: 320,
    effects: { qi: 180, stats: { mind: 5, wisdom: 3 } },
  },
  {
    id: 'pill_blood_lotus_demonic',
    name: 'โอสถบัวโลหิตมาร',
    category: 'pill',
    rarity: 'rare',
    description: 'โอสถต้องห้ามสายมาร อัดแน่นด้วยปราณโลหิตรุนแรง (+16% โอกาสทะลวง, +5 กายา และปราณเข้มข้น)',
    priceStones: 68,
    priceSilver: 1050,
    effects: { qi: 650, stats: { body: 5, mind: 3 }, breakthroughBoost: 16 },
  },
  {
    id: 'pill_dragon_marrow',
    name: 'โอสถไขกระดูกมังกรบรรพกาล',
    category: 'pill',
    rarity: 'legendary',
    description: 'โอสถล้ำค่าประจำหอประมูล หล่อหลอมกระดูกและชีพจร (+15 สุขภาพสูงสุด, +80 ฟื้นฟู, +8 กายา, +24% โอกาสทะลวง)',
    priceStones: 160,
    priceSilver: 2600,
    effects: { qi: 1200, health: 80, maxHealth: 15, stats: { body: 8, mind: 6 }, breakthroughBoost: 24 },
  },
  {
    id: 'herb_frost_orchid',
    name: 'กล้วยไม้เหมันต์พันปี',
    category: 'herb',
    rarity: 'rare',
    description: 'บุปผาน้ำแข็งที่เบ่งบานกลางถ้ำเหมันต์ เพิ่มจิตใจ +4 ปัญญา +4 และเป็นวัตถุดิบหลอมโอสถชั้นสูง',
    priceStones: 20,
    priceSilver: 320,
    effects: { qi: 220, stats: { mind: 4, wisdom: 4 } },
  },
  {
    id: 'herb_soul_lotus_seed',
    name: 'เมล็ดบัววิญญาณนิรันดร์',
    category: 'herb',
    rarity: 'legendary',
    description: 'เมล็ดบัวเซียนจากสระโบราณ ต่ออายุขัย +12 ปี เพิ่มจิตใจ +6 และเติมปราณมหาศาล',
    priceStones: 110,
    priceSilver: 1850,
    effects: { qi: 450, lifespan: 12, stats: { mind: 6, wisdom: 4 } },
  },
  {
    id: 'ore_void_obsidian',
    name: 'ศิลานิลสุญญากาศ',
    category: 'ore',
    rarity: 'rare',
    description: 'หินแร่สีนิลดูดซับปราณมารและสายฟ้า วัตถุดิบสำคัญในการหลอมศาสตราเงามารและศาสตราชั้นสูง',
    priceStones: 30,
    priceSilver: 480,
  },
  {
    id: 'ore_celestial_gold',
    name: 'ทองคำดาราบริสุทธิ์',
    category: 'ore',
    rarity: 'legendary',
    description: 'แร่ทองคำศักดิ์สิทธิ์ที่ร่วงหล่นจากฟากฟ้า เป็นที่หมายปองของช่างหลอมและหอประมูลทั่วทวีป',
    priceStones: 88,
    priceSilver: 1480,
  },
  {
    id: 'weapon_merchant_abacus',
    name: 'ลูกคิดหยกทองคำพันชั่ง',
    category: 'weapon',
    rarity: 'uncommon',
    description: 'ศัสตราคู่กายยอดพ่อค้า ดีดเม็ดหยกปลุกพลังและคำนวณเล่ห์เหลี่ยม (สวมใส่เพิ่มเสน่ห์ +10 ปัญญา +8 โชค +5)',
    priceStones: 32,
    priceSilver: 460,
    effects: { stats: { charm: 10, wisdom: 8, luck: 5 } },
  },
  {
    id: 'weapon_shadow_demonic_blade',
    name: 'กระบี่เงามารโลหิต',
    category: 'weapon',
    rarity: 'rare',
    description: 'ศัสตราสายมารหลอมจากศิลานิลและแก่นอสูร แผ่จิตสังหารเย็นยะเยือก (สวมใส่เพิ่มกายา +20 จิตใจ +12 โชค +6)',
    priceStones: 95,
    priceSilver: 1500,
    effects: { stats: { body: 20, mind: 12, luck: 6 } },
  },
  {
    id: 'weapon_phoenix_fan',
    name: 'พัดขนนกหงสาเพลิง',
    category: 'weapon',
    rarity: 'rare',
    description: 'พัดวิเศษประดับขนหงสาแดง พัดครั้งเดียวเรียกสายลมอัคคี (สวมใส่เพิ่มปัญญา +14 เสน่ห์ +14 จิตใจ +8)',
    priceStones: 90,
    priceSilver: 1420,
    effects: { stats: { wisdom: 14, charm: 14, mind: 8 } },
  },
  {
    id: 'treasure_merchant_seal',
    name: 'ตราประทับหอการค้าดาราทอง',
    category: 'treasure',
    rarity: 'rare',
    description: 'ตราหยกประจำสมาคมการค้าใหญ่ ใช้เสริมบารมีทางการค้า เพิ่มเสน่ห์ +8 ปัญญา +6 โชคลาภ +6',
    priceStones: 52,
    priceSilver: 780,
    effects: { stats: { charm: 8, wisdom: 6, luck: 6 } },
  },
  {
    id: 'treasure_spirit_pearl',
    name: 'ไข่มุกวิญญาณทะเลบูรพา',
    category: 'treasure',
    rarity: 'rare',
    description: 'ไข่มุกเรืองแสงจากก้นมหาสมุทร ดูดซับเพื่อฟื้นฟูสุขภาพ +45 เติมปราณเข้มข้น และเพิ่มโชค +5',
    priceStones: 58,
    priceSilver: 880,
    effects: { qi: 500, health: 45, stats: { luck: 5, mind: 3 } },
  },
  {
    id: 'treasure_demonic_talisman',
    name: 'ยันต์โลหิตมารโบราณ',
    category: 'treasure',
    rarity: 'rare',
    description: 'ยันต์ศิลากักเก็บไอมารบรรพกาล ปลดปล่อยพลังเพื่อเสริมกายา +6 จิตใจ +6 และปราณจำนวนมาก',
    priceStones: 54,
    priceSilver: 820,
    effects: { qi: 420, stats: { body: 6, mind: 6 } },
  },
  {
    id: 'manual_merchant_ledger',
    name: 'คัมภีร์บัญชีทองคำเก้าแคว้น',
    category: 'manual',
    rarity: 'rare',
    description: 'ตำราลับว่าด้วยกลยุทธ์การค้าและการประเมินสมบัติ ศึกษาแล้วเพิ่มปัญญา +6 เสน่ห์ +6 โชคลาภ +5 ถาวร',
    priceStones: 60,
    priceSilver: 920,
    effects: { stats: { wisdom: 6, charm: 6, luck: 5 } },
  },
  {
    id: 'item_crimson_dragon_egg',
    name: 'ไข่ศิลามังกรเพลิงโลหิต',
    category: 'treasure',
    rarity: 'legendary',
    description:
      'ไข่ศิลาโบราณลายเกล็ดสีแดงชาดแผ่ไอเพลิงอบอุ่น กดใช้งานหรือฟักที่แท็บ «ผู้คน → สัตว์เลี้ยงวิญญาณ» เพื่อปลดล็อก "มังกรเพลิงแดงเกล็ดทอง" (ขี่เหาะเร็วขึ้น +50%, เสริมกายา+จิตใจ, เร่งปราณ +18%, ลดบาดเจ็บ -25%)',
    priceStones: 240,
    priceSilver: 2600,
    effects: { unlockSpiritPetId: 'pet_crimson_dragon' },
  },
  {
    id: 'item_golden_dragon_seal',
    name: 'ตราอัญเชิญมังกรทองจักรพรรดิ',
    category: 'treasure',
    rarity: 'legendary',
    description:
      'ตราหยกทองคำสลักลายมังกรเก้าฟ้าแห่งจักรพรรดิ กดใช้งานหรือทำพิธีที่แท็บ «ผู้คน → สัตว์เลี้ยงวิญญาณ» เพื่อปลดล็อก "มังกรทองจักรพรรดิ" (ขี่เหาะเร็วขึ้น +65%, เสริมเสน่ห์+ปัญญา+โชค, รายได้ตำลึง +25%, โอกาสทะลวงขั้น +12%)',
    priceStones: 360,
    priceSilver: 3800,
    effects: { unlockSpiritPetId: 'pet_golden_dragon' },
  },
  {
    id: 'item_phoenix_nirvana_egg',
    name: 'ไข่นิพพานหงส์เพลิงอมตะ',
    category: 'treasure',
    rarity: 'legendary',
    description:
      'ไข่เปลวไฟสีชาดทองที่ถือกำเนิดจากเถ้าถ่านนิพพาน กดใช้งานหรือฟักที่แท็บ «ผู้คน → สัตว์เลี้ยงวิญญาณ» เพื่อปลดล็อก "หงส์เพลิงฟีนิกซ์อมตะ" (ขี่เหาะเร็วขึ้น +55%, ฟื้นสุขภาพทุกเดือน, ปรุงโอสถ +18%, ยืดอายุขัย +20 ปี, คืนชีพจากความตาย!)',
    priceStones: 300,
    priceSilver: 3200,
    effects: { unlockSpiritPetId: 'pet_vermilion_phoenix' },
  },
];

export const CRAFTING_RECIPES: CraftingRecipe[] = [
  // Alchemy Recipes (Balanced so crafting saves ~25-35% stones vs direct shop purchase)
  {
    id: 'recipe_pill_qi',
    profession: 'alchemy',
    name: 'โอสถรวมปราณ',
    resultItemId: 'pill_qi_gathering',
    ingredients: [{ itemId: 'herb_spirit_grass', quantity: 2 }],
    stonesCost: 0,
    minProfLevel: 1,
    baseSuccessRate: 86,
    expGain: 25,
    description: 'สกัดหญ้าวิญญาณเจ็ดแฉกเป็นเม็ดยาเพิ่มปราณ (ต้นทุนต่ำกว่าซื้อจากหอสมบัติ)',
  },
  {
    id: 'recipe_pill_vitality',
    profession: 'alchemy',
    name: 'โอสถมรกตคืนชีพ',
    resultItemId: 'pill_vitality_elixir',
    ingredients: [
      { itemId: 'herb_spirit_grass', quantity: 1 },
      { itemId: 'herb_moon_petal', quantity: 1 },
    ],
    stonesCost: 1,
    minProfLevel: 1,
    baseSuccessRate: 80,
    expGain: 35,
    description: 'หลอมสมุนไพรคู่สมดุล ฟื้นฟูสุขภาพ +55 และเติมปราณตามขอบเขต',
  },
  {
    id: 'recipe_pill_clear_mind',
    profession: 'alchemy',
    name: 'โอสถน้ำค้างกระจ่างจิต',
    resultItemId: 'pill_clear_mind_dew',
    ingredients: [{ itemId: 'herb_moon_petal', quantity: 2 }],
    stonesCost: 2,
    minProfLevel: 2,
    baseSuccessRate: 76,
    expGain: 45,
    description: 'กลั่นกลีบบุปผาจันทราคู่เป็นน้ำค้างใส (+5 จิตใจ, +3 ปัญญา และเติมปราณ)',
  },
  {
    id: 'recipe_pill_foundation',
    profession: 'alchemy',
    name: 'โอสถน้ำค้างรากฐาน',
    resultItemId: 'pill_foundation_dew',
    ingredients: [
      { itemId: 'herb_moon_petal', quantity: 1 },
      { itemId: 'herb_spirit_grass', quantity: 2 },
    ],
    stonesCost: 1,
    minProfLevel: 2,
    baseSuccessRate: 72,
    expGain: 50,
    description: 'โอสถเสริมความมั่นคงของชีพจร เพิ่มโอกาสทะลวงขั้น +15%',
  },
  {
    id: 'recipe_pill_star_bt',
    profession: 'alchemy',
    name: 'โอสถทะลวงดารา',
    resultItemId: 'pill_star_breakthrough',
    ingredients: [
      { itemId: 'herb_crimson_ginseng', quantity: 1 },
      { itemId: 'herb_moon_petal', quantity: 1 },
    ],
    stonesCost: 4,
    minProfLevel: 3,
    baseSuccessRate: 64,
    expGain: 75,
    description: 'โอสถชั้นสูงช่วยทะลวงด่านสำคัญ เพิ่มโอกาสทะลวง +28% และเติมปราณเข้มข้น',
  },
  {
    id: 'recipe_pill_blood_lotus_demonic',
    profession: 'alchemy',
    name: 'โอสถบัวโลหิตมาร',
    resultItemId: 'pill_blood_lotus_demonic',
    ingredients: [
      { itemId: 'herb_crimson_ginseng', quantity: 1 },
      { itemId: 'herb_frost_orchid', quantity: 1 },
    ],
    stonesCost: 3,
    minProfLevel: 3,
    baseSuccessRate: 62,
    expGain: 85,
    description: 'หลอมโสมโลหิตคู่กล้วยไม้เหมันต์ เป็นโอสถมารพลังรุนแรง (+16% ทะลวง และปราณเข้มข้น)',
  },
  {
    id: 'recipe_pill_golden_lotus',
    profession: 'alchemy',
    name: 'โอสถบัวทองคำพันกลีบ',
    resultItemId: 'pill_golden_lotus',
    ingredients: [
      { itemId: 'herb_crimson_ginseng', quantity: 1 },
      { itemId: 'treasure_beast_core', quantity: 1 },
    ],
    stonesCost: 5,
    minProfLevel: 4,
    baseSuccessRate: 58,
    expGain: 100,
    description: 'ตำรับโอสถล้ำค่า ผสานแก่นอสูรเพิ่มปราณมหาศาลและ +22% โอกาสทะลวง',
  },
  // Forging Recipes (Balanced so crafting saves vs buying, while selling never yields arbitrage profit)
  {
    id: 'recipe_weapon_iron',
    profession: 'forging',
    name: 'กระบี่เหล็กกล้าจันทรา',
    resultItemId: 'weapon_iron_sword',
    ingredients: [{ itemId: 'ore_azure_iron', quantity: 2 }],
    stonesCost: 2,
    minProfLevel: 1,
    baseSuccessRate: 85,
    expGain: 28,
    description: 'ตีเหล็กครามพันปีเป็นกระบี่มาตรฐาน (+6 กายา, +2 จิตใจ)',
  },
  {
    id: 'recipe_weapon_crimson',
    profession: 'forging',
    name: 'ดาบศิลาเพลิง',
    resultItemId: 'weapon_crimson_saber',
    ingredients: [
      { itemId: 'ore_azure_iron', quantity: 2 },
      { itemId: 'treasure_beast_core', quantity: 1 },
    ],
    stonesCost: 3,
    minProfLevel: 1,
    baseSuccessRate: 76,
    expGain: 42,
    description: 'ผสานเหล็กครามกับแก่นอสูร ตีเป็นดาบพลังอสูร (+11 กายา, +4 จิตใจ)',
  },
  {
    id: 'recipe_weapon_jade_flute',
    profession: 'forging',
    name: 'ขลุ่ยหยกสะท้อนเมฆ',
    resultItemId: 'weapon_jade_flute',
    ingredients: [
      { itemId: 'ore_star_silver', quantity: 2 },
      { itemId: 'herb_moon_petal', quantity: 1 },
    ],
    stonesCost: 2,
    minProfLevel: 2,
    baseSuccessRate: 72,
    expGain: 55,
    description: 'หล่อเงินดาราคู่บุปผาจันทรา เป็นอาวุธเสียงวิเศษ (+8 เสน่ห์, +6 จิตใจ)',
  },
  {
    id: 'recipe_weapon_azure_lotus',
    profession: 'forging',
    name: 'กระบี่บัวครามดารา',
    resultItemId: 'weapon_azure_lotus_sword',
    ingredients: [
      { itemId: 'ore_star_silver', quantity: 2 },
      { itemId: 'ore_azure_iron', quantity: 1 },
    ],
    stonesCost: 32,
    minProfLevel: 3,
    baseSuccessRate: 64,
    expGain: 80,
    description: 'กระบี่ชั้นสูงส่องแสงดารา (+18 กายา, +10 ปัญญา, +8 จิตใจ)',
  },
  {
    id: 'recipe_weapon_shadow_demonic',
    profession: 'forging',
    name: 'กระบี่เงามารโลหิต',
    resultItemId: 'weapon_shadow_demonic_blade',
    ingredients: [
      { itemId: 'ore_void_obsidian', quantity: 2 },
      { itemId: 'treasure_beast_core', quantity: 1 },
    ],
    stonesCost: 6,
    minProfLevel: 3,
    baseSuccessRate: 60,
    expGain: 90,
    description: 'หลอมศิลานิลสุญญากาศคู่แก่นอสูร เป็นศัสตราสายมาร (+20 กายา, +12 จิตใจ, +6 โชค)',
  },
  {
    id: 'recipe_weapon_celestial',
    profession: 'forging',
    name: 'กระบี่หยกสวรรค์เก้าชั้นฟ้า',
    resultItemId: 'weapon_celestial_jade_sword',
    ingredients: [
      { itemId: 'ore_phoenix_ember', quantity: 2 },
      { itemId: 'ore_star_silver', quantity: 1 },
    ],
    stonesCost: 86,
    minProfLevel: 4,
    baseSuccessRate: 55,
    expGain: 120,
    description: 'สุดยอดศัสตราตำนาน (+30 กายา, +16 ปัญญา, +16 จิตใจ, +12 โชค)',
  },
];

export function getProfessionRankTitle(profession: ProfessionType, level: number): string {
  const prefix = profession === 'alchemy' ? 'นักปรุงโอสถ' : 'ช่างหลอมศาสตรา';
  const ranks = ['ฝึกหัด', 'ชำนาญการ', 'ผู้เชี่ยวชาญ', 'ปรมาจารย์', 'บรมครูแห่งยุค'];
  const idx = Math.max(0, Math.min(ranks.length - 1, level - 1));
  return `${prefix}${ranks[idx]}`;
}

export function getProfessionReqExp(level: number): number {
  return level * 80;
}

export const TECHNIQUES: Technique[] = [
  {
    id: 'tech_morning_breath',
    name: 'เคล็ดลมหายใจเมฆาอรุณ',
    category: 'ปราณ',
    rarity: 'common',
    description: 'วิชาเดินปราณพื้นฐาน ช่วยปรับสมดุลชีพจรและเพิ่มอัตราการดูดซับปราณ',
    qiBonusPct: 12,
    combatPower: 15,
    statPerLevel: { mind: 2, body: 1 },
    maxLevel: 5,
  },
  {
    id: 'tech_moon_slash',
    name: 'เพลงกระบี่เสี้ยวจันทร์',
    category: 'กระบี่',
    rarity: 'uncommon',
    description: 'ท่วงท่ากระบี่พริ้วไหวดุจแสงจันทร์เหนือผิวน้ำ เพิ่มพลังกายและจิตใจ',
    qiBonusPct: 18,
    combatPower: 35,
    statPerLevel: { body: 3, mind: 2 },
    maxLevel: 6,
  },
  {
    id: 'tech_stone_skin',
    name: 'กายาศิลาคราม',
    category: 'กายา',
    rarity: 'uncommon',
    description: 'หล่อหลอมกระดูกและกล้ามเนื้อให้แกร่งดุจหินผา ลดอันตรายจากการล่าอสูร',
    qiBonusPct: 14,
    combatPower: 30,
    statPerLevel: { body: 4, mind: 1 },
    maxLevel: 6,
  },
  {
    id: 'tech_seven_stars_sword',
    name: 'เพลงกระบี่เจ็ดดารา',
    category: 'กระบี่',
    rarity: 'rare',
    description: 'เคล็ดวิชาขั้นสูงของสำนักกระบี่จันทรา ปล่อยปราณกระบี่เจ็ดสายพร้อมกัน',
    qiBonusPct: 28,
    combatPower: 75,
    statPerLevel: { body: 4, wisdom: 2, mind: 3 },
    maxLevel: 8,
  },
  {
    id: 'tech_emerald_lotus_art',
    name: 'เพลิงบัวมรกต',
    category: 'โอสถ',
    element: 'fire',
    rarity: 'rare',
    description: 'กลั่นปราณบริสุทธิ์ดุจเปลวไฟปรุงยา (ธาตุไฟ) เพิ่มปัญญาและการฟื้นฟูมหาศาล',
    qiBonusPct: 32,
    combatPower: 55,
    statPerLevel: { wisdom: 5, mind: 3 },
    maxLevel: 8,
  },
  {
    id: 'tech_element_wood',
    name: 'เคล็ดพฤกษายืนยง (ธาตุไม้)',
    category: 'ปราณ',
    element: 'wood',
    rarity: 'uncommon',
    description: 'วิชาเดินปราณสายธาตุไม้ ฟื้นฟูชีพจรและดูดซับปราณจากธรรมชาติอย่างต่อเนื่อง',
    qiBonusPct: 22,
    combatPower: 38,
    statPerLevel: { mind: 3, body: 2 },
    maxLevel: 7,
  },
  {
    id: 'tech_element_fire',
    name: 'เคล็ดอัคคีผลาญฟ้า (ธาตุไฟ)',
    category: 'ปราณ',
    element: 'fire',
    rarity: 'uncommon',
    description: 'วิชาปราณธาตุไฟอันร้อนแรง เร่งพลังโจมตีและดูดซับปราณ (หากใช้ร่วมวิชามารจะถูกฝ่ายธรรมะตามล่าหนัก)',
    qiBonusPct: 26,
    combatPower: 48,
    statPerLevel: { body: 3, mind: 3 },
    maxLevel: 7,
  },
  {
    id: 'tech_element_earth',
    name: 'เคล็ดปฐพีหนักแน่น (ธาตุดิน)',
    category: 'กายา',
    element: 'earth',
    rarity: 'uncommon',
    description: 'วิชาปราณธาตุดิน สร้างรากฐานกายาและจิตใจให้มั่นคงดุจขุนเขา',
    qiBonusPct: 20,
    combatPower: 42,
    statPerLevel: { body: 4, mind: 2 },
    maxLevel: 7,
  },
  {
    id: 'tech_element_metal',
    name: 'เคล็ดทองคำตัดเมฆ (ธาตุทอง)',
    category: 'กระบี่',
    element: 'metal',
    rarity: 'uncommon',
    description: 'วิชาปราณธาตุทองคมกล้าดุจศาสตรา เสริมความเฉียบขาดและพลังทะลวงด่าน',
    qiBonusPct: 24,
    combatPower: 50,
    statPerLevel: { body: 3, wisdom: 2, mind: 2 },
    maxLevel: 7,
  },
  {
    id: 'tech_element_water',
    name: 'เคล็ดวารีไหลริน (ธาตุน้ำ)',
    category: 'ปราณ',
    element: 'water',
    rarity: 'uncommon',
    description: 'วิชาปราณธาตุน้ำอ่อนโยนแต่ไร้สิ้นสุด ช่วยปรับสมดุลชีพจรและปัญญา',
    qiBonusPct: 22,
    combatPower: 40,
    statPerLevel: { wisdom: 3, mind: 3 },
    maxLevel: 7,
  },
  {
    id: 'tech_conceal_qi',
    name: 'เคล็ดซ่อนปราณไร้ร่องรอย',
    category: 'ปราณ',
    manualTier: 'sky',
    rarity: 'uncommon',
    description: 'วิชาควบคุมและซ่อนเร้นระดับปราณช่วงก้าวที่ 1 ช่วยคุมลมปราณให้นิ่งสงบและลดความเสียหายจากปราณตีกลับ',
    qiBonusPct: 16,
    combatPower: 28,
    statPerLevel: { mind: 3, wisdom: 2, luck: 1 },
    maxLevel: 6,
  },
  {
    id: 'tech_eclipse_orbit',
    name: 'วิถีโคจรสุริยคราส',
    category: 'ปราณ',
    manualTier: 'heaven',
    rarity: 'legendary',
    description: 'สุดยอดเคล็ดวิชาแห่งทวีปดาราคราม ดูดซับพลังดวงดาวทั้งกลางวันและกลางคืน',
    qiBonusPct: 50,
    combatPower: 120,
    statPerLevel: { mind: 5, wisdom: 5, body: 4, luck: 2 },
    maxLevel: 10,
  },
];

export const INITIAL_NPCS: Npc[] = [
  {
    id: 'npc_lin_wan',
    name: 'หลินหว่านเอ๋อร์',
    title: 'ศิษย์พี่หญิงแสงจันทร์',
    role: 'สหายร่วมสำนัก',
    realmName: 'สร้างฐานปราณ · ขั้นต้น',
    sect: 'สำนักกระบี่จันทรา',
    locationId: 'moon_sect',
    affinity: 25,
    met: true,
    isSpouse: false,
    isRival: false,
    gender: 'female',
    age: 19,
    avatarHairColor: '#2B2B3A',
    avatarRobeColor: '#E4ECE9',
    personality: 'สุขุม อ่อนโยน แต่มุ่งมั่นในวิถีกระบี่',
    mood: 'สงบนิ่ง',
    dialogueLine: 'วิถีกระบี่มิใช่เพียงความเร็ว หากแต่อยู่ที่จิตใจอันแน่วแน่',
    lastInteractedYear: 0,
  },
  {
    id: 'npc_mei_dan',
    name: 'ซือหม่าเหมย',
    title: 'ยอดนักหลอมโอสถหุบเขา',
    role: 'สหายร่วมสำนัก',
    realmName: 'สร้างฐานปราณ · ขั้นกลาง',
    sect: 'หุบเขาโอสถหมื่นบุปผา',
    locationId: 'alchemy_valley',
    affinity: 15,
    met: false,
    isSpouse: false,
    isRival: false,
    gender: 'female',
    age: 20,
    avatarHairColor: '#4A2C2A',
    avatarRobeColor: '#4F9A78',
    personality: 'ร่าเริง ชอบทดลองสมุนไพรแปลกใหม่และชงชาสมุนไพร',
    mood: 'กระตือรือร้น',
    dialogueLine: 'สมุนไพรใหม่สูตรนี้หอมชื่นใจยิ่งนัก ลองชิมชาถ้วยนี้ดูสิ!',
    lastInteractedYear: 0,
  },
  {
    id: 'npc_elder_chen',
    name: 'ผู้อาวุโสเสิ่นชาง',
    title: 'ผู้พิทักษ์หอคัมภีร์',
    role: 'ผู้อาวุโส',
    realmName: 'หลอมแก่นปราณ · ขั้นปลาย',
    sect: 'สำนักกระบี่จันทรา',
    locationId: 'moon_sect',
    affinity: 20,
    met: true,
    isSpouse: false,
    isRival: false,
    gender: 'male',
    age: 68,
    avatarHairColor: '#D9DFE2',
    avatarRobeColor: '#36566E',
    personality: 'เคร่งขรึม รักความยุติธรรม มักชี้แนะศิษย์ที่มีความเพียร',
    mood: 'สุขุม',
    dialogueLine: 'ผู้ฝึกตนที่แท้จริงย่อมไม่เร่งร้อน จงวางรากฐานปราณให้มั่นคงเสียก่อน',
    lastInteractedYear: 0,
  },
  {
    id: 'npc_gu_yan',
    name: 'กู้เหยียน',
    title: 'อัจฉริยะกระบี่โลหิต',
    role: 'คู่แข่ง',
    realmName: 'สร้างฐานปราณ · ขั้นต้น',
    sect: 'นิกายเพลิงสุริยัน',
    locationId: 'purple_forest',
    affinity: -15,
    met: false,
    isSpouse: false,
    isRival: true,
    gender: 'male',
    age: 21,
    avatarHairColor: '#1E1B24',
    avatarRobeColor: '#8B3A3A',
    personality: 'เย่อหยิ่ง ท้าทายผู้แข็งแกร่งเสมอ แต่รักษาคำพูด',
    mood: 'ท้าทาย',
    dialogueLine: 'หากเจ้ามีฝีมือจริง จงแสดงเพลงกระบี่ของเจ้าออกมาให้ข้าชม!',
    lastInteractedYear: 0,
  },
  {
    id: 'npc_tang_bao',
    name: 'เถ้าแก่ถังเป่า',
    title: 'วาณิชย์หอสมบัติร้อยลี้',
    role: 'พ่อค้าพเนจร',
    realmName: 'รวบรวมลมปราณ · ระดับที่ 10',
    sect: 'สมาคมการค้าดาราทอง',
    locationId: 'golden_capital',
    affinity: 18,
    met: false,
    isSpouse: false,
    isRival: false,
    gender: 'male',
    age: 42,
    avatarHairColor: '#3D352E',
    avatarRobeColor: '#C59A3B',
    personality: 'ยิ้มแย้มตลอดเวลา รู้ข่าวสารวงในและมักลดราคาให้มิตรสหาย',
    mood: 'อารมณ์ดี',
    dialogueLine: 'ข่าวสารและโอสถหายากล้วนมีราคา แต่สำหรับมิตรสหายย่อมคุยกันได้!',
    lastInteractedYear: 0,
  },
  {
    id: 'npc_ye_qing',
    name: 'เย่ชิงเฟิง',
    title: 'นักพรตพเนจรไร้เงา',
    role: 'ผู้ฝึกตนลึกลับ',
    realmName: 'ก่อวิญญาณแรกกำเนิด · ขั้นกลาง',
    sect: 'อิสระไร้สังกัด',
    locationId: 'eclipse_realm',
    affinity: 5,
    met: false,
    isSpouse: false,
    isRival: false,
    gender: 'male',
    age: 120,
    avatarHairColor: '#B5C2CC',
    avatarRobeColor: '#2B3A4A',
    personality: 'ลึกลับ พูดจาเป็นปริศนาธรรม ชอบทดสอบจิตใจผู้เยาว์',
    mood: 'ลึกลับ',
    dialogueLine: 'วาสนาพาให้พบพาน มรรคาฟ้าดินมิอาจบังคับได้',
    lastInteractedYear: 0,
  },
  {
    id: 'npc_su_yun',
    name: 'ซูอวิ๋นซี',
    title: 'บุปผางามเมืองดาราทอง',
    role: 'สหายร่วมสำนัก',
    realmName: 'รวบรวมลมปราณ · ระดับที่ 12',
    sect: 'หอกวีดารา',
    locationId: 'golden_capital',
    affinity: 20,
    met: false,
    isSpouse: false,
    isRival: false,
    gender: 'female',
    age: 18,
    avatarHairColor: '#252130',
    avatarRobeColor: '#9E5D84',
    personality: 'เฉลียวฉลาด เชี่ยวชาญการเล่นขลุ่ยหยกและการวางกลยุทธ์',
    mood: 'อ่อนโยน',
    dialogueLine: 'เสียงขลุ่ยยามสนธยามักนำพาผู้มีวาสนาให้มาสนทนาด้วยเสมอ',
    lastInteractedYear: 0,
  },
  {
    id: 'npc_uncle_mu',
    name: 'ลุงมู่ซาน',
    title: 'นายพรานอาวุโสเชิงเขา',
    role: 'ผู้อาวุโส',
    realmName: 'รวบรวมลมปราณ · ระดับที่ 6',
    sect: 'หมู่บ้านเมฆาอรุณ',
    locationId: 'village',
    affinity: 35,
    met: true,
    isSpouse: false,
    isRival: false,
    gender: 'male',
    age: 48,
    avatarHairColor: '#695E54',
    avatarRobeColor: '#6E5A46',
    personality: 'ใจดี ซื่อสัตย์ คอยดูแลผู้ฝึกตนรุ่นเยาว์ในหมู่บ้าน',
    mood: 'อบอุ่น',
    dialogueLine: 'เจ้าหนู ระวังสัตว์อสูรแถบชายป่าด้วยล่ะ มีอะไรบอกลุงได้เสมอ',
    lastInteractedYear: 0,
  },
];

export function createStarterNpcsForOrigin(originId: string, ageYears = 1): Npc[] {
  const base = INITIAL_NPCS.map((n) => ({ ...n }));
  const isRoyal = originId === 'imperial_royal';
  const parentNameFather =
    isRoyal
      ? 'องค์จักรพรรดิหลงเทียน'
      : originId === 'moon_disciple'
        ? 'ช่างเหล็กจ้าวต้า'
        : originId === 'alchemy_heir'
          ? 'หมอใหญ่ไป๋ซาน'
          : 'ท่านพ่อหลี่เฉียง';
  const parentNameMother =
    isRoyal
      ? 'พระสนมเอกซูเฟย'
      : originId === 'moon_disciple'
        ? 'ท่านแม่หลินซื่อ'
        : originId === 'alchemy_heir'
          ? 'ท่านแม่ไป๋ซื่อ'
          : 'ท่านแม่หวังซื่อ';

  const starterFamilyAndPeers: Npc[] = [
    {
      id: 'npc_family_father',
      name: parentNameFather,
      title: isRoyal ? 'ประมุขราชวงศ์ดาราทอง' : 'บิดาผู้ให้กำเนิด',
      role: 'บิดา',
      realmName: isRoyal ? 'ก่อวิญญาณแรกกำเนิด · ขั้นต้น' : 'คนธรรมดา',
      sect: isRoyal ? 'พระราชวังดาราทอง' : 'ครอบครัว',
      locationId: isRoyal ? 'imperial_palace' : 'village',
      affinity: isRoyal ? 52 : 68,
      met: true,
      isSpouse: false,
      isRival: false,
      isFamily: true,
      gender: 'male',
      age: 34 + ageYears,
      avatarHairColor: '#2E2622',
      avatarRobeColor: isRoyal ? '#B88928' : '#6A5848',
      personality: isRoyal
        ? 'ทรงอำนาจ เข้มงวด และคอยประเมินความสามารถของรัชทายาท'
        : 'ขยันขันแข็ง อดทน เสียสละเพื่อให้ครอบครัวอยู่ดีมีสุข',
      mood: 'ห่วงใย',
      dialogueLine: isRoyal
        ? 'จงหมั่นศึกษาและสร้างบารมี ราชวงศ์ดาราทองมิใช่ที่สำหรับผู้เกียจคร้าน'
        : 'เติบโตให้แข็งแรงนะลูก ไม่ว่าจะเลือกเส้นทางไหน พ่อภูมิใจในตัวเจ้าเสมอ',
      lastInteractedYear: 0,
    },
    {
      id: 'npc_family_mother',
      name: parentNameMother,
      title: isRoyal ? 'มารดาผู้ดูแลตำหนักใน' : 'มารดาผู้อบอุ่น',
      role: 'มารดา',
      realmName: isRoyal ? 'รวบรวมลมปราณ · ระดับที่ 8' : 'คนธรรมดา',
      sect: isRoyal ? 'พระราชวังดาราทอง' : 'ครอบครัว',
      locationId: isRoyal ? 'royal_bedchamber' : 'village',
      affinity: 74,
      met: true,
      isSpouse: false,
      isRival: false,
      isFamily: true,
      gender: 'female',
      age: 30 + ageYears,
      avatarHairColor: '#231F28',
      avatarRobeColor: isRoyal ? '#A63A50' : '#4E7A66',
      personality: 'อ่อนโยน เอาใจใส่ คอยเย็บเสื้อผ้าและดูแลยามเจ็บป่วย',
      mood: 'เปี่ยมเมตตา',
      dialogueLine: 'เหนื่อยนักก็พักทานข้าวอุ่นๆ ที่บ้านก่อนเถิด อย่าหักโหมเกินไปนัก',
      lastInteractedYear: 0,
    },
    {
      id: 'npc_academy_teacher',
      name: 'อาจารย์โจวป๋อเหวิน',
      title: 'บัณฑิตสำนักศึกษาอักษรศาสตร์',
      role: 'อาจารย์',
      realmName: 'รวบรวมลมปราณ · ระดับที่ 4',
      sect: 'สำนักศึกษาไผ่เขียว',
      locationId: 'bamboo_academy',
      affinity: 30,
      met: true,
      isSpouse: false,
      isRival: false,
      isMaster: true,
      gender: 'male',
      age: 54,
      avatarHairColor: '#9CA3AF',
      avatarRobeColor: '#2B5B4E',
      personality: 'รักการสอน ชอบศิษย์ที่ขยันอ่านตำราและรู้จักมารยาท',
      mood: 'เมตตา',
      dialogueLine: 'การอ่านตำราหนึ่งเล่มให้ลึกซึ้ง มีค่ากว่าการอ่านผ่านตาสิบเล่ม',
      lastInteractedYear: 0,
    },
    {
      id: 'npc_classmate_peer',
      name: isRoyal ? 'คุณชายหยางจื่อ' : 'เสี่ยวเหยา',
      title: isRoyal ? 'สหายร่วมห้องเรียนหลวง' : 'เพื่อนร่วมชั้นวัยเยาว์',
      role: 'เพื่อนร่วมชั้น',
      realmName: 'คนธรรมดา',
      sect: isRoyal ? 'สำนักหลวง' : 'หมู่บ้านเมฆาอรุณ',
      locationId: isRoyal ? 'golden_capital' : 'village',
      affinity: 38,
      met: true,
      isSpouse: false,
      isRival: false,
      isClassmate: true,
      gender: isRoyal ? 'male' : 'female',
      age: Math.max(5, ageYears),
      avatarHairColor: '#26232C',
      avatarRobeColor: isRoyal ? '#3D6889' : '#D98C5F',
      personality: 'ช่างพูด ชอบชวนแลกเปลี่ยนตำราและเล่าเรื่องตลาดหมู่บ้าน',
      mood: 'ร่าเริง',
      dialogueLine: 'วันนี้หลังเลิกเรียน ไปเดินดูขนมและของเล่นที่ตลาดหมู่บ้านด้วยกันไหม!',
      lastInteractedYear: 0,
    },
  ];

  return [...starterFamilyAndPeers, ...base];
}

const PROCEDURAL_ENCOUNTER_POOL: Array<{
  locationThemes: LocationId[];
  namesMale: string[];
  namesFemale: string[];
  roles: NpcRole[];
  titles: string[];
  personalities: string[];
  dialogues: string[];
  robeColors: string[];
}> = [
  {
    locationThemes: ['village', 'bamboo_academy'],
    namesMale: ['อาตง', 'เซี่ยวมู่', 'เกาเฟย', 'เฉินซาน', 'บัณฑิตหลี่'],
    namesFemale: ['เสี่ยวถัง', 'ชิงหลัน', 'เยว่ซิน', 'อวิ๋นเอ๋อร์', 'เหม่ยจู'],
    roles: ['เพื่อนร่วมชั้น', 'สหายร่วมสำนัก', 'พ่อค้าพเนจร', 'อาจารย์'],
    titles: ['เพื่อนร่วมห้องเรียน', 'ชาวบ้านเมฆาอรุณ', 'พ่อค้าตลาดหมู่บ้าน', 'ศิษย์ร่วมสำนัก'],
    personalities: [
      'ร่าเริง ชอบแลกเปลี่ยนความรู้ในห้องเรียน',
      'เป็นกันเอง รู้จักทุกซอกทุกมุมของตลาดหมู่บ้าน',
      'ตั้งใจฝึกฝนและซื่อสัตย์ต่อมิตรสหาย',
    ],
    dialogues: [
      'ตลาดหมู่บ้านวันนี้คึกคักยิ่งนัก มีสมุนไพรและตำราเก่ามาวางขายเพียบเลย!',
      'ในห้องเรียนเมื่อครู่ อาจารย์เพิ่งอธิบายบทกลอนโบราณได้ลึกซึ้งมาก มาช่วยกันทบทวนเถิด',
      'เห็นเจ้าขยันหมั่นเพียรเช่นนี้ ข้ายินดีเป็นสหายร่วมเส้นทางกับเจ้ายิ่งนัก',
    ],
    robeColors: ['#4F7A65', '#B97848', '#4A6FA5', '#8C5B6E'],
  },
  {
    locationThemes: ['golden_capital', 'royal_bedchamber', 'imperial_palace'],
    namesMale: ['คุณชายเซียว', 'จางอี้หลิง', 'ขุนนางหาน', 'อ๋องน้อยเฟิง'],
    namesFemale: ['คุณหนูไป๋ลู่', 'หลิวซือซือ', 'กงจู่เยว่', 'ซ่งอวี้เหยา'],
    roles: ['สหายร่วมสำนัก', 'เพื่อนร่วมชั้น', 'คู่แข่ง', 'พ่อค้าพเนจร'],
    titles: ['บัณฑิตเมืองหลวง', 'ตระกูลขุนนางดาราทอง', 'ยอดหญิงหออักษร', 'วาณิชย์วังหลวง'],
    personalities: [
      'สง่างาม รอบรู้ข่าวสารในราชสำนัก',
      'เฉลียวฉลาด เชี่ยวชาญการต่อกลอนและเดินหมาก',
      'ทะเยอทะยาน แต่นับถือผู้มีความสามารถจริง',
    ],
    dialogues: [
      'ข่าวลือในเมืองหลวงช่วงนี้กล่าวถึงยอดยุทธ์รุ่นเยาว์ไม่ขาดสาย หนึ่งในนั้นคือเจ้าใช่หรือไม่',
      'หากมีโอกาสเชิญร่วมจิบชาสนทนาธรรมและวิเคราะห์บ้านเมืองกันสักมื้อ',
    ],
    robeColors: ['#2E5B88', '#8F352A', '#B88928', '#7B4B7A'],
  },
  {
    locationThemes: ['moon_sect', 'alchemy_valley', 'purple_forest', 'crimson_abyss', 'eclipse_realm'],
    namesMale: ['ศิษย์พี่ชางอวิ๋น', 'นักพรตเหอ', 'จอมกระบี่อู๋', 'ผู้คุ้มกฎม่อ'],
    namesFemale: ['แม่นางชิงชิว', 'ซือเสวี่ยหลาน', 'ธิดากระบี่เหมย', 'นักพรตหญิงซิน'],
    roles: ['สหายร่วมสำนัก', 'ผู้อาวุโส', 'ผู้ฝึกตนลึกลับ', 'คู่แข่ง'],
    titles: ['ยอดศิษย์สายใน', 'ผู้แสวงวิถีเซียน', 'เซียนกระบี่พเนจร', 'ผู้เชี่ยวชาญเตาหลอม'],
    personalities: [
      'เยือกเย็น ทุ่มเทให้การทะลวงขั้นพลัง',
      'อ่อนนอกแข็งใน มีจิตใจเที่ยงธรรมในยุทธภพ',
      'รักการประลองฝีมือเพื่อขัดเกลาเพลงกระบี่',
    ],
    dialogues: [
      'ปราณฟ้าดินแถบนี้เข้มข้นยิ่งนัก หากร่วมประลองหรือแลกเปลี่ยนเคล็ดวิชาคงก้าวหน้าไม่น้อย',
      'เส้นทางสู่เซียนยาวไกลนัก การมีสหายรู้ใจย่อมช่วยให้ฝ่าทัณฑ์สวรรค์ได้มั่นคงขึ้น',
    ],
    robeColors: ['#316658', '#3F4F7A', '#734B6D', '#4A4E59'],
  },
];

export function generateProceduralNpcForLocation(
  locationId: LocationId,
  playerAge: number,
  playerRealmName: string,
  preferClassroom: boolean,
  existingCount: number
): Npc {
  const bucket =
    PROCEDURAL_ENCOUNTER_POOL.find((b) => b.locationThemes.includes(locationId)) ||
    PROCEDURAL_ENCOUNTER_POOL[0];
  const isFemale = Math.random() < 0.52;
  const nameList = isFemale ? bucket.namesFemale : bucket.namesMale;
  const baseName = nameList[Math.floor(Math.random() * nameList.length)];
  const role: NpcRole = preferClassroom
    ? Math.random() < 0.72
      ? 'เพื่อนร่วมชั้น'
      : 'อาจารย์'
    : bucket.roles[Math.floor(Math.random() * bucket.roles.length)];
  const title = preferClassroom
    ? role === 'อาจารย์'
      ? 'อาจารย์ผู้สอนอักษร'
      : 'ศิษย์ร่วมชั้นเรียน'
    : bucket.titles[Math.floor(Math.random() * bucket.titles.length)];
  const personality = bucket.personalities[Math.floor(Math.random() * bucket.personalities.length)];
  const dialogueLine = bucket.dialogues[Math.floor(Math.random() * bucket.dialogues.length)];
  const robe = bucket.robeColors[Math.floor(Math.random() * bucket.robeColors.length)];
  const hairColors = ['#1E1D24', '#2F2622', '#4B332A', '#313742'];
  const hair = hairColors[Math.floor(Math.random() * hairColors.length)];
  const isRival = role === 'คู่แข่ง';
  const loc = getLocationById(locationId);

  return {
    id: `npc_dyn_${Date.now()}_${existingCount}_${Math.floor(Math.random() * 999)}`,
    name: `${baseName}`,
    title,
    role,
    realmName: playerAge < 15 ? 'คนธรรมดา' : playerRealmName,
    sect: preferClassroom ? 'สำนักศึกษาอักษรศาสตร์' : loc.name,
    locationId,
    affinity: isRival ? -8 : 18 + Math.floor(Math.random() * 14),
    met: true,
    isSpouse: false,
    isRival,
    isClassmate: role === 'เพื่อนร่วมชั้น',
    isMaster: role === 'อาจารย์',
    gender: isFemale ? 'female' : 'male',
    age:
      role === 'อาจารย์' || role === 'ผู้อาวุโส'
        ? Math.max(38, playerAge + 20)
        : Math.max(5, playerAge + Math.floor(Math.random() * 5) - 2),
    avatarHairColor: hair,
    avatarRobeColor: robe,
    personality,
    mood: isRival ? 'ท้าทาย' : 'เป็นมิตร',
    dialogueLine,
    lastInteractedYear: 0,
  };
}

export const RANDOM_THAI_NAMES = [
  'เฟิงชิงอวิ๋น',
  'หลินเจาเหยา',
  'เฉินอี้ซวน',
  'มู่หรงเฟย',
  'ซ่งจิ่วเกอ',
  'ไป๋ชางหลาน',
  'เย่เฉินเทียน',
  'ซูหว่านซิน',
  'ลู่หมิงอวี้',
  'เสิ่นชิงหาน',
];

export function getItemById(id: string): GameItem | undefined {
  return ITEMS.find((item) => item.id === id);
}

export function getTechniqueById(id: string): Technique | undefined {
  return TECHNIQUES.find((tech) => tech.id === id);
}

export function getLocationById(id: string): LocationInfo {
  return LOCATIONS.find((loc) => loc.id === id) || LOCATIONS[0];
}

export const TITLES: TitleDefinition[] = [
  {
    id: 'title_wanderer',
    name: 'ผู้ฝึกตนพเนจร',
    rarity: 'common',
    description: 'ก้าวแรกของปุถุชนผู้ผ่านประสบการณ์ในยุทธภพเบื้องต้น',
    unlockConditionText: 'ผ่านเหตุการณ์ในบันทึกชีวิตครบ 5 ครั้ง',
    checkUnlocked: (s) => s.totalEventsExperienced >= 5,
  },
  {
    id: 'title_moon_disciple',
    name: 'ศิษย์สำนักกระบี่จันทรา',
    rarity: 'common',
    description: 'ผู้สวมชุดศิษย์แห่งสำนักกระบี่จันทราและฝึกเพลงกระบี่เบื้องต้น',
    unlockConditionText: 'พำนักที่สำนักกระบี่จันทราและผ่านเหตุการณ์ครบ 4 ครั้ง',
    checkUnlocked: (s) => s.locationId === 'moon_sect' && s.totalEventsExperienced >= 4,
  },
  {
    id: 'title_herb_apprentice',
    name: 'ศิษย์ปรุงยาฝึกหัด',
    rarity: 'common',
    description: 'กลิ่นหอมของหญ้าวิญญาณติดกายเสมอเมื่อเดินผ่านหุบเขาโอสถ',
    unlockConditionText: 'มีความชำนาญหลอมโอสถระดับ 2 ขึ้นไป',
    checkUnlocked: (s) => s.alchemy.level >= 2,
  },
  {
    id: 'title_foundation',
    name: 'ผู้สร้างฐานปราณ',
    rarity: 'uncommon',
    description: 'ปรับเปลี่ยนร่างกายและสร้างฐานปราณสำเร็จ เริ่มใช้พลังวิญญาณได้อย่างคล่องแคล่ว',
    unlockConditionText: 'บรรลุขั้นพลัง "สร้างฐานปราณ" ขึ้นไป',
    checkUnlocked: (s) => s.cultivationUnlocked && s.realmIndex >= QINGGONG_REALM_INDEX,
  },
  {
    id: 'title_explorer',
    name: 'นักสำรวจรอยแยกโบราณ',
    rarity: 'uncommon',
    description: 'ผ่านเหตุการณ์และบททดสอบในยุทธภพมานับไม่ถ้วน',
    unlockConditionText: 'ผ่านเหตุการณ์ในบันทึกชีวิตครบ 15 ครั้ง',
    checkUnlocked: (s) => s.totalEventsExperienced >= 15,
  },
  {
    id: 'title_wealthy',
    name: 'คหบดีหอสมบัติ',
    rarity: 'uncommon',
    description: 'มั่งคั่งด้วยหินวิญญาณและตำลึงเงิน เป็นที่ต้อนรับในทุกหอการค้า',
    unlockConditionText: 'มีหินวิญญาณครบ 80 ก้อน หรือตำลึงครบ 1,500 ตำลึง',
    checkUnlocked: (s) => s.spiritStones >= 80 || s.silver >= 1500,
  },
  {
    id: 'title_golden_merchant',
    name: 'วาณิชย์ทองคำแห่งทวีป',
    rarity: 'rare',
    visualVariant: 'gradient',
    description: 'ยอดพ่อค้าผู้สร้างเครือข่ายการค้าจากสองมือเปล่าจนร่ำรวยเกริกไกรทั่วทวีปดาราคราม',
    unlockConditionText: 'ก้าวสู่ระดับพ่อค้าขั้นที่ 4 (วาณิชย์ทองคำ) ขึ้นไป',
    checkUnlocked: (s) => (s.merchantRank ?? 0) >= 4,
  },
  {
    id: 'title_auction_tycoon',
    name: 'จอมประมูลผู้มั่งคั่ง',
    rarity: 'rare',
    description: 'ผู้ประมูลสมบัติล้ำค่าชนะคู่แข่งในหอประมูลชื่อดังนับครั้งไม่ถ้วน',
    unlockConditionText: 'ประมูลชนะไอเทมในงานประมูลสะสมครบ 3 ชิ้นขึ้นไป',
    checkUnlocked: (s) => (s.auctionsWonCount ?? 0) >= 3,
  },
  {
    id: 'title_exam_xiucai',
    name: 'บัณฑิตซิ่วไฉ',
    rarity: 'uncommon',
    description: 'สอบผ่านคัดเลือกขุนนางระดับต้น (ซิ่วไฉ) เปิดเส้นทางสู่การรับราชการแผ่นดิน',
    unlockConditionText: 'สอบผ่านวุฒิซิ่วไฉ (ระดับต้น)',
    checkUnlocked: (s) => (s.examTier ?? 0) >= 1,
  },
  {
    id: 'title_exam_juren',
    name: 'บัณฑิตจวี่เหริน',
    rarity: 'rare',
    visualVariant: 'gradient',
    description: 'สอบผ่านการคัดเลือกขุนนางกลางเมืองหลวงดาราทอง แสดงสติปัญญาเหนือผู้คน',
    unlockConditionText: 'สอบผ่านวุฒิจวี่เหริน ณ เมืองหลวงดาราทอง',
    checkUnlocked: (s) => (s.examTier ?? 0) >= 2,
  },
  {
    id: 'title_exam_jinshi',
    name: 'มหาบัณฑิตจิ้นซื่อ',
    rarity: 'legendary',
    visualVariant: 'animated',
    description: 'ยอดบัณฑิตผู้สอบผ่านหน้าพระที่นั่งราชสำนัก ประดับเกียรติยศสูงสุดแห่งการสอบขุนนาง',
    unlockConditionText: 'สอบผ่านวุฒิจิ้นซื่อ หน้าพระที่นั่งเมืองหลวง',
    checkUnlocked: (s) => (s.examTier ?? 0) >= 3,
  },
  {
    id: 'title_heaven_single_root',
    name: 'ผู้มีรากปราณสวรรค์เอกธาตุ',
    rarity: 'rare',
    description: 'ครอบครองรากปราณบริสุทธิ์เพียงธาตุเดียวอันหาได้ยากยิ่งในรอบพันปี',
    unlockConditionText: 'ตรวจพบรากปราณบริสุทธิ์ 1 ธาตุ',
    checkUnlocked: (s) => Boolean(s.spiritRoot?.hasRoot && s.spiritRoot.elementCount === 1),
  },
  {
    id: 'title_dao_companion',
    name: 'คู่บุพเพวิถีเซียน',
    rarity: 'rare',
    description: 'สาบานร่วมเป็นตายเคียงคู่บนเส้นทางอันเป็นนิรันดร์',
    unlockConditionText: 'ผูกวาสนาร่วมวิถีเซียนกับสหาย NPC จนเป็นคู่ครอง',
    checkUnlocked: (s) => s.npcs.some((n) => n.isSpouse),
  },
  {
    id: 'title_alchemy_master',
    name: 'ปรมาจารย์เตาโอสถมรกต',
    rarity: 'rare',
    description: 'กลั่นโอสถทิพย์ไร้ตำหนิ เป็นที่ต้องการของจอมยุทธ์ทั่วทวีป',
    unlockConditionText: 'บรรลุความชำนาญสายหลอมโอสถระดับ 4 ขึ้นไป',
    checkUnlocked: (s) => s.alchemy.level >= 4,
  },
  {
    id: 'title_forging_master',
    name: 'ยอดช่างหลอมศาสตราวิญญาณ',
    rarity: 'rare',
    description: 'ค้อนเดียวสะท้านฟ้า หลอมศาสตราวิญญาณเปล่งประกายเจิดจ้า',
    unlockConditionText: 'บรรลุความชำนาญสายหลอมศาสตราระดับ 4 ขึ้นไป',
    checkUnlocked: (s) => s.forging.level >= 4,
  },
  {
    id: 'title_golden_core',
    name: 'ยอดยุทธ์หลอมแก่นปราณ',
    rarity: 'rare',
    description: 'ควบแน่นปราณเป็นแก่นพลังภายใน เหาะเหินขี่กระบี่ข้ามเมฆาได้ดั่งใจนึก',
    unlockConditionText: 'บรรลุขั้นพลัง "หลอมแก่นปราณ" ขึ้นไป',
    checkUnlocked: (s) => s.cultivationUnlocked && s.realmIndex >= SWORD_FLIGHT_REALM_INDEX,
  },
  {
    id: 'title_renowned',
    name: 'ผู้เลื่องชื่อทั่วหล้า',
    rarity: 'rare',
    description: 'นามของท่านถูกเล่าขานในโรงน้ำชาทุกหัวเมืองแห่งทวีปดาราคราม',
    unlockConditionText: 'มีค่าชื่อเสียงครบ 300 หน่วย',
    checkUnlocked: (s) => s.fame >= 300,
  },
  {
    id: 'title_tribulation_survivor',
    name: 'ผู้ฝ่าทัณฑ์อสนีบาต',
    rarity: 'legendary',
    description: 'รอดพ้นสายฟ้าทัณฑ์สวรรค์มาแล้วนับครั้งไม่ถ้วน จิตใจดุจศิลาเหล็ก',
    unlockConditionText: 'ผ่านการฝ่าทัณฑ์สวรรค์สำเร็จครบ 3 ครั้ง',
    checkUnlocked: (s) => s.tribulationsPassed >= 3,
  },
  {
    id: 'title_nascent_soul',
    name: 'ปรมาจารย์ก่อวิญญาณ',
    rarity: 'legendary',
    description: 'แตกแก่นพลังเป็นร่างวิญญาณแรกกำเนิด เป็นเสาหลักผู้ทรงอิทธิพลของทวีป',
    unlockConditionText: 'บรรลุขั้นพลัง "ก่อวิญญาณแรกกำเนิด" ขึ้นไป',
    checkUnlocked: (s) => s.cultivationUnlocked && s.realmIndex >= 21,
  },
  {
    id: 'title_demon',
    name: 'มาร',
    rarity: 'rare',
    visualVariant: 'animated',
    description: 'ผู้ก้าวข้ามกรอบคุณธรรม ยอมรับไอปราณทมิฬเพื่อเร่งวิถีบำเพ็ญเพียรสายมาร',
    unlockConditionText: 'ก้าวเข้าสู่เส้นทาง "วิถีมาร" หรือเลือกฝึกวิชามาร',
    checkUnlocked: (s) =>
      s.cultivationUnlocked &&
      (s.cultivationPath === 'demonic' || s.lifestyleId === 'demonic_cultivation'),
  },
  {
    id: 'title_redeemed_saint',
    name: 'ผู้หวนคืนสู่ธรรมะ',
    rarity: 'legendary',
    visualVariant: 'animated',
    description: 'ผู้ผ่านทัณฑ์ชำระจิตมารและหลอมชีพจรใหม่ หวนคืนสู่สายธรรมะอย่างสง่างาม',
    unlockConditionText: 'ผ่านเหตุการณ์สำคัญ "เส้นทางชำระจิตมาร" ครบ 3 บทเพื่อกลับคืนสู่สายธรรมะ',
    checkUnlocked: (s) => (s.redemptionStoryStage ?? 0) >= 3,
  },
  {
    id: 'title_celestial_immortal',
    name: 'เซียนผู้เป็นนิรันดร์',
    rarity: 'legendary',
    description: 'เปลี่ยนพลังวิญญาณสู่พลังระดับเซียน ก้าวข้ามขีดจำกัดแห่งกาลเวลาทั้งปวง',
    unlockConditionText: 'บรรลุขั้นพลัง "แปรเปลี่ยนวิญญาณ" ขึ้นไป',
    checkUnlocked: (s) => s.cultivationUnlocked && s.realmIndex >= IMMORTAL_REALM_INDEX,
  },
  {
    id: 'title_step2_nirvana',
    name: 'ผู้หยั่งนิพพานแห่งก้าวที่ 2',
    rarity: 'rare',
    visualVariant: 'gradient',
    description: 'เข้าใจและควบคุมกฎแห่งธรรมชาติ ก้าวเข้าสู่ระดับหยั่งนิพพานแห่งก้าวที่ 2',
    unlockConditionText: 'บรรลุขั้นพลัง "หยั่งนิพพาน" ขึ้นไป',
    checkUnlocked: (s) => s.cultivationUnlocked && s.realmIndex >= 35,
  },
  {
    id: 'title_step3_void',
    name: 'จ้าวแห่งสุญญนิพพาน',
    rarity: 'legendary',
    visualVariant: 'gradient',
    description: 'เปิดประตูสู่มิติว่างเปล่า ผสานมรรคาและกฎเกณฑ์ในสี่ขอบเขตแห่งความว่างเปล่า',
    unlockConditionText: 'บรรลุขั้นพลัง "สุญญนิพพาน" ขึ้นไป',
    checkUnlocked: (s) => s.cultivationUnlocked && s.realmIndex >= 49,
  },
  {
    id: 'title_step4_trampling',
    name: 'ผู้ย่ำสวรรค์เหนือฟ้าดิน',
    rarity: 'legendary',
    visualVariant: 'animated',
    description: 'ข้ามสะพานย่ำสวรรค์ครบทั้ง 9 ขั้น บรรลุจุดสูงสุดเหนือสวรรค์และกฎเกณฑ์ทั้งปวง',
    unlockConditionText: 'บรรลุขั้นพลัง "ย่ำสวรรค์" แห่งก้าวที่ 4',
    checkUnlocked: (s) => s.cultivationUnlocked && s.realmIndex >= MAX_REALM_INDEX,
  },
  {
    id: 'title_heavenly_demon_god',
    name: 'เทพมารสวรรค์',
    rarity: 'legendary',
    visualVariant: 'animated',
    adminOnly: true,
    description: 'อำนาจมารบรรพกาลที่สั่นสะเทือนเก้าชั้นฟ้า ประดับด้วยสายฟ้าสีเลือดแห่งสวรรค์ต้องห้าม',
    unlockConditionText: 'ประทานโดยแอดมินระดับ 7–8 เท่านั้น (ไม่สามารถปลดล็อกจากการเล่นปกติ)',
    checkUnlocked: () => false,
  },
  {
    id: 'title_royal_prince',
    name: 'องค์ชายแห่งดาราทอง',
    rarity: 'rare',
    visualVariant: 'gradient',
    description: 'พระโอรสสายเลือดมังกรทองแห่งราชวงศ์ดาราทอง ผู้มีสิทธิ์โดยชอบธรรมในการชิงราชบัลลังก์',
    unlockConditionText: 'ถือกำเนิดในตระกูลราชวงศ์ดาราทอง (ชาย)',
    checkUnlocked: (s) =>
      Boolean(
        s.royalSuccession?.isRoyal &&
          (s.royalSuccession.royalRole === 'prince' || s.royalSuccession.royalRole === 'emperor')
      ),
  },
  {
    id: 'title_royal_princess',
    name: 'องค์หญิงแห่งดาราทอง',
    rarity: 'rare',
    visualVariant: 'gradient',
    description: 'พระธิดาผู้สูงศักดิ์แห่งราชวงศ์ดาราทอง เปี่ยมบารมีและสิทธิ์ในการขึ้นครองบัลลังก์หงส์มังกร',
    unlockConditionText: 'ถือกำเนิดในตระกูลราชวงศ์ดาราทอง (หญิง)',
    checkUnlocked: (s) =>
      Boolean(
        s.royalSuccession?.isRoyal &&
          (s.royalSuccession.royalRole === 'princess' || s.royalSuccession.royalRole === 'empress')
      ),
  },
  {
    id: 'title_imperial_emperor',
    name: 'มหาจักรพรรดิมังกรสวรรค์',
    rarity: 'legendary',
    visualVariant: 'animated',
    description: 'องค์มหาจักรพรรดิเหนือใต้หล้า ผู้ครอบครองอาณัติมังกรทองและบัลลังก์แห่งทวีปดาราคราม',
    unlockConditionText: 'ชิงบัลลังก์หรือขึ้นครองราชย์สำเร็จในฐานะองค์ชาย',
    checkUnlocked: (s) => Boolean(s.royalSuccession?.isRoyal && s.royalSuccession.royalRole === 'emperor'),
  },
  {
    id: 'title_imperial_empress',
    name: 'มหาจักรพรรดินีหงส์สวรรค์',
    rarity: 'legendary',
    visualVariant: 'animated',
    description: 'องค์มหาจักรพรรดินีเหนือใต้หล้า ผู้พิชิตศึกชิงบัลลังก์และปกครองทวีปดาราครามด้วยเดชานุภาพอันเกรียงไกร',
    unlockConditionText: 'ชิงบัลลังก์หรือขึ้นครองราชย์สำเร็จในฐานะองค์หญิง',
    checkUnlocked: (s) => Boolean(s.royalSuccession?.isRoyal && s.royalSuccession.royalRole === 'empress'),
  },
  {
    id: 'title_sect_elder',
    name: 'ผู้อาวุโสแห่งสำนัก',
    rarity: 'rare',
    visualVariant: 'gradient',
    description: 'ก้าวขึ้นสู่ตำแหน่งผู้อาวุโสคุมค่ายกลและชี้แนะศิษย์รุ่นหลังในสำนักใหญ่',
    unlockConditionText: 'เลื่อนตำแหน่งในสำนักถึงระดับ "ผู้อาวุโส" ขึ้นไป',
    checkUnlocked: (s) =>
      Boolean(
        s.sectMembership &&
          ['elder', 'grand_elder', 'sect_master'].includes(s.sectMembership.rankId)
      ),
  },
  {
    id: 'title_sect_master',
    name: 'เจ้าสำนักผู้เกรียงไกร',
    rarity: 'legendary',
    visualVariant: 'animated',
    description: 'ผู้กุมตราประทับเจ้าสำนัก บัญชาศิษย์ทั้งสำนักและดูแลหอคัมภีร์ศักดิ์สิทธิ์',
    unlockConditionText: 'ก้าวขึ้นดำรงตำแหน่ง "เจ้าสำนัก" ในระบบสำนัก',
    checkUnlocked: (s) => Boolean(s.sectMembership && s.sectMembership.rankId === 'sect_master'),
  },
  {
    id: 'title_dynasty_founder',
    name: 'ปฐมกษัตริย์ผู้สถาปนาราชวงศ์',
    rarity: 'legendary',
    visualVariant: 'animated',
    description: 'สร้างราชวงศ์ใหม่ด้วยสองมือและเดชานุภาพ ประกาศศักดาเหนือแผ่นดินดาราคราม',
    unlockConditionText: 'สถาปนาราชวงศ์ใหม่หรือครองบัลลังก์ครบ 10 ปีด้วยอาณัติสวรรค์สูง',
    checkUnlocked: (s) =>
      Boolean(
        s.royalSuccession?.isRoyal &&
          (s.royalSuccession.royalRole === 'emperor' || s.royalSuccession.royalRole === 'empress') &&
          ((s.royalSuccession.reignYears ?? 0) >= 10 || s.originId !== 'imperial_royal')
      ),
  },
];

export const SECT_DEFINITIONS: SectDefinition[] = [
  {
    id: 'moon_sword',
    name: 'สำนักกระบี่จันทรา',
    alignment: 'orthodox',
    homeLocationId: 'moon_sect',
    elderName: 'อาจารย์หลินเสวี่ยอี้',
    motto: 'คมกระบี่ใสกระจ่าง ปณิธานมั่นคงดุจแสงจันทร์',
    description:
      'สำนักกระบี่ฝ่ายธรรมะอันดับหนึ่งแห่งยอดเขาหมอกเงิน เชี่ยวชาญปราณกระบี่และความเร็วในการโคจรพลัง',
    minRealmIndex: 0,
    minKarma: -20,
    entryFeeStones: 3,
    qiBonusPct: 16,
    swordExpBonusPct: 35,
    specialtySummary: '+16% ความเร็วดูดซับปราณ · +35% EXP เพลงกระบี่ · คลังคัมภีร์กระบี่',
  },
  {
    id: 'alchemy_valley',
    name: 'หุบเขาโอสถหมื่นบุปผา',
    alignment: 'orthodox',
    homeLocationId: 'alchemy_valley',
    elderName: 'เจ้าหุบเขามู่ชิงเหลียน',
    motto: 'หนึ่งเตาโอสถปลุกชีวา สกัดแก่นทิพย์จากหมื่นบุปผา',
    description:
      'สำนักสายแพทย์และนักหลอมโอสถกลางหุบเขามรกต เน้นความสมดุลชีวิต ปราณไม้ และอัตราสำเร็จการปรุงยา',
    minRealmIndex: 0,
    minKarma: -30,
    entryFeeStones: 3,
    qiBonusPct: 12,
    alchemyBonusPct: 18,
    specialtySummary: '+18% อัตราสำเร็จหลอมโอสถ · +12% ปราณ · สต็อกสมุนไพรและโอสถทิพย์',
  },
  {
    id: 'iron_earth',
    name: 'สำนักปฐพีเหล็กไหล',
    alignment: 'neutral',
    homeLocationId: 'moon_sect',
    elderName: 'อาจารย์ใหญ่เถี่ยซานกง',
    motto: 'หลอมกายาดุจเหล็กกล้า ตีศาสตราสะท้านพิภพ',
    description:
      'สำนักช่างหลอมศาสตราและบำเพ็ญกายา เน้นพลังโจมตี พลังป้องกันต้านทัณฑ์สวรรค์ และเทคนิคตีเหล็กวิญญาณ',
    minRealmIndex: 2,
    minKarma: -60,
    entryFeeStones: 5,
    qiBonusPct: 12,
    forgingBonusPct: 20,
    breakthroughBonusPct: 4,
    specialtySummary: '+20% หลอมศาสตรา · -10% ดาเมจทัณฑ์สวรรค์ · +4% ทะลวง · +6 กายาถาวร',
  },
  {
    id: 'crimson_sun',
    name: 'นิกายเพลิงสุริยัน (สายมาร)',
    alignment: 'demonic',
    homeLocationId: 'crimson_abyss',
    elderName: 'ประมุขโลหิตซือหยวน',
    motto: 'ผู้แข็งแกร่งกลืนกินผู้อ่อนแอ เพลิงมารเผาผลาญกฎเกณฑ์',
    description:
      'นิกายสายมารผู้ยิ่งใหญ่แห่งหุบเหวโลหิต เพิ่มปราณและพลังต่อสู้อย่างดุดันสำหรับผู้ไม่ยึดติดคุณธรรม',
    minRealmIndex: 3,
    maxKarma: 25,
    entryFeeStones: 6,
    qiBonusPct: 24,
    swordExpBonusPct: 20,
    specialtySummary: '+24% ดูดซับปราณสายดุดัน · ภารกิจผลตอบแทนสูง · คลังอาวุธต้องห้าม',
  },
  {
    id: 'hidden_cloud',
    name: 'สำนักเมฆเร้นลับ',
    alignment: 'orthodox',
    homeLocationId: 'purple_forest',
    elderName: 'ปรมาจารย์ชิงอวิ๋นจื่อ',
    motto: 'ไร้ร่องรอยในเมฆา หยั่งรู้กฎแห่งสวรรค์และปฐพี',
    description:
      'สำนักสันโดษโบราณที่รับเฉพาะผู้มีฐานปราณมั่นคง เด่นเรื่องปัญญา การหยั่งรู้กฎฟ้าดิน และโอกาสทะลวงขั้น',
    minRealmIndex: 6,
    minKarma: -10,
    entryFeeStones: 12,
    qiBonusPct: 18,
    breakthroughBonusPct: 8,
    specialtySummary: '+8% โอกาสทะลวงขั้นพลัง · +18% ปราณ · หยั่งรู้กฎฟ้าดินและคัมภีร์ชั้นฟ้า',
  },
];

export const SECT_RANKS: SectRankMeta[] = [
  {
    id: 'outer',
    order: 1,
    name: 'ศิษย์นอกสำนัก',
    requiredContribution: 0,
    minRealmIndex: 0,
    monthlyStoneStipend: 2,
    monthlySilverStipend: 10,
    qiBonusPct: 5,
    permissionsText: 'รับภารกิจระดับต้น · แลกคัมภีร์และสมุนไพรพื้นฐาน',
  },
  {
    id: 'inner',
    order: 2,
    name: 'ศิษย์ในสำนัก',
    requiredContribution: 150,
    minRealmIndex: 3,
    monthlyStoneStipend: 5,
    monthlySilverStipend: 24,
    qiBonusPct: 10,
    permissionsText: 'เข้าฟังบรรยายธรรมอาวุโส · รับภารกิจระดับกลาง',
  },
  {
    id: 'core',
    order: 3,
    name: 'ศิษย์สายตรง (ศิษย์เอก)',
    requiredContribution: 420,
    minRealmIndex: 6,
    monthlyStoneStipend: 10,
    monthlySilverStipend: 45,
    qiBonusPct: 16,
    permissionsText: 'เบิกตำราวิชาระดับสูงประจำสำนัก · ลานประลองศิษย์เอก',
  },
  {
    id: 'deacon',
    order: 4,
    name: 'ผู้คุมกฎสำนัก',
    requiredContribution: 850,
    minRealmIndex: 12,
    monthlyStoneStipend: 16,
    monthlySilverStipend: 80,
    qiBonusPct: 22,
    permissionsText: 'รับภารกิจระดับสูง · แลกอาวุธวิญญาณและโอสถระดับแก่นปราณ',
  },
  {
    id: 'elder',
    order: 5,
    name: 'ผู้อาวุโสสำนัก',
    requiredContribution: 1550,
    minRealmIndex: 18,
    monthlyStoneStipend: 26,
    monthlySilverStipend: 140,
    qiBonusPct: 30,
    permissionsText: 'สิทธิ์เบิกคัมภีร์สวรรค์และโอสถทิพย์ · ฉายาผู้อาวุโส',
  },
  {
    id: 'grand_elder',
    order: 6,
    name: 'ผู้อาวุโสสูงสุด',
    requiredContribution: 2600,
    minRealmIndex: 24,
    monthlyStoneStipend: 45,
    monthlySilverStipend: 230,
    qiBonusPct: 38,
    permissionsText: 'รองจากเจ้าสำนักเท่านั้น มีสิทธิ์ท้าชิงตำแหน่งเจ้าสำนัก',
  },
  {
    id: 'sect_master',
    order: 7,
    name: 'เจ้าสำนัก',
    requiredContribution: 4200,
    minRealmIndex: 27,
    monthlyStoneStipend: 75,
    monthlySilverStipend: 400,
    qiBonusPct: 50,
    permissionsText: 'ออกคำสั่งเจ้าสำนักประจำปี เก็บบรรณาการ ขยายสำนัก และส่งกองสำรวจ',
  },
];

export function getSectById(id?: SectId | null): SectDefinition | null {
  if (!id) return null;
  return SECT_DEFINITIONS.find((s) => s.id === id) || null;
}

export function getSectRankMeta(id?: SectRankId | null): SectRankMeta {
  return SECT_RANKS.find((r) => r.id === id) || SECT_RANKS[0];
}

export const SECT_MISSIONS: SectMissionDefinition[] = [
  {
    id: 'mission_herb_patrol',
    title: 'เก็บสมุนไพรและตรวจตราเขตนอกสำนัก',
    tier: 'easy',
    tierLabel: 'ระดับต้น',
    minRankOrder: 1,
    minRealmIndex: 0,
    description: 'เดินตรวจค่ายกลรอบเชิงเขาและรวบรวมหญ้าวิญญาณส่งเข้าคลังสำนัก',
    contributionReward: 45,
    stonesReward: 4,
    silverReward: 35,
    fameReward: 4,
    bonusItemId: 'herb_spirit_grass',
    failDamage: 6,
  },
  {
    id: 'mission_scripture_copy',
    title: 'คัดลอกและชำระคัมภีร์หอตำรา',
    tier: 'easy',
    tierLabel: 'ระดับต้น',
    minRankOrder: 1,
    minRealmIndex: 0,
    description: 'ช่วยผู้อาวุโสจัดระเบียบคัมภีร์ฝึกปราณในหอคัมภีร์ของสำนัก',
    contributionReward: 50,
    stonesReward: 5,
    silverReward: 40,
    fameReward: 5,
    failDamage: 4,
  },
  {
    id: 'mission_escort_caravan',
    title: 'คุ้มกันขบวนหินวิญญาณประจำมณฑล',
    tier: 'medium',
    tierLabel: 'ระดับกลาง',
    minRankOrder: 2,
    minRealmIndex: 3,
    description: 'อารักขาขบวนขนส่งหินวิญญาณและโอสถของสำนักฝ่าเส้นทางโจรป่า',
    contributionReward: 95,
    stonesReward: 10,
    silverReward: 95,
    fameReward: 10,
    bonusItemId: 'ore_azure_iron',
    failDamage: 14,
  },
  {
    id: 'mission_array_repair',
    title: 'ซ่อมแซมค่ายกลวิญญาณแนวหน้า',
    tier: 'medium',
    tierLabel: 'ระดับกลาง',
    minRankOrder: 3,
    minRealmIndex: 6,
    description: 'ใช้ปราณและปัญญาซ่อมแซมเสาค่ายกลป้องกันสำนักจากการรบกวนของสัตว์อสูร',
    contributionReward: 120,
    stonesReward: 14,
    silverReward: 120,
    fameReward: 14,
    bonusItemId: 'pill_qi_gathering',
    failDamage: 16,
  },
  {
    id: 'mission_hunt_demon_beast',
    title: 'ปราบปรามจ้าวอสูรระดับสูงที่รุกล้ำแดน',
    tier: 'hard',
    tierLabel: 'ระดับสูง',
    minRankOrder: 4,
    minRealmIndex: 12,
    description: 'นำทีมศิษย์บุกรังจ้าวอสูรเพื่อชิงแก่นอสูรและปกป้องเกียรติภูมิสำนัก',
    contributionReward: 210,
    stonesReward: 28,
    silverReward: 260,
    fameReward: 26,
    bonusItemId: 'treasure_beast_core',
    failDamage: 24,
  },
  {
    id: 'mission_secret_envoy',
    title: 'ราชทูตสำนักบุกรอยแยกมิติสุริยคราส',
    tier: 'hard',
    tierLabel: 'ระดับสูงสุด',
    minRankOrder: 5,
    minRealmIndex: 18,
    description: 'สำรวจรอยแยกโบราณและเก็บกู้มรดกวิญญาณให้หอสมบัติสำนัก',
    contributionReward: 310,
    stonesReward: 48,
    silverReward: 420,
    fameReward: 40,
    bonusItemId: 'pill_golden_lotus',
    failDamage: 30,
  },
];

export const SECT_TREASURY_OFFERS: SectTreasuryOffer[] = [
  {
    id: 'sect_offer_stones',
    name: 'เบิกหินวิญญาณคลังสำนัก (12 ก้อน)',
    kind: 'stones',
    stonesAmount: 12,
    contributionCost: 100,
    minRankOrder: 1,
    description: 'แลกแต้มคุณูปการเป็นหินวิญญาณ 12 ก้อนสำหรับฝึกตนหรือหลอมโอสถ',
  },
  {
    id: 'sect_offer_foundation_pill',
    name: 'โอสถสร้างฐานปราณ',
    kind: 'item',
    targetId: 'pill_foundation_dew',
    quantity: 1,
    contributionCost: 95,
    minRankOrder: 2,
    description: 'โอสถช่วยทะลวงขั้นพลัง (+15% โอกาสทะลวงขั้น)',
  },
  {
    id: 'sect_offer_moon_slash_tech',
    name: 'เคล็ดวิชาเพลงกระบี่เสี้ยวจันทร์',
    kind: 'technique',
    targetId: 'tech_moon_slash',
    contributionCost: 140,
    minRankOrder: 1,
    allowedSectIds: ['moon_sword'],
    description: 'วิชาเพลงกระบี่พื้นฐานประจำสำนักกระบี่จันทรา เพิ่มกายาและพลังต่อสู้',
  },
  {
    id: 'sect_offer_moon_manual',
    name: 'คัมภีร์กระบี่จันทราลับ',
    kind: 'item',
    targetId: 'manual_moon_sword',
    quantity: 1,
    contributionCost: 260,
    minRankOrder: 2,
    allowedSectIds: ['moon_sword'],
    description: 'เคล็ดวิชาประจำสำนักกระบี่จันทรา ปลดล็อกวิชาเพลงกระบี่เจ็ดดารา',
  },
  {
    id: 'sect_offer_lotus_manual',
    name: 'คัมภีร์หุบเขาโอสถหมื่นบุปผา',
    kind: 'item',
    targetId: 'manual_lotus_alchemy',
    quantity: 1,
    contributionCost: 260,
    minRankOrder: 2,
    allowedSectIds: ['alchemy_valley'],
    description: 'คัมภีร์ประจำหุบเขาโอสถ ปลดล็อกวิชาเพลิงบัวมรกต',
  },
  {
    id: 'sect_offer_stone_skin_tech',
    name: 'เคล็ดวิชากายาศิลาเหล็กไหล',
    kind: 'technique',
    targetId: 'tech_stone_skin',
    contributionCost: 240,
    minRankOrder: 2,
    allowedSectIds: ['iron_earth'],
    description: 'เรียนรู้เคล็ดวิชากายาศิลาเหล็กไหลโดยตรง เพิ่มกายาและจิตใจมหาศาล',
  },
  {
    id: 'sect_offer_crimson_saber',
    name: 'ดาบโลหิตสุริยัน',
    kind: 'item',
    targetId: 'weapon_crimson_saber',
    quantity: 1,
    contributionCost: 150,
    minRankOrder: 2,
    allowedSectIds: ['crimson_sun'],
    description: 'ศาสตราประจำนิกายเพลิงสุริยัน เพิ่มพลังโจมตีสายดุดัน',
  },
  {
    id: 'sect_offer_golden_lotus',
    name: 'บัวทองกลั่นปราณ',
    kind: 'item',
    targetId: 'pill_golden_lotus',
    quantity: 1,
    contributionCost: 340,
    minRankOrder: 4,
    description: 'โอสถทิพย์หายาก ฟื้นฟูและเพิ่มปราณระดับสูง',
  },
  {
    id: 'sect_offer_star_breakthrough',
    name: 'โอสถดาราทะลวงฟ้า',
    kind: 'item',
    targetId: 'pill_star_breakthrough',
    quantity: 1,
    contributionCost: 310,
    minRankOrder: 4,
    description: 'โอสถระดับตำนานสำหรับผู้อาวุโส ใช้ฝ่าด่านทัณฑ์สวรรค์ขั้นสูง',
  },
  {
    id: 'sect_offer_eclipse_manual',
    name: 'คัมภีร์โคจรดาราคราสระดับฟ้า',
    kind: 'item',
    targetId: 'manual_eclipse_sky',
    quantity: 1,
    contributionCost: 750,
    minRankOrder: 4,
    description: 'คัมภีร์ชั้นสูงช่วยเสริมโอกาสทะลวงขั้นและปลดล็อกวิชาโคจรสุริยคราส',
  },
  {
    id: 'sect_offer_longevity_peach',
    name: 'ท้อสวรรค์อายุยืนหมื่นปี',
    kind: 'item',
    targetId: 'pill_longevity_peach',
    quantity: 1,
    contributionCost: 650,
    minRankOrder: 5,
    description: 'ผลไม้วิเศษแห่งคลังลับสำนัก เพิ่มอายุขัยสูงสุดอย่างถาวร',
  },
];

export const DYNASTY_PEERAGE_LABELS: Record<DynastyPeerageId, string> = {
  none: 'สามัญชนนอกราชวงศ์',
  duke: 'ท่านกั๋วกง (เจ้าพระยาผู้ทรงอำนาจ)',
  prince: 'องค์ชาย / องค์หญิง',
  crown_heir: 'องค์รัชทายาท (ไท่จื่อ)',
  regent: 'อ๋องผู้สำเร็จราชการแผ่นดิน',
  monarch: 'องค์จักรพรรดิ / จักรพรรดินี',
  immortal_sovereign: 'มหาจักรพรรดิเซียนคุ้มครองราชวงศ์',
};

export interface DynastyEdictDefinition {
  id: 'tax_cut' | 'levy_tax' | 'drill_army' | 'purge_corrupt';
  title: string;
  description: string;
  treasuryCost: number;
  effectSummary: string;
}

export const DYNASTY_EDICTS: DynastyEdictDefinition[] = [
  {
    id: 'tax_cut',
    title: 'ลดส่วยภาษีบำรุงราษฎร์',
    description: 'งดเก็บส่วยในเขตทุรกันดารและเปิดโรงทานทั่วราชอาณาจักร',
    treasuryCost: 250,
    effectSummary: '+12 ความผาสุก · +6 เสถียรภาพ · +5 อาณัติสวรรค์',
  },
  {
    id: 'levy_tax',
    title: 'จัดเก็บภาษีพาณิชย์พิเศษ',
    description: 'เก็บภาษีจากคาราวานการค้าและเหมืองหลวงเข้าพระคลังอย่างเต็มอัตรา',
    treasuryCost: 0,
    effectSummary: '+480 ตำลึงพระคลัง · -8 ความผาสุก · -3 เสถียรภาพ',
  },
  {
    id: 'drill_army',
    title: 'ซ้อมรบทัพหลวงและเสริมปราการ',
    description: 'เกณฑ์กำลังบำรุงกองทัพและเสริมอาวุธให้แม่ทัพประจำชายแดน',
    treasuryCost: 300,
    effectSummary: '+12 แสนยานุภาพ · +30 พลังกองทัพ · +6 เสถียรภาพ',
  },
  {
    id: 'purge_corrupt',
    title: 'ชำระล้างขุนนางกังฉินและปราบกบฏ',
    description: 'ส่งองครักษ์เสื้อแพรตรวจสอบบัญชีขุนนางและกระชับความภักดีแม่ทัพ',
    treasuryCost: 200,
    effectSummary: '+10 อาณัติสวรรค์ · +8 เสถียรภาพ · +10% ความภักดีแม่ทัพ',
  },
];

export function getTitleById(id: string): TitleDefinition | undefined {
  if (!id) return undefined;
  return TITLES.find((t) => t.id === id);
}

export interface AdminLevelMeta {
  level: AdminLevel;
  name: string;
  badge: string;
  summary: string;
}

export const ADMIN_LEVEL_INFO: AdminLevelMeta[] = [
  {
    level: 0,
    name: 'ผู้เล่นทั่วไป',
    badge: '',
    summary: 'เล่นเกมและส่งตั๋วแจ้งปัญหาได้ตามปกติ (ไม่มีฉายาแอดมิน)',
  },
  {
    level: 1,
    name: 'ผู้ช่วย Admin',
    badge: 'ผู้ช่วย Admin',
    summary: 'มีฉายาผู้ช่วย Admin และเข้าถึงระบบตั๋ว (ไม่มีแผง Admin)',
  },
  {
    level: 2,
    name: 'Admin',
    badge: 'Admin',
    summary: 'ฉายา Admin · ระบบตั๋ว + แก้ไขข้อมูลตัวละครของตนเองได้เท่านั้น',
  },
  {
    level: 3,
    name: 'Admin',
    badge: 'Admin',
    summary: 'ฉายา Admin · แก้ไขโปรไฟล์ผู้เล่นอื่นได้ (ห้ามแก้ Admin และห้ามแต่งตั้ง Admin)',
  },
  {
    level: 4,
    name: 'Admin',
    badge: 'Admin',
    summary: 'ฉายา Admin · เสกของ · แบน/เตะ/หมดเวลา/ประกาศ · เช็คข้อมูลและ Log เบื้องต้น',
  },
  {
    level: 5,
    name: 'ซีเนียร์ Admin',
    badge: 'ซีเนียร์ Admin',
    summary: 'ฉายาซีเนียร์ Admin · เสกของ · เช็คข้อมูลและ Log ละเอียด · แบน/เตะ/หมดเวลา/ประกาศ',
  },
  {
    level: 6,
    name: 'หัวหน้า Admin',
    badge: 'หัวหน้า Admin',
    summary: 'ฉายาหัวหน้า Admin · สิทธิ์ระดับซีเนียร์ครบ + แต่งตั้ง Admin สูงสุด Lv.5',
  },
  {
    level: 7,
    name: 'รอง Project',
    badge: 'รอง Project',
    summary: 'ฉายารอง Project · ปรับแก้/เสกพลัง/จัดการทุกอย่างเหมือน Lv.8 + แต่งตั้งได้ถึง Lv.6',
  },
  {
    level: 8,
    name: 'เจ้าของ Project',
    badge: 'เจ้าของ Project',
    summary: 'ฉายาเจ้าของ Project · สิทธิ์สูงสุด เสกได้ทุกอย่างและแต่งตั้งได้ถึง Lv.7',
  },
];

export interface VisualEffectMeta {
  id: VisualEffectId;
  name: string;
  color: string;
  description: string;
}

export const VISUAL_EFFECTS: VisualEffectMeta[] = [
  {
    id: 'effect_celestial_lightning',
    name: 'ทัณฑ์สายฟ้าดาราคราม',
    color: '#6CE5FF',
    description: 'สายฟ้าเซียนสีครามฟาดวนรอบกายตลอดเวลา',
  },
  {
    id: 'effect_golden_lotus',
    name: 'บัวทองหมื่นกลีบ',
    color: '#FFE07D',
    description: 'กลีบบัวทองคำและประกายสวรรค์ลอยประดับรอบแท่นฝึก',
  },
  {
    id: 'effect_crimson_sword_aura',
    name: 'ปราณกระบี่หมื่นเล่ม',
    color: '#FF7B5C',
    description: 'กระบี่วิญญาณจิ๋วโคจรรอบกายพร้อมรำลึกปราณกระบี่',
  },
  {
    id: 'effect_void_eclipse',
    name: 'ออร่าสุริยคราสทมิฬ',
    color: '#C78BFF',
    description: 'วงแหวนดาราคราสและอักขระม่วงโบราณแผ่พุ่งรอบตัว',
  },
  {
    id: 'effect_jade_immortal_mist',
    name: 'ไอเซียนหยกนิรันดร์',
    color: '#78F2C0',
    description: 'หมอกปราณหยกสวรรค์พวยพุ่งเหนือระดับเซียนอมตะ',
  },
];

export interface SpiritPetMeta {
  id: SpiritPetId;
  species: 'dragon' | 'phoenix';
  name: string;
  subtitle: string;
  mountLabel: string;
  color: string;
  accentColor: string;
  description: string;
  eggItemId: string;
  awakeningStoneCost: number;
  awakeningSilverCost?: number;
  awakeningDiscountedStones?: number;
  awakeningSummary: string;
  acquisitionPaths: string[];
  abilityHighlights: string[];
  baseStats: Partial<Record<StatKey, number>>;
  perLevelStats: Partial<Record<StatKey, number>>;
  qiBonusPct: number;
  travelSpeedBonusPct: number;
  breakthroughBonusPct: number;
  damageReductionPct: number;
  silverIncomeBonusPct: number;
  alchemyBonusPct: number;
  monthlyHealBase: number;
  lifespanBonusYears: number;
  hasNirvanaRevive: boolean;
  activeSkillName: string;
  activeSkillDesc: string;
  petReactionLines: string[];
}

export const SPIRIT_PETS: SpiritPetMeta[] = [
  {
    id: 'pet_crimson_dragon',
    species: 'dragon',
    name: 'มังกรเพลิงแดงเกล็ดทอง',
    subtitle: 'สัตว์เทพมังกรชาด · สายต่อสู้ & ปราณเพลิง',
    mountLabel: 'ขี่มังกรเพลิงแดงเหาะเหิน',
    color: '#C81E1E',
    accentColor: '#F59E0B',
    description:
      'มังกรโบราณเกล็ดสีแดงชาดท้องทองคำ เขามังกรทองสง่างาม เดิน ยืน บิน นอนเคียงข้าง และแปลงเป็นพาหนะขี่เหาะเหินข้ามฟ้า',
    eggItemId: 'item_crimson_dragon_egg',
    awakeningStoneCost: 80,
    awakeningDiscountedStones: 50,
    awakeningSummary: 'ขั้นสร้างรากฐาน (ขั้น 10+) หรือ กายา ≥ 40 + 80 หินวิญญาณ (พรสวรรค์สหายอสูรเหลือ 50 หิน)',
    acquisitionPaths: [
      'ฟัก «ไข่ศิลามังกรเพลิงโลหิต» ที่พบจากการผจญภัย ณ หุบเหวโลหิตอสูร / ป่าม่วงโบราณ',
      'ชิงประมูลไข่ศิลามังกรจากหอประมูลเมืองหลวง / หอประมูลลับ หรือซื้อจากหอสมบัติ',
      'ทำพิธีปลุกวิญญาณมังกรในหน้านี้เมื่อบรรลุขั้นสร้างรากฐาน (10+) หรือ กายา ≥ 40 พร้อมหินวิญญาณ 80 ก้อน',
    ],
    abilityHighlights: [
      'พาหนะเหาะเหิน: ขี่มังกรเพลิงเดินทางเร็วขึ้น +50% และบินได้ในลานชุมนุมทันที',
      'เสริมพลัง: +10 กายา, +8 จิตใจ (เติบโตเพิ่มตามเลเวลความผูกพัน Lv.1–10)',
      'ปราณมังกรเพลิง: ความเร็วฝึกปราณ +18% (สูงสุด +27%) และลดความเสียหายจากการบาดเจ็บ/ทัณฑ์สวรรค์ -25%',
      'พลังประจำปี «เพลิงมังกรชำระกาย»: ฟื้นสุขภาพ +25, กายา +2 ถาวร และเติมปราณตามขอบเขต',
    ],
    baseStats: { body: 10, mind: 8 },
    perLevelStats: { body: 2, mind: 1 },
    qiBonusPct: 18,
    travelSpeedBonusPct: 50,
    breakthroughBonusPct: 4,
    damageReductionPct: 25,
    silverIncomeBonusPct: 0,
    alchemyBonusPct: 0,
    monthlyHealBase: 1,
    lifespanBonusYears: 0,
    hasNirvanaRevive: false,
    activeSkillName: 'เพลิงมังกรชำระกาย',
    activeSkillDesc: 'ปล่อยเปลวเพลิงมังกรชำระชีพจร: ฟื้นสุขภาพ +25, กายา +2 ถาวร และเติมปราณ 12% ของขอบเขต (ปีละ 1 ครั้ง)',
    petReactionLines: [
      'มังกรเพลิงแดงคำรามเบาๆ อย่างพึงพอใจ เปลวไฟสีทองแลบออกจากแผงคออบอุ่นไปทั่วกาย!',
      'มันโน้มเขามังกรทองลงมาถูไหล่ท่านอย่างเชื่องช้า พลางกระพือเกล็ดชาดส่องประกายระยิบระยับ',
      'มังกรชาดขดตัวพ่นควันเพลิงหอมกรุ่นรอบตัวท่าน ช่วยกระตุ้นสายเลือดและลมปราณให้ไหลคล่อง!',
    ],
  },
  {
    id: 'pet_golden_dragon',
    species: 'dragon',
    name: 'มังกรทองจักรพรรดิ',
    subtitle: 'สัตว์เทพมังกรทอง · สายบารมี วาสนา & ทะลวงขั้น',
    mountLabel: 'ขี่มังกรทองเหาะเหิน',
    color: '#EAB308',
    accentColor: '#EA580C',
    description:
      'มังกรสวรรค์เกล็ดทองอร่ามแผงคอเพลิงส้มแดง เปี่ยมรัศมีจักรพรรดิเซียน มีท่าเดิน ยืน บิน นอน และให้ผู้เล่นขี่กลางเวหา',
    eggItemId: 'item_golden_dragon_seal',
    awakeningStoneCost: 120,
    awakeningSilverCost: 1500,
    awakeningDiscountedStones: 80,
    awakeningSummary:
      'เชื้อพระวงศ์ / ขุนนางขั้น 3 ขึ้นไป / พ่อค้าขั้น 4+ / เซียนขั้นแก่นทองคำ (19+) + 120 หินวิญญาณ (หรือ 1,500 ตำลึงสำหรับสายโลกียะ)',
    acquisitionPaths: [
      'ใช้ «ตราอัญเชิญมังกรทองจักรพรรดิ» จากเหตุการณ์นิมิตมังกรทองในพระราชวัง / เมืองหลวง',
      'ชิงประมูลตราอัญเชิญในหอประมูลเมืองหลวง / หอประมูลลับ หรือซื้อจากหอสมบัติ',
      'ทำพิธีอัญเชิญในหน้านี้เมื่อเป็นเชื้อพระวงศ์ / ขุนนางขั้น 3+ / พ่อค้าขั้น 4+ / เซียนแก่นทองคำขึ้นไป',
    ],
    abilityHighlights: [
      'พาหนะจักรพรรดิ: ขี่มังกรทองเหาะข้ามทวีปเร็วขึ้น +65% แผ่รัศมีทองสง่างามทั้งในฉากและลานชุมนุม',
      'เสริมบารมี: +10 เสน่ห์, +8 ปัญญา, +8 โชค (เติบโตสูงสุด Lv.10)',
      'วาสนาทองคำ: รายได้เงินตำลึง/การค้า/เบี้ยหวัด +25%, เร่งปราณ +12% และเพิ่มโอกาสทะลวงขั้น +12% (สูงสุด +18%)',
      'พลังประจำปี «บารมีมังกรทองประทานพร»: รับตำลึงพิเศษ, ชื่อเสียง +35 และบัฟโอกาสทะลวงขั้น +6%',
    ],
    baseStats: { charm: 10, wisdom: 8, luck: 8 },
    perLevelStats: { charm: 2, wisdom: 1, luck: 1 },
    qiBonusPct: 12,
    travelSpeedBonusPct: 65,
    breakthroughBonusPct: 12,
    damageReductionPct: 10,
    silverIncomeBonusPct: 25,
    alchemyBonusPct: 0,
    monthlyHealBase: 1,
    lifespanBonusYears: 10,
    hasNirvanaRevive: false,
    activeSkillName: 'บารมีมังกรทองประทานพร',
    activeSkillDesc: 'แผ่รัศมีจักรพรรดิดึงดูดโชคลาภ: รับตำลึงพิเศษ (+80 ถึง +260), ชื่อเสียง +35 และโอกาสทะลวงขั้น +6% (ปีละ 1 ครั้ง)',
    petReactionLines: [
      'มังกรทองจักรพรรดิชูเศียรส่งเสียงกังวานดุจระฆังสวรรค์ แสงทองสาดส่องนำพาวาสนาอันยิ่งใหญ่!',
      'เกล็ดทองคำสะท้อนแสงตะวันระยับตา มังกรทองหมุนวนเหนือศีรษะท่านราวถวายความเคารพแด่จอมคน',
      'ประกายทองจากหนวดมังกรลอยละล่องลงสู่ฝ่ามือ ทำให้จิตใจปลอดโปร่งเปี่ยมสง่าราศี!',
    ],
  },
  {
    id: 'pet_vermilion_phoenix',
    species: 'phoenix',
    name: 'หงส์เพลิงฟีนิกซ์อมตะ',
    subtitle: 'สัตว์เทพวิหคเพลิง · สายฟื้นฟู โอสถ & คืนชีพนิพพาน',
    mountLabel: 'ขี่หงส์เพลิงเหาะเหิน',
    color: '#F97316',
    accentColor: '#FDE047',
    description:
      'ฟีนิกซ์อมตะปีกเพลิงทองชาดหางริ้วไฟเรืองรอง มีท่ายืน เดินซ้ายขวา บิน นอน และกางปีกให้ผู้เล่นขี่ทะยานเมฆแทนกระบี่เหาะ',
    eggItemId: 'item_phoenix_nirvana_egg',
    awakeningStoneCost: 100,
    awakeningDiscountedStones: 65,
    awakeningSummary:
      'ขั้นสร้างรากฐานปลาย (ขั้น 12+) หรือ นักปรุงโอสถระดับ 3+ หรือ จิตใจ ≥ 42 + 100 หินวิญญาณ (นักปรุงโอสถ/สหายอสูรเหลือ 65 หิน)',
    acquisitionPaths: [
      'ฟัก «ไข่นิพพานหงส์เพลิงอมตะ» ที่พบจากเหตุการณ์หงส์เพลิงนิพพาน ณ หุบเขาโอสถ / แดนสุริยคราส / สำนักเมฆจันทรา',
      'ชิงประมูลไข่นิพพานจากหอประมูลเมืองหลวง / หอประมูลลับ หรือซื้อจากหอสมบัติ',
      'ทำพิธีปลุกเพลิงนิพพานในหน้านี้เมื่อบรรลุขั้น 12+ / นักปรุงโอสถระดับ 3+ / จิตใจ ≥ 42 พร้อมหินวิญญาณ 100 ก้อน',
    ],
    abilityHighlights: [
      'พาหนะวิหคเพลิง: ขี่หงส์เพลิงทะยานเมฆเร็วขึ้น +55% และกางปีกบินในลานชุมนุมทันที',
      'เสริมปัญญาและจิตวิญญาณ: +10 จิตใจ, +8 ปัญญา, +6 โชค (เติบโตสูงสุด Lv.10)',
      'เพลิงโอสถและอายุขัย: ฟื้นสุขภาพอัตโนมัติทุกเดือน (+4 ถึง +10), ปรุงโอสถสำเร็จ +18%, เร่งปราณ +15%, ยืดอายุขัย +20 ปี!',
      'ปาฏิหาริย์นิพพานคืนชีพ: เมื่อบาดเจ็บถึงชีวิตหรือพ่ายแพ้ทัณฑ์สวรรค์ หงส์เพลิงจะชุบชีวิตทันทีพร้อมฟื้นสุขภาพ 65% (รีเซ็ตทุก 15 ปี)',
    ],
    baseStats: { mind: 10, wisdom: 8, luck: 6 },
    perLevelStats: { mind: 2, wisdom: 1, luck: 1 },
    qiBonusPct: 15,
    travelSpeedBonusPct: 55,
    breakthroughBonusPct: 6,
    damageReductionPct: 12,
    silverIncomeBonusPct: 0,
    alchemyBonusPct: 18,
    monthlyHealBase: 4,
    lifespanBonusYears: 20,
    hasNirvanaRevive: true,
    activeSkillName: 'เปลวเพลิงนิพพานหล่อเลี้ยงชีวา',
    activeSkillDesc: 'โอบอุ้มด้วยเพลิงบริสุทธิ์: ฟื้นสุขภาพเต็ม 100%, สุขภาพสูงสุด +6 ถาวร, ปราณ +10% และ EXP ปรุงโอสถ +40 (ปีละ 1 ครั้ง)',
    petReactionLines: [
      'หงส์เพลิงอมตะกางปีกเพลิงทองขับขานเสียงกังวานไพเราะ ละอองไฟอันอ่อนโยนช่วยสมานความเหนื่อยล้าจนหมดสิ้น!',
      'วิหคเพลิงเอียงหัวแนบแก้มท่านอย่างอ่อนโยน ขนหางสีชาดเปล่งแสงนิพพานอบอุ่นหัวใจ',
      'หงส์เพลิงโผบินวนรอบกายท่านทิ้งกลีบเพลิงสีทองโปรยปราย ราวกับอวยพรให้อายุยืนยาวหมื่นปี!',
    ],
  },
];

export function getSpiritPetById(petId?: SpiritPetId | null): SpiritPetMeta | undefined {
  if (!petId) return undefined;
  return SPIRIT_PETS.find((p) => p.id === petId);
}

export interface LocationExpedition {
  locationId: LocationId;
  questTitle: string;
  questSubtitle: string;
  arrivalEventId: string;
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
  sceneOverride: 'cave' | 'ruins' | 'auction' | 'exam_hall' | 'throne_hall' | 'meadow' | null;
}

export const LOCATION_EXPEDITIONS: Record<LocationId, LocationExpedition> = {
  village: {
    locationId: 'village',
    questTitle: 'สำรวจถ้ำลับท้ายหมู่บ้าน',
    questSubtitle: 'ตามรอยสายปราณประหลาดเข้าไปในถ้ำหินหลังเขาเมฆาอรุณ',
    arrivalEventId: 'evt_treasure_cave_expedition',
    sceneType: 'cave',
    sceneOverride: 'cave',
  },
  bamboo_academy: {
    locationId: 'bamboo_academy',
    questTitle: 'อภิปรายตำรา ณ ศาลาไผ่เขียว',
    questSubtitle: 'ร่วมถกศาสตร์การปกครองและปรัชญากับเหล่าบัณฑิตอาวุโส',
    arrivalEventId: 'evt_bamboo_academy_debate',
    sceneType: 'academy',
    sceneOverride: 'exam_hall',
  },
  moon_sect: {
    locationId: 'moon_sect',
    questTitle: 'ท้าทดสอบศิลาจารึกกระบี่',
    questSubtitle: 'มุ่งสู่ลานศิลาโบราณเพื่อถอดรหัสปราณกระบี่จันทรา',
    arrivalEventId: 'evt_ancient_stele',
    sceneType: 'sect',
    sceneOverride: null,
  },
  alchemy_valley: {
    locationId: 'alchemy_valley',
    questTitle: 'เก็บสมุนไพรในถ้ำหมอกเขียว',
    questSubtitle: 'มุดเข้าโพรงหินชื้นกลางหุบเขาเพื่อตามหาบัวมรกตและแร่วิญญาณ',
    arrivalEventId: 'evt_spirit_ore_vein',
    sceneType: 'cave',
    sceneOverride: 'cave',
  },
  golden_capital: {
    locationId: 'golden_capital',
    questTitle: 'เข้าร่วมหอประมูลดารา',
    questSubtitle: 'เดินทางสู่หอประมูลใหญ่แห่งเมืองดาราทองเพื่อชิงสมบัติล้ำค่า',
    arrivalEventId: 'evt_starlight_auction',
    sceneType: 'capital',
    sceneOverride: 'auction',
  },
  royal_bedchamber: {
    locationId: 'royal_bedchamber',
    questTitle: 'เข้าเฝ้า ณ ท้องพระโรงมังกรทอง',
    questSubtitle: 'ก้าวออกจากตำหนักบรรทมเข้าสู่ท้องพระโรงเพื่อหยั่งเชิงราชสำนักและเหล่าพี่น้อง',
    arrivalEventId: 'evt_imperial_throne_audience',
    sceneType: 'palace',
    sceneOverride: 'throne_hall',
  },
  imperial_palace: {
    locationId: 'imperial_palace',
    questTitle: 'เข้าเฝ้า ณ ท้องพระโรงมังกรทอง',
    questSubtitle: 'เดินเข้าสู่ท้องพระโรงเพื่อหยั่งเชิงราชสำนัก เสด็จพ่อ และเหล่าพี่น้อง',
    arrivalEventId: 'evt_imperial_throne_audience',
    sceneType: 'palace',
    sceneOverride: 'throne_hall',
  },
  purple_forest: {
    locationId: 'purple_forest',
    questTitle: 'บุกถ้ำสมบัติหมอกคราม',
    questSubtitle: 'ออกล่าและบุกถ้ำอสูรลึกลับเพื่อค้นหาหีบสมบัติของจอมยุทธ์โบราณ',
    arrivalEventId: 'evt_treasure_cave_expedition',
    sceneType: 'cave',
    sceneOverride: 'cave',
  },
  crimson_abyss: {
    locationId: 'crimson_abyss',
    questTitle: 'บุกแท่นศิลาหุบเหวโลหิต',
    questSubtitle: 'ฝ่าม่านหมอกทมิฬสู่แท่นศิลาผลึกเลือดเพื่อช่วงชิงปราณมารบริสุทธิ์',
    arrivalEventId: 'evt_crimson_abyss_altar',
    sceneType: 'abyss',
    sceneOverride: 'ruins',
  },
  eclipse_realm: {
    locationId: 'eclipse_realm',
    questTitle: 'สำรวจวิหารทวนจอมคราส',
    questSubtitle: 'ก้าวเข้าสู่โบราณสถานต้องห้ามใต้จันทราสีเลือด',
    arrivalEventId: 'evt_eclipse_halberd_vault',
    sceneType: 'eclipse',
    sceneOverride: 'ruins',
  },
};

// ============================================================
// WAY OF XIAN LIFECYCLE, STAGE FOCUS, PERSONALITY & BALANCE
// ============================================================

export interface LifeStageMeta {
  id: LifeStageId;
  label: string;
  summary: string;
}

export const LIFE_STAGE_META: Record<LifeStageId, LifeStageMeta> = {
  baby: {
    id: 'baby',
    label: 'ทารก',
    summary: 'วัยเริ่มต้นของชีวิต ซึมซับความรักและการดูแลจากครอบครัว',
  },
  child: {
    id: 'child',
    label: 'เด็ก',
    summary: 'ช่วงวัยเยาว์ที่ร่างกายและปัญญาเติบโตไวที่สุดในชีวิตมนุษย์',
  },
  teen: {
    id: 'teen',
    label: 'วัยรุ่น',
    summary: 'เตรียมพร้อมก้าวสู่การตรวจสอบรากปราณและการเลือกเส้นทางชีวิต',
  },
  young: {
    id: 'young',
    label: 'หนุ่มสาว',
    summary: 'วัยแห่งความมุ่งมั่น ออกผจญภัย สร้างฐานะ และเริ่มเดินบนวิถีเซียนหรือราชสำนัก',
  },
  middle: {
    id: 'middle',
    label: 'วัยกลางคน',
    summary: 'ช่วงเวลาแห่งความมั่นคง หลอมรวมประสบการณ์และสานต่อความสำเร็จ',
  },
  old: {
    id: 'old',
    label: 'วัยชรา',
    summary: 'สังขารเริ่มร่วงโรยตามกาลเวลา หากไม่บรรลุขั้นเซียนต้องถนอมกายใจ',
  },
  dying: {
    id: 'dying',
    label: 'ใกล้สิ้นอายุขัย',
    summary: 'ช่วงบั้นปลายของชีวิต เผชิญความจริงแห่งสังขารและสั่งสมบารมีครั้งสุดท้าย',
  },
};

export function getLifeStageForAge(ageYears: number, maxLifespan: number): LifeStageId {
  if (ageYears < 3) return 'baby';
  if (ageYears < 10) return 'child';
  if (ageYears < 16) return 'teen';
  const ratio = maxLifespan > 0 ? ageYears / maxLifespan : 0.25;
  if (ratio < 0.3) return 'young';
  if (ratio < 0.7) return 'middle';
  if (ratio < 0.9) return 'old';
  return 'dying';
}

export interface LifeFocusDefinition {
  id: LifeFocusId;
  label: string;
  description: string;
  stages: LifeStageId[];
  primaryStats: StatKey[];
  cultivatorOnly?: boolean;
  demonicOnly?: boolean;
}

export const LIFE_FOCUS_DEFINITIONS: LifeFocusDefinition[] = [
  {
    id: 'study',
    label: 'ศึกษาเล่าเรียน',
    description: 'เน้นฝึกปัญญาและอ่านตำรา เพิ่มโอกาสเกิดเหตุการณ์ความรู้และการสอบขุนนาง',
    stages: ['child', 'teen', 'young', 'middle'],
    primaryStats: ['wisdom'],
  },
  {
    id: 'body',
    label: 'ฝึกร่างกาย',
    description: 'หมั่นฝึกพละกำลังและวรยุทธ์ เพิ่มค่ากายาและสุขภาพให้แข็งแกร่ง',
    stages: ['child', 'teen', 'young', 'middle'],
    primaryStats: ['body'],
  },
  {
    id: 'mind',
    label: 'ฝึกจิตสมาธิ',
    description: 'หลอมรวมจิตใจให้แน่วแน่ เพิ่มจิตใจและเสริมความนิ่งเมื่อทะลวงขั้นพลัง',
    stages: ['teen', 'young', 'middle', 'old'],
    primaryStats: ['mind'],
  },
  {
    id: 'social',
    label: 'ผูกมิตรพบปะผู้คน',
    description: 'คบหาสหายและผู้หลักผู้ใหญ่ เพิ่มเสน่ห์ ชื่อเสียง และโอกาสพบผู้คน',
    stages: ['child', 'teen', 'young', 'middle', 'old', 'dying'],
    primaryStats: ['charm'],
  },
  {
    id: 'wealth',
    label: 'หาเงินสร้างฐานะ',
    description: 'ขยันค้าขายและรับจ้างสะสมตำลึง เพิ่มรายได้และเหตุการณ์โชคลาภการค้า',
    stages: ['teen', 'young', 'middle', 'old'],
    primaryStats: ['luck', 'charm'],
  },
  {
    id: 'adventure',
    label: 'ออกผจญภัย',
    description: 'แสวงหาวาสนานอกหมู่บ้าน เพิ่มโชคลาภและโอกาสพบเหตุการณ์ประหลาด',
    stages: ['teen', 'young', 'middle'],
    primaryStats: ['luck', 'body'],
  },
  {
    id: 'cultivation',
    label: 'ทุ่มเทฝึกตน',
    description: 'มุ่งหน้าบนวิถีเซียนอย่างจริงจัง เร่งความก้าวหน้าปราณและจิตสมาธิ',
    stages: ['child', 'teen', 'young', 'middle', 'old', 'dying'],
    primaryStats: ['mind', 'wisdom'],
    cultivatorOnly: true,
  },
  {
    id: 'virtue',
    label: 'ทำความดีช่วยเหลือผู้อื่น',
    description: 'สั่งสมกุศลและความดีงาม ช่วยเพิ่มความดี จิตใจดีงาม และชื่อเสียงอันบริสุทธิ์',
    stages: ['child', 'young', 'middle', 'old', 'dying'],
    primaryStats: ['charm', 'mind'],
  },
  {
    id: 'health',
    label: 'ถนอมสุขภาพ',
    description: 'พักผ่อนบำรุงสังขาร ฟื้นฟูสุขภาพและชะลอความเสื่อมโทรมในวัยชรา',
    stages: ['old', 'dying'],
    primaryStats: ['body'],
  },
  {
    id: 'family',
    label: 'เอาใจใส่ครอบครัว',
    description: 'ดูแลคนใกล้ชิดและคู่ครอง เพิ่มความสัมพันธ์และเสน่ห์อันอบอุ่น',
    stages: ['young', 'middle', 'old'],
    primaryStats: ['charm'],
  },
  {
    id: 'survival',
    label: 'เอาชีวิตรอด',
    description: 'ระมัดระวังตัวทุกย่างก้าว ลดโอกาสเจอภัยอันตรายและลดความรุนแรงจากบาดเจ็บ',
    stages: ['teen', 'young', 'middle', 'old', 'dying'],
    primaryStats: ['body', 'luck'],
  },
  {
    id: 'demonic',
    label: 'ฝึกวิชามาร',
    description: 'ทุ่มเทให้ปราณทมิฬอันดุดัน เพิ่มอัตราปราณสายมารแลกกับความเสี่ยง',
    stages: ['teen', 'young', 'middle', 'old'],
    primaryStats: ['mind', 'body'],
    cultivatorOnly: true,
    demonicOnly: true,
  },
];

export function getLifeFocusById(id?: LifeFocusId | null): LifeFocusDefinition | null {
  if (!id) return null;
  return LIFE_FOCUS_DEFINITIONS.find((f) => f.id === id) || null;
}

export function getEligibleLifeFocuses(stage: LifeStageId, state: GameState): LifeFocusDefinition[] {
  return LIFE_FOCUS_DEFINITIONS.filter((f) => {
    if (!f.stages.includes(stage)) return false;
    if (f.cultivatorOnly && !state.cultivationUnlocked) return false;
    if (f.demonicOnly && state.cultivationPath !== 'demonic') return false;
    return true;
  });
}

export interface PersonalityAxisMeta {
  key: keyof PersonalityStats;
  negativeLabel: string;
  positiveLabel: string;
  effectNote: string;
}

export const PERSONALITY_AXES_META: PersonalityAxisMeta[] = [
  {
    key: 'diligent',
    negativeLabel: 'ขี้เกียจ',
    positiveLabel: 'ขยัน',
    effectNote: 'มีผลเล็กน้อยต่ออัตราฝึกปราณและการศึกษา',
  },
  {
    key: 'kind',
    negativeLabel: 'โหดร้าย',
    positiveLabel: 'ใจดี',
    effectNote: 'แปรผันตามกรรมและความดีที่ท่านกระทำ',
  },
  {
    key: 'ambitious',
    negativeLabel: 'สันโดษ',
    positiveLabel: 'ทะเยอทะยาน',
    effectNote: 'ช่วยเพิ่มชื่อเสียงและความมุ่งมั่นในด่านสำคัญ',
  },
  {
    key: 'faithful',
    negativeLabel: 'เจ้าชู้',
    positiveLabel: 'ซื่อสัตย์',
    effectNote: 'เสริมความไว้วางใจและความสัมพันธ์กับผู้อื่น',
  },
];

// Way of Xian Age Stat Growth Curve (heo)
export function getAgeGrowthMultiplier(ageYears: number): number {
  if (ageYears <= 6) return 1.2;
  if (ageYears <= 12) return 1.0;
  if (ageYears <= 16) return 0.8;
  if (ageYears <= 25) return 0.5;
  if (ageYears <= 40) return 0.25;
  return 0.1;
}

// Realm Stat Soft-Cap Table (aligned with 4-Step cultivation progression)
export function getRealmStatCap(cultivationUnlocked: boolean, realmIndex: number): number {
  if (!cultivationUnlocked) return 100;
  if (realmIndex < 15) return Math.round(120 + realmIndex * 2.5);
  if (realmIndex < 27) return 165 + (realmIndex - 15) * 6;
  if (realmIndex < 35) return 240 + (realmIndex - 27) * 8;
  if (realmIndex < 50) return 320 + (realmIndex - 35) * 14;
  if (realmIndex < 65) return 540 + (realmIndex - 50) * 20;
  return 1200;
}

// Way of Xian Stat Soft-Cap Knee Curve (VNe: 70% knee -> smooth taper to 0.25)
export function applySoftCapKneeFactor(currentStat: number, cap: number): number {
  const safeCap = Math.max(40, cap);
  const knee = safeCap * 0.7;
  if (currentStat <= knee) return 1.0;
  if (currentStat >= safeCap) return 0.18;
  const t = (currentStat - knee) / (safeCap - knee);
  return Math.max(0.25, 1 - t * 0.75);
}

// ============================================================
// WAY OF XIAN ROYAL COURT LADDER, ACTIVITIES, COMMANDS & CRAFTS
// ============================================================

export const ROYAL_RANK_LADDER: RoyalRankMeta[] = [
  {
    tier: 1,
    maleTitle: 'องค์ชาย',
    femaleTitle: 'องค์หญิง',
    residenceName: 'ตำหนักของพระมารดา',
    residenceDesc: 'พำนักเคียงข้างพระมารดาในเขตพระราชฐานชั้นใน มีองครักษ์ประจำตำหนักคอยคุ้มกันและเรียนรู้กฎเกณฑ์ราชสำนัก',
    annualStipend: 10,
    influenceCap: 20,
    reqInfluence: 0,
    reqFavor: 0,
    reqAge: 0,
    wardrobeTier: 1,
  },
  {
    tier: 2,
    maleTitle: 'องค์ชายมีตำหนัก',
    femaleTitle: 'องค์หญิงมีตำหนัก',
    residenceName: 'ตำหนักประทับส่วนพระองค์',
    residenceDesc: 'ได้รับพระราชทานตำหนักแยกเป็นเอกเทศ สามารถเปิดรับขุนนางเข้าเฝ้า วางเครือข่าย และขอเบิกทรัพยากรจากวังหลวงได้',
    annualStipend: 30,
    influenceCap: 100,
    reqInfluence: 20,
    reqFavor: 30,
    reqAge: 16,
    wardrobeTier: 2,
  },
  {
    tier: 3,
    maleTitle: 'ชินอ๋อง',
    femaleTitle: 'องค์หญิงใหญ่',
    residenceName: 'จวนชินอ๋อง / ตำหนักองค์หญิงใหญ่',
    residenceDesc: 'มีอำนาจสั่งการขุนนางในสังกัด คุมกององครักษ์ และจัดแต่งเชื่อมสัมพันธ์ระหว่างตระกูลใหญ่ในราชสำนัก',
    annualStipend: 80,
    influenceCap: 250,
    reqInfluence: 85,
    reqFavor: 55,
    reqAge: 19,
    wardrobeTier: 3,
  },
  {
    tier: 4,
    maleTitle: 'อ๋องผู้สำเร็จราชการ',
    femaleTitle: 'องค์หญิงผู้สำเร็จราชการ',
    residenceName: 'ตำหนักว่าราชการบูรพา',
    residenceDesc: 'ได้รับพระบรมราชานุญาตให้ร่วมตรวจฎีการาชการแผ่นดินและบัญชาการขุนนางระดับสูงทุกกรมกอง',
    annualStipend: 180,
    influenceCap: 500,
    reqInfluence: 200,
    reqFavor: 72,
    reqAge: 23,
    wardrobeTier: 4,
  },
  {
    tier: 5,
    maleTitle: 'องค์รัชทายาท (ไท่จื่อ)',
    femaleTitle: 'องค์รัชทายาทหญิง',
    residenceName: 'ตำหนักบูรพา (ตงกง)',
    residenceDesc: 'ผู้สืบสันตติวงศ์อันดับหนึ่งแห่งราชวงศ์ มีอำนาจรองเพียงองค์จักรพรรดิ รอวันเถลิงถวัลยราชสมบัติ',
    annualStipend: 360,
    influenceCap: 999,
    reqInfluence: 380,
    reqFavor: 85,
    reqAge: 26,
    wardrobeTier: 5,
  },
];

export function getRoyalRankMeta(tier?: RoyalRankTier): RoyalRankMeta {
  return ROYAL_RANK_LADDER.find((r) => r.tier === (tier || 1)) || ROYAL_RANK_LADDER[0];
}

export interface RoyalMonthlyActivityDef {
  id: Exclude<RoyalMonthlyActivityId, 'auto'>;
  name: string;
  description: string;
  defaultPct: number;
  silverCost: number;
  requiresPalace?: boolean;
}

export const ROYAL_MONTHLY_ACTIVITIES: RoyalMonthlyActivityDef[] = [
  {
    id: 'audience',
    name: 'เข้าเฝ้า',
    description: 'ให้ราชสำนักเห็นหน้า ต้องอยู่ในวัง (+ความโปรดปราน +อิทธิพล)',
    defaultPct: 22,
    silverCost: 0,
    requiresPalace: true,
  },
  {
    id: 'befriend',
    name: 'ผูกมิตร',
    description: 'คบขุนนาง ขันที และนางในวัง (+เสียงสนับสนุน +ไมตรีฝ่าย)',
    defaultPct: 33,
    silverCost: 0,
  },
  {
    id: 'gifts',
    name: 'ของกำนัล',
    description: 'ส่งของกำนัลไปทั่ววัง เปลืองเงินเดือนละ 2 ตำลึง (+อิทธิพลไว)',
    defaultPct: 11,
    silverCost: 2,
  },
  {
    id: 'scheme',
    name: 'วางแผน',
    description: 'ได้อิทธิพลมากสุด แต่บางเดือนถูกจับได้ เสียความโปรดปราน',
    defaultPct: 11,
    silverCost: 0,
  },
  {
    id: 'study',
    name: 'ศึกษา',
    description: 'คัมภีร์และกฎของวัง ทำได้ทุกที่ ได้น้อยแต่ปลอดภัย (+ปัญญา)',
    defaultPct: 22,
    silverCost: 0,
  },
  {
    id: 'craft',
    name: 'งานหัตถกรรม',
    description: 'ทำของฝีมือไว้มอบหรืออวดในวัง ดูหน้างานฝีมือ',
    defaultPct: 0,
    silverCost: 0,
  },
];

export interface RoyalCommandDef {
  id: RoyalCommandId;
  name: string;
  description: string;
  influenceCost: number;
  silverCost: number;
  cooldownMonths: number;
  minRankTier: RoyalRankTier;
  lockMessage?: string;
}

export const ROYAL_COMMANDS: RoyalCommandDef[] = [
  {
    id: 'arrange_marriage',
    name: 'ส่งพี่น้องแต่งเชื่อมสัมพันธ์',
    description: 'ทูลเสนอการเสกสมรสเชื่อมสัมพันธไมตรี ลดพลังคู่แข่งบัลลังก์และเสริมเสียงขุนนางในฝ่ายท่าน',
    influenceCost: 25,
    silverCost: 20,
    cooldownMonths: 36,
    minRankTier: 3,
    lockMessage: 'ยศยังไม่สูงพอจะจัดการแต่งเชื่อมสัมพันธ์ (ต้องถึงขั้น 3 ชินอ๋อง/องค์หญิงใหญ่)',
  },
  {
    id: 'gather_intel',
    name: 'สืบข่าว',
    description: 'ส่งคนสนิทสืบความเคลื่อนไหวในตำหนักต่างๆ เพิ่มแต้มข่าวกรองช่วยเพิ่มโอกาสใส่ร้ายและวางแผน',
    influenceCost: 6,
    silverCost: 5,
    cooldownMonths: 3,
    minRankTier: 1,
  },
  {
    id: 'send_letter',
    name: 'ส่งสาส์น',
    description: 'ส่งจดหมายแสดงความกตัญญูและไมตรีจิตถึงราชบัลลังก์และขุนนางชั้นผู้ใหญ่ เพิ่มความโปรดปรานและมิตรภาพ',
    influenceCost: 3,
    silverCost: 0,
    cooldownMonths: 1,
    minRankTier: 1,
  },
  {
    id: 'summon_guard',
    name: 'เรียกองครักษ์',
    description: 'เรียกตัวองครักษ์ฝีมือดีมาประจำตำหนัก เพิ่มบริวารหรือยกระดับความภักดีของบริวารเดิม',
    influenceCost: 5,
    silverCost: 10,
    cooldownMonths: 6,
    minRankTier: 1,
  },
  {
    id: 'request_resources',
    name: 'ขอทรัพยากรจากวัง',
    description: 'ทูลขอเบิกเบี้ยเลี้ยงพิเศษและสมุนไพรบำรุงจากกรมพระคลังใน',
    influenceCost: 8,
    silverCost: 0,
    cooldownMonths: 6,
    minRankTier: 2,
    lockMessage: 'ยังไม่มีสิทธิ์ขอของจากวัง (ต้องถึงขั้น 2 มีตำหนักส่วนพระองค์)',
  },
  {
    id: 'submit_memorial',
    name: 'ถวายฎีกา',
    description: 'ถวายความเห็นเรื่องบ้านเมืองต่อเบื้องพระยุคลบาท เพิ่มความโปรดปราน ชื่อเสียง และเสียงสนับสนุน',
    influenceCost: 12,
    silverCost: 0,
    cooldownMonths: 6,
    minRankTier: 1,
  },
  {
    id: 'slander_rival',
    name: 'ใส่ร้ายคู่แข่ง',
    description: 'ปล่อยข่าวลือและหลักฐานเท็จตัดกำลังพี่น้องคู่แข่งและบั่นทอนฝ่ายตรงข้าม (เสี่ยงถูกจับได้)',
    influenceCost: 15,
    silverCost: 10,
    cooldownMonths: 12,
    minRankTier: 1,
  },
];

export const EMPEROR_MONTHLY_ACTIVITIES: RoyalMonthlyActivityDef[] = [
  {
    id: 'imperial_court_review',
    name: 'ออกว่าราชการเช้า',
    description: 'ทรงตรวจฎีกาและสั่งราชการ ณ ท้องพระโรง (+เสถียรภาพแผ่นดิน +อาณัติสวรรค์ +คลังหลวง)',
    defaultPct: 28,
    silverCost: 0,
    requiresPalace: true,
  },
  {
    id: 'inspect_provinces',
    name: 'เสด็จประพาสตรวจราษฎร',
    description: 'ทรงสดับรับฟังทุกข์สุขไพร่ฟ้าทั่วแผ่นดิน (+ความผาสุกประชาชน +อาณัติสวรรค์ +ชื่อเสียง)',
    defaultPct: 20,
    silverCost: 0,
  },
  {
    id: 'military_inspection',
    name: 'ตรวจพลสวนสนามทัพหลวง',
    description: 'ทรงบำรุงขวัญทหารและตรวจอาวุธยุทโธปกรณ์ (+แสนยานุภาพ +ความภักดีแม่ทัพหลวง)',
    defaultPct: 16,
    silverCost: 0,
  },
  {
    id: 'treasury_audit',
    name: 'ตรวจบัญชีพระคลังหลวง',
    description: 'เร่งรัดจัดเก็บภาษีและอุดรอยรั่วการทุจริต (+เงินเข้าพระคลังหลวงทุกเดือน +ปัญญา)',
    defaultPct: 16,
    silverCost: 0,
  },
  {
    id: 'secret_spy_network',
    name: 'บัญชาการองครักษ์เสื้อแพร',
    description: 'สอดส่องขุนนางและตระกูลใหญ่ (+ข่าวกรองจักรวรรดิ ป้องกันกบฏและแม่ทัพทรยศ)',
    defaultPct: 10,
    silverCost: 0,
  },
  {
    id: 'harem_lineage',
    name: 'ประทับตำหนักในและอบรมทายาท',
    description: 'เสริมความแน่นแฟ้นพระบรมวงศานุวงศ์และปูทางผู้สืบสันตติวงศ์ (+สัมพันธ์ตำหนักใน +เสถียรภาพ)',
    defaultPct: 10,
    silverCost: 0,
  },
];

export const EMPEROR_COMMANDS: RoyalCommandDef[] = [
  {
    id: 'summon_grand_assembly',
    name: 'เรียกประชุมขุนนางใหญ่',
    description: 'ทรงเปิดมหาสมาคมขุนนางบุ๋นบู๊ทั้งราชสำนัก ระดมความเห็นแก้ปัญหาบ้านเมือง (+เสถียรภาพ +ไมตรีทุกฝ่าย)',
    influenceCost: 0,
    silverCost: 40,
    cooldownMonths: 4,
    minRankTier: 1,
  },
  {
    id: 'imperial_decree_reward',
    name: 'พระราชทานบรรดาศักดิ์และบำเหน็จ',
    description: 'ปูนบำเหน็จขุนนาง แม่ทัพหลวง และบริวารใกล้ชิด เพิ่มความภักดีและบารมีทั่วแผ่นดิน',
    influenceCost: 0,
    silverCost: 80,
    cooldownMonths: 6,
    minRankTier: 1,
  },
  {
    id: 'dispatch_imperial_guards',
    name: 'ส่งองครักษ์เสื้อแพรสืบราชการลับ',
    description: 'ส่งหน่วยลับหลวงตรวจสอบการเคลื่อนไหวของขุนนางและหัวเมือง (+2 ข่าวกรองจักรวรรดิ)',
    influenceCost: 0,
    silverCost: 35,
    cooldownMonths: 3,
    minRankTier: 1,
  },
  {
    id: 'amnesty_festival',
    name: 'ประกาศนิรโทษกรรมและจัดงานเฉลิมฉลอง',
    description: 'ทรงพระราชทานอภัยโทษและจัดเทศกาลโคมหลวงทั่วพระนคร (+ความผาสุก +อาณัติสวรรค์ +ชื่อเสียง)',
    influenceCost: 0,
    silverCost: 120,
    cooldownMonths: 12,
    minRankTier: 1,
  },
  {
    id: 'imperial_sect_tribute',
    name: 'เรียกบรรณาการและหินวิญญาณจากหัวเมือง',
    description: 'มีพระราชโองการเรียกเก็บเครื่องบรรณาการจากหัวเมืองและประเทศราช เติมพระคลังหลวงและหินวิญญาณ',
    influenceCost: 0,
    silverCost: 0,
    cooldownMonths: 10,
    minRankTier: 1,
  },
  {
    id: 'strip_faction_power',
    name: 'ปลดอำนาจและริบทรัพย์ฝ่ายกบฏ',
    description: 'ตัดกำลังฝ่ายราชสำนักที่มีอิทธิพลล้นเกินและไมตรีต่ำ ยึดทรัพย์เข้าพระคลังหลวง (ลดกำลังฝ่าย -1)',
    influenceCost: 0,
    silverCost: 30,
    cooldownMonths: 8,
    minRankTier: 1,
  },
  {
    id: 'purge_court_traitors',
    name: 'กวาดล้างขุนนางกังฉิน',
    description: 'ใช้ข่าวกรองจักรวรรดิเข้าจับกุมขุนนางทุจริต เพิ่มเสถียรภาพ อาณัติสวรรค์ และความภักดีทัพหลวง',
    influenceCost: 0,
    silverCost: 50,
    cooldownMonths: 9,
    minRankTier: 1,
  },
];

export const IMPERIAL_PETITIONS: ImperialPetitionDef[] = [
  {
    id: 'pet_northern_famine',
    title: 'ฎีกาภัยแล้งหัวเมืองเหนือ',
    sender: 'เจ้าเมืองเป่ยโจว',
    summary: 'ฝนทิ้งช่วงตลอดฤดูเพาะปลูก ราษฎร 3 มณฑลขาดแคลนเสบียง ขุนนางท้องถิ่นขอเบิกคลังข้าวหลวงเร่งด่วน',
    choices: [
      {
        id: 'open_granaries',
        label: 'เปิดคลังข้าวหลวงและงดเก็บภาษี 1 ปี',
        hint: '-220 คลังหลวง, +12 ความผาสุก, +8 อาณัติสวรรค์, +40 ชื่อเสียง',
        treasuryDelta: -220,
        prosperityDelta: 12,
        mandateDelta: 8,
        stabilityDelta: 5,
        fameDelta: 40,
        factionId: 'civil_officials',
        factionAffinityDelta: 10,
        outcomeText: 'เสบียงหลวงหลั่งไหลสู่หัวเมืองเหนือ ราษฎรแซ่ซ้องสรรเสริญพระมหากรุณาธิคุณทั่วแผ่นดิน',
      },
      {
        id: 'merchant_levy',
        label: 'เกณฑ์พ่อค้าคหบดีร่วมบริจาคแลกยศกิตติมศักดิ์',
        hint: '-60 คลังหลวง, +6 ความผาสุก, +3 อาณัติสวรรค์',
        treasuryDelta: -60,
        prosperityDelta: 6,
        mandateDelta: 3,
        stabilityDelta: 2,
        fameDelta: 15,
        outcomeText: 'บรรดาคหบดีแข่งขันกันบริจาคข้าวสาร ช่วยบรรเทาทุกข์ได้ทันท่วงทีโดยไม่กระทบคลังหลวงมากนัก',
      },
      {
        id: 'suppress_unrest',
        label: 'ส่งกองทัพคุมสถานการณ์และบังคับเก็บภาษีตามเดิม',
        hint: '+120 คลังหลวง, -10 ความผาสุก, -8 อาณัติสวรรค์, +4 แสนยานุภาพ',
        treasuryDelta: 120,
        prosperityDelta: -10,
        mandateDelta: -8,
        militaryDelta: 4,
        factionId: 'military_officials',
        factionAffinityDelta: 6,
        outcomeText: 'คลังหลวงไม่พร่องลง แต่เสียงร่ำไห้ของราษฎรสร้างรอยร้าวต่ออาณัติสวรรค์',
      },
    ],
  },
  {
    id: 'pet_western_border_raids',
    title: 'กองม้าเถื่อนประชิดด่านตะวันตก',
    sender: 'แม่ทัพรักษาด่านหยกตะวันตก',
    summary: 'ชนเผ่านอกด่านรวมพลกว่าสามหมื่นนายบุกปล้นหมู่บ้านชายแดน ขอพระราชวินิจฉัยว่าจะส่งทัพหลวงหรือเจรจา',
    choices: [
      {
        id: 'full_counterattack',
        label: 'ส่งทัพหลวงตีโต้ให้ราบคาบ',
        hint: '-200 คลังหลวง, +10 แสนยานุภาพ, +6 อาณัติสวรรค์, +1 ประเทศราช',
        treasuryDelta: -200,
        militaryDelta: 10,
        mandateDelta: 6,
        stabilityDelta: 4,
        tributaryDelta: 1,
        fameDelta: 55,
        factionId: 'military_officials',
        factionAffinityDelta: 12,
        outcomeText: 'ทัพหลวงบดขยี้กองม้าเถื่อนจนแตกพ่าย หัวหน้าชนเผ่ายอมสวามิภักดิ์ส่งเครื่องบรรณาการทุกปี!',
      },
      {
        id: 'fortify_garrison',
        label: 'เสริมแนวป้องกันด่านและส่งเสบียงเพิ่ม',
        hint: '-110 คลังหลวง, +5 แสนยานุภาพ, +5 เสถียรภาพ',
        treasuryDelta: -110,
        militaryDelta: 5,
        stabilityDelta: 5,
        outcomeText: 'กำแพงด่านตะวันตกแข็งแกร่งดุจภูผา ชนเผ่านอกด่านไม่อาจฝ่าเข้ามาได้และจำต้องถอยทัพกลับ',
      },
      {
        id: 'diplomatic_gifts',
        label: 'ส่งทูตเจรจาสงบศึกพร้อมมอบผ้าไหมและชา',
        hint: '-140 คลังหลวง, +4 ความผาสุก, -4 แสนยานุภาพ',
        treasuryDelta: -140,
        prosperityDelta: 4,
        militaryDelta: -4,
        factionId: 'civil_officials',
        factionAffinityDelta: 6,
        outcomeText: 'ชายแดนกลับสู่ความสงบโดยไม่เสียเลือดเนื้อ แม้แม่ทัพฝ่ายบู๊บางส่วนจะไม่พอใจนัก',
      },
    ],
  },
  {
    id: 'pet_sect_mine_dispute',
    title: 'สำนักเซียนชิงเหมืองหินวิญญาณ',
    sender: 'เจ้ากรมพิธีการและกิจการสำนัก',
    summary: 'สองสำนักบำเพ็ญเพียรใหญ่เกิดการปะทะกันแย่งชิงสายแร่หินวิญญาณในมณฑลชิงโจว จนชาวบ้านเดือดร้อน',
    choices: [
      {
        id: 'imperial_arbitration',
        label: 'ประกาศให้เหมืองเป็นสมบัติหลวงและแบ่งโควตาอย่างเป็นธรรม',
        hint: '+180 คลังหลวง, +7 เสถียรภาพ, +6 อาณัติสวรรค์',
        treasuryDelta: 180,
        stabilityDelta: 7,
        mandateDelta: 6,
        fameDelta: 35,
        outcomeText: 'พระราชโองการทรงอำนาจสยบทั้งสองสำนัก เหมืองหินวิญญาณอยู่ภายใต้การคุ้มครองของราชสำนัก',
      },
      {
        id: 'grant_taxed_charter',
        label: 'อนุญาตให้ร่วมขุดแร่โดยเก็บภาษีหินวิญญาณ 30%',
        hint: '+260 คลังหลวง, +4 ความผาสุก',
        treasuryDelta: 260,
        prosperityDelta: 4,
        stabilityDelta: 2,
        outcomeText: 'ทั้งสองสำนักยอมยุติศึกเพื่อผลประโยชน์ร่วมกัน คลังหลวงได้รับรายได้มหาศาล',
      },
      {
        id: 'send_imperial_cultivators',
        label: 'ส่งยอดฝีมือวังหลวงเข้าปราบปรามเด็ดขาด',
        hint: '-90 คลังหลวง, +8 แสนยานุภาพ, +5 เสถียรภาพ',
        treasuryDelta: -90,
        militaryDelta: 8,
        stabilityDelta: 5,
        fameDelta: 30,
        outcomeText: 'บารมีแห่งราชวงศ์สั่นสะเทือนยุทธภพ เหล่าสำนักน้อยใหญ่ต่างน้อมรับอำนาจราชสำนัก',
      },
    ],
  },
  {
    id: 'pet_salt_tax_corruption',
    title: 'ขุนนางยักยอกภาษีเกลือหลวง',
    sender: 'ผู้ตรวจการแผ่นดิน',
    summary: 'ตรวจพบบัญชีลับของเจ้ากรมเกลือและตระกูลขุนนางเก่าสมคบกันยักยอกเงินภาษีหลวงมูลค่ามหาศาล',
    choices: [
      {
        id: 'seize_and_execute',
        label: 'จับกุมริบทรัพย์เข้าคลังหลวงและประหารเชือดไก่ให้ลิงดู',
        hint: '+360 คลังหลวง, +8 อาณัติสวรรค์, +6 เสถียรภาพ, -8 ไมตรีฝ่ายขุนนางบุ๋น',
        treasuryDelta: 360,
        mandateDelta: 8,
        stabilityDelta: 6,
        fameDelta: 45,
        factionId: 'civil_officials',
        factionAffinityDelta: -8,
        outcomeText: 'ทรัพย์สินที่ถูกโกงกลับคืนสู่พระคลังหลวง ขุนนางทั่วแผ่นดินต่างเกรงกลัวพระราชอาญา',
      },
      {
        id: 'fine_and_demote',
        label: 'ปรับเงินชดใช้สองเท่าและปลดออกจากตำแหน่ง',
        hint: '+220 คลังหลวง, +4 เสถียรภาพ, +3 อาณัติสวรรค์',
        treasuryDelta: 220,
        stabilityDelta: 4,
        mandateDelta: 3,
        outcomeText: 'คดีปิดลงอย่างสงบโดยไม่สร้างแรงกระเพื่อมในหมู่ขุนนางตระกูลใหญ่',
      },
      {
        id: 'quiet_settlement',
        label: 'ปิดเรื่องเงียบแลกกับการสวามิภักดิ์ของตระกูลขุนนาง',
        hint: '+80 คลังหลวง, +12 ไมตรีฝ่ายขุนนางบุ๋น, -6 อาณัติสวรรค์',
        treasuryDelta: 80,
        mandateDelta: -6,
        factionId: 'civil_officials',
        factionAffinityDelta: 12,
        outcomeText: 'ตระกูลขุนนางใหญ่ซาบซึ้งบุญคุณหันมาสนับสนุนราชบัลลังก์ แต่ชื่อเสียงความเที่ยงธรรมมัวหมองลงเล็กน้อย',
      },
    ],
  },
  {
    id: 'pet_dragon_river_dyke',
    title: 'ทำนบกั้นแม่น้ำมังกรร้าว',
    sender: 'เสนาบดีกรมโยธา',
    summary: 'ฤดูมรสุมใกล้มาถึง แต่ทำนบกั้นน้ำสายหลักชำรุดหนัก หากไม่เร่งซ่อมอาจท่วมพื้นที่เกษตรกรรมนับแสนไร่',
    choices: [
      {
        id: 'grand_stone_dyke',
        label: 'อนุมัติงบสร้างเขื่อนศิลาถาวรและจ่ายค่าแรงราษฎรอย่างงาม',
        hint: '-260 คลังหลวง, +12 ความผาสุก, +9 เสถียรภาพ, +6 อาณัติสวรรค์',
        treasuryDelta: -260,
        prosperityDelta: 12,
        stabilityDelta: 9,
        mandateDelta: 6,
        fameDelta: 45,
        outcomeText: 'เขื่อนศิลาต้านทานมหาอุทกภัยได้อย่างสมบูรณ์ ไร่นาอุดมสมบูรณ์ไปอีกนับสิบปี',
      },
      {
        id: 'standard_repair',
        label: 'ซ่อมแซมจุดเสี่ยงตามงบประมาณปกติ',
        hint: '-120 คลังหลวง, +5 เสถียรภาพ, +4 ความผาสุก',
        treasuryDelta: -120,
        stabilityDelta: 5,
        prosperityDelta: 4,
        outcomeText: 'ทำนบผ่านพ้นฤดูฝนมาได้อย่างปลอดภัยโดยประหยัดงบประมาณพระคลัง',
      },
      {
        id: 'corvee_labor',
        label: 'เกณฑ์แรงงานไพร่ฟ้าซ่อมด่วนโดยไม่เบิกคลังหลวง',
        hint: '+0 คลังหลวง, +4 เสถียรภาพ, -9 ความผาสุก, -4 อาณัติสวรรค์',
        stabilityDelta: 4,
        prosperityDelta: -9,
        mandateDelta: -4,
        outcomeText: 'ทำนบซ่อมเสร็จทันเวลา แต่ราษฎรอ่อนล้าและโกรธแค้นจากการถูกเกณฑ์แรงงานหนัก',
      },
    ],
  },
  {
    id: 'pet_foreign_envoys',
    title: 'คณะราชทูตต่างแดนเข้าถวายบรรณาการ',
    sender: 'เจ้ากรมการทูต',
    summary: 'แคว้นทะเลใต้และนครทะเลทรายส่งคณะทูตนำไข่มุกและอาชาศึกมาขอเจริญสัมพันธไมตรีและการค้าเสรี',
    choices: [
      {
        id: 'grand_banquet_trade',
        label: 'จัดมหาเลี้ยงต้อนรับและเปิดเส้นทางการค้าทางทะเล',
        hint: '-150 คลังหลวง, +10 ความผาสุก, +6 อาณัติสวรรค์, +1 ประเทศราช',
        treasuryDelta: -150,
        prosperityDelta: 10,
        mandateDelta: 6,
        tributaryDelta: 1,
        fameDelta: 50,
        outcomeText: 'เรือสำเภาต่างแดนหลั่งไหลสู่ท่าเรือจักรวรรดิ แคว้นทะเลใต้ประกาศเป็นประเทศราชพันธมิตร!',
      },
      {
        id: 'accept_tribute_only',
        label: 'รับเครื่องบรรณาการและตอบแทนตามธรรมเนียมโบราณ',
        hint: '+180 คลังหลวง, +4 อาณัติสวรรค์',
        treasuryDelta: 180,
        mandateDelta: 4,
        fameDelta: 20,
        outcomeText: 'ศักดิ์ศรีแห่งจักรวรรดิยังคงสง่างามและเติมทรัพย์สินเข้าพระคลังหลวง',
      },
      {
        id: 'demand_vassalage',
        label: 'แสดงแสนยานุภาพบีบให้ส่งบรรณาการเพิ่มเป็นสองเท่า',
        hint: '+280 คลังหลวง, +5 แสนยานุภาพ, -4 ความผาสุก',
        treasuryDelta: 280,
        militaryDelta: 5,
        prosperityDelta: -4,
        outcomeText: 'คณะทูตยอมจำนนต่อพระบรมเดชานุภาพและมอบบรรณาการเพิ่มด้วยความยำเกรง',
      },
    ],
  },
  {
    id: 'pet_noble_secret_armory',
    title: 'ข่าวลับตระกูลขุนนางสะสมอาวุธ',
    sender: 'ผู้บัญชาการองครักษ์เสื้อแพร',
    summary: 'สายลับรายงานว่าตระกูลขุนนางเก่าแก่ลอบขนชุดเกราะและศาสตราวุธเข้าคฤหาสน์นอกเมืองอย่างน่าสงสัย',
    choices: [
      {
        id: 'midnight_raid',
        label: 'ส่งองครักษ์เสื้อแพรบุกค้นยามวิกาลยึดของกลาง',
        hint: '+160 คลังหลวง, +8 เสถียรภาพ, +5 แสนยานุภาพ, -6 ไมตรีตระกูลพระสนม',
        treasuryDelta: 160,
        stabilityDelta: 8,
        militaryDelta: 5,
        factionId: 'consort_clan',
        factionAffinityDelta: -6,
        outcomeText: 'ยึดอาวุธเถื่อนได้กว่าพันชิ้นและตัดไฟแต่ต้นลมก่อนการก่อกบฏจะเริ่มต้น!',
      },
      {
        id: 'summon_and_warn',
        label: 'เรียกประมุขตระกูลเข้าเฝ้าตักเตือนเป็นการส่วนพระองค์',
        hint: '+5 เสถียรภาพ, +4 อาณัติสวรรค์, +6 ไมตรีตระกูลพระสนม',
        stabilityDelta: 5,
        mandateDelta: 4,
        factionId: 'consort_clan',
        factionAffinityDelta: 6,
        outcomeText: 'ประมุขตระกูลหลั่งเหงื่อเย็นรีบถวายอาวุธทั้งหมดคืนแก่กองทัพหลวงและสาบานจงรักภักดี',
      },
      {
        id: 'monitor_silently',
        label: 'ให้สายลับจับตาดูต่อไปเพื่อลากผู้ร่วมขบวนการทั้งหมด',
        hint: '+4 เสถียรภาพ, +25 ชื่อเสียง',
        stabilityDelta: 4,
        fameDelta: 25,
        factionId: 'grand_eunuch',
        factionAffinityDelta: 8,
        outcomeText: 'เครือข่ายสายลับหลวงขยายอิทธิพลครอบคลุมทั่วเมืองหลวง ไม่มีผู้ใดกล้าเคลื่อนไหวลับหลัง',
      },
    ],
  },
  {
    id: 'pet_imperial_exam_reform',
    title: 'ปฏิรูปการสอบจอหงวนหลวง',
    sender: 'ราชบัณฑิตสำนักศึกษาหลวง',
    summary: 'บัณฑิตสามัญชนจำนวนมากร้องเรียนว่าตระกูลขุนนางผูกขาดตำแหน่งในราชสำนัก ขอเปิดโควตาสอบคัดเลือกอย่างเสรี',
    choices: [
      {
        id: 'meritocratic_exam',
        label: 'ประกาศใช้ระบบคัดเลือกตามความสามารถ เปิดโอกาสสามัญชนเต็มที่',
        hint: '-80 คลังหลวง, +9 อาณัติสวรรค์, +8 ความผาสุก, +6 เสถียรภาพ',
        treasuryDelta: -80,
        mandateDelta: 9,
        prosperityDelta: 8,
        stabilityDelta: 6,
        fameDelta: 50,
        factionId: 'empress_clan',
        factionAffinityDelta: -5,
        outcomeText: 'อัจฉริยะจากทั่วแผ่นดินหลั่งไหลเข้ารับราชการ ราชสำนักเปี่ยมด้วยคนดีมีฝีมือ!',
      },
      {
        id: 'balanced_quota',
        label: 'จัดสรรโควตาอย่างสมดุลระหว่างบุตรขุนนางและสามัญชน',
        hint: '-40 คลังหลวง, +5 เสถียรภาพ, +5 ไมตรีตระกูลฮองเฮา',
        treasuryDelta: -40,
        stabilityDelta: 5,
        prosperityDelta: 4,
        factionId: 'empress_clan',
        factionAffinityDelta: 5,
        outcomeText: 'ทั้งสองฝ่ายยอมรับข้อตกลง ราชสำนักเดินหน้าได้อย่างราบรื่นมั่นคง',
      },
      {
        id: 'keep_noble_privilege',
        label: 'คงธรรมเนียมเดิมให้ตระกูลเก่าแก่เป็นผู้คัดกรองขุนนาง',
        hint: '+12 ไมตรีตระกูลฮองเฮา, -5 ความผาสุก, -4 อาณัติสวรรค์',
        prosperityDelta: -5,
        mandateDelta: -4,
        factionId: 'empress_clan',
        factionAffinityDelta: 12,
        outcomeText: 'ขุนนางเก่าแก่พึงพอใจและพร้อมหนุนหลังบัลลังก์ แต่เหล่าบัณฑิตหนุ่มทั่วหล้าต่างผิดหวัง',
      },
    ],
  },
];

export interface RoyalHandicraftDef {
  id: RoyalHandicraftId;
  name: string;
  craftPointCost: number;
  silverCost: number;
  favorReward: number;
  influenceReward: number;
  affinityReward: number;
  description: string;
}

export const ROYAL_HANDICRAFTS: RoyalHandicraftDef[] = [
  {
    id: 'imperial_poem',
    name: 'บทกวีพู่กันทอง',
    craftPointCost: 6,
    silverCost: 5,
    favorReward: 4,
    influenceReward: 4,
    affinityReward: 8,
    description: 'อักษรวิจิตรสรรเสริญแผ่นดิน ถวายจักรพรรดิหรือมอบฝ่ายขุนนางบุ๋นได้ดีเยี่ยม',
  },
  {
    id: 'dragon_sachet',
    name: 'ถุงหอมปักลายเมฆา',
    craftPointCost: 10,
    silverCost: 12,
    favorReward: 7,
    influenceReward: 6,
    affinityReward: 12,
    description: 'เครื่องหอมประณีตจากตำหนักใน เป็นที่ชื่นชอบของฮองเฮา ไทเฮา และตระกูลฝ่ายใน',
  },
  {
    id: 'mist_painting',
    name: 'ภาพวาดขุนเขาหมอกคราม',
    craftPointCost: 16,
    silverCost: 22,
    favorReward: 11,
    influenceReward: 10,
    affinityReward: 16,
    description: 'ภาพหมึกจีนระดับปรมาจารย์ อวดโฉมในงานเลี้ยงวังหลวงเพื่อสร้างชื่อเสียงและบารมี',
  },
  {
    id: 'jade_pendant',
    name: 'ป้ายหยกมงคลแกะสลัก',
    craftPointCost: 24,
    silverCost: 40,
    favorReward: 16,
    influenceReward: 16,
    affinityReward: 22,
    description: 'หยกเนื้อเย็นแกะสลักลวดลายโบราณ ถวายเพื่อเพิ่มความโปรดปรานสูงหรือดึงฝ่ายใหญ่มาหนุนหลัง',
  },
];

export interface CultivationStanceDef {
  id: CultivationStanceId;
  name: string;
  qiMult: number;
  healthDeltaPerMonth: number;
  stoneCostEvery3Months: number;
  summary: string;
}

export const CULTIVATION_STANCES: CultivationStanceDef[] = [
  {
    id: 'balanced',
    name: 'เดินปราณสมดุล',
    qiMult: 1.0,
    healthDeltaPerMonth: 1,
    stoneCostEvery3Months: 0,
    summary: 'ไหลเวียนลมปราณอย่างมั่นคง ไร้ความเสี่ยงธาตุไฟแทรก และช่วยฟื้นสุขภาพเล็กน้อยทุกเดือน',
  },
  {
    id: 'focused',
    name: 'เร่งเดินปราณเข้มข้น',
    qiMult: 1.32,
    healthDeltaPerMonth: -1,
    stoneCostEvery3Months: 0,
    summary: 'เร่งดูดซับปราณฟ้าดิน +32% แลกกับความเหนื่อยล้าเล็กน้อย (หากจิตใจต่ำอาจปราณแปรปรวน)',
  },
  {
    id: 'secluded',
    name: 'ดูดซับหินวิญญาณควบคู่',
    qiMult: 1.65,
    healthDeltaPerMonth: 0,
    stoneCostEvery3Months: 1,
    summary: 'ผลาญหินวิญญาณ 1 ก้อนทุก 3 เดือนเพื่อเร่งเดินปราณ +65% (หากหินหมดจะสลับกลับเป็นสมดุลอัตโนมัติ)',
  },
];



