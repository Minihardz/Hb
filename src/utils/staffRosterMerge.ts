import {
  getBangkokDateKey,
  getYesterdayDateKey,
  resolveDailySecondsFromSnapshot,
  type CloudStaffPresenceSnapshot,
  type StaffAdminLevel,
} from '../server/staffActivityTracker';
import type { AdminLevel } from '../types/game';

export interface MergedStaffRosterRow {
  uid: string;
  displayName: string;
  characterName: string;
  adminLevel: Exclude<AdminLevel, 0>;
  online: boolean;
  connectedSince: string | null;
  lastSeenAt: string | null;
  todayDateKey: string;
  yesterdayDateKey: string;
  todaySeconds: number;
  yesterdaySeconds: number;
}

export interface FirestoreAdminEntry {
  uid: string;
  displayName?: string;
  adminLevel: number;
}

export interface MergeStaffRosterInput {
  serverRows: MergedStaffRosterRow[];
  firestoreAdmins: FirestoreAdminEntry[];
  firestorePresences: CloudStaffPresenceSnapshot[];
  currentActor?: {
    uid: string;
    displayName?: string;
    characterName?: string;
    adminLevel: number;
    online?: boolean;
  } | null;
  nowMs?: number;
}

function isValidStaffLvl(level: number): level is StaffAdminLevel {
  return Number.isInteger(level) && level >= 1 && level <= 8;
}

function pickBestName(primary?: string, secondary?: string, fallback?: string): string {
  const candidates = [primary, secondary, fallback];
  for (const c of candidates) {
    const clean = (c || '').trim();
    if (clean && clean !== 'ทีมงาน' && clean !== 'ผู้ฝึกตน') {
      return clean;
    }
  }
  for (const c of candidates) {
    const clean = (c || '').trim();
    if (clean) return clean;
  }
  return 'ทีมงาน';
}

function pickLaterIso(a: string | null | undefined, b: string | null | undefined): string | null {
  if (a && b) return a > b ? a : b;
  return a || b || null;
}

/**
 * Combines live server `/api/admin/staff-roster` rows with direct Firestore `/admins` and
 * `/staffPresence` snapshots so every staff member with permissions appears in `ทำเนียบทีมงาน`,
 * even if offline, never logged in during the current server process, or if one backend source stalls.
 */
