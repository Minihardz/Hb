import fs from 'fs';
import { GoogleGenAI } from '@google/genai';
import { CULTIVATION_STAGES, MAX_REALM_INDEX } from '../data/cultivationStages.ts';
import {
  ITEMS,
  LOCATIONS,
  SECT_DEFINITIONS,
  SECT_MISSIONS,
  TECHNIQUES,
  TITLES,
  getItemById,
} from '../data/lore.ts';
import {
  advanceOneMonth,
  attemptBreakthrough,
  attemptImperialExam,
  buyShopItem,
  canJoinSect,
  canSelectChoice,
  canVisitLocation,
  createRandomizedGame,
  drawCourtCase,
  equipTitle,
  getActiveCourtCase,
  joinSect,
  performSectMission,
  rehydrateGameState,
  resolveCourtCase,
  resolveEventChoice,
  syncUnlockedTitles,
  trainTechnique,
  travelToLocation,
  useInventoryItem,
} from '../engine/gameEngine.ts';
import type { GameState, LocationId } from '../types/game.ts';
import { mergeBotQaReports } from '../utils/botQaMerge.ts';
import {
  getGameCodebaseKnowledge,
  readProjectFileSnippet,
  runStaticGameDataAudit,
} from './gameKnowledgeInspector.ts';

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

export interface GameplayAnomaly {
  code: string;
  severity: BotQaSeverity;
  title: string;
  detail: string;
  relatedFiles: string[];
}

export interface BotPlayStepResult {
  nextState: GameState;
  actionsTaken: string[];
  anomalies: GameplayAnomaly[];
  reincarnated: boolean;
}

export interface BotPlaytestTelemetry {
  reporterUid: string;
  reporterName: string;
  startRealm: string;
  endRealm: string;
  cultivationUnlocked: boolean;
  monthsPlayed: number;
  eventsResolved: number;
  breakthroughAttempts: number;
  breakthroughSuccesses: number;
  itemsUsed: number;
  itemsBought: number;
  sectsJoined: number;
  examsTaken: number;
  deaths: number;
  actionsSample: string[];
  recentLogTitles: string[];
  anomalies: GameplayAnomaly[];
}

const VALID_LOCATION_IDS = new Set<string>(LOCATIONS.map((l) => l.id));
const VALID_ITEM_IDS = new Set<string>(ITEMS.map((i) => i.id));
const VALID_TECH_IDS = new Set<string>(TECHNIQUES.map((t) => t.id));
const VALID_TITLE_IDS = new Set<string>(TITLES.map((t) => t.id));

const INSPECTABLE_FOCUS_FILES = [
  'src/engine/gameEngine.ts',
  'src/data/events.ts',
  'src/data/lore.ts',
  'src/data/cultivationStages.ts',
  'src/components/TopHud.tsx',
  'src/components/GatheringPlazaView.tsx',
  'src/components/ChatPlayerInspectModal.tsx',
  'src/components/TicketsModal.tsx',
  'src/components/tabs/CultivationTab.tsx',
  'src/components/tabs/InventoryTab.tsx',
  'src/components/tabs/MapTab.tsx',
  'src/components/tabs/SectTab.tsx',
  'src/components/tabs/CourtTab.tsx',
  'src/components/tabs/WorldChatTab.tsx',
];

function pickOne<T>(arr: readonly T[], rng: () => number = Math.random): T {
  return arr[Math.floor(rng() * arr.length)];
}

/**
 * Checks real GameState invariants after every engine step to catch genuine runtime/data bugs.
 */
