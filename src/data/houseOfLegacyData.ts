import type {
  FiefBuildingKey,
  LegacyMilitaryRankId,
  LegacyNobleTitleId,
  LegacyProvinceFaction,
  LegacyProvinceId,
  RoyalGuardSeatId,
} from '../types/game.ts';

export const MAX_CLAN_FIEFS = 3;
export const GOLDEN_GUARD_COUP_THRESHOLD = 7;
export const CONQUEST_PROVINCES_REQUIRED = 5;

export interface LegacyProvinceDefinition {
  id: LegacyProvinceId;
  name: string;
  chineseTitle: string;
  regionLabel: string;
  xPct: number;
  yPct: number;
  isCapital?: boolean;
  counties: number;
  baseTax: number;
  baseGrain: number;
  baseGarrison: number;
  initialFaction: LegacyProvinceFaction;
  initialRebelName?: string;
  description: string;
  neighbors: LegacyProvinceId[];
}

export const LEGACY_PROVINCES: LegacyProvinceDefinition[] = [
  {
    id: 'imperial_capital',
    name: 'นครหลวงจิงซือ',
    chineseTitle: '京师',
    regionLabel: 'เขตพระราชฐานและศูนย์กลางราชสำนัก',
    xPct: 51,
    yPct: 30,
    isCapital: true,
    counties: 6,
    baseTax: 220,
    baseGrain: 180,
    baseGarrison: 38000,
    initialFaction: 'imperial',
    description: 'ศูนย์กลางอำนาจแห่งจักรวรรดิ เป็นที่ตั้งของวังหลวง หกกระทรวง และกองกำลังแม่ทัพชุดทองทั้ง 12 กอง',
    neighbors: ['beijiang_pass', 'yanzhou_east', 'xiliang_pass', 'zhongyuan_plain'],
  },
  {
    id: 'beijiang_pass',
    name: 'ด่านเป่ยเจียง',
    chineseTitle: '北疆关',
    regionLabel: 'มณฑลชายแดนกำแพงหมื่นลี้',
    xPct: 43,
    yPct: 14,
    counties: 4,
    baseTax: 95,
    baseGrain: 100,
    baseGarrison: 14500,
    initialFaction: 'rebel',
    initialRebelName: 'ทัพกบฏหมาป่าอุดร',
    description: 'ป้อมปราการด่านเหนือที่ขุนศึกกบฏชายแดนยึดครองไว้ ขัดขวางการส่งเสบียงและภาษีมณฑลเหนือ',
    neighbors: ['imperial_capital', 'xiliang_pass', 'yanzhou_east'],
  },
  {
    id: 'yanzhou_east',
    name: 'มณฑลเหยียนโจว',
    chineseTitle: '燕州',
    regionLabel: 'แคว้นภูเขาและท่าเรืออุดรบูรพา',
    xPct: 74,
    yPct: 24,
    counties: 5,
    baseTax: 130,
    baseGrain: 135,
    baseGarrison: 16000,
    initialFaction: 'imperial',
    description: 'มณฑลยุทธศาสตร์เชื่อมเมืองหลวงกับชายฝั่งทะเลเหนือ อุดมด้วยเหล็กกล้าและม้าศึกชั้นยอด',
    neighbors: ['imperial_capital', 'beijiang_pass', 'donghai_port'],
  },
  {
    id: 'xiliang_pass',
    name: 'มณฑลซีเหลียง',
    chineseTitle: '西凉府',
    regionLabel: 'ด่านหุบเขาประจิม',
    xPct: 26,
    yPct: 44,
    counties: 5,
    baseTax: 105,
    baseGrain: 120,
    baseGarrison: 16500,
    initialFaction: 'rebel',
    initialRebelName: 'ทัพกบฏธงเหล็กซีเหลียง',
    description: 'ชุมทางหุบเขาฝั่งตะวันตกที่มีทหารม้าเกรียงไกร ปัจจุบันตกอยู่ใต้การยึดครองของกองกำลังกบฏ',
    neighbors: ['beijiang_pass', 'imperial_capital', 'zhongyuan_plain', 'shuzhou_gorge'],
  },
  {
    id: 'zhongyuan_plain',
    name: 'มณฑลจงหยวน',
    chineseTitle: '中原府',
    regionLabel: 'ที่ราบลุ่มแม่น้ำใหญ่ใจกลางแผ่นดิน',
    xPct: 45,
    yPct: 54,
    counties: 6,
    baseTax: 165,
    baseGrain: 190,
    baseGarrison: 20000,
    initialFaction: 'imperial',
    description: 'อู่ข้าวอู่น้ำกลางแผ่นดินและจุดตัดเส้นทางหลวง หากสูญเสียมณฑลนี้ ราชสำนักจะถูกตัดขาดจากแดนใต้',
    neighbors: ['imperial_capital', 'xiliang_pass', 'donghai_port', 'shuzhou_gorge', 'jingzhou_terrace'],
  },
  {
    id: 'donghai_port',
    name: 'มณฑลตงไห่',
    chineseTitle: '东海郡',
    regionLabel: 'เมืองท่าการค้าฝั่งตะวันออก',
    xPct: 76,
    yPct: 46,
    counties: 5,
    baseTax: 180,
    baseGrain: 140,
    baseGarrison: 15500,
    initialFaction: 'imperial',
    description: 'เมืองท่าพาณิชย์มั่งคั่ง เก็บภาษีเรือสินค้าได้สูงลิ่ว เป็นเส้นเลือดใหญ่ด้านการคลังของแผ่นดิน',
    neighbors: ['yanzhou_east', 'zhongyuan_plain', 'jingzhou_terrace', 'yangzhou_delta'],
  },
  {
    id: 'shuzhou_gorge',
    name: 'มณฑลสูโจว',
    chineseTitle: '蜀州',
    regionLabel: 'หุบเขาป่าไผ่ตะวันตกเฉียงใต้',
    xPct: 29,
    yPct: 76,
    counties: 4,
    baseTax: 115,
    baseGrain: 155,
    baseGarrison: 13500,
    initialFaction: 'rebel',
    initialRebelName: 'กบฏผ้าโพกเขียวแห่งสูโจว',
    description: 'ดินแดนหุบเขาไผ่ที่มีเส้นทางคับแคบป้องกันง่าย กบฏท้องถิ่นตั้งค่ายใหญ่และตัดส่งภาษีให้ราชสำนัก',
    neighbors: ['xiliang_pass', 'zhongyuan_plain', 'jingzhou_terrace'],
  },
  {
    id: 'jingzhou_terrace',
    name: 'มณฑลจิงโจว',
    chineseTitle: '荆州',
    regionLabel: 'ที่ราบนาขั้นบันไดแดนใต้',
    xPct: 56,
    yPct: 73,
    counties: 5,
    baseTax: 140,
    baseGrain: 175,
    baseGarrison: 15000,
    initialFaction: 'imperial',
    description: 'มณฑลเกษตรกรรมสำคัญทางตอนใต้ เป็นแนวหน้าคอยยันกองทัพกบฏจากทั้งสูโจวและหยางโจว',
    neighbors: ['zhongyuan_plain', 'donghai_port', 'shuzhou_gorge', 'yangzhou_delta'],
  },
  {
    id: 'yangzhou_delta',
    name: 'มณฑลหยางโจว',
    chineseTitle: '扬州',
    regionLabel: 'ปากแม่น้ำและท่าเรืออาคเนย์',
    xPct: 80,
    yPct: 75,
    counties: 5,
    baseTax: 170,
    baseGrain: 165,
    baseGarrison: 17500,
    initialFaction: 'rebel',
    initialRebelName: 'กองทัพกบฏคลื่นบูรพา',
    description: 'มณฑลริมน้ำมั่งคั่งทางตะวันออกเฉียงใต้ กองทัพกบฏยึดเมืองท่าไว้เป็นฐานสะสมเสบียงและภาษี',
    neighbors: ['donghai_port', 'jingzhou_terrace'],
  },
];

