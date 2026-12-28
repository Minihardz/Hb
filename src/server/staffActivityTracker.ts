export type StaffAdminLevel = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export interface StaffActivityRecord {
  uid: string;
  displayName: string;
  characterName: string;
  adminLevel: StaffAdminLevel;
  dailySeconds: Record<string, number>;
  activeSinceMs: number | null;
  lastSeenAt: string | null;
}

export interface KnownStaffInput {
  uid: string;
  displayName?: string;
  characterName?: string;
  adminLevel: number;
  online?: boolean;
  lastSeenAt?: string | null;
}

export interface CloudStaffPresenceSnapshot {
  uid: string;
  displayName?: string;
  characterName?: string;
  adminLevel?: number;
  todayDateKey?: string;
  todaySeconds?: number;
  yesterdayDateKey?: string;
  yesterdaySeconds?: number;
  lastSeenAt?: string | null;
}

export interface StaffRosterMember {
  uid: string;
  displayName: string;
  characterName: string;
  adminLevel: StaffAdminLevel;
  online: boolean;
  connectedSince: string | null;
  lastSeenAt: string | null;
  todayDateKey: string;
  yesterdayDateKey: string;
  todaySeconds: number;
  yesterdaySeconds: number;
}

export interface StaffPresenceSyncPayload {
  uid: string;
  displayName: string;
  characterName: string;
  adminLevel: StaffAdminLevel;
  todayDateKey: string;
  todaySeconds: number;
  yesterdayDateKey: string;
  yesterdaySeconds: number;
}

const BANGKOK_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_DAILY_SECONDS = 86400;
const DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;

function clampDailySeconds(val: number): number {
  if (!Number.isFinite(val) || val <= 0) return 0;
  return Math.min(MAX_DAILY_SECONDS, Math.floor(val));
}

function isValidStaffLevel(level: number): level is StaffAdminLevel {
  return Number.isInteger(level) && level >= 1 && level <= 8;
}

/**
 * Returns YYYY-MM-DD in Asia/Bangkok (UTC+7) timezone.
 */