export function auditGameStateInvariants(state: GameState): GameplayAnomaly[] {
  const anomalies: GameplayAnomaly[] = [];

  const numericChecks: Array<[string, number]> = [
    ['qi', state.qi],
    ['health', state.health],
    ['maxHealth', state.maxHealth],
    ['silver', state.silver],
    ['spiritStones', state.spiritStones],
    ['fame', state.fame],
    ['ageYears', state.ageYears],
    ['ageMonths', state.ageMonths],
    ['realmIndex', state.realmIndex],
    ['stats.body', state.stats.body],
    ['stats.wisdom', state.stats.wisdom],
    ['stats.mind', state.stats.mind],
    ['stats.charm', state.stats.charm],
    ['stats.luck', state.stats.luck],
  ];

  for (const [field, val] of numericChecks) {
    if (typeof val !== 'number' || !Number.isFinite(val)) {
      anomalies.push({
        code: `nan_${field}`,
        severity: 'high',
        title: `พบค่าผิดปกติ (NaN/Infinity) ในฟิลด์ ${field}`,
        detail: `ตัวละคร "${state.characterName}" มีค่า ${field} = ${String(val)} ระหว่างเล่นจริง (อายุ ${state.ageYears} ปี)`,
        relatedFiles: ['src/engine/gameEngine.ts'],
      });
    }
  }

  if (state.silver < 0 || state.spiritStones < 0) {
    anomalies.push({
      code: 'negative_currency',
      severity: 'medium',
      title: 'พบค่าเงินตำลึงหรือหินปราณติดลบระหว่างเล่น',
      detail: `silver=${state.silver}, spiritStones=${state.spiritStones} ของตัวละคร "${state.characterName}"`,
      relatedFiles: ['src/engine/gameEngine.ts'],
    });
  }

  if (state.phase === 'PLAYING' && state.health <= 0) {
    anomalies.push({
      code: 'alive_with_zero_hp',
      severity: 'high',
      title: 'เลือดลดถึง 0 แต่สถานะเกมยังเป็น PLAYING ไม่เข้าหน้าสิ้นอายุขัย',
      detail: `ตัวละคร "${state.characterName}" มี health=${state.health}/${state.maxHealth} แต่ phase ยังเป็น PLAYING`,
      relatedFiles: ['src/engine/gameEngine.ts'],
    });
  }

  if (state.health > state.maxHealth + 1) {
    anomalies.push({
      code: 'hp_exceeds_max',
      severity: 'low',
      title: 'ค่าสุขภาพเกิน maxHealth หลังประมวลผลเหตุการณ์',
      detail: `health=${state.health} เกิน maxHealth=${state.maxHealth} ของตัวละคร "${state.characterName}"`,
      relatedFiles: ['src/engine/gameEngine.ts'],
    });
  }

  if (!VALID_LOCATION_IDS.has(state.locationId)) {
    anomalies.push({
      code: `invalid_location_${state.locationId}`,
      severity: 'high',
      title: `พบ locationId "${state.locationId}" ที่ไม่มีในแผนที่จริง`,
      detail: `ตัวละคร "${state.characterName}" อยู่ที่ locationId="${state.locationId}" ซึ่งไม่อยู่ใน LOCATIONS ของ src/data/lore.ts`,
      relatedFiles: ['src/data/lore.ts', 'src/engine/gameEngine.ts'],
    });
  }

  for (const inv of state.inventory) {
    if (!VALID_ITEM_IDS.has(inv.itemId)) {
      anomalies.push({
        code: `unknown_item_${inv.itemId}`,
        severity: 'high',
        title: `พบไอเทมไม่มีในฐานข้อมูล (${inv.itemId}) อยู่ในกระเป๋า`,
        detail: `กระเป๋าของ "${state.characterName}" มี itemId="${inv.itemId}" x${inv.quantity} ซึ่งไม่พบใน ITEMS`,
        relatedFiles: ['src/data/lore.ts', 'src/data/events.ts'],
      });
    }
    if (inv.quantity <= 0) {
      anomalies.push({
        code: `zero_qty_item_${inv.itemId}`,
        severity: 'low',
        title: `พบไอเทมจำนวน <= 0 ค้างอยู่ในกระเป๋า (${inv.itemId})`,
        detail: `itemId="${inv.itemId}" มี quantity=${inv.quantity} ค้างอยู่ใน inventory`,
        relatedFiles: ['src/engine/gameEngine.ts'],
      });
    }
  }

  for (const tech of state.techniques) {
    if (!VALID_TECH_IDS.has(tech.id)) {
      anomalies.push({
        code: `unknown_tech_${tech.id}`,
        severity: 'high',
        title: `พบเคล็ดวิชาไม่มีในฐานข้อมูล (${tech.id})`,
        detail: `ตัวละคร "${state.characterName}" มี technique id="${tech.id}" ที่ไม่พบใน TECHNIQUES`,
        relatedFiles: ['src/data/lore.ts', 'src/engine/gameEngine.ts'],
      });
    }
  }

  if (state.equippedTitleId && !VALID_TITLE_IDS.has(state.equippedTitleId)) {
    anomalies.push({
      code: `unknown_title_${state.equippedTitleId}`,
      severity: 'medium',
      title: `พบฉายาที่สวมใส่ไม่มีในระบบ (${state.equippedTitleId})`,
      detail: `equippedTitleId="${state.equippedTitleId}" ไม่พบใน TITLES`,
      relatedFiles: ['src/data/lore.ts', 'src/engine/gameEngine.ts'],
    });
  }

  // Check duplicate log IDs (can trigger React duplicate key warnings)
  const seenLogIds = new Set<string>();
  for (const entry of state.logs.slice(0, 40)) {
    if (seenLogIds.has(entry.id)) {
      anomalies.push({
        code: `dup_log_id_${entry.id}`,
        severity: 'medium',
        title: 'พบบันทึกเหตุการณ์ (EventLogEntry) มี id ซ้ำกัน',
        detail: `พบ log.id ซ้ำ "${entry.id}" (${entry.title}) ซึ่งอาจทำให้ React key ชนกันในหน้าบันทึก`,
        relatedFiles: ['src/engine/gameEngine.ts'],
      });
      break;
    }
    seenLogIds.add(entry.id);
  }

  // Check softlock on pendingEvent
  if (state.pendingEvent && state.pendingEvent.choices.length > 0) {
    const selectable = state.pendingEvent.choices.filter((c) => canSelectChoice(state, c));
    if (selectable.length === 0) {
      anomalies.push({
        code: `event_softlock_${state.pendingEvent.eventId}`,
        severity: 'high',
        title: `เหตุการณ์ "${state.pendingEvent.title}" ไม่มีตัวเลือกที่กดได้ (อาจค้างหน้าต่าง)`,
        detail: `eventId="${state.pendingEvent.eventId}" มี ${state.pendingEvent.choices.length} ตัวเลือก แต่ทุกตัวเลือกไม่ผ่านเงื่อนไข requirement สำหรับตัวละครอายุ ${state.ageYears} ปี`,
        relatedFiles: ['src/data/events.ts', 'src/engine/gameEngine.ts'],
      });
    }
  }

  return anomalies;
}

/**
 * Plays ONE real interactive turn of the game engine for a bot using actual gameEngine.ts functions.
 */
