import { CULTIVATION_STAGES } from '../data/cultivationStages.ts';
import type { EventLogEntry, GameSpeed, GameState } from '../types/game.ts';

export interface QiProgressInfo {
  rawPct: number;
  barWidthPct: number;
  isReadyToBreakthrough: boolean;
  isOverCap: boolean;
  overflowQi: number;
  overflowPct: number;
}

/**
 * Computes Qi bar progress with full support for temporary Over-cap Qi
 * (e.g. when pills or events push Qi above stage.qiRequired up to 140-150% before breakthrough).
 */
export function computeQiProgress(
  qi: number,
  qiRequired: number,
  hasNextStage: boolean
): QiProgressInfo {
  const safeQi = Number.isFinite(qi) ? Math.max(0, qi) : 0;
  const safeReq = Number.isFinite(qiRequired) && qiRequired > 0 ? qiRequired : 1;

  if (!hasNextStage) {
    return {
      rawPct: 100,
      barWidthPct: 100,
      isReadyToBreakthrough: false,
      isOverCap: false,
      overflowQi: 0,
      overflowPct: 0,
    };
  }

  const rawPct = Math.round((safeQi / safeReq) * 100);
  const barWidthPct = Math.max(0, Math.min(100, rawPct));
  const isReadyToBreakthrough = safeQi >= safeReq;
  const isOverCap = safeQi > safeReq;
  const overflowQi = isOverCap ? Math.max(1, Math.round(safeQi - safeReq)) : 0;
  const overflowPct = isOverCap ? Math.max(1, rawPct - 100) : 0;

  return {
    rawPct,
    barWidthPct,
    isReadyToBreakthrough,
    isOverCap,
    overflowQi,
    overflowPct,
  };
}

export interface YearStartSnapshot {
  ageYears: number;
  qi: number;
  silver: number;
  spiritStones: number;
  fame: number;
  health: number;
  realmIndex: number;
}

export interface YearlySummaryWarning {
  severity: 'critical' | 'ready' | 'caution';
  text: string;
}

export type YearlyChronicleTag =
  | 'promotion'
  | 'breakthrough'
  | 'npc'
  | 'travel'
  | 'rare'
  | 'life';

export interface YearlyChronicleEntry {
  id: string;
  month: number;
  title: string;
  text: string;
  category: string;
  rarity: EventLogEntry['rarity'];
  tag: YearlyChronicleTag;
  deltaSummary?: string[];
}

export interface YearlyChronicleDigest {
  timeline: YearlyChronicleEntry[];
  npcEncounters: string[];
  promotions: string[];
  locationsVisited: string[];
}

export interface YearlySummaryReport {
  completedYear: number;
  newAgeYears: number;
  speed: GameSpeed;
  totalEvents: number;
  majorEvents: EventLogEntry[];
  warnings: YearlySummaryWarning[];
  chronicle: YearlyChronicleDigest;
  deltas: {
    qi: number;
    silver: number;
    spiritStones: number;
    fame: number;
    health: number;
    realmAdvanced: boolean;
  };
  snapshot: {
    realmName: string;
    cultivationUnlocked: boolean;
    cultivationPath: 'orthodox' | 'demonic';
    health: number;
    maxHealth: number;
    qi: number;
    qiRequired: number;
    qiProgress: QiProgressInfo;
    silver: number;
    spiritStones: number;
    fame: number;
  };
}

export function createYearStartSnapshot(state: GameState): YearStartSnapshot {
  return {
    ageYears: state.ageYears,
    qi: Math.round(state.qi),
    silver: Math.round(state.silver),
    spiritStones: Math.round(state.spiritStones),
    fame: Math.round(state.fame),
    health: Math.round(state.health),
    realmIndex: state.realmIndex,
  };
}

/**
 * Determines whether the Yearly Summary Report modal should pop up on a year boundary.
 * Only triggers on high speed (x2 or x5) when enabled, alive, and no pending event choice is open.
 */