export function getBangkokDateKey(timestampMs: number): string {
  const shifted = new Date(timestampMs + BANGKOK_OFFSET_MS);
  const y = shifted.getUTCFullYear();
  const m = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const d = String(shifted.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getYesterdayDateKey(timestampMs: number): string {
  return getBangkokDateKey(timestampMs - DAY_MS);
}

/**
 * Splits a continuous online interval [startMs, endMs] across Asia/Bangkok midnight boundaries
 * into whole seconds per YYYY-MM-DD key.
 */
export function splitIntervalByBangkokDay(
  startMs: number,
  endMs: number
): Record<string, number> {
  const out: Record<string, number> = {};
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) {
    return out;
  }

  // Cap any runaway single flush at 48 hours to protect against clock jumps
  const safeStart = Math.max(startMs, endMs - 2 * DAY_MS);
  let cursor = safeStart;

  while (cursor < endMs) {
    const shifted = cursor + BANGKOK_OFFSET_MS;
    const nextMidnightShifted = (Math.floor(shifted / DAY_MS) + 1) * DAY_MS;
    const nextMidnightUtc = nextMidnightShifted - BANGKOK_OFFSET_MS;
    const segEnd = Math.min(endMs, nextMidnightUtc);
    const secs = Math.floor((segEnd - cursor) / 1000);
    if (secs > 0) {
      const key = getBangkokDateKey(cursor);
      out[key] = clampDailySeconds((out[key] || 0) + secs);
    }
    if (segEnd <= cursor) break;
    cursor = segEnd;
  }

  return out;
}

/**
 * Maps a persisted staff presence snapshot onto the current today/yesterday Bangkok date keys.
 * Handles day rollover automatically even if the staff member has not logged in today.
 */
export function resolveDailySecondsFromSnapshot(
  snap: Pick<
    CloudStaffPresenceSnapshot,
    'todayDateKey' | 'todaySeconds' | 'yesterdayDateKey' | 'yesterdaySeconds'
  >,
  nowTodayKey: string,
  nowYesterdayKey: string
): { todaySeconds: number; yesterdaySeconds: number } {
  let todaySeconds = 0;
  let yesterdaySeconds = 0;

  if (snap.todayDateKey && DATE_KEY_RE.test(snap.todayDateKey)) {
    const val = clampDailySeconds(Number(snap.todaySeconds || 0));
    if (snap.todayDateKey === nowTodayKey) {
      todaySeconds = Math.max(todaySeconds, val);
    } else if (snap.todayDateKey === nowYesterdayKey) {
      yesterdaySeconds = Math.max(yesterdaySeconds, val);
    }
  }

  if (snap.yesterdayDateKey && DATE_KEY_RE.test(snap.yesterdayDateKey)) {
    const val = clampDailySeconds(Number(snap.yesterdaySeconds || 0));
    if (snap.yesterdayDateKey === nowTodayKey) {
      todaySeconds = Math.max(todaySeconds, val);
    } else if (snap.yesterdayDateKey === nowYesterdayKey) {
      yesterdaySeconds = Math.max(yesterdaySeconds, val);
    }
  }

  return { todaySeconds, yesterdaySeconds };
}

export function formatStaffDurationThai(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(totalSeconds) ? totalSeconds : 0));
  if (safe === 0) return '0 นาที';
  if (safe < 60) return `${safe} วิ`;
  const totalMinutes = Math.floor(safe / 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes} นาที`;
  if (minutes === 0) return `${hours} ชม.`;
  return `${hours} ชม. ${minutes} นาที`;
}

export class StaffActivityTracker {
  private readonly records = new Map<string, StaffActivityRecord>();

  private pruneOldDays(rec: StaffActivityRecord, nowMs: number): void {
    const cutoffKey = getBangkokDateKey(nowMs - 14 * DAY_MS);
    for (const key of Object.keys(rec.dailySeconds)) {
      if (!DATE_KEY_RE.test(key) || key < cutoffKey) {
        delete rec.dailySeconds[key];
      }
    }
  }

  private addSecondsToRecord(rec: StaffActivityRecord, additions: Record<string, number>): void {
    for (const [dateKey, secs] of Object.entries(additions)) {
      if (!DATE_KEY_RE.test(dateKey) || secs <= 0) continue;
      rec.dailySeconds[dateKey] = clampDailySeconds((rec.dailySeconds[dateKey] || 0) + secs);
    }
  }

  markOnline(
    uid: string,
    meta: { displayName?: string; characterName?: string; adminLevel: number },
    nowMs = Date.now()
  ): boolean {
    if (!uid || !isValidStaffLevel(meta.adminLevel)) {
      // If demoted below Lv.1, stop tracking active session
      const prev = this.records.get(uid);
      if (prev && prev.activeSinceMs !== null) {
        this.markOffline(uid, nowMs);
      }
      return false;
    }

    const existing = this.records.get(uid);
    const cleanChar = (meta.characterName || '').trim().slice(0, 40);
    const cleanDisplay =
      (meta.displayName || '').trim().slice(0, 80) ||
      existing?.displayName ||
      cleanChar ||
      'ทีมงาน';

    if (existing) {
      existing.displayName = cleanDisplay;
      if (cleanChar) existing.characterName = cleanChar;
      existing.adminLevel = meta.adminLevel;
      existing.lastSeenAt = new Date(nowMs).toISOString();
      if (existing.activeSinceMs === null) {
        existing.activeSinceMs = nowMs;
      }
      this.pruneOldDays(existing, nowMs);
      return true;
    }

    this.records.set(uid, {
      uid,
      displayName: cleanDisplay,
      characterName: cleanChar,
      adminLevel: meta.adminLevel,
      dailySeconds: {},
      activeSinceMs: nowMs,
      lastSeenAt: new Date(nowMs).toISOString(),
    });
    return true;
  }

  markOffline(uid: string, nowMs = Date.now()): StaffActivityRecord | null {
    const rec = this.records.get(uid);
    if (!rec) return null;
    if (rec.activeSinceMs !== null) {
      const additions = splitIntervalByBangkokDay(rec.activeSinceMs, nowMs);
      this.addSecondsToRecord(rec, additions);
      rec.activeSinceMs = null;
    }
    rec.lastSeenAt = new Date(nowMs).toISOString();
    this.pruneOldDays(rec, nowMs);
    return rec;
  }

  removeStaff(uid: string): void {
    this.records.delete(uid);
  }

  upsertAppointedStaff(
    uid: string,
    meta: { displayName?: string; characterName?: string; adminLevel: number }
  ): void {
    if (!uid) return;
    if (!isValidStaffLevel(meta.adminLevel)) {
      this.removeStaff(uid);
      return;
    }
    const existing = this.records.get(uid);
    const cleanChar = (meta.characterName || '').trim().slice(0, 40);
    const cleanDisplay =
      (meta.displayName || '').trim().slice(0, 80) ||
      existing?.displayName ||
      cleanChar ||
      'ทีมงาน';

    if (existing) {
      existing.displayName = cleanDisplay;
      if (cleanChar) existing.characterName = cleanChar;
      existing.adminLevel = meta.adminLevel;
    } else {
      this.records.set(uid, {
        uid,
        displayName: cleanDisplay,
        characterName: cleanChar,
        adminLevel: meta.adminLevel,
        dailySeconds: {},
        activeSinceMs: null,
        lastSeenAt: null,
      });
    }
  }

  flushActiveSessions(nowMs = Date.now()): string[] {
    const flushedUids: string[] = [];
    for (const rec of this.records.values()) {
      if (rec.activeSinceMs === null) continue;
      const elapsedMs = nowMs - rec.activeSinceMs;
      if (elapsedMs >= 1000) {
        const wholeSecEnd = rec.activeSinceMs + Math.floor(elapsedMs / 1000) * 1000;
        const additions = splitIntervalByBangkokDay(rec.activeSinceMs, wholeSecEnd);
        this.addSecondsToRecord(rec, additions);
        rec.activeSinceMs = wholeSecEnd;
        rec.lastSeenAt = new Date(nowMs).toISOString();
        this.pruneOldDays(rec, nowMs);
        flushedUids.push(rec.uid);
      }
    }
    return flushedUids;
  }

  hydrateFromCloudRecord(snap: CloudStaffPresenceSnapshot, nowMs = Date.now()): void {
    if (!snap || !snap.uid) return;
    const todayKey = getBangkokDateKey(nowMs);
    const yesterdayKey = getYesterdayDateKey(nowMs);
    const resolved = resolveDailySecondsFromSnapshot(snap, todayKey, yesterdayKey);
    const existing = this.records.get(snap.uid);

    if (existing) {
      if (resolved.todaySeconds > 0) {
        existing.dailySeconds[todayKey] = Math.max(
          existing.dailySeconds[todayKey] || 0,
          resolved.todaySeconds
        );
      }
      if (resolved.yesterdaySeconds > 0) {
        existing.dailySeconds[yesterdayKey] = Math.max(
          existing.dailySeconds[yesterdayKey] || 0,
          resolved.yesterdaySeconds
        );
      }
      if (snap.displayName && (!existing.displayName || existing.displayName === 'ทีมงาน')) {
        existing.displayName = snap.displayName.slice(0, 80);
      }
      if (snap.characterName && !existing.characterName) {
        existing.characterName = snap.characterName.slice(0, 40);
      }
      if (snap.lastSeenAt && (!existing.lastSeenAt || snap.lastSeenAt > existing.lastSeenAt)) {
        existing.lastSeenAt = snap.lastSeenAt;
      }
      return;
    }

    const level = isValidStaffLevel(Number(snap.adminLevel)) ? (Number(snap.adminLevel) as StaffAdminLevel) : 1;
    const dailySeconds: Record<string, number> = {};
    if (resolved.todaySeconds > 0) dailySeconds[todayKey] = resolved.todaySeconds;
    if (resolved.yesterdaySeconds > 0) dailySeconds[yesterdayKey] = resolved.yesterdaySeconds;

    this.records.set(snap.uid, {
      uid: snap.uid,
      displayName: (snap.displayName || snap.characterName || 'ทีมงาน').slice(0, 80),
      characterName: (snap.characterName || '').slice(0, 40),
      adminLevel: level,
      dailySeconds,
      activeSinceMs: null,
      lastSeenAt: snap.lastSeenAt || null,
    });
  }

  getLiveDayTotals(uid: string, nowMs = Date.now()): { todaySeconds: number; yesterdaySeconds: number } {
    const todayKey = getBangkokDateKey(nowMs);
    const yesterdayKey = getYesterdayDateKey(nowMs);
    const rec = this.records.get(uid);
    if (!rec) return { todaySeconds: 0, yesterdaySeconds: 0 };

    let todaySeconds = clampDailySeconds(rec.dailySeconds[todayKey] || 0);
    let yesterdaySeconds = clampDailySeconds(rec.dailySeconds[yesterdayKey] || 0);

    if (rec.activeSinceMs !== null && nowMs > rec.activeSinceMs) {
      const liveParts = splitIntervalByBangkokDay(rec.activeSinceMs, nowMs);
      todaySeconds = clampDailySeconds(todaySeconds + (liveParts[todayKey] || 0));
      yesterdaySeconds = clampDailySeconds(yesterdaySeconds + (liveParts[yesterdayKey] || 0));
    }

    return { todaySeconds, yesterdaySeconds };
  }

  getFirestoreSyncPayload(uid: string, nowMs = Date.now()): StaffPresenceSyncPayload | null {
    const rec = this.records.get(uid);
    if (!rec || !isValidStaffLevel(rec.adminLevel)) return null;
    const todayDateKey = getBangkokDateKey(nowMs);
    const yesterdayDateKey = getYesterdayDateKey(nowMs);
    const { todaySeconds, yesterdaySeconds } = this.getLiveDayTotals(uid, nowMs);

    return {
      uid: rec.uid,
      displayName: (rec.displayName || rec.characterName || 'ทีมงาน').slice(0, 80),
      characterName: (rec.characterName || '').slice(0, 40),
      adminLevel: rec.adminLevel,
      todayDateKey,
      todaySeconds,
      yesterdayDateKey,
      yesterdaySeconds,
    };
  }

  buildRoster(knownStaff: KnownStaffInput[], nowMs = Date.now()): StaffRosterMember[] {
    const todayDateKey = getBangkokDateKey(nowMs);
    const yesterdayDateKey = getYesterdayDateKey(nowMs);
    const merged = new Map<string, StaffRosterMember>();

    // Seed from authoritative known staff list (e.g. Firestore /admins + runtime adminRoles)
    for (const s of knownStaff) {
      if (!s.uid || !isValidStaffLevel(s.adminLevel)) continue;
      const tracked = this.records.get(s.uid);
      const totals = this.getLiveDayTotals(s.uid, nowMs);
      const isOnline = Boolean(s.online || (tracked && tracked.activeSinceMs !== null));
      const lastSeen =
        tracked?.lastSeenAt && s.lastSeenAt
          ? tracked.lastSeenAt > s.lastSeenAt
            ? tracked.lastSeenAt
            : s.lastSeenAt
          : tracked?.lastSeenAt || s.lastSeenAt || null;

      merged.set(s.uid, {
        uid: s.uid,
        displayName: (s.displayName || tracked?.displayName || s.characterName || 'ทีมงาน').slice(0, 80),
        characterName: (s.characterName || tracked?.characterName || '').slice(0, 40),
        adminLevel: s.adminLevel,
        online: isOnline,
        connectedSince:
          tracked?.activeSinceMs !== null && tracked?.activeSinceMs !== undefined
            ? new Date(tracked.activeSinceMs).toISOString()
            : null,
        lastSeenAt: isOnline ? new Date(nowMs).toISOString() : lastSeen,
        todayDateKey,
        yesterdayDateKey,
        todaySeconds: totals.todaySeconds,
        yesterdaySeconds: totals.yesterdaySeconds,
      });
    }

    // Also include any currently tracked active staff not yet in knownStaff
    for (const rec of this.records.values()) {
      if (merged.has(rec.uid) || !isValidStaffLevel(rec.adminLevel)) continue;
      const totals = this.getLiveDayTotals(rec.uid, nowMs);
      const isOnline = rec.activeSinceMs !== null;
      merged.set(rec.uid, {
        uid: rec.uid,
        displayName: rec.displayName || rec.characterName || 'ทีมงาน',
        characterName: rec.characterName || '',
        adminLevel: rec.adminLevel,
        online: isOnline,
        connectedSince: rec.activeSinceMs !== null ? new Date(rec.activeSinceMs).toISOString() : null,
        lastSeenAt: isOnline ? new Date(nowMs).toISOString() : rec.lastSeenAt,
        todayDateKey,
        yesterdayDateKey,
        todaySeconds: totals.todaySeconds,
        yesterdaySeconds: totals.yesterdaySeconds,
      });
    }

    return Array.from(merged.values()).sort((a, b) => {
      if (a.online !== b.online) return a.online ? -1 : 1;
      if (a.adminLevel !== b.adminLevel) return b.adminLevel - a.adminLevel;
      if (a.todaySeconds !== b.todaySeconds) return b.todaySeconds - a.todaySeconds;
      return a.displayName.localeCompare(b.displayName, 'th');
    });
  }

  serializeToDisk(nowMs = Date.now()): Array<{
    uid: string;
    displayName: string;
    characterName: string;
    adminLevel: StaffAdminLevel;
    dailySeconds: Record<string, number>;
    lastSeenAt: string | null;
  }> {
    this.flushActiveSessions(nowMs);
    const out: Array<{
      uid: string;
      displayName: string;
      characterName: string;
      adminLevel: StaffAdminLevel;
      dailySeconds: Record<string, number>;
      lastSeenAt: string | null;
    }> = [];
    for (const rec of this.records.values()) {
      this.pruneOldDays(rec, nowMs);
      out.push({
        uid: rec.uid,
        displayName: rec.displayName,
        characterName: rec.characterName,
        adminLevel: rec.adminLevel,
        dailySeconds: { ...rec.dailySeconds },
        lastSeenAt: rec.lastSeenAt,
      });
    }
    return out;
  }

  loadFromDisk(raw: unknown, nowMs = Date.now()): void {
    if (!Array.isArray(raw)) return;
    for (const item of raw) {
      if (!item || typeof item !== 'object') continue;
      const obj = item as Record<string, unknown>;
      const uid = typeof obj.uid === 'string' ? obj.uid.trim() : '';
      const lvl = Number(obj.adminLevel);
      if (!uid || !isValidStaffLevel(lvl)) continue;

      const dailySeconds: Record<string, number> = {};
      if (obj.dailySeconds && typeof obj.dailySeconds === 'object') {
        for (const [k, v] of Object.entries(obj.dailySeconds as Record<string, unknown>)) {
          if (DATE_KEY_RE.test(k)) {
            const secs = clampDailySeconds(Number(v || 0));
            if (secs > 0) dailySeconds[k] = secs;
          }
        }
      }

      const rec: StaffActivityRecord = {
        uid,
        displayName: typeof obj.displayName === 'string' ? obj.displayName.slice(0, 80) : 'ทีมงาน',
        characterName: typeof obj.characterName === 'string' ? obj.characterName.slice(0, 40) : '',
        adminLevel: lvl,
        dailySeconds,
        activeSinceMs: null,
        lastSeenAt: typeof obj.lastSeenAt === 'string' ? obj.lastSeenAt : null,
      };
      this.pruneOldDays(rec, nowMs);
      this.records.set(uid, rec);
    }
  }
}