export function playBotGameStep(
  rawState: GameState,
  rng: () => number = Math.random
): BotPlayStepResult {
  let state = rehydrateGameState(rawState);
  const actionsTaken: string[] = [];
  const anomalies: GameplayAnomaly[] = [];
  let reincarnated = false;

  try {
    // 1. If deceased, reincarnate cleanly keeping identity
    if (state.phase === 'ENDED') {
      const reborn = createRandomizedGame(state.characterName, {
        playerId: state.playerId,
        ownerUid: state.ownerUid,
        slotId: state.slotId,
        appearance: state.appearance,
      });
      actionsTaken.push(`จุติใหม่หลังสิ้นอายุขัย (${state.deathReason || 'หมดอายุขัย'})`);
      reincarnated = true;
      return {
        nextState: reborn,
        actionsTaken,
        anomalies: auditGameStateInvariants(reborn),
        reincarnated,
      };
    }

    // 2. Resolve any pending interactive event choice first
    if (state.pendingEvent) {
      const evt = state.pendingEvent;
      const validChoices = evt.choices.filter((c) => canSelectChoice(state, c));
      if (validChoices.length === 0) {
        anomalies.push({
          code: `event_softlock_${evt.eventId}`,
          severity: 'high',
          title: `เหตุการณ์ "${evt.title}" ไม่มีตัวเลือกที่ผู้เล่นกดได้`,
          detail: `eventId="${evt.eventId}" ติดเงื่อนไขทุกตัวเลือก (อายุ ${state.ageYears} ปี, ตำลึง ${state.silver}, หินปราณ ${state.spiritStones})`,
          relatedFiles: ['src/data/events.ts', 'src/engine/gameEngine.ts'],
        });
        state = { ...state, pendingEvent: null };
      } else {
        const picked = pickOne(validChoices, rng);
        state = resolveEventChoice(state, picked);
        actionsTaken.push(`เลือกเหตุการณ์ "${evt.title}" -> "${picked.label}"`);
      }
    }

    // 3. Heal if injured & owning a healing item
    if (state.phase === 'PLAYING' && state.health < state.maxHealth * 0.65) {
      const healer = state.inventory.find((e) => {
        const def = getItemById(e.itemId);
        return e.quantity > 0 && def?.effects?.health && def.effects.health > 0;
      });
      if (healer) {
        const def = getItemById(healer.itemId);
        state = useInventoryItem(state, healer.itemId);
        if (def) actionsTaken.push(`ใช้ ${def.name} ฟื้นฟูสุขภาพ`);
      }
    }

    // 4. Open mystery manuals or technique-unlocking manuals if owned
    if (state.phase === 'PLAYING' && rng() < 0.6) {
      const manualEntry = state.inventory.find((e) => {
        const def = getItemById(e.itemId);
        if (!def || e.quantity <= 0) return false;
        if (def.effects?.unsealMysteryManual) return true;
        if (
          def.effects?.unlockTechniqueId &&
          !state.techniques.some((t) => t.id === def.effects?.unlockTechniqueId)
        ) {
          return true;
        }
        return false;
      });
      if (manualEntry) {
        const def = getItemById(manualEntry.itemId);
        state = useInventoryItem(state, manualEntry.itemId);
        if (def) actionsTaken.push(`เปิดศึกษา ${def.name}`);
      }
    }

    // 5. Cultivator actions: breakthrough, pills, sect, technique training
    if (state.phase === 'PLAYING' && state.cultivationUnlocked) {
      const stage = CULTIVATION_STAGES[Math.min(MAX_REALM_INDEX, state.realmIndex)];
      if (
        stage &&
        state.spiritRoot?.hasRoot &&
        state.hasCultivationManual &&
        state.qi >= stage.qiRequired &&
        state.realmIndex < MAX_REALM_INDEX
      ) {
        // Drink breakthrough boost pill if available before attempting breakthrough
        const btPill = state.inventory.find((e) => {
          const def = getItemById(e.itemId);
          return e.quantity > 0 && def?.effects?.breakthroughBoost;
        });
        if (btPill && state.breakthroughPillBonus === 0) {
          const def = getItemById(btPill.itemId);
          state = useInventoryItem(state, btPill.itemId);
          if (def) actionsTaken.push(`กิน ${def.name} เสริมโอกาสทะลวง`);
        }

        const beforeRealm = state.realmIndex;
        state = attemptBreakthrough(state);
        if (state.realmIndex > beforeRealm) {
          const newStage = CULTIVATION_STAGES[state.realmIndex];
          actionsTaken.push(`ทะลวงขั้นสำเร็จสู่ ${newStage?.fullName || state.realmIndex}`);
        } else {
          actionsTaken.push(`พยายามทะลวงจาก ${stage.fullName} แต่ยังไม่สำเร็จ`);
        }
      } else if (rng() < 0.25) {
        // Occasionally consume a Qi pill if owned
        const qiPill = state.inventory.find((e) => {
          const def = getItemById(e.itemId);
          return e.quantity > 0 && def?.effects?.qi && def.effects.qi > 0;
        });
        if (qiPill) {
          const def = getItemById(qiPill.itemId);
          state = useInventoryItem(state, qiPill.itemId);
          if (def) actionsTaken.push(`กิน ${def.name}`);
        }
      }

      // Join a sect if eligible and not yet in one
      if (!state.sectMembership && rng() < 0.22) {
        const eligibleSects = SECT_DEFINITIONS.filter((s) => canJoinSect(state, s.id).canJoin);
        if (eligibleSects.length > 0) {
          const targetSect = pickOne(eligibleSects, rng);
          const joined = joinSect(state, targetSect.id);
          if (joined.success) {
            state = joined.nextState;
            actionsTaken.push(`เข้าสังกัด ${targetSect.name}`);
          }
        }
      } else if (state.sectMembership && rng() < 0.25) {
        const eligibleMissions = SECT_MISSIONS.filter((m) => state.realmIndex >= m.minRealmIndex);
        if (eligibleMissions.length > 0) {
          const mission = pickOne(eligibleMissions, rng);
          const res = performSectMission(state, mission.id);
          if (res.success) {
            state = res.nextState;
            actionsTaken.push(`ทำภารกิจสำนัก "${mission.title}"`);
          }
        }
      }

      // Train an owned technique occasionally
      if (state.techniques.length > 0 && state.spiritStones >= 5 && rng() < 0.2) {
        const t = pickOne(state.techniques, rng);
        const beforeLv = t.level;
        state = trainTechnique(state, t.id);
        const afterT = state.techniques.find((x) => x.id === t.id);
        if (afterT && afterT.level > beforeLv) {
          actionsTaken.push(`อัปเกรดเคล็ดวิชา ${t.id} เป็นขั้น ${afterT.level}`);
        }
      }

      // Buy a helpful pill when rich in spirit stones
      if (state.spiritStones >= 18 && rng() < 0.16) {
        const affordablePills = ITEMS.filter(
          (i) =>
            i.category === 'pill' &&
            i.priceStones > 0 &&
            i.priceStones <= Math.floor(state.spiritStones * 0.4)
        );
        if (affordablePills.length > 0) {
          const item = pickOne(affordablePills, rng);
          state = buyShopItem(state, item.id);
          actionsTaken.push(`ซื้อ ${item.name} จากตลาด`);
        }
      }
    } else if (state.phase === 'PLAYING') {
      // Mortal / Official activities
      if (state.officialRank > 0 && rng() < 0.35) {
        if (!state.activeCourtCaseId) {
          state = drawCourtCase(state);
        }
        const activeCase = getActiveCourtCase(state);
        if (activeCase && activeCase.choices.length > 0) {
          const pickedChoice = pickOne(activeCase.choices, rng);
          const res = resolveCourtCase(state, pickedChoice.id);
          state = res.nextState;
          actionsTaken.push(`ตัดสินคดีราชสำนัก "${activeCase.title}"`);
        }
      } else if (state.ageYears >= 16 && state.ageYears <= 35 && state.studyScore >= 25 && rng() < 0.2) {
        const beforeTier = state.examTier;
        state = attemptImperialExam(state);
        if (state.examTier > beforeTier) {
          actionsTaken.push(`สอบขุนนางผ่านระดับ ${state.examTier}`);
        }
      }
    }

    // 6. Occasionally travel to a valid eligible location
    if (state.phase === 'PLAYING' && rng() < 0.18) {
      const visitable = LOCATIONS.filter(
        (loc) =>
          loc.id !== state.locationId &&
          loc.id !== 'royal_bedchamber' &&
          canVisitLocation(state, loc.minRealmIndex, loc.id as LocationId)
      );
      if (visitable.length > 0) {
        const dest = pickOne(visitable, rng);
        state = travelToLocation(state, dest.id);
        actionsTaken.push(`เดินทางไปยัง ${dest.name}`);
      }
    }

    // 7. Advance 1 real in-game month
    if (state.phase === 'PLAYING' && !state.pendingEvent) {
      const stepped = advanceOneMonth(state);
      state = stepped.nextState;
      // Immediately resolve triggered choice event on next interaction or right now if simple
      if (state.pendingEvent && rng() < 0.7) {
        const evt = state.pendingEvent;
        const validChoices = evt.choices.filter((c) => canSelectChoice(state, c));
        if (validChoices.length > 0) {
          const picked = pickOne(validChoices, rng);
          state = resolveEventChoice(state, picked);
          actionsTaken.push(`เจอเหตุการณ์ "${evt.title}" -> เลือก "${picked.label}"`);
        }
      }
      if (actionsTaken.length === 0) {
        actionsTaken.push(`เดินเวลา 1 เดือน (ปี ${state.ageYears} เดือน ${state.ageMonths})`);
      }
    }

    // 8. Sync unlocked titles & occasionally equip an owned title
    state = syncUnlockedTitles(state, true);
    if (state.unlockedTitleIds.length > 0 && rng() < 0.15) {
      const pickedTitle = pickOne(state.unlockedTitleIds, rng);
      state = equipTitle(state, pickedTitle);
    }

    anomalies.push(...auditGameStateInvariants(state));
  } catch (err: unknown) {
    const errMsg = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
    anomalies.push({
      code: `engine_exception_${errMsg.slice(0, 32)}`,
      severity: 'high',
      title: 'เกิดข้อผิดพลาด (Exception) ระหว่างบอททดลองเล่น gameEngine',
      detail: `${errMsg} (ตัวละคร "${state.characterName}", อายุ ${state.ageYears} ปี, realmIndex=${state.realmIndex}, location=${state.locationId})`,
      relatedFiles: ['src/engine/gameEngine.ts'],
    });
  }

  return {
    nextState: state,
    actionsTaken,
    anomalies,
    reincarnated,
  };
}