export function shouldTriggerYearlySummary(params: {
  prevAgeYears: number;
  nextAgeYears: number;
  speed: GameSpeed;
  enabled: boolean;
  hasPendingEvent: boolean;
  isAlive: boolean;
}): boolean {
  if (!params.enabled || !params.isAlive || params.hasPendingEvent) return false;
  if (params.speed !== 2 && params.speed !== 5) return false;
  return params.nextAgeYears > params.prevAgeYears;
}

const KNOWN_LOCATION_NAMES = [
  'หมู่บ้านชิงซาน',
  'เมืองท่าหงหลิง',
  'สำนักกระบี่จันทรา',
  'หุบเขาปรุงโอสถ',
  'เมืองหลวงดาราทอง',
  'ตำหนักบรรทมองค์ชายองค์หญิง',
  'พระราชวังหลวงดาราทอง',
  'ป่าหมอกม่วง',
  'เทือกเขาหิมะหยก',
  'รอยแยกอสูรโลหิต',
  'ทะเลดาราอวกาศ',
];

function classifyChronicleEntry(entry: EventLogEntry): YearlyChronicleTag {
  const hay = `${entry.category} ${entry.title} ${entry.text}`;
  if (/(ทะลวง|บรรลุ|ปลุกรากปราณ|เลื่อนระดับพลัง|วิถีมาร|ก้าวสู่ขอบเขต)/.test(hay)) {
    return 'breakthrough';
  }
  if (/(ขุนนาง|เลื่อนขั้น|เลื่อนตำแหน่ง|สอบผ่าน|จอหงวน|ซิ่วไฉ|จวี่เหริน|จิ้นซื่อ|ราชวงศ์|ครองราชย์|แต่งตั้ง)/.test(hay)) {
    return 'promotion';
  }
  if (/(เดินทาง|เยือน|มาถึง|สำรวจ|ผจญภัย|ออกเดินทาง|แผนที่)/.test(hay)) {
    return 'travel';
  }
  if (/(พบ|สนทนา|สานสัมพันธ์|สหาย|คู่ครอง|อาจารย์|ศิษย์|พ่อค้า|ชายชรา|ผู้เฒ่า|บุคคล|ผู้คน|ตระกูล)/.test(hay)) {
    return 'npc';
  }
  if (entry.rarity === 'rare' || entry.rarity === 'legendary' || entry.isMajor) {
    return 'rare';
  }
  return 'life';
}

function buildYearlyChronicle(yearLogs: EventLogEntry[]): YearlyChronicleDigest {
  // Sort chronologically by month ascending (logs are stored newest-first)
  const chronological = [...yearLogs].sort((a, b) => a.month - b.month);
  const npcSet = new Set<string>();
  const promotionSet = new Set<string>();
  const locationSet = new Set<string>();

  const timeline: YearlyChronicleEntry[] = chronological.slice(0, 14).map((entry) => {
    const tag = classifyChronicleEntry(entry);
    const hay = `${entry.title} ${entry.text}`;
    for (const locName of KNOWN_LOCATION_NAMES) {
      if (hay.includes(locName)) {
        locationSet.add(locName);
      }
    }
    if (tag === 'npc') {
      npcSet.add(entry.title);
    }
    if (tag === 'promotion' || tag === 'breakthrough') {
      promotionSet.add(entry.title);
    }
    return {
      id: entry.id,
      month: entry.month,
      title: entry.title,
      text: entry.text,
      category: entry.category,
      rarity: entry.rarity,
      tag,
      deltaSummary: entry.deltaSummary,
    };
  });

  return {
    timeline,
    npcEncounters: Array.from(npcSet).slice(0, 6),
    promotions: Array.from(promotionSet).slice(0, 6),
    locationsVisited: Array.from(locationSet).slice(0, 6),
  };
}

/**
 * Builds a structured Yearly Summary Report for a completed age year,
 * highlighting critical warnings, breakthrough readiness/Over-cap Qi,
 * major/rare events, detailed annual chronicle, and year-over-year resource gains.
 */