export const LEGACY_PROVINCE_ROUTES: Array<[LegacyProvinceId, LegacyProvinceId]> = [
  ['beijiang_pass', 'imperial_capital'],
  ['beijiang_pass', 'xiliang_pass'],
  ['beijiang_pass', 'yanzhou_east'],
  ['imperial_capital', 'yanzhou_east'],
  ['imperial_capital', 'xiliang_pass'],
  ['imperial_capital', 'zhongyuan_plain'],
  ['yanzhou_east', 'donghai_port'],
  ['xiliang_pass', 'zhongyuan_plain'],
  ['xiliang_pass', 'shuzhou_gorge'],
  ['zhongyuan_plain', 'donghai_port'],
  ['zhongyuan_plain', 'shuzhou_gorge'],
  ['zhongyuan_plain', 'jingzhou_terrace'],
  ['donghai_port', 'jingzhou_terrace'],
  ['donghai_port', 'yangzhou_delta'],
  ['shuzhou_gorge', 'jingzhou_terrace'],
  ['jingzhou_terrace', 'yangzhou_delta'],
];

export interface LegacyMilitaryRankMeta {
  id: LegacyMilitaryRankId;
  order: number;
  officialRankEquivalent: number;
  name: string;
  englishName: string;
  chineseName: string;
  troopCap: number;
  meritRequired: number;
  canClaimFief: boolean;
  summary: string;
}

