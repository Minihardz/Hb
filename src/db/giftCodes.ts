import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { and, desc, eq, lt, sql } from 'drizzle-orm';
import { db } from './index.ts';
import { giftCodeRedemptions, giftCodes } from './schema.ts';
import {
  InMemoryGiftCodeStore,
  normalizeGiftCode,
  validateGiftCodeCreateInput,
  type GiftCodeCreateInput,
  type GiftCodeRecord,
  type GiftCodeRewards,
} from '../utils/giftCodeUtils.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FALLBACK_STORE_PATH = path.resolve(__dirname, '..', '..', '.runtime-gift-codes.json');

const fallbackStore = new InMemoryGiftCodeStore();
let fallbackHydrated = false;

function ensureFallbackHydrated(): void {
  if (fallbackHydrated) return;
  fallbackHydrated = true;
  try {
    if (fs.existsSync(FALLBACK_STORE_PATH)) {
      const raw = JSON.parse(fs.readFileSync(FALLBACK_STORE_PATH, 'utf8'));
      fallbackStore.importSnapshot(raw);
    }
  } catch {
    // Ignore unreadable fallback cache
  }
}

function persistFallbackStore(): void {
  try {
    fs.writeFileSync(FALLBACK_STORE_PATH, JSON.stringify(fallbackStore.exportSnapshot(), null, 2), 'utf8');
  } catch {
    // Read-only filesystem in some serverless environments — keep in-memory state
  }
}

interface PgErrorDetails {
  code?: string;
  message: string;
  detail?: string;
}

function extractPgErrorDetails(err: unknown): PgErrorDetails {
  let current: unknown = err;
  let pgCode: string | undefined;
  let pgMessage = err instanceof Error ? err.message : String(err);
  let pgDetail: string | undefined;

  for (let depth = 0; depth < 4 && current && typeof current === 'object'; depth += 1) {
    const rec = current as { code?: unknown; message?: unknown; detail?: unknown; cause?: unknown };
    if (typeof rec.code === 'string' && rec.code) {
      pgCode = rec.code;
    }
    if (typeof rec.detail === 'string' && rec.detail) {
      pgDetail = rec.detail;
    }
    if (depth > 0 && typeof rec.message === 'string' && rec.message) {
      pgMessage = rec.message;
    }
    current = rec.cause;
  }

  return { code: pgCode, message: pgMessage, detail: pgDetail };
}

function formatPgLog(details: PgErrorDetails): string {
  const parts = [details.code ? `[${details.code}]` : '', details.message, details.detail ? `(${details.detail})` : ''];
  return parts.filter(Boolean).join(' ');
}

function isDuplicateKeyError(details: PgErrorDetails): boolean {
  if (details.code === '23505') return true;
  const lower = details.message.toLowerCase();
  return lower.includes('duplicate key') || lower.includes('unique constraint');
}

function isMissingTableOrUnavailableError(details: PgErrorDetails): boolean {
  const recoverableCodes = new Set([
    '42P01', // undefined_table
    '42703', // undefined_column
    '42501', // insufficient_privilege
    '3D000', // invalid_catalog_name
    '08000',
    '08003',
    '08006',
    '57P01',
    '57P03',
    'ECONNREFUSED',
    'ENOENT',
    'ETIMEDOUT',
  ]);
  if (details.code && recoverableCodes.has(details.code)) return true;
  const lower = details.message.toLowerCase();
  return (
    lower.includes('does not exist') ||
    lower.includes('permission denied') ||
    lower.includes('econnrefused') ||
    lower.includes('connection terminated') ||
    lower.includes('connect enoent')
  );
}

function hasSqlConfig(): boolean {
  return Boolean(process.env['SQL_HOST'] && process.env['SQL_DB_NAME'] && process.env['SQL_USER']);
}

function rowToRecord(
  row: typeof giftCodes.$inferSelect,
  recentClaimers?: Array<{ uid: string; name: string; redeemedAt: string }>
): GiftCodeRecord {
  return {
    code: row.code,
    title: row.title,
    description: row.description,
    rewards: {
      silver: row.silver,
      spiritStones: row.spiritStones,
      fame: row.fame,
      items: Array.isArray(row.items) ? row.items : [],
    },
    maxClaims: row.maxClaims,
    claimedCount: row.claimedCount,
    active: row.active === 1,
    createdByUid: row.createdByUid,
    createdByName: row.createdByName,
    createdByLevel: row.createdByLevel,
    createdAt: row.createdAt ? row.createdAt.toISOString() : new Date().toISOString(),
    updatedAt: row.updatedAt ? row.updatedAt.toISOString() : new Date().toISOString(),
    recentClaimers,
  };
}

