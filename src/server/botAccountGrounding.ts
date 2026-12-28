import { CULTIVATION_STAGES, MAX_REALM_INDEX } from '../data/cultivationStages.ts';
import {
  ELEMENT_LABELS,
  ITEMS,
  LIFESTYLES,
  LOCATIONS,
  OFFICIAL_RANKS,
  ORIGINS,
  SECT_DEFINITIONS,
  TALENTS,
  TECHNIQUES,
  TITLES,
} from '../data/lore.ts';
import type { GameState } from '../types/game.ts';

export interface GroundableAccountSnapshot {
  characterName: string;
  cultivationUnlocked: boolean;
  cultivationPath: 'orthodox' | 'demonic';
  realmIndex: number;
  realmName: string;
  officialRank: number;
  titleId: string;
  title: string;
  unlockedTitleIds: string[];
  equippedWeaponId: string | null;
  inventory: Array<{ itemId: string; quantity: number }>;
  techniques: Array<{ id: string; level: number }>;
  silver: number;
  spiritStones: number;
  fame: number;
  health: number;
  maxHealth: number;
  qi: number;
  locationId: string;
  originId?: string;
  isRoyal?: boolean;
  royalRole?: string;
  visualAge?: number;
  voiceDesc?: string;
  liveGameState?: GameState | null;
}

export interface GroundingValidationResult {
  valid: boolean;
  reason?: string;
}

// Systems/terms that DO NOT EXIST anywhere in this game's files
const NON_EXISTENT_GAME_FEATURE_PATTERNS: Array<{ re: RegExp; label: string }> = [
  { re: /(กาชา|gacha|สุ่มตู้|แบนเนอร์|เรทตู้|โรลตู้)/i, label: 'ระบบกาชา/สุ่มตู้ (ไม่มีในเกม)' },
  { re: /(กิลด์วอร์|guild\s*war|สงครามกิลด์|ตีปราสาทกิลด์)/i, label: 'กิลด์วอร์ (ไม่มีในเกม)' },
  { re: /(เรดบอส|บอสโลก|world\s*boss|ลงดันเจี้ยน|ลงดัน|ปาร์ตี้ลงดัน)/i, label: 'เรดบอส/ดันเจี้ยน (ไม่มีในเกม)' },
  { re: /(อารีน่า\s*pvp|แรงค์\s*pvp|จัดอันดับ\s*pvp|ไต่แรงค์)/i, label: 'อารีน่า PvP จัดอันดับ (ไม่มีในเกม)' },
  { re: /(เติมเงิน|เติมเพชร|บัตร\s*vip|แพ็คเติม|สุ่มเพชร|เพชรแดง)/i, label: 'ระบบเติมเงิน/เพชร/VIP (ไม่มีในเกม)' },
  { re: /(สัตว์เลี้ยง|สุ่มสัตว์เลี้ยง|ขี่มังกร|สัตว์ขี่)/i, label: 'ระบบสัตว์เลี้ยง/สัตว์ขี่ (ไม่มีในเกม)' },
  { re: /\b(?:lv|level|เลเวล)\s*[0-9]{2,3}\b/i, label: 'ระบบเลเวลตัวละครแบบ Lv.XX (เกมนี้ใช้ระดับขั้นบำเพ็ญเพียร)' },
];

// Explicit framing where a player is talking about OTHERS, asking a question, or mentioning an alt slot
const OTHER_OR_QUESTION_FRAMING_RE =
  /(อีกตัว|อีกสล็อต|ตัวเก่า|ตัวรอง|คนอื่น|เห็นเขา|ได้ยินว่า|อยากลอง|อยากขึ้น|อยากได้|อยากมี|เมื่อไหร่จะ|มีใคร|ใครเคย|ดีมั้ย|ดีไหม|ยังไง|หาจากไหน|เอาจากไหน|ซื้อที่ไหน|ปลดล็อกยังไง|น่าสน|เป้าหมาย)/;

// Strong first-person ownership / current-state claim patterns
const SELF_POSSESSION_OR_STATE_RE =
  /(ตัวนี้|ผม|ฉัน|เรา|ตอนนี้|เพิ่ง|กำลัง|ใส่อยู่|ถืออยู่|พกอยู่|มีอยู่|เปิดใช้|เพิ่งได้|เพิ่งออก|เพิ่งซื้อ|เพิ่งอัพ|เพิ่งทะลวง|ทะลวงถึง|อยู่ขั้น|ติดด่าน|พึ่งได้|พึ่งทะลวง|โดนทัณฑ์)/;

