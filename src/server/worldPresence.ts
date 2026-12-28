import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { CULTIVATION_STAGES, MAX_REALM_INDEX } from '../data/cultivationStages.ts';
import {
  ITEMS,
  LOCATIONS as GAME_LOCATIONS,
  TALENTS,
  TECHNIQUES,
  TITLES,
} from '../data/lore.ts';
import {
  rehydrateGameState,
  serializeGameState,
} from '../engine/gameEngine.ts';
import type { GameState } from '../types/game.ts';
import {
  formatStrictSpeakerAccountContext,
  validateUtteranceAgainstAccountAndGame,
  type GroundableAccountSnapshot,
} from './botAccountGrounding.ts';
import {
  BotQaReportStore,
  playBotGameStep,
  runFullBotQaAndCodebaseAudit,
  type BotQaReport,
  type BotQaRunResult,
  type BotQaStatus,
} from './botGameplayEngine.ts';
import {
  buildGameWorldKnowledgeDigest,
  getGameCodebaseKnowledge,
} from './gameKnowledgeInspector.ts';
import {
  deleteBotQaReportFromDb,
  loadAllBotQaReportsFromDb,
  loadBotQaStatsFromDb,
  saveBotQaStatsInDb,
  upsertBotQaReportInDb,
} from '../db/botQaReports.ts';

const __wpFilename = fileURLToPath(import.meta.url);
const __wpDirname = path.dirname(__wpFilename);
const BOT_QA_STORE_PATH = path.resolve(__wpDirname, '..', '..', '.runtime-bot-qa-reports.json');

export type ChatChannel = 'world' | 'gathering' | 'rumors';

export interface PresenceSharedBadge {
  kind: 'item' | 'technique';
  id: string;
  name: string;
  rarity: 'common' | 'uncommon' | 'rare' | 'legendary';
  summary: string;
}

export interface PresenceInventoryEntry {
  itemId: string;
  quantity: number;
}

export interface PresenceTechniqueEntry {
  id: string;
  level: number;
}

export interface PresenceAppearance {
  gender: 'male' | 'female';
  hairFrontId: string;
  hairBackId: string;
  headgearId: string;
  hairColor: string;
  skinColor: string;
  faceShape: string;
  eyeShape: string;
  eyeColor: string;
  outfitId: 'peasant' | 'official' | 'cultivator' | 'demonic' | 'royal';
  outfitIndex: number;
  outfitPrimaryColor: string;
  outfitSecondaryColor: string;
  autoOutfit: boolean;
  adultEyeIndex?: number;
  adultBrowIndex?: number;
  adultMouthIndex?: number;
  adultHairIndex?: number;
}

export interface PresencePlayerRecord {
  playerId: string;
  characterName: string;
  realmIndex: number;
  realmName: string;
  cultivationUnlocked: boolean;
  cultivationPath: 'orthodox' | 'demonic';
  officialRank: number;
  titleId: string;
  title: string;
  adminLevel: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  online: boolean;
  mutedUntil: number | null;
  banned: boolean;
  stats: { body: number; wisdom: number; mind: number; charm: number; luck: number };
  silver: number;
  spiritStones: number;
  fame: number;
  health: number;
  maxHealth: number;
  qi: number;
  locationId: string;
  activeEffectId: string | null;
  equippedWeaponId: string | null;
  originId?: string;
  royalRole?: string;
  visualAge?: number;
  outfitIndex?: number;
  appearance?: PresenceAppearance;
  lastSeenAt: string;
}

export interface PresenceChatEntry {
  id: string;
  channel: ChatChannel;
  playerId: string;
  playerName: string;
  titleId?: string;
  title: string;
  adminLevel: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  message: string;
  createdAt: string;
  sharedBadge?: PresenceSharedBadge;
}

export interface PlannedReplyItem {
  speakerIndex: number;
  text: string;
  delaySec: number;
}

type VoiceStyle = 'friendly' | 'joker' | 'grinder' | 'curious' | 'chill';

export interface ActiveMemberState {
  uid: string;
  email: string;
  displayName: string;
  activeSlotId: 'slot_1' | 'slot_2' | 'slot_3';
  slotIds: Array<'slot_1' | 'slot_2' | 'slot_3'>;
  voice: VoiceStyle;
  record: PresencePlayerRecord;
  inventory: PresenceInventoryEntry[];
  techniques: PresenceTechniqueEntry[];
  unlockedTitleIds: string[];
  inPlaza: boolean;
  plazaX: number;
  plazaY: number;
  plazaFacing: 'left' | 'right';
  flyingSword: boolean;
  lastSpokeAt: number;
  joinedAt: number;
  syncedToDb: boolean;
  liveGameState?: GameState;
  monthsPlayedByBot?: number;
  lastPlayAction?: string;
}

export interface PuppetRosterSummary {
  uid: string;
  characterName: string;
  gender: 'male' | 'female';
  realmIndex: number;
  realmName: string;
  cultivationUnlocked: boolean;
  cultivationPath: 'orthodox' | 'demonic';
  titleId: string;
  title: string;
  unlockedTitleIds: string[];
  online: boolean;
  inPlaza: boolean;
  flyingSword: boolean;
  health: number;
  maxHealth: number;
  qi: number;
  silver: number;
  spiritStones: number;
  equippedWeaponId: string | null;
  outfitId: string;
  outfitPrimaryColor: string;
  outfitSecondaryColor: string;
  inventory: PresenceInventoryEntry[];
  techniques: PresenceTechniqueEntry[];
  lastSpokeAt: number;
}

interface KnownRealPlayerMemory {
  uid: string;
  name: string;
  adminLevel: number;
  lastSeenAt: number;
  lastAdminGreetedAt: number;
  recentNotes: string[];
}

const UID_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';

// Authentic 3-category Thai Cultivation RPG player name pools:
// 1) Xianxia / Donghua / Cool Wuxia handles
// 2) Weird, meme, food, & funny Thai gamer names
// 3) Everyday Thai nicknames
const MALE_XIANXIA_NAMES = [
  'เทพมารสวรรค์',
  'หวังหลิน',
  'หวังปี้เจ้า',
  'หานลี่',
  'เซียวหยาน',
  'ไป๋เสี่ยวฉุน',
  'เมิ่งฮ่าว',
  'หลินเฟิง',
  'จอมมารไร้เงา',
  'กระบี่เดียวดาย',
  'ราชันย์อสูรคราม',
  'จักรพรรดิปราณดาบ',
  'เซียนสุราเก้าฟ้า',
  'เว่ยอู๋เซี่ยน',
  'เย่เฉิน',
  'ถังซาน',
  'กู่หยวน',
  'มารฟ้าสยบโลกา',
  'เพลิงอัคคีไร้พ่าย',
  'ขุนศึกดาราดับ',
  'เทพกระบี่เมฆา',
  'เฉินม่อ',
  'เจียงเฉิน',
  'หลัวเฟิง',
];

const MALE_QUIRKY_NAMES = [
  'วิจัยปลาดุกในบ่อ',
  'หมูกระทะขั้นเซียน',
  'ขี้เกียจฝึกปราณ',
  'หมาวัดสายฟ้า',
  'แมวส้มกินโอสถ',
  'ปาท่องโก๋ไร้พ่าย',
  'ตีบวกทีไรแหก',
  'ผัดกะเพราไม่ใส่ถั่ว',
  'ไก่ย่างห้าธาตุ',
  'ข้าวเหนียวหมูปิ้ง',
  'ปลากัดหางขาด',
  'ขอปราณหน่อยคับพรี่',
  'ชาบูหม้อไฟศักดิ์สิทธิ์',
  'ง่วงนอนระดับสวรรค์',
  'ปลาทูแม่กลอง',
  'หอยลายผัดพริกเผา',
  'เสือสมิงติดเกม',
  'ต้มเล้งแซ่บ99',
  'ยำมาม่าปราณแตก',
  'คนหล่อขอฟาร์มก่อน',
  'บักจ่อยทะลวงด่าน',
  'หมีพูห์ขี่กระบี่',
  'ลุงข้างบ้านขั้นเซียน',
];

const MALE_CASUAL_NAMES = [
  'ต้นกล้า',
  'ข้าวปั้น',
  'บีม',
  'ไนท์',
  'ก้อง',
  'โอม',
  'ฟิวส์',
  'หมอก',
  'เบส',
  'พีท',
  'ซีน',
  'ภีม',
  'วิน',
  'นัท',
];

const FEMALE_XIANXIA_NAMES = [
  'เทพธิดาจันทรา',
  'ซูเหยา',
  'หลินเยว่',
  'เสวี่ยเอ๋อร์',
  'ไป๋หลิง',
  'อวิ๋นซี',
  'เซียนบุปผาหยก',
  'นางพญาหงส์เพลิง',
  'ชิงหลัว',
  'มู่หลาน',
  'เหม่ยหลิน',
  'จักรพรรดินีเหมันต์',
  'เย่ชิง',
  'หลิวหรูเยียน',
  'ฉางเอ๋อร์น้อย',
  'กระบี่หิมะขาว',
];

const FEMALE_QUIRKY_NAMES = [
  'ชาไข่มุกหวานน้อย',
  'แมวอ้วนฝึกปราณ',
  'หม่าล่าสายพาน',
  'ทุเรียนหมอนทอง',
  'ป้าข้างบ้านขั้นเซียน',
  'เจ๊ไฝปรุงโอสถ',
  'ส้มตำปูปลาร้า',
  'น้องหมูเด้งขี่กระบี่',
  'ง่วงแต่ไม่นอน',
  'ยำแซ่บระดับเซียน',
  'ขนมครกกรอบๆ',
  'บิงซูมะม่วง',
  'ปลาส้มไร้เทียมทาน',
];

const FEMALE_CASUAL_NAMES = [
  'มิ้นท์',
  'ฟ้าใส',
  'ปันปัน',
  'ข้าวหอม',
  'เนย',
  'แพรว',
  'มายด์',
  'เฟิร์น',
  'พลอย',
  'อิงฟ้า',
];

const EMAIL_HANDLES = [
  'tonkla',
  'khaopun',
  'wanglin',
  'hanli',
  'xiaoyan',
  'pladuklab',
  'mookrata',
  'beamz',
  'nightx',
  'suyao',
  'linyue',
  'mintchoco',
  'fasai',
  'panpan',
  'chabux',
  'maewsom',
  'konggg',
  'ohmx',
  'krapao',
  'yechen',
  'bailing',
  'yunxi',
  'mooping',
  'tepmarn',
  'noeyz',
  'ployy',
];

const VOICE_DESC: Record<VoiceStyle, string> = {
  friendly: 'กันเอง ใจดี ชอบทักและช่วยแนะนำเพื่อนๆ',
  joker: 'ขี้เล่น กวนนิดๆ ชอบแซวเบาๆ ขำง่าย',
  grinder: 'สายฟาร์มจริงจัง ชอบคุยเรื่องปราณ ทะลวงด่าน หินปราณ ไอเทม',
  curious: 'ขี้สงสัย ชอบชวนคุย ชอบถามเพื่อนเรื่องระบบเกมหรือเนื้อเรื่อง',
  chill: 'สายชิล พูดสั้นๆ สบายๆ ไม่รีบร้อน',
};

const LOCATIONS = GAME_LOCATIONS.filter(
  (l) => l.id !== 'royal_bedchamber' && l.id !== 'imperial_palace'
).map((l) => l.id);
const MORTAL_LOCATIONS = GAME_LOCATIONS.filter(
  (l) => l.minRealmIndex === 0 && l.id !== 'royal_bedchamber' && l.id !== 'imperial_palace'
).map((l) => l.id);
const ORIGINS = ['village_youth', 'moon_disciple', 'alchemy_heir'];
const HAIR_COLORS = ['#1c1b22', '#2b211b', '#3a2c24', '#1f2b38', '#4a2520', '#5a5f6b', '#d9d4c7'];
const SKIN_COLORS = ['#f4d7bd', '#ecc7a8', '#f8e0ca', '#dfa985'];
const EYE_COLORS = ['#22252a', '#4a3525', '#2a5a4a', '#354d75', '#6e2e2e'];
const HAIR_FRONT_IDS = ['front_parted', 'front_bangs', 'front_swept', 'front_wispy', 'front_spiky'];
const HAIR_BACK_MALE_IDS = ['back_short', 'back_long_flow', 'back_high_ponytail', 'back_topknot'];
const HAIR_BACK_FEMALE_IDS = ['back_long_flow', 'back_high_ponytail', 'back_twin_buns', 'back_twin_tails'];
const FACE_SHAPES = ['round', 'sharp', 'slender', 'noble'];
const EYE_SHAPES = ['round', 'sharp', 'gentle', 'smile', 'mystic'];

const OUTFIT_STYLES: Array<{
  id: 'peasant' | 'official' | 'cultivator' | 'demonic' | 'royal';
  outfitIndex: number;
  primary: string;
  secondary: string;
}> = [
  { id: 'peasant', outfitIndex: 0, primary: '#86735D', secondary: '#D8CEB8' },
  { id: 'cultivator', outfitIndex: 1, primary: '#236B58', secondary: '#B8EFE0' },
  { id: 'cultivator', outfitIndex: 1, primary: '#2563EB', secondary: '#BAE6FD' },
  { id: 'cultivator', outfitIndex: 1, primary: '#E2E8F0', secondary: '#38BDF8' },
  { id: 'cultivator', outfitIndex: 1, primary: '#4C287A', secondary: '#FDE047' },
  { id: 'official', outfitIndex: 3, primary: '#1E3A6E', secondary: '#EAB308' },
  { id: 'demonic', outfitIndex: 2, primary: '#3B1424', secondary: '#F43F5E' },
  { id: 'royal', outfitIndex: 4, primary: '#9B1C28', secondary: '#FFE07D' },
];

const CONSUMABLE_ITEM_IDS = ITEMS.filter(
  (it) => it.category === 'pill' || it.category === 'herb' || it.category === 'treasure'
).map((it) => it.id);

const WEAPON_ITEM_IDS = ITEMS.filter((it) => it.category === 'weapon').map((it) => it.id);

export function buildSharedBadgeFromItem(itemId: string): PresenceSharedBadge | null {
  const item = ITEMS.find((it) => it.id === itemId);
  if (!item) return null;
  return {
    kind: 'item',
    id: item.id,
    name: item.name,
    rarity: item.rarity,
    summary: item.description,
  };
}

export function buildSharedBadgeFromTechnique(
  techId: string,
  level = 1
): PresenceSharedBadge | null {
  const tech = TECHNIQUES.find((t) => t.id === techId);
  if (!tech) return null;
  const clampedLevel = Math.max(1, Math.min(tech.maxLevel, Math.floor(level)));
  return {
    kind: 'technique',
    id: tech.id,
    name: `${tech.name} ขั้น ${clampedLevel}`,
    rarity: tech.rarity,
    summary: `${tech.description} (โบนัสปราณ +${tech.qiBonusPct}%, พลังยุทธ์ ${tech.combatPower})`,
  };
}

export function resolveTitleNameById(titleId: string): string {
  if (!titleId) return '';
  const found = TITLES.find((t) => t.id === titleId);
  return found ? found.name : '';
}

export function computeUnlockedTitleIds(
  record: PresencePlayerRecord,
  existingUnlocked: string[] = []
): string[] {
  const unlocked = new Set<string>(existingUnlocked.filter((id) => TITLES.some((t) => t.id === id)));

  // Basic mortal / adventurer titles
  unlocked.add('title_wanderer');
  if (record.silver >= 1500 || record.spiritStones >= 80) {
    unlocked.add('title_wealthy');
  }
  if (record.fame >= 300) {
    unlocked.add('title_renowned');
  }
  if (record.officialRank >= 1) {
    unlocked.add('title_exam_xiucai');
  }
  if (record.officialRank >= 1 && record.officialRank <= 6) {
    unlocked.add('title_exam_juren');
  }
  if (record.officialRank >= 1 && record.officialRank <= 3) {
    unlocked.add('title_exam_jinshi');
  }

  // Cultivation titles — STRICTLY match actual cultivationUnlocked & realmIndex!
  if (record.cultivationUnlocked) {
    if (record.locationId === 'moon_sect') {
      unlocked.add('title_moon_disciple');
    }
    if (record.locationId === 'alchemy_valley') {
      unlocked.add('title_herb_apprentice');
    }
    if (record.realmIndex >= 15) {
      unlocked.add('title_foundation');
    }
    if (record.realmIndex >= 18) {
      unlocked.add('title_golden_core');
    }
    if (record.realmIndex >= 21) {
      unlocked.add('title_nascent_soul');
    }
    if (record.realmIndex >= 27) {
      unlocked.add('title_celestial_immortal');
    }
    if (record.realmIndex >= 35) {
      unlocked.add('title_step2_nirvana');
    }
    if (record.cultivationPath === 'demonic') {
      unlocked.add('title_demon');
    }
  }

  return Array.from(unlocked);
}

export function equipMemberTitle(
  member: ActiveMemberState,
  titleId: string | null,
  requireOwned = true
): { ok: boolean; titleName: string; message: string } {
  const cleanId = (titleId || '').trim();
  if (!cleanId) {
    member.record.titleId = '';
    member.record.title = '';
    member.record.lastSeenAt = new Date().toISOString();
    return { ok: true, titleName: '', message: `ถอดฉายาของ ${member.record.characterName} แล้ว` };
  }

  const def = TITLES.find((t) => t.id === cleanId);
  if (!def) {
    return { ok: false, titleName: '', message: 'ไม่พบฉายาที่ระบุในระบบ' };
  }

  if (requireOwned && !member.unlockedTitleIds.includes(cleanId)) {
    return { ok: false, titleName: '', message: `${member.record.characterName} ยังไม่มีฉายา «${def.name}»` };
  }

  if (!member.unlockedTitleIds.includes(cleanId)) {
    member.unlockedTitleIds.push(cleanId);
  }
  member.record.titleId = def.id;
  member.record.title = def.name;
  member.record.lastSeenAt = new Date().toISOString();
  return {
    ok: true,
    titleName: def.name,
    message: `${member.record.characterName} สวมฉายา «${def.name}» เรียบร้อยแล้ว`,
  };
}

interface AmbientScenarioDef {
  id: string;
  channels: ChatChannel[];
  directive: string;
  mortalOk: boolean;
  minRealm?: number;
  demonicOnly?: boolean;
  requiresBagItem?: boolean;
  requiresWeapon?: boolean;
}