/**
 * Runs a multi-month real gameplay playtest session on a cloned GameState (non-destructive)
 * so bots can genuinely test the game loop, events, breakthroughs, and economy.
 */
export function runSandboxPlaytest(
  baseState: GameState,
  monthsToSimulate = 18,
  rng: () => number = Math.random
): BotPlaytestTelemetry {
  let current = rehydrateGameState(JSON.parse(JSON.stringify(baseState)) as GameState);
  const startRealm = current.cultivationUnlocked
    ? CULTIVATION_STAGES[current.realmIndex]?.fullName || 'รวบรวมลมปราณ'
    : 'ชาวบ้านธรรมดา';

  const anomalyMap = new Map<string, GameplayAnomaly>();
  const actionsSample: string[] = [];
  let eventsResolved = 0;
  let breakthroughAttempts = 0;
  let breakthroughSuccesses = 0;
  let itemsUsed = 0;
  let itemsBought = 0;
  let sectsJoined = 0;
  let examsTaken = 0;
  let deaths = 0;

  for (let i = 0; i < monthsToSimulate; i++) {
    const res = playBotGameStep(current, rng);
    current = res.nextState;
    if (res.reincarnated) deaths += 1;

    for (const act of res.actionsTaken) {
      if (actionsSample.length < 18) actionsSample.push(act);
      if (act.startsWith('เลือกเหตุการณ์') || act.startsWith('เจอเหตุการณ์')) eventsResolved += 1;
      if (act.includes('ทะลวงขั้นสำเร็จ')) {
        breakthroughAttempts += 1;
        breakthroughSuccesses += 1;
      } else if (act.includes('พยายามทะลวง')) {
        breakthroughAttempts += 1;
      }
      if (act.startsWith('ใช้ ') || act.startsWith('กิน ') || act.startsWith('เปิดศึกษา')) {
        itemsUsed += 1;
      }
      if (act.startsWith('ซื้อ ')) itemsBought += 1;
      if (act.startsWith('เข้าสังกัด')) sectsJoined += 1;
      if (act.startsWith('สอบขุนนาง')) examsTaken += 1;
    }

    for (const anom of res.anomalies) {
      if (!anomalyMap.has(anom.code)) {
        anomalyMap.set(anom.code, anom);
      }
    }
  }

  const endRealm = current.cultivationUnlocked
    ? CULTIVATION_STAGES[current.realmIndex]?.fullName || 'รวบรวมลมปราณ'
    : 'ชาวบ้านธรรมดา';

  return {
    reporterUid: current.playerId,
    reporterName: current.characterName,
    startRealm,
    endRealm,
    cultivationUnlocked: current.cultivationUnlocked,
    monthsPlayed: monthsToSimulate,
    eventsResolved,
    breakthroughAttempts,
    breakthroughSuccesses,
    itemsUsed,
    itemsBought,
    sectsJoined,
    examsTaken,
    deaths,
    actionsSample,
    recentLogTitles: current.logs.slice(0, 8).map((l) => `[ปี ${l.year}] ${l.title}`),
    anomalies: Array.from(anomalyMap.values()),
  };
}