// Cultivation-only first-person activities forbidden for mortal (cultivationUnlocked === false) accounts
const MORTAL_FORBIDDEN_SELF_CLAIMS_RE =
  /(เพิ่งทะลวง|กำลังทะลวง|ทะลวงขั้น|ทะลวงด่าน|ติดด่าน|กำลังฝึกปราณ|นั่งฝึกปราณ|ปั่นปราณ|ฟาร์มปราณ|โดนทัณฑ์|ทัณฑ์สวรรค์|ทัณฑ์สายฟ้า|ขี่กระบี่|เหาะกระบี่|กินโอสถทะลวง|กำลังเดินสายมาร|เข้าวิถีมารอยู่|เพิ่งเข้าสำนักเซียน|หินปราณหมด|หินปราณเหลือ)/;

// Precompute major realm minimum index lookup
interface MajorRealmRange {
  majorRealm: string;
  minIndex: number;
  aliases: string[];
}

const MAJOR_REALM_RANGES: MajorRealmRange[] = (() => {
  const map = new Map<string, number>();
  for (const stage of CULTIVATION_STAGES) {
    if (!map.has(stage.majorRealm)) {
      map.set(stage.majorRealm, stage.index);
    }
  }
  const extraAliases: Record<string, string[]> = {
    สร้างฐานปราณ: ['สร้างฐาน'],
    หลอมแก่นปราณ: ['หลอมแก่น', 'แก่นทองคำ'],
    วิญญาณแรกกำเนิด: ['ทารกแรกกำเนิด', 'วิญญาณแรกกำเนิด'],
    แปรเปลี่ยนวิญญาณ: ['แปรเปลี่ยนวิญญาณ', 'ขั้นเซียน'],
    นิพพาน: ['นิพพาน'],
    ย่ำสวรรค์: ['ย่ำสวรรค์'],
  };
  const derived = Array.from(map.entries()).map(([majorRealm, minIndex]) => ({
    majorRealm,
    minIndex,
    aliases: Array.from(new Set([majorRealm, ...(extraAliases[majorRealm] || [])])).filter(
      (a) => a.length >= 4
    ),
  }));
  // Ensure colloquial high-realm boasts are always blocked for lower-realm bots
  derived.push(
    {
      majorRealm: 'วิถีเซียนชั้นสูง',
      minIndex: Math.min(MAX_REALM_INDEX, 18),
      aliases: ['นิพพาน', 'มหายาน', 'มหาเซียน', 'เหาะขึ้นสวรรค์', 'ย่ำสวรรค์', 'ข้ามเคราะห์'],
    }
  );
  return derived.sort((a, b) => b.minIndex - a.minIndex);
})();

const ITEM_BY_ID = new Map(ITEMS.map((i) => [i.id, i]));
const TECH_BY_ID = new Map(TECHNIQUES.map((t) => [t.id, t]));
const TITLE_BY_ID = new Map(TITLES.map((t) => [t.id, t]));
const LOCATION_BY_ID = new Map(LOCATIONS.map((l) => [l.id, l]));
const ORIGIN_BY_ID = new Map(ORIGINS.map((o) => [o.id, o]));
const LIFESTYLE_BY_ID = new Map(LIFESTYLES.map((l) => [l.id, l]));
const SECT_BY_ID = new Map(SECT_DEFINITIONS.map((s) => [s.id, s]));
const TALENT_BY_ID = new Map(TALENTS.map((t) => [t.id, t]));

/**
 * Formats an authoritative, verifiable account dossier for Gemini prompts so each bot
 * ONLY talks about items, weapons, techniques, titles, realms, locations, and recent logs
 * that ACTUALLY exist on its real account.
 */