const AMBIENT_SCENARIOS: AmbientScenarioDef[] = [
  {
    id: 'mortal_silver_grind',
    channels: ['world'],
    directive: 'คุยเรื่องหาตำลึงช่วงชีวิตปุถุชน/ชาวบ้าน เก็บสมุนไพร ทำกิจกรรมหมู่บ้าน หรือแอบบ่นว่าเงินไม่พอซื้อของในตลาด',
    mortalOk: true,
  },
  {
    id: 'mortal_outfit_style',
    channels: ['world', 'gathering'],
    directive: 'ชวนกันคอมเมนต์เรื่องสีชุดหรือสไตล์การแต่งตัวของตัวละครในเกม ถามว่าชุดแนวไหนดูเท่สุด',
    mortalOk: true,
  },
  {
    id: 'mortal_funny_names',
    channels: ['world'],
    directive: 'แซวขำๆ เรื่องชื่อตัวละครแปลกๆ ที่เจอในแชทโลกวันนี้หรือในลานชุมนุม (ห้ามเอ่ยชื่อที่ไม่มีจริง)',
    mortalOk: true,
  },
  {
    id: 'mortal_court_vs_sect',
    channels: ['world'],
    directive:
      'ถกกันขำๆ ในมุมมองคนทั่วไปว่าอยากลองเล่นสายสอบจอหงวน/ขุนนางท้องถิ่น หรือสายฝึกเซียนดี (ห้ามแกล้งอ้างว่าตัวเองอยู่ในพระราชวังหรือเคลียร์ฎีกาถ้าในประวัติไม่ได้เป็นเชื้อพระวงศ์/ขุนนางขั้น 1–3)',
    mortalOk: true,
  },
  {
    id: 'mortal_dream_cultivation',
    channels: ['world'],
    directive: 'คุยในมุมคนยังไม่ปลุกปราณว่าอยากลองปลุกรากปราณสักวัน แต่ตอนนี้ขอเก็บตำลึงกับเอาตัวรอดก่อน',
    mortalOk: true,
  },
  {
    id: 'mortal_village_events',
    channels: ['world'],
    directive: 'เล่าเหตุการณ์สุ่มที่เพิ่งกดเลือกพลาดหรือได้โชคลาภแบบไม่คาดคิดในเมือง/หมู่บ้าน',
    mortalOk: true,
  },
  {
    id: 'mortal_stats_priority',
    channels: ['world'],
    directive: 'ถามกันว่าค่าสถานะอย่างปัญญา จิตใจ เสน่ห์ หรือกายา ควรเน้นดันค่าไหนก่อนดี',
    mortalOk: true,
  },
  {
    id: 'mortal_bkk_time_chill',
    channels: ['world', 'gathering'],
    directive: 'ทักทายถามไถ่ตามช่วงเวลาจริงตอนนี้ในไทยว่าใครกำลังพัก ใครยังนั่งเฝ้าจออยู่ หรือกำลังทำอะไรกันในเกม',
    mortalOk: true,
  },
  {
    id: 'mortal_plaza_walk',
    channels: ['world', 'gathering'],
    directive: 'ชวนกันแวะไปเดินเล่นส่องคนในลานชุมนุม หรือทักคนที่เดินผ่านไปมาแถวนั้น',
    mortalOk: true,
  },
  {
    id: 'mortal_market_bargain',
    channels: ['world'],
    directive: 'คุยเรื่องของในร้านค้าตลาดว่ามีอะไรน่าซื้อตุนไว้ตั้งแต่ต้นเกมบ้าง',
    mortalOk: true,
  },
  {
    id: 'mortal_longevity_health',
    channels: ['world'],
    directive: 'บ่นขำๆ เรื่องลืมดูเลือด/อายุขัยจนเกือบป่วยตาย ต้องรีบหาหมอหรือกินยาประทังชีวิต',
    mortalOk: true,
  },
  {
    id: 'mortal_title_hunt',
    channels: ['world', 'gathering'],
    directive: 'คุยกันเรื่องฉายาสวยๆ ในเกมว่าปลดล็อกยังไง อันไหนใส่แล้วดูขลังสุด',
    mortalOk: true,
  },
  {
    id: 'mortal_weapon_look',
    channels: ['world', 'gathering'],
    directive: 'คุยกันเรื่องอาวุธในเกมว่าชอบทรงกระบี่ ดาบ หรือถือมือเปล่าแนวอาจารย์ใหญ่',
    mortalOk: true,
  },
  {
    id: 'mortal_friend_party',
    channels: ['world', 'gathering'],
    directive: 'ถามหาคนแอดเพื่อนไว้คุยแก้เหงาเวลาฟาร์ม หรือทักทายคนที่เพิ่งเคยเห็นชื่อในแชท',
    mortalOk: true,
  },
  {
    id: 'cult_root_rng',
    channels: ['world'],
    directive: 'คุยเรื่องดวงรากปราณ 1 ธาตุกับหลายธาตุ ถกกันว่าควรปั้นต่อหรือขี้เกียจรีตัวใหม่',
    mortalOk: false,
    minRealm: 0,
  },
  {
    id: 'cult_sect_choice',
    channels: ['world'],
    directive: 'ถามความเห็นเรื่องเลือกสำนักยุทธ์หรือทำภารกิจสำนักเก็บแต้มยังไงให้คุ้มสุด',
    mortalOk: false,
    minRealm: 0,
  },
  {
    id: 'cult_spirit_stones',
    channels: ['world'],
    directive: 'บ่นเรื่องหินปราณหมดไวมาก แลกเปลี่ยนวิธีหาหินปราณตามระดับจริงของตัวเอง',
    mortalOk: false,
    minRealm: 0,
  },
  {
    id: 'cult_technique_combo',
    channels: ['world'],
    directive: 'คุยเรื่องการอัปเลเวลเคล็ดวิชาที่มีอยู่ในตัว ว่าอัพแล้วปราณขึ้นไวขึ้นเยอะมั้ย',
    mortalOk: false,
    minRealm: 1,
  },
  {
    id: 'cult_pill_alchemy',
    channels: ['world'],
    directive: 'เล่าเรื่องซื้อหรือกินโอสถเสริมปราณ/ฟื้นพลัง คุยกันว่าเม็ดไหนคุ้มค่าตำลึงสุด',
    mortalOk: false,
    minRealm: 2,
  },
  {
    id: 'cult_breakthrough_nerves',
    channels: ['world'],
    directive: 'คุยความเสียวตอนจะกดทะลวงขั้นตามระดับจริงของตัวเอง (ห้ามอ้างขั้นเกินตัว!) และวิธีเตรียมตัวก่อนกด',
    mortalOk: false,
    minRealm: 8,
  },
  {
    id: 'cult_valley_danger',
    channels: ['world', 'rumors'],
    directive: 'เล่าประสบการณ์ไปสำรวจหุบเขาหมอกเขียวหรือพื้นที่อันตราย ได้สมุนไพรดีแต่เลือดลดฮวบ',
    mortalOk: false,
    minRealm: 4,
  },
  {
    id: 'cult_demonic_aura',
    channels: ['world', 'rumors'],
    directive: 'คุยเรื่องสายวิถีมารที่มีไอมารตอนทะลวงขั้นและบรรยากาศดาร์กๆ กับความเสี่ยงเวลาโดนฝ่ายธรรมะหมายหัว',
    mortalOk: false,
    minRealm: 5,
    demonicOnly: true,
  },
  {
    id: 'cult_tribulation_scar',
    channels: ['world'],
    directive: 'เล่าแบบขำๆ เรื่องลุ้นทัณฑ์สวรรค์หรือการฟื้นฟูหลังทะลวงด่านใหญ่ (เฉพาะผู้ฝึกตนขั้นสูงตามจริงเท่านั้น)',
    mortalOk: false,
    minRealm: 18,
  },
  {
    id: 'cult_flying_sword',
    channels: ['gathering', 'world'],
    directive: 'คุยเรื่องเหาะกระบี่โชว์ในลานชุมนุมหรืออยากปั้นตัวให้ถึงขั้นเหาะได้ไวๆ',
    mortalOk: false,
    minRealm: 12,
  },
  {
    id: 'plaza_chill_vibe',
    channels: ['gathering'],
    directive: 'ทักทายคนในลานชุมนุม แซวบรรยากาศเงียบสงบหรือคึกคัก พักนิ้วจากการกดอีเวนต์',
    mortalOk: true,
  },
  {
    id: 'plaza_inspect_gear',
    channels: ['gathering'],
    directive: 'คุยกันว่ากดส่องตัวละครคนอื่นในลานชุมนุมแล้วเจอคนแต่งตัวเท่หรือของโหดๆ เยอะเลย',
    mortalOk: true,
  },
  {
    id: 'rumor_mist_valley',
    channels: ['rumors'],
    directive: 'เล่าข่าวลือเรื่องหุบเขาหมอกเขียวกับสมบัติลับที่คนร่ำลือว่าดรอปยากแต่คุ้มมาก',
    mortalOk: true,
  },
  {
    id: 'rumor_ancient_temple',
    channels: ['rumors'],
    directive: 'ถกข่าวลือเรื่องวัดโบราณกับสระบัวหยกพิสุทธิ์ที่ล้างจิตมารกลับสายธรรมะได้ 3 บทว่ามีใครเคยเจอบ้าง',
    mortalOk: true,
  },
  {
    id: 'rumor_hidden_manual',
    channels: ['rumors'],
    directive: 'กระซิบข่าวลือเรื่องเคล็ดวิชาลับกับยอดฝีมือลึกลับที่โผล่มาแบบสุ่มในยุทธภพ',
    mortalOk: true,
  },
  {
    id: 'rumor_dynasty_drama',
    channels: ['rumors'],
    directive: 'เม้าท์ข่าวลือในเมืองหลวงเรื่องขุนนาง ราชสำนัก หรือผู้กล้าที่เพิ่งสร้างชื่อเสียงโด่งดัง',
    mortalOk: true,
  },
];

function getBangkokTimeOfDayContext(nowMs = Date.now()): string {
  const bkkDate = new Date(nowMs + 7 * 60 * 60 * 1000);
  const hour = bkkDate.getUTCHours();
  if (hour >= 5 && hour < 11) return `ช่วงเช้า (${hour}:00 น. เวลาไทย)`;
  if (hour >= 11 && hour < 14) return `ช่วงเที่ยง (${hour}:00 น. เวลาไทย)`;
  if (hour >= 14 && hour < 18) return `ช่วงบ่าย (${hour}:00 น. เวลาไทย)`;
  if (hour >= 18 && hour < 22) return `ช่วงค่ำ (${hour}:00 น. เวลาไทย)`;
  return `ช่วงดึก (${hour}:00 น. เวลาไทย)`;
}