export async function listGiftCodesFromStore(): Promise<GiftCodeRecord[]> {
  if (!hasSqlConfig()) {
    ensureFallbackHydrated();
    return fallbackStore.listCodes();
  }
  try {
    const rows = await db.select().from(giftCodes).orderBy(desc(giftCodes.createdAt)).limit(200);
    const redemptions = await db
      .select()
      .from(giftCodeRedemptions)
      .orderBy(desc(giftCodeRedemptions.redeemedAt))
      .limit(500);

    const claimersByCode = new Map<string, Array<{ uid: string; name: string; redeemedAt: string }>>();
    for (const r of redemptions) {
      const list = claimersByCode.get(r.code) || [];
      if (list.length < 15) {
        list.push({
          uid: r.claimerUid,
          name: r.claimerName,
          redeemedAt: r.redeemedAt ? r.redeemedAt.toISOString() : new Date().toISOString(),
        });
        claimersByCode.set(r.code, list);
      }
    }

    return rows.map((row) => rowToRecord(row, claimersByCode.get(row.code) || []));
  } catch (err) {
    const details = extractPgErrorDetails(err);
    console.warn('listGiftCodesFromStore fallback:', formatPgLog(details));
    ensureFallbackHydrated();
    return fallbackStore.listCodes();
  }
}

export async function createGiftCodeInStore(
  input: GiftCodeCreateInput,
  creator: { uid: string; name: string; adminLevel: number }
): Promise<{ ok: true; record: GiftCodeRecord } | { ok: false; error: string; status: number }> {
  if (creator.adminLevel < 5) {
    return {
      ok: false,
      error: 'ต้องมีสิทธิ์ Admin Level 5 ขึ้นไปจึงจะสร้างโค้ดแจกของได้',
      status: 403,
    };
  }

  const validated = validateGiftCodeCreateInput(input);
  if (!validated.ok) {
    return { ok: false, error: validated.error, status: 400 };
  }

  if (!hasSqlConfig()) {
    ensureFallbackHydrated();
    const res = fallbackStore.createCode(input, creator);
    if (res.ok) persistFallbackStore();
    return res;
  }

  const { code, title, description, maxClaims, rewards } = validated.normalized;
  try {
    const existing = await db
      .select({ code: giftCodes.code })
      .from(giftCodes)
      .where(eq(giftCodes.code, code))
      .limit(1);
    if (existing.length > 0) {
      return { ok: false, error: `รหัสโค้ด "${code}" มีอยู่ในระบบแล้ว กรุณาใช้รหัสอื่น`, status: 409 };
    }

    const now = new Date();
    const inserted = await db
      .insert(giftCodes)
      .values({
        code,
        title,
        description,
        silver: rewards.silver,
        spiritStones: rewards.spiritStones,
        fame: rewards.fame,
        items: rewards.items,
        maxClaims,
        claimedCount: 0,
        active: 1,
        createdByUid: creator.uid,
        createdByName: creator.name,
        createdByLevel: creator.adminLevel,
        createdAt: now,
        updatedAt: now,
      })
      .returning();

    return { ok: true, record: rowToRecord(inserted[0], []) };
  } catch (err: unknown) {
    const details = extractPgErrorDetails(err);
    if (isDuplicateKeyError(details)) {
      return { ok: false, error: `รหัสโค้ด "${code}" มีอยู่ในระบบแล้ว กรุณาใช้รหัสอื่น`, status: 409 };
    }
    if (isMissingTableOrUnavailableError(details)) {
      console.warn('createGiftCodeInStore fallback:', formatPgLog(details));
      ensureFallbackHydrated();
      const res = fallbackStore.createCode(input, creator);
      if (res.ok) persistFallbackStore();
      return res;
    }
    console.error('createGiftCodeInStore SQL error:', formatPgLog(details));
    return {
      ok: false,
      error: 'ไม่สามารถบันทึกโค้ดลงฐานข้อมูลได้ กรุณาลองใหม่อีกครั้ง',
      status: 500,
    };
  }
}

export async function toggleGiftCodeInStore(
  rawCode: string,
  active: boolean
): Promise<{ ok: true; record: GiftCodeRecord } | { ok: false; error: string; status: number }> {
  const code = normalizeGiftCode(rawCode);
  if (!hasSqlConfig()) {
    ensureFallbackHydrated();
    const res = fallbackStore.toggleCode(code, active);
    if (res.ok) persistFallbackStore();
    return res;
  }
  try {
    const updated = await db
      .update(giftCodes)
      .set({ active: active ? 1 : 0, updatedAt: new Date() })
      .where(eq(giftCodes.code, code))
      .returning();
    if (updated.length === 0) {
      return { ok: false, error: 'ไม่พบรหัสโค้ดนี้ในระบบ', status: 404 };
    }
    return { ok: true, record: rowToRecord(updated[0]) };
  } catch (err) {
    const details = extractPgErrorDetails(err);
    if (isMissingTableOrUnavailableError(details)) {
      console.warn('toggleGiftCodeInStore fallback:', formatPgLog(details));
      ensureFallbackHydrated();
      const res = fallbackStore.toggleCode(code, active);
      if (res.ok) persistFallbackStore();
      return res;
    }
    console.error('toggleGiftCodeInStore SQL error:', formatPgLog(details));
    return { ok: false, error: 'ไม่สามารถปรับสถานะโค้ดในฐานข้อมูลได้', status: 500 };
  }
}

