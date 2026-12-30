import 'dotenv/config';
import fs from 'fs';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import {
  getFirebaseProjectConfig,
  verifyFirebaseIdToken,
  type VerifiedFirebaseClaims,
} from './src/lib/verifyFirebaseToken.ts';
import { MAX_REALM_INDEX } from './src/data/cultivationStages.ts';
import { CURRENT_GAME_VERSION, UPDATE_CHANGELOG } from './src/data/updateChangelog.ts';
import {
  deleteUserAccount,
  deleteUserSlot,
  getOrCreateUser,
  getUserSlots,
  listUsersWithSlotCounts,
  upsertUserSlot,
} from './src/db/characters.ts';
import { requireAuth, type AuthRequest } from './src/middleware/auth.ts';
import {
  buildSharedBadgeFromItem,
  buildSharedBadgeFromTechnique,
  WorldPresenceManager,
  type PresencePlayerRecord,
} from './src/server/worldPresence.ts';
import {
  StaffActivityTracker,
  type CloudStaffPresenceSnapshot,
  type KnownStaffInput,
  type StaffPresenceSyncPayload,
} from './src/server/staffActivityTracker.ts';
import type { BotQaReport } from './src/types/game.ts';
import {
  installConsoleInterceptor,
  pushServerConsoleEvent,
  serverConsoleBuffer,
} from './src/server/serverConsoleBuffer.ts';
import {
  createGiftCodeInStore,
  deleteGiftCodeInStore,
  listGiftCodesFromStore,
  redeemGiftCodeInStore,
  toggleGiftCodeInStore,
} from './src/db/giftCodes.ts';
import { formatGiftCodeRewardSummary } from './src/utils/giftCodeUtils.ts';

installConsoleInterceptor();
pushServerConsoleEvent(
  'BOOT',
  `กำลังเริ่มต้นเซิร์ฟเวอร์ วิถีเซียนดาราคราม v${CURRENT_GAME_VERSION} (${process.env.NODE_ENV || 'development'})`,
  'info'
);

type ChatChannel = 'world' | 'gathering' | 'rumors';
type AdminLevel = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

interface SharedBadgePayload {
  kind: 'item' | 'technique';
  id: string;
  name: string;
  rarity: 'common' | 'uncommon' | 'rare' | 'legendary';
  summary: string;
}

interface ServerChatMessage {
  id: string;
  channel: ChatChannel;
  playerId: string;
  playerName: string;
  titleId?: string;
  title: string;
  adminLevel: AdminLevel;
  message: string;
  createdAt: string;
  sharedBadge?: SharedBadgePayload;
}

interface PlayerRecord {
  playerId: string;
  characterName: string;
  realmIndex: number;
  realmName: string;
  cultivationUnlocked: boolean;
  cultivationPath: 'orthodox' | 'demonic';
  officialRank: number;
  titleId: string;
  title: string;
  adminLevel: AdminLevel;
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
  appearance?: ServerAppearance;
  lastSeenAt: string;
}

interface ServerAppearance {
  gender?: 'male' | 'female';
  hairFrontId?: string;
  hairBackId?: string;
  headgearId?: string;
  hairColor?: string;
  skinColor?: string;
  faceShape?: string;
  eyeShape?: string;
  eyeColor?: string;
  outfitId?: string;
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

interface ServerPlazaAvatar {
  playerId: string;
  characterName: string;
  realmIndex: number;
  realmName: string;
  cultivationUnlocked: boolean;
  cultivationPath: 'orthodox' | 'demonic';
  officialRank: number;
  titleId: string;
  title: string;
  adminLevel: AdminLevel;
  activeEffectId: string | null;
  equippedWeaponId: string | null;
  outfitIndex?: number;
  appearance?: ServerAppearance;
  royalRole?: string;
  visualAge?: number;
  x: number;
  y: number;
  facing: 'left' | 'right';
  flyingSword: boolean;
  updatedAt: number;
}

interface AuditLogEntry {
  id: string;
  timestamp: string;
  actorId: string;
  actorName: string;
  actorLevel: AdminLevel;
  action: string;
  targetId?: string;
  targetName?: string;
  summary: string;
  details: string;
  isSensitive?: boolean;
}

interface AuthenticatedActor {
  playerId: string;
  email: string;
  adminLevel: AdminLevel;
  rawToken: string;
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';
const MAX_HISTORY = 50;
const BOOTSTRAP_SUPREME_EMAIL = 'tiplive1234@gmail.com';
const DEV_FALLBACK_BUILD_ID = `dev-${CURRENT_GAME_VERSION}`;

let liveVersionOverride: {
  version: string;
  buildId: string;
  title: string;
  summary: string;
  announcedAt: string;
} | null = null;

function getServerVersionPayload() {
  if (liveVersionOverride) {
    return liveVersionOverride;
  }
  const latest = UPDATE_CHANGELOG[0];
  let buildId = IS_PROD ? `prod-${CURRENT_GAME_VERSION}` : DEV_FALLBACK_BUILD_ID;
  if (IS_PROD) {
    try {
      const versionFile = path.resolve(__dirname, 'dist', 'version.json');
      if (fs.existsSync(versionFile)) {
        const parsed = JSON.parse(fs.readFileSync(versionFile, 'utf-8')) as { buildId?: string };
        if (typeof parsed.buildId === 'string' && parsed.buildId.trim()) {
          buildId = parsed.buildId.trim();
        }
      }
    } catch {
      // Fallback to version string
    }
  }
  return {
    version: CURRENT_GAME_VERSION,
    buildId,
    title: latest?.title || `อัปเดตเวอร์ชัน ${CURRENT_GAME_VERSION}`,
    summary: latest?.rows?.[0]?.what || 'ปรับปรุงความสมดุลและระบบเกมใหม่ล่าสุด',
    announcedAt: new Date().toISOString(),
  };
}

const {
  projectId: FIREBASE_PROJECT_ID,
  firestoreDbId: FIRESTORE_DB_ID,
  apiKey: FIREBASE_API_KEY,
} = getFirebaseProjectConfig();

function buildFirestoreAuthHeaders(
  idToken: string,
  includeJsonContentType = false
): Record<string, string> {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${idToken}`,
  };
  if (FIREBASE_API_KEY) {
    headers['x-goog-api-key'] = FIREBASE_API_KEY;
  }
  if (includeJsonContentType) {
    headers['Content-Type'] = 'application/json';
  }
  return headers;
}

async function fetchFirestoreDoc(
  docPath: string,
  idToken: string
): Promise<Record<string, Record<string, unknown>> | null> {
  if (!FIREBASE_PROJECT_ID) return null;
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    FIREBASE_PROJECT_ID
  )}/databases/${encodeURIComponent(FIRESTORE_DB_ID)}/documents/${docPath}`;

  const resp = await fetch(url, {
    headers: buildFirestoreAuthHeaders(idToken),
  });
  if (!resp.ok) return null;
  const data = (await resp.json()) as { fields?: Record<string, Record<string, unknown>> };
  return data.fields || null;
}

function parseFirestoreNumberField(field?: Record<string, unknown>): number | undefined {
  if (!field) return undefined;
  if (field.integerValue !== undefined) {
    const n = Number(field.integerValue);
    return Number.isFinite(n) ? n : undefined;
  }
  if (field.doubleValue !== undefined) {
    const n = Number(field.doubleValue);
    return Number.isFinite(n) ? n : undefined;
  }
  return undefined;
}

async function fetchFirestoreCollection(
  collectionPath: string,
  idToken: string
): Promise<Array<{ id: string; fields: Record<string, Record<string, unknown>> }>> {
  if (!FIREBASE_PROJECT_ID || !idToken) return [];
  const runQueryUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    FIREBASE_PROJECT_ID
  )}/databases/${encodeURIComponent(FIRESTORE_DB_ID)}/documents:runQuery`;

  const collected: Array<{ id: string; fields: Record<string, Record<string, unknown>> }> = [];

  try {
    const resp = await fetch(runQueryUrl, {
      method: 'POST',
      headers: buildFirestoreAuthHeaders(idToken, true),
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: collectionPath }],
          limit: 200,
        },
      }),
    });
    if (!resp.ok) {
      const errDetail = await resp.text().catch(() => '');
      console.warn(
        `Firestore collection query failed (${collectionPath}): HTTP ${resp.status}${errDetail ? ` ${errDetail.slice(0, 180)}` : ''}`
      );
      return [];
    }
    const rows = (await resp.json()) as Array<{
      document?: { name?: string; fields?: Record<string, Record<string, unknown>> };
    }>;
    if (Array.isArray(rows)) {
      for (const row of rows) {
        const docItem = row?.document;
        if (!docItem?.name) continue;
        const parts = docItem.name.split('/');
        const id = parts[parts.length - 1] || '';
        if (id) {
          collected.push({ id, fields: docItem.fields || {} });
        }
      }
    }
    return collected;
  } catch (err) {
    console.warn(`Firestore collection query error (${collectionPath}):`, err);
    return collected;
  }
}

async function syncStaffPresenceToFirestore(
  idToken: string,
  payload: StaffPresenceSyncPayload
): Promise<void> {
  if (!FIREBASE_PROJECT_ID || !idToken) return;
  const docName = `projects/${FIREBASE_PROJECT_ID}/databases/${FIRESTORE_DB_ID}/documents/staffPresence/${encodeURIComponent(
    payload.uid
  )}`;
  const commitUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    FIREBASE_PROJECT_ID
  )}/databases/${encodeURIComponent(FIRESTORE_DB_ID)}/documents:commit`;

  try {
    await fetch(commitUrl, {
      method: 'POST',
      headers: buildFirestoreAuthHeaders(idToken, true),
      body: JSON.stringify({
        writes: [
          {
            update: {
              name: docName,
              fields: {
                uid: { stringValue: payload.uid },
                displayName: { stringValue: payload.displayName.slice(0, 80) || 'ทีมงาน' },
                characterName: { stringValue: payload.characterName.slice(0, 40) },
                adminLevel: { integerValue: String(payload.adminLevel) },
                todayDateKey: { stringValue: payload.todayDateKey },
                todaySeconds: { integerValue: String(payload.todaySeconds) },
                yesterdayDateKey: { stringValue: payload.yesterdayDateKey },
                yesterdaySeconds: { integerValue: String(payload.yesterdaySeconds) },
              },
            },
            updateTransforms: [
              { fieldPath: 'lastSeenAt', setToServerValue: 'REQUEST_TIME' },
              { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
            ],
          },
        ],
      }),
    });
  } catch {
    // Ignore transient Firestore network failures; local tracker keeps accurate state
  }
}

function parseFirestoreStaffPresence(
  docId: string,
  fields: Record<string, Record<string, unknown>>
): CloudStaffPresenceSnapshot | null {
  const uid = typeof fields.uid?.stringValue === 'string' ? fields.uid.stringValue : docId;
  if (!uid) return null;
  return {
    uid,
    displayName:
      typeof fields.displayName?.stringValue === 'string' ? fields.displayName.stringValue : undefined,
    characterName:
      typeof fields.characterName?.stringValue === 'string'
        ? fields.characterName.stringValue
        : undefined,
    adminLevel: parseFirestoreNumberField(fields.adminLevel),
    todayDateKey:
      typeof fields.todayDateKey?.stringValue === 'string'
        ? fields.todayDateKey.stringValue
        : undefined,
    todaySeconds: parseFirestoreNumberField(fields.todaySeconds),
    yesterdayDateKey:
      typeof fields.yesterdayDateKey?.stringValue === 'string'
        ? fields.yesterdayDateKey.stringValue
        : undefined,
    yesterdaySeconds: parseFirestoreNumberField(fields.yesterdaySeconds),
    lastSeenAt:
      typeof fields.lastSeenAt?.timestampValue === 'string'
        ? fields.lastSeenAt.timestampValue
        : typeof fields.updatedAt?.timestampValue === 'string'
          ? fields.updatedAt.timestampValue
          : null,
  };
}

const ADMIN_ROLE_CACHE_TTL_MS = 60_000;
const adminRoleCache = new Map<string, { level: AdminLevel; expiresAt: number }>();
const knownEmails = new Map<string, string>();
let cachedOwnerUid: string | null = null;

async function fetchFirestoreAdminLevel(
  uid: string,
  idToken: string,
  email: string,
  forceRefresh = false
): Promise<AdminLevel> {
  const resolvedEmail = email || knownEmails.get(uid) || '';
  if (resolvedEmail === BOOTSTRAP_SUPREME_EMAIL || (cachedOwnerUid && cachedOwnerUid === uid)) {
    adminRoles.set(uid, 8);
    adminRoleCache.set(uid, { level: 8, expiresAt: Date.now() + ADMIN_ROLE_CACHE_TTL_MS });
    return 8;
  }

  if (!forceRefresh) {
    const cached = adminRoleCache.get(uid);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.level;
    }
  }

  try {
    const adminFields = await fetchFirestoreDoc(`admins/${encodeURIComponent(uid)}`, idToken);
    const parsedAdminLevel = parseFirestoreNumberField(adminFields?.adminLevel);
    if (parsedAdminLevel !== undefined) {
      if (parsedAdminLevel >= 1 && parsedAdminLevel <= 8) {
        const lvl = Math.floor(parsedAdminLevel) as AdminLevel;
        adminRoles.set(uid, lvl);
        adminRoleCache.set(uid, { level: lvl, expiresAt: Date.now() + ADMIN_ROLE_CACHE_TTL_MS });
        return lvl;
      }
    }

    const ownerFields = await fetchFirestoreDoc('config/owner', idToken);
    const ownerUid = typeof ownerFields?.ownerUid?.stringValue === 'string'
      ? ownerFields.ownerUid.stringValue
      : '';
    if (ownerUid) {
      cachedOwnerUid = ownerUid;
    }
    if (ownerUid === uid) {
      adminRoles.set(uid, 8);
      adminRoleCache.set(uid, { level: 8, expiresAt: Date.now() + ADMIN_ROLE_CACHE_TTL_MS });
      return 8;
    }

    adminRoles.set(uid, 0);
    adminRoleCache.set(uid, { level: 0, expiresAt: Date.now() + ADMIN_ROLE_CACHE_TTL_MS });
    return 0;
  } catch {
    return adminRoles.get(uid) || 0;
  }
}

async function extractFirebaseAuth(req: express.Request): Promise<AuthenticatedActor | null> {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const rawToken = header.slice(7).trim();
  const claims: VerifiedFirebaseClaims | null = await verifyFirebaseIdToken(rawToken);
  if (!claims) return null;
  if (claims.email) {
    knownEmails.set(claims.uid, claims.email);
  }
  const adminLevel = await fetchFirestoreAdminLevel(claims.uid, rawToken, claims.email);
  return {
    playerId: claims.uid,
    email: claims.email,
    adminLevel,
    rawToken,
  };
}

interface ServerBanInfo {
  banned: boolean;
  reason: string;
  durationLabel: string;
  bannedAt: string;
  expiresAt: string | null;
  bannedBy?: string;
}

const BAN_STORE_PATH = path.resolve(__dirname, '.runtime-bans.json');
const AUDIT_STORE_PATH = path.resolve(__dirname, '.runtime-audit-logs.json');
const STAFF_ACTIVITY_STORE_PATH = path.resolve(__dirname, '.runtime-staff-activity.json');
const adminRoles = new Map<string, AdminLevel>();
const playerRecords = new Map<string, PlayerRecord>();
const pendingMutations = new Map<string, Array<Record<string, unknown>>>();
const mutedPlayers = new Map<string, number>();
const bannedPlayers = new Map<string, ServerBanInfo>();
const auditLogs: AuditLogEntry[] = [];
const staffActivity = new StaffActivityTracker();
const staffTokens = new Map<string, string>();
const staffHydratedUids = new Set<string>();

function loadPersistedStaffActivity(): void {
  try {
    if (!fs.existsSync(STAFF_ACTIVITY_STORE_PATH)) return;
    const raw = JSON.parse(fs.readFileSync(STAFF_ACTIVITY_STORE_PATH, 'utf8')) as unknown;
    staffActivity.loadFromDisk(raw);
  } catch {
    // Ignore file read errors
  }
}

function savePersistedStaffActivity(): void {
  try {
    const serialized = staffActivity.serializeToDisk();
    fs.writeFileSync(STAFF_ACTIVITY_STORE_PATH, JSON.stringify(serialized, null, 2), 'utf8');
  } catch {
    // Ignore file write errors
  }
}