export const LEGACY_MILITARY_RANKS: LegacyMilitaryRankMeta[] = [
  {
    id: 'none',
    order: 0,
    officialRankEquivalent: 0,
    name: 'ไร้สังกัดกองทัพ',
    englishName: 'Civilian',
    chineseName: '白身',
    troopCap: 1500,
    meritRequired: 0,
    canClaimFief: false,
    summary: 'ยังไม่มียศทหาร สามารถส่งไปสอบบู๊หรืออาสาปราบกบฏเพื่อเข้าสู่สายทหาร',
  },
  {
    id: 'yihui',
    order: 1,
    officialRankEquivalent: 7,
    name: 'นายกองอี้ฮุ่ย (ขั้น 7)',
    englishName: 'Yihui Officer',
    chineseName: '翊麾校尉',
    troopCap: 4000,
    meritRequired: 20,
    canClaimFief: false,
    summary: 'นายทหารขั้นต้นสายบู๊ ควบคุมกำลังพลได้สูงสุด 4,000 นาย',
  },
  {
    id: 'guide',
    order: 2,
    officialRankEquivalent: 6,
    name: 'นายกองกุยเต๋อ (ขั้น 6)',
    englishName: "Gui'de Officer",
    chineseName: '归德郎将',
    troopCap: 12000,
    meritRequired: 60,
    canClaimFief: false,
    summary: 'ขุนพลคุมกองพันแนวหน้า ควบคุมกำลังพลได้สูงสุด 12,000 นาย',
  },
  {
    id: 'cavalry_general',
    order: 3,
    officialRankEquivalent: 5,
    name: 'แม่ทัพทหารม้า (ขั้น 5)',
    englishName: 'General of Cavalry',
    chineseName: '骁骑将军',
    troopCap: 35000,
    meritRequired: 130,
    canClaimFief: false,
    summary: 'แม่ทัพใหญ่คุมทัพม้าศึก ควบคุมกำลังพลได้สูงสุด 35,000 นาย และมีสิทธิ์ชิงตำแหน่งแม่ทัพชุดทอง',
  },
  {
    id: 'xuanwei_general',
    order: 4,
    officialRankEquivalent: 4,
    name: 'แม่ทัพเซวียนเวย (ขั้น 4)',
    englishName: 'General of Xuanwei',
    chineseName: '宣威将军',
    troopCap: 85000,
    meritRequired: 220,
    canClaimFief: true,
    summary: 'จอมทัพสูงสุดสายทหาร คุมกำลังพลได้ถึง 85,000 นาย และสามารถขอรับเมืองศักดินาเมื่อปราบกบฏยึดมณฑลสำเร็จ',
  },
];

export interface LegacyNobleTitleMeta {
  id: LegacyNobleTitleId;
  order: number;
  name: string;
  englishName: string;
  chineseName: string;
  reclaimedNeeded: number;
  maxFiefBonus: number;
  taxBonusPct: number;
  summary: string;
}

export const LEGACY_NOBLE_TITLES: LegacyNobleTitleMeta[] = [
  {
    id: 'none',
    order: 0,
    name: 'สามัญ / ขุนนางไร้บรรดาศักดิ์',
    englishName: 'None',
    chineseName: '无爵',
    reclaimedNeeded: 0,
    maxFiefBonus: 0,
    taxBonusPct: 0,
    summary: 'ยังไม่ได้รับบรรดาศักดิ์ขุนนางเจ้าเมือง ต้องยึดมณฑลจากกบฏและขอรับเมืองศักดินา',
  },
  {
    id: 'earl',
    order: 1,
    name: 'ท่านป๋อ · บรรดาศักดิ์เอิร์ล',
    englishName: 'Earl',
    chineseName: '伯爵',
    reclaimedNeeded: 1,
    maxFiefBonus: 1,
    taxBonusPct: 10,
    summary: 'ขุนนางเจ้าเมืองระดับต้น ได้รับสิทธิ์ปกครองเมืองศักดินา เก็บภาษีและเกณฑ์ทหารส่วนตัว',
  },
  {
    id: 'marquis',
    order: 2,
    name: 'ท่านโหว · บรรดาศักดิ์มาร์ควิส',
    englishName: 'Marquis',
    chineseName: '侯爵',
    reclaimedNeeded: 3,
    maxFiefBonus: 2,
    taxBonusPct: 22,
    summary: 'ขุนนางผู้มีผลงานกอบกู้แผ่นดิน 3 มณฑล ได้รับเกียรติยศสูงและขยายกองทัพศักดินาได้มากยิ่งขึ้น',
  },
  {
    id: 'duke',
    order: 3,
    name: 'ท่านกง · บรรดาศักดิ์ดยุก',
    englishName: 'Duke',
    chineseName: '公爵',
    reclaimedNeeded: 5,
    maxFiefBonus: 3,
    taxBonusPct: 35,
    summary: 'ขุนนางศักดินาสูงสุดแห่งราชวงศ์ กอบกู้ 5 ศึกใหญ่ บารมีทัดเทียมเชื้อพระวงศ์และครองศักดินาได้ครบ 3 เมือง',
  },
];