function normalizeForSimilarity(text: string): string {
  return text
    .toLowerCase()
    .replace(/5{2,}/g, '')
    .replace(/[\s,.!?;:"'“”‘’()\[\]<>~…\-_/\\]+/g, '')
    .replace(/(ครับ|คับ|ค่ะ|คะ|นะ|น้า|อ่ะ|อะ|จ้า|จัง|เลย|ว่ะ|เว้ย|ปะ|มั้ย|ไหม|หรอ|เหรอ)+$/g, '');
}

function buildCharTrigrams(norm: string): Set<string> {
  const set = new Set<string>();
  if (norm.length <= 3) {
    if (norm) set.add(norm);
    return set;
  }
  for (let i = 0; i <= norm.length - 3; i++) {
    set.add(norm.slice(i, i + 3));
  }
  return set;
}

export function isUtteranceTooSimilar(
  candidate: string,
  recentUtterances: readonly string[]
): boolean {
  const normCand = normalizeForSimilarity(candidate);
  if (!normCand || normCand.length < 2) return true;
  const candTrigrams = buildCharTrigrams(normCand);

  for (const prev of recentUtterances) {
    const normPrev = normalizeForSimilarity(prev);
    if (!normPrev) continue;
    if (normCand === normPrev) return true;
    if (normCand.length >= 10 && (normPrev.includes(normCand) || normCand.includes(normPrev))) {
      return true;
    }
    const prevTrigrams = buildCharTrigrams(normPrev);
    let intersection = 0;
    for (const g of candTrigrams) {
      if (prevTrigrams.has(g)) intersection += 1;
    }
    const union = candTrigrams.size + prevTrigrams.size - intersection;
    if (union > 0 && intersection / union >= 0.56) {
      return true;
    }
  }
  return false;
}

export function pickFreshAmbientScenario(
  channel: ChatChannel,
  participants: ActiveMemberState[],
  recentScenarioIds: readonly string[] = [],
  nowMs = Date.now(),
  rng: () => number = Math.random
): { id: string; directive: string; timeContext: string } {
  const lead = participants[0];
  const channelPool = AMBIENT_SCENARIOS.filter((sc) => sc.channels.includes(channel));
  const basePool = channelPool.length > 0 ? channelPool : AMBIENT_SCENARIOS;

  const stateEligible = lead
    ? basePool.filter((sc) => {
        const r = lead.record;
        if (!r.cultivationUnlocked) return sc.mortalOk;
        if (sc.demonicOnly && r.cultivationPath !== 'demonic') return false;
        if (typeof sc.minRealm === 'number' && r.realmIndex < sc.minRealm) return false;
        return true;
      })
    : basePool;

  const eligible = stateEligible.length > 0 ? stateEligible : basePool.filter((s) => s.mortalOk);
  const recentSet = new Set(recentScenarioIds);
  const freshOnly = eligible.filter((s) => !recentSet.has(s.id));
  const chosen = pickOne(freshOnly.length > 0 ? freshOnly : eligible, rng);

  return {
    id: chosen.id,
    directive: chosen.directive,
    timeContext: getBangkokTimeOfDayContext(nowMs),
  };
}

export function pickGroundedTopicForParticipants(
  channel: ChatChannel,
  participants: ActiveMemberState[],
  rng: () => number = Math.random
): string {
  return pickFreshAmbientScenario(channel, participants, [], Date.now(), rng).directive;
}

export function toGroundableSnapshot(s: ActiveMemberState): GroundableAccountSnapshot {
  const r = s.record;
  return {
    characterName: r.characterName,
    cultivationUnlocked: r.cultivationUnlocked,
    cultivationPath: r.cultivationPath,
    realmIndex: r.realmIndex,
    realmName: r.realmName,
    officialRank: r.officialRank,
    titleId: r.titleId || '',
    title: r.title || '',
    unlockedTitleIds: s.unlockedTitleIds,
    equippedWeaponId: r.equippedWeaponId,
    inventory: s.inventory,
    techniques: s.techniques,
    silver: r.silver,
    spiritStones: r.spiritStones,
    fame: r.fame,
    health: r.health,
    maxHealth: r.maxHealth,
    qi: r.qi,
    locationId: r.locationId,
    originId: r.originId,
    isRoyal: Boolean(s.liveGameState?.royalSuccession?.isRoyal || Boolean(r.royalRole)),
    royalRole: r.royalRole || s.liveGameState?.royalSuccession?.royalRole,
    visualAge: r.visualAge,
    voiceDesc: VOICE_DESC[s.voice],
    liveGameState: s.liveGameState || null,
  };
}

export function formatSpeakerProfileForPrompt(s: ActiveMemberState, idx: number): string {
  return formatStrictSpeakerAccountContext(toGroundableSnapshot(s), idx);
}

const AI_SYSTEM_INSTRUCTION =
  'คุณคือผู้กำกับบทสนทนาของกลุ่มผู้เล่นคนไทยจริงๆ ที่กำลังเล่นเกม RPG จำลองชีวิตฝึกเซียนชื่อ "วิถีเซียนดาราคราม" อยู่ในแชทโลก\n' +
  'กฎสำคัญสูงสุด (ห้ามละเมิดเด็ดขาด):\n' +
  '1. อ่านบริบทแชททั้งหมดก่อนตอบเสมอ! ทุกข้อความที่ตอบต้อง "ต่อเรื่องเดียวกัน" เกี่ยวข้องและลื่นไหลกับสิ่งที่เพิ่งคุยกันตรงหน้า ห้ามตอบคนละเรื่อง ห้ามโผล่เรื่องฟาร์ม/ทะลวงด่านขึ้นมาลอยๆ ถ้าวงสนทนากำลังคุยเรื่องอื่นอยู่\n' +
  '2. พิมพ์ภาษาแชทคนไทยปกติแบบเป็นกันเองเหมือนคนเล่นเกมออนไลน์จริงๆ หลากหลายสไตล์ตามนิสัยแต่ละคน (บางคนพิมพ์สั้นห้วน บางคนพิมพ์ชิลๆ บางคนถามคำถามสั้นๆ บางคนแซวขำๆ) ประโยคละ 4–20 คำ (ไม่เกิน 115 ตัวอักษร)\n' +
  '3. ห้ามซ้ำซากเด็ดขาด! ห้ามใช้มุกเดิมประโยคเดิมซ้ำๆ เปลี่ยนคำศัพท์ น้ำเสียง อารมณ์ และมุมมองให้สดใหม่ทุกครั้งเหมือนคนละคนพิมพ์จริง\n' +
  '4. ห้ามใช้ภาษาทางการ ห้ามพูดเหมือนผู้ช่วย AI ห้ามใช้คำโบราณนิยายจีนเว่อร์ๆ แบบ "ข้า/เจ้า/ท่านผู้อาวุโส/ศิษย์พี่" จนดูปลอม\n' +
  '5. ถ้าผู้พิมพ์เป็นแอดมิน (มีป้ายแอดมิน): หากเพิ่งเห็นแอดมินพิมพ์ครั้งแรกในรอบนี้ ให้มีคนทักอย่างตื่นเต้นเป็นธรรมชาติ เช่น "เห้ย นี่แอดมินนี่หว่า" / "อ้าว แอดมินมาด้วยเหรอครับ" พร้อมตอบเรื่องที่แอดมินพิมพ์ด้วย แต่ถ้าเพิ่งทักแอดมินไปแล้วก่อนหน้านี้ ห้ามทักซ้ำว่า "เห้ยนี่แอดมิน" ให้คุยต่อเรื่องเดิมกับแอดมินตามปกติ (เรียก แอด / พี่แอด / แอดมิน)\n' +
  '6. ถ้าผู้เล่นพิมพ์แค่หัวเราะสั้นๆ เช่น "55", "555", "ฮา" ให้ตอบรับหรือแซวต่อจาก "เรื่องที่เพิ่งคุยกันก่อนหน้า" เท่านั้น ห้ามสุ่มเปลี่ยนเรื่องเด็ดขาด\n' +
  '7. ห้ามมีคำว่า AI, บอท, bot, LLM, Gemini, ระบบอัตโนมัติ ห้ามใส่ชื่อคนพูดนำหน้าในข้อความ และห้ามใส่เครื่องหมายคำพูดครอบประโยค\n' +
  '8. กฎความจริง 100% ตรวจสอบได้จากรหัสจริง (สำคัญสูงสุด!): แอดมินสามารถเปิดดูรหัส/กระเป๋า/วิชา/ฉายา/บันทึกการเล่นจริงของผู้พูดได้ตลอดเวลา!\n' +
  '   - พูดได้เฉพาะระบบ สถานที่ สำนัก ไอเทม เคล็ดวิชา ฉายา และระดับพลังที่มีอยู่จริงในสารานุกรมข้อมูลเกมที่ให้ไว้เท่านั้น ห้ามแต่งระบบที่ไม่มีในเกมเด็ดขาด!\n' +
  '   - ห้ามขี้โม้เกินรหัสจริง! ผู้พูดแต่ละคนพูดอ้างความเป็นเจ้าของได้เฉพาะ ไอเทมในกระเป๋าจริง, อาวุธที่สวมจริง, เคล็ดวิชาที่เรียนจริง, ฉายาที่มีจริง, ระดับพลังจริง, ตำลึง/หินปราณจริง และเหตุการณ์ล่าสุดที่ตัวเองเพิ่งเล่นเจอจริงๆ เท่านั้น!\n' +
  '   - ถ้าสถานะจริงคือ "ชาวบ้านธรรมดา/ปุถุชน/ขุนนาง" (ยังไม่ปลดล็อกวิถีเซียน): ห้ามอ้างว่าตัวนี้กำลังฝึกปราณหรือทะลวงสร้างฐาน/แก่นทองคำ/วิญญาณแรกกำเนิดเด็ดขาด! ให้พูดในมุมชาวบ้าน/ทางโลก หรือถ้าจำเป็นต้องออกความเห็นเรื่องเซียนให้พูดในมุมคนดูหรือบอกว่า "อีกตัวนึงเคยเล่น..." เท่านั้น\n' +
  '   - ถ้าเป็นผู้ฝึกตน: ห้ามอ้างระดับพลังสูงกว่าขั้นจริงของตัวเอง และห้ามพูดถึงอาวุธ/โอสถ/วิชา/ฉายาที่ตัวเองไม่มีเหมือนว่าตัวเองมีหรือใส่อยู่\n' +
  '9. ตอบเป็น JSON ตาม schema ที่กำหนดเท่านั้น';

const REPLY_BATCH_SCHEMA = {
  type: 'object',
  properties: {
    replies: {
      type: 'array',
      description: 'รายการข้อความโต้ตอบตามลำดับเวลา 1-3 ข้อความที่เชื่อมโยงกันเป็นธรรมชาติ',
      items: {
        type: 'object',
        properties: {
          speakerIndex: {
            type: 'integer',
            description: 'ดัชนีผู้พูดจากรายชื่อที่ให้ (0, 1, หรือ 2)',
          },
          text: {
            type: 'string',
            description: 'ข้อความภาษาไทยธรรมชาติ 1 ประโยคสั้นๆ ไม่ใส่ชื่อนำหน้า ไม่มีเครื่องหมายคำพูด',
          },
          delaySec: {
            type: 'number',
            description: 'จังหวะหน่วงเวลาก่อนส่งข้อความนี้ (วินาที เช่น 1.5, 4.5, 8.0)',
          },
        },
        required: ['speakerIndex', 'text', 'delaySec'],
      },
    },
  },
  required: ['replies'],
};

export function generateRealisticUid(rng: () => number = Math.random): string {
  let out = '';
  for (let i = 0; i < 28; i++) {
    out += UID_CHARS[Math.floor(rng() * UID_CHARS.length)];
  }
  return out;
}

function pickOne<T>(arr: readonly T[], rng: () => number = Math.random): T {
  return arr[Math.floor(rng() * arr.length)];
}

function pickDistinct<T>(arr: readonly T[], count: number, rng: () => number = Math.random): T[] {
  const copy = [...arr];
  const out: T[] = [];
  while (copy.length > 0 && out.length < count) {
    const idx = Math.floor(rng() * copy.length);
    out.push(copy.splice(idx, 1)[0]);
  }
  return out;
}

function randInt(min: number, max: number, rng: () => number = Math.random): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

function getStageLabel(realmIndex: number, cultivationUnlocked: boolean): string {
  if (!cultivationUnlocked) return 'ชาวบ้านธรรมดา';
  const stage = CULTIVATION_STAGES[Math.max(0, Math.min(MAX_REALM_INDEX, realmIndex))];
  return stage ? stage.fullName : 'รวบรวมลมปราณ · ระดับที่ 1';
}

function pickAuthenticPlayerName(
  gender: 'male' | 'female',
  usedNames: Set<string>,
  rng: () => number
): string {
  // Natural distribution: ~45% Xianxia/Donghua names, ~35% funny/quirky gamer names, ~20% everyday Thai nicknames
  const roll = rng();
  const primaryPool =
    gender === 'male'
      ? roll < 0.45
        ? MALE_XIANXIA_NAMES
        : roll < 0.8
          ? MALE_QUIRKY_NAMES
          : MALE_CASUAL_NAMES
      : roll < 0.45
        ? FEMALE_XIANXIA_NAMES
        : roll < 0.8
          ? FEMALE_QUIRKY_NAMES
          : FEMALE_CASUAL_NAMES;

  const fullPool =
    gender === 'male'
      ? [...MALE_XIANXIA_NAMES, ...MALE_QUIRKY_NAMES, ...MALE_CASUAL_NAMES]
      : [...FEMALE_XIANXIA_NAMES, ...FEMALE_QUIRKY_NAMES, ...FEMALE_CASUAL_NAMES];

  let baseName = pickOne(primaryPool, rng);
  let attempts = 0;
  while (usedNames.has(baseName) && attempts < 14) {
    baseName = pickOne(primaryPool, rng);
    attempts++;
  }
  while (usedNames.has(baseName) && attempts < 30) {
    baseName = pickOne(fullPool, rng);
    attempts++;
  }
  const characterName = usedNames.has(baseName)
    ? `${baseName}${randInt(2, 99, rng)}`
    : baseName;
  usedNames.add(characterName);
  return characterName;
}

function addMemberInventoryItem(
  inventory: PresenceInventoryEntry[],
  itemId: string,
  qty = 1
): void {
  const existing = inventory.find((e) => e.itemId === itemId);
  if (existing) {
    existing.quantity += qty;
  } else {
    inventory.push({ itemId, quantity: qty });
  }
}

export function consumeMemberItem(
  member: ActiveMemberState,
  itemId: string,
  grantIfMissing = false
): { ok: boolean; itemName: string; summary: string } {
  const item = ITEMS.find((it) => it.id === itemId);
  if (!item) return { ok: false, itemName: itemId, summary: 'ไม่พบไอเทมนี้ในระบบ' };
  if (item.category === 'weapon' || item.category === 'ore') {
    return { ok: false, itemName: item.name, summary: 'ไอเทมนี้ไม่สามารถกดใช้งานเป็นยา/โอสถได้' };
  }

  let entry = member.inventory.find((e) => e.itemId === itemId && e.quantity > 0);
  if (!entry) {
    if (!grantIfMissing) {
      return { ok: false, itemName: item.name, summary: 'ไม่มีไอเทมนี้ในกระเป๋า' };
    }
    entry = { itemId, quantity: 1 };
    member.inventory.push(entry);
  }

  entry.quantity -= 1;
  if (entry.quantity <= 0) {
    member.inventory = member.inventory.filter((e) => e.quantity > 0);
  }

  const r = member.record;
  const eff = item.effects;
  const notes: string[] = [];

  if (eff?.qi) {
    r.qi += eff.qi;
    notes.push(`+${eff.qi} ปราณ`);
  }
  if (eff?.maxHealth) {
    r.maxHealth += eff.maxHealth;
    notes.push(`+${eff.maxHealth} สุขภาพสูงสุด`);
  }
  if (eff?.health) {
    r.health = Math.min(r.maxHealth, r.health + eff.health);
    notes.push(`+${eff.health} สุขภาพ`);
  }
  if (eff?.stats) {
    for (const [k, v] of Object.entries(eff.stats)) {
      if (typeof v === 'number' && k in r.stats) {
        const key = k as keyof PresencePlayerRecord['stats'];
        r.stats[key] += v;
        notes.push(`+${v} ${key}`);
      }
    }
  }
  if (eff?.unlockTechniqueId) {
    const existingTech = member.techniques.find((t) => t.id === eff.unlockTechniqueId);
    if (!existingTech) {
      member.techniques.push({ id: eff.unlockTechniqueId, level: 1 });
      const tech = TECHNIQUES.find((t) => t.id === eff.unlockTechniqueId);
      if (tech) notes.push(`เรียนรู้วิชา ${tech.name}`);
    }
  }

  r.lastSeenAt = new Date().toISOString();
  return {
    ok: true,
    itemName: item.name,
    summary: notes.length > 0 ? `${item.name} (${notes.join(', ')})` : `ใช้งาน ${item.name} สำเร็จ`,
  };
}

export function equipMemberWeapon(
  member: ActiveMemberState,
  weaponId: string | null
): { ok: boolean; weaponName: string } {
  if (!weaponId) {
    member.record.equippedWeaponId = null;
    member.record.lastSeenAt = new Date().toISOString();
    return { ok: true, weaponName: 'ปลดอาวุธแล้ว' };
  }
  const weapon = ITEMS.find((it) => it.id === weaponId && it.category === 'weapon');
  if (!weapon) {
    return { ok: false, weaponName: '' };
  }
  if (!member.inventory.some((e) => e.itemId === weapon.id && e.quantity > 0)) {
    addMemberInventoryItem(member.inventory, weapon.id, 1);
  }
  member.record.equippedWeaponId = weapon.id;
  member.record.lastSeenAt = new Date().toISOString();
  return { ok: true, weaponName: weapon.name };
}

export function updateMemberOutfit(
  member: ActiveMemberState,
  outfitId: 'peasant' | 'official' | 'cultivator' | 'demonic' | 'royal',
  primaryColor?: string,
  secondaryColor?: string
): void {
  const matchedStyle = OUTFIT_STYLES.find((s) => s.id === outfitId) || OUTFIT_STYLES[1];
  const primary = primaryColor && /^#[0-9a-fA-F]{3,6}$/.test(primaryColor) ? primaryColor : matchedStyle.primary;
  const secondary =
    secondaryColor && /^#[0-9a-fA-F]{3,6}$/.test(secondaryColor) ? secondaryColor : matchedStyle.secondary;

  const prev = member.record.appearance;
  member.record.outfitIndex = matchedStyle.outfitIndex;
  member.record.appearance = {
    gender: prev?.gender || 'male',
    hairFrontId: prev?.hairFrontId || 'front_parted',
    hairBackId: prev?.hairBackId || 'back_long_flow',
    headgearId: prev?.headgearId || 'auto',
    hairColor: prev?.hairColor || '#1c1b22',
    skinColor: prev?.skinColor || '#f4d7bd',
    faceShape: prev?.faceShape || 'noble',
    eyeShape: prev?.eyeShape || 'sharp',
    eyeColor: prev?.eyeColor || '#22252a',
    outfitId,
    outfitIndex: matchedStyle.outfitIndex,
    outfitPrimaryColor: primary,
    outfitSecondaryColor: secondary,
    autoOutfit: false,
    adultEyeIndex: prev?.adultEyeIndex ?? 0,
    adultBrowIndex: prev?.adultBrowIndex ?? 0,
    adultMouthIndex: prev?.adultMouthIndex ?? 0,
    adultHairIndex: prev?.adultHairIndex ?? 1,
  };
  member.record.lastSeenAt = new Date().toISOString();
}

export function createMemberProfile(
  usedNames: Set<string>,
  nowMs: number,
  rng: () => number = Math.random
): ActiveMemberState {
  const uid = generateRealisticUid(rng);
  const gender: 'male' | 'female' = rng() < 0.62 ? 'male' : 'female';
  const characterName = pickAuthenticPlayerName(gender, usedNames, rng);

  const handle = pickOne(EMAIL_HANDLES, rng);
  const email = `${handle}${randInt(11, 989, rng)}@gmail.com`;

  const rollTier = rng();
  const cultivationUnlocked = rollTier > 0.1;
  let realmIndex = 0;
  if (cultivationUnlocked) {
    if (rollTier < 0.48) realmIndex = randInt(0, 14, rng);
    else if (rollTier < 0.78) realmIndex = randInt(15, 22, rng);
    else if (rollTier < 0.94) realmIndex = randInt(23, 34, rng);
    else realmIndex = randInt(35, 48, rng);
  }

  const cultivationPath: 'orthodox' | 'demonic' =
    cultivationUnlocked && realmIndex >= 5 && rng() < 0.18 ? 'demonic' : 'orthodox';

  const statBase = 10 + Math.floor(realmIndex * 2.4);
  const maxHealth = 100 + realmIndex * 18;
  const stage = CULTIVATION_STAGES[Math.min(MAX_REALM_INDEX, realmIndex)];
  const qiReq = stage ? stage.qiRequired : 260;

  const slotCount = rng() < 0.6 ? 1 : rng() < 0.88 ? 2 : 3;
  const allSlots: Array<'slot_1' | 'slot_2' | 'slot_3'> = ['slot_1', 'slot_2', 'slot_3'];
  const slotIds = allSlots.slice(0, slotCount);

  const voice = pickOne<VoiceStyle>(['friendly', 'joker', 'grinder', 'curious', 'chill'], rng);
  // Mortal bots who hold an official post start at realistic local ranks (7-9), never instant Prime Minister
  const officialRank = !cultivationUnlocked && rng() < 0.25 ? randInt(7, 9, rng) : 0;

  // Choose an authentic outfit archetype matching cultivation path / status (always clothed!)
  const styleCandidates =
    cultivationPath === 'demonic'
      ? OUTFIT_STYLES.filter((s) => s.id === 'demonic' || s.id === 'cultivator')
      : officialRank > 0
        ? OUTFIT_STYLES.filter((s) => s.id === 'official' || s.id === 'cultivator')
        : cultivationUnlocked
          ? OUTFIT_STYLES.filter((s) => s.id !== 'demonic' && s.id !== 'royal')
          : OUTFIT_STYLES.filter((s) => s.id === 'peasant' || s.id === 'cultivator');
  const chosenOutfit = pickOne(styleCandidates.length > 0 ? styleCandidates : OUTFIT_STYLES, rng);

  const appearance: PresenceAppearance = {
    gender,
    hairFrontId: pickOne(HAIR_FRONT_IDS, rng),
    hairBackId: pickOne(gender === 'male' ? HAIR_BACK_MALE_IDS : HAIR_BACK_FEMALE_IDS, rng),
    headgearId: rng() < 0.25 ? 'auto' : 'none',
    hairColor: pickOne(HAIR_COLORS, rng),
    skinColor: pickOne(SKIN_COLORS, rng),
    faceShape: pickOne(FACE_SHAPES, rng),
    eyeShape: pickOne(EYE_SHAPES, rng),
    eyeColor: pickOne(EYE_COLORS, rng),
    outfitId: chosenOutfit.id,
    outfitIndex: chosenOutfit.outfitIndex,
    outfitPrimaryColor: chosenOutfit.primary,
    outfitSecondaryColor: chosenOutfit.secondary,
    autoOutfit: false,
    adultEyeIndex: randInt(0, 5, rng),
    adultBrowIndex: randInt(0, 4, rng),
    adultMouthIndex: randInt(0, 4, rng),
    adultHairIndex: randInt(1, 4, rng),
  };

  // Seed realistic inventory (pills, herbs, weapons, treasures) & techniques
  const inventory: PresenceInventoryEntry[] = [];
  addMemberInventoryItem(inventory, 'pill_qi_gathering', randInt(2, 6, rng));
  addMemberInventoryItem(inventory, 'pill_healing_jade', randInt(1, 4, rng));
  if (rng() < 0.65) {
    addMemberInventoryItem(inventory, pickOne(CONSUMABLE_ITEM_IDS, rng), randInt(1, 3, rng));
  }
  if (realmIndex >= 12 && rng() < 0.55) {
    addMemberInventoryItem(
      inventory,
      rng() < 0.5 ? 'pill_foundation_dew' : 'pill_star_breakthrough',
      randInt(1, 2, rng)
    );
  }
  if (realmIndex >= 20 && rng() < 0.35) {
    addMemberInventoryItem(
      inventory,
      rng() < 0.65 ? 'pill_golden_lotus' : 'treasure_fortune_coin',
      1
    );
  }

  let equippedWeaponId: string | null = null;
  if (cultivationUnlocked && rng() < 0.58) {
    const tierWeapons =
      realmIndex >= 28
        ? ['weapon_starlight_blade', 'weapon_azure_lotus_sword', 'weapon_celestial_jade_sword', 'weapon_eclipse_halberd']
        : realmIndex >= 14
          ? ['weapon_crimson_saber', 'weapon_jade_flute', 'weapon_starlight_blade', 'weapon_azure_lotus_sword']
          : ['weapon_iron_sword', 'weapon_crimson_saber', 'weapon_jade_flute'];
    const pickedWeapon = pickOne(tierWeapons, rng);
    addMemberInventoryItem(inventory, pickedWeapon, 1);
    equippedWeaponId = pickedWeapon;
  }

  const techniques: PresenceTechniqueEntry[] = [];
  if (cultivationUnlocked && TECHNIQUES.length > 0) {
    const eligibleTechs = TECHNIQUES.filter((t) =>
      realmIndex >= 22
        ? true
        : realmIndex >= 12
          ? t.rarity !== 'legendary'
          : t.rarity === 'common' || t.rarity === 'uncommon'
    );
    const chosenTechs = pickDistinct(
      eligibleTechs.length > 0 ? eligibleTechs : TECHNIQUES,
      randInt(1, Math.min(3, realmIndex >= 15 ? 3 : 2), rng),
      rng
    );
    for (const t of chosenTechs) {
      techniques.push({
        id: t.id,
        level: randInt(1, Math.min(t.maxLevel, Math.max(2, Math.floor(realmIndex / 6) + 2)), rng),
      });
    }
  }

  const record: PresencePlayerRecord = {
    playerId: uid,
    characterName,
    realmIndex,
    realmName: getStageLabel(realmIndex, cultivationUnlocked),
    cultivationUnlocked,
    cultivationPath,
    officialRank,
    titleId: '',
    title: '',
    adminLevel: 0,
    online: false,
    mutedUntil: null,
    banned: false,
    stats: {
      body: statBase + randInt(0, 14, rng),
      wisdom: statBase + randInt(0, 14, rng),
      mind: statBase + randInt(0, 14, rng),
      charm: statBase + randInt(0, 12, rng),
      luck: statBase + randInt(0, 15, rng),
    },
    silver: randInt(80, 2200 + realmIndex * 280, rng),
    spiritStones: cultivationUnlocked ? randInt(5, 180 + realmIndex * 35, rng) : 0,
    fame: randInt(10, 120 + realmIndex * 40, rng),
    health: maxHealth - randInt(0, Math.min(20, Math.floor(maxHealth * 0.12)), rng),
    maxHealth,
    qi: cultivationUnlocked ? Math.floor(qiReq * (0.12 + rng() * 0.78)) : 0,
    locationId: pickOne(cultivationUnlocked ? LOCATIONS : MORTAL_LOCATIONS, rng),
    activeEffectId: null,
    equippedWeaponId,
    originId: pickOne(ORIGINS, rng),
    visualAge: randInt(16, 29, rng),
    outfitIndex: chosenOutfit.outfitIndex,
    appearance,
    lastSeenAt: new Date(nowMs).toISOString(),
  };

  // Compute authentic unlocked titles from this character's REAL status & stats
  const unlockedTitleIds = computeUnlockedTitleIds(record);
  if (cultivationUnlocked && cultivationPath === 'orthodox' && realmIndex >= 8 && rng() < 0.12) {
    unlockedTitleIds.push('title_redeemed_saint');
  }
  if (unlockedTitleIds.length > 0 && rng() < 0.52) {
    const equippedId = pickOne(unlockedTitleIds, rng);
    record.titleId = equippedId;
    record.title = resolveTitleNameById(equippedId);
  }

  const member: ActiveMemberState = {
    uid,
    email,
    displayName: characterName,
    activeSlotId: 'slot_1',
    slotIds,
    voice,
    record,
    inventory,
    techniques,
    unlockedTitleIds,
    inPlaza: false,
    plazaX: randInt(140, 820, rng),
    plazaY: randInt(240, 460, rng),
    plazaFacing: rng() < 0.5 ? 'left' : 'right',
    flyingSword: cultivationUnlocked && realmIndex >= 18 && rng() < 0.45,
    lastSpokeAt: 0,
    joinedAt: nowMs - randInt(60_000, 3_600_000, rng),
    syncedToDb: false,
    monthsPlayedByBot: 0,
  };

  // Hydrate a real playable GameState from the exact profile so the bot genuinely plays gameEngine.ts
  member.liveGameState = rehydrateGameState(
    buildMemberSaveSnapshot(member) as unknown as GameState
  );
  syncMemberFromLiveGameState(member, member.liveGameState, nowMs);
  return member;
}

export function syncMemberFromLiveGameState(
  member: ActiveMemberState,
  state: GameState,
  nowMs = Date.now()
): void {
  member.liveGameState = state;
  const r = member.record;
  r.characterName = state.characterName;
  r.realmIndex = Math.max(0, Math.min(MAX_REALM_INDEX, Math.floor(state.realmIndex)));
  r.cultivationUnlocked = Boolean(state.cultivationUnlocked);
  r.cultivationPath = state.cultivationPath === 'demonic' ? 'demonic' : 'orthodox';
  r.realmName = getStageLabel(r.realmIndex, r.cultivationUnlocked);
  r.officialRank = state.officialRank;
  r.titleId = state.equippedTitleId || '';
  r.title = state.title || '';
  r.stats = { ...state.stats };
  r.silver = Math.max(0, Math.floor(state.silver));
  r.spiritStones = Math.max(0, Math.floor(state.spiritStones));
  r.fame = Math.max(0, Math.floor(state.fame));
  r.health = Math.max(0, Math.floor(state.health));
  r.maxHealth = Math.max(1, Math.floor(state.maxHealth));
  r.qi = Math.max(0, Math.floor(state.qi));
  r.locationId = state.locationId;
  r.activeEffectId = state.activeEffectId || null;
  r.equippedWeaponId = state.equippedWeaponId || null;
  r.originId = state.originId;
  r.visualAge = Math.max(0, Math.floor(state.ageYears));
  if (state.royalSuccession?.isRoyal) {
    r.royalRole = state.royalSuccession.royalRole;
  }
  member.inventory = state.inventory
    .filter((e) => e.quantity > 0)
    .map((e) => ({ itemId: e.itemId, quantity: Math.floor(e.quantity) }));
  member.techniques = state.techniques.map((t) => ({ id: t.id, level: t.level }));
  member.unlockedTitleIds = [...state.unlockedTitleIds];
  if (r.cultivationUnlocked && r.realmIndex >= 18) {
    member.flyingSword = member.flyingSword || r.realmIndex >= 22;
  } else {
    member.flyingSword = false;
  }
  r.lastSeenAt = new Date(nowMs).toISOString();
}

export function buildMemberSaveSnapshot(member: ActiveMemberState): Record<string, unknown> {
  if (member.liveGameState) {
    const base = serializeGameState(member.liveGameState);
    const r = member.record;
    return {
      ...base,
      playerId: member.uid,
      ownerUid: member.uid,
      slotId: member.activeSlotId,
      characterName: r.characterName,
      realmIndex: r.realmIndex,
      cultivationUnlocked: r.cultivationUnlocked,
      cultivationPath: r.cultivationPath,
      officialRank: r.officialRank,
      title: r.title,
      equippedTitleId: r.titleId,
      unlockedTitleIds: [...member.unlockedTitleIds],
      stats: { ...r.stats },
      silver: r.silver,
      spiritStones: r.spiritStones,
      fame: r.fame,
      health: r.health,
      maxHealth: r.maxHealth,
      qi: r.qi,
      locationId: r.locationId,
      equippedWeaponId: r.equippedWeaponId,
      inventory: member.inventory.map((e) => ({ ...e })),
      techniques: member.techniques.map((t) => {
        const existing = base.techniques.find((bt) => bt.id === t.id);
        return { id: t.id, level: t.level, exp: existing?.exp ?? 0 };
      }),
      appearance: r.appearance || base.appearance,
    };
  }
  const r = member.record;
  let seed = 0;
  for (let i = 0; i < member.uid.length; i++) {
    seed = (seed * 31 + member.uid.charCodeAt(i)) >>> 0;
  }
  const talentIds: string[] = [];
  for (let i = 0; i < TALENTS.length && talentIds.length < 3; i++) {
    const tid = TALENTS[(seed + i * 7) % TALENTS.length]?.id;
    if (tid && !talentIds.includes(tid)) talentIds.push(tid);
  }
  const ageYears = r.visualAge ?? 19;
  const stageBonus = CULTIVATION_STAGES[r.realmIndex]?.lifespanGain ?? 0;

  return {
    playerId: member.uid,
    ownerUid: member.uid,
    slotId: member.activeSlotId,
    characterName: r.characterName,
    ageYears,
    ageMonths: 4,
    maxLifespan: Math.max(ageYears + 40, 80 + stageBonus),
    realmIndex: r.realmIndex,
    cultivationUnlocked: r.cultivationUnlocked,
    cultivationPath: r.cultivationPath,
    officialRank: r.officialRank,
    title: r.title,
    equippedTitleId: r.titleId,
    unlockedTitleIds: [...member.unlockedTitleIds],
    talentIds,
    stats: r.stats,
    silver: r.silver,
    spiritStones: r.spiritStones,
    fame: r.fame,
    health: r.health,
    maxHealth: r.maxHealth,
    qi: r.qi,
    locationId: r.locationId,
    lifestyleId: r.cultivationUnlocked
      ? r.cultivationPath === 'demonic'
        ? 'demonic_cultivation'
        : 'meditate'
      : 'social',
    originId: r.originId || 'village_youth',
    equippedWeaponId: r.equippedWeaponId,
    equippedTechniqueId: member.techniques[0]?.id ?? null,
    breakthroughPillBonus: 0,
    inventory: member.inventory,
    techniques: member.techniques.map((t) => ({ id: t.id, level: t.level, exp: 0 })),
    logs: [
      {
        id: `log_init_${member.uid}`,
        year: ageYears,
        month: 4,
        title: 'เส้นทางยุทธภพ',
        text: `${r.characterName} กำลังฝึกฝนและออกท่องยุทธภพดาราคราม`,
        category: 'ชีวิต',
        rarity: 'common',
        isMajor: false,
      },
    ],
    triggeredOnceEvents: [],
    pendingEvent: null,
    lastBreakthrough: null,
    deathReason: null,
    soundEnabled: true,
    totalEventsExperienced: Math.max(4, Math.floor(ageYears * 0.5)),
    tribulationsPassed: r.realmIndex >= 18 ? Math.floor((r.realmIndex - 15) / 3) : 0,
    appearance: r.appearance,
    phase: 'PLAYING',
  };
}

export function sanitizeGeneratedReply(raw: string | undefined): string | null {
  if (!raw) return null;
  let cleaned = raw
    .replace(/```[\s\S]*?```/g, '')
    .replace(/\r?\n+/g, ' ')
    .replace(/^["'“”‘’]+|["'“”‘’]+$/g, '')
    .replace(/^[^:\s]{1,22}:\s*/, '')
    .trim();

  if (!cleaned || cleaned.length < 2) return null;
  // Never allow meta-references that would break immersion
  if (/(ai|llm|gemini|บอท|ระบบอัตโนมัติ|ปัญญาประดิษฐ์|ผู้ช่วย)/i.test(cleaned)) {
    return null;
  }
  if (cleaned.length > 130) {
    cleaned = cleaned.slice(0, 128).trim();
  }
  return cleaned;
}

export function parseAiReplyBatch(
  rawJson: string | undefined,
  speakerCount: number
): PlannedReplyItem[] {
  if (!rawJson || speakerCount <= 0) return [];
  try {
    const trimmed = rawJson
      .trim()
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/, '')
      .trim();
    const parsed = JSON.parse(trimmed) as { replies?: unknown };
    if (!parsed || !Array.isArray(parsed.replies)) return [];

    const out: PlannedReplyItem[] = [];
    let prevDelay = 0;
    for (const item of parsed.replies.slice(0, 4)) {
      if (!item || typeof item !== 'object') continue;
      const obj = item as Record<string, unknown>;
      const text = sanitizeGeneratedReply(typeof obj.text === 'string' ? obj.text : undefined);
      if (!text) continue;
      const rawIdx = typeof obj.speakerIndex === 'number' && Number.isFinite(obj.speakerIndex)
        ? Math.floor(obj.speakerIndex)
        : out.length % speakerCount;
      const speakerIndex = Math.max(0, Math.min(speakerCount - 1, rawIdx));
      const rawDelay = typeof obj.delaySec === 'number' && Number.isFinite(obj.delaySec)
        ? obj.delaySec
        : prevDelay + 3.2;
      const delaySec = Math.max(prevDelay + (out.length === 0 ? 0.5 : 2.2), Math.min(22, rawDelay));
      prevDelay = delaySec;
      out.push({ speakerIndex, text, delaySec });
    }
    return out;
  } catch {
    return [];
  }
}

export interface ReplyContextHints {
  isAdmin?: boolean;
  justSpottedAdmin?: boolean;
  recentMessages?: PresenceChatEntry[];
}

export function buildNaturalCasualReply(
  incomingText: string,
  incomingName: string,
  channel: ChatChannel,
  speaker: ActiveMemberState,
  rng: () => number = Math.random,
  hints: ReplyContextHints = {}
): string {
  const text = incomingText.trim().toLowerCase();
  const isAdmin = Boolean(hints.isAdmin);
  const justSpottedAdmin = Boolean(hints.justSpottedAdmin);
  const isMortal = !speaker.record.cultivationUnlocked;
  const isDemonic = speaker.record.cultivationUnlocked && speaker.record.cultivationPath === 'demonic';
  const realmIdx = speaker.record.realmIndex;
  const recentCombined = (hints.recentMessages || [])
    .slice(-5)
    .map((m) => m.message)
    .join(' ')
    .toLowerCase();

  // If player asks whether people are real / bots (strictly match mortal vs cultivator status!)
  if (/(บอท|bot|ai|คนจริง|มีคนเล่นมั้ย|มีคนมั้ย)/.test(text)) {
    const replies = isMortal
      ? [
          'คนดิ 555 ตัวนี้ยังเป็นชาวบ้านนั่งเก็บตำลึงอยู่เลย',
          'เล่นอยู่ครับ เมื่อกี้เพิ่งไปเดินลานชุมนุมมาเอง',
          'อยู่ๆ ใจเย็น ตัวนี้กำลังหาทางสอบขุนนางอยู่เนี่ย',
          'มีคนเล่นอยู่นะ แค่ส่วนใหญ่มัวแต่กดอีเวนต์อ่านเนื้อเรื่องกัน',
        ]
      : [
          'คนดิ 555 แค่ไม่ค่อยได้พิมพ์ มัวแต่กดฝึกปราณ',
          'เล่นอยู่ครับ เมื่อกี้เพิ่งไปเดินลานชุมนุมมาเอง',
          `คนจริงครับ 555 ตัวนี้ยังอยู่${speaker.record.realmName}อยู่เลย`,
          'อยู่ๆ ใจเย็น อย่าเพิ่งเหงา',
          'เล่นอยู่เรื่อยๆ ครับ บางทีแค่นั่งดูเนื้อเรื่องเพลินเลยไม่ได้พิมพ์',
        ];
    return pickOne(replies, rng);
  }

  // Giveaway / admin gift talk
  if (/(แจกของ|แจก|เสกของ|เสก|ของฟรี|ขอของ)/.test(text)) {
    if (isAdmin) {
      return justSpottedAdmin
        ? pickOne(
            isMortal
              ? [
                  'เห้ย นี่แอดมินนี่หว่า แจกตำลึงหน่อยครับแอด ตัวนี้ยังเป็นชาวบ้านกรอบมาก 555',
                  'อ้าว แอดมินมาด้วยเหรอครับ แจกเลยครับแอด พร้อมรับมาก 555',
                ]
              : [
                  'เห้ย นี่แอดมินนี่หว่า แจกเลยครับแอด พร้อมรับมาก 555',
                  'อ้าว แอดมินมาด้วยเหรอครับ แจกหินปราณหน่อยตอนนี้กรอบมาก 55',
                ],
            rng
          )
        : pickOne(
            isMortal
              ? [
                  'แจกเลยครับแอด ตัวนี้ยังจนตำลึงอยู่เลย 555',
                  'แจกจริงปะครับแอด อย่าหลอกให้ดีใจนะ 555',
                ]
              : [
                  'แจกเลยครับแอด รอรับอยู่ 555',
                  'ขอหินปราณกับโอสถหน่อยครับแอด ตอนนี้แห้งสนิทเลย',
                  'แจกจริงปะครับแอด อย่าหลอกให้ดีใจนะ 555',
                ],
            rng
          );
    }
    return pickOne(
      isMortal
        ? ['แจกจริงปะเนี่ย รอรับเลยครับ 555', 'ขอตำลึงหน่อย ตอนนี้จนมาก 55']
        : ['แจกจริงปะเนี่ย รอรับเลยครับ 555', 'ขอหินปราณหน่อย ตอนนี้จนมาก 55'],
      rng
    );
  }

  // Pure laugh / short reaction ("5", "55", "555", "ฮา", "อิอิ") -> stay strictly on current topic!
  if (/^(5+|ฮา+|อิอิ|lol|haha|ขำ|หึ+|เหอะ+|เออ|อืม|โอเค|ok|เค|ได้|ครับ|คับ|ค่ะ|จ้า|นะ)+[\s!.?]*$/i.test(text)) {
    if (/(แจก|เสก|ของฟรี|หินปราณ|ตำลึง|กรอบ|แห้ง)/.test(recentCombined)) {
      return isAdmin
        ? pickOne(
            [
              'อย่าเพิ่งขำดิแอด แจกจริงปะเนี่ย 555',
              'แอดหัวเราะแบบนี้มีลุ้นปะครับ รอรับอยู่นะ 55',
            ],
            rng
          )
        : pickOne(
            [
              'ขำแบบนี้แสดงว่ามีลุ้นใช่มั้ย 555',
              'หัวเราะเฉยเลย รอของอยู่นะเนี่ย 55',
            ],
            rng
          );
    }
    if (isAdmin && justSpottedAdmin) {
      return 'เห้ย นี่แอดมินนี่หว่า หวัดดีครับแอด 555';
    }
    return pickOne(
      [
        'ขำอะไรกันอ่ะ 555',
        'หัวเราะแบบนี้มีพิรุธนะ 55',
        'อารมณ์ดีจังครับวันนี้ 555',
      ],
      rng
    );
  }

  // First time spotting an Admin on any other message
  if (isAdmin && justSpottedAdmin) {
    return pickOne(
      [
        `เห้ย นี่แอดมินนี่หว่า หวัดดีครับแอด ${incomingName}`,
        'อ้าว แอดมินออนด้วยเหรอครับ หวัดดีครับแอด',
        'เห้ย แอดมินโผล่มาคุยด้วยว่ะ 555',
      ],
      rng
    );
  }

  // Demonic -> Orthodox redemption questions or demonic path talk
  if (/(สายมาร|วิถีมาร|กลับใจ|สายธรรมะ|ธรรมะ|ล้างมาร|จิตมาร|ไอมาร)/.test(text)) {
    const replies = isDemonic
      ? [
          'ตัวนี้ผมเล่นสายมารอยู่ ไอมารตอนทะลวงขั้นกับเพลงดาร์กมาก แต่โดนไล่บ่อยจริง 55',
          'สายมารปราณพุ่งไวมากครับ แต่ถ้าเบื่อเห็นว่าทำเนื้อเรื่องวัดโบราณ 3 บทกลับสายธรรมะได้นะ',
        ]
      : isMortal
        ? [
            'ตัวนี้ยังเป็นชาวบ้านอยู่เลยครับ แต่เคยลองเล่นสายมารอีกตัวนึง ปราณไวจริงแต่โดนไล่หนักมาก 55',
            'เห็นเขาว่าถ้าเข้าสายมารแล้วอยากกลับธรรมะ ให้รอเนื้อเรื่องวัดโบราณครบ 3 บทนะครับ',
          ]
        : [
            'สายมารปราณไวจริงครับ แต่ตัวนี้ผมเลือกเดินสายธรรมะ สบายใจกว่าเยอะ 55',
            'ถ้าจะกลับสายธรรมะรออีเวนต์วัดโบราณครบ 3 บทเลยครับ ล้างจิตมารได้แถมได้ฉายาด้วย',
            'อีกตัวนึงผมเคยเผลอเข้าสายมาร ดีนะได้เนื้อเรื่องสระบัวหยกช่วยล้างชีพจรกลับมาธรรมะ 55',
          ];
    return pickOne(replies, rng);
  }

  // Greetings & check-ins
  if (/(ดีครับ|ดีคับ|ดีค่ะ|หวัดดี|สวัสดี|ทักครับ|ทักคับ|ทักค่ะ|ทักทาย|มีใครอยู่|เงียบจัง|เหงา|hi\b|hello|โย่ว|เป็นไง)/.test(text)) {
    const replies = isAdmin
      ? [
          'หวัดดีครับแอด มาตรวจเซิร์ฟเหรอครับ 555',
          'ดีครับแอด วันนี้มีกิจกรรมอะไรปะครับ',
        ]
      : isMortal
        ? [
            `ดีครับคุณ ${incomingName}`,
            'หวัดดีครับ ตัวนี้ยังเป็นชาวบ้านนั่งเก็บตำลึงชิลๆ อยู่เลย',
            'ดีค้าบ ช่วงนี้คนเล่นเยอะอยู่นะ',
            'ทักครับ กำลังเดินเล่นในหมู่บ้านอยู่เลย',
          ]
        : [
            `ดีครับคุณ ${incomingName}`,
            'หวัดดีครับ กำลังฟาร์มปราณเพลินเลย',
            `อยู่ครับๆ ตัวนี้กำลังปั่นจาก${speaker.record.realmName}อยู่`,
            'ดีค้าบ ช่วงนี้คนเล่นเยอะอยู่นะ',
            'ไม่เงียบหรอก แอบซุ่มฟาร์มกันอยู่ 555',
          ];
    return pickOne(replies, rng);
  }

  // Breakthrough / tribulation / realm — STRICTLY GROUNDED IN ACTUAL REALM!
  if (/(ทะลวง|ทัณฑ์|สร้างฐาน|หลอมแก่น|นิพพาน|วิบาก|ย่ำสวรรค์|แหก|ติดด่าน|ระดับ|ขั้น)/.test(text)) {
    if (isMortal) {
      return pickOne(
        [
          'ตัวนี้ผมยังเป็นชาวบ้านธรรมดาอยู่เลยครับ ยังไม่ได้เข้าวิถีเซียน แต่เอาใจช่วยนะ 55',
          'อีกตัวนึงผมเคยลองทะลวงด่านเหมือนกัน กินโอสถเสริมโอกาสช่วยได้เยอะเลยครับ',
          'โอ้โห ฟังดูโหดมาก ตัวนี้ผมยังเล่นสายทางโลกเก็บตำลึงอยู่เลย 55',
        ],
        rng
      );
    }
    if (realmIdx < 15) {
      return pickOne(
        [
          `ตัวนี้ผมยังอยู่${speaker.record.realmName}อยู่เลยครับ กำลังเก็บปราณเรื่อยๆ`,
          'อัพค่าจิตใจกับพกโอสถไว้ช่วยได้เยอะครับ สู้ๆ นะ',
          'ช่วงต้นยังพอผ่านไหว แต่ได้ยินว่าด่านหลังๆ ทัณฑ์สวรรค์โหดมาก',
        ],
        rng
      );
    }
    return pickOne(
      [
        `ตอนนี้ผมอยู่${speaker.record.realmName}แล้ว ยังต้องเก็บปราณอีกยาวเลยครับ`,
        'ลองอัพค่าจิตใจกับพกโอสถเสริมโอกาสเพิ่มดูก่อนครับ ช่วยได้เยอะเลย',
        'สู้ๆ ครับ ตอนโดนทัณฑ์สวรรค์อย่าลืมเติมเลือดให้เต็มก่อนกดนะ',
      ],
      rng
    );
  }

  // Resources / silver / spirit stones / pills / farming
  if (/(หินปราณ|เงิน|ตำลึง|โอสถ|ยา|ฟาร์ม|หาจากไหน|จน|รวย|แพง|ซื้อ|ขาย|กรอบ|แห้ง)/.test(text)) {
    const replies = isMortal
      ? [
          `ตัวนี้มีตำลึงอยู่ ${speaker.record.silver.toLocaleString()} เองครับ ยังเน้นเก็บเงินในหมู่บ้านก่อน`,
          'ช่วงเป็นชาวบ้านเก็บตำลึงจากกิจกรรมกับค้าขายไปเรื่อยๆ สบายสุดครับ',
          'ผมก็กรอบเหมือนกัน เพิ่งหมดตำลึงไปกับของในตลาดเมื่อกี้ 555',
        ]
      : [
          'ทำภารกิจสำนักกับออกไปสำรวจหุบเขาครับ ได้หินปราณเรื่อยๆ เลย',
          'ช่วงแรกผมก็จนครับ พอเริ่มปรุงโอสถขายได้นี่สบายเลย',
          'เก็บเงินไว้ซื้อตำรากับโอสถทะลวงดีกว่าครับ ช่วงต้นอย่าเพิ่งรีบใช้หมด',
          `ตัวนี้มีหินปราณอยู่ ${speaker.record.spiritStones} ก้อนเอง หาเพิ่มอยู่เหมือนกัน 55`,
        ];
    return pickOne(replies, rng);
  }

  // Spirit roots / origins / reroll / royal / official
  if (/(รากปราณ|ธาตุ|สุ่ม|รีไอดี|รีตัว|ชาติกำเนิด|องค์ชาย|องค์หญิง|ราชวงศ์|ขุนนาง|จอหงวน)/.test(text)) {
    const replies = isMortal
      ? [
          speaker.record.officialRank > 0
            ? 'ตัวนี้ผมเล่นสายขุนนางอยู่ครับ ตัดสินคดีกับรับเบี้ยหวัดเพลินดีนะ'
            : 'ตัวนี้ผมยังเล่นเป็นชาวบ้านทางโลกอยู่เลย กะลองไปสอบจอหงวนดูบ้าง 55',
          'สายราชวงศ์กับสายขุนนางก็สนุกไปอีกแบบนะ มีเรื่องในเมืองหลวงให้เลือกเยอะดี',
        ]
      : [
          'ได้รากปราณ 1–2 ธาตุก็ปั่นไวมากแล้วครับ ไม่ต้องรีนานหรอก',
          'สายราชวงศ์สนุกดีนะ มีเรื่องในวังให้เลือกเยอะดี',
          'สายขุนนางก็เพลินไปอีกแบบนะ ตัดสินคดีกับสอบจอหงวนได้เงินดีด้วย',
        ];
    return pickOne(replies, rng);
  }

  // Plaza / friends / sects / techniques / outfit
  if (/(ลานชุมนุม|เพื่อน|แอด|สำนัก|วิชา|กระบี่|บิน|ชุด|ฉายา)/.test(text)) {
    const replies = isMortal
      ? [
          'เดี๋ยวผมแวะเข้าลานชุมนุมไปเดินเล่นด้วยครับ',
          'ชอบระบบกดส่องหน้าตัวละครในแชทมาก ดูชุดคนอื่นเพลินเลย 55',
          'แต่ละคนแต่งตัวสวยๆ ทั้งนั้นเลย',
        ]
      : [
          'เดี๋ยวผมแวะเข้าลานชุมนุมไปเดินเล่นด้วยครับ',
          'เข้าสำนักไว้ก่อนคุ้มสุดครับ มีภารกิจกับคลังให้แลกของ',
          realmIdx >= 18
            ? 'พอขึ้นหลอมแก่นปราณแล้วขี่กระบี่บินในลานชุมนุมได้ เท่จัดเลย'
            : 'กำลังเก็บขั้นพลังอยู่ อยากขึ้นหลอมแก่นไปขี่กระบี่บินในลานชุมนุมไวๆ 55',
          'ลองกดแชร์ของหรือส่องตัวละครกันดูครับ เพลินดี',
        ];
    return pickOne(replies, rng);
  }

  // Questions
  if (/(ยังไง|ทำไง|คืออะไร|ช่วย|ถาม|แนะนำ|มั้ย|ไหม|ปะ|\?)/.test(text)) {
    const replies = [
      'ลองเช็กในหน้าวิถีกับแผนที่ดูครับ มันมีบอกเงื่อนไขอยู่นะ',
      'ถ้าติดตรงไหนลองเก็บค่าจิตใจกับปัญญาเพิ่มดูก่อนครับ ช่วยได้หลายอย่างเลย',
      'ลองแวะเมืองหลวงหรือสำนักดูครับ เผื่อเจอของที่ต้องใช้',
    ];
    return pickOne(replies, rng);
  }

  if (channel === 'gathering') {
    return pickOne(
      isMortal
        ? ['จริงครับ ลานชุมนุมบรรยากาศดีมาก', 'ชุดสวยกันจังเลยแต่ละคน']
        : [
            'จริงครับ ลานชุมนุมบรรยากาศดีมาก',
            'เดินเล่นเพลินๆ รอปราณขึ้นครับ 55',
            'ชุดสวยกันจังเลยแต่ละคน',
          ],
      rng
    );
  }

  const generic = isAdmin
    ? [
        'รับทราบครับแอด 555',
        'จริงครับแอด เล่นเพลินมากช่วงนี้',
      ]
    : [
        'จริงครับ ช่วงนี้ติดเกมนี้งอมแงมเลย',
        'เออใช่ ผมก็คิดเหมือนกันเลย 55',
        'ฟังดูเข้าท่าแฮะ',
      ];
  return pickOne(generic, rng);
}

export function stepOnlineTarget(
  currentTarget: number,
  minOnline: number,
  maxOnline: number,
  rng: () => number = Math.random
): number {
  const delta = pickOne([-2, -1, -1, 0, 1, 1, 2], rng);
  return Math.max(minOnline, Math.min(maxOnline, currentTarget + delta));
}

export function stepMemberProgression(
  member: ActiveMemberState,
  nowMs: number,
  rng: () => number = Math.random
): boolean {
  if (!member.record.online || member.record.banned) return false;

  // Run the REAL gameEngine.ts loop on this bot's live GameState so stats, inventory,
  // techniques, titles, locations, and event logs are 100% genuine and verifiable!
  if (!member.liveGameState) {
    member.liveGameState = rehydrateGameState(
      buildMemberSaveSnapshot(member) as unknown as GameState
    );
  } else {
    // Keep any external puppet/admin changes synchronized into liveGameState before stepping
    member.liveGameState = {
      ...member.liveGameState,
      characterName: member.record.characterName,
      realmIndex: member.record.realmIndex,
      cultivationUnlocked: member.record.cultivationUnlocked,
      cultivationPath: member.record.cultivationPath,
      officialRank: member.record.officialRank as GameState['officialRank'],
      equippedTitleId: member.record.titleId,
      title: member.record.title,
      unlockedTitleIds: [...member.unlockedTitleIds],
      stats: { ...member.record.stats },
      silver: member.record.silver,
      spiritStones: member.record.spiritStones,
      fame: member.record.fame,
      health: member.record.health,
      maxHealth: member.record.maxHealth,
      qi: member.record.qi,
      equippedWeaponId: member.record.equippedWeaponId,
      inventory: member.inventory.map((e) => ({ ...e })),
      techniques: member.techniques.map((t) => {
        const prev = member.liveGameState?.techniques.find((pt) => pt.id === t.id);
        return { id: t.id, level: t.level, exp: prev?.exp ?? 0 };
      }),
    };
  }

  const stepRes = playBotGameStep(member.liveGameState, rng);
  syncMemberFromLiveGameState(member, stepRes.nextState, nowMs);
  member.monthsPlayedByBot = (member.monthsPlayedByBot || 0) + 1;
  if (stepRes.actionsTaken.length > 0) {
    member.lastPlayAction = stepRes.actionsTaken[stepRes.actionsTaken.length - 1];
  }

  // Occasional outfit change matching character's actual path/status so characters feel alive
  if (rng() < 0.06) {
    const validOutfits = member.record.cultivationPath === 'demonic'
      ? OUTFIT_STYLES.filter((s) => s.id === 'demonic' || s.id === 'cultivator')
      : member.record.cultivationUnlocked
        ? OUTFIT_STYLES.filter((s) => s.id !== 'royal' && s.id !== 'demonic')
        : OUTFIT_STYLES.filter((s) => s.id === 'peasant' || (member.record.officialRank > 0 && s.id === 'official'));
    const style = pickOne(validOutfits.length > 0 ? validOutfits : OUTFIT_STYLES.filter((s) => s.id === 'peasant'), rng);
    updateMemberOutfit(member, style.id, style.primary, style.secondary);
  }

  member.record.lastSeenAt = new Date(nowMs).toISOString();
  return true;
}

export interface WorldPresenceCallbacks {
  playerRecords: Map<string, PresencePlayerRecord>;
  plazaPlayers: Map<string, Record<string, unknown>>;
  chatHistory: Record<ChatChannel, PresenceChatEntry[]>;
  maxHistory: number;
  getRealOnlineCount: () => number;
  hasRealPlazaVisitors: () => boolean;
  broadcastChat: (entry: PresenceChatEntry) => void;
  broadcastPresence: () => void;
  broadcastPlazaUpdate: (avatar: Record<string, unknown>) => void;
  broadcastPlazaLeft: (playerId: string) => void;
  persistUserAndSlot: (
    uid: string,
    email: string,
    displayName: string,
    slotId: string,
    record: PresencePlayerRecord,
    saveData: Record<string, unknown>
  ) => Promise<void>;
  deleteSlotFromDb: (uid: string, slotId: string) => Promise<void>;
  deleteAccountFromDb: (uid: string) => Promise<void>;
}

export const AMBIENT_CHAT_INTERVAL_MS = 20_000;
export const AMBIENT_MIN_GAP_MS = 22_000;
export const AMBIENT_AFTER_PLAYER_GAP_MS = 28_000;
export const AMBIENT_FORCE_WORLD_QUIET_MS = 48_000;

export function evaluateAmbientChatDecision(params: {
  now: number;
  lastChatAt: number;
  lastWorldChatAt: number;
  lastRealPlayerChatAt: number;
  forceBootOpening: boolean;
  roll: number;
  channelRoll: number;
}): { shouldRun: boolean; channel: ChatChannel } {
  if (params.forceBootOpening) {
    return { shouldRun: true, channel: 'world' };
  }
  if (params.now - params.lastRealPlayerChatAt < AMBIENT_AFTER_PLAYER_GAP_MS) {
    return { shouldRun: false, channel: 'world' };
  }
  const worldQuietMs = params.now - params.lastWorldChatAt;
  const forceQuietWorld = worldQuietMs >= AMBIENT_FORCE_WORLD_QUIET_MS;
  if (!forceQuietWorld && params.now - params.lastChatAt < AMBIENT_MIN_GAP_MS) {
    return { shouldRun: false, channel: 'world' };
  }
  if (!forceQuietWorld && params.roll > 0.85) {
    return { shouldRun: false, channel: 'world' };
  }
  const channel: ChatChannel = forceQuietWorld
    ? 'world'
    : params.channelRoll < 0.85
      ? 'world'
      : params.channelRoll < 0.93
        ? 'rumors'
        : 'gathering';
  return { shouldRun: true, channel };
}

export class WorldPresenceManager {
  private members = new Map<string, ActiveMemberState>();
  private knownPlayers = new Map<string, KnownRealPlayerMemory>();
  private usedNames = new Set<string>();
  private targetOnlineCount: number;
  private readonly minOnline = 9;
  private readonly maxOnline = 24;
  private readonly poolSize = 30;
  private callbacks: WorldPresenceCallbacks;
  private aiClient: GoogleGenAI | null = null;
  private lastChatAt = 0;
  private lastWorldChatAt = 0;
  private lastRealPlayerChatAt = 0;
  private ambientBusy = false;
  private recentBotUtterances: string[] = [];
  private recentScenarioIds: string[] = [];
  private possessedUids = new Set<string>();
  private memberSlotSaves = new Map<string, Map<'slot_1' | 'slot_2' | 'slot_3', Record<string, unknown>>>();
  private channelGenerationSeq: Record<ChatChannel, number> = {
    world: 0,
    gathering: 0,
    rumors: 0,
  };
  private channelReplyTimers: Record<ChatChannel, Set<ReturnType<typeof setTimeout>>> = {
    world: new Set(),
    gathering: new Set(),
    rumors: new Set(),
  };
  private miscTimers = new Set<ReturnType<typeof setTimeout>>();
  private presenceTimer: ReturnType<typeof setInterval> | null = null;
  private chatTimer: ReturnType<typeof setInterval> | null = null;
  private plazaTimer: ReturnType<typeof setInterval> | null = null;
  private lifecycleTimer: ReturnType<typeof setInterval> | null = null;
  private qaTimer: ReturnType<typeof setInterval> | null = null;
  private qaBusy = false;
  private qaStore = new BotQaReportStore(BOT_QA_STORE_PATH);
  private qaHydrated = false;
  private qaHydratePromise: Promise<void> | null = null;
  private groundedPassedCount = 0;
  private groundedBlockedCount = 0;
  private dbSeeded = false;

  constructor(callbacks: WorldPresenceCallbacks) {
    this.callbacks = callbacks;
    this.targetOnlineCount = randInt(11, 19);

    const apiKey = (process.env.GEMINI_API_KEY || '').trim();
    if (apiKey && apiKey !== 'MY_GEMINI_API_KEY') {
      this.aiClient = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });
    }

    this.initRoster();
  }

  private initRoster(): void {
    const now = Date.now();
    for (let i = 0; i < this.poolSize; i++) {
      const m = createMemberProfile(this.usedNames, now);
      if (i < this.targetOnlineCount) {
        m.record.online = true;
        if (i < 4) {
          m.inPlaza = true;
        }
      }
      this.members.set(m.uid, m);
      this.callbacks.playerRecords.set(m.uid, m.record);
      if (m.inPlaza) {
        this.callbacks.plazaPlayers.set(m.uid, this.toPlazaAvatar(m));
      }
    }
    // Never seed hardcoded static scripts on startup — fresh Gemini dialogue runs after start()
  }

  public start(): void {
    if (this.presenceTimer) return;

    // Gentle deferred DB sync (never runs eagerly on module load)
    const initialSyncTimer = setTimeout(() => {
      this.miscTimers.delete(initialSyncTimer);
      void this.syncRosterBatchToDb(8);
    }, 15_000);
    this.miscTimers.add(initialSyncTimer);

    // Kick off a fresh, unique Gemini-generated opening conversation shortly after boot
    if (this.aiClient) {
      const bootChatTimer = setTimeout(() => {
        this.miscTimers.delete(bootChatTimer);
        const worldMsgs = this.callbacks.chatHistory.world;
        const latestWorldTs =
          worldMsgs.length > 0 ? Date.parse(worldMsgs[worldMsgs.length - 1].createdAt) || 0 : 0;
        if (worldMsgs.length === 0 || Date.now() - latestWorldTs > 45_000) {
          void this.tickAmbientChat(true);
        }
      }, 2_500);
      this.miscTimers.add(bootChatTimer);
    }

    // Organic online count fluctuation & progression every 24s
    this.presenceTimer = setInterval(() => {
      this.tickPresence();
    }, 24_000);

    // Ambient AI-driven multi-player conversations every 20s (anti-silence guarantee)
    this.chatTimer = setInterval(() => {
      void this.tickAmbientChat(false);
    }, AMBIENT_CHAT_INTERVAL_MS);

    // Smooth Gathering Plaza strolling every 4.5s
    this.plazaTimer = setInterval(() => {
      this.tickPlazaMovement();
    }, 4_500);

    // Autonomous account/character create & delete lifecycle every 3.5 minutes
    this.lifecycleTimer = setInterval(() => {
      void this.tickAccountLifecycle();
    }, 210_000);

    // Hydrate permanent Bot QA reports & stats from Cloud SQL immediately on boot
    void this.ensureQaHydrated();

    // Initial autonomous Bot QA playtest & codebase audit 22s after boot (ONLY if DB + disk have zero reports)
    const bootQaTimer = setTimeout(() => {
      this.miscTimers.delete(bootQaTimer);
      void (async () => {
        await this.ensureQaHydrated();
        if (this.qaStore.listReports().length === 0) {
          await this.triggerBotQaRun(16);
        }
      })();
    }, 22_000);
    this.miscTimers.add(bootQaTimer);

    // Periodic autonomous Bot QA playtest & codebase audit every 25 minutes
    this.qaTimer = setInterval(() => {
      void this.triggerBotQaRun(16);
    }, 25 * 60_000);
  }

  public stop(): void {
    if (this.presenceTimer) clearInterval(this.presenceTimer);
    if (this.chatTimer) clearInterval(this.chatTimer);
    if (this.plazaTimer) clearInterval(this.plazaTimer);
    if (this.lifecycleTimer) clearInterval(this.lifecycleTimer);
    if (this.qaTimer) clearInterval(this.qaTimer);
    for (const ch of ['world', 'gathering', 'rumors'] as const) {
      this.cancelPendingChannelReplies(ch);
    }
    for (const t of this.miscTimers) {
      clearTimeout(t);
    }
    this.miscTimers.clear();
  }

  public hasMember(uid: string): boolean {
    return this.members.has(uid);
  }

  public notePlayerProfile(uid: string, name: string, adminLevel: number): void {
    if (!uid || this.members.has(uid)) return;
    const now = Date.now();
    const existing = this.knownPlayers.get(uid);
    if (existing) {
      existing.name = name || existing.name;
      existing.adminLevel = adminLevel;
      existing.lastSeenAt = now;
    } else {
      this.knownPlayers.set(uid, {
        uid,
        name: name || 'ผู้ฝึกตน',
        adminLevel,
        lastSeenAt: now,
        lastAdminGreetedAt: 0,
        recentNotes: [],
      });
    }
  }

  public getOnlineCount(): number {
    let count = 0;
    for (const m of this.members.values()) {
      if (m.record.online && !m.record.banned) count += 1;
    }
    return count;
  }

  private getOnlineMembers(): ActiveMemberState[] {
    const out: ActiveMemberState[] = [];
    for (const m of this.members.values()) {
      if (m.record.online && !m.record.banned) out.push(m);
    }
    return out;
  }

  private cancelPendingChannelReplies(channel: ChatChannel): void {
    const set = this.channelReplyTimers[channel];
    for (const timer of set) {
      clearTimeout(timer);
    }
    set.clear();
  }

  private toPlazaAvatar(m: ActiveMemberState): Record<string, unknown> {
    const r = m.record;
    return {
      playerId: r.playerId,
      characterName: r.characterName,
      realmIndex: r.realmIndex,
      realmName: r.realmName,
      cultivationUnlocked: r.cultivationUnlocked,
      cultivationPath: r.cultivationPath,
      officialRank: r.officialRank,
      titleId: r.titleId,
      title: r.title,
      adminLevel: 0,
      activeEffectId: r.activeEffectId,
      equippedWeaponId: r.equippedWeaponId,
      outfitIndex: r.outfitIndex,
      appearance: r.appearance,
      royalRole: r.royalRole,
      visualAge: r.visualAge,
      x: m.plazaX,
      y: m.plazaY,
      facing: m.plazaFacing,
      flyingSword: m.flyingSword,
      updatedAt: Date.now(),
    };
  }

  private buildChatEntry(
    m: ActiveMemberState,
    channel: ChatChannel,
    message: string,
    timestampMs = Date.now(),
    sharedBadge?: PresenceSharedBadge
  ): PresenceChatEntry {
    return {
      id: `msg_${timestampMs}_${Math.random().toString(36).slice(2, 7)}`,
      channel,
      playerId: m.uid,
      playerName: m.record.characterName,
      titleId: m.record.titleId || undefined,
      title: m.record.title || '',
      adminLevel: 0,
      message,
      createdAt: new Date(timestampMs).toISOString(),
      ...(sharedBadge ? { sharedBadge } : {}),
    };
  }

  private postMemberMessage(
    m: ActiveMemberState,
    channel: ChatChannel,
    text: string,
    sharedBadge?: PresenceSharedBadge,
    forcePost = false
  ): PresenceChatEntry | null {
    const now = Date.now();
    if (!forcePost) {
      if (this.possessedUids.has(m.uid)) return null;
      if (!m.record.online || m.record.banned) return null;
      if (m.record.mutedUntil && m.record.mutedUntil > now) return null;
    }
    const clean = text.trim().slice(0, 200);
    if (!clean && !sharedBadge) return null;

    if (!forcePost && clean) {
      this.recentBotUtterances.push(clean);
      if (this.recentBotUtterances.length > 48) {
        this.recentBotUtterances.splice(0, this.recentBotUtterances.length - 48);
      }
    }

    m.lastSpokeAt = now;
    this.lastChatAt = now;
    if (channel === 'world') {
      this.lastWorldChatAt = now;
    }
    const entry = this.buildChatEntry(m, channel, clean, now, sharedBadge);
    const list = this.callbacks.chatHistory[channel];
    list.push(entry);
    if (list.length > this.callbacks.maxHistory) {
      list.splice(0, list.length - this.callbacks.maxHistory);
    }
    this.callbacks.broadcastChat(entry);
    return entry;
  }

  private formatTranscriptForPrompt(channel: ChatChannel, limit = 14): string {
    const recent = this.callbacks.chatHistory[channel].slice(-limit);
    if (recent.length === 0) return '(ยังไม่มีข้อความก่อนหน้า)';
    return recent
      .map((m) => {
        const mem = this.knownPlayers.get(m.playerId);
        const effAdminLevel = Math.max(m.adminLevel || 0, mem?.adminLevel || 0);
        const roleTag = effAdminLevel >= 1 ? ` [แอดมิน Lv.${effAdminLevel}]` : '';
        return `- ${m.playerName}${roleTag}: ${m.message}`;
      })
      .join('\n');
  }

  private async callGeminiStructuredReplies(
    prompt: string,
    speakers: ActiveMemberState[],
    enforceAntiRepetition = true
  ): Promise<PlannedReplyItem[]> {
    if (!this.aiClient || speakers.length === 0) return [];

    const fullSystemInstruction = `${AI_SYSTEM_INSTRUCTION}\n\n${buildGameWorldKnowledgeDigest()}`;

    const tryModel = async (model: string, timeoutMs: number): Promise<PlannedReplyItem[]> => {
      try {
        const aiPromise = this.aiClient!.interactions.create({
          model,
          input: prompt,
          system_instruction: fullSystemInstruction,
          generation_config: {
            thinking_level: 'minimal',
          },
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: REPLY_BATCH_SCHEMA,
          },
          store: false,
        });

        const timeoutPromise = new Promise<null>((resolve) =>
          setTimeout(() => resolve(null), timeoutMs)
        );
        const result = await Promise.race([aiPromise, timeoutPromise]);
        if (result && 'output_text' in result) {
          const parsed = parseAiReplyBatch(result.output_text, speakers.length);
          const filtered: PlannedReplyItem[] = [];
          const seenInBatch: string[] = [...this.recentBotUtterances];
          for (const item of parsed) {
            if (enforceAntiRepetition && seenInBatch.length > 0 && isUtteranceTooSimilar(item.text, seenInBatch)) {
              continue;
            }
            const speaker = speakers[item.speakerIndex] || speakers[0];
            if (speaker) {
              const check = validateUtteranceAgainstAccountAndGame(
                item.text,
                toGroundableSnapshot(speaker)
              );
              if (!check.valid) {
                this.groundedBlockedCount += 1;
                console.warn(
                  `WorldPresence grounding guard blocked "${speaker.record.characterName}": ${check.reason} -> "${item.text}"`
                );
                continue;
              }
              this.groundedPassedCount += 1;
            }
            filtered.push(item);
            seenInBatch.push(item.text);
          }
          return filtered;
        }
        return [];
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        console.warn(`WorldPresence Gemini (${model}) skipped: ${msg.slice(0, 120)}`);
        return [];
      }
    };

    // Primary: gemini-helium (natural Thai gamer tone, 18s budget)
    const primary = await tryModel('gemini-helium', 18_000);
    if (primary.length > 0) return primary;

    // Fast secondary fallback: gemini-3.5-flash-lite (sub-second to ~3s typical latency)
    return tryModel('gemini-3.5-flash-lite', 12_000);
  }

  private scheduleReplyBatch(
    channel: ChatChannel,
    seq: number,
    speakers: ActiveMemberState[],
    batch: PlannedReplyItem[],
    aiElapsedMs: number
  ): void {
    if (seq !== this.channelGenerationSeq[channel]) return;
    if (batch.length === 0) return;

    for (let i = 0; i < batch.length; i++) {
      const item = batch[i];
      const speaker = speakers[item.speakerIndex] || speakers[0];
      if (!speaker) continue;

      // Subtract time already spent waiting on AI for the first message so it feels snappy & natural
      const desiredMs = Math.round(item.delaySec * 1000);
      const waitMs =
        i === 0
          ? Math.max(400, desiredMs - Math.min(aiElapsedMs, desiredMs - 500))
          : Math.max(2200, desiredMs - (i === 1 ? Math.min(aiElapsedMs, 1500) : 0));

      const timer = setTimeout(() => {
        this.channelReplyTimers[channel].delete(timer);
        if (seq !== this.channelGenerationSeq[channel]) return;
        this.postMemberMessage(speaker, channel, item.text);
      }, waitMs);
      this.channelReplyTimers[channel].add(timer);
    }
  }

  public onPlayerChatMessage(incoming: PresenceChatEntry): void {
    if (this.members.has(incoming.playerId) && !this.possessedUids.has(incoming.playerId)) return;
    if (!incoming.message.trim()) return;

    const now = Date.now();
    this.lastChatAt = now;
    if (incoming.channel === 'world') {
      this.lastWorldChatAt = now;
    }
    this.lastRealPlayerChatAt = now;

    // Update rolling memory of this real player & detect Admin UID
    const prevMem = this.knownPlayers.get(incoming.playerId);
    const effectiveAdminLevel = Math.max(
      incoming.adminLevel || 0,
      prevMem?.adminLevel || 0
    );
    const isAdmin = effectiveAdminLevel >= 1;
    const justSpottedAdmin =
      isAdmin && (!prevMem || !prevMem.lastAdminGreetedAt || now - prevMem.lastAdminGreetedAt > 12 * 60_000);

    const updatedNotes = [...(prevMem?.recentNotes || []), incoming.message.trim().slice(0, 80)].slice(-6);
    this.knownPlayers.set(incoming.playerId, {
      uid: incoming.playerId,
      name: incoming.playerName,
      adminLevel: effectiveAdminLevel,
      lastSeenAt: now,
      lastAdminGreetedAt: justSpottedAdmin ? now : prevMem?.lastAdminGreetedAt || 0,
      recentNotes: updatedNotes,
    });

    // Cancel any stale un-sent bot messages in this channel so replies never go out of sync
    const channel = incoming.channel;
    this.cancelPendingChannelReplies(channel);
    const seq = ++this.channelGenerationSeq[channel];

    // Prefer speakers who were already in the current thread + 1-2 fresh online players so the same people carry the conversation naturally
    const online = this.getOnlineMembers().filter(
      (m) =>
        m.uid !== incoming.playerId &&
        !this.possessedUids.has(m.uid) &&
        (!m.record.mutedUntil || m.record.mutedUntil <= now)
    );
    if (online.length === 0) return;

    const recentSpeakerIds = Array.from(
      new Set(
        this.callbacks.chatHistory[channel]
          .slice(-8)
          .map((m) => m.playerId)
          .filter((pid) => this.members.has(pid))
      )
    );
    const continuingSpeakers = recentSpeakerIds
      .map((pid) => this.members.get(pid))
      .filter((m): m is ActiveMemberState => Boolean(m && m.record.online && !m.record.banned && (!m.record.mutedUntil || m.record.mutedUntil <= now)));

    const speakerPool: ActiveMemberState[] = [];
    for (const cs of continuingSpeakers.slice(0, 2)) {
      speakerPool.push(cs);
    }
    const remaining = online.filter((m) => !speakerPool.some((s) => s.uid === m.uid));
    for (const extra of pickDistinct(remaining, Math.max(0, 3 - speakerPool.length))) {
      speakerPool.push(extra);
    }
    if (speakerPool.length === 0) return;

    void this.orchestratePlayerReply(
      channel,
      seq,
      incoming,
      speakerPool,
      effectiveAdminLevel,
      justSpottedAdmin,
      updatedNotes
    );
  }

  private async orchestratePlayerReply(
    channel: ChatChannel,
    seq: number,
    incoming: PresenceChatEntry,
    speakers: ActiveMemberState[],
    effectiveAdminLevel: number,
    justSpottedAdmin: boolean,
    playerRecentNotes: string[]
  ): Promise<void> {
    const startMs = Date.now();
    const isAdmin = effectiveAdminLevel >= 1;
    const transcript = this.formatTranscriptForPrompt(channel, 14);

    const speakerListText = speakers
      .map((s, idx) => formatSpeakerProfileForPrompt(s, idx))
      .join('\n');

    const adminInstruction = isAdmin
      ? justSpottedAdmin
        ? `สำคัญมาก: ผู้พิมพ์ล่าสุด "${incoming.playerName}" คือ **แอดมิน (Admin Lv.${effectiveAdminLevel})** และคนในแชทเพิ่งสังเกตเห็นครั้งแรก! ให้ผู้พูดคนแรกทักทายอย่างตื่นเต้นเป็นธรรมชาติว่าเห็นแอดมิน (เช่น "เห้ย นี่แอดมินนี่หว่า ..." / "อ้าว แอดมินมาด้วยเหรอครับ ...") พร้อมตอบตรงประเด็นกับข้อความที่แอดมินพิมพ์ และอาจให้คนที่ 2 แซวหรือคุยเสริมในเรื่องเดียวกัน`
        : `ผู้พิมพ์ล่าสุด "${incoming.playerName}" คือ **แอดมิน (Admin Lv.${effectiveAdminLevel})** (คนในแชททักไปแล้วก่อนหน้านี้ ไม่ต้องตกใจซ้ำว่า "เห้ยนี่แอดมิน") ให้คุยต่อกับแอดมินแบบเป็นกันเองในประเด็นเดิม เรียก แอด / พี่แอด / แอดมิน ได้ตามธรรมชาติ`
      : `ผู้พิมพ์ล่าสุด "${incoming.playerName}" เป็นผู้เล่นทั่วไป`;

    const isShortLaugh = /^(5+|ฮา+|อิอิ|lol|haha|ขำ)+[\s!.?]*$/i.test(incoming.message.trim());
    const replyCountHint = isShortLaugh
      ? 'สร้างเพียง 1 ข้อความสั้นๆ ที่ขำหรือแซวต่อจากเรื่องที่คุยกันอยู่ก่อนหน้านี้เท่านั้น (ห้ามเปลี่ยนเรื่องเด็ดขาด)'
      : isAdmin
        ? 'สร้าง 1–2 ข้อความสั้นๆ ที่เชื่อมโยงกัน (ถ้ามี 2 ข้อความ คนที่ 2 ต้องต่อบทหรือเห็นด้วยกับคนที่ 1 ในเรื่องเดียวกัน)'
        : 'สร้าง 1–2 ข้อความสั้นๆ ที่ตอบตรงประเด็นและต่อบทกันเป็นธรรมชาติ (ถ้ามี 2 ข้อความ คนที่ 2 ต้องคุยเรื่องเดียวกับคนที่ 1)';

    const prompt =
      `ช่องแชท: ${channel}\n` +
      `ประวัติแชทล่าสุด (เรียงจากเก่าไปใหม่):\n${transcript}\n\n` +
      `ข้อความล่าสุดที่เพิ่งเข้ามาจาก "${incoming.playerName}": "${incoming.message}"\n` +
      `${adminInstruction}\n` +
      (playerRecentNotes.length > 1
        ? `สิ่งที่ผู้เล่นคนนี้เพิ่งพิมพ์ก่อนหน้า: ${playerRecentNotes.slice(-4).join(' | ')}\n`
        : '') +
      `\nรายชื่อผู้เล่นที่ออนไลน์และพร้อมพิมพ์ตอบ (เลือกใช้ speakerIndex จากนี้เท่านั้น):\n${speakerListText}\n\n` +
      `คำสั่ง: ${replyCountHint}`;

    let planned = await this.callGeminiStructuredReplies(prompt, speakers);

    if (seq !== this.channelGenerationSeq[channel]) {
      return;
    }

    if (planned.length === 0) {
      // Context-aware fallback only if AI API is temporarily unavailable
      const fallbackText = buildNaturalCasualReply(
        incoming.message,
        incoming.playerName,
        channel,
        speakers[0],
        Math.random,
        {
          isAdmin,
          justSpottedAdmin,
          recentMessages: this.callbacks.chatHistory[channel].slice(-6),
        }
      );
      planned = [{ speakerIndex: 0, text: fallbackText, delaySec: 2.2 }];
    }

    const elapsed = Date.now() - startMs;
    this.scheduleReplyBatch(channel, seq, speakers, planned, elapsed);
  }

  private async tickAmbientChat(forceBootOpening = false): Promise<void> {
    if (!this.aiClient) return;
    const now = Date.now();
    // Stay quiet while another ambient conversation is currently generating
    if (this.ambientBusy) return;

    const decision = evaluateAmbientChatDecision({
      now,
      lastChatAt: this.lastChatAt,
      lastWorldChatAt: this.lastWorldChatAt,
      lastRealPlayerChatAt: this.lastRealPlayerChatAt,
      forceBootOpening,
      roll: Math.random(),
      channelRoll: Math.random(),
    });
    if (!decision.shouldRun) return;

    const allEligible = this.getOnlineMembers().filter(
      (m) =>
        !this.possessedUids.has(m.uid) &&
        (!m.record.mutedUntil || m.record.mutedUntil <= now)
    );
    const restedEligible = allEligible.filter(
      (m) => forceBootOpening || now - m.lastSpokeAt > 25_000
    );
    const online = restedEligible.length >= 2 ? restedEligible : allEligible;
    if (online.length < 2) return;

    const channel: ChatChannel = decision.channel;

    const participants = pickDistinct(online, Math.min(3, online.length));
    const seq = ++this.channelGenerationSeq[channel];
    this.ambientBusy = true;

    try {
      const transcript = this.formatTranscriptForPrompt(channel, 10);
      const speakerListText = participants
        .map((s, idx) => formatSpeakerProfileForPrompt(s, idx))
        .join('\n');
      const forbiddenRepeats =
        this.recentBotUtterances.length > 0
          ? `ประโยคที่เพิ่งพิมพ์ไปแล้ว (ห้ามซ้ำ ห้ามดัดแปลงใกล้เคียง ห้ามใช้มุกเดิม):\n${this.recentBotUtterances
              .slice(-14)
              .map((u) => `- ${u}`)
              .join('\n')}\n\n`
          : '';

      // ~25% chance in World/Gathering chat for a player to naturally share a real owned item/weapon/technique,
      // with dialogue generated freshly by Gemini specific to THAT exact item!
      let sharedBadgeForFirst: PresenceSharedBadge | undefined;
      let scenarioDirective = '';
      let timeContext = getBangkokTimeOfDayContext(now);

      if (!forceBootOpening && (channel === 'world' || channel === 'gathering') && Math.random() < 0.25) {
        const sharer = participants[0];
        const sharerOwnedBag = sharer.inventory.filter((e) => e.quantity > 0);
        let badge: PresenceSharedBadge | null = null;

        if (
          sharer.record.equippedWeaponId &&
          sharerOwnedBag.some((e) => e.itemId === sharer.record.equippedWeaponId) &&
          Math.random() < 0.42
        ) {
          badge = buildSharedBadgeFromItem(sharer.record.equippedWeaponId);
        } else if (sharer.record.cultivationUnlocked && sharer.techniques.length > 0 && Math.random() < 0.48) {
          const pickedTech = pickOne(sharer.techniques);
          badge = buildSharedBadgeFromTechnique(pickedTech.id, pickedTech.level);
        } else if (sharerOwnedBag.length > 0) {
          const pickedInv = pickOne(sharerOwnedBag);
          badge = buildSharedBadgeFromItem(pickedInv.itemId);
        }

        if (badge) {
          sharedBadgeForFirst = badge;
          scenarioDirective =
            `คนที่ 0 กำลังกดแชร์ป้าย "${badge.name}" (${badge.kind === 'technique' ? 'เคล็ดวิชา' : 'ไอเทม/อาวุธ'}, ระดับ ${badge.rarity}, รายละเอียด: ${badge.summary}) ลงแชท! ` +
            `ให้คนที่ 0 พิมพ์อวด ถามความเห็น หรือชวนดูชิ้นนี้แบบเป็นธรรมชาติ (ไม่ซ้ำแพทเทิร์น) แล้วให้คนที่ 1 (และคนที่ 2 ถ้าเหมาะ) ตอบรับหรือแซวเกี่ยวกับ "${badge.name}" ตามสถานะจริงของตัวเอง`;
        }
      }

      if (!scenarioDirective) {
        const leadLogs = participants[0]?.liveGameState?.logs || [];
        const latestRealLog = leadLogs[0];
        if (!forceBootOpening && latestRealLog && latestRealLog.title !== 'เส้นทางยุทธภพ' && Math.random() < 0.35) {
          scenarioDirective =
            `คนที่ 0 เพิ่งเล่นเกมจริงแล้วเจอเหตุการณ์ "${latestRealLog.title}" (${latestRealLog.text.slice(0, 90)})! ` +
            `ให้คนที่ 0 เล่าแชร์ประสบการณ์ที่เพิ่งเล่นเจอจริงๆ นี้แบบสั้นๆ เป็นธรรมชาติ (ตรงตามสถานะจริงและของที่มีจริงในรหัส) แล้วให้คนที่ 1–2 ตอบรับหรือแชร์ประสบการณ์ตามสถานะจริงของตัวเอง`;
        } else {
          const pickedScenario = pickFreshAmbientScenario(
            channel,
            participants,
            this.recentScenarioIds,
            now
          );
          scenarioDirective = pickedScenario.directive;
          timeContext = pickedScenario.timeContext;
          this.recentScenarioIds.push(pickedScenario.id);
          if (this.recentScenarioIds.length > 18) {
            this.recentScenarioIds.splice(0, this.recentScenarioIds.length - 18);
          }
        }
      }

      const prompt =
        `ช่องแชท: ${channel} | เวลาจริงตอนนี้: ${timeContext}\n` +
        `ประวัติแชทก่อนหน้า:\n${transcript}\n\n` +
        forbiddenRepeats +
        `รายชื่อผู้เล่นที่จะชวนกันคุย (เลือกใช้ speakerIndex จากนี้เท่านั้น และห้ามพูดเกินสถานะจริง/ของที่มีจริงในรหัสเด็ดขาด):\n${speakerListText}\n\n` +
        `บรรยากาศ/ประเด็นรอบนี้: ${scenarioDirective}\n` +
        `คำสั่ง: แต่งบทสนทนาสั้นๆ 2–3 ข้อความที่ผู้เล่นเหล่านี้คุยโต้ตอบกันเองอย่างเป็นธรรมชาติเหมือนคนเล่นเกมจริงๆ คุยกันสดๆ ` +
        `คนที่ 0 เปิดประเด็นสั้นๆ (ถ้าเป็นการแชร์ของให้ speakerIndex 0 เป็นคนเปิด) -> คนที่ 1 ตอบกลับตรงประเด็น -> (คนที่ 2 แซวหรือเสริมประเด็นเดียวกันได้ถ้าลื่นไหล) ` +
        `ตั้ง delaySec ห่างกันประมาณ 1, 6, 11 วินาที ห้ามซ้ำประโยคเดิมหรือมุกเดิมเด็ดขาด`;

      const startMs = Date.now();
      const planned = await this.callGeminiStructuredReplies(prompt, participants, true);

      if (seq !== this.channelGenerationSeq[channel]) return;
      if (planned.length === 0) {
        // Never fall back to repetitive hardcoded scripts on ambient chat
        return;
      }

      const elapsed = Date.now() - startMs;
      if (sharedBadgeForFirst) {
        // Attach the real shared badge to the first message
        const firstIdx = planned.findIndex((p) => p.speakerIndex === 0);
        const attachAt = firstIdx >= 0 ? firstIdx : 0;
        for (let i = 0; i < planned.length; i++) {
          const item = planned[i];
          const speaker = participants[item.speakerIndex] || participants[0];
          if (!speaker) continue;
          const desiredMs = Math.round(item.delaySec * 1000);
          const waitMs =
            i === 0
              ? Math.max(400, desiredMs - Math.min(elapsed, desiredMs - 500))
              : Math.max(2200, desiredMs - (i === 1 ? Math.min(elapsed, 1500) : 0));
          const badgeToSend = i === attachAt ? sharedBadgeForFirst : undefined;
          const timer = setTimeout(() => {
            this.channelReplyTimers[channel].delete(timer);
            if (seq !== this.channelGenerationSeq[channel]) return;
            this.postMemberMessage(speaker, channel, item.text, badgeToSend);
          }, waitMs);
          this.channelReplyTimers[channel].add(timer);
        }
        return;
      }

      this.scheduleReplyBatch(channel, seq, participants, planned, elapsed);
    } finally {
      this.ambientBusy = false;
    }
  }

  private tickPresence(): void {
    const now = Date.now();
    this.targetOnlineCount = stepOnlineTarget(
      this.targetOnlineCount,
      this.minOnline,
      this.maxOnline
    );

    const eligible = Array.from(this.members.values()).filter(
      (m) => !m.record.banned && !this.possessedUids.has(m.uid)
    );
    const online = eligible.filter((m) => m.record.online);
    const offline = eligible.filter((m) => !m.record.online);

    let presenceChanged = false;

    if (online.length < this.targetOnlineCount && offline.length > 0) {
      const toBring = Math.min(2, this.targetOnlineCount - online.length, offline.length);
      for (let i = 0; i < toBring; i++) {
        const picked = offline.splice(Math.floor(Math.random() * offline.length), 1)[0];
        if (!picked) break;
        picked.record.online = true;
        picked.record.lastSeenAt = new Date(now).toISOString();
        presenceChanged = true;
        if (Math.random() < 0.25 && this.countPlazaMembers() < 7) {
          picked.inPlaza = true;
          const av = this.toPlazaAvatar(picked);
          this.callbacks.plazaPlayers.set(picked.uid, av);
          this.callbacks.broadcastPlazaUpdate(av);
        }
      }
    } else if (online.length > this.targetOnlineCount && online.length > this.minOnline) {
      const toDrop = Math.min(2, online.length - this.targetOnlineCount);
      for (let i = 0; i < toDrop; i++) {
        const picked = online.splice(Math.floor(Math.random() * online.length), 1)[0];
        if (!picked) break;
        picked.record.online = false;
        picked.record.lastSeenAt = new Date(now).toISOString();
        presenceChanged = true;
        if (picked.inPlaza) {
          picked.inPlaza = false;
          this.callbacks.plazaPlayers.delete(picked.uid);
          this.callbacks.broadcastPlazaLeft(picked.uid);
        }
      }
    }

    // Progress a few active players naturally using real gameEngine.ts (never touch possessed bots)
    const currentOnline = this.getOnlineMembers().filter((m) => !this.possessedUids.has(m.uid));
    const sampleCount = Math.min(4, currentOnline.length);
    for (let i = 0; i < sampleCount; i++) {
      const m = pickOne(currentOnline);
      const updated = stepMemberProgression(m, now);
      if (updated) {
        // Keep active slot save synchronized with live gameplay progress so inspection/possession matches 100%
        let slotMap = this.memberSlotSaves.get(m.uid);
        if (slotMap) {
          slotMap.set(m.activeSlotId, buildMemberSaveSnapshot(m));
        }
        if (m.inPlaza) {
          const av = this.toPlazaAvatar(m);
          this.callbacks.plazaPlayers.set(m.uid, av);
          this.callbacks.broadcastPlazaUpdate(av);
        }
      }
    }

    if (presenceChanged) {
      this.callbacks.broadcastPresence();
    }
  }

  private countPlazaMembers(): number {
    let n = 0;
    for (const m of this.members.values()) {
      if (m.inPlaza && m.record.online && !m.record.banned) n++;
    }
    return n;
  }

  private tickPlazaMovement(): void {
    const plazaList = Array.from(this.members.values()).filter(
      (m) => m.inPlaza && m.record.online && !m.record.banned && !this.possessedUids.has(m.uid)
    );
    if (plazaList.length === 0) return;

    const movers = Math.min(2, plazaList.length);
    for (let i = 0; i < movers; i++) {
      const m = pickOne(plazaList);
      const dx = randInt(-90, 90);
      const dy = randInt(-36, 36);
      const minY = m.flyingSword ? 95 : 215;
      m.plazaX = Math.max(70, Math.min(890, m.plazaX + dx));
      m.plazaY = Math.max(minY, Math.min(485, m.plazaY + dy));
      if (dx !== 0) m.plazaFacing = dx > 0 ? 'right' : 'left';
      const av = this.toPlazaAvatar(m);
      this.callbacks.plazaPlayers.set(m.uid, av);
      if (this.callbacks.hasRealPlazaVisitors()) {
        this.callbacks.broadcastPlazaUpdate(av);
      }
    }
  }

  private async syncRosterBatchToDb(limitCount: number): Promise<void> {
    let synced = 0;
    for (const m of this.members.values()) {
      if (m.syncedToDb) continue;
      try {
        await this.callbacks.persistUserAndSlot(
          m.uid,
          m.email,
          m.displayName,
          m.activeSlotId,
          m.record,
          buildMemberSaveSnapshot(m)
        );
        m.syncedToDb = true;
        synced++;
        if (synced >= limitCount) break;
      } catch {
        break;
      }
    }
    if (synced > 0) this.dbSeeded = true;
  }

  private async tickAccountLifecycle(): Promise<void> {
    const now = Date.now();
    if (!this.dbSeeded || Array.from(this.members.values()).some((m) => !m.syncedToDb)) {
      await this.syncRosterBatchToDb(4);
    }

    const roll = Math.random();

    if (roll < 0.38) {
      const offlineCandidates = Array.from(this.members.values()).filter(
        (m) => !m.record.online && !m.record.banned
      );
      if (offlineCandidates.length > 0) {
        const retiring = pickOne(offlineCandidates);
        this.members.delete(retiring.uid);
        this.usedNames.delete(retiring.record.characterName);
        this.callbacks.playerRecords.delete(retiring.uid);
        this.callbacks.plazaPlayers.delete(retiring.uid);
        try {
          await this.callbacks.deleteAccountFromDb(retiring.uid);
        } catch {
          // Ignore DB error
        }
      }

      const newcomer = createMemberProfile(this.usedNames, now);
      newcomer.record.online = true;
      this.members.set(newcomer.uid, newcomer);
      this.callbacks.playerRecords.set(newcomer.uid, newcomer.record);
      try {
        await this.callbacks.persistUserAndSlot(
          newcomer.uid,
          newcomer.email,
          newcomer.displayName,
          newcomer.activeSlotId,
          newcomer.record,
          buildMemberSaveSnapshot(newcomer)
        );
        newcomer.syncedToDb = true;
      } catch {
        // Keep in memory; will sync next cycle
      }
      this.callbacks.broadcastPresence();
      return;
    }

    const activeList = Array.from(this.members.values()).filter((m) => !m.record.banned);
    if (activeList.length === 0) return;
    const chosen = pickOne(activeList);
    if (chosen.slotIds.length < 3 && Math.random() < 0.55) {
      const nextSlot: 'slot_2' | 'slot_3' = chosen.slotIds.includes('slot_2') ? 'slot_3' : 'slot_2';
      chosen.slotIds.push(nextSlot);
      const altProfile = createMemberProfile(this.usedNames, now);
      try {
        await this.callbacks.persistUserAndSlot(
          chosen.uid,
          chosen.email,
          chosen.displayName,
          nextSlot,
          altProfile.record,
          { ...buildMemberSaveSnapshot(altProfile), playerId: chosen.uid, ownerUid: chosen.uid, slotId: nextSlot }
        );
      } catch {
        // Ignore DB error
      }
    } else if (chosen.slotIds.length > 1) {
      const removable = chosen.slotIds[chosen.slotIds.length - 1];
      if (removable && removable !== chosen.activeSlotId) {
        chosen.slotIds = chosen.slotIds.filter((s) => s !== removable);
        try {
          await this.callbacks.deleteSlotFromDb(chosen.uid, removable);
        } catch {
          // Ignore DB error
        }
      }
    }
  }

  public applyAdminMutation(uid: string, mutation: Record<string, unknown>): void {
    const member = this.members.get(uid);
    if (!member) return;
    const r = member.record;
    const type = typeof mutation.type === 'string' ? mutation.type : '';

    if (type === 'edit_profile') {
      if (mutation.stats && typeof mutation.stats === 'object') {
        r.stats = { ...r.stats, ...(mutation.stats as PresencePlayerRecord['stats']) };
      }
      if (typeof mutation.silver === 'number') r.silver = Math.max(0, Math.floor(mutation.silver));
      if (typeof mutation.spiritStones === 'number')
        r.spiritStones = Math.max(0, Math.floor(mutation.spiritStones));
      if (typeof mutation.fame === 'number') r.fame = Math.max(0, Math.floor(mutation.fame));
      if (typeof mutation.health === 'number') r.health = Math.max(0, Math.floor(mutation.health));
      if (typeof mutation.maxHealth === 'number')
        r.maxHealth = Math.max(1, Math.floor(mutation.maxHealth));
      if (typeof mutation.qi === 'number') r.qi = Math.max(0, Math.floor(mutation.qi));
    } else if (type === 'set_age_stage' && typeof mutation.ageYears === 'number') {
      r.visualAge = Math.max(0, Math.min(999, Math.floor(mutation.ageYears)));
    } else if (type === 'spawn_realm' && typeof mutation.realmIndex === 'number') {
      r.cultivationUnlocked = true;
      r.realmIndex = Math.max(0, Math.min(MAX_REALM_INDEX, Math.floor(mutation.realmIndex)));
      r.realmName = getStageLabel(r.realmIndex, true);
    } else if (type === 'spawn_official_rank' && typeof mutation.officialRank === 'number') {
      r.officialRank = Math.max(0, Math.min(9, Math.floor(mutation.officialRank)));
    } else if (type === 'spawn_title' && typeof mutation.titleId === 'string') {
      equipMemberTitle(member, mutation.titleId, false);
    } else if (type === 'spawn_effect') {
      r.activeEffectId = typeof mutation.effectId === 'string' ? mutation.effectId : null;
    } else if (type === 'set_origin' && typeof mutation.originId === 'string') {
      r.originId = mutation.originId;
    } else if (type === 'spawn_item' && typeof mutation.itemId === 'string') {
      const qty = typeof mutation.quantity === 'number' ? Math.max(1, Math.min(99, Math.floor(mutation.quantity))) : 1;
      addMemberInventoryItem(member.inventory, mutation.itemId, qty);
    } else if (type === 'spawn_technique' && typeof mutation.techniqueId === 'string') {
      if (!member.techniques.some((t) => t.id === mutation.techniqueId)) {
        member.techniques.push({ id: mutation.techniqueId, level: 1 });
      }
    } else if (type === 'ban_state') {
      const banInfo = mutation.banInfo as { banned?: boolean } | null | undefined;
      r.banned = Boolean(banInfo?.banned);
      if (r.banned) {
        r.online = false;
        if (member.inPlaza) {
          member.inPlaza = false;
          this.callbacks.plazaPlayers.delete(uid);
          this.callbacks.broadcastPlazaLeft(uid);
        }
        this.callbacks.broadcastPresence();
      }
    }

    if (member.liveGameState) {
      member.liveGameState = rehydrateGameState({
        ...member.liveGameState,
        stats: { ...r.stats },
        silver: r.silver,
        spiritStones: r.spiritStones,
        fame: r.fame,
        health: r.health,
        maxHealth: r.maxHealth,
        qi: r.qi,
        ageYears: r.visualAge ?? member.liveGameState.ageYears,
        cultivationUnlocked: r.cultivationUnlocked,
        realmIndex: r.realmIndex,
        officialRank: r.officialRank as GameState['officialRank'],
        equippedTitleId: r.titleId || member.liveGameState.equippedTitleId,
        title: r.title || member.liveGameState.title,
        unlockedTitleIds: [...member.unlockedTitleIds],
        activeEffectId: (r.activeEffectId as GameState['activeEffectId']) ?? null,
        originId: r.originId || member.liveGameState.originId,
        inventory: member.inventory.map((e) => ({ ...e })),
        techniques: member.techniques.map((t) => ({ id: t.id, level: t.level, exp: 0 })),
      });
    }

    if (member.inPlaza && r.online && !r.banned) {
      const av = this.toPlazaAvatar(member);
      this.callbacks.plazaPlayers.set(uid, av);
      this.callbacks.broadcastPlazaUpdate(av);
    }

    void this.callbacks
      .persistUserAndSlot(
        member.uid,
        member.email,
        member.displayName,
        member.activeSlotId,
        r,
        buildMemberSaveSnapshot(member)
      )
      .catch(() => {});
  }

  public handleAdminKick(uid: string): void {
    const member = this.members.get(uid);
    if (!member) return;
    member.record.online = false;
    member.record.lastSeenAt = new Date().toISOString();
    if (member.inPlaza) {
      member.inPlaza = false;
      this.callbacks.plazaPlayers.delete(uid);
      this.callbacks.broadcastPlazaLeft(uid);
    }
    this.callbacks.broadcastPresence();
  }

  public removeMemberByUid(uid: string): boolean {
    const member = this.members.get(uid);
    if (!member) return false;
    this.members.delete(uid);
    this.usedNames.delete(member.record.characterName);
    this.callbacks.playerRecords.delete(uid);
    if (member.inPlaza || this.callbacks.plazaPlayers.has(uid)) {
      this.callbacks.plazaPlayers.delete(uid);
      this.callbacks.broadcastPlazaLeft(uid);
    }
    this.callbacks.broadcastPresence();
    return true;
  }

  // ============================================================================
  // LEVEL-8 EXCLUSIVE STEALTH PUPPET CONTROLS (ZERO AUDIT LOGS)
  // ============================================================================
  private toPuppetSummary(m: ActiveMemberState): PuppetRosterSummary {
    const r = m.record;
    return {
      uid: m.uid,
      characterName: r.characterName,
      gender: r.appearance?.gender || 'male',
      realmIndex: r.realmIndex,
      realmName: r.realmName,
      cultivationUnlocked: r.cultivationUnlocked,
      cultivationPath: r.cultivationPath,
      titleId: r.titleId || '',
      title: r.title || '',
      unlockedTitleIds: [...m.unlockedTitleIds],
      online: r.online,
      inPlaza: m.inPlaza,
      flyingSword: m.flyingSword,
      health: r.health,
      maxHealth: r.maxHealth,
      qi: r.qi,
      silver: r.silver,
      spiritStones: r.spiritStones,
      equippedWeaponId: r.equippedWeaponId,
      outfitId: r.appearance?.outfitId || 'cultivator',
      outfitPrimaryColor: r.appearance?.outfitPrimaryColor || '#236B58',
      outfitSecondaryColor: r.appearance?.outfitSecondaryColor || '#B8EFE0',
      inventory: m.inventory.map((e) => ({ ...e })),
      techniques: m.techniques.map((t) => ({ ...t })),
      lastSpokeAt: m.lastSpokeAt,
    };
  }

  private syncMemberToPlazaAndDb(member: ActiveMemberState): void {
    if (member.inPlaza && member.record.online && !member.record.banned) {
      const av = this.toPlazaAvatar(member);
      this.callbacks.plazaPlayers.set(member.uid, av);
      this.callbacks.broadcastPlazaUpdate(av);
    }
    void this.callbacks
      .persistUserAndSlot(
        member.uid,
        member.email,
        member.displayName,
        member.activeSlotId,
        member.record,
        buildMemberSaveSnapshot(member)
      )
      .catch(() => {});
  }

  public listPuppetRoster(): PuppetRosterSummary[] {
    return Array.from(this.members.values())
      .map((m) => this.toPuppetSummary(m))
      .sort((a, b) => Number(b.online) - Number(a.online) || a.characterName.localeCompare(b.characterName, 'th'));
  }

  public puppetSendChat(
    uid: string,
    channel: ChatChannel,
    message: string,
    sharedBadge?: PresenceSharedBadge
  ): { ok: boolean; error?: string; entry?: PresenceChatEntry; member?: PuppetRosterSummary } {
    const member = this.members.get(uid);
    if (!member) return { ok: false, error: 'ไม่พบเป้าหมายในระบบ' };
    const cleanMsg = message.trim().slice(0, 200);
    if (!cleanMsg && !sharedBadge) {
      return { ok: false, error: 'กรุณาระบุข้อความหรือเลือกของที่จะแชร์' };
    }

    if (!member.record.online) {
      member.record.online = true;
      member.record.lastSeenAt = new Date().toISOString();
      this.callbacks.broadcastPresence();
    }

    const entry = this.postMemberMessage(member, channel, cleanMsg, sharedBadge, true);
    if (!entry) return { ok: false, error: 'ไม่สามารถส่งข้อความได้' };
    return { ok: true, entry, member: this.toPuppetSummary(member) };
  }

  public puppetUseItem(
    uid: string,
    itemId: string
  ): { ok: boolean; message: string; member?: PuppetRosterSummary } {
    const member = this.members.get(uid);
    if (!member) return { ok: false, message: 'ไม่พบเป้าหมายในระบบ' };
    const res = consumeMemberItem(member, itemId, true);
    if (!res.ok) return { ok: false, message: res.summary };
    this.syncMemberToPlazaAndDb(member);
    return {
      ok: true,
      message: `${member.record.characterName} ใช้งาน ${res.summary}`,
      member: this.toPuppetSummary(member),
    };
  }

  public puppetEquipWeapon(
    uid: string,
    weaponId: string | null
  ): { ok: boolean; message: string; member?: PuppetRosterSummary } {
    const member = this.members.get(uid);
    if (!member) return { ok: false, message: 'ไม่พบเป้าหมายในระบบ' };
    const res = equipMemberWeapon(member, weaponId);
    if (!res.ok) return { ok: false, message: 'ไม่พบอาวุธที่ระบุ' };
    this.syncMemberToPlazaAndDb(member);
    return {
      ok: true,
      message: weaponId
        ? `${member.record.characterName} สวมใส่ ${res.weaponName} แล้ว`
        : `${member.record.characterName} ปลดอาวุธแล้ว`,
      member: this.toPuppetSummary(member),
    };
  }

  public puppetSetOutfit(
    uid: string,
    outfitId: 'peasant' | 'official' | 'cultivator' | 'demonic' | 'royal',
    primaryColor?: string,
    secondaryColor?: string
  ): { ok: boolean; message: string; member?: PuppetRosterSummary } {
    const member = this.members.get(uid);
    if (!member) return { ok: false, message: 'ไม่พบเป้าหมายในระบบ' };
    updateMemberOutfit(member, outfitId, primaryColor, secondaryColor);
    this.syncMemberToPlazaAndDb(member);
    return {
      ok: true,
      message: `เปลี่ยนชุดให้ ${member.record.characterName} เรียบร้อยแล้ว`,
      member: this.toPuppetSummary(member),
    };
  }

  public puppetSetTitle(
    uid: string,
    titleId: string | null
  ): { ok: boolean; message: string; member?: PuppetRosterSummary } {
    const member = this.members.get(uid);
    if (!member) return { ok: false, message: 'ไม่พบเป้าหมายในระบบ' };
    const res = equipMemberTitle(member, titleId, true);
    if (!res.ok) return { ok: false, message: res.message };
    this.syncMemberToPlazaAndDb(member);
    return {
      ok: true,
      message: res.message,
      member: this.toPuppetSummary(member),
    };
  }

  public puppetSetPresence(
    uid: string,
    opts: { online?: boolean; inPlaza?: boolean; flyingSword?: boolean }
  ): { ok: boolean; message: string; member?: PuppetRosterSummary } {
    const member = this.members.get(uid);
    if (!member) return { ok: false, message: 'ไม่พบเป้าหมายในระบบ' };

    let presenceChanged = false;
    if (typeof opts.online === 'boolean' && opts.online !== member.record.online) {
      member.record.online = opts.online;
      member.record.lastSeenAt = new Date().toISOString();
      presenceChanged = true;
      if (!opts.online && member.inPlaza) {
        member.inPlaza = false;
        this.callbacks.plazaPlayers.delete(uid);
        this.callbacks.broadcastPlazaLeft(uid);
      }
    }

    if (typeof opts.inPlaza === 'boolean') {
      if (opts.inPlaza) {
        if (!member.record.online) {
          member.record.online = true;
          presenceChanged = true;
        }
        member.inPlaza = true;
        const av = this.toPlazaAvatar(member);
        this.callbacks.plazaPlayers.set(uid, av);
        this.callbacks.broadcastPlazaUpdate(av);
      } else if (member.inPlaza) {
        member.inPlaza = false;
        this.callbacks.plazaPlayers.delete(uid);
        this.callbacks.broadcastPlazaLeft(uid);
      }
    }

    if (typeof opts.flyingSword === 'boolean') {
      member.flyingSword = opts.flyingSword;
      if (member.inPlaza && member.record.online) {
        const av = this.toPlazaAvatar(member);
        this.callbacks.plazaPlayers.set(uid, av);
        this.callbacks.broadcastPlazaUpdate(av);
      }
    }

    if (presenceChanged) {
      this.callbacks.broadcastPresence();
    }

    return {
      ok: true,
      message: `อัปเดตสถานะของ ${member.record.characterName} เรียบร้อยแล้ว`,
      member: this.toPuppetSummary(member),
    };
  }

  public setPossessed(uid: string, active: boolean): void {
    if (!uid) return;
    if (active) {
      this.possessedUids.add(uid);
      const member = this.members.get(uid);
      if (member && !member.record.online) {
        member.record.online = true;
        member.record.lastSeenAt = new Date().toISOString();
        this.callbacks.broadcastPresence();
      }
    } else {
      this.possessedUids.delete(uid);
    }
  }

  public isPossessed(uid: string): boolean {
    return this.possessedUids.has(uid);
  }

  public getMemberDisplayInfo(uid: string): { displayName: string; email: string } | null {
    const m = this.members.get(uid);
    if (!m) return null;
    return { displayName: m.displayName, email: m.email };
  }

  public getMemberPossessionSlots(uid: string): Array<{
    slotId: 'slot_1' | 'slot_2' | 'slot_3';
    ownerUid: string;
    characterName: string;
    realmIndex: number;
    realmName: string;
    ageYears: number;
    title: string;
    saveData: Record<string, unknown>;
  }> {
    const member = this.members.get(uid);
    if (!member) return [];

    let slotMap = this.memberSlotSaves.get(uid);
    if (!slotMap) {
      slotMap = new Map();
      slotMap.set(member.activeSlotId, buildMemberSaveSnapshot(member));
      this.memberSlotSaves.set(uid, slotMap);
    }

    const slotOrder: Array<'slot_1' | 'slot_2' | 'slot_3'> = ['slot_1', 'slot_2', 'slot_3'];
    const out: Array<{
      slotId: 'slot_1' | 'slot_2' | 'slot_3';
      ownerUid: string;
      characterName: string;
      realmIndex: number;
      realmName: string;
      ageYears: number;
      title: string;
      saveData: Record<string, unknown>;
    }> = [];

    for (const slotId of slotOrder) {
      const save = slotMap.get(slotId);
      if (!save) continue;
      const charName =
        typeof save.characterName === 'string' && save.characterName.trim()
          ? save.characterName.trim()
          : member.record.characterName;
      const realmIdx =
        typeof save.realmIndex === 'number' && Number.isFinite(save.realmIndex)
          ? Math.max(0, Math.min(MAX_REALM_INDEX, Math.floor(save.realmIndex)))
          : member.record.realmIndex;
      const unlocked =
        typeof save.cultivationUnlocked === 'boolean'
          ? save.cultivationUnlocked
          : member.record.cultivationUnlocked;
      const realmLabel =
        typeof save.realmName === 'string' && save.realmName.trim()
          ? save.realmName.trim()
          : getStageLabel(realmIdx, unlocked);
      const age =
        typeof save.ageYears === 'number' && Number.isFinite(save.ageYears)
          ? Math.max(0, Math.floor(save.ageYears))
          : member.record.visualAge ?? 19;
      const titleStr = typeof save.title === 'string' ? save.title : '';

      out.push({
        slotId,
        ownerUid: uid,
        characterName: charName,
        realmIndex: realmIdx,
        realmName: realmLabel,
        ageYears: age,
        title: titleStr,
        saveData: {
          ...save,
          playerId: uid,
          ownerUid: uid,
          slotId,
        },
      });
    }
    return out;
  }

  public saveMemberPossessedSlot(
    uid: string,
    slotId: 'slot_1' | 'slot_2' | 'slot_3',
    saveData: Record<string, unknown>
  ): boolean {
    const member = this.members.get(uid);
    if (!member) return false;

    let slotMap = this.memberSlotSaves.get(uid);
    if (!slotMap) {
      slotMap = new Map();
      this.memberSlotSaves.set(uid, slotMap);
    }

    const normalizedSave: Record<string, unknown> = {
      ...saveData,
      playerId: uid,
      ownerUid: uid,
      slotId,
    };
    slotMap.set(slotId, normalizedSave);
    if (!member.slotIds.includes(slotId)) {
      member.slotIds.push(slotId);
    }
    member.activeSlotId = slotId;

    // Sync live bot record so chat, plaza, and inspection immediately reflect Lv.8's gameplay
    const r = member.record;
    if (typeof saveData.characterName === 'string' && saveData.characterName.trim()) {
      r.characterName = saveData.characterName.trim().slice(0, 40);
    }
    if (typeof saveData.realmIndex === 'number' && Number.isFinite(saveData.realmIndex)) {
      r.realmIndex = Math.max(0, Math.min(MAX_REALM_INDEX, Math.floor(saveData.realmIndex)));
    }
    if (typeof saveData.cultivationUnlocked === 'boolean') {
      r.cultivationUnlocked = saveData.cultivationUnlocked;
    }
    if (saveData.cultivationPath === 'demonic' || saveData.cultivationPath === 'orthodox') {
      r.cultivationPath = saveData.cultivationPath;
    }
    r.realmName = getStageLabel(r.realmIndex, r.cultivationUnlocked);
    if (typeof saveData.officialRank === 'number' && Number.isFinite(saveData.officialRank)) {
      r.officialRank = Math.max(0, Math.min(9, Math.floor(saveData.officialRank)));
    }
    if (typeof saveData.title === 'string') r.title = saveData.title.slice(0, 60);
    if (typeof saveData.equippedTitleId === 'string') r.titleId = saveData.equippedTitleId.slice(0, 60);
    if (typeof saveData.silver === 'number' && Number.isFinite(saveData.silver)) {
      r.silver = Math.max(0, Math.floor(saveData.silver));
    }
    if (typeof saveData.spiritStones === 'number' && Number.isFinite(saveData.spiritStones)) {
      r.spiritStones = Math.max(0, Math.floor(saveData.spiritStones));
    }
    if (typeof saveData.fame === 'number' && Number.isFinite(saveData.fame)) {
      r.fame = Math.max(0, Math.floor(saveData.fame));
    }
    if (typeof saveData.health === 'number' && Number.isFinite(saveData.health)) {
      r.health = Math.max(0, Math.floor(saveData.health));
    }
    if (typeof saveData.maxHealth === 'number' && Number.isFinite(saveData.maxHealth)) {
      r.maxHealth = Math.max(1, Math.floor(saveData.maxHealth));
    }
    if (typeof saveData.qi === 'number' && Number.isFinite(saveData.qi)) {
      r.qi = Math.max(0, Math.floor(saveData.qi));
    }
    if (typeof saveData.locationId === 'string') {
      r.locationId = saveData.locationId.slice(0, 40);
    }
    if (typeof saveData.equippedWeaponId === 'string' || saveData.equippedWeaponId === null) {
      r.equippedWeaponId = saveData.equippedWeaponId as string | null;
    }
    if (Array.isArray(saveData.inventory)) {
      member.inventory = (saveData.inventory as Array<Record<string, unknown>>)
        .filter((e) => typeof e?.itemId === 'string' && typeof e?.quantity === 'number' && e.quantity > 0)
        .map((e) => ({ itemId: String(e.itemId), quantity: Math.floor(Number(e.quantity)) }));
    }
    if (Array.isArray(saveData.techniques)) {
      member.techniques = (saveData.techniques as Array<Record<string, unknown>>)
        .filter((t) => typeof t?.id === 'string' && typeof t?.level === 'number')
        .map((t) => ({ id: String(t.id), level: Math.max(1, Math.floor(Number(t.level))) }));
    }
    if (Array.isArray(saveData.unlockedTitleIds)) {
      member.unlockedTitleIds = saveData.unlockedTitleIds.filter((x): x is string => typeof x === 'string');
    } else if (Array.isArray(saveData.unlockedTitles)) {
      member.unlockedTitleIds = saveData.unlockedTitles.filter((x): x is string => typeof x === 'string');
    }
    if (saveData.appearance && typeof saveData.appearance === 'object' && r.appearance) {
      const incoming = saveData.appearance as Partial<PresenceAppearance>;
      const merged: PresenceAppearance = { ...r.appearance };
      if (incoming.gender === 'male' || incoming.gender === 'female') merged.gender = incoming.gender;
      if (typeof incoming.hairFrontId === 'string') merged.hairFrontId = incoming.hairFrontId;
      if (typeof incoming.hairBackId === 'string') merged.hairBackId = incoming.hairBackId;
      if (typeof incoming.headgearId === 'string') merged.headgearId = incoming.headgearId;
      if (typeof incoming.hairColor === 'string') merged.hairColor = incoming.hairColor;
      if (typeof incoming.skinColor === 'string') merged.skinColor = incoming.skinColor;
      if (typeof incoming.faceShape === 'string') merged.faceShape = incoming.faceShape;
      if (typeof incoming.eyeShape === 'string') merged.eyeShape = incoming.eyeShape;
      if (typeof incoming.eyeColor === 'string') merged.eyeColor = incoming.eyeColor;
      if (
        incoming.outfitId === 'peasant' ||
        incoming.outfitId === 'official' ||
        incoming.outfitId === 'cultivator' ||
        incoming.outfitId === 'demonic' ||
        incoming.outfitId === 'royal'
      ) {
        merged.outfitId = incoming.outfitId;
      }
      if (typeof incoming.outfitPrimaryColor === 'string') {
        merged.outfitPrimaryColor = incoming.outfitPrimaryColor;
      }
      if (typeof incoming.outfitSecondaryColor === 'string') {
        merged.outfitSecondaryColor = incoming.outfitSecondaryColor;
      }
      if (typeof incoming.outfitIndex === 'number') merged.outfitIndex = incoming.outfitIndex;
      if (typeof incoming.autoOutfit === 'boolean') merged.autoOutfit = incoming.autoOutfit;
      if (typeof incoming.adultEyeIndex === 'number') merged.adultEyeIndex = incoming.adultEyeIndex;
      if (typeof incoming.adultBrowIndex === 'number') merged.adultBrowIndex = incoming.adultBrowIndex;
      if (typeof incoming.adultMouthIndex === 'number') merged.adultMouthIndex = incoming.adultMouthIndex;
      if (typeof incoming.adultHairIndex === 'number') merged.adultHairIndex = incoming.adultHairIndex;
      r.appearance = merged;
    }
    r.lastSeenAt = new Date().toISOString();
    member.liveGameState = rehydrateGameState(normalizedSave as unknown as GameState);

    void this.callbacks
      .persistUserAndSlot(uid, member.email, member.displayName, slotId, r, normalizedSave)
      .catch(() => {});
    return true;
  }

  // ============================================================================
  // ACCOUNT VERIFICATION PROOF & AUTONOMOUS BOT QA PLAYTEST / CODEBASE AUDIT
  // ============================================================================
  public getMemberAccountProof(uid: string): {
    inventory: Array<{ itemId: string; name: string; quantity: number }>;
    techniques: Array<{ id: string; name: string; level: number }>;
    unlockedTitleIds: string[];
    equippedWeaponName: string | null;
    recentLogs: Array<{ year: number; month: number; title: string; text: string }>;
    monthsPlayedByBot: number;
    lastPlayAction?: string;
  } | null {
    const member = this.members.get(uid);
    if (!member) return null;
    const weaponName = member.record.equippedWeaponId
      ? ITEMS.find((i) => i.id === member.record.equippedWeaponId)?.name || member.record.equippedWeaponId
      : null;
    return {
      inventory: member.inventory
        .filter((e) => e.quantity > 0)
        .map((e) => ({
          itemId: e.itemId,
          name: ITEMS.find((i) => i.id === e.itemId)?.name || e.itemId,
          quantity: e.quantity,
        })),
      techniques: member.techniques.map((t) => ({
        id: t.id,
        name: TECHNIQUES.find((x) => x.id === t.id)?.name || t.id,
        level: t.level,
      })),
      unlockedTitleIds: [...member.unlockedTitleIds],
      equippedWeaponName: weaponName,
      recentLogs: (member.liveGameState?.logs || []).slice(0, 6).map((l) => ({
        year: l.year,
        month: l.month,
        title: l.title,
        text: l.text,
      })),
      monthsPlayedByBot: member.monthsPlayedByBot || 0,
      lastPlayAction: member.lastPlayAction,
    };
  }

  public getBotQaOverview(): {
    summary: ReturnType<BotQaReportStore['getSummary']> & {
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
  } {
    const knowledge = getGameCodebaseKnowledge();
    const liveBots = Array.from(this.members.values())
      .map((m) => {
        const loc = GAME_LOCATIONS.find((l) => l.id === m.record.locationId);
        return {
          uid: m.uid,
          characterName: m.record.characterName,
          realmName: m.record.realmName,
          cultivationUnlocked: m.record.cultivationUnlocked,
          cultivationPath: m.record.cultivationPath,
          locationName: loc?.name || m.record.locationId,
          ageYears: m.liveGameState?.ageYears ?? m.record.visualAge ?? 19,
          silver: m.record.silver,
          spiritStones: m.record.spiritStones,
          inventoryCount: m.inventory.reduce((s, e) => s + e.quantity, 0),
          techniqueCount: m.techniques.length,
          monthsPlayedByBot: m.monthsPlayedByBot || 0,
          lastPlayAction: m.lastPlayAction || 'พร้อมออกท่องยุทธภพ',
          latestLogTitle: m.liveGameState?.logs?.[0]?.title || 'เส้นทางยุทธภพ',
          online: m.record.online,
        };
      })
      .sort((a, b) => b.monthsPlayedByBot - a.monthsPlayedByBot || Number(b.online) - Number(a.online))
      .slice(0, 12);

    return {
      summary: {
        ...this.qaStore.getSummary(),
        qaBusy: this.qaBusy,
        groundedPassedCount: this.groundedPassedCount,
        groundedBlockedCount: this.groundedBlockedCount,
      },
      reports: this.qaStore.listReports(),
      liveBots,
      codebaseFiles: knowledge.files.map((f) => ({
        relPath: f.relPath,
        category: f.category,
        lines: f.lines,
      })),
    };
  }

  public async ensureQaHydrated(): Promise<void> {
    if (this.qaHydrated) return;
    if (!this.qaHydratePromise) {
      this.qaHydratePromise = (async () => {
        try {
          const [dbReports, dbStats] = await Promise.all([
            loadAllBotQaReportsFromDb(),
            loadBotQaStatsFromDb(),
          ]);
          const localBefore = this.qaStore.listReports();
          if (dbReports !== null) {
            this.qaStore.hydrate(dbReports, dbStats);
            const dbIds = new Set(dbReports.map((r) => r.id));
            // Backfill any local-only reports (e.g. from .runtime-bot-qa-reports.json) into Cloud SQL
            for (const localRep of localBefore) {
              if (!dbIds.has(localRep.id)) {
                await upsertBotQaReportInDb(localRep);
              }
            }
            if (!dbStats && this.qaStore.getStats().totalMonthsSimulated > 0) {
              await saveBotQaStatsInDb(this.qaStore.getStats());
            }
          }
          this.qaHydrated = true;
        } catch (err) {
          console.warn(
            'ensureQaHydrated warning:',
            err instanceof Error ? err.message : String(err)
          );
        } finally {
          this.qaHydratePromise = null;
        }
      })();
    }
    await this.qaHydratePromise;
  }

  public async triggerBotQaRun(
    monthsPerBot = 18
  ): Promise<{ ok: boolean; busy?: boolean; addedCount: number; result?: BotQaRunResult }> {
    await this.ensureQaHydrated();
    if (this.qaBusy) {
      return { ok: false, busy: true, addedCount: 0 };
    }
    this.qaBusy = true;
    try {
      const pool = Array.from(this.members.values()).filter((m) => !m.record.banned);
      const mortal = pool.find((m) => !m.record.cultivationUnlocked);
      const midCult = pool.find((m) => m.record.cultivationUnlocked && m.record.realmIndex < 18);
      const highOrDemon = pool.find(
        (m) => m.record.cultivationUnlocked && (m.record.cultivationPath === 'demonic' || m.record.realmIndex >= 18)
      );

      const chosenMembers: ActiveMemberState[] = [];
      for (const cand of [mortal, midCult, highOrDemon]) {
        if (cand && !chosenMembers.some((c) => c.uid === cand.uid)) {
          chosenMembers.push(cand);
        }
      }
      for (const fallback of pool) {
        if (chosenMembers.length >= 3) break;
        if (!chosenMembers.some((c) => c.uid === fallback.uid)) {
          chosenMembers.push(fallback);
        }
      }

      const sampleStates = chosenMembers.map((m) =>
        m.liveGameState
          ? m.liveGameState
          : rehydrateGameState(buildMemberSaveSnapshot(m) as unknown as GameState)
      );

      const clampedMonths = Math.max(6, Math.min(36, Math.floor(monthsPerBot)));
      const result = await runFullBotQaAndCodebaseAudit(sampleStates, this.aiClient, clampedMonths);
      const { addedCount, addedReports } = this.qaStore.recordRunDetailed(result);
      for (const rep of addedReports) {
        await upsertBotQaReportInDb(rep);
      }
      await saveBotQaStatsInDb(this.qaStore.getStats());
      return { ok: true, addedCount, result };
    } finally {
      this.qaBusy = false;
    }
  }

  public async updateBotQaReportStatus(
    id: string,
    status: BotQaStatus,
    adminNote?: string,
    fallbackReport?: BotQaReport
  ): Promise<BotQaReport | null> {
    await this.ensureQaHydrated();
    const updated = this.qaStore.updateStatus(id, status, adminNote, fallbackReport);
    if (!updated) return null;
    await upsertBotQaReportInDb(updated);
    return updated;
  }

  public async deleteBotQaReport(id: string): Promise<boolean> {
    await this.ensureQaHydrated();
    const removedLocal = this.qaStore.deleteReport(id);
    const removedDb = await deleteBotQaReportFromDb(id);
    return removedLocal || removedDb;
  }

  public async syncBotQaReportsFromClient(reports: BotQaReport[]): Promise<number> {
    await this.ensureQaHydrated();
    let synced = 0;
    for (const rep of reports) {
      if (!rep || !rep.id || !rep.title) continue;
      const merged = this.qaStore.upsertReport(rep);
      await upsertBotQaReportInDb(merged);
      synced += 1;
    }
    return synced;
  }

  public deleteMemberPossessedSlot(
    uid: string,
    slotId: 'slot_1' | 'slot_2' | 'slot_3'
  ): boolean {
    const member = this.members.get(uid);
    if (!member) return false;
    const slotMap = this.memberSlotSaves.get(uid);
    if (slotMap) {
      slotMap.delete(slotId);
    }
    member.slotIds = member.slotIds.filter((id) => id !== slotId);
    if (member.activeSlotId === slotId) {
      member.activeSlotId = member.slotIds[0] || 'slot_1';
    }
    void this.callbacks.deleteSlotFromDb(uid, slotId).catch(() => {});
    return true;
  }
}