loadPersistedStaffActivity();

function loadPersistedAuditLogs(): void {
  try {
    if (!fs.existsSync(AUDIT_STORE_PATH)) return;
    const raw = JSON.parse(fs.readFileSync(AUDIT_STORE_PATH, 'utf8')) as unknown;
    if (!Array.isArray(raw)) return;
    for (const item of raw) {
      if (!item || typeof item !== 'object') continue;
      const obj = item as Partial<AuditLogEntry>;
      if (!obj.id || !obj.timestamp || !obj.actorId || !obj.summary) continue;
      auditLogs.push({
        id: String(obj.id),
        timestamp: String(obj.timestamp),
        actorId: String(obj.actorId),
        actorName: String(obj.actorName || obj.actorId),
        actorLevel: Number(obj.actorLevel || 1) as AdminLevel,
        action: String(obj.action || 'admin_action'),
        targetId: obj.targetId ? String(obj.targetId) : undefined,
        targetName: obj.targetName ? String(obj.targetName) : undefined,
        summary: String(obj.summary),
        details: obj.details ? String(obj.details) : '',
        isSensitive: Boolean(obj.isSensitive),
      });
    }
    if (auditLogs.length > 500) {
      auditLogs.length = 500;
    }
  } catch {
    // Ignore file read errors
  }
}

function savePersistedAuditLogs(): void {
  try {
    fs.writeFileSync(AUDIT_STORE_PATH, JSON.stringify(auditLogs.slice(0, 500), null, 2), 'utf8');
  } catch {
    // Ignore read-only filesystem errors
  }
}

function loadPersistedBans(): void {
  try {
    if (!fs.existsSync(BAN_STORE_PATH)) return;
    const raw = JSON.parse(fs.readFileSync(BAN_STORE_PATH, 'utf8')) as Record<string, ServerBanInfo>;
    const now = Date.now();
    for (const [uid, info] of Object.entries(raw || {})) {
      if (!info || !info.banned) continue;
      if (info.expiresAt && new Date(info.expiresAt).getTime() <= now) continue;
      bannedPlayers.set(uid, info);
    }
  } catch {
    // Ignore file read errors
  }
}

function savePersistedBans(): void {
  try {
    const obj: Record<string, ServerBanInfo> = {};
    for (const [uid, info] of bannedPlayers.entries()) {
      obj[uid] = info;
    }
    fs.writeFileSync(BAN_STORE_PATH, JSON.stringify(obj, null, 2), 'utf8');
  } catch {
    // Ignore read-only filesystem errors
  }
}

function getActiveBan(playerId: string): ServerBanInfo | null {
  const info = bannedPlayers.get(playerId);
  if (!info || !info.banned) return null;
  if (info.expiresAt && new Date(info.expiresAt).getTime() <= Date.now()) {
    bannedPlayers.delete(playerId);
    savePersistedBans();
    return null;
  }
  return info;
}

loadPersistedBans();
loadPersistedAuditLogs();

const PUBLIC_PLAYER_ID_RE = /^[A-Za-z0-9_-]{3,128}$/;
const socketToPlayerId = new Map<WebSocket, string>();
const socketImpersonateUid = new Map<WebSocket, string>();
const plazaSockets = new Set<WebSocket>();
const plazaPlayers = new Map<string, ServerPlazaAvatar>();
const lastSentAt = new WeakMap<WebSocket, number>();
const lastPlazaMoveAt = new WeakMap<WebSocket, number>();
const knownMessageIds = new Set<string>();

const chatHistory: Record<ChatChannel, ServerChatMessage[]> = {
  world: [],
  gathering: [],
  rumors: [],
};