export interface RoyalGuardSeatDefinition {
  id: RoyalGuardSeatId;
  name: string;
  englishName: string;
  wing: 'ซ้าย' | 'ขวา';
  defaultHolder: string;
  silverCost: number;
  cloutRequired: number;
  troops: number;
}

export const ROYAL_GUARD_COMMANDER_SEATS: RoyalGuardSeatDefinition[] = [
  { id: 'zuolin', name: 'จั่วหลิน (องครักษ์ป่าซ้าย)', englishName: 'Zuolin', wing: 'ซ้าย', defaultHolder: 'แม่ทัพเฉินเจิ้ง', silverCost: 460, cloutRequired: 15, troops: 4500 },
  { id: 'youlin', name: 'โย่วหลิน (องครักษ์ป่าขวา)', englishName: 'Youlin', wing: 'ขวา', defaultHolder: 'แม่ทัพหลัวเหิง', silverCost: 460, cloutRequired: 15, troops: 4500 },
  { id: 'zuoxiao', name: 'จั่วเซียว (ทัพม้าเร็วซ้าย)', englishName: 'Zuoxiao', wing: 'ซ้าย', defaultHolder: 'แม่ทัพเกาเหวิน', silverCost: 520, cloutRequired: 22, troops: 5000 },
  { id: 'youxiao', name: 'โย่วเซียว (ทัพม้าเร็วขวา)', englishName: 'Youxiao', wing: 'ขวา', defaultHolder: 'แม่ทัพฮั่วชิง', silverCost: 520, cloutRequired: 22, troops: 5000 },
  { id: 'zuowu', name: 'จั่วอู่ (องครักษ์เกราะทองซ้าย)', englishName: 'Zuowu', wing: 'ซ้าย', defaultHolder: 'แม่ทัพซุนอวี้', silverCost: 580, cloutRequired: 30, troops: 5500 },
  { id: 'youwu', name: 'โย่วอู่ (องครักษ์เกราะทองขวา)', englishName: 'Youwu', wing: 'ขวา', defaultHolder: 'แม่ทัพเหยาจวิ้น', silverCost: 580, cloutRequired: 30, troops: 5500 },
  { id: 'zuotun', name: 'จั่วถุน (กองรักษาประตูวังซ้าย)', englishName: 'Zuotun', wing: 'ซ้าย', defaultHolder: 'แม่ทัพติงหยวน', silverCost: 650, cloutRequired: 38, troops: 6000 },
  { id: 'youtun', name: 'โย่วถุน (กองรักษาประตูวังขวา)', englishName: 'Youtun', wing: 'ขวา', defaultHolder: 'แม่ทัพเผิงจื้อ', silverCost: 650, cloutRequired: 38, troops: 6000 },
  { id: 'zuohou', name: 'จั่วโหว (กองลาดตระเวนนครหลวงซ้าย)', englishName: 'Zuohou', wing: 'ซ้าย', defaultHolder: 'แม่ทัพเว่ยซาน', silverCost: 740, cloutRequired: 46, troops: 6500 },
  { id: 'youhou', name: 'โย่วโหว (กองลาดตระเวนนครหลวงขวา)', englishName: 'Youhou', wing: 'ขวา', defaultHolder: 'แม่ทัพเสิ่นห่าว', silverCost: 740, cloutRequired: 46, troops: 6500 },
  { id: 'zuoyu', name: 'จั่วอวี่ (องครักษ์ตำหนักในซ้าย)', englishName: 'Zuoyu', wing: 'ซ้าย', defaultHolder: 'แม่ทัพจูหาน', silverCost: 860, cloutRequired: 55, troops: 7500 },
  { id: 'youyu', name: 'โย่วอวี่ (องครักษ์ตำหนักในขวา)', englishName: 'Youyu', wing: 'ขวา', defaultHolder: 'แม่ทัพเจียงหลง', silverCost: 860, cloutRequired: 55, troops: 7500 },
];