export function formatStrictSpeakerAccountContext(
  acc: GroundableAccountSnapshot,
  idx: number
): string {
  const gs = acc.liveGameState || null;
  const loc = LOCATION_BY_ID.get(acc.locationId as never);
  const locName = loc ? loc.name : 'หมู่บ้านชิงซาน';
  const origin = ORIGIN_BY_ID.get(acc.originId || gs?.originId || 'village_youth');
  const officialMeta =
    acc.officialRank > 0
      ? OFFICIAL_RANKS.find((o) => o.rank === acc.officialRank)
      : undefined;

  const isRoyal = Boolean(acc.isRoyal || gs?.royalSuccession?.isRoyal);
  const royalRole = acc.royalRole || gs?.royalSuccession?.royalRole || '';
  const isHighCourt = isRoyal || (acc.officialRank >= 1 && acc.officialRank <= 3);

  let statusDesc: string;
  if (!acc.cultivationUnlocked) {
    if (isRoyal) {
      statusDesc = `เชื้อพระวงศ์ (${royalRole || 'ราชวงศ์ดาราทอง'}) — ยังไม่ปลุกวิถีเซียน! ห้ามบอกว่าตัวนี้ฝึกปราณ/ทะลวงขั้นเซียนเด็ดขาด`;
    } else if (acc.officialRank >= 1 && acc.officialRank <= 3) {
      statusDesc = `ขุนนางชั้นผู้ใหญ่ขั้น ${acc.officialRank} (${officialMeta?.title || 'ขุนนางผู้ใหญ่'}) — ทำงานราชสำนักและเคลียร์ฎีกาได้ แต่ไม่ใช่ฮ่องเต้ และยังไม่ปลุกวิถีเซียน! ห้ามบอกว่าตัวนี้ฝึกปราณ/ทะลวงขั้นเซียนเด็ดขาด`;
    } else if (acc.officialRank >= 4 && acc.officialRank <= 5) {
      statusDesc = `ขุนนางระดับกลางขั้น ${acc.officialRank} (${officialMeta?.title || 'ขุนนางระดับกลาง'}) — ทำงานในเมืองหลวงได้ แต่ไม่ใช่เชื้อพระวงศ์ ห้ามอ้างว่าเคลียร์ฎีกาของจักรพรรดิหรือเป็นฮ่องเต้ และห้ามบอกว่าฝึกปราณ/ทะลวงขั้นเซียนเด็ดขาด`;
    } else if (acc.officialRank >= 6) {
      statusDesc = `ขุนนางชั้นผู้น้อยระดับท้องถิ่นขั้น ${acc.officialRank} (${officialMeta?.title || 'เสมียนท้องถิ่น'}) — ทำงานเอกสาร/งานท้องถิ่นนอกวังเท่านั้น! ห้ามอ้างว่าอยู่ในพระราชวัง เคลียร์ฎีกาของจักรพรรดิ หรือนั่งท้องพระโรงเด็ดขาด และห้ามบอกว่าฝึกปราณ/ทะลวงขั้นเซียน`;
    } else {
      statusDesc =
        'ชาวบ้านธรรมดา/ปุถุชน (ไม่ใช่ขุนนาง และไม่ใช่เชื้อพระวงศ์) — ห้ามอ้างว่ารับราชการ เคลียร์ฎีกา อยู่ในพระราชวัง และห้ามบอกว่าตัวนี้ฝึกปราณหรือทะลวงขั้นเซียนเด็ดขาด';
    }
  } else {
    const stage = CULTIVATION_STAGES[Math.max(0, Math.min(MAX_REALM_INDEX, acc.realmIndex))];
    const qiReq = stage?.qiRequired ?? 260;
    const pct = Math.min(100, Math.round((acc.qi / Math.max(1, qiReq)) * 100));
    const pathLabel = acc.cultivationPath === 'demonic' ? 'สายวิถีมาร' : 'สายวิถีเซียนธรรมะ';
    const rootText = gs?.spiritRoot?.hasRoot
      ? `รากปราณ ${gs.spiritRoot.elements.map((e) => ELEMENT_LABELS[e]).join('/')} (${gs.spiritRoot.tierLabel})`
      : '';
    const sectText = gs?.sectMembership
      ? `สำนัก: ${SECT_BY_ID.get(gs.sectMembership.sectId)?.name || gs.sectMembership.sectId}`
      : 'ยังไม่มีสำนัก';
    const courtGuardNote = !isHighCourt && acc.officialRank === 0
      ? ', ไม่ใช่ขุนนาง/เชื้อพระวงศ์ ห้ามอ้างว่าเคลียร์ฎีกาหรือว่าราชการในวัง'
      : '';
    statusDesc = `ผู้ฝึกตน "${acc.realmName}" (ขั้น ${acc.realmIndex}, ปราณ ${Math.floor(acc.qi)}/${qiReq} [${pct}%], ${pathLabel}${rootText ? `, ${rootText}` : ''}, ${sectText}${courtGuardNote})`;
  }

  const weaponName = acc.equippedWeaponId
    ? ITEM_BY_ID.get(acc.equippedWeaponId)?.name || 'อาวุธ'
    : 'มือเปล่า';

  const ownedBagList = acc.inventory
    .filter((e) => e.quantity > 0)
    .slice(0, 8)
    .map((e) => {
      const def = ITEM_BY_ID.get(e.itemId);
      return def ? `${def.name} x${e.quantity}` : '';
    })
    .filter(Boolean);

  const ownedTechList = acc.techniques
    .slice(0, 5)
    .map((t) => {
      const def = TECH_BY_ID.get(t.id);
      return def ? `${def.name} (ขั้น ${t.level})` : '';
    })
    .filter(Boolean);

  const ownedTitleNames = acc.unlockedTitleIds
    .slice(0, 6)
    .map((id) => TITLE_BY_ID.get(id)?.name || '')
    .filter(Boolean);

  const talentNames = (gs?.talentIds || [])
    .slice(0, 3)
    .map((id) => TALENT_BY_ID.get(id)?.name || '')
    .filter(Boolean);

  const lifestyleName = gs?.lifestyleId
    ? LIFESTYLE_BY_ID.get(gs.lifestyleId)?.shortName || gs.lifestyleId
    : '';

  const recentLogs = (gs?.logs || [])
    .slice(0, 3)
    .map((l) => `[ปี ${l.year}] ${l.title}: ${l.text.slice(0, 68)}`)
    .filter(Boolean);

  const parts = [
    `${idx}: ชื่อ "${acc.characterName}" (อายุ ${gs?.ageYears ?? acc.visualAge ?? 19} ปี, ชาติกำเนิด: ${origin?.name || 'ชาวบ้าน'})`,
    `   - สถานะจริง: ${statusDesc}`,
    `   - พื้นที่ตอนนี้: ${locName}${lifestyleName ? ` | กิจวัตร: ${lifestyleName}` : ''} | เลือด ${Math.floor(acc.health)}/${Math.floor(acc.maxHealth)} | ตำลึง ${Math.floor(acc.silver)}${acc.cultivationUnlocked ? ` | หินปราณ ${Math.floor(acc.spiritStones)}` : ''}`,
    `   - อาวุธที่สวมจริง: ${weaponName} | ฉายาที่ใส่อยู่: ${acc.title ? `«${acc.title}»` : 'ไม่ได้ใส่'}${ownedTitleNames.length > 0 ? ` (ฉายาที่มีในรหัส: ${ownedTitleNames.join(', ')})` : ''}`,
    `   - ของที่มีจริงในกระเป๋า: ${ownedBagList.length > 0 ? ownedBagList.join(', ') : 'ว่างเปล่า (ห้ามบอกว่ามีไอเทมใดๆ!)'}`,
    `   - เคล็ดวิชาที่เรียนจริง: ${ownedTechList.length > 0 ? ownedTechList.join(', ') : 'ยังไม่มีวิชา (ห้ามบอกว่าฝึกวิชาใดอยู่!)'}`,
  ];
  if (talentNames.length > 0) {
    parts.push(`   - พรสวรรค์ที่มีจริง: ${talentNames.join(', ')}`);
  }
  if (recentLogs.length > 0) {
    parts.push(`   - เหตุการณ์ที่ตัวนี้เพิ่งเล่นเจอจริงๆ ล่าสุด: ${recentLogs.join(' || ')}`);
  }
  if (acc.voiceDesc) {
    parts.push(`   - นิสัยการพิมพ์: ${acc.voiceDesc}`);
  }
  return parts.join('\n');
}