export function mergeStaffRosterSources(input: MergeStaffRosterInput): MergedStaffRosterRow[] {
  const nowMs = input.nowMs ?? Date.now();
  const todayDateKey = getBangkokDateKey(nowMs);
  const yesterdayDateKey = getYesterdayDateKey(nowMs);

  const presenceByUid = new Map<string, CloudStaffPresenceSnapshot>();
  for (const p of input.firestorePresences) {
    if (p && p.uid) {
      presenceByUid.set(p.uid, p);
    }
  }

  const byUid = new Map<string, MergedStaffRosterRow>();

  // 1. Seed from server rows (contains live online status, connectedSince, and in-memory timers)
  for (const row of input.serverRows) {
    if (!row?.uid || !isValidStaffLvl(row.adminLevel)) continue;
    byUid.set(row.uid, {
      ...row,
      todayDateKey: row.todayDateKey || todayDateKey,
      yesterdayDateKey: row.yesterdayDateKey || yesterdayDateKey,
      todaySeconds: Math.max(0, Math.floor(row.todaySeconds || 0)),
      yesterdaySeconds: Math.max(0, Math.floor(row.yesterdaySeconds || 0)),
    });
  }

  // 2. Merge every authoritative staff member from Firestore `/admins` (even if offline/idle)
  for (const adminDoc of input.firestoreAdmins) {
    if (!adminDoc?.uid || !isValidStaffLvl(adminDoc.adminLevel)) continue;
    const p = presenceByUid.get(adminDoc.uid);
    const resolved = p
      ? resolveDailySecondsFromSnapshot(p, todayDateKey, yesterdayDateKey)
      : { todaySeconds: 0, yesterdaySeconds: 0 };

    const existing = byUid.get(adminDoc.uid);
    if (existing) {
      byUid.set(adminDoc.uid, {
        ...existing,
        adminLevel: Math.max(existing.adminLevel, adminDoc.adminLevel) as StaffAdminLevel,
        displayName: pickBestName(adminDoc.displayName, existing.displayName, p?.displayName),
        characterName: existing.characterName || (p?.characterName || '').trim(),
        lastSeenAt: pickLaterIso(existing.lastSeenAt, p?.lastSeenAt),
        todaySeconds: Math.max(existing.todaySeconds, resolved.todaySeconds),
        yesterdaySeconds: Math.max(existing.yesterdaySeconds, resolved.yesterdaySeconds),
      });
    } else {
      byUid.set(adminDoc.uid, {
        uid: adminDoc.uid,
        displayName: pickBestName(adminDoc.displayName, p?.displayName, p?.characterName),
        characterName: (p?.characterName || '').trim(),
        adminLevel: adminDoc.adminLevel,
        online: false,
        connectedSince: null,
        lastSeenAt: p?.lastSeenAt || null,
        todayDateKey,
        yesterdayDateKey,
        todaySeconds: resolved.todaySeconds,
        yesterdaySeconds: resolved.yesterdaySeconds,
      });
    }
  }

  // 3. Apply cloud presence totals to any remaining server-tracked staff
  for (const [uid, row] of byUid.entries()) {
    const p = presenceByUid.get(uid);
    if (!p) continue;
    const resolved = resolveDailySecondsFromSnapshot(p, todayDateKey, yesterdayDateKey);
    row.todaySeconds = Math.max(row.todaySeconds, resolved.todaySeconds);
    row.yesterdaySeconds = Math.max(row.yesterdaySeconds, resolved.yesterdaySeconds);
    if (!row.characterName && p.characterName) {
      row.characterName = p.characterName.trim();
    }
    row.displayName = pickBestName(row.displayName, p.displayName, p.characterName);
    row.lastSeenAt = pickLaterIso(row.lastSeenAt, p.lastSeenAt);
  }

  // 4. Guarantee the currently authenticated viewer (if staff) is never missing
  if (input.currentActor && input.currentActor.uid && isValidStaffLvl(input.currentActor.adminLevel)) {
    const actor = input.currentActor;
    const actorLevel = actor.adminLevel as StaffAdminLevel;
    const p = presenceByUid.get(actor.uid);
    const resolved = p
      ? resolveDailySecondsFromSnapshot(p, todayDateKey, yesterdayDateKey)
      : { todaySeconds: 0, yesterdaySeconds: 0 };
    const existing = byUid.get(actor.uid);
    if (existing) {
      existing.adminLevel = Math.max(existing.adminLevel, actorLevel) as StaffAdminLevel;
      if (actor.online) existing.online = true;
      existing.displayName = pickBestName(existing.displayName, actor.displayName, actor.characterName);
      if (!existing.characterName && actor.characterName) {
        existing.characterName = actor.characterName.trim();
      }
    } else {
      byUid.set(actor.uid, {
        uid: actor.uid,
        displayName: pickBestName(actor.displayName, p?.displayName, actor.characterName),
        characterName: (actor.characterName || p?.characterName || '').trim(),
        adminLevel: actorLevel,
        online: Boolean(actor.online),
        connectedSince: actor.online ? new Date(nowMs).toISOString() : null,
        lastSeenAt: actor.online ? new Date(nowMs).toISOString() : p?.lastSeenAt || null,
        todayDateKey,
        yesterdayDateKey,
        todaySeconds: resolved.todaySeconds,
        yesterdaySeconds: resolved.yesterdaySeconds,
      });
    }
  }

  return Array.from(byUid.values()).sort((a, b) => {
    if (a.online !== b.online) return a.online ? -1 : 1;
    if (a.adminLevel !== b.adminLevel) return b.adminLevel - a.adminLevel;
    if (a.todaySeconds !== b.todaySeconds) return b.todaySeconds - a.todaySeconds;
    return a.displayName.localeCompare(b.displayName, 'th');
  });
}