export function buildYearlySummaryReport(
  state: GameState,
  completedYear: number,
  speed: GameSpeed,
  yearStart?: YearStartSnapshot | null
): YearlySummaryReport {
  const stage = CULTIVATION_STAGES[state.realmIndex] || CULTIVATION_STAGES[0];
  const nextStage = CULTIVATION_STAGES[state.realmIndex + 1];
  const qiProgress = computeQiProgress(state.qi, stage.qiRequired, Boolean(nextStage));

  const yearLogs = state.logs.filter((entry) => entry.year === completedYear);
  const prioritized = yearLogs.filter(
    (entry) => entry.isMajor || entry.rarity === 'rare' || entry.rarity === 'legendary'
  );
  const majorEvents = (prioritized.length > 0 ? prioritized : yearLogs).slice(0, 6);
  const chronicle = buildYearlyChronicle(yearLogs);

  const warnings: YearlySummaryWarning[] = [];
  const healthRatio = state.maxHealth > 0 ? state.health / state.maxHealth : 1;
  if (healthRatio <= 0.35) {
    warnings.push({
      severity: 'critical',
      text: `สุขภาพอยู่ในขั้นวิกฤต (${Math.round(state.health)}/${Math.round(state.maxHealth)}) ควรหยุดเวลาเพื่อพักฟื้นหรือใช้โอสถรักษาทันที`,
    });
  } else if (healthRatio <= 0.55) {
    warnings.push({
      severity: 'caution',
      text: `สุขภาพลดลงเหลือ ${Math.round(healthRatio * 100)}% (${Math.round(state.health)}/${Math.round(state.maxHealth)}) ควรดูแลอาการบาดเจ็บ`,
    });
  }

  if (state.cultivationUnlocked && nextStage) {
    if (qiProgress.isOverCap) {
      warnings.push({
        severity: 'ready',
        text: `ปราณล้นทะลักถึง ${qiProgress.rawPct}% (+${qiProgress.overflowQi.toLocaleString()} เกินขีดจำกัด) พร้อมเข้าพิธีทะลวงสู่ขั้น「${nextStage.fullName}」แล้ว!`,
      });
    } else if (qiProgress.isReadyToBreakthrough) {
      warnings.push({
        severity: 'ready',
        text: `ปราณสะสมเต็ม 100% พร้อมเข้าพิธีทะลวงสู่ขั้น「${nextStage.fullName}」`,
      });
    }
  }

  if (state.lifespanRevealed) {
    const yearsLeft = Math.max(0, state.maxLifespan - state.ageYears);
    if (yearsLeft <= 10) {
      warnings.push({
        severity: 'critical',
        text: `อายุขัยเหลือน้อยมาก (เหลือราว ${yearsLeft} ปี) ควรเร่งทะลวงระดับขั้นหรือหาโอสถยืดอายุขัย`,
      });
    }
  }

  if (state.cultivationPath === 'demonic' && (state.karma ?? 0) <= -60 && healthRatio <= 0.7) {
    warnings.push({
      severity: 'caution',
      text: `ไอมารหนุนหนัก (ความดี ${state.karma}) เสี่ยงธาตุไฟเข้าแทรกระหว่างเร่งเวลา`,
    });
  }

  const base = yearStart && yearStart.ageYears <= completedYear ? yearStart : null;

  return {
    completedYear,
    newAgeYears: state.ageYears,
    speed,
    totalEvents: yearLogs.length,
    majorEvents,
    warnings,
    chronicle,
    deltas: {
      qi: base ? Math.round(state.qi) - base.qi : 0,
      silver: base ? Math.round(state.silver) - base.silver : 0,
      spiritStones: base ? Math.round(state.spiritStones) - base.spiritStones : 0,
      fame: base ? Math.round(state.fame) - base.fame : 0,
      health: base ? Math.round(state.health) - base.health : 0,
      realmAdvanced: base ? state.realmIndex > base.realmIndex : false,
    },
    snapshot: {
      realmName: stage.fullName,
      cultivationUnlocked: Boolean(state.cultivationUnlocked),
      cultivationPath: state.cultivationPath || 'orthodox',
      health: Math.round(state.health),
      maxHealth: Math.round(state.maxHealth),
      qi: Math.round(state.qi),
      qiRequired: stage.qiRequired,
      qiProgress,
      silver: Math.round(state.silver),
      spiritStones: Math.round(state.spiritStones),
      fame: Math.round(state.fame),
    },
  };
}