function addAuditLog(entry: Omit<AuditLogEntry, 'id' | 'timestamp'>): AuditLogEntry {
  const record: AuditLogEntry = {
    id: `aud_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    ...entry,
  };
  auditLogs.unshift(record);
  if (auditLogs.length > 500) {
    auditLogs.length = 500;
  }
  savePersistedAuditLogs();
  return record;
}

function isValidChannel(value: unknown): value is ChatChannel {
  return value === 'world' || value === 'gathering' || value === 'rumors';
}

function sanitizeSharedBadge(raw: unknown): SharedBadgePayload | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const obj = raw as Record<string, unknown>;
  const kind = obj.kind === 'item' || obj.kind === 'technique' ? obj.kind : null;
  const id = typeof obj.id === 'string' ? obj.id.trim().slice(0, 80) : '';
  const name = typeof obj.name === 'string' ? obj.name.trim().slice(0, 80) : '';
  const rarity =
    obj.rarity === 'common' ||
    obj.rarity === 'uncommon' ||
    obj.rarity === 'rare' ||
    obj.rarity === 'legendary'
      ? obj.rarity
      : 'common';
  const summary = typeof obj.summary === 'string' ? obj.summary.trim().slice(0, 240) : '';

  if (!kind || !id || !name) return undefined;
  return { kind, id, name, rarity, summary };
}

function sanitizeStats(raw: unknown): PlayerRecord['stats'] {
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const clean = (val: unknown) =>
    typeof val === 'number' && Number.isFinite(val) ? Math.max(1, Math.min(99999, Math.floor(val))) : 10;
  return {
    body: clean(obj.body),
    wisdom: clean(obj.wisdom),
    mind: clean(obj.mind),
    charm: clean(obj.charm),
    luck: clean(obj.luck),
  };
}

function sanitizeHexColor(val: unknown): string | undefined {
  if (typeof val !== 'string') return undefined;
  const trimmed = val.trim();
  return /^#[0-9a-fA-F]{3,6}$/.test(trimmed) ? trimmed : undefined;
}

function sanitizeTokenStr(val: unknown, maxLen = 28): string | undefined {
  if (typeof val !== 'string') return undefined;
  const trimmed = val.trim().slice(0, maxLen);
  return /^[a-zA-Z0-9_-]+$/.test(trimmed) ? trimmed : undefined;
}

function sanitizeBoundedInt(val: unknown, max: number): number | undefined {
  if (typeof val !== 'number' || !Number.isFinite(val)) return undefined;
  return Math.max(0, Math.min(max, Math.floor(val)));
}

function sanitizeAppearance(raw: unknown): ServerAppearance | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const obj = raw as Record<string, unknown>;
  return {
    gender: obj.gender === 'female' ? 'female' : 'male',
    hairFrontId: sanitizeTokenStr(obj.hairFrontId),
    hairBackId: sanitizeTokenStr(obj.hairBackId),
    headgearId: sanitizeTokenStr(obj.headgearId),
    hairColor: sanitizeHexColor(obj.hairColor),
    skinColor: sanitizeHexColor(obj.skinColor),
    faceShape: sanitizeTokenStr(obj.faceShape),
    eyeShape: sanitizeTokenStr(obj.eyeShape),
    eyeColor: sanitizeHexColor(obj.eyeColor),
    outfitId: sanitizeTokenStr(obj.outfitId),
    outfitIndex:
      typeof obj.outfitIndex === 'number' && Number.isFinite(obj.outfitIndex)
        ? Math.max(0, Math.min(10, Math.floor(obj.outfitIndex)))
        : undefined,
    outfitPrimaryColor: sanitizeHexColor(obj.outfitPrimaryColor),
    outfitSecondaryColor: sanitizeHexColor(obj.outfitSecondaryColor),
    autoOutfit: typeof obj.autoOutfit === 'boolean' ? obj.autoOutfit : undefined,
    childHairIndex: sanitizeBoundedInt(obj.childHairIndex, 5),
    childEyeIndex: sanitizeBoundedInt(obj.childEyeIndex, 7),
    childBrowIndex: sanitizeBoundedInt(obj.childBrowIndex, 7),
    childMouthIndex: sanitizeBoundedInt(obj.childMouthIndex, 7),
    childWearOutfit: typeof obj.childWearOutfit === 'boolean' ? obj.childWearOutfit : undefined,
    adultEyeIndex: sanitizeBoundedInt(obj.adultEyeIndex, 7),
    adultBrowIndex: sanitizeBoundedInt(obj.adultBrowIndex, 7),
    adultMouthIndex: sanitizeBoundedInt(obj.adultMouthIndex, 7),
    adultHairIndex: sanitizeBoundedInt(obj.adultHairIndex, 4),
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '50mb' }));

  const server = http.createServer(app);
  server.keepAliveTimeout = 65000;
  server.headersTimeout = 66000;
  const wss = new WebSocketServer({ server, path: '/ws' });

  let worldPresence: WorldPresenceManager | null = null;

  // Flush active staff online durations every 60s to local snapshot and Firestore /staffPresence/{uid}
  const staffFlushTimer = setInterval(() => {
    const flushedUids = staffActivity.flushActiveSessions();
    if (flushedUids.length > 0) {
      savePersistedStaffActivity();
      for (const uid of flushedUids) {
        const tok = staffTokens.get(uid);
        const payload = staffActivity.getFirestoreSyncPayload(uid);
        if (tok && payload) {
          void syncStaffPresenceToFirestore(tok, payload);
        }
      }
    }
  }, 60_000);
  staffFlushTimer.unref();

  const getRealOnlineCount = (): number => {
    const activeIds = new Set<string>();
    let anonymousOpen = 0;
    for (const client of wss.clients) {
      if (client.readyState === WebSocket.OPEN) {
        const pid = socketToPlayerId.get(client);
        if (pid) activeIds.add(pid);
        else anonymousOpen += 1;
      }
    }
    return activeIds.size + anonymousOpen;
  };

  const getOnlineCount = (): number => {
    return getRealOnlineCount() + (worldPresence ? worldPresence.getOnlineCount() : 0);
  };

  let lastBroadcastOnlineCount = -1;

  const broadcast = (payload: Record<string, unknown>) => {
    const encoded = JSON.stringify(payload);
    for (const client of wss.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(encoded);
      }
    }
  };

  const broadcastPresenceIfChanged = () => {
    const nextCount = getOnlineCount();
    if (nextCount !== lastBroadcastOnlineCount) {
      lastBroadcastOnlineCount = nextCount;
      broadcast({
        type: 'presence',
        onlineCount: nextCount,
      });
    }
  };

  const sendToPlayer = (playerId: string, payload: Record<string, unknown>): boolean => {
    const encoded = JSON.stringify(payload);
    let sent = false;
    for (const client of wss.clients) {
      if (client.readyState === WebSocket.OPEN && socketToPlayerId.get(client) === playerId) {
        client.send(encoded);
        sent = true;
      }
    }
    return sent;
  };

  const broadcastToPlaza = (payload: Record<string, unknown>, excludeWs?: WebSocket) => {
    const encoded = JSON.stringify(payload);
    for (const client of plazaSockets) {
      if (client !== excludeWs && client.readyState === WebSocket.OPEN) {
        client.send(encoded);
      }
    }
  };

  const hasOpenPlazaSocketForPlayer = (playerId: string): boolean => {
    for (const client of plazaSockets) {
      if (client.readyState === WebSocket.OPEN && socketToPlayerId.get(client) === playerId) {
        return true;
      }
    }
    return false;
  };

  const buildPlazaAvatar = (
    rec: PlayerRecord,
    x: number,
    y: number,
    facing: 'left' | 'right',
    flyingSword: boolean
  ): ServerPlazaAvatar => {
    const canFly = Boolean(rec.cultivationUnlocked);
    const safeFly = canFly && flyingSword;
    const minY = safeFly ? 75 : 195;
    const maxY = 500;
    return {
      playerId: rec.playerId,
      characterName: rec.characterName,
      realmIndex: rec.realmIndex,
      realmName: rec.realmName,
      cultivationUnlocked: rec.cultivationUnlocked,
      cultivationPath: rec.cultivationPath,
      officialRank: rec.officialRank,
      titleId: rec.titleId,
      title: rec.title,
      adminLevel: rec.adminLevel,
      activeEffectId: rec.activeEffectId,
      equippedWeaponId: rec.equippedWeaponId,
      outfitIndex: rec.outfitIndex,
      appearance: rec.appearance,
      royalRole: rec.royalRole,
      visualAge: rec.visualAge,
      x: Math.max(40, Math.min(920, Math.round(x))),
      y: Math.max(minY, Math.min(maxY, Math.round(y))),
      facing,
      flyingSword: safeFly,
      updatedAt: Date.now(),
    };
  };

  const queueOrApplyMutation = (playerId: string, mutation: Record<string, unknown>) => {
    if (worldPresence?.hasMember(playerId)) {
      worldPresence.applyAdminMutation(playerId, mutation);
      return;
    }
    const sent = sendToPlayer(playerId, { type: 'admin:apply', mutation });
    if (!sent) {
      const list = pendingMutations.get(playerId) || [];
      list.push(mutation);
      pendingMutations.set(playerId, list);
    }
  };

  worldPresence = new WorldPresenceManager({
    playerRecords: playerRecords as unknown as Map<string, PresencePlayerRecord>,
    plazaPlayers: plazaPlayers as unknown as Map<string, Record<string, unknown>>,
    chatHistory,
    maxHistory: MAX_HISTORY,
    getRealOnlineCount,
    hasRealPlazaVisitors: () => plazaSockets.size > 0,
    broadcastChat: (entry) => {
      broadcast({
        type: 'chat:message',
        data: entry,
      });
    },
    broadcastPresence: () => {
      broadcastPresenceIfChanged();
    },
    broadcastPlazaUpdate: (avatar) => {
      broadcastToPlaza({ type: 'plaza:update', player: avatar });
    },
    broadcastPlazaLeft: (playerId) => {
      broadcastToPlaza({ type: 'plaza:left', playerId });
    },
    persistUserAndSlot: async (uid, email, displayName, slotId, record, saveData) => {
      await getOrCreateUser(uid, email, displayName);
      await upsertUserSlot(
        uid,
        slotId,
        record.characterName,
        record.realmIndex,
        record.realmName,
        record.visualAge ?? 19,
        record.title || '',
        saveData
      );
    },
    deleteSlotFromDb: async (uid, slotId) => {
      await deleteUserSlot(uid, slotId);
    },
    deleteAccountFromDb: async (uid) => {
      await deleteUserAccount(uid);
    },
  });

  wss.on('connection', (ws) => {
    const onlineCount = getOnlineCount();
    pushServerConsoleEvent('WS', `เชื่อมต่อ WebSocket ใหม่สำเร็จ (ออนไลน์รวม ${onlineCount} คน)`, 'event');

    ws.send(
      JSON.stringify({
        type: 'init',
        onlineCount,
        channels: chatHistory,
        serverVersion: getServerVersionPayload(),
      })
    );

    broadcastPresenceIfChanged();

    ws.on('message', async (raw) => {
      try {
        const parsed = JSON.parse(raw.toString()) as Record<string, unknown>;
        if (!parsed || typeof parsed !== 'object') return;

        if (parsed.type === 'ping') {
          ws.send(JSON.stringify({ type: 'pong', onlineCount: getOnlineCount() }));
          return;
        }

        if (parsed.type === 'player:sync') {
          const idToken = typeof parsed.idToken === 'string' ? parsed.idToken.trim() : '';
          const claims = await verifyFirebaseIdToken(idToken);
          if (!claims || ws.readyState !== WebSocket.OPEN) return;

          const realPlayerId = claims.uid;
          if (claims.email) {
            knownEmails.set(realPlayerId, claims.email);
          }
          socketToPlayerId.set(ws, realPlayerId);

          const role = await fetchFirestoreAdminLevel(realPlayerId, idToken, claims.email);

          // Level 8 exclusive stealth possession impersonation (strictly verified on server!)
          const rawImpUid =
            typeof parsed.impersonateUid === 'string' ? parsed.impersonateUid.trim() : '';
          const prevImpUid = socketImpersonateUid.get(ws) || '';
          const validImpUid =
            role === 8 &&
            rawImpUid &&
            rawImpUid !== realPlayerId &&
            PUBLIC_PLAYER_ID_RE.test(rawImpUid)
              ? rawImpUid
              : '';

          if (prevImpUid && prevImpUid !== validImpUid) {
            socketImpersonateUid.delete(ws);
            worldPresence?.setPossessed(prevImpUid, false);
          }
          if (validImpUid) {
            socketImpersonateUid.set(ws, validImpUid);
            worldPresence?.setPossessed(validImpUid, true);
          }

          const isImpersonating = Boolean(validImpUid);
          const playerId = isImpersonating ? validImpUid : realPlayerId;

          const activeBan = isImpersonating ? null : getActiveBan(realPlayerId);
          if (activeBan) {
            ws.send(
              JSON.stringify({
                type: 'moderation:banned',
                banInfo: activeBan,
                reason: activeBan.reason,
              })
            );
          }

          const mutedUntil = mutedPlayers.get(playerId) || null;
          if (mutedUntil && mutedUntil <= Date.now()) {
            mutedPlayers.delete(playerId);
          }

          const effectiveRecordAdminLevel: AdminLevel = isImpersonating
            ? adminRoles.get(playerId) || 0
            : role;
          const existing = playerRecords.get(playerId);
          const record: PlayerRecord = {
            playerId,
            characterName:
              typeof parsed.characterName === 'string'
                ? parsed.characterName.trim().slice(0, 40) || 'ผู้ฝึกตน'
                : existing?.characterName || 'ผู้ฝึกตน',
            realmIndex:
              typeof parsed.realmIndex === 'number'
                ? Math.max(0, Math.min(MAX_REALM_INDEX, Math.floor(parsed.realmIndex)))
                : existing?.realmIndex || 0,
            realmName:
              typeof parsed.realmName === 'string'
                ? parsed.realmName.slice(0, 60)
                : existing?.realmName || 'ชาวบ้านธรรมดา',
            cultivationUnlocked:
              typeof parsed.cultivationUnlocked === 'boolean'
                ? parsed.cultivationUnlocked
                : existing?.cultivationUnlocked || false,
            cultivationPath:
              parsed.cultivationPath === 'demonic'
                ? 'demonic'
                : parsed.cultivationPath === 'orthodox'
                  ? 'orthodox'
                  : existing?.cultivationPath || 'orthodox',
            officialRank:
              typeof parsed.officialRank === 'number'
                ? Math.max(0, Math.min(9, Math.floor(parsed.officialRank)))
                : existing?.officialRank || 0,
            titleId:
              typeof parsed.titleId === 'string'
                ? parsed.titleId.trim().slice(0, 60)
                : existing?.titleId || '',
            title:
              typeof parsed.title === 'string'
                ? parsed.title.trim().slice(0, 60)
                : existing?.title || '',
            adminLevel: effectiveRecordAdminLevel,
            online: true,
            mutedUntil: mutedPlayers.get(playerId) || null,
            banned: isImpersonating ? Boolean(existing?.banned) : Boolean(activeBan),
            stats: parsed.stats ? sanitizeStats(parsed.stats) : existing?.stats || sanitizeStats({}),
            silver:
              typeof parsed.silver === 'number'
                ? Math.max(0, Math.floor(parsed.silver))
                : existing?.silver || 0,
            spiritStones:
              typeof parsed.spiritStones === 'number'
                ? Math.max(0, Math.floor(parsed.spiritStones))
                : existing?.spiritStones || 0,
            fame:
              typeof parsed.fame === 'number'
                ? Math.max(0, Math.floor(parsed.fame))
                : existing?.fame || 0,
            health:
              typeof parsed.health === 'number'
                ? Math.max(0, Math.floor(parsed.health))
                : existing?.health || 100,
            maxHealth:
              typeof parsed.maxHealth === 'number'
                ? Math.max(1, Math.floor(parsed.maxHealth))
                : existing?.maxHealth || 100,
            qi:
              typeof parsed.qi === 'number'
                ? Math.max(0, Math.floor(parsed.qi))
                : existing?.qi || 0,
            locationId:
              typeof parsed.locationId === 'string'
                ? parsed.locationId.slice(0, 40)
                : existing?.locationId || 'village',
            activeEffectId:
              typeof parsed.activeEffectId === 'string' ? parsed.activeEffectId : null,
            equippedWeaponId:
              typeof parsed.equippedWeaponId === 'string' ? parsed.equippedWeaponId.slice(0, 60) : null,
            originId:
              typeof parsed.originId === 'string'
                ? parsed.originId.trim().slice(0, 40)
                : existing?.originId || 'village_youth',
            royalRole:
              parsed.royalRole === 'prince' ||
              parsed.royalRole === 'princess' ||
              parsed.royalRole === 'emperor' ||
              parsed.royalRole === 'empress'
                ? parsed.royalRole
                : undefined,
            visualAge:
              typeof parsed.visualAge === 'number' && Number.isFinite(parsed.visualAge)
                ? Math.max(0, Math.min(9999, Math.floor(parsed.visualAge)))
                : existing?.visualAge,
            outfitIndex:
              typeof parsed.outfitIndex === 'number' && Number.isFinite(parsed.outfitIndex)
                ? Math.max(0, Math.min(10, Math.floor(parsed.outfitIndex)))
                : existing?.outfitIndex,
            appearance: parsed.appearance
              ? sanitizeAppearance(parsed.appearance)
              : existing?.appearance,
            lastSeenAt: new Date().toISOString(),
          };
          playerRecords.set(playerId, record);
          if (!isImpersonating) {
            worldPresence?.notePlayerProfile(playerId, record.characterName, role);
          }

          // Track real staff online duration on realPlayerId (never attribute to possessed target)
          if (role >= 1) {
            staffTokens.set(realPlayerId, idToken);
            const displayLabel =
              (claims.name && claims.name.trim()) ||
              (claims.email ? claims.email.split('@')[0] : '') ||
              record.characterName;
            staffActivity.markOnline(realPlayerId, {
              displayName: displayLabel,
              characterName: isImpersonating
                ? playerRecords.get(realPlayerId)?.characterName || displayLabel
                : record.characterName,
              adminLevel: role,
            });
            if (!staffHydratedUids.has(realPlayerId)) {
              staffHydratedUids.add(realPlayerId);
              void fetchFirestoreDoc(`staffPresence/${encodeURIComponent(realPlayerId)}`, idToken)
                .then((fields) => {
                  if (fields) {
                    const snap = parseFirestoreStaffPresence(realPlayerId, fields);
                    if (snap) staffActivity.hydrateFromCloudRecord(snap);
                  }
                  const syncPayload = staffActivity.getFirestoreSyncPayload(realPlayerId);
                  if (syncPayload) {
                    return syncStaffPresenceToFirestore(idToken, syncPayload);
                  }
                })
                .catch(() => {});
            }
          } else {
            staffActivity.markOffline(realPlayerId);
            staffTokens.delete(realPlayerId);
          }

          // Sync plaza avatar metadata if this player is inside the Gathering Plaza
          const existingPlaza = plazaPlayers.get(playerId);
          if (existingPlaza) {
            const refreshedAvatar = buildPlazaAvatar(
              record,
              existingPlaza.x,
              existingPlaza.y,
              existingPlaza.facing,
              existingPlaza.flyingSword
            );
            plazaPlayers.set(playerId, refreshedAvatar);
            broadcastToPlaza({ type: 'plaza:update', player: refreshedAvatar });
          }

          // Deliver any pending mutations queued while offline
          const queued = pendingMutations.get(playerId);
          if (queued && queued.length > 0) {
            pendingMutations.delete(playerId);
            for (const mut of queued) {
              ws.send(JSON.stringify({ type: 'admin:apply', mutation: mut }));
            }
          }

          ws.send(
            JSON.stringify({
              type: 'admin:role_sync',
              adminLevel: role,
            })
          );

          ws.send(
            JSON.stringify({
              type: 'moderation:status',
              adminLevel: role,
              mutedUntil: record.mutedUntil,
              banned: record.banned,
            })
          );

          broadcastPresenceIfChanged();
          return;
        }

        if (parsed.type === 'chat:send') {
          const now = Date.now();
          const prevSent = lastSentAt.get(ws) || 0;
          if (now - prevSent < 2500) return;

          const realPlayerId = socketToPlayerId.get(ws);
          if (!realPlayerId) return;

          const impUid =
            adminRoles.get(realPlayerId) === 8 ? socketImpersonateUid.get(ws) || '' : '';
          const playerId = impUid || realPlayerId;

          if (!impUid) {
            const activeBan = getActiveBan(realPlayerId);
            if (activeBan) {
              ws.send(
                JSON.stringify({
                  type: 'moderation:banned',
                  banInfo: activeBan,
                  reason: activeBan.reason,
                })
              );
              return;
            }

            const muteExp = mutedPlayers.get(realPlayerId);
            if (muteExp && muteExp > now) {
              ws.send(
                JSON.stringify({
                  type: 'moderation:status',
                  adminLevel: adminRoles.get(realPlayerId) || 0,
                  mutedUntil: muteExp,
                  banned: false,
                })
              );
              return;
            } else if (muteExp) {
              mutedPlayers.delete(realPlayerId);
            }
          }

          if (!isValidChannel(parsed.channel)) return;
          const playerName =
            typeof parsed.playerName === 'string'
              ? parsed.playerName.trim().slice(0, 40)
              : '';
          const message =
            typeof parsed.message === 'string'
              ? parsed.message.trim().slice(0, 200)
              : '';
          const rawTitleId =
            typeof parsed.titleId === 'string' ? parsed.titleId.trim().slice(0, 60) : '';
          const rawTitle =
            typeof parsed.title === 'string' ? parsed.title.trim().slice(0, 60) : '';
          const sharedBadge = sanitizeSharedBadge(parsed.sharedBadge);

          if (!playerName || (!message && !sharedBadge)) return;

          const id =
            typeof parsed.id === 'string' && parsed.id.trim()
              ? parsed.id.trim().slice(0, 80)
              : `msg_${now}_${Math.random().toString(36).slice(2, 7)}`;

          if (knownMessageIds.has(id)) return;
          knownMessageIds.add(id);
          if (knownMessageIds.size > 600) {
            const first = knownMessageIds.values().next().value;
            if (first) knownMessageIds.delete(first);
          }

          lastSentAt.set(ws, now);

          // Authoritative admin level of the displayed character (NEVER leak Lv.8 when possessing!)
          const serverAdminLevel: AdminLevel = impUid
            ? adminRoles.get(impUid) || 0
            : adminRoles.get(realPlayerId) || 0;

          const entry: ServerChatMessage = {
            id,
            channel: parsed.channel,
            playerId,
            playerName,
            titleId: rawTitleId || undefined,
            title: rawTitle,
            adminLevel: serverAdminLevel,
            message,
            createdAt: new Date(now).toISOString(),
            sharedBadge,
          };

          const list = chatHistory[parsed.channel];
          list.push(entry);
          if (list.length > MAX_HISTORY) {
            list.splice(0, list.length - MAX_HISTORY);
          }

          broadcast({
            type: 'chat:message',
            data: entry,
          });
          worldPresence?.onPlayerChatMessage(entry);
          return;
        }

        if (parsed.type === 'plaza:join') {
          const realPlayerId = socketToPlayerId.get(ws);
          if (!realPlayerId) return;
          const impUid =
            adminRoles.get(realPlayerId) === 8 ? socketImpersonateUid.get(ws) || '' : '';
          const playerId = impUid || realPlayerId;
          if (!impUid && getActiveBan(realPlayerId)) return;
          const rec = playerRecords.get(playerId);
          if (!rec) return;

          plazaSockets.add(ws);
          const existingAvatar = plazaPlayers.get(playerId);
          const spawnX =
            typeof parsed.x === 'number' && Number.isFinite(parsed.x)
              ? parsed.x
              : existingAvatar?.x ?? 420 + Math.round(Math.random() * 120);
          const spawnY =
            typeof parsed.y === 'number' && Number.isFinite(parsed.y)
              ? parsed.y
              : existingAvatar?.y ?? 340 + Math.round(Math.random() * 60);
          const facing =
            parsed.facing === 'left' || parsed.facing === 'right'
              ? parsed.facing
              : existingAvatar?.facing || 'right';

          const avatar = buildPlazaAvatar(
            rec,
            spawnX,
            spawnY,
            facing,
            Boolean(parsed.flyingSword)
          );
          plazaPlayers.set(playerId, avatar);

          ws.send(
            JSON.stringify({
              type: 'plaza:state',
              players: Array.from(plazaPlayers.values()),
            })
          );
          broadcastToPlaza({ type: 'plaza:update', player: avatar }, ws);
          return;
        }

        if (parsed.type === 'plaza:move') {
          const now = Date.now();
          const prevMove = lastPlazaMoveAt.get(ws) || 0;
          if (now - prevMove < 45) return;
          lastPlazaMoveAt.set(ws, now);

          const realPlayerId = socketToPlayerId.get(ws);
          if (!realPlayerId) return;
          const impUid =
            adminRoles.get(realPlayerId) === 8 ? socketImpersonateUid.get(ws) || '' : '';
          const playerId = impUid || realPlayerId;
          if (!impUid && getActiveBan(realPlayerId)) return;
          const rec = playerRecords.get(playerId);
          if (!rec) return;

          plazaSockets.add(ws);
          const existingAvatar = plazaPlayers.get(playerId);
          const nextX =
            typeof parsed.x === 'number' && Number.isFinite(parsed.x)
              ? parsed.x
              : existingAvatar?.x ?? 480;
          const nextY =
            typeof parsed.y === 'number' && Number.isFinite(parsed.y)
              ? parsed.y
              : existingAvatar?.y ?? 360;
          const facing =
            parsed.facing === 'left' || parsed.facing === 'right'
              ? parsed.facing
              : existingAvatar?.facing || 'right';

          const avatar = buildPlazaAvatar(
            rec,
            nextX,
            nextY,
            facing,
            Boolean(parsed.flyingSword)
          );
          plazaPlayers.set(playerId, avatar);
          broadcastToPlaza({ type: 'plaza:update', player: avatar }, ws);
          return;
        }

        if (parsed.type === 'plaza:leave') {
          plazaSockets.delete(ws);
          const realPlayerId = socketToPlayerId.get(ws);
          const impUid =
            realPlayerId && adminRoles.get(realPlayerId) === 8
              ? socketImpersonateUid.get(ws) || ''
              : '';
          const playerId = impUid || realPlayerId;
          if (playerId && !hasOpenPlazaSocketForPlayer(playerId)) {
            if (plazaPlayers.delete(playerId)) {
              broadcastToPlaza({ type: 'plaza:left', playerId });
            }
          }
          return;
        }

        if (parsed.type === 'friend:notify') {
          const playerId = socketToPlayerId.get(ws);
          if (!playerId || getActiveBan(playerId)) return;
          const targetUid =
            typeof parsed.targetUid === 'string' ? parsed.targetUid.trim().slice(0, 128) : '';
          const kind =
            parsed.kind === 'request' ||
            parsed.kind === 'accepted' ||
            parsed.kind === 'declined' ||
            parsed.kind === 'removed'
              ? parsed.kind
              : null;
          if (!targetUid || !kind || targetUid === playerId) return;
          const rec = playerRecords.get(playerId);
          sendToPlayer(targetUid, {
            type: 'friend:notify',
            kind,
            fromUid: playerId,
            fromName: rec?.characterName || 'ผู้ฝึกตน',
          });
          return;
        }
      } catch {
        // Ignore malformed packets
      }
    });

    ws.on('close', () => {
      const pid = socketToPlayerId.get(ws);
      const impUid = socketImpersonateUid.get(ws);
      socketToPlayerId.delete(ws);
      socketImpersonateUid.delete(ws);
      plazaSockets.delete(ws);
      if (impUid) {
        worldPresence?.setPossessed(impUid, false);
        if (!hasOpenPlazaSocketForPlayer(impUid) && !worldPresence?.hasMember(impUid)) {
          if (plazaPlayers.delete(impUid)) {
            broadcastToPlaza({ type: 'plaza:left', playerId: impUid });
          }
        }
      }
      if (pid) {
        if (!hasOpenPlazaSocketForPlayer(pid) && plazaPlayers.delete(pid)) {
          broadcastToPlaza({ type: 'plaza:left', playerId: pid });
        }
        let stillOpen = false;
        for (const client of wss.clients) {
          if (client.readyState === WebSocket.OPEN && socketToPlayerId.get(client) === pid) {
            stillOpen = true;
            break;
          }
        }
        if (!stillOpen) {
          const rec = playerRecords.get(pid);
          if (rec) {
            rec.online = false;
            rec.lastSeenAt = new Date().toISOString();
          }
          const closedStaff = staffActivity.markOffline(pid);
          if (closedStaff) {
            savePersistedStaffActivity();
            const tok = staffTokens.get(pid);
            const syncPayload = staffActivity.getFirestoreSyncPayload(pid);
            if (tok && syncPayload) {
              void syncStaffPresenceToFirestore(tok, syncPayload);
            }
          }
          staffTokens.delete(pid);
        }
      }

      broadcastPresenceIfChanged();
    });
  });

  app.get('/api/world-chat/status', (_req, res) => {
    res.json({ onlineCount: getOnlineCount() });
  });

  app.get('/api/players/:playerId/inspect', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const rawId = typeof req.params.playerId === 'string' ? req.params.playerId.trim() : '';
    if (!PUBLIC_PLAYER_ID_RE.test(rawId)) {
      res.status(400).json({ error: 'รหัสตัวละครไม่ถูกต้อง' });
      return;
    }

    const rec = playerRecords.get(rawId);
    const plazaAv = plazaPlayers.get(rawId);
    if (rec) {
      res.json({
        ok: true,
        profile: {
          playerId: rec.playerId,
          characterName: rec.characterName,
          realmIndex: rec.realmIndex,
          realmName: rec.realmName,
          cultivationUnlocked: rec.cultivationUnlocked,
          cultivationPath: rec.cultivationPath,
          officialRank: rec.officialRank,
          titleId: rec.titleId || '',
          title: rec.title || '',
          adminLevel: rec.adminLevel,
          online: rec.online,
          equippedWeaponId: plazaAv?.equippedWeaponId ?? rec.equippedWeaponId ?? null,
          activeEffectId: plazaAv?.activeEffectId ?? rec.activeEffectId ?? null,
          originId: rec.originId,
          royalRole: plazaAv?.royalRole ?? rec.royalRole,
          visualAge: plazaAv?.visualAge ?? rec.visualAge ?? 19,
          outfitIndex: plazaAv?.outfitIndex ?? rec.outfitIndex ?? 0,
          appearance: plazaAv?.appearance ?? rec.appearance,
        },
      });
      return;
    }

    if (plazaAv) {
      res.json({
        ok: true,
        profile: {
          playerId: plazaAv.playerId,
          characterName: plazaAv.characterName,
          realmIndex: plazaAv.realmIndex,
          realmName: plazaAv.realmName,
          cultivationUnlocked: plazaAv.cultivationUnlocked,
          cultivationPath: plazaAv.cultivationPath,
          officialRank: plazaAv.officialRank,
          titleId: plazaAv.titleId || '',
          title: plazaAv.title || '',
          adminLevel: plazaAv.adminLevel,
          online: true,
          equippedWeaponId: plazaAv.equippedWeaponId ?? null,
          activeEffectId: plazaAv.activeEffectId ?? null,
          royalRole: plazaAv.royalRole,
          visualAge: plazaAv.visualAge ?? 19,
          outfitIndex: plazaAv.outfitIndex ?? 0,
          appearance: plazaAv.appearance,
        },
      });
      return;
    }

    try {
      const slots = await getUserSlots(rawId);
      if (!slots || slots.length === 0) {
        res.status(404).json({ error: 'ไม่พบข้อมูลตัวละครนี้' });
        return;
      }
      const sorted = [...slots].sort((a, b) => {
        const ta = a.updatedAt ? new Date(a.updatedAt).getTime() : 0;
        const tb = b.updatedAt ? new Date(b.updatedAt).getTime() : 0;
        return tb - ta;
      });
      const latest = sorted[0];
      const save = (latest.saveData && typeof latest.saveData === 'object'
        ? latest.saveData
        : {}) as Record<string, unknown>;
      const royalSuccession =
        save.royalSuccession && typeof save.royalSuccession === 'object'
          ? (save.royalSuccession as Record<string, unknown>)
          : save.royalCourt && typeof save.royalCourt === 'object'
            ? (save.royalCourt as Record<string, unknown>)
            : null;

      res.json({
        ok: true,
        profile: {
          playerId: rawId,
          characterName:
            typeof save.characterName === 'string' && save.characterName.trim()
              ? save.characterName
              : latest.characterName,
          realmIndex:
            typeof save.realmIndex === 'number' ? save.realmIndex : Number(latest.realmIndex || 0),
          realmName: latest.realmName || 'ชาวบ้านธรรมดา',
          cultivationUnlocked: Boolean(save.cultivationUnlocked),
          cultivationPath: save.cultivationPath === 'demonic' ? 'demonic' : 'orthodox',
          officialRank: typeof save.officialRank === 'number' ? save.officialRank : 0,
          titleId: typeof save.equippedTitleId === 'string' ? save.equippedTitleId : '',
          title:
            typeof save.title === 'string' ? save.title : typeof latest.title === 'string' ? latest.title : '',
          adminLevel: adminRoles.get(rawId) || 0,
          online: false,
          equippedWeaponId:
            typeof save.equippedWeaponId === 'string' ? save.equippedWeaponId : null,
          activeEffectId:
            typeof save.activeEffectId === 'string' ? save.activeEffectId : null,
          originId: typeof save.originId === 'string' ? save.originId : undefined,
          royalRole:
            royalSuccession?.isRoyal && typeof royalSuccession.royalRole === 'string'
              ? royalSuccession.royalRole
              : undefined,
          visualAge:
            typeof save.ageYears === 'number' ? save.ageYears : Number(latest.ageYears || 19),
          outfitIndex: typeof save.outfitIndex === 'number' ? save.outfitIndex : 0,
          appearance:
            save.appearance && typeof save.appearance === 'object' ? save.appearance : undefined,
        },
      });
    } catch {
      res.status(404).json({ error: 'ไม่พบข้อมูลตัวละครนี้' });
    }
  });

  app.get('/api/version', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.json(getServerVersionPayload());
  });

  // ============================================================================
  // CLOUD SQL USER PROFILE & CHARACTER SLOT ROUTES (Firebase Auth Protected)
  // ============================================================================
  const VALID_SLOTS = new Set(['slot_1', 'slot_2', 'slot_3']);

  app.get('/api/user/profile', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const email = req.user!.email || `${uid}@users.local`;
      const displayName =
        typeof req.query.displayName === 'string' && req.query.displayName.trim()
          ? req.query.displayName.trim().slice(0, 80)
          : req.user!.name || email.split('@')[0] || 'ผู้ฝึกตน';
      const user = await getOrCreateUser(uid, email, displayName);
      res.json({ ok: true, user });
    } catch (error) {
      console.error('GET /api/user/profile failed:', error);
      res.status(503).json({ error: 'Database temporarily unavailable' });
    }
  });

  app.get('/api/characters', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const rows = await getUserSlots(uid);
      res.json({ ok: true, slots: rows });
    } catch (error) {
      console.error('GET /api/characters failed:', error);
      res.status(503).json({ error: 'Database temporarily unavailable' });
    }
  });

  app.post('/api/characters/:slotId', requireAuth, async (req: AuthRequest, res) => {
    const slotId = typeof req.params.slotId === 'string' ? req.params.slotId.trim() : '';
    if (!VALID_SLOTS.has(slotId)) {
      res.status(400).json({ error: 'Invalid slotId' });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    if (!body.saveData || typeof body.saveData !== 'object') {
      res.status(400).json({ error: 'Missing saveData payload' });
      return;
    }

    try {
      const uid = req.user!.uid;
      const email = req.user!.email || `${uid}@users.local`;
      const displayName =
        typeof body.displayName === 'string' && body.displayName.trim()
          ? body.displayName.trim().slice(0, 80)
          : req.user!.name || email.split('@')[0] || 'ผู้ฝึกตน';
      await getOrCreateUser(uid, email, displayName);

      const characterName =
        typeof body.characterName === 'string' && body.characterName.trim()
          ? body.characterName.trim().slice(0, 40)
          : 'ผู้ฝึกตน';
      const realmIndex =
        typeof body.realmIndex === 'number' && Number.isFinite(body.realmIndex)
          ? Math.max(0, Math.min(MAX_REALM_INDEX, Math.floor(body.realmIndex)))
          : 0;
      const realmName =
        typeof body.realmName === 'string' && body.realmName.trim()
          ? body.realmName.trim().slice(0, 80)
          : 'ชาวบ้านธรรมดา';
      const ageYears =
        typeof body.ageYears === 'number' && Number.isFinite(body.ageYears)
          ? Math.max(0, Math.min(500000, Math.floor(body.ageYears)))
          : 0;
      const title =
        typeof body.title === 'string' ? body.title.trim().slice(0, 80) : '';

      const saved = await upsertUserSlot(
        uid,
        slotId,
        characterName,
        realmIndex,
        realmName,
        ageYears,
        title,
        body.saveData
      );
      res.json({ ok: true, slot: saved });
    } catch (error) {
      console.error('POST /api/characters/:slotId failed:', error);
      res.status(503).json({ error: 'Database temporarily unavailable' });
    }
  });

  app.delete('/api/characters/:slotId', requireAuth, async (req: AuthRequest, res) => {
    const slotId = typeof req.params.slotId === 'string' ? req.params.slotId.trim() : '';
    if (!VALID_SLOTS.has(slotId)) {
      res.status(400).json({ error: 'Invalid slotId' });
      return;
    }

    try {
      const uid = req.user!.uid;
      await deleteUserSlot(uid, slotId);
      res.json({ ok: true });
    } catch (error) {
      console.error('DELETE /api/characters/:slotId failed:', error);
      res.status(503).json({ error: 'Database temporarily unavailable' });
    }
  });

  app.get('/api/admin/accounts', async (req, res) => {
    const auth = await extractFirebaseAuth(req);
    if (!auth || auth.adminLevel < 6) {
      res.status(403).json({ error: 'ต้องมีสิทธิ์ Admin Level 6 ขึ้นไป' });
      return;
    }

    try {
      const rows = await listUsersWithSlotCounts(150);
      const accounts = rows.map((row) => ({
        uid: row.uid,
        displayName: row.displayName || 'ผู้ฝึกตน',
        slotCount: Number(row.slotCount || 0),
        adminLevel: adminRoles.get(row.uid) || 0,
      }));
      res.json({ ok: true, accounts });
    } catch (error) {
      console.error('GET /api/admin/accounts failed:', error);
      res.status(503).json({ error: 'ไม่สามารถดึงรายชื่อบัญชีจากฐานข้อมูลได้' });
    }
  });

  // ============================================================================
  // LEVEL 8 ONLY: DATABASE ACCOUNT & CHARACTER SLOT DELETION
  // ============================================================================
  const VALID_UID_RE = /^[a-zA-Z0-9_-]{1,128}$/;

  app.get('/api/admin/accounts/:uid/slots', async (req, res) => {
    const auth = await extractFirebaseAuth(req);
    if (!auth || auth.adminLevel !== 8) {
      res.status(403).json({ error: 'เฉพาะ Admin Level 8 เท่านั้นที่เข้าถึงข้อมูลช่องตัวละครในฐานข้อมูลได้' });
      return;
    }
    const targetUid = typeof req.params.uid === 'string' ? req.params.uid.trim() : '';
    if (!VALID_UID_RE.test(targetUid)) {
      res.status(400).json({ error: 'UID เป้าหมายไม่ถูกต้อง' });
      return;
    }
    try {
      const rows = await getUserSlots(targetUid);
      res.json({
        ok: true,
        slots: rows.map((r) => ({
          slotId: r.slotId,
          characterName: r.characterName,
          realmIndex: r.realmIndex,
          realmName: r.realmName,
          ageYears: r.ageYears,
          title: r.title,
          updatedAt: r.updatedAt,
        })),
      });
    } catch (error) {
      console.error('GET /api/admin/accounts/:uid/slots failed:', error);
      res.status(503).json({ error: 'ไม่สามารถดึงข้อมูลช่องตัวละครจากฐานข้อมูลได้' });
    }
  });

  app.delete('/api/admin/accounts/:uid/slots/:slotId', async (req, res) => {
    const auth = await extractFirebaseAuth(req);
    if (!auth || auth.adminLevel !== 8) {
      res.status(403).json({ error: 'เฉพาะ Admin Level 8 เท่านั้นที่ลบตัวละครจากฐานข้อมูลได้' });
      return;
    }
    const targetUid = typeof req.params.uid === 'string' ? req.params.uid.trim() : '';
    const slotId = typeof req.params.slotId === 'string' ? req.params.slotId.trim() : '';
    if (!VALID_UID_RE.test(targetUid) || !VALID_SLOTS.has(slotId)) {
      res.status(400).json({ error: 'ข้อมูลบัญชีหรือช่องตัวละครไม่ถูกต้อง' });
      return;
    }
    if (targetUid === auth.playerId) {
      res.status(400).json({ error: 'ไม่สามารถลบบัญชีของตนเองจากแผงผู้ดูแลระบบได้' });
      return;
    }

    try {
      await deleteUserSlot(targetUid, slotId);
      const isStealthMember = Boolean(worldPresence?.hasMember(targetUid));
      if (isStealthMember) {
        // Zero audit log when managing internal roster
        res.json({ ok: true, message: `ลบช่องตัวละคร ${slotId} ออกจากฐานข้อมูลแล้ว` });
        return;
      }

      const actorRec = playerRecords.get(auth.playerId);
      const targetRec = playerRecords.get(targetUid);
      const auditEntry = addAuditLog({
        actorId: auth.playerId,
        actorName: actorRec?.characterName || 'Admin Lv.8',
        actorLevel: 8,
        action: 'delete_character_slot',
        targetId: targetUid,
        targetName: targetRec?.characterName || targetUid,
        summary: `ลบช่องตัวละคร ${slotId} ของบัญชี ${targetRec?.characterName || targetUid}`,
        details: `Deleted slot=${slotId} from Cloud SQL for uid=${targetUid}`,
        isSensitive: true,
      });
      res.json({ ok: true, message: `ลบช่องตัวละคร ${slotId} ออกจากฐานข้อมูลแล้ว`, auditEntry });
    } catch (error) {
      console.error('DELETE /api/admin/accounts/:uid/slots/:slotId failed:', error);
      res.status(503).json({ error: 'ไม่สามารถลบช่องตัวละครจากฐานข้อมูลได้' });
    }
  });

  app.delete('/api/admin/accounts/:uid', async (req, res) => {
    const auth = await extractFirebaseAuth(req);
    if (!auth || auth.adminLevel !== 8) {
      res.status(403).json({ error: 'เฉพาะ Admin Level 8 เท่านั้นที่ลบบัญชีออกจากฐานข้อมูลได้' });
      return;
    }
    const targetUid = typeof req.params.uid === 'string' ? req.params.uid.trim() : '';
    if (!VALID_UID_RE.test(targetUid)) {
      res.status(400).json({ error: 'UID เป้าหมายไม่ถูกต้อง' });
      return;
    }
    if (targetUid === auth.playerId) {
      res.status(400).json({ error: 'ไม่สามารถลบบัญชีเจ้าของ Project ของตนเองได้' });
      return;
    }

    try {
      const isStealthMember = Boolean(worldPresence?.hasMember(targetUid));
      const targetRec = playerRecords.get(targetUid);
      const targetLabel = targetRec?.characterName || targetUid;

      await deleteUserAccount(targetUid);

      if (isStealthMember) {
        worldPresence?.removeMemberByUid(targetUid);
        // Zero audit log when removing internal roster account
        res.json({ ok: true, message: `ลบบัญชี ${targetLabel} ออกจากฐานข้อมูลถาวรแล้ว` });
        return;
      }

      playerRecords.delete(targetUid);
      if (plazaPlayers.delete(targetUid)) {
        broadcastToPlaza({ type: 'plaza:left', playerId: targetUid });
      }
      adminRoles.delete(targetUid);
      adminRoleCache.delete(targetUid);
      mutedPlayers.delete(targetUid);
      if (bannedPlayers.delete(targetUid)) {
        savePersistedBans();
      }
      pendingMutations.delete(targetUid);

      sendToPlayer(targetUid, {
        type: 'moderation:kicked',
        reason: 'บัญชีและข้อมูลตัวละครนี้ถูกลบออกจากระบบโดยผู้ดูแลสูงสุด',
      });
      for (const client of wss.clients) {
        if (socketToPlayerId.get(client) === targetUid) {
          client.close(4002, 'Account deleted by Admin Lv.8');
        }
      }
      broadcastPresenceIfChanged();

      const actorRec = playerRecords.get(auth.playerId);
      const auditEntry = addAuditLog({
        actorId: auth.playerId,
        actorName: actorRec?.characterName || 'Admin Lv.8',
        actorLevel: 8,
        action: 'delete_account',
        targetId: targetUid,
        targetName: targetLabel,
        summary: `ลบบัญชีและตัวละครทั้งหมดของ ${targetLabel} ออกจากฐานข้อมูลถาวร`,
        details: `Deleted account uid=${targetUid} from Cloud SQL & runtime`,
        isSensitive: true,
      });

      res.json({
        ok: true,
        message: `ลบบัญชี ${targetLabel} และตัวละครทั้งหมดออกจากฐานข้อมูลถาวรแล้ว`,
        auditEntry,
      });
    } catch (error) {
      console.error('DELETE /api/admin/accounts/:uid failed:', error);
      res.status(503).json({ error: 'ไม่สามารถลบบัญชีออกจากฐานข้อมูลได้' });
    }
  });

  // ============================================================================
  // LEVEL 8 EXCLUSIVE STEALTH CONTROL ROUTES (404 FOR < LV.8, ZERO AUDIT LOGS)
  // ============================================================================
  const VALID_OUTFIT_ARCHETYPES = new Set(['peasant', 'official', 'cultivator', 'demonic', 'royal']);

  app.get('/api/admin/stealth/roster', async (req, res) => {
    const auth = await extractFirebaseAuth(req);
    if (!auth || auth.adminLevel !== 8) {
      res.status(404).json({ error: 'Not found' });
      return;
    }
    res.json({
      ok: true,
      roster: worldPresence ? worldPresence.listPuppetRoster() : [],
    });
  });

  app.post('/api/admin/stealth/control', async (req, res) => {
    const auth = await extractFirebaseAuth(req);
    if (!auth || auth.adminLevel !== 8) {
      res.status(404).json({ error: 'Not found' });
      return;
    }
    if (!worldPresence) {
      res.status(503).json({ error: 'Service unavailable' });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const uid = typeof body.uid === 'string' ? body.uid.trim() : '';
    const action = typeof body.action === 'string' ? body.action.trim() : '';
    if (!uid || !worldPresence.hasMember(uid)) {
      res.status(404).json({ error: 'ไม่พบเป้าหมายที่ระบุ' });
      return;
    }

    if (action === 'chat') {
      const channel: ChatChannel = isValidChannel(body.channel) ? body.channel : 'world';
      const message = typeof body.message === 'string' ? body.message.trim().slice(0, 200) : '';
      let sharedBadge = undefined;
      const shareKind = body.shareKind === 'item' || body.shareKind === 'technique' ? body.shareKind : null;
      const shareId = typeof body.shareId === 'string' ? body.shareId.trim() : '';
      if (shareKind === 'item' && shareId) {
        sharedBadge = buildSharedBadgeFromItem(shareId) || undefined;
      } else if (shareKind === 'technique' && shareId) {
        const shareLevel =
          typeof body.shareLevel === 'number' && Number.isFinite(body.shareLevel)
            ? Math.max(1, Math.min(10, Math.floor(body.shareLevel)))
            : 1;
        sharedBadge = buildSharedBadgeFromTechnique(shareId, shareLevel) || undefined;
      }

      const result = worldPresence.puppetSendChat(uid, channel, message, sharedBadge);
      if (!result.ok) {
        res.status(400).json({ error: result.error || 'ส่งข้อความไม่สำเร็จ' });
        return;
      }
      res.json({ ok: true, message: 'ส่งข้อความเรียบร้อยแล้ว', member: result.member });
      return;
    }

    if (action === 'use_item') {
      const itemId = typeof body.itemId === 'string' ? body.itemId.trim() : '';
      if (!itemId) {
        res.status(400).json({ error: 'กรุณาเลือกยาหรือไอเทมที่ต้องการใช้' });
        return;
      }
      const result = worldPresence.puppetUseItem(uid, itemId);
      if (!result.ok) {
        res.status(400).json({ error: result.message });
        return;
      }
      res.json({ ok: true, message: result.message, member: result.member });
      return;
    }

    if (action === 'equip_weapon') {
      const weaponId =
        typeof body.weaponId === 'string' && body.weaponId.trim() ? body.weaponId.trim() : null;
      const result = worldPresence.puppetEquipWeapon(uid, weaponId);
      if (!result.ok) {
        res.status(400).json({ error: result.message });
        return;
      }
      res.json({ ok: true, message: result.message, member: result.member });
      return;
    }

    if (action === 'set_outfit') {
      const outfitId = typeof body.outfitId === 'string' ? body.outfitId.trim() : '';
      if (!VALID_OUTFIT_ARCHETYPES.has(outfitId)) {
        res.status(400).json({ error: 'รูปแบบชุดที่ระบุไม่ถูกต้อง' });
        return;
      }
      const primaryColor = sanitizeHexColor(body.primaryColor);
      const secondaryColor = sanitizeHexColor(body.secondaryColor);
      const result = worldPresence.puppetSetOutfit(
        uid,
        outfitId as 'peasant' | 'official' | 'cultivator' | 'demonic' | 'royal',
        primaryColor,
        secondaryColor
      );
      res.json({ ok: true, message: result.message, member: result.member });
      return;
    }

    if (action === 'set_title') {
      const titleId =
        typeof body.titleId === 'string' && body.titleId.trim() ? body.titleId.trim() : null;
      const result = worldPresence.puppetSetTitle(uid, titleId);
      if (!result.ok) {
        res.status(400).json({ error: result.message });
        return;
      }
      res.json({ ok: true, message: result.message, member: result.member });
      return;
    }

    if (action === 'set_presence') {
      const result = worldPresence.puppetSetPresence(uid, {
        online: typeof body.online === 'boolean' ? body.online : undefined,
        inPlaza: typeof body.inPlaza === 'boolean' ? body.inPlaza : undefined,
        flyingSword: typeof body.flyingSword === 'boolean' ? body.flyingSword : undefined,
      });
      res.json({ ok: true, message: result.message, member: result.member });
      return;
    }

    res.status(400).json({ error: 'คำสั่งไม่ถูกต้อง' });
  });

  // ============================================================================
  // LEVEL 8 EXCLUSIVE SECRET POSSESSION ("โหมดสิงร่าง") — 404 FOR < LV.8, ZERO LOGS
  // ============================================================================
  app.get('/api/admin/stealth/possess/:uid/slots', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const auth = await extractFirebaseAuth(req);
    if (!auth || auth.adminLevel !== 8) {
      res.status(404).json({ error: 'Not found' });
      return;
    }

    const targetUid = typeof req.params.uid === 'string' ? req.params.uid.trim() : '';
    if (!targetUid || !PUBLIC_PLAYER_ID_RE.test(targetUid)) {
      res.status(400).json({ error: 'Invalid target uid' });
      return;
    }

    const isSynthetic = Boolean(worldPresence?.hasMember(targetUid));
    if (isSynthetic && worldPresence) {
      const botSlots = worldPresence.getMemberPossessionSlots(targetUid);
      const info = worldPresence.getMemberDisplayInfo(targetUid);
      res.json({
        ok: true,
        targetUid,
        isSynthetic: true,
        displayName: info?.displayName || playerRecords.get(targetUid)?.characterName || 'ผู้ฝึกตน',
        adminLevel: 0,
        slots: botSlots,
      });
      return;
    }

    try {
      const rows = await getUserSlots(targetUid);
      const liveRec = playerRecords.get(targetUid);
      res.json({
        ok: true,
        targetUid,
        isSynthetic: false,
        displayName: liveRec?.characterName || knownEmails.get(targetUid)?.split('@')[0] || 'ผู้ฝึกตน',
        adminLevel: adminRoles.get(targetUid) || 0,
        slots: rows,
      });
    } catch (error) {
      console.warn('GET /api/admin/stealth/possess/:uid/slots fallback:', error);
      const liveRec = playerRecords.get(targetUid);
      res.json({
        ok: true,
        targetUid,
        isSynthetic: false,
        displayName: liveRec?.characterName || 'ผู้ฝึกตน',
        adminLevel: adminRoles.get(targetUid) || 0,
        slots: [],
      });
    }
  });

  app.post('/api/admin/stealth/possess/:uid/slots/:slotId', async (req, res) => {
    const auth = await extractFirebaseAuth(req);
    if (!auth || auth.adminLevel !== 8) {
      res.status(404).json({ error: 'Not found' });
      return;
    }

    const targetUid = typeof req.params.uid === 'string' ? req.params.uid.trim() : '';
    const slotId = typeof req.params.slotId === 'string' ? req.params.slotId.trim() : '';
    if (!targetUid || !PUBLIC_PLAYER_ID_RE.test(targetUid) || !VALID_SLOTS.has(slotId)) {
      res.status(400).json({ error: 'Invalid target uid or slotId' });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    if (!body.saveData || typeof body.saveData !== 'object') {
      res.status(400).json({ error: 'Missing saveData payload' });
      return;
    }

    const saveData = body.saveData as Record<string, unknown>;
    if (worldPresence?.hasMember(targetUid)) {
      const ok = worldPresence.saveMemberPossessedSlot(
        targetUid,
        slotId as 'slot_1' | 'slot_2' | 'slot_3',
        saveData
      );
      if (!ok) {
        res.status(404).json({ error: 'Target not found' });
        return;
      }
      res.json({ ok: true, slotId });
      return;
    }

    try {
      const targetEmail = knownEmails.get(targetUid) || `${targetUid}@users.local`;
      const displayName =
        typeof body.displayName === 'string' && body.displayName.trim()
          ? body.displayName.trim().slice(0, 80)
          : playerRecords.get(targetUid)?.characterName || 'ผู้ฝึกตน';
      await getOrCreateUser(targetUid, targetEmail, displayName);

      const characterName =
        typeof body.characterName === 'string' && body.characterName.trim()
          ? body.characterName.trim().slice(0, 40)
          : 'ผู้ฝึกตน';
      const realmIndex =
        typeof body.realmIndex === 'number' && Number.isFinite(body.realmIndex)
          ? Math.max(0, Math.min(MAX_REALM_INDEX, Math.floor(body.realmIndex)))
          : 0;
      const realmName =
        typeof body.realmName === 'string' && body.realmName.trim()
          ? body.realmName.trim().slice(0, 80)
          : 'ชาวบ้านธรรมดา';
      const ageYears =
        typeof body.ageYears === 'number' && Number.isFinite(body.ageYears)
          ? Math.max(0, Math.min(500000, Math.floor(body.ageYears)))
          : 0;
      const title = typeof body.title === 'string' ? body.title.trim().slice(0, 80) : '';

      const saved = await upsertUserSlot(
        targetUid,
        slotId,
        characterName,
        realmIndex,
        realmName,
        ageYears,
        title,
        saveData
      );
      res.json({ ok: true, slot: saved });
    } catch (error) {
      console.error('POST /api/admin/stealth/possess/:uid/slots/:slotId failed:', error);
      res.status(503).json({ error: 'Database temporarily unavailable' });
    }
  });

  app.delete('/api/admin/stealth/possess/:uid/slots/:slotId', async (req, res) => {
    const auth = await extractFirebaseAuth(req);
    if (!auth || auth.adminLevel !== 8) {
      res.status(404).json({ error: 'Not found' });
      return;
    }

    const targetUid = typeof req.params.uid === 'string' ? req.params.uid.trim() : '';
    const slotId = typeof req.params.slotId === 'string' ? req.params.slotId.trim() : '';
    if (!targetUid || !PUBLIC_PLAYER_ID_RE.test(targetUid) || !VALID_SLOTS.has(slotId)) {
      res.status(400).json({ error: 'Invalid target uid or slotId' });
      return;
    }

    if (worldPresence?.hasMember(targetUid)) {
      worldPresence.deleteMemberPossessedSlot(targetUid, slotId as 'slot_1' | 'slot_2' | 'slot_3');
      res.json({ ok: true });
      return;
    }

    try {
      await deleteUserSlot(targetUid, slotId);
      res.json({ ok: true });
    } catch (error) {
      console.error('DELETE /api/admin/stealth/possess/:uid/slots/:slotId failed:', error);
      res.status(503).json({ error: 'Database temporarily unavailable' });
    }
  });

  app.post('/api/admin/stealth/possess/release', async (req, res) => {
    const auth = await extractFirebaseAuth(req);
    if (!auth || auth.adminLevel !== 8) {
      res.status(404).json({ error: 'Not found' });
      return;
    }
    const targetUid =
      typeof (req.body as Record<string, unknown> | undefined)?.uid === 'string'
        ? String((req.body as Record<string, unknown>).uid).trim()
        : '';
    if (targetUid && PUBLIC_PLAYER_ID_RE.test(targetUid)) {
      worldPresence?.setPossessed(targetUid, false);
    }
    res.json({ ok: true });
  });

  // ============================================================================
  // ADMIN PANEL PROTECTED ENDPOINTS (Firebase ID Token + Firestore Role RBAC)
  // ============================================================================
  app.get('/api/admin/staff-roster', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const auth = await extractFirebaseAuth(req);
    if (!auth || auth.adminLevel < 1) {
      res.status(403).json({ error: 'ต้องมีสิทธิ์ทีมงาน (Admin Level 1 ขึ้นไป)' });
      return;
    }

    // Ensure caller's own session is tracked and token is fresh
    staffTokens.set(auth.playerId, auth.rawToken);
    const callerRec = playerRecords.get(auth.playerId);
    staffActivity.markOnline(auth.playerId, {
      displayName: callerRec?.characterName || auth.email.split('@')[0] || 'ทีมงาน',
      characterName: callerRec?.characterName || '',
      adminLevel: auth.adminLevel,
    });

    // Pull authoritative staff list (/admins), owner config, and persisted daily presence (/staffPresence)
    const [adminDocs, presenceDocs, ownerFields] = await Promise.all([
      fetchFirestoreCollection('admins', auth.rawToken),
      fetchFirestoreCollection('staffPresence', auth.rawToken),
      fetchFirestoreDoc('config/owner', auth.rawToken).catch(() => null),
    ]);

    for (const pdoc of presenceDocs) {
      const snap = parseFirestoreStaffPresence(pdoc.id, pdoc.fields);
      if (snap) {
        staffActivity.hydrateFromCloudRecord(snap);
      }
    }

    const knownStaffMap = new Map<string, KnownStaffInput>();

    for (const adoc of adminDocs) {
      const uid =
        typeof adoc.fields.uid?.stringValue === 'string' ? adoc.fields.uid.stringValue : adoc.id;
      const rawLvl = parseFirestoreNumberField(adoc.fields.adminLevel);
      const lvl = rawLvl !== undefined ? Math.floor(rawLvl) : 0;
      if (!uid || lvl < 1 || lvl > 8) continue;
      adminRoles.set(uid, lvl as AdminLevel);
      const displayName =
        typeof adoc.fields.displayName?.stringValue === 'string'
          ? adoc.fields.displayName.stringValue
          : 'ทีมงาน';
      const liveRec = playerRecords.get(uid);
      knownStaffMap.set(uid, {
        uid,
        displayName,
        characterName: liveRec?.characterName || '',
        adminLevel: lvl,
        online: Boolean(liveRec?.online),
        lastSeenAt: liveRec?.lastSeenAt || null,
      });
    }

    // Ensure project owner from /config/owner is included even if /admins doc wasn't created yet
    const ownerUidFromDoc =
      typeof ownerFields?.ownerUid?.stringValue === 'string' ? ownerFields.ownerUid.stringValue : '';
    if (ownerUidFromDoc) {
      cachedOwnerUid = ownerUidFromDoc;
      if (!knownStaffMap.has(ownerUidFromDoc)) {
        const liveRec = playerRecords.get(ownerUidFromDoc);
        knownStaffMap.set(ownerUidFromDoc, {
          uid: ownerUidFromDoc,
          displayName: liveRec?.characterName || 'เจ้าของ Project',
          characterName: liveRec?.characterName || '',
          adminLevel: 8,
          online: Boolean(liveRec?.online),
          lastSeenAt: liveRec?.lastSeenAt || null,
        });
      }
    }

    // Also include runtime-known staff (e.g. bootstrap Lv.8 owner or recently appointed staff)
    for (const [uid, lvl] of adminRoles.entries()) {
      if (lvl < 1 || lvl > 8) continue;
      const liveRec = playerRecords.get(uid);
      const existing = knownStaffMap.get(uid);
      if (existing) {
        existing.adminLevel = Math.max(existing.adminLevel, lvl);
        if (liveRec?.characterName) existing.characterName = liveRec.characterName;
        if (liveRec?.online) existing.online = true;
        if (liveRec?.lastSeenAt) existing.lastSeenAt = liveRec.lastSeenAt;
      } else {
        knownStaffMap.set(uid, {
          uid,
          displayName: liveRec?.characterName || 'ทีมงาน',
          characterName: liveRec?.characterName || '',
          adminLevel: lvl,
          online: Boolean(liveRec?.online),
          lastSeenAt: liveRec?.lastSeenAt || null,
        });
      }
    }

    // Also include any staff stored in playerRecords
    for (const [uid, rec] of playerRecords.entries()) {
      if (rec.adminLevel < 1 || rec.adminLevel > 8) continue;
      const existing = knownStaffMap.get(uid);
      if (existing) {
        existing.adminLevel = Math.max(existing.adminLevel, rec.adminLevel);
        if (rec.characterName) existing.characterName = rec.characterName;
        if (rec.online) existing.online = true;
        if (rec.lastSeenAt) existing.lastSeenAt = rec.lastSeenAt;
      } else {
        knownStaffMap.set(uid, {
          uid,
          displayName: rec.characterName || 'ทีมงาน',
          characterName: rec.characterName || '',
          adminLevel: rec.adminLevel,
          online: Boolean(rec.online),
          lastSeenAt: rec.lastSeenAt || null,
        });
      }
    }

    // Sync caller's latest presence snapshot to Firestore in background
    const callerSync = staffActivity.getFirestoreSyncPayload(auth.playerId);
    if (callerSync) {
      void syncStaffPresenceToFirestore(auth.rawToken, callerSync);
    }

    const roster = staffActivity.buildRoster(Array.from(knownStaffMap.values()));
    res.json({
      ok: true,
      serverTime: new Date().toISOString(),
      staff: roster,
    });
  });

  // Strictly read-only live server runtime console monitor — Admin Lv.5+ ONLY
  app.get('/api/admin/console-logs', async (req, res) => {
    const auth = await extractFirebaseAuth(req);
    if (!auth || auth.adminLevel < 5) {
      res.status(403).json({
        ok: false,
        error: 'ต้องมีสิทธิ์ Admin Level 5 ขึ้นไปจึงจะเปิดดูหน้าต่าง CMD เซิร์ฟเวอร์ได้',
      });
      return;
    }

    const rawSince = Number(req.query.sinceSeq);
    const sinceSeq = Number.isFinite(rawSince) && rawSince > 0 ? Math.floor(rawSince) : 0;
    const rawLimit = Number(req.query.limit);
    const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(400, Math.floor(rawLimit)) : 250;

    const snapshot = serverConsoleBuffer.query({ sinceSeq, limit });
    const ver = getServerVersionPayload();
    res.json({
      ok: true,
      version: ver.version,
      uptimeSec: snapshot.uptimeSec,
      onlineCount: getOnlineCount(),
      latestSeq: snapshot.latestSeq,
      entries: snapshot.entries,
    });
  });

  // =========================================================================
  // GIFT CODE SYSTEM (Admin Lv.5+ create/manage, Authenticated Player redeem)
  // =========================================================================
  const giftRedeemRateMap = new Map<string, number[]>();

  app.get('/api/admin/gift-codes', async (req, res) => {
    const auth = await extractFirebaseAuth(req);
    if (!auth || auth.adminLevel < 5) {
      res.status(403).json({
        ok: false,
        error: 'ต้องมีสิทธิ์ Admin Level 5 ขึ้นไปจึงจะดูและจัดการโค้ดแจกของได้',
      });
      return;
    }

    const codes = await listGiftCodesFromStore();
    res.json({ ok: true, codes });
  });

  app.post('/api/admin/gift-codes', async (req, res) => {
    const auth = await extractFirebaseAuth(req);
    if (!auth || auth.adminLevel < 5) {
      res.status(403).json({
        ok: false,
        error: 'ต้องมีสิทธิ์ Admin Level 5 ขึ้นไปจึงจะสร้างโค้ดแจกของได้',
      });
      return;
    }

    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const actorRecord = playerRecords.get(auth.playerId);
    const actorName =
      actorRecord?.characterName ||
      (typeof body.actorName === 'string' && body.actorName.trim().slice(0, 60)) ||
      auth.email?.split('@')[0] ||
      `Admin Lv.${auth.adminLevel}`;

    const result = await createGiftCodeInStore(
      {
        code: typeof body.code === 'string' ? body.code : '',
        title: typeof body.title === 'string' ? body.title : undefined,
        description: typeof body.description === 'string' ? body.description : undefined,
        maxClaims: Number(body.maxClaims),
        silver: Number(body.silver ?? 0),
        spiritStones: Number(body.spiritStones ?? 0),
        fame: Number(body.fame ?? 0),
        items: Array.isArray(body.items) ? (body.items as Array<{ itemId: string; quantity: number }>) : [],
      },
      {
        uid: auth.playerId,
        name: actorName,
        adminLevel: auth.adminLevel,
      }
    );

    if (!result.ok) {
      res.status(result.status).json({ ok: false, error: result.error });
      return;
    }

    const summaryText = formatGiftCodeRewardSummary(result.record.rewards);
    addAuditLog({
      actorId: auth.playerId,
      actorName,
      actorLevel: auth.adminLevel,
      action: 'create_gift_code',
      targetId: result.record.code,
      targetName: result.record.title,
      summary: `สร้างโค้ดแจกของ ${result.record.code} (สูงสุด ${result.record.maxClaims} คน)`,
      details: `สร้างโค้ดแจกของ ${result.record.code} (สูงสุด ${result.record.maxClaims} คน) ของรางวัล: ${summaryText}`,
    });
    pushServerConsoleEvent(
      'SERVER',
      `[GiftCode] ${actorName} (Lv.${auth.adminLevel}) สร้างโค้ด "${result.record.code}" สูงสุด ${result.record.maxClaims} คน [${summaryText}]`,
      'event'
    );

    res.status(201).json({ ok: true, code: result.record });
  });

  app.patch('/api/admin/gift-codes/:code/toggle', async (req, res) => {
    const auth = await extractFirebaseAuth(req);
    if (!auth || auth.adminLevel < 5) {
      res.status(403).json({
        ok: false,
        error: 'ต้องมีสิทธิ์ Admin Level 5 ขึ้นไปจึงจะปรับสถานะโค้ดได้',
      });
      return;
    }

    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    if (typeof body.active !== 'boolean') {
      res.status(400).json({ ok: false, error: 'กรุณาระบุสถานะเปิด/ปิด (active) ให้ถูกต้อง' });
      return;
    }

    const result = await toggleGiftCodeInStore(req.params.code || '', body.active);
    if (!result.ok) {
      res.status(result.status).json({ ok: false, error: result.error });
      return;
    }

    const actorName =
      playerRecords.get(auth.playerId)?.characterName ||
      auth.email?.split('@')[0] ||
      `Admin Lv.${auth.adminLevel}`;
    addAuditLog({
      actorId: auth.playerId,
      actorName,
      actorLevel: auth.adminLevel,
      action: body.active ? 'enable_gift_code' : 'pause_gift_code',
      targetId: result.record.code,
      targetName: result.record.title,
      summary: `${body.active ? 'เปิดใช้งาน' : 'ระงับชั่วคราว'}โค้ดแจกของ ${result.record.code}`,
      details: `${body.active ? 'เปิดใช้งาน' : 'ระงับชั่วคราว'}โค้ดแจกของ ${result.record.code} (${result.record.title})`,
    });
    pushServerConsoleEvent(
      'SERVER',
      `[GiftCode] ${actorName} ${body.active ? 'เปิดใช้งาน' : 'ปิดชั่วคราว'}โค้ด "${result.record.code}"`,
      'event'
    );

    res.json({ ok: true, code: result.record });
  });

  app.delete('/api/admin/gift-codes/:code', async (req, res) => {
    const auth = await extractFirebaseAuth(req);
    if (!auth || auth.adminLevel < 5) {
      res.status(403).json({
        ok: false,
        error: 'ต้องมีสิทธิ์ Admin Level 5 ขึ้นไปจึงจะลบโค้ดได้',
      });
      return;
    }

    const rawCode = (req.params.code || '').trim().toUpperCase();
    const result = await deleteGiftCodeInStore(rawCode);
    if (!result.ok) {
      res.status(404).json({ ok: false, error: 'ไม่พบรหัสโค้ดนี้ในระบบ' });
      return;
    }

    const actorName =
      playerRecords.get(auth.playerId)?.characterName ||
      auth.email?.split('@')[0] ||
      `Admin Lv.${auth.adminLevel}`;
    addAuditLog({
      actorId: auth.playerId,
      actorName,
      actorLevel: auth.adminLevel,
      action: 'delete_gift_code',
      targetId: rawCode,
      summary: `ลบโค้ดแจกของ ${rawCode} ออกจากระบบ`,
      details: `ลบโค้ดแจกของ ${rawCode} ออกจากระบบถาวร`,
    });
    pushServerConsoleEvent('SERVER', `[GiftCode] ${actorName} ลบโค้ด "${rawCode}" ออกจากระบบ`, 'warn');

    res.json({ ok: true });
  });

  app.post('/api/gift-codes/redeem', async (req, res) => {
    const auth = await extractFirebaseAuth(req);
    if (!auth) {
      res.status(401).json({
        ok: false,
        error: 'กรุณาเข้าสู่ระบบบัญชีก่อนกรอกโค้ดรับของรางวัล',
      });
      return;
    }

    const ban = bannedPlayers.get(auth.playerId);
    if (ban && ban.banned && (!ban.expiresAt || new Date(ban.expiresAt).getTime() > Date.now())) {
      res.status(403).json({ ok: false, error: 'บัญชีนี้ถูกระงับการใช้งาน ไม่สามารถรับโค้ดได้' });
      return;
    }

    // Per-account rate limiting (max 12 attempts per 60 seconds)
    const now = Date.now();
    const recent = (giftRedeemRateMap.get(auth.playerId) || []).filter((ts) => now - ts < 60_000);
    if (recent.length >= 12) {
      res.status(429).json({
        ok: false,
        error: 'ท่านลองกรอกโค้ดถี่เกินไป กรุณารอสักครู่แล้วลองใหม่อีกครั้ง',
      });
      return;
    }
    recent.push(now);
    giftRedeemRateMap.set(auth.playerId, recent);

    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const rawCode = typeof body.code === 'string' ? body.code : '';
    const claimerName =
      (typeof body.characterName === 'string' && body.characterName.trim().slice(0, 60)) ||
      playerRecords.get(auth.playerId)?.characterName ||
      auth.email?.split('@')[0] ||
      'ผู้ฝึกตน';

    const result = await redeemGiftCodeInStore(rawCode, {
      uid: auth.playerId,
      name: claimerName,
    });

    if (!result.ok) {
      res.status(result.status).json({ ok: false, error: result.error });
      return;
    }

    pushServerConsoleEvent(
      'SERVER',
      `[GiftCode] ${claimerName} ใช้โค้ด "${result.code}" รับของรางวัลสำเร็จ (เหลือสิทธิ์ ${result.remaining} คน)`,
      'event'
    );

    res.json({
      ok: true,
      code: result.code,
      title: result.title,
      rewards: result.rewards,
      remaining: result.remaining,
    });
  });

  app.get('/api/admin/players', async (req, res) => {
    const auth = await extractFirebaseAuth(req);
    if (!auth || auth.adminLevel < 2) {
      res.status(403).json({ error: 'ต้องมีสิทธิ์ Admin Level 2 ขึ้นไป' });
      return;
    }

    const withProof = (p: PlayerRecord) => {
      const proof = worldPresence?.getMemberAccountProof(p.playerId);
      return proof ? { ...p, accountProof: proof } : p;
    };

    const all = Array.from(playerRecords.values());

    // Level 2: Strictly self only
    if (auth.adminLevel === 2) {
      res.json({
        players: all.filter((p) => p.playerId === auth.playerId).map(withProof),
        inspectionScope: 'self',
      });
      return;
    }

    // Level 3 & 4: Basic inspection (cannot see Level 5+ private details)
    if (auth.adminLevel <= 4) {
      const sanitized = all.map((p) => {
        if (p.adminLevel >= 5 && p.playerId !== auth.playerId) {
          return {
            ...p,
            stats: { body: 0, wisdom: 0, mind: 0, charm: 0, luck: 0 },
            silver: 0,
            spiritStones: 0,
            fame: 0,
            qi: 0,
          };
        }
        return withProof(p);
      });
      res.json({
        players: sanitized,
        inspectionScope: auth.adminLevel === 3 ? 'players_basic' : 'mod_basic',
      });
      return;
    }

    // Level 5-8: Full detailed inspection
    res.json({
      players: all.map(withProof),
      inspectionScope: 'full',
    });
  });

  // ============================================================================
  // AUTONOMOUS BOT PLAYTEST QA REPORTS & CODEBASE INSPECTOR ROUTES (LV.8 ONLY)
  // ============================================================================
  const sanitizeIncomingQaReport = (raw: unknown): BotQaReport | undefined => {
    if (!raw || typeof raw !== 'object') return undefined;
    const obj = raw as Record<string, unknown>;
    const id = typeof obj.id === 'string' ? obj.id.trim().slice(0, 128) : '';
    const title = typeof obj.title === 'string' ? obj.title.trim().slice(0, 200) : '';
    if (!id || !/^[a-zA-Z0-9_-]+$/.test(id) || !title) return undefined;
    const kind =
      obj.kind === 'bug' || obj.kind === 'balance' || obj.kind === 'feature_request'
        ? obj.kind
        : 'feature_request';
    const severity =
      obj.severity === 'high' || obj.severity === 'medium' || obj.severity === 'low'
        ? obj.severity
        : 'medium';
    const status =
      obj.status === 'new' ||
      obj.status === 'acknowledged' ||
      obj.status === 'resolved' ||
      obj.status === 'dismissed'
        ? obj.status
        : 'new';
    const relatedFiles = Array.isArray(obj.relatedFiles)
      ? obj.relatedFiles
          .filter((f): f is string => typeof f === 'string' && f.trim().length > 0)
          .map((f) => f.trim().slice(0, 160))
          .slice(0, 12)
      : [];
    const nowIso = new Date().toISOString();
    return {
      id,
      kind,
      severity,
      status,
      reporterUid:
        typeof obj.reporterUid === 'string' && obj.reporterUid.trim()
          ? obj.reporterUid.trim().slice(0, 128)
          : 'bot_qa',
      reporterName:
        typeof obj.reporterName === 'string' && obj.reporterName.trim()
          ? obj.reporterName.trim().slice(0, 80)
          : 'บอทผู้ทดสอบ',
      reporterRealm:
        typeof obj.reporterRealm === 'string' && obj.reporterRealm.trim()
          ? obj.reporterRealm.trim().slice(0, 80)
          : 'ชาวบ้านธรรมดา',
      title,
      summary:
        typeof obj.summary === 'string' && obj.summary.trim()
          ? obj.summary.trim().slice(0, 1200)
          : title,
      evidence:
        typeof obj.evidence === 'string' && obj.evidence.trim()
          ? obj.evidence.trim().slice(0, 1600)
          : 'บันทึกถาวรจากฐานข้อมูล',
      suggestedFix:
        typeof obj.suggestedFix === 'string' && obj.suggestedFix.trim()
          ? obj.suggestedFix.trim().slice(0, 1200)
          : 'ตรวจสอบและปรับปรุงตามรายละเอียด',
      relatedFiles,
      monthsSimulated:
        typeof obj.monthsSimulated === 'number' && Number.isFinite(obj.monthsSimulated)
          ? Math.max(0, Math.min(100000, Math.floor(obj.monthsSimulated)))
          : 0,
      adminNote:
        typeof obj.adminNote === 'string' && obj.adminNote.trim()
          ? obj.adminNote.trim().slice(0, 260)
          : undefined,
      createdAt:
        typeof obj.createdAt === 'string' && !Number.isNaN(new Date(obj.createdAt).getTime())
          ? obj.createdAt
          : nowIso,
      updatedAt:
        typeof obj.updatedAt === 'string' && !Number.isNaN(new Date(obj.updatedAt).getTime())
          ? obj.updatedAt
          : nowIso,
    };
  };

  app.get('/api/admin/bot-qa/reports', async (req, res) => {
    const auth = await extractFirebaseAuth(req);
    if (!auth || auth.adminLevel !== 8) {
      res.status(403).json({ error: 'เฉพาะสิทธิ์ผู้สร้างระบบ Level 8 เท่านั้น' });
      return;
    }
    if (!worldPresence) {
      res.status(503).json({ error: 'ระบบ QA บอทยังไม่พร้อมทำงาน' });
      return;
    }
    await worldPresence.ensureQaHydrated();
    res.json({
      ok: true,
      ...worldPresence.getBotQaOverview(),
    });
  });

  app.post('/api/admin/bot-qa/run', async (req, res) => {
    const auth = await extractFirebaseAuth(req);
    if (!auth || auth.adminLevel !== 8) {
      res.status(403).json({ error: 'เฉพาะสิทธิ์ผู้สร้างระบบ Level 8 เท่านั้น' });
      return;
    }
    if (!worldPresence) {
      res.status(503).json({ error: 'ระบบ QA บอทยังไม่พร้อมทำงาน' });
      return;
    }
    const rawMonths = Number(req.body?.monthsPerBot);
    const monthsPerBot = Number.isFinite(rawMonths) ? Math.max(6, Math.min(36, Math.floor(rawMonths))) : 18;
    const outcome = await worldPresence.triggerBotQaRun(monthsPerBot);
    if (outcome.busy) {
      res.status(409).json({ error: 'บอทกำลังทดลองเล่นและวิเคราะห์ระบบอยู่ กรุณารอสักครู่' });
      return;
    }
    res.json({
      ok: true,
      addedCount: outcome.addedCount,
      runSummary: outcome.result
        ? {
            ranAt: outcome.result.ranAt,
            botsTested: outcome.result.telemetries.length,
            monthsSimulated: outcome.result.telemetries.reduce((s, t) => s + t.monthsPlayed, 0),
            filesInspected: outcome.result.filesInspected.length,
            newReports: outcome.result.reportsGenerated.length,
          }
        : null,
      overview: worldPresence.getBotQaOverview(),
    });
  });

  app.post('/api/admin/bot-qa/sync', async (req, res) => {
    const auth = await extractFirebaseAuth(req);
    if (!auth || auth.adminLevel !== 8) {
      res.status(403).json({ error: 'เฉพาะสิทธิ์ผู้สร้างระบบ Level 8 เท่านั้น' });
      return;
    }
    if (!worldPresence) {
      res.status(503).json({ error: 'ระบบ QA บอทยังไม่พร้อมทำงาน' });
      return;
    }
    const incomingList = Array.isArray(req.body?.reports) ? req.body.reports.slice(0, 100) : [];
    const sanitized = incomingList
      .map((item: unknown) => sanitizeIncomingQaReport(item))
      .filter((item: BotQaReport | undefined): item is BotQaReport => Boolean(item));
    const syncedCount = await worldPresence.syncBotQaReportsFromClient(sanitized);
    res.json({
      ok: true,
      syncedCount,
      overview: worldPresence.getBotQaOverview(),
    });
  });

  app.patch('/api/admin/bot-qa/reports/:id', async (req, res) => {
    const auth = await extractFirebaseAuth(req);
    if (!auth || auth.adminLevel !== 8) {
      res.status(403).json({ error: 'เฉพาะสิทธิ์ผู้สร้างระบบ Level 8 เท่านั้น' });
      return;
    }
    if (!worldPresence) {
      res.status(503).json({ error: 'ระบบ QA บอทยังไม่พร้อมทำงาน' });
      return;
    }
    const reportId = String(req.params.id || '').trim();
    const status = String(req.body?.status || '').trim();
    const adminNote = typeof req.body?.adminNote === 'string' ? req.body.adminNote : undefined;
    const fallbackReport = sanitizeIncomingQaReport(req.body?.report);
    if (!['new', 'acknowledged', 'resolved', 'dismissed'].includes(status)) {
      res.status(400).json({ error: 'สถานะรายงานไม่ถูกต้อง' });
      return;
    }
    const updated = await worldPresence.updateBotQaReportStatus(
      reportId,
      status as 'new' | 'acknowledged' | 'resolved' | 'dismissed',
      adminNote,
      fallbackReport
    );
    if (!updated) {
      res.status(404).json({ error: 'ไม่พบรายงาน QA ที่ระบุ' });
      return;
    }
    res.json({ ok: true, report: updated });
  });

  app.delete('/api/admin/bot-qa/reports/:id', async (req, res) => {
    const auth = await extractFirebaseAuth(req);
    if (!auth || auth.adminLevel !== 8) {
      res.status(403).json({ error: 'เฉพาะสิทธิ์ผู้สร้างระบบ Level 8 เท่านั้น' });
      return;
    }
    if (!worldPresence) {
      res.status(503).json({ error: 'ระบบ QA บอทยังไม่พร้อมทำงาน' });
      return;
    }
    const reportId = String(req.params.id || '').trim();
    const removed = await worldPresence.deleteBotQaReport(reportId);
    if (!removed) {
      res.status(404).json({ error: 'ไม่พบรายงาน QA ที่ต้องการลบ' });
      return;
    }
    res.json({ ok: true });
  });

  app.get('/api/admin/logs', async (req, res) => {
    const auth = await extractFirebaseAuth(req);
    if (!auth || auth.adminLevel < 4) {
      res.status(403).json({ error: 'ต้องมีสิทธิ์ Admin Level 4 ขึ้นไปจึงจะดู Log ได้' });
      return;
    }

    if (auth.adminLevel === 4) {
      const basicLogs = auditLogs
        .filter((log) => !log.isSensitive && log.actorLevel <= 4)
        .slice(0, 40)
        .map((log) => ({
          id: log.id,
          timestamp: log.timestamp,
          actorId: log.actorId,
          actorName: log.actorName,
          actorLevel: log.actorLevel,
          action: log.action,
          targetName: log.targetName,
          summary: log.summary,
        }));
      res.json({ logs: basicLogs, detailed: false });
      return;
    }

    res.json({ logs: auditLogs, detailed: true });
  });

  app.post('/api/admin/appoint', async (req, res) => {
    const auth = await extractFirebaseAuth(req);
    if (!auth || auth.adminLevel < 6) {
      res.status(403).json({ error: 'เฉพาะ Admin Level 6 ขึ้นไปเท่านั้นที่แต่งตั้ง Admin ได้' });
      return;
    }

    const { targetId, newLevel, targetDisplayName } = (req.body || {}) as Record<string, unknown>;
    const cleanTargetId = typeof targetId === 'string' ? targetId.trim() : '';
    const cleanTargetDisplay =
      typeof targetDisplayName === 'string' ? targetDisplayName.trim().slice(0, 80) : '';
    const requestedLevel = typeof newLevel === 'number' ? Math.floor(newLevel) : -1;

    if (!cleanTargetId || requestedLevel < 0 || requestedLevel > 8) {
      res.status(400).json({ error: 'ข้อมูลเป้าหมายหรือระดับ Admin ไม่ถูกต้อง' });
      return;
    }

    const maxAppointable = auth.adminLevel === 6 ? 5 : auth.adminLevel === 7 ? 6 : 7;
    if (requestedLevel > maxAppointable) {
      res.status(403).json({
        error: `Admin Level ${auth.adminLevel} สามารถแต่งตั้งได้สูงสุดถึง Level ${maxAppointable}`,
      });
      return;
    }

    if (cleanTargetId === auth.playerId && auth.adminLevel === 8) {
      res.status(400).json({ error: 'ไม่สามารถลดระดับเจ้าของ Project ของตนเองได้' });
      return;
    }

    // Read target's authoritative level from Firestore (post client-write or current)
    const cachedPrevLevel = adminRoles.get(cleanTargetId) || 0;
    const levelVal = requestedLevel as AdminLevel;

    if (levelVal === 0) {
      adminRoles.delete(cleanTargetId);
      adminRoleCache.set(cleanTargetId, { level: 0, expiresAt: Date.now() + ADMIN_ROLE_CACHE_TTL_MS });
      staffActivity.removeStaff(cleanTargetId);
    } else {
      adminRoles.set(cleanTargetId, levelVal);
      adminRoleCache.set(cleanTargetId, {
        level: levelVal,
        expiresAt: Date.now() + ADMIN_ROLE_CACHE_TTL_MS,
      });
      const recForStaff = playerRecords.get(cleanTargetId);
      staffActivity.upsertAppointedStaff(cleanTargetId, {
        displayName: cleanTargetDisplay || recForStaff?.characterName || undefined,
        characterName: recForStaff?.characterName || '',
        adminLevel: levelVal,
      });
    }

    const targetRec = playerRecords.get(cleanTargetId);
    if (targetRec) {
      targetRec.adminLevel = levelVal;
      worldPresence?.notePlayerProfile(cleanTargetId, targetRec.characterName, levelVal);
    } else {
      worldPresence?.notePlayerProfile(cleanTargetId, cleanTargetId, levelVal);
    }

    sendToPlayer(cleanTargetId, {
      type: 'admin:role_sync',
      adminLevel: levelVal,
    });

    const actorRec = playerRecords.get(auth.playerId);
    const auditEntry = addAuditLog({
      actorId: auth.playerId,
      actorName: actorRec?.characterName || auth.playerId,
      actorLevel: auth.adminLevel,
      action: 'appoint_admin',
      targetId: cleanTargetId,
      targetName: targetRec?.characterName || cleanTargetId,
      summary: `แต่งตั้ง ${targetRec?.characterName || cleanTargetId} เป็น Level ${levelVal}`,
      details: `ปรับสิทธิ์ Admin จาก Lv.${cachedPrevLevel} -> Lv.${levelVal}`,
      isSensitive: true,
    });

    res.json({
      ok: true,
      targetId: cleanTargetId,
      newLevel: levelVal,
      auditEntry,
    });
  });

  app.post('/api/admin/action', async (req, res) => {
    const auth = await extractFirebaseAuth(req);
    if (!auth || auth.adminLevel < 2) {
      res.status(403).json({ error: 'ไม่มีสิทธิ์ใช้งานแผงควบคุม Admin' });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const actionType = typeof body.actionType === 'string' ? body.actionType : '';
    const targetId =
      typeof body.targetId === 'string' && body.targetId.trim()
        ? body.targetId.trim()
        : auth.playerId;

    const actorRec = playerRecords.get(auth.playerId);
    const actorName = actorRec?.characterName || `Admin Lv.${auth.adminLevel}`;
    const targetRec = playerRecords.get(targetId);
    const targetLevel = await fetchFirestoreAdminLevel(
      targetId,
      auth.rawToken,
      knownEmails.get(targetId) || ''
    );

    // 1. Global Announcement (Level 4+)
    if (actionType === 'announce') {
      if (auth.adminLevel < 4) {
        res.status(403).json({ error: 'ต้องมีสิทธิ์ Admin Level 4 ขึ้นไปจึงจะประกาศได้' });
        return;
      }
      const message = typeof body.message === 'string' ? body.message.trim().slice(0, 220) : '';
      if (!message) {
        res.status(400).json({ error: 'กรุณากรอกข้อความประกาศ' });
        return;
      }
      broadcast({
        type: 'admin:announce',
        announcement: {
          id: `ann_${Date.now()}`,
          authorName: actorName,
          authorLevel: auth.adminLevel,
          message,
          createdAt: new Date().toISOString(),
        },
      });
      const auditEntry = addAuditLog({
        actorId: auth.playerId,
        actorName,
        actorLevel: auth.adminLevel,
        action: 'announce',
        summary: `ประกาศทั่วโลก: ${message}`,
        details: `ประกาศจาก ${actorName} (Lv.${auth.adminLevel}): ${message}`,
      });
      res.json({ ok: true, message: 'ส่งประกาศทั่วทวีปแล้ว', auditEntry });
      return;
    }

    // 2. Profile Edit (Lv.2 self only; Lv.3 non-admins + self; Lv.4-7 lower than self + self; Lv.8 any)
    if (actionType === 'edit_profile') {
      if (auth.adminLevel === 2 && targetId !== auth.playerId) {
        res.status(403).json({ error: 'Admin Level 2 แก้ไขได้เฉพาะข้อมูลของตนเองเท่านั้น' });
        return;
      }
      if (auth.adminLevel === 3 && targetId !== auth.playerId && targetLevel >= 1) {
        res.status(403).json({ error: 'Admin Level 3 ไม่สามารถแก้ไขข้อมูลของ Admin ท่านอื่นได้' });
        return;
      }
      if (
        auth.adminLevel >= 4 &&
        auth.adminLevel < 7 &&
        targetId !== auth.playerId &&
        targetLevel >= auth.adminLevel
      ) {
        res.status(403).json({ error: 'ไม่สามารถแก้ไขข้อมูล Admin ที่ระดับเท่ากันหรือสูงกว่าได้' });
        return;
      }
      if (auth.adminLevel === 7 && targetId !== auth.playerId && targetLevel >= 8) {
        res.status(403).json({ error: 'ไม่สามารถแก้ไขข้อมูลเจ้าของ Project (Level 8) ได้' });
        return;
      }

      const mutation: Record<string, unknown> = {
        type: 'edit_profile',
        byAdminName: actorName,
        stats: body.stats ? sanitizeStats(body.stats) : undefined,
        silver: typeof body.silver === 'number' ? body.silver : undefined,
        spiritStones: typeof body.spiritStones === 'number' ? body.spiritStones : undefined,
        fame: typeof body.fame === 'number' ? body.fame : undefined,
        health: typeof body.health === 'number' ? body.health : undefined,
        maxHealth: typeof body.maxHealth === 'number' ? body.maxHealth : undefined,
        qi: typeof body.qi === 'number' ? body.qi : undefined,
      };
      queueOrApplyMutation(targetId, mutation);

      const auditEntry = addAuditLog({
        actorId: auth.playerId,
        actorName,
        actorLevel: auth.adminLevel,
        action: 'edit_profile',
        targetId,
        targetName: targetRec?.characterName || targetId,
        summary: `แก้ไขข้อมูลตัวละครของ ${targetRec?.characterName || targetId}`,
        details: JSON.stringify(mutation),
      });
      res.json({ ok: true, message: 'บันทึกการแก้ไขข้อมูลตัวละครแล้ว', auditEntry });
      return;
    }

    // 3. Spawn Items (Level 4 - 8)
    if (actionType === 'spawn_item') {
      if (auth.adminLevel < 4) {
        res.status(403).json({ error: 'ต้องมีสิทธิ์ Admin Level 4 ขึ้นไปจึงจะเสกไอเทมได้' });
        return;
      }
      if (
        auth.adminLevel < 7 &&
        targetId !== auth.playerId &&
        targetLevel >= auth.adminLevel
      ) {
        res.status(403).json({ error: 'ไม่สามารถเสกของให้ Admin ที่ระดับเท่ากันหรือสูงกว่าได้' });
        return;
      }
      if (auth.adminLevel === 7 && targetId !== auth.playerId && targetLevel >= 8) {
        res.status(403).json({ error: 'ไม่สามารถเสกของให้เจ้าของ Project (Level 8) ได้' });
        return;
      }
      const itemId = typeof body.itemId === 'string' ? body.itemId.trim() : '';
      const quantity =
        typeof body.quantity === 'number' ? Math.max(1, Math.min(99, Math.floor(body.quantity))) : 1;
      if (!itemId) {
        res.status(400).json({ error: 'กรุณาเลือกไอเทม' });
        return;
      }

      queueOrApplyMutation(targetId, {
        type: 'spawn_item',
        itemId,
        quantity,
        byAdminName: actorName,
      });

      const auditEntry = addAuditLog({
        actorId: auth.playerId,
        actorName,
        actorLevel: auth.adminLevel,
        action: 'spawn_item',
        targetId,
        targetName: targetRec?.characterName || targetId,
        summary: `เสกไอเทม ${itemId} x${quantity} ให้ ${targetRec?.characterName || targetId}`,
        details: `Item=${itemId}, Qty=${quantity}`,
      });
      res.json({ ok: true, message: 'เสกไอเทมเรียบร้อยแล้ว', auditEntry });
      return;
    }

    // 3b. Set Character Age / Life Stage (Level 4 - 8)
    if (actionType === 'set_age_stage') {
      if (auth.adminLevel < 4) {
        res.status(403).json({ error: 'ต้องมีสิทธิ์ Admin Level 4 ขึ้นไปจึงจะปรับช่วงอายุตัวละครได้' });
        return;
      }
      if (
        auth.adminLevel < 7 &&
        targetId !== auth.playerId &&
        targetLevel >= auth.adminLevel
      ) {
        res.status(403).json({ error: 'ไม่สามารถปรับช่วงอายุของ Admin ที่ระดับเท่ากันหรือสูงกว่าได้' });
        return;
      }
      if (auth.adminLevel === 7 && targetId !== auth.playerId && targetLevel >= 8) {
        res.status(403).json({ error: 'ไม่สามารถปรับช่วงอายุของเจ้าของ Project (Level 8) ได้' });
        return;
      }

      const rawAge = typeof body.ageYears === 'number' && Number.isFinite(body.ageYears)
        ? Math.max(0, Math.min(999, Math.floor(body.ageYears)))
        : null;
      if (rawAge === null) {
        res.status(400).json({ error: 'กรุณาระบุอายุที่ถูกต้อง (0–999 ปี)' });
        return;
      }

      const stageLabel =
        rawAge <= 2
          ? 'วัยทารก'
          : rawAge <= 8
            ? 'วัยเด็ก'
            : rawAge <= 15
              ? 'วัยเยาว์'
              : rawAge >= 55
                ? 'วัยชรา'
                : 'วัยผู้ใหญ่';

      queueOrApplyMutation(targetId, {
        type: 'set_age_stage',
        ageYears: rawAge,
        ageMonths: 0,
        byAdminName: actorName,
      });

      const auditEntry = addAuditLog({
        actorId: auth.playerId,
        actorName,
        actorLevel: auth.adminLevel,
        action: 'set_age_stage',
        targetId,
        targetName: targetRec?.characterName || targetId,
        summary: `ปรับอายุของ ${targetRec?.characterName || targetId} เป็น ${rawAge} ปี (${stageLabel})`,
        details: `Age=${rawAge} (${stageLabel})`,
      });
      res.json({ ok: true, message: `ปรับอายุตัวละครเป็น ${rawAge} ปี (${stageLabel}) เรียบร้อยแล้ว`, auditEntry });
      return;
    }

    // 4. Moderation: Mute / Unmute / Kick / Ban / Unban (Level 4 - 8)
    if (
      actionType === 'mute' ||
      actionType === 'unmute' ||
      actionType === 'kick' ||
      actionType === 'ban' ||
      actionType === 'unban'
    ) {
      if (auth.adminLevel < 4) {
        res.status(403).json({ error: 'ต้องมีสิทธิ์ Admin Level 4 ขึ้นไป' });
        return;
      }
      if (targetId === auth.playerId) {
        res.status(400).json({ error: 'ไม่สามารถลงโทษตนเองได้' });
        return;
      }
      if (auth.adminLevel < 7 && targetLevel >= auth.adminLevel) {
        res.status(403).json({ error: 'ไม่สามารถลงโทษ Admin ที่ระดับเท่ากันหรือสูงกว่าได้' });
        return;
      }
      if (auth.adminLevel === 7 && targetLevel >= 8) {
        res.status(403).json({ error: 'ไม่สามารถลงโทษเจ้าของ Project (Level 8) ได้' });
        return;
      }

      if (actionType === 'mute') {
        const minutes =
          typeof body.minutes === 'number' ? Math.max(1, Math.min(1440, Math.floor(body.minutes))) : 5;
        const until = Date.now() + minutes * 60 * 1000;
        mutedPlayers.set(targetId, until);
        if (targetRec) targetRec.mutedUntil = until;
        sendToPlayer(targetId, {
          type: 'moderation:status',
          adminLevel: targetLevel,
          mutedUntil: until,
          banned: Boolean(getActiveBan(targetId)),
        });
        const auditEntry = addAuditLog({
          actorId: auth.playerId,
          actorName,
          actorLevel: auth.adminLevel,
          action: 'mute',
          targetId,
          targetName: targetRec?.characterName || targetId,
          summary: `ปิดเสียงแชท ${targetRec?.characterName || targetId} เป็นเวลา ${minutes} นาที`,
          details: `Muted until ${new Date(until).toISOString()}`,
        });
        res.json({ ok: true, message: `หมดเวลาแชท ${minutes} นาทีเรียบร้อย`, auditEntry });
        return;
      }

      if (actionType === 'unmute') {
        mutedPlayers.delete(targetId);
        if (targetRec) targetRec.mutedUntil = null;
        sendToPlayer(targetId, {
          type: 'moderation:status',
          adminLevel: targetLevel,
          mutedUntil: null,
          banned: Boolean(getActiveBan(targetId)),
        });
        const auditEntry = addAuditLog({
          actorId: auth.playerId,
          actorName,
          actorLevel: auth.adminLevel,
          action: 'unmute',
          targetId,
          targetName: targetRec?.characterName || targetId,
          summary: `ปลดหมดเวลาแชท ${targetRec?.characterName || targetId}`,
          details: 'Unmuted chat',
        });
        res.json({ ok: true, message: 'ปลดปิดเสียงแชทแล้ว', auditEntry });
        return;
      }

      if (actionType === 'kick') {
        if (worldPresence?.hasMember(targetId)) {
          worldPresence.handleAdminKick(targetId);
        }
        sendToPlayer(targetId, {
          type: 'moderation:kicked',
          reason:
            typeof body.reason === 'string' && body.reason.trim()
              ? body.reason.trim().slice(0, 140)
              : `ถูกเชิญออกจากเซิร์ฟเวอร์โดย ${actorName}`,
        });
        for (const client of wss.clients) {
          if (socketToPlayerId.get(client) === targetId) {
            client.close(4001, 'Kicked by Admin');
          }
        }
        const auditEntry = addAuditLog({
          actorId: auth.playerId,
          actorName,
          actorLevel: auth.adminLevel,
          action: 'kick',
          targetId,
          targetName: targetRec?.characterName || targetId,
          summary: `เตะผู้เล่น ${targetRec?.characterName || targetId}`,
          details: `Kicked by ${actorName}`,
        });
        res.json({ ok: true, message: 'เตะผู้เล่นออกจากห้องแล้ว', auditEntry });
        return;
      }

      if (actionType === 'ban') {
        const reason =
          typeof body.reason === 'string' && body.reason.trim()
            ? body.reason.trim().slice(0, 160)
            : `ละเมิดกฎยุทธภพ (ดำเนินการโดย ${actorName})`;
        const hoursRaw =
          typeof body.durationHours === 'number' && Number.isFinite(body.durationHours)
            ? Math.max(0, Math.floor(body.durationHours))
            : 0;
        const durationLabel =
          hoursRaw === 0
            ? 'ถาวร'
            : hoursRaw >= 24 && hoursRaw % 24 === 0
              ? `${hoursRaw / 24} วัน`
              : `${hoursRaw} ชั่วโมง`;
        const nowIso = new Date().toISOString();
        const expiresAt =
          hoursRaw > 0 ? new Date(Date.now() + hoursRaw * 60 * 60 * 1000).toISOString() : null;

        const banInfo: ServerBanInfo = {
          banned: true,
          reason,
          durationLabel,
          bannedAt: nowIso,
          expiresAt,
          bannedBy: actorName,
        };
        bannedPlayers.set(targetId, banInfo);
        savePersistedBans();
        if (targetRec) targetRec.banned = true;

        sendToPlayer(targetId, {
          type: 'moderation:banned',
          banInfo,
          reason,
        });
        queueOrApplyMutation(targetId, {
          type: 'ban_state',
          banInfo,
          byAdminName: actorName,
        });

        const auditEntry = addAuditLog({
          actorId: auth.playerId,
          actorName,
          actorLevel: auth.adminLevel,
          action: 'ban',
          targetId,
          targetName: targetRec?.characterName || targetId,
          summary: `แบนผู้เล่น ${targetRec?.characterName || targetId} (${durationLabel})`,
          details: `Reason=${reason}; Duration=${durationLabel}`,
          isSensitive: true,
        });
        res.json({ ok: true, message: `แบนผู้เล่นเรียบร้อยแล้ว (${durationLabel})`, auditEntry });
        return;
      }

      if (actionType === 'unban') {
        bannedPlayers.delete(targetId);
        savePersistedBans();
        if (targetRec) targetRec.banned = false;
        sendToPlayer(targetId, {
          type: 'moderation:status',
          adminLevel: targetLevel,
          mutedUntil: mutedPlayers.get(targetId) || null,
          banned: false,
        });
        queueOrApplyMutation(targetId, {
          type: 'ban_state',
          banInfo: null,
          byAdminName: actorName,
        });
        const auditEntry = addAuditLog({
          actorId: auth.playerId,
          actorName,
          actorLevel: auth.adminLevel,
          action: 'unban',
          targetId,
          targetName: targetRec?.characterName || targetId,
          summary: `ปลดแบน ${targetRec?.characterName || targetId}`,
          details: `Unbanned by ${actorName}`,
          isSensitive: true,
        });
        res.json({ ok: true, message: 'ปลดแบนผู้เล่นเรียบร้อยแล้ว', auditEntry });
        return;
      }
    }

    // 5. Supreme Admin Level 7-8 Spawns (Realm, Official Rank, Spirit Root, Technique, Title, Visual Effect, Origin)
    if (
      actionType === 'spawn_realm' ||
      actionType === 'spawn_official_rank' ||
      actionType === 'spawn_spirit_root' ||
      actionType === 'spawn_technique' ||
      actionType === 'spawn_title' ||
      actionType === 'spawn_effect' ||
      actionType === 'set_origin'
    ) {
      if (auth.adminLevel < 7) {
        res.status(403).json({
          error: 'เฉพาะผู้บริหารระดับสูง (Admin Level 7–8) เท่านั้นที่เสกระดับพลัง ยศขุนนาง รากปราณ เคล็ดวิชา ฉายา เอฟเฟค และปรับชาติกำเนิดได้',
        });
        return;
      }
      if (auth.adminLevel === 7 && targetId !== auth.playerId && targetLevel >= 8) {
        res.status(403).json({ error: 'ไม่สามารถปรับแต่งข้อมูลเจ้าของ Project (Level 8) ได้' });
        return;
      }

      const mutation: Record<string, unknown> = {
        type: actionType,
        byAdminName: actorName,
      };
      if (actionType === 'spawn_realm') {
        mutation.realmIndex =
          typeof body.realmIndex === 'number'
            ? Math.max(0, Math.min(MAX_REALM_INDEX, Math.floor(body.realmIndex)))
            : 0;
      } else if (actionType === 'spawn_official_rank') {
        mutation.officialRank =
          typeof body.officialRank === 'number'
            ? Math.max(0, Math.min(9, Math.floor(body.officialRank)))
            : 0;
      } else if (actionType === 'spawn_spirit_root') {
        const VALID_ELEMENTS = new Set(['wood', 'fire', 'earth', 'metal', 'water']);
        const rawRoot = (body.spiritRoot || {}) as { hasRoot?: unknown; elements?: unknown };
        const hasRoot = Boolean(rawRoot.hasRoot);
        const cleanElements = Array.isArray(rawRoot.elements)
          ? Array.from(
              new Set(
                rawRoot.elements
                  .filter((el): el is string => typeof el === 'string')
                  .map((el) => el.trim())
                  .filter((el) => VALID_ELEMENTS.has(el))
              )
            )
          : [];
        if (hasRoot && cleanElements.length === 0) {
          res.status(400).json({ error: 'กรุณาเลือกธาตุของรากปราณอย่างน้อย 1 ธาตุ' });
          return;
        }
        mutation.spiritRoot = {
          hasRoot,
          elements: hasRoot ? cleanElements : [],
        };
      } else if (actionType === 'spawn_technique') {
        mutation.techniqueId = typeof body.techniqueId === 'string' ? body.techniqueId.trim() : '';
      } else if (actionType === 'spawn_title') {
        const titleId = typeof body.titleId === 'string' ? body.titleId.trim() : '';
        if (titleId === 'title_heavenly_demon_god' && auth.adminLevel < 7) {
          res.status(403).json({
            error: 'ฉายา «เทพมารสวรรค์» เสกมอบได้เฉพาะแอดมินระดับ 7–8 เท่านั้น',
          });
          return;
        }
        mutation.titleId = titleId;
      } else if (actionType === 'spawn_effect') {
        mutation.effectId = typeof body.effectId === 'string' && body.effectId ? body.effectId.trim() : null;
      } else if (actionType === 'set_origin') {
        const VALID_ORIGINS = new Set([
          'village_youth',
          'moon_disciple',
          'alchemy_heir',
          'imperial_royal',
        ]);
        const reqOrigin = typeof body.originId === 'string' ? body.originId.trim() : '';
        if (!VALID_ORIGINS.has(reqOrigin)) {
          res.status(400).json({ error: 'ชาติกำเนิดที่ระบุไม่ถูกต้อง' });
          return;
        }
        mutation.originId = reqOrigin;
        if (targetRec) {
          targetRec.originId = reqOrigin;
        }
      }

      queueOrApplyMutation(targetId, mutation);

      const auditEntry = addAuditLog({
        actorId: auth.playerId,
        actorName,
        actorLevel: auth.adminLevel,
        action: actionType,
        targetId,
        targetName: targetRec?.characterName || targetId,
        summary: `โองการ Lv.${auth.adminLevel} (${actionType}) ให้ ${targetRec?.characterName || targetId}`,
        details: JSON.stringify(mutation),
        isSensitive: true,
      });
      res.json({
        ok: true,
        message:
          actionType === 'set_origin'
            ? 'ปรับเปลี่ยนชาติกำเนิดสำเร็จแล้ว'
            : actionType === 'spawn_spirit_root'
              ? 'เสกรากปราณให้เป้าหมายเรียบร้อยแล้ว'
              : 'ประทานพลังสูงสุดสำเร็จแล้ว',
        auditEntry,
      });
      return;
    }

    // 6. Announce New Game Version Update Prompt (Level 7-8)
    if (actionType === 'announce_version') {
      if (auth.adminLevel < 7) {
        res.status(403).json({
          error: 'เฉพาะผู้บริหารระดับสูง (Admin Level 7–8) เท่านั้นที่ประกาศอัปเดตเวอร์ชันเกมได้',
        });
        return;
      }
      const nextVersion =
        typeof body.version === 'string' && body.version.trim()
          ? body.version.trim().slice(0, 32)
          : CURRENT_GAME_VERSION;
      const nextTitle =
        typeof body.title === 'string' && body.title.trim()
          ? body.title.trim().slice(0, 120)
          : `เกมมีเวอร์ชันใหม่ (${nextVersion})`;
      const nextSummary =
        typeof body.summary === 'string' && body.summary.trim()
          ? body.summary.trim().slice(0, 240)
          : 'กรุณากดเซฟเพื่อบันทึกข้อมูลและอัปเดตเป็นเวอร์ชันล่าสุด';
      const payload = {
        version: nextVersion,
        buildId: `live-${Date.now().toString(36)}`,
        title: nextTitle,
        summary: nextSummary,
        announcedAt: new Date().toISOString(),
      };
      liveVersionOverride = payload;
      pushServerConsoleEvent(
        'SYSTEM',
        `ประกาศเวอร์ชันใหม่ v${nextVersion} โดย ${actorName} (${nextTitle})`,
        'event'
      );
      broadcast({
        type: 'version:update',
        serverVersion: payload,
      });
      const auditEntry = addAuditLog({
        actorId: auth.playerId,
        actorName,
        actorLevel: auth.adminLevel,
        action: 'announce_version',
        summary: `ประกาศเกมเวอร์ชันใหม่ ${nextVersion}`,
        details: `${nextTitle}: ${nextSummary}`,
      });
      res.json({
        ok: true,
        message: 'ส่งแจ้งเตือนเวอร์ชันใหม่กลางจอให้ผู้เล่นทุกคนแล้ว',
        serverVersion: payload,
        auditEntry,
      });
      return;
    }

    res.status(400).json({ error: 'ไม่พบคำสั่งที่ระบุ' });
  });

  if (IS_PROD) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  server.on('error', (err) => {
    console.error('HTTP server failed to start:', err);
    process.exit(1);
  });

  server.listen(PORT, '0.0.0.0', () => {
    pushServerConsoleEvent(
      'BOOT',
      `เซิร์ฟเวอร์พร้อมให้บริการที่ http://0.0.0.0:${PORT} (v${CURRENT_GAME_VERSION})`,
      'info'
    );
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
    worldPresence?.start();
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