/**
 * Strict programmatic fact-checker run on every generated bot chat line BEFORE broadcast.
 * Ensures:
 *  1) Zero mentions of game features that don't exist in this project
 *  2) Zero lies about the bot's own realm, cultivation unlock status, or demonic path
 *  3) Zero claims of owning/equipping/using items, weapons, techniques, or titles not actually on this bot's account
 */
export function validateUtteranceAgainstAccountAndGame(
  text: string,
  acc: GroundableAccountSnapshot
): GroundingValidationResult {
  const clean = text.trim();
  if (!clean) {
    return { valid: false, reason: 'empty_message' };
  }

  // 1. Block references to systems that do not exist in the game codebase
  for (const rule of NON_EXISTENT_GAME_FEATURE_PATTERNS) {
    if (rule.re.test(clean)) {
      return { valid: false, reason: `non_existent_feature:${rule.label}` };
    }
  }

  const hasOtherOrQuestionFraming = OTHER_OR_QUESTION_FRAMING_RE.test(clean);
  const hasSelfClaim = SELF_POSSESSION_OR_STATE_RE.test(clean);

  // 2. Mortal (non-cultivator) strict guard
  if (!acc.cultivationUnlocked) {
    if (MORTAL_FORBIDDEN_SELF_CLAIMS_RE.test(clean) && !hasOtherOrQuestionFraming) {
      return { valid: false, reason: 'mortal_claimed_cultivation_action' };
    }
    // Check if mortal mentions any cultivation major realm as their own status
    for (const r of MAJOR_REALM_RANGES) {
      if (r.aliases.some((alias) => clean.includes(alias))) {
        if (!hasOtherOrQuestionFraming && (hasSelfClaim || /(เพิ่ง|อยู่|ถึง|ทะลวง|ติด|เกือบ|ผ่าน)/.test(clean))) {
          return { valid: false, reason: `mortal_claimed_realm:${r.majorRealm}` };
        }
      }
    }
  } else {
    // 3. Cultivator realm ceiling guard: never claim a realm higher than actual realmIndex
    for (const r of MAJOR_REALM_RANGES) {
      if (r.minIndex <= acc.realmIndex) continue;
      if (r.aliases.some((alias) => clean.includes(alias))) {
        if (
          !hasOtherOrQuestionFraming &&
          /(เพิ่งทะลวง|ทะลวง.*ล้มเหลว|ทะลวง.*ผ่าน|อยู่ขั้น|ถึงขั้น|ติดด่าน|กำลังจะขึ้น|ตัวนี้.*อยู่|ผม.*อยู่|เรา.*อยู่|โดนทัณฑ์)/.test(
            clean
          )
        ) {
          return {
            valid: false,
            reason: `realm_overclaim:claimed_${r.majorRealm}_at_idx_${acc.realmIndex}`,
          };
        }
      }
    }
  }

  // 4. Demonic path guard: non-demonic bots cannot claim to currently be on demonic path
  if (!acc.cultivationUnlocked || acc.cultivationPath !== 'demonic') {
    if (
      /(ตัวนี้.*สายมาร|ตัวนี้.*วิถีมาร|ผม.*เล่นสายมารอยู่|ผม.*เข้าวิถีมารอยู่|เรา.*สายมารอยู่|ไอมาร.*ตัวนี้)/.test(
        clean
      ) &&
      !/(เคย|อีกตัว|อยากลอง)/.test(clean)
    ) {
      return { valid: false, reason: 'non_demonic_claimed_demonic_path' };
    }
  }

  // 5. Owned Items / Weapons guard
  const ownedItemIds = new Set<string>(
    acc.inventory.filter((e) => e.quantity > 0).map((e) => e.itemId)
  );
  if (acc.equippedWeaponId) ownedItemIds.add(acc.equippedWeaponId);

  const selfItemVerbRe =
    /(มี|ได้|เพิ่งได้|พึ่งได้|ถือ|ใส่|ใช้|กิน|พก|สวม|เก็บไว้|ดรอปได้|ซื้อมา|ติดตัว|อวด|ในกระเป๋า)/;

  if (selfItemVerbRe.test(clean) && !hasOtherOrQuestionFraming) {
    for (const item of ITEMS) {
      if (item.name.length < 4) continue;
      if (clean.includes(item.name) && !ownedItemIds.has(item.id)) {
        return { valid: false, reason: `unowned_item_claim:${item.id}` };
      }
    }
  }

  // 6. Owned Techniques guard
  const ownedTechIds = new Set<string>(acc.techniques.map((t) => t.id));
  const selfTechVerbRe = /(เรียน|ฝึก|อัพ|อัป|ใช้|มี|เพิ่งได้|เปิดได้|ใส่|ติดตัว)/;
  if (selfTechVerbRe.test(clean) && !hasOtherOrQuestionFraming) {
    for (const tech of TECHNIQUES) {
      if (tech.name.length < 4) continue;
      if (clean.includes(tech.name) && !ownedTechIds.has(tech.id)) {
        return { valid: false, reason: `unowned_technique_claim:${tech.id}` };
      }
    }
  }

  // 7. Owned Titles guard
  const ownedTitleIds = new Set<string>(acc.unlockedTitleIds);
  if (acc.titleId) ownedTitleIds.add(acc.titleId);
  const selfTitleVerbRe = /(ใส่ฉายา|ติดฉายา|ได้ฉายา|ปลดล็อกฉายา|มีฉายา|ใช้ฉายา)/;
  if (selfTitleVerbRe.test(clean) && !hasOtherOrQuestionFraming) {
    for (const title of TITLES) {
      if (title.name.length < 4) continue;
      if (clean.includes(title.name) && !ownedTitleIds.has(title.id)) {
        return { valid: false, reason: `unowned_title_claim:${title.id}` };
      }
    }
  }

  // 8. Royal / Imperial Court / Palace / Official Rank grounding guard
  const isRoyal = Boolean(acc.isRoyal || acc.liveGameState?.royalSuccession?.isRoyal);
  const royalRole = (acc.royalRole || acc.liveGameState?.royalSuccession?.royalRole || '').toLowerCase();
  const isMonarch = isRoyal && (royalRole === 'emperor' || royalRole === 'empress');
  const isHighCourt = isRoyal || (acc.officialRank >= 1 && acc.officialRank <= 3);
  const canEnterPalace =
    isRoyal ||
    (acc.officialRank >= 1 && acc.officialRank <= 5) ||
    (acc.cultivationUnlocked && acc.realmIndex >= 15) ||
    acc.locationId === 'imperial_palace' ||
    acc.locationId === 'royal_bedchamber';

  if (!hasOtherOrQuestionFraming) {
    // 8a. Monarch-only claims (Emperor / Empress)
    if (
      !isMonarch &&
      /(เป็นฮ่องเต้|เป็นจักรพรรดิ|ครองบัลลังก์อยู่|ขึ้นครองราชย์แล้ว|ออกราชโองการ|สั่งประหารในวัง)/.test(clean)
    ) {
      return { valid: false, reason: 'non_monarch_claimed_imperial_throne' };
    }

    // 8b. Imperial petition & throne-hall duty claims (strictly Royal or High Court Rank 1–3)
    if (
      !isHighCourt &&
      /(ฎีกา|เคลียร์ฎีกา|ตรวจฎีกา|อ่านฎีกา|ว่าราชการในวัง|ออกว่าราชการ|นั่งท้องพระโรง|เข้าเฝ้าในท้องพระโรง|งานในวังหลวง|อยู่ในวังยาว)/.test(
        clean
      )
    ) {
      return {
        valid: false,
        reason: `non_high_court_claimed_imperial_petitions:rank_${acc.officialRank}`,
      };
    }

    // 8c. Palace presence / touring claims when account cannot even enter imperial palace
    if (
      !canEnterPalace &&
      /(อยู่ในวัง|ในวังหลวง|พระราชวัง|เดินเที่ยวพระราชวัง|เดินเล่นในวัง|อยู่พระราชวัง|ตำหนักหลวง|ตำหนักบรรทม)/.test(
        clean
      ) &&
      (hasSelfClaim || /(อยู่|เดิน|นั่ง|มา|เข้า|เคลียร์|เฝ้า|พัก)/.test(clean))
    ) {
      return {
        valid: false,
        reason: `unauthorized_palace_presence_claim:rank_${acc.officialRank}_loc_${acc.locationId}`,
      };
    }

    // 8d. General official / magistrate duty claims for plain commoners (officialRank === 0 && !isRoyal)
    if (
      acc.officialRank === 0 &&
      !isRoyal &&
      /(รับราชการอยู่|ตัดสินคดี|ทำสำนวนคดี|รับเบี้ยหวัด|งานขุนนางของผม|เป็นขุนนางอยู่|เล่นสายขุนนางอยู่|เคลียร์งานศาลมณฑล)/.test(
        clean
      )
    ) {
      return { valid: false, reason: 'commoner_claimed_official_duty' };
    }
  }

  return { valid: true };
}