export async function deleteGiftCodeInStore(rawCode: string): Promise<{ ok: boolean }> {
  const code = normalizeGiftCode(rawCode);
  if (!hasSqlConfig()) {
    ensureFallbackHydrated();
    const res = fallbackStore.deleteCode(code);
    if (res.ok) persistFallbackStore();
    return res;
  }
  try {
    await db.delete(giftCodeRedemptions).where(eq(giftCodeRedemptions.code, code));
    const deleted = await db.delete(giftCodes).where(eq(giftCodes.code, code)).returning();
    return { ok: deleted.length > 0 };
  } catch (err) {
    const details = extractPgErrorDetails(err);
    console.warn('deleteGiftCodeInStore fallback:', formatPgLog(details));
    ensureFallbackHydrated();
    const res = fallbackStore.deleteCode(code);
    if (res.ok) persistFallbackStore();
    return res;
  }
}

export async function redeemGiftCodeInStore(
  rawCode: string,
  claimer: { uid: string; name: string }
): Promise<
  | { ok: true; code: string; title: string; rewards: GiftCodeRewards; remaining: number }
  | { ok: false; error: string; status: number }
> {
  const code = normalizeGiftCode(rawCode);
  if (!code) {
    return { ok: false, error: 'กรุณากรอกรหัสโค้ดก่อนกดรับของรางวัล', status: 400 };
  }
  if (!hasSqlConfig()) {
    ensureFallbackHydrated();
    const res = fallbackStore.redeemCode(code, claimer);
    if (res.ok) persistFallbackStore();
    return res;
  }

  try {
    return await db.transaction(async (tx) => {
      const found = await tx
        .select()
        .from(giftCodes)
        .where(eq(giftCodes.code, code))
        .limit(1);

      const rec = found[0];
      if (!rec) {
        return {
          ok: false as const,
          error: 'ไม่พบรหัสโค้ดนี้ในระบบ กรุณาตรวจสอบตัวอักษรอีกครั้ง',
          status: 404,
        };
      }
      if (rec.active !== 1) {
        return {
          ok: false as const,
          error: 'รหัสโค้ดนี้ถูกปิดใช้งานชั่วคราวหรือหมดเขตแล้ว',
          status: 400,
        };
      }

      const already = await tx
        .select({ id: giftCodeRedemptions.id })
        .from(giftCodeRedemptions)
        .where(
          and(
            eq(giftCodeRedemptions.code, code),
            eq(giftCodeRedemptions.claimerUid, claimer.uid)
          )
        )
        .limit(1);

      if (already.length > 0) {
        return {
          ok: false as const,
          error: 'บัญชีของท่านได้ใช้โค้ดนี้รับของรางวัลไปแล้ว',
          status: 409,
        };
      }

      // Atomic quota check + increment inside transaction
      const updated = await tx
        .update(giftCodes)
        .set({
          claimedCount: sql`${giftCodes.claimedCount} + 1`,
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(giftCodes.code, code),
            eq(giftCodes.active, 1),
            lt(giftCodes.claimedCount, giftCodes.maxClaims)
          )
        )
        .returning();

      if (updated.length === 0) {
        return {
          ok: false as const,
          error: `โค้ดนี้มีผู้รับครบตามจำนวนที่กำหนดแล้ว (${rec.maxClaims} คน)`,
          status: 409,
        };
      }

      await tx.insert(giftCodeRedemptions).values({
        code,
        claimerUid: claimer.uid,
        claimerName: claimer.name.slice(0, 80) || 'ผู้ฝึกตน',
        redeemedAt: new Date(),
      });

      const nextRow = updated[0];
      return {
        ok: true as const,
        code: nextRow.code,
        title: nextRow.title,
        rewards: {
          silver: nextRow.silver,
          spiritStones: nextRow.spiritStones,
          fame: nextRow.fame,
          items: Array.isArray(nextRow.items) ? nextRow.items : [],
        },
        remaining: Math.max(0, nextRow.maxClaims - nextRow.claimedCount),
      };
    });
  } catch (err: unknown) {
    const details = extractPgErrorDetails(err);
    if (isDuplicateKeyError(details)) {
      return { ok: false, error: 'บัญชีของท่านได้ใช้โค้ดนี้รับของรางวัลไปแล้ว', status: 409 };
    }
    if (isMissingTableOrUnavailableError(details)) {
      console.warn('redeemGiftCodeInStore fallback:', formatPgLog(details));
      ensureFallbackHydrated();
      const res = fallbackStore.redeemCode(code, claimer);
      if (res.ok) persistFallbackStore();
      return res;
    }
    console.error('redeemGiftCodeInStore SQL error:', formatPgLog(details));
    return {
      ok: false,
      error: 'เกิดข้อผิดพลาดในการตรวจสอบโค้ด กรุณาลองใหม่อีกครั้ง',
      status: 500,
    };
  }
}
