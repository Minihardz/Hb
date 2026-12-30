import {
  CLAN_RECRUIT_NAMES,
  CONQUEST_PROVINCES_REQUIRED,
  FIEF_BUILDING_DEFS,
  GOLDEN_GUARD_COUP_THRESHOLD,
  LEGACY_MILITARY_RANKS,
  LEGACY_NOBLE_TITLES,
  LEGACY_PROVINCES,
  MAX_CLAN_FIEFS,
  ROYAL_GUARD_COMMANDER_SEATS,
  getLegacyProvinceDef,
  getMilitaryRankMeta,
  getNobleTitleMeta,
  getRoyalGuardSeatDef,
} from '../data/houseOfLegacyData.ts';
import type {
  EventLogEntry,
  FiefBuildingKey,
  GameState,
  HouseOfLegacyState,
  LegacyCampaignLogEntry,
  LegacyClanMember,
  LegacyMilitaryRankId,
  LegacyNobleTitleId,
  LegacyProvinceId,
  LegacyProvinceState,
  OfficialExamHonor,
  OfficialRankLevel,
  RoyalGuardSeatId,
  RoyalRole,
  RoyalSuccessionState,
} from '../types/game.ts';

export interface LegacyActionResult {
  nextState: GameState;
  success: boolean;
  message: string;
}