const QA_REPORT_SCHEMA = {
  type: 'object',
  properties: {
    reports: {
      type: 'array',
      description: 'รายการรายงานบั๊ก ข้อเสนอปรับสมดุล หรือรีเควสฟีเจอร์ใหม่ 2-4 รายการ',
      items: {
        type: 'object',
        properties: {
          kind: {
            type: 'string',
            enum: ['bug', 'balance', 'feature_request'],
          },
          severity: {
            type: 'string',
            enum: ['high', 'medium', 'low'],
          },
          title: {
            type: 'string',
            description: 'หัวข้อภาษาไทยกระชับชัดเจน ไม่เกิน 90 ตัวอักษร',
          },
          summary: {
            type: 'string',
            description: 'สรุปปัญหาหรือข้อเสนอแนะภาษาไทยที่อ่านเข้าใจง่าย 1-2 ประโยค',
          },
          evidence: {
            type: 'string',
            description: 'หลักฐานจากการทดลองเล่นจริงหรือจากไฟล์โค้ดเกมที่ตรวจพบ',
          },
          suggestedFix: {
            type: 'string',
            description: 'แนวทางแก้ไขหรือการพัฒนาต่อยอดที่เป็นรูปธรรม',
          },
          relatedFiles: {
            type: 'array',
            items: { type: 'string' },
            description: 'รายชื่อไฟล์จริงในโปรเจกต์ที่เกี่ยวข้อง (เช่น src/engine/gameEngine.ts)',
          },
        },
        required: ['kind', 'severity', 'title', 'summary', 'evidence', 'suggestedFix', 'relatedFiles'],
      },
    },
  },
  required: ['reports'],
};

const QA_SYSTEM_INSTRUCTION =
  'คุณคือทีมผู้เล่นทดสอบ (QA Playtester & Game Designer) ที่กำลังทดลองเล่นเกม RPG ฝึกเซียนภาษาไทยชื่อ "วิถีเซียนดาราคราม" และได้รับอนุญาตให้ตรวจสอบไฟล์โค้ดจริงทั้งหมดของเกม\n' +
  'หน้าที่ของคุณ:\n' +
  '1. วิเคราะห์ผลการทดลองเล่นจริงของบอท + คำเตือนความสมบูรณ์ของข้อมูล + ซอร์สโค้ดจริงจากไฟล์ที่อ่านได้\n' +
  '2. รายงานเฉพาะสิ่งที่เกิดขึ้นจริงหรือมีอยู่จริงในไฟล์เกมนี้เท่านั้น ห้ามมโนระบบที่ไม่มีอยู่จริง (เช่น กาชา, กิลด์วอร์, PvP)\n' +
  '3. แยกประเภทอย่างชัดเจน:\n' +
  '   - "bug": บั๊กจริง ความไม่สอดคล้องของโค้ด/ข้อมูล เงื่อนไขค้าง หรือจุดผิดพลาดที่พบจากการเล่น/ตรวจไฟล์\n' +
  '   - "balance": จุดปรับสมดุลตัวเลข เช่น ปราณ เงินตำลึง หินปราณ โอกาสทะลวง ช่วงชีวิต หรือจังหวะอีเวนต์\n' +
  '   - "feature_request": รีเควสฟีเจอร์ใหม่หรือการต่อยอดระบบที่มีอยู่แล้วในเกมให้สนุกและสมบูรณ์ขึ้น\n' +
  '4. อ้างอิงชื่อไฟล์จริงในโปรเจกต์ลงใน relatedFiles และเขียนแนวทางแก้/เพิ่มใน suggestedFix ให้แอดมิน/ผู้พัฒนาเอาไปทำต่อได้ทันที\n' +
  '5. เขียนภาษาไทยชัดเจน อ่านง่าย กระชับ เป็นมืออาชีพ ตอบเป็น JSON ตาม schema เท่านั้น';