export interface FiefBuildingMeta {
  key: FiefBuildingKey;
  name: string;
  maxLevel: number;
  baseSilverCost: number;
  effectSummary: string;
}

export const FIEF_BUILDING_DEFS: FiefBuildingMeta[] = [
  {
    key: 'farms',
    name: 'นาหลวงและยุ้งฉาง',
    maxLevel: 5,
    baseSilverCost: 140,
    effectSummary: 'เพิ่มผลผลิตเสบียงต่อเดือน +45 หน่วย/ระดับ สำหรับเลี้ยงกองทัพและเกณฑ์ทหาร',
  },
  {
    key: 'market',
    name: 'ตลาดการค้าและด่านภาษี',
    maxLevel: 5,
    baseSilverCost: 160,
    effectSummary: 'เพิ่มรายได้ภาษีเมือง +16 ตำลึง/เดือน ต่อระดับ',
  },
  {
    key: 'barracks',
    name: 'ค่ายฝึกและโรงตีอาวุธ',
    maxLevel: 5,
    baseSilverCost: 180,
    effectSummary: 'เพิ่มเพดานกำลังพลประจำเมือง +6,000 นาย และเสริมพลังรบ +8% ต่อระดับ',
  },
  {
    key: 'walls',
    name: 'กำแพงศิลาและหอรบ',
    maxLevel: 5,
    baseSilverCost: 170,
    effectSummary: 'เพิ่มค่าป้องกันเมือง +14% ต่อระดับ ต้านทานทัพกบฏและทัพหลวง',
  },
];

export const LEGACY_CIVIL_HIERARCHY_GUIDE = [
  { rankLabel: 'ขั้น 7–6', title: 'ปลัดอำเภอ · นายอำเภอ (County Magistrate)', note: 'เริ่มต้นจากสอบท้องถิ่น / สอบจวี่เหริน ดูแลราษฎรและภาษีท้องถิ่น' },
  { rankLabel: 'ขั้น 5–4', title: 'รองผู้ว่าราชการ · ผู้ว่าราชการมณฑล (Governor)', note: 'ผู้สอบติดป๋างเหยี่ยน/ทั่นฮวาข้ามขั้นมารับตำแหน่งได้ คุมงานทั้งมณฑล' },
  { rankLabel: 'ขั้น 3', title: 'เสนาบดีหกกระทรวง (ยุติธรรม · มหาดไทย · คลัง · พิธีการ · โยธา · กลาโหม)', note: 'เสนาบดีกลาโหมกุมอำนาจเสนอชื่อแม่ทัพชุดทองทั้ง 12 กอง' },
  { rankLabel: 'ขั้น 2–1', title: 'มหาเสนาบดี · อัครมหาเสนาบดี (Grand Minister · Chancellor)', note: 'กุมอำนาจสูงสุดในราชสำนัก พร้อมคุมทิศทางแผ่นดินหรือยึดอำนาจราชสำนัก' },
];

export const CLAN_RECRUIT_NAMES = [
  'หลินจวิ้นอวี่',
  'หลินหานเฟิง',
  'หลินชิงเสวี่ย',
  'หลินเจิ้นหนาน',
  'หลินมู่เฉิน',
  'หลินอวิ๋นซี',
  'หลินเซียวหยาง',
  'หลินจื่อหาน',
  'หลินอี้เทียน',
  'หลินเยว่หลิง',
];

export function getLegacyProvinceDef(id: LegacyProvinceId): LegacyProvinceDefinition {
  return LEGACY_PROVINCES.find((p) => p.id === id) || LEGACY_PROVINCES[0];
}

export function getMilitaryRankMeta(id: LegacyMilitaryRankId): LegacyMilitaryRankMeta {
  return LEGACY_MILITARY_RANKS.find((r) => r.id === id) || LEGACY_MILITARY_RANKS[0];
}

export function getNobleTitleMeta(id: LegacyNobleTitleId): LegacyNobleTitleMeta {
  return LEGACY_NOBLE_TITLES.find((t) => t.id === id) || LEGACY_NOBLE_TITLES[0];
}

export function getRoyalGuardSeatDef(id: RoyalGuardSeatId): RoyalGuardSeatDefinition {
  return ROYAL_GUARD_COMMANDER_SEATS.find((s) => s.id === id) || ROYAL_GUARD_COMMANDER_SEATS[0];
}
