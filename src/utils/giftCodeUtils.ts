import { getItemById } from '../data/lore.ts';
import type { EventLogEntry, GameState, InventoryEntry } from '../types/game.ts';

export interface GiftCodeItemReward {
  itemId: string;
  quantity: number;
}

export interface GiftCodeRewards {
  silver: number;
  spiritStones: number;
  fame: number;
  items: GiftCodeItemReward[];
}

export interface GiftCodeRecord {
  code: string;
  title: string;
  description: string;
  rewards: GiftCodeRewards;
  maxClaims: number;
  claimedCount: number;
  active: boolean;
  createdByUid: string;
  createdByName: string;
  createdByLevel: number;
  createdAt: string;
  updatedAt: string;
  recentClaimers?: Array<{ uid: string; name: string; redeemedAt: string }>;
}

export interface GiftCodeCreateInput {
  code: string;
  title?: string;
  description?: string;
  maxClaims: number;
  silver?: number;
  spiritStones?: number;
  fame?: number;
  items?: GiftCodeItemReward[];
}

const CODE_REGEX = /^[A-Z0-9][A-Z0-9_-]{2,31}$/;
const RANDOM_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function normalizeGiftCode(raw: string): string {
  return String(raw || '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '');
}

export function generateRandomGiftCode(prefix = 'XIAN'): string {
  const cleanPrefix = normalizeGiftCode(prefix).slice(0, 6) || 'XIAN';
  const seg = (len: number) => {
    let out = '';
    for (let i = 0; i < len; i++) {
      out += RANDOM_ALPHABET[Math.floor(Math.random() * RANDOM_ALPHABET.length)];
    }
    return out;
  };
  return `${cleanPrefix}-${seg(4)}-${seg(4)}`;
}

export function validateGiftCodeCreateInput(
  input: GiftCodeCreateInput
):
  | {
      ok: true;
      normalized: {
        code: string;
        title: string;
        description: string;
        maxClaims: number;
        rewards: GiftCodeRewards;
      };
    }
  | { ok: false; error: string } {
  const code = normalizeGiftCode(input.code);
  if (!CODE_REGEX.test(code)) {
    return {
      ok: false,
      error: 'รหัสโค้ดต้องมี 3–32 ตัวอักษร (ใช้เฉพาะ A-Z, 0-9, ขีดกลาง - หรือขีดล่าง _)',
    };
  }

  const maxClaims = Math.floor(Number(input.maxClaims));
  if (!Number.isFinite(maxClaims) || maxClaims < 1 || maxClaims > 100_000) {
    return {
      ok: false,
      error: 'จำนวนผู้เล่นที่รับได้ต้องอยู่ระหว่าง 1 ถึง 100,000 คน',
    };
  }

  const silver = Math.max(0, Math.min(10_000_000, Math.floor(Number(input.silver) || 0)));
  const spiritStones = Math.max(0, Math.min(1_000_000, Math.floor(Number(input.spiritStones) || 0)));
  const fame = Math.max(0, Math.min(100_000, Math.floor(Number(input.fame) || 0)));

  const mergedItems = new Map<string, number>();
  const rawItems = Array.isArray(input.items) ? input.items : [];
  if (rawItems.length > 20) {
    return { ok: false, error: 'สามารถใส่ไอเทมในโค้ดเดียวได้สูงสุด 20 รายการ' };
  }

  for (const row of rawItems) {
    const itemId = typeof row?.itemId === 'string' ? row.itemId.trim() : '';
    const qty = Math.floor(Number(row?.quantity));
    if (!itemId) continue;
    const itemDef = getItemById(itemId);
    if (!itemDef) {
      return { ok: false, error: `ไม่พบไอเทมรหัส "${itemId}" ในคลังของเกม` };
    }
    if (!Number.isFinite(qty) || qty < 1 || qty > 999) {
      return { ok: false, error: `จำนวนของ "${itemDef.name}" ต้องอยู่ระหว่าง 1–999 ชิ้น` };
    }
    mergedItems.set(itemId, Math.min(999, (mergedItems.get(itemId) || 0) + qty));
  }

  const items: GiftCodeItemReward[] = Array.from(mergedItems.entries()).map(([itemId, quantity]) => ({
    itemId,
    quantity,
  }));

  if (silver === 0 && spiritStones === 0 && fame === 0 && items.length === 0) {
    return {
      ok: false,
      error: 'กรุณาระบุของรางวัลอย่างน้อย 1 รายการ (ตำลึง หินวิญญาณ ชื่อเสียง หรือไอเทม)',
    };
  }

  const title = (typeof input.title === 'string' ? input.title.trim() : '').slice(0, 80) || `โค้ดรางวัล ${code}`;
  const description = (typeof input.description === 'string' ? input.description.trim() : '').slice(0, 240);

  return {
    ok: true,
    normalized: {
      code,
      title,
      description,
      maxClaims,
      rewards: { silver, spiritStones, fame, items },
    },
  };
}

export function formatGiftCodeRewardSummary(rewards: GiftCodeRewards): string[] {
  const parts: string[] = [];
  if (rewards.silver > 0) parts.push(`+${rewards.silver.toLocaleString('th-TH')} ตำลึง`);
  if (rewards.spiritStones > 0) parts.push(`+${rewards.spiritStones.toLocaleString('th-TH')} หินวิญญาณ`);
  if (rewards.fame > 0) parts.push(`+${rewards.fame.toLocaleString('th-TH')} ชื่อเสียง`);
  for (const row of rewards.items) {
    const def = getItemById(row.itemId);
    const name = def?.name || row.itemId;
    parts.push(`${name} ×${row.quantity}`);
  }
  return parts;
}

export function applyGiftCodeRewardsToGameState(
  state: GameState,
  rewards: GiftCodeRewards,
  code: string,
  title?: string
): { nextState: GameState; summaryLines: string[] } {
  const nextInventory: InventoryEntry[] = state.inventory.map((e) => ({ ...e }));

  for (const rewardItem of rewards.items) {
    if (!rewardItem.itemId || rewardItem.quantity <= 0) continue;
    const existing = nextInventory.find((e) => e.itemId === rewardItem.itemId);
    if (existing) {
      existing.quantity += rewardItem.quantity;
    } else {
      nextInventory.push({ itemId: rewardItem.itemId, quantity: rewardItem.quantity });
    }
  }

  const summaryLines = formatGiftCodeRewardSummary(rewards);
  const logEntry: EventLogEntry = {
    id: `log_gift_${code}_${Date.now().toString(36)}`,
    year: state.ageYears,
    month: state.ageMonths,
    title: `รับของรางวัลจากโค้ด ${code}`,
    text: `${title ? `${title} · ` : ''}ได้รับ ${summaryLines.join(', ')} เรียบร้อยแล้ว!`,
    rarity: rewards.items.length > 0 || rewards.spiritStones >= 50 ? 'rare' : 'uncommon',
    category: 'โค้ดรางวัล',
    isMajor: true,
    deltaSummary: summaryLines.slice(0, 5),
  };

  return {
    summaryLines,
    nextState: {
      ...state,
      silver: state.silver + Math.max(0, rewards.silver),
      spiritStones: state.spiritStones + Math.max(0, rewards.spiritStones),
      fame: state.fame + Math.max(0, rewards.fame),
      inventory: nextInventory,
      logs: [logEntry, ...state.logs].slice(0, 140),
    },
  };
}

/**
 * Pure in-memory Gift Code Store (used for unit tests & fallback when SQL_HOST is unset)
 */
export class InMemoryGiftCodeStore {
  private codes = new Map<string, GiftCodeRecord>();
  private redemptions = new Map<string, Map<string, { uid: string; name: string; redeemedAt: string }>>();

  exportSnapshot(): {
    codes: GiftCodeRecord[];
    redemptions: Record<string, Array<{ uid: string; name: string; redeemedAt: string }>>;
  } {
    const redemptionsObj: Record<string, Array<{ uid: string; name: string; redeemedAt: string }>> = {};
    for (const [code, claimMap] of this.redemptions.entries()) {
      redemptionsObj[code] = Array.from(claimMap.values());
    }
    return {
      codes: Array.from(this.codes.values()),
      redemptions: redemptionsObj,
    };
  }

  importSnapshot(raw: unknown): void {
    if (!raw || typeof raw !== 'object') return;
    const obj = raw as {
      codes?: unknown;
      redemptions?: Record<string, unknown>;
    };
    if (Array.isArray(obj.codes)) {
      for (const item of obj.codes) {
        if (item && typeof item === 'object' && typeof (item as GiftCodeRecord).code === 'string') {
          const rec = item as GiftCodeRecord;
          this.codes.set(rec.code, rec);
        }
      }
    }
    if (obj.redemptions && typeof obj.redemptions === 'object') {
      for (const [code, list] of Object.entries(obj.redemptions)) {
        if (!Array.isArray(list)) continue;
        const map = new Map<string, { uid: string; name: string; redeemedAt: string }>();
        for (const row of list) {
          if (row && typeof row === 'object' && typeof (row as { uid?: unknown }).uid === 'string') {
            const r = row as { uid: string; name?: string; redeemedAt?: string };
            map.set(r.uid, {
              uid: r.uid,
              name: typeof r.name === 'string' ? r.name : 'ผู้ฝึกตน',
              redeemedAt: typeof r.redeemedAt === 'string' ? r.redeemedAt : new Date().toISOString(),
            });
          }
        }
        this.redemptions.set(code, map);
      }
    }
  }

  listCodes(): GiftCodeRecord[] {
    return Array.from(this.codes.values())
      .map((rec) => {
        const claims = this.redemptions.get(rec.code);
        const recentClaimers = claims
          ? Array.from(claims.values())
              .sort((a, b) => b.redeemedAt.localeCompare(a.redeemedAt))
              .slice(0, 15)
          : [];
        return { ...rec, recentClaimers };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  createCode(
    input: GiftCodeCreateInput,
    creator: { uid: string; name: string; adminLevel: number }
  ): { ok: true; record: GiftCodeRecord } | { ok: false; error: string; status: number } {
    if (creator.adminLevel < 5) {
      return { ok: false, error: 'ต้องมีสิทธิ์ Admin Level 5 ขึ้นไปจึงจะสร้างโค้ดแจกของได้', status: 403 };
    }
    const validated = validateGiftCodeCreateInput(input);
    if (!validated.ok) {
      return { ok: false, error: validated.error, status: 400 };
    }
    const { code, title, description, maxClaims, rewards } = validated.normalized;
    if (this.codes.has(code)) {
      return { ok: false, error: `รหัสโค้ด "${code}" มีอยู่ในระบบแล้ว กรุณาใช้รหัสอื่น`, status: 409 };
    }
    const now = new Date().toISOString();
    const record: GiftCodeRecord = {
      code,
      title,
      description,
      rewards,
      maxClaims,
      claimedCount: 0,
      active: true,
      createdByUid: creator.uid,
      createdByName: creator.name,
      createdByLevel: creator.adminLevel,
      createdAt: now,
      updatedAt: now,
      recentClaimers: [],
    };
    this.codes.set(code, record);
    this.redemptions.set(code, new Map());
    return { ok: true, record };
  }

  toggleCode(
    rawCode: string,
    active: boolean
  ): { ok: true; record: GiftCodeRecord } | { ok: false; error: string; status: number } {
    const code = normalizeGiftCode(rawCode);
    const existing = this.codes.get(code);
    if (!existing) return { ok: false, error: 'ไม่พบรหัสโค้ดนี้ในระบบ', status: 404 };
    const updated: GiftCodeRecord = { ...existing, active, updatedAt: new Date().toISOString() };
    this.codes.set(code, updated);
    return { ok: true, record: updated };
  }

  deleteCode(rawCode: string): { ok: boolean } {
    const code = normalizeGiftCode(rawCode);
    const existed = this.codes.delete(code);
    this.redemptions.delete(code);
    return { ok: existed };
  }

  redeemCode(
    rawCode: string,
    claimer: { uid: string; name: string }
  ):
    | { ok: true; code: string; title: string; rewards: GiftCodeRewards; remaining: number }
    | { ok: false; error: string; status: number } {
    const code = normalizeGiftCode(rawCode);
    if (!code) {
      return { ok: false, error: 'กรุณากรอกรหัสโค้ดก่อนกดรับของรางวัล', status: 400 };
    }
    const rec = this.codes.get(code);
    if (!rec) {
      return { ok: false, error: 'ไม่พบรหัสโค้ดนี้ในระบบ กรุณาตรวจสอบตัวอักษรอีกครั้ง', status: 404 };
    }
    if (!rec.active) {
      return { ok: false, error: 'รหัสโค้ดนี้ถูกปิดใช้งานชั่วคราวหรือหมดเขตแล้ว', status: 400 };
    }
    const claims = this.redemptions.get(code) || new Map();
    if (claims.has(claimer.uid)) {
      return { ok: false, error: 'บัญชีของท่านได้ใช้โค้ดนี้รับของรางวัลไปแล้ว', status: 409 };
    }
    if (rec.claimedCount >= rec.maxClaims) {
      return { ok: false, error: `โค้ดนี้มีผู้รับครบตามจำนวนที่กำหนดแล้ว (${rec.maxClaims} คน)`, status: 409 };
    }

    const now = new Date().toISOString();
    claims.set(claimer.uid, { uid: claimer.uid, name: claimer.name, redeemedAt: now });
    this.redemptions.set(code, claims);
    const nextClaimed = rec.claimedCount + 1;
    this.codes.set(code, { ...rec, claimedCount: nextClaimed, updatedAt: now });

    return {
      ok: true,
      code: rec.code,
      title: rec.title,
      rewards: rec.rewards,
      remaining: Math.max(0, rec.maxClaims - nextClaimed),
    };
  }
}