export interface DualDynastyReadiness {
  conquest: {
    ready: boolean;
    rebellionDeclared: boolean;
    controlledCount: number;
    requiredCount: number;
    controlsCapital: boolean;
    totalPrivateTroops: number;
    missingReasons: string[];
  };
  courtCoup: {
    ready: boolean;
    seatsControlled: number;
    seatsRequired: number;
    courtClout: number;
    hasHighStanding: boolean;
    missingReasons: string[];
  };
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function appendGameLog(
  logs: EventLogEntry[],
  year: number,
  month: number,
  title: string,
  text: string,
  rarity: EventLogEntry['rarity'] = 'uncommon',
  category = 'ราชสำนักและตระกูล',
  deltaSummary?: string[]
): EventLogEntry[] {
  const entry: EventLogEntry = {
    id: `log_legacy_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    year,
    month,
    title,
    text,
    rarity,
    category,
    isMajor: rarity === 'rare' || rarity === 'legendary',
    deltaSummary,
  };
  return [entry, ...logs].slice(0, 140);
}

function appendCampaignLog(
  logs: LegacyCampaignLogEntry[],
  year: number,
  month: number,
  title: string,
  detail: string,
  tone: LegacyCampaignLogEntry['tone']
): LegacyCampaignLogEntry[] {
  const entry: LegacyCampaignLogEntry = {
    id: `cl_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    year,
    month,
    title,
    detail,
    tone,
  };
  return [entry, ...logs].slice(0, 30);
}

function resolveClanSurname(characterName: string): string {
  const trimmed = (characterName || 'หลิน').trim();
  return trimmed.length >= 2 ? `ตระกูล${trimmed.slice(0, 4)}` : `ตระกูล${trimmed}`;
}

function computeMilitaryRankFromMerit(
  current: LegacyMilitaryRankId,
  merit: number
): LegacyMilitaryRankId {
  const curOrder = getMilitaryRankMeta(current).order;
  let best = current;
  for (const rank of LEGACY_MILITARY_RANKS) {
    if (rank.order > curOrder && merit >= rank.meritRequired) {
      best = rank.id;
    }
  }
  return best;
}

function computeNobleTitleFromReclaimed(
  current: LegacyNobleTitleId,
  reclaimed: number
): LegacyNobleTitleId {
  const curOrder = getNobleTitleMeta(current).order;
  let best = current;
  for (const title of LEGACY_NOBLE_TITLES) {
    if (title.order > curOrder && reclaimed >= title.reclaimedNeeded) {
      best = title.id;
    }
  }
  return best;
}

export function createInitialHouseOfLegacyState(state: GameState): HouseOfLegacyState {
  const isMonarch =
    state.royalSuccession?.isRoyal &&
    (state.royalSuccession.royalRole === 'emperor' || state.royalSuccession.royalRole === 'empress');
  const clanName = resolveClanSurname(state.characterName);

  const provinces: LegacyProvinceState[] = LEGACY_PROVINCES.map((def) => ({
    id: def.id,
    faction: def.initialFaction,
    garrison: def.baseGarrison,
    training: def.initialFaction === 'imperial' ? 58 : 48,
    prosperity: def.isCapital ? 82 : def.initialFaction === 'imperial' ? 66 : 44,
    unrest: def.initialFaction === 'rebel' ? 72 : 18,
    rebelName: def.initialRebelName,
    governorMemberId: null,
    buildings: {
      farms: def.isCapital ? 3 : 1,
      market: def.isCapital ? 3 : 1,
      barracks: def.isCapital ? 3 : 1,
      walls: def.isCapital ? 3 : 1,
    },
    isRebellionFlashpoint: def.id === 'xiliang_pass',
  }));

  const playerMight = clamp(Math.round(28 + (state.stats?.body ?? 10) * 1.4), 20, 95);
  const playerWisdom = clamp(Math.round(28 + (state.stats?.wisdom ?? 10) * 1.4), 20, 95);
  const starterMilitaryRank: LegacyMilitaryRankId =
    state.officialRank > 0 && state.officialRank <= 4
      ? 'cavalry_general'
      : state.officialRank > 0 && state.officialRank <= 6
      ? 'yihui'
      : 'none';

  const clanMembers: LegacyClanMember[] = [
    {
      id: 'clan_player',
      name: state.characterName || 'ผู้นำตระกูล',
      relationLabel: 'ผู้นำตระกูล (ตัวท่าน)',
      isPlayer: true,
      might: playerMight,
      wisdom: playerWisdom,
      loyalty: 100,
      careerTrack: state.officialRank > 0 ? 'civil' : 'none',
      civilExamDone: (state.examTier ?? 0) >= 3,
      civilHonor: state.examHonor ?? 'none',
      civilRank: state.officialRank ?? 0,
      militaryExamTier: 0,
      militaryRank: starterMilitaryRank,
      militaryMerit: state.officialRank > 0 && state.officialRank <= 4 ? 135 : 0,
      provincesReclaimed: 0,
      nobleTitle: 'none',
      assignedGuardSeatId: null,
      assignedFiefId: null,
      status: 'idle',
    },
    {
      id: 'clan_kin_1',
      name: CLAN_RECRUIT_NAMES[0],
      relationLabel: 'น้องชายสายตรง',
      isPlayer: false,
      might: 56,
      wisdom: 42,
      loyalty: 92,
      careerTrack: 'military',
      civilExamDone: false,
      civilHonor: 'none',
      civilRank: 0,
      militaryExamTier: 1,
      militaryRank: 'yihui',
      militaryMerit: 25,
      provincesReclaimed: 0,
      nobleTitle: 'none',
      assignedGuardSeatId: null,
      assignedFiefId: null,
      status: 'idle',
    },
    {
      id: 'clan_kin_2',
      name: CLAN_RECRUIT_NAMES[2],
      relationLabel: 'ญาติผู้พี่สายบุ๋น',
      isPlayer: false,
      might: 34,
      wisdom: 62,
      loyalty: 90,
      careerTrack: 'civil',
      civilExamDone: false,
      civilHonor: 'none',
      civilRank: 7,
      militaryExamTier: 0,
      militaryRank: 'none',
      militaryMerit: 0,
      provincesReclaimed: 0,
      nobleTitle: 'none',
      assignedGuardSeatId: null,
      assignedFiefId: null,
      status: 'idle',
    },
    {
      id: 'clan_kin_3',
      name: CLAN_RECRUIT_NAMES[3],
      relationLabel: 'หลานชายสายบู๊',
      isPlayer: false,
      might: 64,
      wisdom: 38,
      loyalty: 88,
      careerTrack: 'none',
      civilExamDone: false,
      civilHonor: 'none',
      civilRank: 0,
      militaryExamTier: 0,
      militaryRank: 'none',
      militaryMerit: 0,
      provincesReclaimed: 0,
      nobleTitle: 'none',
      assignedGuardSeatId: null,
      assignedFiefId: null,
      status: 'idle',
    },
  ];

  const royalGuardSeats = ROYAL_GUARD_COMMANDER_SEATS.map((seat) => ({
    seatId: seat.id,
    holderName: seat.defaultHolder,
    controlledByClan: Boolean(isMonarch),
    clanMemberId: null,
  }));

  const initialClout = clamp(
    (state.officialRank > 0 ? (10 - state.officialRank) * 8 : 8) +
      Math.round((state.imperialFavor ?? 35) * 0.25),
    5,
    100
  );

  return {
    clanName,
    grain: 420,
    courtClout: initialClout,
    rebelAlliance: 0,
    rebellionDeclared: false,
    dynastyFoundedVia: null,
    provinces,
    clanMembers,
    royalGuardSeats,
    activeCrisis: {
      id: 'crisis_init_xiliang',
      provinceId: 'xiliang_pass',
      rebelName: 'ทัพกบฏธงเหล็กซีเหลียง',
      rebelStrength: 16500,
      startedYear: state.ageYears,
      startedMonth: state.ageMonths,
      resolved: false,
    },
    campaignLogs: [
      {
        id: 'cl_init_1',
        year: state.ageYears,
        month: state.ageMonths,
        title: 'ศึกกบฏ 4 มณฑลปะทุทั่วแผ่นดิน',
        detail:
          'ด่านเป่ยเจียง ซีเหลียง สูโจว และหยางโจว ถูกทัพกบฏยึดครอง ราชสำนักเปิดรับขุนนางและตระกูลใหญ่ส่งคนออกศึกปราบกบฏแลกยศทหารและเมืองศักดินา',
        tone: 'rebel',
      },
    ],
    lastMonthTicked: state.ageYears * 12 + state.ageMonths,
  };
}

export function ensureHouseOfLegacyState(state: GameState): HouseOfLegacyState {
  if (!state.houseOfLegacy || !Array.isArray(state.houseOfLegacy.provinces) || state.houseOfLegacy.provinces.length < LEGACY_PROVINCES.length) {
    return createInitialHouseOfLegacyState(state);
  }
  const existing = state.houseOfLegacy;
  const playerMember = existing.clanMembers.find((m) => m.isPlayer);
  const syncedMembers = playerMember
    ? existing.clanMembers.map((m) =>
        m.isPlayer
          ? {
              ...m,
              name: state.characterName || m.name,
              might: Math.max(m.might, clamp(Math.round(28 + (state.stats?.body ?? 10) * 1.4), 20, 99)),
              wisdom: Math.max(m.wisdom, clamp(Math.round(28 + (state.stats?.wisdom ?? 10) * 1.4), 20, 99)),
              civilRank: state.officialRank > 0 ? state.officialRank : m.civilRank,
              civilHonor: state.examHonor && state.examHonor !== 'none' ? state.examHonor : m.civilHonor,
            }
          : m
      )
    : existing.clanMembers;

  const syncedSeats =
    Array.isArray(existing.royalGuardSeats) && existing.royalGuardSeats.length === ROYAL_GUARD_COMMANDER_SEATS.length
      ? existing.royalGuardSeats
      : ROYAL_GUARD_COMMANDER_SEATS.map((s) => ({
          seatId: s.id,
          holderName: s.defaultHolder,
          controlledByClan: false,
          clanMemberId: null,
        }));

  return {
    ...existing,
    clanName: existing.clanName || resolveClanSurname(state.characterName),
    clanMembers: syncedMembers,
    royalGuardSeats: syncedSeats,
    campaignLogs: Array.isArray(existing.campaignLogs) ? existing.campaignLogs.slice(0, 30) : [],
  };
}

export function getClanFiefs(legacy: HouseOfLegacyState): LegacyProvinceState[] {
  return legacy.provinces.filter((p) => p.faction === 'clan');
}

export function getControlledGuardSeatsCount(legacy: HouseOfLegacyState): number {
  return legacy.royalGuardSeats.filter((s) => s.controlledByClan).length;
}

export function getHighestClanNobleTitle(legacy: HouseOfLegacyState): LegacyNobleTitleId {
  let best: LegacyNobleTitleId = 'none';
  for (const m of legacy.clanMembers) {
    if (getNobleTitleMeta(m.nobleTitle).order > getNobleTitleMeta(best).order) {
      best = m.nobleTitle;
    }
  }
  return best;
}

export function getDualDynastyReadiness(state: GameState): DualDynastyReadiness {
  const legacy = ensureHouseOfLegacyState(state);
  const clanProvinces = getClanFiefs(legacy);
  const controlsCapital = clanProvinces.some((p) => p.id === 'imperial_capital');
  const totalPrivateTroops = clanProvinces.reduce((sum, p) => sum + p.garrison, 0);

  const conquestMissing: string[] = [];
  if (!legacy.rebellionDeclared) {
    conquestMissing.push('ต้องประกาศก่อกบฏยกธงชิงแผ่นดินก่อน');
  }
  if (clanProvinces.length < CONQUEST_PROVINCES_REQUIRED) {
    conquestMissing.push(
      `ต้องยึดครองมณฑลอย่างน้อย ${CONQUEST_PROVINCES_REQUIRED} มณฑล (ปัจจุบัน ${clanProvinces.length}/9)`
    );
  }
  if (!controlsCapital) {
    conquestMissing.push('ต้องยกทัพตียึด "นครหลวงจิงซือ" ให้สำเร็จ');
  }

  const seatsControlled = getControlledGuardSeatsCount(legacy);
  const highestNoble = getHighestClanNobleTitle(legacy);
  const hasHighStanding =
    (state.officialRank > 0 && state.officialRank <= 3) ||
    legacy.courtClout >= 60 ||
    highestNoble !== 'none';

  const coupMissing: string[] = [];
  if (seatsControlled < GOLDEN_GUARD_COUP_THRESHOLD) {
    coupMissing.push(
      `ต้องส่งคนตระกูลคุมตำแหน่งแม่ทัพชุดทองอย่างน้อย ${GOLDEN_GUARD_COUP_THRESHOLD}/12 กอง (ปัจจุบัน ${seatsControlled}/12)`
    );
  }
  if (!hasHighStanding) {
    coupMissing.push('ต้องมีอิทธิพลราชสำนัก ≥ 60 หรือเป็นขุนนางขั้น 3 ขึ้นไป หรือมีบรรดาศักดิ์เจ้าเมือง');
  }

  return {
    conquest: {
      ready: conquestMissing.length === 0,
      rebellionDeclared: legacy.rebellionDeclared,
      controlledCount: clanProvinces.length,
      requiredCount: CONQUEST_PROVINCES_REQUIRED,
      controlsCapital,
      totalPrivateTroops,
      missingReasons: conquestMissing,
    },
    courtCoup: {
      ready: coupMissing.length === 0,
      seatsControlled,
      seatsRequired: GOLDEN_GUARD_COUP_THRESHOLD,
      courtClout: legacy.courtClout,
      hasHighStanding,
      missingReasons: coupMissing,
    },
  };
}

export function tickHouseOfLegacyMonth(state: GameState): GameState {
  const legacy = ensureHouseOfLegacyState(state);
  const monthStamp = state.ageYears * 12 + state.ageMonths;
  if (legacy.lastMonthTicked === monthStamp) {
    return state.houseOfLegacy ? state : { ...state, houseOfLegacy: legacy };
  }

  const isMonarch =
    state.royalSuccession?.isRoyal &&
    (state.royalSuccession.royalRole === 'emperor' || state.royalSuccession.royalRole === 'empress');

  let silverDelta = 0;
  let grainDelta = 0;
  const highestTitle = getHighestClanNobleTitle(legacy);
  const taxBonusMult = 1 + getNobleTitleMeta(highestTitle).taxBonusPct / 100;

  let nextProvinces = legacy.provinces.map((p) => {
    const def = getLegacyProvinceDef(p.id);
    if (p.faction === 'clan') {
      const fiefTax = Math.round((def.baseTax * 0.45 + p.buildings.market * 28) * taxBonusMult);
      const fiefGrain = Math.round(def.baseGrain * 0.45 + p.buildings.farms * 45);
      const troopUpkeepGrain = Math.round(p.garrison / 320);
      silverDelta += fiefTax;
      grainDelta += fiefGrain - troopUpkeepGrain;
      return {
        ...p,
        prosperity: clamp(p.prosperity + (p.buildings.market >= 2 ? 1 : 0), 20, 100),
        unrest: clamp(p.unrest - 2, 0, 100),
      };
    }
    if (p.faction === 'rebel') {
      return {
        ...p,
        garrison: clamp(p.garrison + 220, 5000, 55000),
        unrest: clamp(p.unrest + 1, 20, 100),
      };
    }
    return {
      ...p,
      garrison: clamp(p.garrison + 120, 6000, 48000),
    };
  });

  // Periodic rebellion flare-up every 4 months if no active crisis
  let activeCrisis = legacy.activeCrisis && !legacy.activeCrisis.resolved ? legacy.activeCrisis : null;
  let nextCampaignLogs = legacy.campaignLogs;

  // Mild troop attrition if clan grain reserves run dry
  const projectedGrain = legacy.grain + grainDelta;
  if (projectedGrain < 0) {
    const hasClanFiefs = nextProvinces.some((p) => p.faction === 'clan' && p.garrison > 500);
    if (hasClanFiefs) {
      nextProvinces = nextProvinces.map((p) =>
        p.faction === 'clan'
          ? {
              ...p,
              garrison: Math.max(500, Math.round(p.garrison * 0.96)),
              training: clamp(p.training - 3, 10, 100),
              unrest: clamp(p.unrest + 3, 0, 100),
            }
          : p
      );
      nextCampaignLogs = appendCampaignLog(
        nextCampaignLogs,
        state.ageYears,
        state.ageMonths,
        'คลังเสบียงตระกูลขาดแคลน!',
        'เสบียงไม่พอเลี้ยงทัพศักดินา ทหารบางส่วนหนีทัพ (-4% กำลังพล, -3 การฝึกฝน) ควรเร่งอัปเกรดนาหลวง',
        'rebel'
      );
    }
  }

  if (!activeCrisis && monthStamp % 4 === 0) {
    const rebelProvs = nextProvinces.filter((p) => p.faction === 'rebel');
    const imperialNonCap = nextProvinces.filter((p) => p.faction === 'imperial' && p.id !== 'imperial_capital');
    const target =
      rebelProvs.length > 0
        ? rebelProvs[monthStamp % rebelProvs.length]
        : imperialNonCap.length > 0
        ? imperialNonCap[monthStamp % imperialNonCap.length]
        : null;

    if (target) {
      const def = getLegacyProvinceDef(target.id);
      const rebelName = target.rebelName || `กองกำลังกบฏแห่ง${def.name}`;
      const strength = target.faction === 'rebel' ? target.garrison : Math.max(9500, Math.round(def.baseGarrison * 0.8));
      nextProvinces = nextProvinces.map((p) =>
        p.id === target.id
          ? {
              ...p,
              faction: 'rebel',
              rebelName,
              garrison: Math.max(p.garrison, strength),
              unrest: clamp(p.unrest + 18, 40, 100),
              isRebellionFlashpoint: true,
            }
          : { ...p, isRebellionFlashpoint: false }
      );
      activeCrisis = {
        id: `crisis_${state.ageYears}_${state.ageMonths}_${target.id}`,
        provinceId: target.id,
        rebelName,
        rebelStrength: strength,
        startedYear: state.ageYears,
        startedMonth: state.ageMonths,
        resolved: false,
      };
      nextCampaignLogs = appendCampaignLog(
        nextCampaignLogs,
        state.ageYears,
        state.ageMonths,
        `ศึกกบฏปะทุ ณ ${def.name}!`,
        isMonarch
          ? `${rebelName} ก่อความไม่สงบและตัดเส้นทางภาษีใน${def.name} โปรดสั่งกองทัพหลวงออกปราบหรือเกลี้ยกล่อม`
          : `${rebelName} ลุกฮือใน${def.name} ตระกูลสามารถส่งคนไปช่วยราชสำนักปราบกบฏ (ลุ้นเลื่อนยศทหารและรับเมืองศักดินา) หรือแอบส่งเสบียงช่วยกบฏ`,
        'rebel'
      );
    }
  }

  // If player is reigning monarch, rebel provinces erode royal treasury/stability gently
  let nextRoyal = state.royalSuccession;
  if (isMonarch && nextRoyal) {
    const rebelCount = nextProvinces.filter((p) => p.faction === 'rebel').length;
    const imperialCount = nextProvinces.filter((p) => p.faction === 'imperial' || p.faction === 'clan').length;
    const netTreasury = imperialCount * 35 - rebelCount * 28;
    nextRoyal = {
      ...nextRoyal,
      treasurySilver: Math.max(0, (nextRoyal.treasurySilver ?? 800) + netTreasury),
      nationalStability: clamp((nextRoyal.nationalStability ?? 70) + (rebelCount >= 4 ? -1 : 0), 10, 100),
    };
  }

  const nextClout = clamp(
    legacy.courtClout + (state.officialRank > 0 && state.officialRank <= 5 ? 1 : 0),
    0,
    100
  );

  return {
    ...state,
    silver: Math.max(0, state.silver + silverDelta),
    royalSuccession: nextRoyal,
    houseOfLegacy: {
      ...legacy,
      grain: Math.max(0, legacy.grain + grainDelta),
      courtClout: nextClout,
      provinces: nextProvinces,
      activeCrisis,
      campaignLogs: nextCampaignLogs,
      lastMonthTicked: monthStamp,
    },
  };
}

export function recruitLegacyClanMember(state: GameState): LegacyActionResult {
  const legacy = ensureHouseOfLegacyState(state);
  if (legacy.clanMembers.length >= 12) {
    return { nextState: state, success: false, message: 'สมาชิกหลักของตระกูลครบ 12 คนแล้ว (เพียงพอสำหรับครองทุกตำแหน่งในราชสำนัก)' };
  }
  const cost = 120;
  if (state.silver < cost) {
    return { nextState: state, success: false, message: `ต้องใช้ ${cost} ตำลึงในการฝึกอบรมและรับทายาท/ญาติสายรองเข้าสู่ทำเนียบตระกูล` };
  }

  const usedNames = new Set(legacy.clanMembers.map((m) => m.name));
  const pickedName =
    CLAN_RECRUIT_NAMES.find((n) => !usedNames.has(n)) ||
    `ขุนพลตระกูลรุ่นที่ ${legacy.clanMembers.length + 1}`;
  const idx = legacy.clanMembers.length;
  const newMember: LegacyClanMember = {
    id: `clan_member_${Date.now().toString(36)}_${idx}`,
    name: pickedName,
    relationLabel: idx % 2 === 0 ? 'ญาติสายรองผู้ทะเยอทะยาน' : 'ศิษย์เอกประจำตระกูล',
    isPlayer: false,
    might: 44 + ((idx * 9) % 28),
    wisdom: 42 + ((idx * 11) % 28),
    loyalty: 86 + (idx % 10),
    careerTrack: 'none',
    civilExamDone: false,
    civilHonor: 'none',
    civilRank: 0,
    militaryExamTier: 0,
    militaryRank: 'none',
    militaryMerit: 0,
    provincesReclaimed: 0,
    nobleTitle: 'none',
    assignedGuardSeatId: null,
    assignedFiefId: null,
    status: 'idle',
  };

  const msg = `รับ "${pickedName}" เข้าสู่ทำเนียบผู้แทนตระกูลแล้ว (พลังรบ ${newMember.might} · ปัญญา ${newMember.wisdom})`;
  return {
    success: true,
    message: msg,
    nextState: {
      ...state,
      silver: state.silver - cost,
      houseOfLegacy: {
        ...legacy,
        clanMembers: [...legacy.clanMembers, newMember],
        campaignLogs: appendCampaignLog(
          legacy.campaignLogs,
          state.ageYears,
          state.ageMonths,
          `เปิดตัวผู้แทนตระกูล: ${pickedName}`,
          msg,
          'imperial'
        ),
      },
    },
  };
}

export function attemptClanCivilExam(
  state: GameState,
  clanMemberId: string,
  rng: () => number = Math.random
): LegacyActionResult {
  const legacy = ensureHouseOfLegacyState(state);
  const member = legacy.clanMembers.find((m) => m.id === clanMemberId);
  if (!member) {
    return { nextState: state, success: false, message: 'ไม่พบสมาชิกตระกูลที่เลือก' };
  }
  if (member.civilExamDone) {
    return {
      nextState: state,
      success: false,
      message: `${member.name} สอบวัดระดับราชสำนักครั้งสุดท้ายไปแล้ว (กฎ House of Legacy: สอบบรรจุขั้นสุดท้ายได้เพียงครั้งเดียวต่อคน)`,
    };
  }
  if (member.isPlayer && state.cultivationUnlocked && !state.dualPathGranted) {
    return {
      nextState: state,
      success: false,
      message: 'ผู้ฝึกวิถีเซียนไม่สามารถเข้าสอบรับตำแหน่งขุนนางราชสำนักได้ (ส่งสมาชิกตระกูลคนอื่นเข้าสอบแทน)',
    };
  }
  if (member.isPlayer && state.ageYears < 15) {
    return {
      nextState: state,
      success: false,
      message: 'ตัวละครหลักต้องมีอายุอย่างน้อย 15 ปีจึงจะเข้าสอบราชสำนักได้',
    };
  }
  const fee = 80;
  if (state.silver < fee) {
    return { nextState: state, success: false, message: `ต้องใช้ค่าธรรมเนียมเข้าสอบราชสำนัก ${fee} ตำลึง` };
  }

  const score = member.wisdom + Math.round(rng() * 34);
  let honor: OfficialExamHonor = 'jinshi';
  let startRank: OfficialRankLevel = 7;
  let honorText = 'จิ้นซื่อ · ปลัดอำเภอ (ขั้น 7)';
  let cloutGain = 6;

  if (score >= 92) {
    honor = 'zhuangyuan';
    startRank = 4;
    honorText = 'จ้วงหยวน (อันดับ 1 ของแผ่นดิน · ผู้ว่าราชการขั้น 4)';
    cloutGain = 18;
  } else if (score >= 78) {
    honor = 'bangyan';
    startRank = 5;
    honorText = 'ป๋างเหยี่ยน (อันดับ 2 · รองผู้ว่าราชการขั้น 5)';
    cloutGain = 14;
  } else if (score >= 64) {
    honor = 'tanhua';
    startRank = 6;
    honorText = 'ทั่นฮวา (อันดับ 3 · นายอำเภอขั้น 6)';
    cloutGain = 10;
  }

  const updatedMember: LegacyClanMember = {
    ...member,
    careerTrack: 'civil',
    civilExamDone: true,
    civilHonor: honor,
    civilRank: member.civilRank > 0 ? (Math.min(member.civilRank, startRank) as OfficialRankLevel) : startRank,
  };

  let nextOfficialRank = state.officialRank;
  let nextExamTier = state.examTier;
  let nextExamHonor = state.examHonor;
  if (member.isPlayer) {
    nextExamTier = 3;
    nextExamHonor = honor;
    if (nextOfficialRank === 0 || startRank < nextOfficialRank) {
      nextOfficialRank = startRank;
    }
  }

  const msg = `${member.name} สอบหน้าพระที่นั่งได้ "${honorText}"! (+${cloutGain} อิทธิพลราชสำนัก)`;
  return {
    success: true,
    message: msg,
    nextState: {
      ...state,
      silver: state.silver - fee,
      fame: state.fame + cloutGain * 3,
      officialRank: nextOfficialRank,
      examTier: nextExamTier,
      examHonor: nextExamHonor,
      logs: appendGameLog(
        state.logs,
        state.ageYears,
        state.ageMonths,
        `ผลสอบราชสำนักของ ${member.name}`,
        msg,
        honor === 'zhuangyuan' ? 'legendary' : 'rare',
        'การสอบขุนนาง',
        [honorText, `+${cloutGain} อิทธิพลราชสำนัก`]
      ),
      houseOfLegacy: {
        ...legacy,
        courtClout: clamp(legacy.courtClout + cloutGain, 0, 100),
        clanMembers: legacy.clanMembers.map((m) => (m.id === member.id ? updatedMember : m)),
        campaignLogs: appendCampaignLog(
          legacy.campaignLogs,
          state.ageYears,
          state.ageMonths,
          `${member.name} สอบติด ${honorText}`,
          msg,
          'imperial'
        ),
      },
    },
  };
}

export function attemptLegacyMilitaryExam(
  state: GameState,
  clanMemberId: string,
  rng: () => number = Math.random
): LegacyActionResult {
  const legacy = ensureHouseOfLegacyState(state);
  const member = legacy.clanMembers.find((m) => m.id === clanMemberId);
  if (!member) {
    return { nextState: state, success: false, message: 'ไม่พบสมาชิกตระกูลที่เลือก' };
  }
  if (member.militaryExamTier >= 3) {
    return { nextState: state, success: false, message: `${member.name} ผ่านการสอบบู๊ครบทั้ง 3 ระดับแล้ว` };
  }

  const nextTier = (member.militaryExamTier + 1) as 1 | 2 | 3;
  const fee = nextTier === 1 ? 45 : nextTier === 2 ? 95 : 160;
  const reqMight = nextTier === 1 ? 30 : nextTier === 2 ? 48 : 65;

  if (state.silver < fee) {
    return { nextState: state, success: false, message: `ต้องใช้ ${fee} ตำลึงสำหรับลงสนามสอบบู๊ระดับที่ ${nextTier}` };
  }

  const passChance = clamp(52 + (member.might - reqMight) * 1.4, 25, 95);
  const passed = rng() * 100 <= passChance;

  if (!passed) {
    const updatedFail: LegacyClanMember = {
      ...member,
      might: clamp(member.might + 4, 10, 100),
    };
    const msg = `${member.name} ยังไม่ผ่านสนามสอบบู๊ระดับที่ ${nextTier} แต่ได้ฝึกอาวุธเพิ่ม (+4 พลังรบ)`;
    return {
      success: false,
      message: msg,
      nextState: {
        ...state,
        silver: state.silver - fee,
        houseOfLegacy: {
          ...legacy,
          clanMembers: legacy.clanMembers.map((m) => (m.id === member.id ? updatedFail : m)),
        },
      },
    };
  }

  const awardedRank: LegacyMilitaryRankId =
    nextTier === 1 ? 'yihui' : nextTier === 2 ? 'guide' : 'cavalry_general';
  const curRankMeta = getMilitaryRankMeta(member.militaryRank);
  const newRankMeta = getMilitaryRankMeta(awardedRank);
  const finalRank = newRankMeta.order > curRankMeta.order ? awardedRank : member.militaryRank;
  const meritAdd = nextTier === 1 ? 25 : nextTier === 2 ? 45 : 80;
  const finalMerit = member.militaryMerit + meritAdd;
  const promotedRank = computeMilitaryRankFromMerit(finalRank, finalMerit);
  const promotedMeta = getMilitaryRankMeta(promotedRank);

  const tierLabel =
    nextTier === 1 ? 'อู่ซิ่วไฉ (สอบบู๊ท้องถิ่น)' : nextTier === 2 ? 'อู่จวี่เหริน (สอบบู๊เมืองหลวง)' : 'อู่จิ้นซื่อ · จ้วงหยวนบู๊';

  const updatedPass: LegacyClanMember = {
    ...member,
    careerTrack: 'military',
    militaryExamTier: nextTier,
    militaryRank: promotedRank,
    militaryMerit: finalMerit,
    might: clamp(member.might + 5, 10, 100),
  };

  const msg = `${member.name} สอบบู๊ผ่านระดับ "${tierLabel}"! ได้รับตำแหน่ง ${promotedMeta.name} (คุมทัพได้สูงสุด ${promotedMeta.troopCap.toLocaleString('th-TH')} นาย)`;
  return {
    success: true,
    message: msg,
    nextState: {
      ...state,
      silver: state.silver - fee,
      fame: state.fame + nextTier * 25,
      logs: appendGameLog(
        state.logs,
        state.ageYears,
        state.ageMonths,
        `${member.name} สอบบู๊ผ่าน ${tierLabel}`,
        msg,
        nextTier === 3 ? 'legendary' : 'rare',
        'การสอบบู๊',
        [promotedMeta.name, `คุมทัพ ${promotedMeta.troopCap.toLocaleString('th-TH')} นาย`]
      ),
      houseOfLegacy: {
        ...legacy,
        courtClout: clamp(legacy.courtClout + nextTier * 5, 0, 100),
        clanMembers: legacy.clanMembers.map((m) => (m.id === member.id ? updatedPass : m)),
        campaignLogs: appendCampaignLog(
          legacy.campaignLogs,
          state.ageYears,
          state.ageMonths,
          `สอบบู๊ผ่าน: ${member.name}`,
          msg,
          'victory'
        ),
      },
    },
  };
}

export function dispatchClanToRebellion(
  state: GameState,
  params: {
    provinceId: LegacyProvinceId;
    clanMemberId: string;
    side: 'suppress' | 'aid_rebel';
    claimFief?: boolean;
  },
  rng: () => number = Math.random
): LegacyActionResult {
  const legacy = ensureHouseOfLegacyState(state);
  const prov = legacy.provinces.find((p) => p.id === params.provinceId);
  const def = getLegacyProvinceDef(params.provinceId);
  const member = legacy.clanMembers.find((m) => m.id === params.clanMemberId);

  if (!prov || !member) {
    return { nextState: state, success: false, message: 'ไม่พบมณฑลหรือสมาชิกตระกูลที่เลือก' };
  }
  if (prov.faction !== 'rebel') {
    return { nextState: state, success: false, message: `${def.name} ไม่ได้อยู่ใต้การยึดครองของกบฏในขณะนี้` };
  }

  // Branch A: Secretly aid rebels
  if (params.side === 'aid_rebel') {
    const silverCost = 90;
    const grainCost = 60;
    if (state.silver < silverCost) {
      return { nextState: state, success: false, message: `ต้องใช้เงินสนับสนุนลับอย่างน้อย ${silverCost} ตำลึง` };
    }
    const usedGrain = Math.min(legacy.grain, grainCost);
    const allianceGain = usedGrain >= grainCost ? 22 : 14;
    const nextAlliance = clamp(legacy.rebelAlliance + allianceGain, 0, 100);
    const nextProvinces = legacy.provinces.map((p) =>
      p.id === prov.id
        ? {
            ...p,
            garrison: clamp(p.garrison + 2800, 5000, 65000),
            unrest: clamp(p.unrest + 12, 0, 100),
          }
        : p
    );
    const msg = `ลอบส่ง ${member.name} พร้อมเงิน ${silverCost} ตำลึงและเสบียงไปหนุนกบฏ ณ ${def.name} (+${allianceGain} พันธมิตรกบฏ → ${nextAlliance}/100, กองทัพกบฏแกร่งขึ้น +2,800 นาย)`;
    return {
      success: true,
      message: msg,
      nextState: {
        ...state,
        silver: state.silver - silverCost,
        karma: state.karma - 8,
        logs: appendGameLog(
          state.logs,
          state.ageYears,
          state.ageMonths,
          `ลอบหนุนทัพกบฏ ณ ${def.name}`,
          msg,
          'uncommon',
          'ศึกกบฏ',
          [`+${allianceGain} พันธมิตรกบฏ`, `-${silverCost} ตำลึง`]
        ),
        houseOfLegacy: {
          ...legacy,
          grain: Math.max(0, legacy.grain - usedGrain),
          rebelAlliance: nextAlliance,
          provinces: nextProvinces,
          campaignLogs: appendCampaignLog(
            legacy.campaignLogs,
            state.ageYears,
            state.ageMonths,
            `แอบช่วยกบฏ ณ ${def.name}`,
            msg,
            'rebel'
          ),
        },
      },
    };
  }

  // Branch B: Send clan member to help Imperial Court suppress rebels
  const supplyCost = Math.round(90 + prov.garrison / 180);
  if (state.silver < supplyCost) {
    return { nextState: state, success: false, message: `ต้องใช้เสบียงทัพ ${supplyCost} ตำลึงในการส่ง ${member.name} ออกศึกปราบกบฏ` };
  }

  const rankMeta = getMilitaryRankMeta(member.militaryRank);
  const ownedFiefTroops = getClanFiefs(legacy).reduce((s, p) => s + Math.round(p.garrison * 0.35), 0);
  const imperialSupportTroops = 9500 + rankMeta.troopCap * 0.22;
  const milBranchBonus = state.officialBranch === 'military' ? 1.1 : 1.0;
  const commanderPower = Math.round(
    (imperialSupportTroops + ownedFiefTroops + member.might * 145 + member.wisdom * 55) * milBranchBonus
  );
  const rebelPower = prov.garrison * (0.75 + prov.training / 220);
  const winChance = clamp(Math.round(52 + ((commanderPower - rebelPower) / Math.max(4000, rebelPower)) * 42), 30, 96);
  const won = rng() * 100 <= winChance;

  if (!won) {
    const woundedMember: LegacyClanMember = {
      ...member,
      militaryMerit: member.militaryMerit + 12,
      might: clamp(member.might + 2, 10, 100),
      careerTrack: member.careerTrack === 'none' ? 'military' : member.careerTrack,
    };
    const nextProvinces = legacy.provinces.map((p) =>
      p.id === prov.id
        ? { ...p, garrison: Math.max(5000, Math.round(p.garrison * 0.82)) }
        : p
    );
    const msg = `${member.name} นำทัพปะทะกบฏ ณ ${def.name} แต่ถูกซุ่มโจมตีต้องถอยตั้งหลัก (ตัดกำลังกบฏลง 18%, +12 ผลงานทหาร, +2 พลังรบ)`;
    return {
      success: false,
      message: msg,
      nextState: {
        ...state,
        silver: state.silver - supplyCost,
        houseOfLegacy: {
          ...legacy,
          provinces: nextProvinces,
          clanMembers: legacy.clanMembers.map((m) => (m.id === member.id ? woundedMember : m)),
          campaignLogs: appendCampaignLog(
            legacy.campaignLogs,
            state.ageYears,
            state.ageMonths,
            `ศึกปราบกบฏ ณ ${def.name} ยังไม่เด็ดขาด`,
            msg,
            'rebel'
          ),
        },
      },
    };
  }

  // Victory over rebels!
  const meritGain = 65;
  const nextMerit = member.militaryMerit + meritGain;
  // First victory always enters Military Track at Yihui Officer if currently none
  const baseRank: LegacyMilitaryRankId = member.militaryRank === 'none' ? 'yihui' : member.militaryRank;
  const promotedRank = computeMilitaryRankFromMerit(baseRank, nextMerit);
  const promotedRankMeta = getMilitaryRankMeta(promotedRank);

  const currentFiefs = getClanFiefs(legacy);
  const canClaimAsFief =
    Boolean(params.claimFief) &&
    currentFiefs.length < MAX_CLAN_FIEFS &&
    (promotedRankMeta.canClaimFief || (state.officialRank > 0 && state.officialRank <= 4));

  const nextReclaimed = member.provincesReclaimed + 1;
  // Allow existing nobles (e.g. Marquis at 3/3 fiefs) to continue advancing up to Duke on 5 reclaimed rebellions
  const nextNobleTitle =
    canClaimAsFief || member.nobleTitle !== 'none'
      ? computeNobleTitleFromReclaimed(
          member.nobleTitle === 'none' ? 'earl' : member.nobleTitle,
          nextReclaimed
        )
      : member.nobleTitle;
  const nobleMeta = getNobleTitleMeta(nextNobleTitle);

  const updatedMember: LegacyClanMember = {
    ...member,
    careerTrack: 'military',
    militaryRank: promotedRank,
    militaryMerit: nextMerit,
    might: clamp(member.might + 4, 10, 100),
    provincesReclaimed: nextReclaimed,
    nobleTitle: nextNobleTitle,
    assignedFiefId: canClaimAsFief ? prov.id : member.assignedFiefId,
    status: canClaimAsFief ? 'governing' : member.status,
  };

  const nextProvinces = legacy.provinces.map((p) =>
    p.id === prov.id
      ? {
          ...p,
          faction: (canClaimAsFief ? 'clan' : 'imperial') as LegacyProvinceState['faction'],
          garrison: canClaimAsFief ? 4500 : 12000,
          training: canClaimAsFief ? 55 : 60,
          unrest: 18,
          rebelName: undefined,
          governorMemberId: canClaimAsFief ? member.id : null,
          isRebellionFlashpoint: false,
        }
      : p
  );

  const silverReward = canClaimAsFief ? 140 : 260;
  const cloutGain = canClaimAsFief ? 10 : 14;
  const resolvedCrisis =
    legacy.activeCrisis && legacy.activeCrisis.provinceId === prov.id
      ? { ...legacy.activeCrisis, resolved: true }
      : legacy.activeCrisis;

  const msg = canClaimAsFief
    ? `ชัยชนะยิ่งใหญ่! ${member.name} ปราบกบฏยึด "${def.name}" และขอรับเป็นเมืองศักดินาของตระกูลได้สำเร็จ! เลื่อนยศเป็น ${promotedRankMeta.name} · บรรดาศักดิ์ ${nobleMeta.name}! (+${silverReward} ตำลึง)`
    : `ชัยชนะเด็ดขาด! ${member.name} ปราบกบฏคืน "${def.name}" สู่ราชสำนัก! ได้รับยศ ${promotedRankMeta.name} (คุมทัพ ${promotedRankMeta.troopCap.toLocaleString('th-TH')} นาย) +${silverReward} ตำลึง +${cloutGain} อิทธิพลราชสำนัก`;

  return {
    success: true,
    message: msg,
    nextState: {
      ...state,
      silver: state.silver - supplyCost + silverReward,
      fame: state.fame + 75,
      officialMerit: (state.officialMerit ?? 0) + 45,
      imperialFavor: clamp((state.imperialFavor ?? 50) + 10, 0, 100),
      logs: appendGameLog(
        state.logs,
        state.ageYears,
        state.ageMonths,
        canClaimAsFief ? `รับเมืองศักดินา: ${def.name}` : `ปราบกบฏสำเร็จ ณ ${def.name}`,
        msg,
        canClaimAsFief ? 'legendary' : 'rare',
        'ศึกกบฏและศักดินา',
        [
          promotedRankMeta.name,
          ...(canClaimAsFief ? [nobleMeta.name, `ครอง ${def.name}`] : [`+${cloutGain} อิทธิพลราชสำนัก`]),
        ]
      ),
      houseOfLegacy: {
        ...legacy,
        courtClout: clamp(legacy.courtClout + cloutGain, 0, 100),
        provinces: nextProvinces,
        clanMembers: legacy.clanMembers.map((m) => (m.id === member.id ? updatedMember : m)),
        activeCrisis: resolvedCrisis,
        campaignLogs: appendCampaignLog(
          legacy.campaignLogs,
          state.ageYears,
          state.ageMonths,
          canClaimAsFief ? `ยึดครองเมืองศักดินา ${def.name}` : `ปราบกบฏ ณ ${def.name} สำเร็จ`,
          msg,
          canClaimAsFief ? 'fief' : 'victory'
        ),
      },
    },
  };
}

export function emperorManageRebellion(
  state: GameState,
  params: { provinceId: LegacyProvinceId; action: 'suppress' | 'pacify_recruit' }
): LegacyActionResult {
  const royal = state.royalSuccession;
  if (!royal?.isRoyal || (royal.royalRole !== 'emperor' && royal.royalRole !== 'empress')) {
    return { nextState: state, success: false, message: 'คำสั่งนี้ใช้ได้เฉพาะองค์จักรพรรดิ / จักรพรรดินีเท่านั้น' };
  }
  const legacy = ensureHouseOfLegacyState(state);
  const prov = legacy.provinces.find((p) => p.id === params.provinceId);
  const def = getLegacyProvinceDef(params.provinceId);
  if (!prov || prov.faction !== 'rebel') {
    return { nextState: state, success: false, message: `${def.name} สงบเรียบร้อยแล้ว ไม่จำเป็นต้องยกทัพหลวงปราบ` };
  }

  const treasury = royal.treasurySilver ?? 800;
  const cost = params.action === 'suppress' ? 280 : 360;
  if (treasury < cost) {
    return {
      nextState: state,
      success: false,
      message: `พระคลังหลวงมีไม่พอ (ต้องการ ${cost} ตำลึง ปัจจุบัน ${treasury} ตำลึง)`,
    };
  }

  const recruitedGarrison = params.action === 'pacify_recruit' ? Math.round(prov.garrison * 0.75) + 8000 : 14000;
  const nextProvinces = legacy.provinces.map((p) =>
    p.id === prov.id
      ? {
          ...p,
          faction: 'imperial' as const,
          garrison: recruitedGarrison,
          unrest: params.action === 'pacify_recruit' ? 14 : 22,
          rebelName: undefined,
          isRebellionFlashpoint: false,
        }
      : p
  );
  const resolvedCrisis =
    legacy.activeCrisis && legacy.activeCrisis.provinceId === prov.id
      ? { ...legacy.activeCrisis, resolved: true }
      : legacy.activeCrisis;

  const msg =
    params.action === 'pacify_recruit'
      ? `ออกราชโองการนิรโทษกรรมและเกณฑ์ทัพกบฏแห่ง${def.name} เข้าเป็นทหารหลวง (${recruitedGarrison.toLocaleString('th-TH')} นาย) เสถียรภาพ +8 · อาณัติสวรรค์ +6`
      : `ส่งทัพหลวงและองครักษ์เกราะทองบดขยี้กบฏ ณ ${def.name} ราบคาบ! คืนเส้นทางภาษีสู่ราชสำนัก (แสนยานุภาพ +6 · อาณัติสวรรค์ +5)`;

  return {
    success: true,
    message: msg,
    nextState: {
      ...state,
      fame: state.fame + 90,
      royalSuccession: {
        ...royal,
        treasurySilver: treasury - cost,
        nationalStability: clamp((royal.nationalStability ?? 70) + (params.action === 'pacify_recruit' ? 8 : 5), 0, 100),
        militaryPower: clamp((royal.militaryPower ?? 70) + (params.action === 'suppress' ? 6 : 4), 0, 100),
        mandateOfHeaven: clamp((royal.mandateOfHeaven ?? 75) + (params.action === 'pacify_recruit' ? 6 : 5), 0, 100),
      },
      logs: appendGameLog(
        state.logs,
        state.ageYears,
        state.ageMonths,
        `ราชโองการปราบกบฏ ณ ${def.name}`,
        msg,
        'rare',
        'ราชวงศ์',
        [`-${cost} พระคลัง`, `คืน ${def.name} สู่ราชสำนัก`]
      ),
      houseOfLegacy: {
        ...legacy,
        provinces: nextProvinces,
        activeCrisis: resolvedCrisis,
        campaignLogs: appendCampaignLog(
          legacy.campaignLogs,
          state.ageYears,
          state.ageMonths,
          `ปราบกบฏคืน ${def.name}`,
          msg,
          'imperial'
        ),
      },
    },
  };
}

export function manageFiefBuilding(
  state: GameState,
  provinceId: LegacyProvinceId,
  buildingKey: FiefBuildingKey
): LegacyActionResult {
  const legacy = ensureHouseOfLegacyState(state);
  const prov = legacy.provinces.find((p) => p.id === provinceId);
  const def = getLegacyProvinceDef(provinceId);
  const bDef = FIEF_BUILDING_DEFS.find((b) => b.key === buildingKey);

  if (!prov || prov.faction !== 'clan' || !bDef) {
    return { nextState: state, success: false, message: 'ต้องเป็นเมืองศักดินาในความปกครองของตระกูลจึงพัฒนาสิ่งก่อสร้างได้' };
  }
  const curLv = prov.buildings[buildingKey];
  if (curLv >= bDef.maxLevel) {
    return { nextState: state, success: false, message: `${bDef.name} ใน${def.name} อยู่ที่ระดับสูงสุด (${bDef.maxLevel}) แล้ว` };
  }
  const cost = Math.round(bDef.baseSilverCost * (1 + (curLv - 1) * 0.85));
  if (state.silver < cost) {
    return { nextState: state, success: false, message: `ต้องใช้เงิน ${cost} ตำลึงเพื่อยกระดับ ${bDef.name}` };
  }

  const nextLv = curLv + 1;
  const nextProvinces = legacy.provinces.map((p) =>
    p.id === provinceId
      ? {
          ...p,
          prosperity: clamp(p.prosperity + 6, 0, 100),
          buildings: { ...p.buildings, [buildingKey]: nextLv },
        }
      : p
  );

  const msg = `ยกระดับ "${bDef.name}" ใน${def.name} เป็นระดับ ${nextLv} สำเร็จ (-${cost} ตำลึง)`;
  return {
    success: true,
    message: msg,
    nextState: {
      ...state,
      silver: state.silver - cost,
      houseOfLegacy: {
        ...legacy,
        provinces: nextProvinces,
        campaignLogs: appendCampaignLog(
          legacy.campaignLogs,
          state.ageYears,
          state.ageMonths,
          `พัฒนาเมืองศักดินา ${def.name}`,
          msg,
          'fief'
        ),
      },
    },
  };
}

export function getFiefTroopCap(legacy: HouseOfLegacyState, prov: LegacyProvinceState): number {
  const highestRankCap = legacy.clanMembers.reduce(
    (max, m) => Math.max(max, getMilitaryRankMeta(m.militaryRank).troopCap),
    4000
  );
  return Math.min(highestRankCap + prov.buildings.barracks * 6000, 120000);
}

export function conscriptFiefArmy(
  state: GameState,
  provinceId: LegacyProvinceId,
  troopsToAdd = 2500
): LegacyActionResult {
  const legacy = ensureHouseOfLegacyState(state);
  const prov = legacy.provinces.find((p) => p.id === provinceId);
  const def = getLegacyProvinceDef(provinceId);
  if (!prov || prov.faction !== 'clan') {
    return { nextState: state, success: false, message: 'ต้องเกณฑ์ทหารในเมืองศักดินาของตระกูลเท่านั้น' };
  }
  const cap = getFiefTroopCap(legacy, prov);
  if (prov.garrison >= cap) {
    return {
      nextState: state,
      success: false,
      message: `กำลังพลใน${def.name} เต็มเพดานแล้ว (${cap.toLocaleString('th-TH')} นาย) อัปเกรดค่ายฝึกหรือเลื่อนยศทหารเพื่อเพิ่มเพดาน`,
    };
  }
  const actualAdd = Math.min(troopsToAdd, cap - prov.garrison);
  const silverCost = Math.max(40, Math.round((actualAdd / 2500) * 110));
  const grainCost = Math.max(30, Math.round((actualAdd / 2500) * 80));

  if (state.silver < silverCost) {
    return { nextState: state, success: false, message: `ต้องใช้เงิน ${silverCost} ตำลึงสำหรับเกณฑ์ทหาร ${actualAdd.toLocaleString('th-TH')} นาย` };
  }
  if (legacy.grain < grainCost) {
    return { nextState: state, success: false, message: `เสบียงตระกูลไม่พอ (ต้องการ ${grainCost} หน่วย ปัจจุบัน ${legacy.grain} หน่วย)` };
  }

  const nextProvinces = legacy.provinces.map((p) =>
    p.id === provinceId ? { ...p, garrison: p.garrison + actualAdd } : p
  );

  const msg = `เกณฑ์ทหารใหม่เข้าสู่${def.name} +${actualAdd.toLocaleString('th-TH')} นาย (รวม ${(prov.garrison + actualAdd).toLocaleString('th-TH')} นาย)`;
  return {
    success: true,
    message: msg,
    nextState: {
      ...state,
      silver: state.silver - silverCost,
      houseOfLegacy: {
        ...legacy,
        grain: legacy.grain - grainCost,
        provinces: nextProvinces,
        campaignLogs: appendCampaignLog(
          legacy.campaignLogs,
          state.ageYears,
          state.ageMonths,
          `เกณฑ์ทัพ ณ ${def.name}`,
          msg,
          'fief'
        ),
      },
    },
  };
}

export function drillClanArmy(
  state: GameState,
  provinceId: LegacyProvinceId
): LegacyActionResult {
  const legacy = ensureHouseOfLegacyState(state);
  const prov = legacy.provinces.find((p) => p.id === provinceId);
  const def = getLegacyProvinceDef(provinceId);
  if (!prov || prov.faction !== 'clan') {
    return { nextState: state, success: false, message: 'ต้องฝึกกองทัพในเมืองศักดินาของตระกูล' };
  }
  if (prov.training >= 100) {
    return { nextState: state, success: false, message: `กองทัพใน${def.name} มีระเบียบวินัยเต็ม 100 แล้ว` };
  }
  const cost = 75;
  if (state.silver < cost) {
    return { nextState: state, success: false, message: `ต้องใช้เงิน ${cost} ตำลึงในการฝึกซ้อมและตีอาวุธ` };
  }

  const nextTraining = clamp(prov.training + 12 + prov.buildings.barracks * 2, 0, 100);
  const nextProvinces = legacy.provinces.map((p) =>
    p.id === provinceId ? { ...p, training: nextTraining } : p
  );
  const msg = `ฝึกซ้อมและจัดหาอาวุธให้กองทัพ${def.name} ความพร้อมรบเพิ่มเป็น ${nextTraining}/100`;
  return {
    success: true,
    message: msg,
    nextState: {
      ...state,
      silver: state.silver - cost,
      houseOfLegacy: {
        ...legacy,
        provinces: nextProvinces,
      },
    },
  };
}

export function installGoldenGuardCommander(
  state: GameState,
  params: { seatId: RoyalGuardSeatId; clanMemberId: string }
): LegacyActionResult {
  const legacy = ensureHouseOfLegacyState(state);
  const seatDef = getRoyalGuardSeatDef(params.seatId);
  const seatState = legacy.royalGuardSeats.find((s) => s.seatId === params.seatId);
  const member = legacy.clanMembers.find((m) => m.id === params.clanMemberId);

  if (!seatState || !member) {
    return { nextState: state, success: false, message: 'ไม่พบตำแหน่งแม่ทัพชุดทองหรือสมาชิกตระกูลที่เลือก' };
  }
  if (seatState.controlledByClan) {
    return { nextState: state, success: false, message: `ตำแหน่ง "${seatDef.name}" อยู่ใต้การควบคุมของตระกูลท่านแล้ว` };
  }
  if (member.assignedGuardSeatId) {
    return { nextState: state, success: false, message: `${member.name} ดำรงตำแหน่งแม่ทัพชุดทองอยู่แล้ว โปรดเลือกสมาชิกคนอื่นในตระกูล` };
  }

  // Discount cost/clout if player is senior official (Rank <= 3 / War Ministry) or Duke/Marquis
  const isWarMinisterOrSenior = state.officialRank > 0 && state.officialRank <= 3;
  const effectiveCloutReq = isWarMinisterOrSenior
    ? Math.max(10, seatDef.cloutRequired - 18)
    : seatDef.cloutRequired;
  const effectiveSilverCost = isWarMinisterOrSenior
    ? Math.round(seatDef.silverCost * 0.72)
    : seatDef.silverCost;

  if (legacy.courtClout < effectiveCloutReq) {
    return {
      nextState: state,
      success: false,
      message: `อิทธิพลราชสำนักไม่พอแต่งตั้ง "${seatDef.name}" (ต้องการ ${effectiveCloutReq} ปัจจุบัน ${legacy.courtClout})`,
    };
  }
  if (state.silver < effectiveSilverCost) {
    return {
      nextState: state,
      success: false,
      message: `ต้องใช้เงินเดินเส้นสายในกรมกลาโหม ${effectiveSilverCost} ตำลึง`,
    };
  }

  const nextSeats = legacy.royalGuardSeats.map((s) =>
    s.seatId === params.seatId
      ? {
          ...s,
          holderName: member.name,
          controlledByClan: true,
          clanMemberId: member.id,
        }
      : s
  );
  const nextMembers = legacy.clanMembers.map((m) =>
    m.id === member.id
      ? {
          ...m,
          assignedGuardSeatId: params.seatId,
          status: 'guard_duty' as const,
          careerTrack: 'military' as const,
          militaryRank:
            getMilitaryRankMeta(m.militaryRank).order < 3 ? ('cavalry_general' as const) : m.militaryRank,
        }
      : m
  );

  const controlledCount = nextSeats.filter((s) => s.controlledByClan).length;
  const msg = `ส่ง ${member.name} ขึ้นดำรงตำแหน่งแม่ทัพชุดทอง "${seatDef.name}" สำเร็จ! (ควบคุมแล้ว ${controlledCount}/12 กอง · ต้องการ ${GOLDEN_GUARD_COUP_THRESHOLD}/12 เพื่อยึดอำนาจในราชสำนัก)`;

  return {
    success: true,
    message: msg,
    nextState: {
      ...state,
      silver: state.silver - effectiveSilverCost,
      fame: state.fame + 40,
      logs: appendGameLog(
        state.logs,
        state.ageYears,
        state.ageMonths,
        `ยึดตำแหน่งแม่ทัพชุดทอง: ${seatDef.name}`,
        msg,
        controlledCount >= GOLDEN_GUARD_COUP_THRESHOLD ? 'legendary' : 'rare',
        'ราชสำนักและแม่ทัพชุดทอง',
        [`แม่ทัพชุดทอง ${controlledCount}/12`, `-${effectiveSilverCost} ตำลึง`]
      ),
      houseOfLegacy: {
        ...legacy,
        royalGuardSeats: nextSeats,
        clanMembers: nextMembers,
        campaignLogs: appendCampaignLog(
          legacy.campaignLogs,
          state.ageYears,
          state.ageMonths,
          `ครองตำแหน่งแม่ทัพชุดทอง (${controlledCount}/12)`,
          msg,
          'coup'
        ),
      },
    },
  };
}

export function declareArmedRebellion(state: GameState): LegacyActionResult {
  const legacy = ensureHouseOfLegacyState(state);
  if (legacy.rebellionDeclared) {
    return { nextState: state, success: false, message: 'ตระกูลได้ประกาศยกธงก่อกบฏชิงแผ่นดินไปแล้ว' };
  }
  const fiefs = getClanFiefs(legacy);
  const totalTroops = fiefs.reduce((s, p) => s + p.garrison, 0);

  if (fiefs.length === 0 && legacy.rebelAlliance < 50) {
    return {
      nextState: state,
      success: false,
      message: 'ต้องครองเมืองศักดินาอย่างน้อย 1 เมือง หรือมีค่าพันธมิตรกบฏ ≥ 50 จึงจะยกธงก่อกบฏได้',
    };
  }
  if (fiefs.length > 0 && totalTroops < 4000 && legacy.rebelAlliance < 50) {
    return {
      nextState: state,
      success: false,
      message: `กองทัพส่วนตัวในเมืองศักดินายังน้อยเกินไป (มี ${totalTroops.toLocaleString('th-TH')} นาย ต้องการอย่างน้อย 4,000 นาย หรือพันธมิตรกบฏ ≥ 50)`,
    };
  }

  // If player has rebel alliance >= 50 and no fief yet, a rebel province joins the player's clan!
  let nextProvinces = legacy.provinces;
  let bonusNote = '';
  if (fiefs.length === 0) {
    const rebelTarget = legacy.provinces.find((p) => p.faction === 'rebel');
    if (rebelTarget) {
      const def = getLegacyProvinceDef(rebelTarget.id);
      nextProvinces = legacy.provinces.map((p) =>
        p.id === rebelTarget.id
          ? { ...p, faction: 'clan', garrison: Math.max(p.garrison, 12000), unrest: 15, rebelName: undefined }
          : p
      );
      bonusNote = ` กองกำลังกบฏแห่ง${def.name} ยอมสวามิภักดิ์ยกมณฑลให้เป็นฐานที่มั่นแรกของตระกูล!`;
    }
  } else if (legacy.rebelAlliance >= 60) {
    // Allied rebels send reinforcement troops to the first clan fief
    const firstFiefId = fiefs[0].id;
    nextProvinces = legacy.provinces.map((p) =>
      p.id === firstFiefId ? { ...p, garrison: p.garrison + 6000 } : p
    );
    bonusNote = ' พันธมิตรกบฏส่งกำลังเสริมเข้าร่วมทัพอีก +6,000 นาย!';
  }

  const msg = `ประกาศยกธงก่อกบฏ! "${legacy.clanName}" แยกตัวจากราชสำนักและเริ่มศึกพิชิตมณฑลเพื่อสถาปนาราชวงศ์ใหม่!${bonusNote}`;
  return {
    success: true,
    message: msg,
    nextState: {
      ...state,
      officialRank: 0,
      imperialFavor: 0,
      fame: state.fame + 120,
      logs: appendGameLog(
        state.logs,
        state.ageYears,
        state.ageMonths,
        `ประกาศยกธงก่อกบฏชิงแผ่นดิน!`,
        msg,
        'legendary',
        'ศึกชิงบัลลังก์',
        ['สถานะกบฏชิงบัลลังก์', 'เปิดศึกตีมณฑลและนครหลวง']
      ),
      houseOfLegacy: {
        ...legacy,
        rebellionDeclared: true,
        provinces: nextProvinces,
        campaignLogs: appendCampaignLog(
          legacy.campaignLogs,
          state.ageYears,
          state.ageMonths,
          'ยกธงก่อกบฏชิงแผ่นดิน!',
          msg,
          'rebel'
        ),
      },
    },
  };
}

export function launchConquestCampaign(
  state: GameState,
  params: {
    fromProvinceId: LegacyProvinceId;
    targetProvinceId: LegacyProvinceId;
    clanMemberId: string;
  },
  rng: () => number = Math.random
): LegacyActionResult {
  const legacy = ensureHouseOfLegacyState(state);
  if (!legacy.rebellionDeclared) {
    return {
      nextState: state,
      success: false,
      message: 'ต้องประกาศยกธงก่อกบฏก่อนจึงจะยกทัพส่วนตัวเข้าตียึดมณฑลทั่วแผ่นดินได้',
    };
  }
  const fromProv = legacy.provinces.find((p) => p.id === params.fromProvinceId);
  const targetProv = legacy.provinces.find((p) => p.id === params.targetProvinceId);
  const fromDef = getLegacyProvinceDef(params.fromProvinceId);
  const targetDef = getLegacyProvinceDef(params.targetProvinceId);
  const commander = legacy.clanMembers.find((m) => m.id === params.clanMemberId);

  if (!fromProv || !targetProv || !commander) {
    return { nextState: state, success: false, message: 'ข้อมูลมณฑลหรือแม่ทัพไม่ถูกต้อง' };
  }
  if (fromProv.faction !== 'clan') {
    return { nextState: state, success: false, message: `ต้องยกทัพออกจากมณฑลที่อยู่ใต้การครองของตระกูล (${fromDef.name} ไม่ใช่ของตระกูล)` };
  }
  if (targetProv.faction === 'clan') {
    return { nextState: state, success: false, message: `${targetDef.name} อยู่ใต้การปกครองของตระกูลท่านแล้ว` };
  }
  if (!fromDef.neighbors.includes(targetProv.id)) {
    return { nextState: state, success: false, message: `${targetDef.name} ไม่ได้มีเส้นทางติดกับ ${fromDef.name}` };
  }
  if (fromProv.garrison < 3000) {
    return { nextState: state, success: false, message: `กำลังพลใน${fromDef.name} น้อยกว่า 3,000 นาย ไม่พอเปิดศึกตีเมือง` };
  }

  const grainCost = 90;
  if (legacy.grain < grainCost) {
    return { nextState: state, success: false, message: `เสบียงทัพไม่พอ (ต้องการ ${grainCost} หน่วย ปัจจุบัน ${legacy.grain} หน่วย)` };
  }

  const attackingTroops = Math.round(fromProv.garrison * 0.72);
  const rebelSupport = targetProv.faction === 'imperial' ? legacy.rebelAlliance * 85 : 0;
  const attackScore =
    attackingTroops * (0.85 + fromProv.training / 160 + fromProv.buildings.barracks * 0.08) +
    commander.might * 165 +
    commander.wisdom * 70 +
    rebelSupport;
  const defenseScore =
    targetProv.garrison * (0.85 + targetProv.training / 180 + targetProv.buildings.walls * 0.14);

  const winChance = clamp(Math.round(50 + ((attackScore - defenseScore) / Math.max(4000, defenseScore)) * 55), 18, 95);
  const won = rng() * 100 <= winChance;

  if (!won) {
    const attackerLoss = Math.round(attackingTroops * 0.35);
    const defenderLoss = Math.round(targetProv.garrison * 0.28);
    const nextProvinces = legacy.provinces.map((p) => {
      if (p.id === fromProv.id) return { ...p, garrison: Math.max(1000, p.garrison - attackerLoss) };
      if (p.id === targetProv.id) return { ...p, garrison: Math.max(2500, p.garrison - defenderLoss) };
      return p;
    });
    const msg = `ทัพของ ${commander.name} จาก${fromDef.name} ตี${targetDef.name} ยังไม่แตก (เสียไพร่พล ${attackerLoss.toLocaleString('th-TH')} นาย แต่สังหารทหารป้องกันไป ${defenderLoss.toLocaleString('th-TH')} นาย)`;
    return {
      success: false,
      message: msg,
      nextState: {
        ...state,
        houseOfLegacy: {
          ...legacy,
          grain: legacy.grain - grainCost,
          provinces: nextProvinces,
          campaignLogs: appendCampaignLog(
            legacy.campaignLogs,
            state.ageYears,
            state.ageMonths,
            `ศึกตี${targetDef.name} ถูกตีโต้`,
            msg,
            'rebel'
          ),
        },
      },
    };
  }

  const attackerLoss = Math.round(attackingTroops * 0.2);
  const garrisonPlaced = Math.max(3500, attackingTroops - attackerLoss);
  const leftBehind = Math.max(1500, fromProv.garrison - attackingTroops);

  const nextProvinces = legacy.provinces.map((p) => {
    if (p.id === fromProv.id) return { ...p, garrison: leftBehind };
    if (p.id === targetProv.id) {
      return {
        ...p,
        faction: 'clan' as const,
        garrison: garrisonPlaced,
        training: fromProv.training,
        unrest: 24,
        rebelName: undefined,
        governorMemberId: commander.id,
        isRebellionFlashpoint: false,
      };
    }
    return p;
  });

  const clanControlledNow = nextProvinces.filter((p) => p.faction === 'clan').length;
  const plunderSilver = targetDef.baseTax * 2;
  const msg = `ยึด "${targetDef.name}" สำเร็จ! ${commander.name} นำทัพปักธง${legacy.clanName} เหนือกำแพงเมือง (ยึดครองแล้ว ${clanControlledNow}/9 มณฑล · +${plunderSilver} ตำลึง)`;

  return {
    success: true,
    message: msg,
    nextState: {
      ...state,
      silver: state.silver + plunderSilver,
      fame: state.fame + (targetDef.isCapital ? 220 : 85),
      logs: appendGameLog(
        state.logs,
        state.ageYears,
        state.ageMonths,
        `พิชิต ${targetDef.name}!`,
        msg,
        targetDef.isCapital ? 'legendary' : 'rare',
        'ศึกชิงบัลลังก์',
        [`ครอง ${clanControlledNow}/9 มณฑล`, `+${plunderSilver} ตำลึง`]
      ),
      houseOfLegacy: {
        ...legacy,
        grain: legacy.grain - grainCost,
        provinces: nextProvinces,
        clanMembers: legacy.clanMembers.map((m) =>
          m.id === commander.id
            ? {
                ...m,
                might: clamp(m.might + 3, 10, 100),
                provincesReclaimed: m.provincesReclaimed + 1,
                nobleTitle:
                  m.nobleTitle !== 'none'
                    ? computeNobleTitleFromReclaimed(m.nobleTitle, m.provincesReclaimed + 1)
                    : m.nobleTitle,
              }
            : m
        ),
        campaignLogs: appendCampaignLog(
          legacy.campaignLogs,
          state.ageYears,
          state.ageMonths,
          `พิชิต ${targetDef.name} (${clanControlledNow}/9)`,
          msg,
          'victory'
        ),
      },
    },
  };
}

export function establishDynastyViaHouseOfLegacy(
  state: GameState,
  params: { path: 'conquest' | 'court_coup'; dynastyName: string }
): LegacyActionResult {
  const cleanName = (params.dynastyName || '').trim();
  if (!cleanName) {
    return { nextState: state, success: false, message: 'กรุณาระบุชื่อราชวงศ์ใหม่ก่อนประกาศสถาปนา' };
  }
  const legacy = ensureHouseOfLegacyState(state);
  const readiness = getDualDynastyReadiness(state);

  if (params.path === 'conquest' && !readiness.conquest.ready) {
    return {
      nextState: state,
      success: false,
      message: readiness.conquest.missingReasons[0] || 'ยังไม่ผ่านเงื่อนไขก่อกบฏยึดแผ่นดิน',
    };
  }
  if (params.path === 'court_coup' && !readiness.courtCoup.ready) {
    return {
      nextState: state,
      success: false,
      message: readiness.courtCoup.missingReasons[0] || 'ยังไม่ผ่านเงื่อนไขยึดอำนาจในราชสำนักด้วยแม่ทัพชุดทอง',
    };
  }

  const dynastyName = cleanName.startsWith('ราชวงศ์') ? cleanName : `ราชวงศ์${cleanName}`;
  const gender = state.appearance?.gender || 'male';
  const role: RoyalRole = gender === 'female' ? 'empress' : 'emperor';
  const roleTitle = role === 'empress' ? 'องค์จักรพรรดินีปฐมกษัตริย์' : 'องค์จักรพรรดิปฐมกษัตริย์';
  const viaLabel =
    params.path === 'court_coup'
      ? `รัฐประหารยึดอำนาจในราชสำนักด้วยแม่ทัพชุดทอง ${readiness.courtCoup.seatsControlled}/12 กอง`
      : `ก่อกบฏกรีธาทัพพิชิตแผ่นดินและนครหลวงจิงซือ (${readiness.conquest.controlledCount}/9 มณฑล)`;

  const existingRoyal = state.royalSuccession;
  const newRoyal: RoyalSuccessionState = {
    isRoyal: true,
    royalRole: role,
    fatherName: state.characterName,
    fatherAge: state.ageYears,
    fatherStatus: 'abdicated',
    fatherPower: 650,
    courtSupport: params.path === 'court_coup' ? 92 : 84,
    siblings: [],
    usurpCooldownMonths: 0,
    ascendedYear: state.ageYears,
    generalName: legacy.clanMembers[1]?.name || 'แม่ทัพชุดทองตระกูล',
    generalLoyalty: 95,
    generalPower: 380,
    betrayalCooldownMonths: 12,
    dynastyName,
    eraName: params.path === 'court_coup' ? 'จินเจี่ย' : 'เทียนอู่',
    peerageId: state.cultivationUnlocked && state.realmIndex >= 27 ? 'immortal_sovereign' : 'monarch',
    treasurySilver: Math.max(2200, (existingRoyal?.treasurySilver ?? 0) + 1800),
    nationalStability: params.path === 'court_coup' ? 78 : 70,
    militaryPower: params.path === 'conquest' ? 88 : 80,
    peopleProsperity: 72,
    mandateOfHeaven: 86,
    reignYears: 1,
    tributaryCount: 2,
    crownHeirId: null,
    monthlyActivity: 'imperial_court_review',
    courtLifeEnabled: true,
    commandCooldowns: {},
    intelStacks: 2,
    imperialPetitionsUsedYear: 0,
    imperialPetitionsLastYear: state.ageYears,
    activeImperialPetitionId: null,
    dynastyChronicle: [
      {
        id: `chr_legacy_${Date.now()}`,
        year: state.ageYears,
        title: `สถาปนา${dynastyName}`,
        summary: `ขึ้นครองราชย์เป็น${roleTitle} ผ่านเส้นทาง: ${viaLabel}`,
      },
      ...(existingRoyal?.dynastyChronicle ?? []),
    ].slice(0, 24),
  };

  // All clan provinces become the new Imperial Realm; rebel provinces remain to be pacified by the new Emperor
  const consolidatedProvinces = legacy.provinces.map((p) =>
    p.faction === 'clan'
      ? { ...p, faction: 'imperial' as const, unrest: 14 }
      : p
  );

  const msg = `ประกาศสถาปนา "${dynastyName}" สำเร็จ! ท่านขึ้นครองราชย์เป็น ${roleTitle} ผ่านเส้นทาง "${viaLabel}"!`;

  return {
    success: true,
    message: msg,
    nextState: {
      ...state,
      fame: state.fame + 380,
      officialRank: 0,
      royalSuccession: newRoyal,
      unlockedTitleIds: state.unlockedTitleIds.includes('title_dynasty_founder')
        ? state.unlockedTitleIds
        : [...state.unlockedTitleIds, 'title_dynasty_founder'],
      logs: appendGameLog(
        state.logs,
        state.ageYears,
        state.ageMonths,
        `สถาปนา ${dynastyName}!`,
        msg,
        'legendary',
        'ราชวงศ์',
        [dynastyName, roleTitle, params.path === 'court_coup' ? 'สายแม่ทัพชุดทอง' : 'สายพิชิตแผ่นดิน']
      ),
      houseOfLegacy: {
        ...legacy,
        rebellionDeclared: false,
        dynastyFoundedVia: params.path,
        provinces: consolidatedProvinces,
        royalGuardSeats: legacy.royalGuardSeats.map((s) => ({ ...s, controlledByClan: true })),
        campaignLogs: appendCampaignLog(
          legacy.campaignLogs,
          state.ageYears,
          state.ageMonths,
          `สถาปนา ${dynastyName}!`,
          msg,
          'coup'
        ),
      },
    },
  };
}