export interface BotQaRunResult {
  reportsGenerated: BotQaReport[];
  telemetries: BotPlaytestTelemetry[];
  staticWarningsCount: number;
  filesInspected: string[];
  ranAt: string;
}

export async function runFullBotQaAndCodebaseAudit(
  sampleStates: GameState[],
  aiClient: GoogleGenAI | null,
  monthsPerBot = 18
): Promise<BotQaRunResult> {
  const nowIso = new Date().toISOString();
  const knowledge = getGameCodebaseKnowledge(true);
  const staticWarnings = runStaticGameDataAudit();

  // 1. Run real gameplay playtests on up to 3 diverse bots
  const telemetries = sampleStates.slice(0, 3).map((st) => runSandboxPlaytest(st, monthsPerBot));

  // 2. Deterministic reports from real runtime anomalies or static data warnings
  const generated: BotQaReport[] = [];
  const leadTel = telemetries[0];
  const leadUid = leadTel?.reporterUid || 'qa_playtester';
  const leadName = leadTel?.reporterName || 'ผู้ทดสอบระบบ';
  const leadRealm = leadTel?.endRealm || 'ชาวบ้านธรรมดา';

  for (const tel of telemetries) {
    for (const anom of tel.anomalies) {
      generated.push({
        id: `qa_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        kind: 'bug',
        severity: anom.severity,
        status: 'new',
        reporterUid: tel.reporterUid,
        reporterName: tel.reporterName,
        reporterRealm: tel.endRealm,
        title: anom.title,
        summary: anom.detail,
        evidence: `ตรวจพบอัตโนมัติระหว่างทดลองเล่นจริง ${tel.monthsPlayed} เดือน (${tel.startRealm} -> ${tel.endRealm})`,
        suggestedFix: `ตรวจสอบและแก้ไขเงื่อนไขใน ${anom.relatedFiles.join(', ')} เพื่อป้องกันรหัสผิดพลาด "${anom.code}"`,
        relatedFiles: anom.relatedFiles,
        monthsSimulated: tel.monthsPlayed,
        createdAt: nowIso,
        updatedAt: nowIso,
      });
    }
  }

  for (const warn of staticWarnings.slice(0, 4)) {
    generated.push({
      id: `qa_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      kind: 'bug',
      severity: 'high',
      status: 'new',
      reporterUid: leadUid,
      reporterName: leadName,
      reporterRealm: leadRealm,
      title: 'ตรวจพบข้อมูลอ้างอิงไม่ตรงกันในไฟล์ฐานข้อมูลเกม',
      summary: warn,
      evidence: `สแกนไฟล์จริงในโปรเจกต์ทั้งหมด ${knowledge.totalFilesScanned} ไฟล์ (v${knowledge.version})`,
      suggestedFix: 'ปรับแก้ ID ที่อ้างอิงให้ตรงกับตารางหลักใน src/data/lore.ts และ src/data/events.ts',
      relatedFiles: ['src/data/lore.ts', 'src/data/events.ts'],
      monthsSimulated: telemetries.reduce((s, t) => s + t.monthsPlayed, 0),
      createdAt: nowIso,
      updatedAt: nowIso,
    });
  }

  // 3. Pick 3 real project files to read & inspect with Gemini
  const validCandidates = INSPECTABLE_FOCUS_FILES.filter((p) =>
    knowledge.files.some((f) => f.relPath === p)
  );
  const shuffledFiles = [...validCandidates].sort(() => Math.random() - 0.5);
  const filesInspected = shuffledFiles.slice(0, 3);
  const codeExcerpts = filesInspected
    .map((relPath) => {
      const snippet = readProjectFileSnippet(relPath, 2600);
      return snippet ? `--- ไฟล์: ${relPath} ---\n${snippet}` : '';
    })
    .filter(Boolean)
    .join('\n\n');

  // 4. Ask Gemini to review the live playtest telemetry + real project files for bugs, balance, & feature requests
  if (aiClient) {
    const telemetrySummary = telemetries
      .map(
        (t) =>
          `- บอท "${t.reporterName}" (${t.startRealm} -> ${t.endRealm}): เล่นไป ${t.monthsPlayed} เดือน, แก้เหตุการณ์ ${t.eventsResolved} ครั้ง, ทะลวงด่าน ${t.breakthroughSuccesses}/${t.breakthroughAttempts}, ใช้ไอเทม ${t.itemsUsed}, ซื้อของ ${t.itemsBought}, เข้าสำนัก ${t.sectsJoined}, สอบขุนนาง ${t.examsTaken}, ตาย/จุติ ${t.deaths}, บั๊กที่เจอ ${t.anomalies.length}\n` +
          `  กิจกรรมที่ทำจริง: ${t.actionsSample.slice(0, 6).join(' | ') || 'เดินเวลาปกติ'}\n` +
          `  บันทึกล่าสุด: ${t.recentLogTitles.slice(0, 4).join(' | ') || '-'}`
      )
      .join('\n');

    const prompt =
      `ข้อมูลโปรเจกต์เกมจริง "วิถีเซียนดาราคราม" v${knowledge.version}:\n` +
      `- ไฟล์โค้ดทั้งหมดที่เข้าถึงได้ (${knowledge.totalFilesScanned} ไฟล์): ${knowledge.files
        .slice(0, 45)
        .map((f) => `${f.relPath} (${f.lines} บรรทัด)`)
        .join(', ')}\n` +
      `- ระบบที่มีจริงในเกม:\n${knowledge.implementedSystems.map((s) => `  * ${s}`).join('\n')}\n\n` +
      `ผลการทดลองเล่นเกมจริงด้วย gameEngine.ts รอบนี้:\n${telemetrySummary}\n\n` +
      `คำเตือนความสมบูรณ์ของข้อมูลจากตัวสแกน: ${
        staticWarnings.length > 0 ? staticWarnings.join(' ; ') : 'ไม่พบ ID แตกหักในตารางหลัก'
      }\n\n` +
      `ตัวอย่างโค้ดจริงที่เปิดตรวจสอบรอบนี้:\n${codeExcerpts}\n\n` +
      `คำสั่ง: ในฐานะบอทผู้เล่นที่เพิ่งทดลองเล่นเกมและอ่านไฟล์โค้ดจริงข้างต้น ช่วยสร้างรายงาน 3 รายการที่หลากหลายและเป็นประโยชน์จริง (ควรมีผสมทั้งการตรวจจุดเสี่ยง/บั๊กหรือจุดปรับสมดุล และรีเควสฟีเจอร์ใหม่ที่เข้ากับเกมนี้จริงๆ โดยอ้างอิงชื่อไฟล์จริงที่ตรวจดู)`;

    const models = ['gemini-helium', 'gemini-3.5-flash-lite'];
    for (const model of models) {
      try {
        const aiPromise = aiClient.interactions.create({
          model,
          input: prompt,
          system_instruction: QA_SYSTEM_INSTRUCTION,
          generation_config: {
            thinking_level: 'low',
          },
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: QA_REPORT_SCHEMA,
          },
          store: false,
        });
        const timeoutPromise = new Promise<null>((resolve) =>
          setTimeout(() => resolve(null), 28_000)
        );
        const result = await Promise.race([aiPromise, timeoutPromise]);
        if (result && 'output_text' in result && result.output_text) {
          const parsed = JSON.parse(
            result.output_text
              .trim()
              .replace(/^```json\s*/i, '')
              .replace(/^```\s*/i, '')
              .replace(/```$/, '')
              .trim()
          ) as { reports?: Array<Record<string, unknown>> };

          if (Array.isArray(parsed.reports) && parsed.reports.length > 0) {
            const validProjectFileSet = new Set(knowledge.files.map((f) => f.relPath));
            const totalMonths = telemetries.reduce((s, t) => s + t.monthsPlayed, 0);

            for (let i = 0; i < Math.min(4, parsed.reports.length); i++) {
              const item = parsed.reports[i];
              const reporter = telemetries[i % Math.max(1, telemetries.length)];
              const kind: BotQaReportKind =
                item.kind === 'bug' || item.kind === 'balance' || item.kind === 'feature_request'
                  ? item.kind
                  : 'feature_request';
              const severity: BotQaSeverity =
                item.severity === 'high' || item.severity === 'medium' || item.severity === 'low'
                  ? item.severity
                  : 'medium';
              const title = typeof item.title === 'string' ? item.title.trim().slice(0, 110) : '';
              const summary = typeof item.summary === 'string' ? item.summary.trim().slice(0, 420) : '';
              const evidence =
                typeof item.evidence === 'string' ? item.evidence.trim().slice(0, 420) : '';
              const suggestedFix =
                typeof item.suggestedFix === 'string' ? item.suggestedFix.trim().slice(0, 480) : '';
              const rawFiles = Array.isArray(item.relatedFiles)
                ? item.relatedFiles
                    .filter((f): f is string => typeof f === 'string')
                    .map((f) => f.replace(/^\/+/, '').trim())
                    .filter((f) => validProjectFileSet.has(f))
                    .slice(0, 5)
                : [];

              if (!title || !summary) continue;
              generated.push({
                id: `qa_${Date.now().toString(36)}_${i}_${Math.random().toString(36).slice(2, 6)}`,
                kind,
                severity,
                status: 'new',
                reporterUid: reporter?.reporterUid || leadUid,
                reporterName: reporter?.reporterName || leadName,
                reporterRealm: reporter?.endRealm || leadRealm,
                title,
                summary,
                evidence:
                  evidence ||
                  `จากการทดลองเล่นจริง ${reporter?.monthsPlayed || monthsPerBot} เดือน และตรวจไฟล์ ${filesInspected.join(', ')}`,
                suggestedFix: suggestedFix || 'ตรวจสอบโค้ดในไฟล์ที่เกี่ยวข้องเพื่อปรับปรุงเพิ่มเติม',
                relatedFiles: rawFiles.length > 0 ? rawFiles : filesInspected.slice(0, 2),
                monthsSimulated: reporter?.monthsPlayed || totalMonths,
                createdAt: nowIso,
                updatedAt: nowIso,
              });
            }
            break;
          }
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        console.warn(`Bot QA Gemini (${model}) skipped: ${msg.slice(0, 120)}`);
      }
    }
  }

  return {
    reportsGenerated: generated,
    telemetries,
    staticWarningsCount: staticWarnings.length,
    filesInspected,
    ranAt: nowIso,
  };
}

export class BotQaReportStore {
  private reports: BotQaReport[] = [];
  private lastRunAt: string | null = null;
  private totalMonthsSimulated = 0;
  private totalAnomaliesFound = 0;
  private readonly storePath: string | null;

  constructor(storePath: string | null = null) {
    this.storePath = storePath;
    if (storePath) {
      this.loadFromDisk();
    }
  }

  private loadFromDisk(): void {
    if (!this.storePath) return;
    try {
      if (!fs.existsSync(this.storePath)) return;
      const raw = JSON.parse(fs.readFileSync(this.storePath, 'utf8')) as {
        reports?: BotQaReport[];
        lastRunAt?: string | null;
        totalMonthsSimulated?: number;
        totalAnomaliesFound?: number;
      };
      if (Array.isArray(raw.reports)) {
        this.reports = mergeBotQaReports(raw.reports, []);
      }
      if (typeof raw.lastRunAt === 'string') this.lastRunAt = raw.lastRunAt;
      if (typeof raw.totalMonthsSimulated === 'number') {
        this.totalMonthsSimulated = raw.totalMonthsSimulated;
      }
      if (typeof raw.totalAnomaliesFound === 'number') {
        this.totalAnomaliesFound = raw.totalAnomaliesFound;
      }
    } catch {
      // Ignore corrupt/missing runtime file
    }
  }

  private saveToDisk(): void {
    if (!this.storePath) return;
    try {
      fs.writeFileSync(
        this.storePath,
        JSON.stringify(
          {
            lastRunAt: this.lastRunAt,
            totalMonthsSimulated: this.totalMonthsSimulated,
            totalAnomaliesFound: this.totalAnomaliesFound,
            reports: this.reports,
          },
          null,
          2
        ),
        'utf8'
      );
    } catch {
      // Ignore read-only filesystem errors
    }
  }

  public hydrate(
    persistedReports: readonly BotQaReport[],
    persistedStats?: {
      lastRunAt: string | null;
      totalMonthsSimulated: number;
      totalAnomaliesFound: number;
    } | null
  ): void {
    if (Array.isArray(persistedReports) && persistedReports.length > 0) {
      this.reports = mergeBotQaReports(persistedReports, this.reports);
    }
    if (persistedStats) {
      if (persistedStats.lastRunAt) {
        const prevMs = this.lastRunAt ? new Date(this.lastRunAt).getTime() : 0;
        const nextMs = new Date(persistedStats.lastRunAt).getTime();
        if (Number.isFinite(nextMs) && nextMs > prevMs) {
          this.lastRunAt = persistedStats.lastRunAt;
        }
      }
      this.totalMonthsSimulated = Math.max(
        this.totalMonthsSimulated,
        Number(persistedStats.totalMonthsSimulated) || 0
      );
      this.totalAnomaliesFound = Math.max(
        this.totalAnomaliesFound,
        Number(persistedStats.totalAnomaliesFound) || 0
      );
    }
    this.saveToDisk();
  }

  public recordRunDetailed(result: BotQaRunResult): {
    addedCount: number;
    addedReports: BotQaReport[];
  } {
    this.lastRunAt = result.ranAt;
    this.totalMonthsSimulated += result.telemetries.reduce((s, t) => s + t.monthsPlayed, 0);
    this.totalAnomaliesFound += result.telemetries.reduce((s, t) => s + t.anomalies.length, 0);

    const addedReports: BotQaReport[] = [];
    const existingIds = new Set(this.reports.map((r) => r.id));
    const existingTitles = new Set(
      this.reports.map((r) => r.title.toLowerCase().replace(/\s+/g, ''))
    );

    for (const rep of result.reportsGenerated) {
      const norm = rep.title.toLowerCase().replace(/\s+/g, '');
      if (existingIds.has(rep.id) || existingTitles.has(norm)) continue;
      existingIds.add(rep.id);
      existingTitles.add(norm);
      this.reports.unshift(rep);
      addedReports.push(rep);
    }

    this.saveToDisk();
    return { addedCount: addedReports.length, addedReports };
  }

  public recordRun(result: BotQaRunResult): number {
    return this.recordRunDetailed(result).addedCount;
  }

  public upsertReport(report: BotQaReport): BotQaReport {
    this.reports = mergeBotQaReports(this.reports, [report]);
    this.saveToDisk();
    return this.reports.find((r) => r.id === report.id) || report;
  }

  public listReports(): BotQaReport[] {
    return [...this.reports];
  }

  public getStats(): {
    lastRunAt: string | null;
    totalMonthsSimulated: number;
    totalAnomaliesFound: number;
  } {
    return {
      lastRunAt: this.lastRunAt,
      totalMonthsSimulated: this.totalMonthsSimulated,
      totalAnomaliesFound: this.totalAnomaliesFound,
    };
  }

  public updateStatus(
    id: string,
    status: BotQaStatus,
    adminNote?: string,
    fallbackReport?: BotQaReport
  ): BotQaReport | null {
    let found = this.reports.find((r) => r.id === id);
    if (!found && fallbackReport && fallbackReport.id === id) {
      this.reports.unshift({
        ...fallbackReport,
        relatedFiles: Array.isArray(fallbackReport.relatedFiles)
          ? [...fallbackReport.relatedFiles]
          : [],
      });
      found = this.reports[0];
    }
    if (!found) return null;
    found.status = status;
    found.updatedAt = new Date().toISOString();
    if (typeof adminNote === 'string') {
      found.adminNote = adminNote.trim().slice(0, 260);
    }
    this.saveToDisk();
    return { ...found };
  }

  public deleteReport(id: string): boolean {
    const before = this.reports.length;
    this.reports = this.reports.filter((r) => r.id !== id);
    if (this.reports.length !== before) {
      this.saveToDisk();
      return true;
    }
    return false;
  }

  public getSummary() {
    const knowledge = getGameCodebaseKnowledge();
    return {
      totalReports: this.reports.length,
      newCount: this.reports.filter((r) => r.status === 'new').length,
      bugCount: this.reports.filter((r) => r.kind === 'bug').length,
      balanceCount: this.reports.filter((r) => r.kind === 'balance').length,
      featureCount: this.reports.filter((r) => r.kind === 'feature_request').length,
      lastRunAt: this.lastRunAt,
      totalMonthsSimulated: this.totalMonthsSimulated,
      totalAnomaliesFound: this.totalAnomaliesFound,
      codebaseVersion: knowledge.version,
      totalFilesIndexed: knowledge.totalFilesScanned,
      dataIntegrityWarnings: knowledge.dataIntegrityWarnings,
    };
  }
}
