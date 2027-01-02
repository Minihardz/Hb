import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  initializeFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import { MAX_REALM_INDEX } from './data/cultivationStages';
import { getCharacterStatusLabel, serializeGameState, rehydrateGameState } from './engine/gameEngine';
import {
  buildCharacterSlotCreatePayload,
  buildCharacterSlotUpdatePayload,
  LocalSlotBackupEntry,
  reconcileCharacterSlots,
  sanitizeCharacterSlotFields,
} from './utils/characterSlotPersistence';
import {
  installGlobalRuntimeErrorGuards,
  isBenignFirebasePopupAssertion,
} from './utils/runtimeErrorGuards';
import { buildAdminRoleAppointment } from './utils/adminRolePayload';
import {
  AdminLevel,
  BotQaReport,
  BotQaReportKind,
  BotQaSeverity,
  BotQaStatus,
  CloudCharacterSlot,
  FriendEntry,
  FriendRequestEntry,
  GameState,
  SlotId,
  SupportTicket,
  SupportTicketReply,
  UserAccountSummary,
} from './types/game';

const app = initializeApp(firebaseConfig);

function createFirestoreDb() {
  try {
    return initializeFirestore(
      app,
      {
        experimentalForceLongPolling: true,
        ignoreUndefinedProperties: true,
      },
      firebaseConfig.firestoreDatabaseId
    );
  } catch {
    return getFirestore(app, firebaseConfig.firestoreDatabaseId);
  }
}

export const db = createFirestoreDb();
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const SLOT_IDS: SlotId[] = ['slot_1', 'slot_2', 'slot_3'];

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return;
  }
  const maxAttempts = 2;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      await getDocFromServer(doc(db, 'test', 'connection'));
      return;
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      const isOfflineErr =
        msg.includes('the client is offline') ||
        msg.includes('Could not reach Cloud Firestore backend');
      if (!isOfflineErr) {
        // Permission denied or not-found confirms Firestore backend is reachable.
        return;
      }
      if (attempt < maxAttempts) {
        await new Promise((resolve) => setTimeout(resolve, 1500));
        continue;
      }
      if (typeof navigator === 'undefined' || navigator.onLine !== false) {
        console.error('Please check your Firebase configuration.');
      }
    }
  }
}
void testConnection();

let pendingGoogleSignInPromise: Promise<User | null> | null = null;
let lastPopupEndedAtMs = 0;

function extractFirebaseAuthErrorCode(err: unknown): string {
  if (!err || typeof err !== 'object') return '';
  const code = (err as { code?: unknown }).code;
  return typeof code === 'string' ? code : '';
}

// Guard against opaque cross-origin third-party "Script error." events and the known
// Firebase Auth v13.5.0 PopupOperation.onAuthEvent double-reject bug on mobile browsers.
installGlobalRuntimeErrorGuards();

export function classifyGoogleSignInError(err: unknown): {
  cancelled: boolean;
  userMessage: string | null;
} {
  const code = extractFirebaseAuthErrorCode(err);
  if (
    code === 'auth/popup-closed-by-user' ||
    code === 'auth/cancelled-popup-request' ||
    isBenignFirebasePopupAssertion(err)
  ) {
    return {
      cancelled: true,
      userMessage: 'ยกเลิกการเข้าสู่ระบบ (หน้าต่าง Google ถูกปิดก่อนยืนยันเสร็จ)',
    };
  }
  if (code === 'auth/popup-blocked') {
    return {
      cancelled: false,
      userMessage: 'เบราว์เซอร์บล็อกหน้าต่างเข้าสู่ระบบ กรุณาอนุญาตป๊อปอัปแล้วกดลองใหม่อีกครั้ง',
    };
  }
  if (code === 'auth/network-request-failed') {
    return {
      cancelled: false,
      userMessage: 'เชื่อมต่อเครือข่ายไม่สำเร็จ กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองใหม่',
    };
  }
  return {
    cancelled: false,
    userMessage: 'เข้าสู่ระบบ Google ไม่สำเร็จ กรุณาอนุญาตป๊อปอัปเพื่อเชื่อมต่อบัญชีคลาวด์',
  };
}

export async function signInWithGooglePopup(): Promise<User | null> {
  if (pendingGoogleSignInPromise) {
    return pendingGoogleSignInPromise;
  }

  // Wait briefly if a previous popup just closed so Firebase Auth finishes tearing down PopupOperation
  const elapsed = Date.now() - lastPopupEndedAtMs;
  if (lastPopupEndedAtMs > 0 && elapsed < 350) {
    await new Promise((resolve) => setTimeout(resolve, 350 - elapsed));
  }

  const run = (async (): Promise<User | null> => {
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      return cred.user;
    } catch (err) {
      const info = classifyGoogleSignInError(err);
      if (info.cancelled) {
        return null;
      }
      throw err;
    } finally {
      lastPopupEndedAtMs = Date.now();
      pendingGoogleSignInPromise = null;
    }
  })();

  pendingGoogleSignInPromise = run;
  return run;
}

export async function signOutGoogle(): Promise<void> {
  await signOut(auth);
}

/**
 * Ensures the signed-in Google user has:
 * 1. A safe account doc `/users/{uid}` (no PII) + isolated PII `/users/{uid}/private/info`
 * 2. Automatic Level 8 Owner claim if `/config/owner` does not exist yet
 * 3. Returns authoritative `adminLevel` from `/admins/{uid}` (0 if regular player)
 */
const LOCAL_SLOT_PREFIX = 'azure_star_slot_backup_v1';

type LocalSlotBackupRecord = LocalSlotBackupEntry;

function getLocalSlotKey(uid: string, slotId: SlotId): string {
  return `${LOCAL_SLOT_PREFIX}_${uid}_${slotId}`;
}

function saveLocalSlotBackup(
  uid: string,
  slotId: SlotId,
  state: GameState,
  pendingSync: boolean
): void {
  try {
    const record: LocalSlotBackupRecord = {
      slotId,
      ownerUid: uid,
      characterName: (state.characterName || 'ผู้ฝึกตน').slice(0, 40),
      realmIndex: Math.max(0, Math.min(MAX_REALM_INDEX, Math.floor(state.realmIndex || 0))),
      realmName: getCharacterStatusLabel(state),
      ageYears: Math.max(0, Math.floor(state.ageYears ?? 0)),
      title: (state.title || '').slice(0, 80),
      saveData: serializeGameState({
        ...state,
        ownerUid: uid,
        slotId,
        playerId: uid,
      }),
      updatedAtMs: Date.now(),
      pendingSync,
    };
    localStorage.setItem(getLocalSlotKey(uid, slotId), JSON.stringify(record));
  } catch {
    // Ignore localStorage quota/privacy mode errors
  }
}

function readLocalSlotBackup(uid: string, slotId: SlotId): LocalSlotBackupRecord | null {
  try {
    const raw = localStorage.getItem(getLocalSlotKey(uid, slotId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LocalSlotBackupRecord>;
    if (!parsed || !parsed.saveData || !SLOT_IDS.includes(slotId)) return null;
    return {
      slotId,
      ownerUid: uid,
      characterName: String(parsed.characterName || parsed.saveData.characterName || 'ผู้ฝึกตน'),
      realmIndex: typeof parsed.realmIndex === 'number' ? parsed.realmIndex : 0,
      realmName: String(parsed.realmName || 'ชาวบ้านธรรมดา'),
      ageYears: typeof parsed.ageYears === 'number' ? parsed.ageYears : 0,
      title: String(parsed.title || ''),
      saveData: rehydrateGameState({
        ...parsed.saveData,
        ownerUid: uid,
        slotId,
        playerId: uid,
      }),
      updatedAtMs: typeof parsed.updatedAtMs === 'number' ? parsed.updatedAtMs : 0,
      pendingSync: Boolean(parsed.pendingSync),
    };
  } catch {
    return null;
  }
}

function removeLocalSlotBackup(uid: string, slotId: SlotId): void {
  try {
    localStorage.removeItem(getLocalSlotKey(uid, slotId));
  } catch {
    // Ignore storage errors
  }
}

export function getLocalCharacterSlots(uid: string): CloudCharacterSlot[] {
  const list: CloudCharacterSlot[] = [];
  for (const slotId of SLOT_IDS) {
    const localBackup = readLocalSlotBackup(uid, slotId);
    if (!localBackup) continue;
    list.push({
      slotId: localBackup.slotId,
      ownerUid: uid,
      characterName: localBackup.characterName,
      realmIndex: localBackup.realmIndex,
      realmName: localBackup.realmName,
      ageYears: localBackup.ageYears,
      title: localBackup.title,
      saveData: localBackup.saveData,
    });
  }
  return list;
}

async function withTimeout<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | null = null;
  try {
    const timeoutPromise = new Promise<T>((resolve) => {
      timer = setTimeout(() => resolve(fallback), ms);
    });
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    if (timer !== null) clearTimeout(timer);
  }
}

function getSafeDisplayName(user: User): string {
  const raw = (user.displayName || user.email?.split('@')[0] || 'ผู้ฝึกตน').trim().slice(0, 80);
  return raw.length >= 1 ? raw : 'ผู้ฝึกตน';
}

async function getAuthHeader(): Promise<Record<string, string> | null> {
  const user = auth.currentUser;
  if (!user) return null;
  try {
    const token = await user.getIdToken();
    return { Authorization: `Bearer ${token}` };
  } catch {
    return null;
  }
}

async function fetchApiWithRetry(
  url: string,
  options: RequestInit = {},
  maxRetries = 2
): Promise<Response | null> {
  const authHeaders = await getAuthHeader();
  if (!authHeaders) return null;

  const headers = {
    ...authHeaders,
    ...(options.headers || {}),
  };

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 8000);
      const res = await fetch(url, {
        ...options,
        headers,
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
      if (res.ok || (res.status >= 400 && res.status < 500)) {
        return res;
      }
      if (attempt < maxRetries) {
        await new Promise((r) => setTimeout(r, 700 * (attempt + 1)));
      }
    } catch {
      if (attempt < maxRetries) {
        await new Promise((r) => setTimeout(r, 700 * (attempt + 1)));
      }
    }
  }
  return null;
}

async function syncFirestoreBootstrapDocs(user: User): Promise<AdminLevel | null> {
  const uid = user.uid;
  const displayName = getSafeDisplayName(user);

  // Ensure /users/{uid} exists (required by friendRequests & friends rules)
  const userRef = doc(db, 'users', uid);
  const userSnap = await getDoc(userRef);
  if (!userSnap.exists()) {
    await setDoc(userRef, {
      uid,
      displayName,
      slotCount: getLocalCharacterSlots(uid).length,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } else if (userSnap.data().displayName !== displayName) {
    await updateDoc(userRef, {
      displayName,
      updatedAt: serverTimestamp(),
    });
  }

  // Ensure /users/{uid}/private/info exists if email is valid
  const email = (user.email || '').trim().slice(0, 160);
  if (email.length >= 3) {
    const privateRef = doc(db, 'users', uid, 'private', 'info');
    const privateSnap = await getDoc(privateRef);
    if (!privateSnap.exists() || privateSnap.data().email !== email) {
      await setDoc(privateRef, {
        uid,
        email,
        updatedAt: serverTimestamp(),
      });
    }
  }

  // Ensure /config/owner and /admins/{uid} role doc
  const adminRef = doc(db, 'admins', uid);
  const adminSnap = await getDoc(adminRef);
  if (adminSnap.exists()) {
    const lvl = adminSnap.data().adminLevel;
    if (typeof lvl === 'number' && lvl >= 1 && lvl <= 8) {
      return lvl as AdminLevel;
    }
  }

  const ownerRef = doc(db, 'config', 'owner');
  const ownerSnap = await getDoc(ownerRef);
  if (!ownerSnap.exists()) {
    if (email === 'tiplive1234@gmail.com') {
      const batch = writeBatch(db);
      batch.set(ownerRef, {
        ownerUid: uid,
        claimedAt: serverTimestamp(),
      });
      batch.set(adminRef, {
        uid,
        displayName,
        adminLevel: 8,
        appointedBy: uid,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      return 8;
    }
    return 0;
  }

  if (email === 'tiplive1234@gmail.com') {
    if (ownerSnap.data().ownerUid !== uid) {
      await setDoc(ownerRef, {
        ownerUid: uid,
        claimedAt: serverTimestamp(),
      });
    }
    await setDoc(adminRef, {
      uid,
      displayName,
      adminLevel: 8,
      appointedBy: uid,
      updatedAt: serverTimestamp(),
    });
    return 8;
  }

  if (ownerSnap.data().ownerUid === uid) {
    await setDoc(adminRef, {
      uid,
      displayName,
      adminLevel: 8,
      appointedBy: uid,
      updatedAt: serverTimestamp(),
    });
    return 8;
  }

  return 0;
}

export async function ensureUserBootstrapAndRole(user: User): Promise<AdminLevel> {
  // Ensure user account exists in primary Cloud SQL database (non-blocking if waking up)
  const displayName = getSafeDisplayName(user);
  void fetchApiWithRetry(
    `/api/user/profile?displayName=${encodeURIComponent(displayName)}`,
    { method: 'GET' },
    1
  ).catch(() => {});

  // Sync account, PII isolation, and role docs in Firebase Firestore for RBAC & social features
  try {
    const syncedLevel = await withTimeout(syncFirestoreBootstrapDocs(user), 6000, null);
    if (user.email === 'tiplive1234@gmail.com') {
      return 8;
    }
    if (typeof syncedLevel === 'number') {
      return syncedLevel;
    }
  } catch {
    // Ignore quota exhaustion or temporary offline state without blocking login
  }

  return user.email === 'tiplive1234@gmail.com' ? 8 : 0;
}

export async function fetchUserAdminLevel(uid: string): Promise<AdminLevel> {
  if (auth.currentUser?.email === 'tiplive1234@gmail.com') {
    return 8;
  }
  try {
    const adminSnap = await getDoc(doc(db, 'admins', uid));
    if (adminSnap.exists()) {
      const lvl = adminSnap.data().adminLevel;
      if (typeof lvl === 'number' && lvl >= 1 && lvl <= 8) {
        return lvl as AdminLevel;
      }
    }
    return 0;
  } catch {
    return auth.currentUser?.email === 'tiplive1234@gmail.com' ? 8 : 0;
  }
}

function isFirestorePermissionError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const code = (error as { code?: unknown }).code;
  const msg = error instanceof Error ? error.message : String(error);
  return code === 'permission-denied' || msg.includes('Missing or insufficient permissions');
}

function isFirestoreNotFoundError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const code = (error as { code?: unknown }).code;
  const msg = error instanceof Error ? error.message : String(error);
  return code === 'not-found' || msg.includes('No document to update');
}

export async function fetchCharacterSlots(uid: string): Promise<CloudCharacterSlot[]> {
  let cloudList: CloudCharacterSlot[] | null = null;

  // 1. Primary database: Cloud SQL via authenticated API
  try {
    const res = await fetchApiWithRetry('/api/characters', { method: 'GET' }, 2);
    if (res && res.ok) {
      const data = (await res.json()) as {
        slots?: Array<{
          slotId: string;
          ownerUid: string;
          characterName: string;
          realmIndex: number;
          realmName: string;
          ageYears: number;
          title: string;
          saveData: GameState;
        }>;
      };
      if (Array.isArray(data.slots)) {
        const list: CloudCharacterSlot[] = [];
        for (const row of data.slots) {
          if (!SLOT_IDS.includes(row.slotId as SlotId) || !row.saveData) continue;
          const slotId = row.slotId as SlotId;
          list.push({
            slotId,
            ownerUid: uid,
            characterName: String(row.characterName || 'ผู้ฝึกตน'),
            realmIndex: typeof row.realmIndex === 'number' ? row.realmIndex : 0,
            realmName: String(row.realmName || 'ชาวบ้านธรรมดา'),
            ageYears: typeof row.ageYears === 'number' ? row.ageYears : 0,
            title: String(row.title || ''),
            saveData: rehydrateGameState({
              ...row.saveData,
              ownerUid: uid,
              slotId,
              playerId: uid,
            }),
          });
        }
        cloudList = list;
      }
    }
  } catch (error) {
    console.warn('Cloud SQL character slot fetch failed, checking fallback:', error);
  }

  // 2. Fallback to Firestore if Cloud SQL is temporarily unreachable or empty for migrating accounts
  if (cloudList === null || cloudList.length === 0) {
    const path = `users/${uid}/characters`;
    try {
      const snap = await withTimeout(
        getDocs(query(collection(db, path), limit(3))),
        5000,
        null
      );
      if (snap && snap.docs.length > 0) {
        const list: CloudCharacterSlot[] = [];
        for (const d of snap.docs) {
          const data = d.data() as CloudCharacterSlot;
          if (!SLOT_IDS.includes(data.slotId) || !data.saveData) continue;
          list.push({
            ...data,
            saveData: rehydrateGameState({
              ...data.saveData,
              ownerUid: uid,
              slotId: data.slotId,
              playerId: uid,
            }),
          });
        }
        if (cloudList !== null && cloudList.length === 0 && list.length > 0) {
          // One-time transparent migration from Firestore into Cloud SQL
          for (const slot of list) {
            void saveCharacterSlot(uid, slot.slotId, slot.saveData, false).catch(() => {});
          }
        }
        cloudList = list;
      }
    } catch (error) {
      if (isFirestorePermissionError(error) && cloudList === null) {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    }
  }

  const localBackups: Partial<Record<SlotId, LocalSlotBackupRecord | null>> = {};
  for (const slotId of SLOT_IDS) {
    localBackups[slotId] = readLocalSlotBackup(uid, slotId);
  }

  const reconciled = reconcileCharacterSlots(SLOT_IDS, cloudList, localBackups);
  for (const slot of reconciled.slotsToCacheLocally) {
    saveLocalSlotBackup(uid, slot.slotId, slot.saveData, false);
  }
  for (const pending of reconciled.pendingSlotsToUpload) {
    void saveCharacterSlot(uid, pending.slotId, pending.saveData, false).catch(() => {});
  }

  return reconciled.slots;
}

export async function saveCharacterSlot(
  uid: string,
  slotId: SlotId,
  state: GameState,
  isNew: boolean
): Promise<boolean> {
  const cleanState = serializeGameState({
    ...state,
    ownerUid: uid,
    slotId,
    playerId: uid,
  });
  const fields = sanitizeCharacterSlotFields({
    uid,
    slotId,
    characterName: state.characterName,
    realmIndex: state.realmIndex,
    realmName: getCharacterStatusLabel(state),
    ageYears: state.ageYears ?? 0,
    title: state.title || '',
    saveData: cleanState,
  });

  // Always persist per-slot backup locally first so progress is never lost
  saveLocalSlotBackup(uid, slotId, cleanState, true);

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return false;
  }

  // 1. Primary database: Cloud SQL via authenticated API
  let savedToCloudSql = false;
  try {
    const res = await fetchApiWithRetry(
      `/api/characters/${encodeURIComponent(slotId)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          characterName: fields.characterName,
          realmIndex: fields.realmIndex,
          realmName: fields.realmName,
          ageYears: fields.ageYears,
          title: fields.title,
          saveData: fields.saveData,
          displayName: auth.currentUser ? getSafeDisplayName(auth.currentUser) : undefined,
        }),
      },
      2
    );
    if (res && res.ok) {
      savedToCloudSql = true;
      saveLocalSlotBackup(uid, slotId, cleanState, false);
    }
  } catch (err) {
    console.warn('Cloud SQL save temporarily unavailable:', err);
  }

  if (savedToCloudSql) {
    return true;
  }

  // 2. Fallback to Firestore if Cloud SQL is temporarily unreachable
  const slotPath = `users/${uid}/characters/${slotId}`;
  const slotRef = doc(db, 'users', uid, 'characters', slotId);

  let attemptedOp: OperationType = isNew ? OperationType.CREATE : OperationType.UPDATE;
  try {
    const existingSnap = await getDoc(slotRef);
    if (existingSnap.exists()) {
      attemptedOp = OperationType.UPDATE;
      const existingData = existingSnap.data() as Record<string, unknown> | undefined;
      const hasValidImmutableHeader =
        existingData?.ownerUid === uid &&
        existingData?.slotId === slotId &&
        Boolean(existingData?.createdAt);
      if (hasValidImmutableHeader) {
        await updateDoc(slotRef, buildCharacterSlotUpdatePayload(fields, serverTimestamp()));
      } else {
        // Legacy/corrupt Firestore doc missing required immutable fields: replace atomically via delete + create
        await deleteDoc(slotRef);
        attemptedOp = OperationType.CREATE;
        await setDoc(slotRef, buildCharacterSlotCreatePayload(fields, serverTimestamp()));
      }
    } else {
      attemptedOp = OperationType.CREATE;
      await setDoc(slotRef, buildCharacterSlotCreatePayload(fields, serverTimestamp()));
    }

    saveLocalSlotBackup(uid, slotId, cleanState, false);
    return true;
  } catch (err) {
    if (isFirestorePermissionError(err)) {
      // Keep error diagnostic logged without crashing gameplay when Cloud SQL primary is merely restarting
      console.warn(
        `Fallback Firestore ${attemptedOp} denied at ${slotPath}; progress kept safely in local backup:`,
        err
      );
      return false;
    }
    console.warn('Fallback save temporarily unavailable, kept in local backup:', err);
    return false;
  }
}

export async function updateCharacterSlotCount(uid: string, count: number): Promise<void> {
  const safeCount = Math.max(0, Math.min(3, Math.floor(count)));
  try {
    const userRef = doc(db, 'users', uid);
    await withTimeout(
      updateDoc(userRef, {
        slotCount: safeCount,
        updatedAt: serverTimestamp(),
      }),
      3000,
      undefined
    );
  } catch {
    // Non-fatal if Firestore quota/offline or /users/{uid} not bootstrapped yet
  }
}

export async function deleteCharacterSlot(uid: string, slotId: SlotId): Promise<void> {
  removeLocalSlotBackup(uid, slotId);

  // 1. Delete from primary Cloud SQL database
  try {
    await fetchApiWithRetry(
      `/api/characters/${encodeURIComponent(slotId)}`,
      { method: 'DELETE' },
      2
    );
  } catch (err) {
    console.warn('Cloud SQL delete request failed:', err);
  }

  // 2. Also clean up any legacy Firestore copy if present
  try {
    await deleteDoc(doc(db, 'users', uid, 'characters', slotId));
  } catch {
    // Ignore missing Firestore doc
  }
}

export async function deleteCharacterSlotInFirestoreAsLv8(
  targetUid: string,
  slotId: SlotId
): Promise<void> {
  if (!targetUid || !SLOT_IDS.includes(slotId)) return;
  try {
    await deleteDoc(doc(db, 'users', targetUid, 'characters', slotId));
  } catch {
    // Ignore missing doc or unavailable Firestore
  }
}

export async function fetchAccountSlotsFromFirestoreAsLv8(
  targetUid: string
): Promise<CloudCharacterSlot[]> {
  if (!targetUid) return [];
  const path = `users/${targetUid}/characters`;
  try {
    const snap = await withTimeout(
      getDocs(query(collection(db, path), limit(3))),
      5000,
      null
    );
    if (!snap || snap.docs.length === 0) return [];
    const list: CloudCharacterSlot[] = [];
    for (const d of snap.docs) {
      const data = d.data() as CloudCharacterSlot;
      const slotId = (data.slotId || d.id) as SlotId;
      if (!SLOT_IDS.includes(slotId) || !data.saveData) continue;
      list.push({
        slotId,
        ownerUid: targetUid,
        characterName: String(data.characterName || data.saveData.characterName || 'ผู้ฝึกตน'),
        realmIndex: typeof data.realmIndex === 'number' ? data.realmIndex : 0,
        realmName: String(data.realmName || 'ชาวบ้านธรรมดา'),
        ageYears: typeof data.ageYears === 'number' ? data.ageYears : 0,
        title: String(data.title || ''),
        saveData: rehydrateGameState({
          ...data.saveData,
          ownerUid: targetUid,
          slotId,
          playerId: targetUid,
        }),
      });
    }
    return list.sort((a, b) => SLOT_IDS.indexOf(a.slotId) - SLOT_IDS.indexOf(b.slotId));
  } catch {
    return [];
  }
}

export async function saveAccountSlotToFirestoreFallbackAsLv8(
  targetUid: string,
  slotId: SlotId,
  state: GameState,
  isNew: boolean
): Promise<boolean> {
  if (!targetUid || !SLOT_IDS.includes(slotId)) return false;
  const cleanState = serializeGameState({
    ...state,
    ownerUid: targetUid,
    slotId,
    playerId: targetUid,
  });
  const fields = sanitizeCharacterSlotFields({
    uid: targetUid,
    slotId,
    characterName: state.characterName,
    realmIndex: state.realmIndex,
    realmName: getCharacterStatusLabel(state),
    ageYears: state.ageYears ?? 0,
    title: state.title || '',
    saveData: cleanState,
  });

  const slotRef = doc(db, 'users', targetUid, 'characters', slotId);
  try {
    const existingSnap = await getDoc(slotRef);
    if (existingSnap.exists()) {
      await updateDoc(slotRef, buildCharacterSlotUpdatePayload(fields, serverTimestamp()));
    } else {
      await setDoc(slotRef, buildCharacterSlotCreatePayload(fields, serverTimestamp()));
    }
    return true;
  } catch {
    return false;
  }
}

export async function deleteAccountDocsInFirestoreAsLv8(targetUid: string): Promise<void> {
  if (!targetUid) return;
  const deletions: Array<Promise<void>> = [
    ...SLOT_IDS.map((slotId) =>
      deleteDoc(doc(db, 'users', targetUid, 'characters', slotId)).catch(() => {})
    ),
    deleteDoc(doc(db, 'users', targetUid, 'private', 'info')).catch(() => {}),
    deleteDoc(doc(db, 'users', targetUid)).catch(() => {}),
    deleteDoc(doc(db, 'admins', targetUid)).catch(() => {}),
  ];
  await Promise.all(deletions);
}

export async function fetchRegisteredAccountsForAdmin(): Promise<UserAccountSummary[]> {
  try {
    const usersSnap = await getDocs(query(collection(db, 'users'), limit(100)));
    const adminsSnap = await getDocs(query(collection(db, 'admins'), limit(100)));

    const roleMap = new Map<string, AdminLevel>();
    for (const d of adminsSnap.docs) {
      const data = d.data();
      if (typeof data.adminLevel === 'number') {
        roleMap.set(d.id, data.adminLevel as AdminLevel);
      }
    }

    return usersSnap.docs.map((d) => {
      const data = d.data();
      return {
        uid: String(data.uid || d.id),
        displayName: String(data.displayName || 'ผู้ฝึกตน'),
        slotCount: typeof data.slotCount === 'number' ? data.slotCount : 0,
        adminLevel: roleMap.get(d.id) || 0,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
  }
}

export async function appointAdminRoleInFirestore(
  actorUid: string,
  targetUid: string,
  displayName: string,
  newLevel: AdminLevel
): Promise<void> {
  const sanitized = buildAdminRoleAppointment({
    actorUid: auth.currentUser?.uid || actorUid || '',
    targetUid,
    displayName,
    newLevel,
  });
  const adminRef = doc(db, 'admins', sanitized.targetUid);
  try {
    if (sanitized.mode === 'delete') {
      const existingSnap = await getDoc(adminRef);
      if (!existingSnap.exists()) {
        return;
      }
      await deleteDoc(adminRef);
    } else {
      await setDoc(adminRef, {
        uid: sanitized.targetUid,
        displayName: sanitized.displayName,
        adminLevel: sanitized.adminLevel,
        appointedBy: sanitized.actorUid,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      sanitized.mode === 'delete' ? OperationType.DELETE : OperationType.WRITE,
      `admins/${sanitized.targetUid}`
    );
  }
}

function toNullableIsoTimestamp(val: unknown): string | null {
  if (!val) return null;
  if (typeof val === 'string') return val;
  if (typeof val === 'object' && val !== null && 'toDate' in val && typeof (val as { toDate?: () => Date }).toDate === 'function') {
    try {
      return (val as { toDate: () => Date }).toDate().toISOString();
    } catch {
      return null;
    }
  }
  return null;
}

export async function fetchStaffRosterFromFirestore(viewerAdminLevel: AdminLevel): Promise<{
  ok: boolean;
  admins: Array<{ uid: string; displayName: string; adminLevel: number }>;
  presences: Array<{
    uid: string;
    displayName?: string;
    characterName?: string;
    adminLevel?: number;
    todayDateKey?: string;
    todaySeconds?: number;
    yesterdayDateKey?: string;
    yesterdaySeconds?: number;
    lastSeenAt?: string | null;
  }>;
}> {
  const adminsMap = new Map<string, { uid: string; displayName: string; adminLevel: number }>();
  const presences: Array<{
    uid: string;
    displayName?: string;
    characterName?: string;
    adminLevel?: number;
    todayDateKey?: string;
    todaySeconds?: number;
    yesterdayDateKey?: string;
    yesterdaySeconds?: number;
    lastSeenAt?: string | null;
  }> = [];
  let ok = false;

  const [adminsRes, presencesRes, usersRes] = await Promise.allSettled([
    getDocs(query(collection(db, 'admins'), limit(200))),
    getDocs(query(collection(db, 'staffPresence'), limit(200))),
    viewerAdminLevel >= 3
      ? getDocs(query(collection(db, 'users'), limit(200)))
      : Promise.resolve(null),
  ]);

  const userDisplayNameMap = new Map<string, string>();
  if (usersRes.status === 'fulfilled' && usersRes.value) {
    for (const d of usersRes.value.docs) {
      const data = d.data();
      const uid = typeof data.uid === 'string' && data.uid ? data.uid : d.id;
      const name = typeof data.displayName === 'string' ? data.displayName.trim() : '';
      if (uid && name) {
        userDisplayNameMap.set(uid, name);
      }
    }
  }

  if (adminsRes.status === 'fulfilled') {
    ok = true;
    for (const d of adminsRes.value.docs) {
      const data = d.data();
      const uid = typeof data.uid === 'string' && data.uid ? data.uid : d.id;
      const lvl = Number(data.adminLevel);
      if (!uid || !Number.isInteger(lvl) || lvl < 1 || lvl > 8) continue;
      const displayName =
        (typeof data.displayName === 'string' && data.displayName.trim()) ||
        userDisplayNameMap.get(uid) ||
        'ทีมงาน';
      adminsMap.set(uid, { uid, displayName, adminLevel: lvl });
    }
  }

  if (presencesRes.status === 'fulfilled') {
    ok = true;
    for (const d of presencesRes.value.docs) {
      const data = d.data();
      const uid = typeof data.uid === 'string' && data.uid ? data.uid : d.id;
      if (!uid) continue;
      presences.push({
        uid,
        displayName:
          (typeof data.displayName === 'string' && data.displayName.trim()) ||
          userDisplayNameMap.get(uid) ||
          undefined,
        characterName: typeof data.characterName === 'string' ? data.characterName : undefined,
        adminLevel: typeof data.adminLevel === 'number' ? data.adminLevel : undefined,
        todayDateKey: typeof data.todayDateKey === 'string' ? data.todayDateKey : undefined,
        todaySeconds: typeof data.todaySeconds === 'number' ? data.todaySeconds : undefined,
        yesterdayDateKey:
          typeof data.yesterdayDateKey === 'string' ? data.yesterdayDateKey : undefined,
        yesterdaySeconds:
          typeof data.yesterdaySeconds === 'number' ? data.yesterdaySeconds : undefined,
        lastSeenAt: toNullableIsoTimestamp(data.lastSeenAt) ?? toNullableIsoTimestamp(data.updatedAt),
      });
    }
  }

  return {
    ok,
    admins: Array.from(adminsMap.values()),
    presences,
  };
}

// Firestore-backed Tickets (persists across restarts)
export async function fetchFirestoreTickets(
  uid: string,
  adminLevel: AdminLevel
): Promise<SupportTicket[]> {
  const path = 'tickets';
  try {
    const q =
      adminLevel >= 1
        ? query(collection(db, path), orderBy('createdAt', 'desc'), limit(60))
        : query(collection(db, path), where('ownerUid', '==', uid), limit(30));

    const snap = await getDocs(q);
    const list: SupportTicket[] = snap.docs.map((d) => {
      const data = d.data();
      const createdTs = data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : new Date().toISOString();
      const updatedTs = data.updatedAt?.toDate ? data.updatedAt.toDate().toISOString() : createdTs;
      return {
        id: d.id,
        playerId: String(data.ownerUid || ''),
        playerName: String(data.playerName || 'ผู้ฝึกตน'),
        subject: String(data.subject || ''),
        category: data.category || 'อื่นๆ',
        message: String(data.message || ''),
        status: data.status || 'open',
        createdAt: createdTs,
        updatedAt: updatedTs,
        replies: Array.isArray(data.replies) ? (data.replies as SupportTicketReply[]) : [],
      };
    });
    list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createFirestoreTicket(params: {
  ownerUid: string;
  playerName: string;
  subject: string;
  category: SupportTicket['category'];
  message: string;
}): Promise<SupportTicket> {
  const ticketId = `tkt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const path = `tickets/${ticketId}`;
  try {
    await setDoc(doc(db, 'tickets', ticketId), {
      id: ticketId,
      ownerUid: params.ownerUid,
      playerName: params.playerName.trim().slice(0, 60),
      subject: params.subject.trim().slice(0, 80),
      category: params.category,
      message: params.message.trim().slice(0, 500),
      status: 'open',
      replies: [],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const nowIso = new Date().toISOString();
    return {
      id: ticketId,
      playerId: params.ownerUid,
      playerName: params.playerName.trim().slice(0, 60),
      subject: params.subject.trim().slice(0, 80),
      category: params.category,
      message: params.message.trim().slice(0, 500),
      status: 'open',
      createdAt: nowIso,
      updatedAt: nowIso,
      replies: [],
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function replyFirestoreTicket(params: {
  ticketId: string;
  existingReplies: SupportTicketReply[];
  authorId: string;
  authorName: string;
  authorAdminLevel: AdminLevel;
  message: string;
  newStatus?: SupportTicket['status'];
  isStaff: boolean;
}): Promise<void> {
  const path = `tickets/${params.ticketId}`;
  const updatedReplies = params.message.trim()
    ? [
        ...params.existingReplies,
        {
          id: `rep_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          authorId: params.authorId,
          authorName: params.authorName.slice(0, 40),
          authorAdminLevel: params.authorAdminLevel,
          message: params.message.trim().slice(0, 500),
          createdAt: new Date().toISOString(),
        },
      ].slice(-50)
    : params.existingReplies;

  const updatePayload: Record<string, unknown> = {
    replies: updatedReplies,
    updatedAt: serverTimestamp(),
  };
  if (params.isStaff && params.newStatus) {
    updatePayload.status = params.newStatus;
  }

  try {
    await updateDoc(doc(db, 'tickets', params.ticketId), updatePayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

function sanitizeFriendName(name: string, fallback = 'ผู้ฝึกตน'): string {
  const cleaned = (name || '').trim().slice(0, 40);
  return cleaned.length >= 1 ? cleaned : fallback;
}

function sanitizeFriendRealm(realm: string): string {
  const cleaned = (realm || '').trim().slice(0, 80);
  return cleaned.length >= 1 ? cleaned : 'ชาวบ้านธรรมดา';
}

function sanitizeFriendTitle(title?: string): string {
  return (title || '').trim().slice(0, 80);
}

function toIsoTimestamp(value: unknown): string {
  if (value && typeof value === 'object' && 'toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  return new Date().toISOString();
}

export async function fetchFriends(uid: string): Promise<FriendEntry[]> {
  const path = `users/${uid}/friends`;
  try {
    const snap = await getDocs(query(collection(db, path), limit(100)));
    const list: FriendEntry[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        uid: String(data.uid || uid),
        friendUid: String(data.friendUid || d.id),
        characterName: String(data.characterName || 'สหายยุทธภพ'),
        title: String(data.title || ''),
        realmName: String(data.realmName || 'ชาวบ้านธรรมดา'),
        addedAt: toIsoTimestamp(data.addedAt),
      };
    });
    list.sort((a, b) => a.characterName.localeCompare(b.characterName, 'th'));
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchFriendRequests(uid: string): Promise<{
  incoming: FriendRequestEntry[];
  outgoing: FriendRequestEntry[];
}> {
  const path = 'friendRequests';
  try {
    const [inSnap, outSnap] = await Promise.all([
      getDocs(query(collection(db, path), where('toUid', '==', uid), limit(50))),
      getDocs(query(collection(db, path), where('fromUid', '==', uid), limit(50))),
    ]);

    const mapDoc = (d: { id: string; data: () => Record<string, unknown> }): FriendRequestEntry => {
      const data = d.data();
      const statusRaw = data.status;
      const status: FriendRequestEntry['status'] =
        statusRaw === 'accepted' || statusRaw === 'declined' ? statusRaw : 'pending';
      return {
        id: String(data.id || d.id),
        fromUid: String(data.fromUid || ''),
        fromName: String(data.fromName || 'ผู้ฝึกตน'),
        fromTitle: String(data.fromTitle || ''),
        fromRealm: String(data.fromRealm || 'ชาวบ้านธรรมดา'),
        toUid: String(data.toUid || ''),
        toName: String(data.toName || 'ผู้ฝึกตน'),
        status,
        createdAt: toIsoTimestamp(data.createdAt),
      };
    };

    const incoming = inSnap.docs.map(mapDoc).filter((r) => r.status === 'pending');
    const outgoing = outSnap.docs.map(mapDoc).filter((r) => r.status === 'pending');

    incoming.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
    outgoing.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
    return { incoming, outgoing };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function sendFriendRequest(params: {
  fromUid: string;
  fromName: string;
  fromTitle: string;
  fromRealm: string;
  toUid: string;
  toName: string;
}): Promise<'sent' | 'already_friends' | 'already_pending' | 'incoming_exists' | 'self'> {
  if (!params.fromUid || !params.toUid || params.fromUid === params.toUid) {
    return 'self';
  }

  const friendLinkPath = `users/${params.fromUid}/friends/${params.toUid}`;
  try {
    const existingFriend = await getDoc(doc(db, 'users', params.fromUid, 'friends', params.toUid));
    if (existingFriend.exists()) {
      return 'already_friends';
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, friendLinkPath);
  }

  const reverseId = `${params.toUid}__${params.fromUid}`;
  try {
    const reverseSnap = await getDoc(doc(db, 'friendRequests', reverseId));
    if (reverseSnap.exists() && reverseSnap.data().status === 'pending') {
      return 'incoming_exists';
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `friendRequests/${reverseId}`);
  }

  const requestId = `${params.fromUid}__${params.toUid}`;
  const reqRef = doc(db, 'friendRequests', requestId);
  const reqPath = `friendRequests/${requestId}`;

  try {
    const existingReq = await getDoc(reqRef);
    if (existingReq.exists()) {
      const st = existingReq.data().status;
      if (st === 'pending') {
        return 'already_pending';
      }
      await deleteDoc(reqRef);
    }

    await setDoc(reqRef, {
      id: requestId,
      fromUid: params.fromUid,
      fromName: sanitizeFriendName(params.fromName),
      fromTitle: sanitizeFriendTitle(params.fromTitle),
      fromRealm: sanitizeFriendRealm(params.fromRealm),
      toUid: params.toUid,
      toName: sanitizeFriendName(params.toName),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return 'sent';
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, reqPath);
  }
}

export async function respondFriendRequest(params: {
  request: FriendRequestEntry;
  accept: boolean;
  responderName: string;
  responderTitle: string;
  responderRealm: string;
}): Promise<void> {
  const reqRef = doc(db, 'friendRequests', params.request.id);
  const path = `friendRequests/${params.request.id}`;
  try {
    if (!params.accept) {
      await updateDoc(reqRef, {
        status: 'declined',
        updatedAt: serverTimestamp(),
      });
      return;
    }

    const batch = writeBatch(db);
    batch.update(reqRef, {
      status: 'accepted',
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'users', params.request.toUid, 'friends', params.request.fromUid), {
      uid: params.request.toUid,
      friendUid: params.request.fromUid,
      characterName: sanitizeFriendName(params.request.fromName),
      title: sanitizeFriendTitle(params.request.fromTitle),
      realmName: sanitizeFriendRealm(params.request.fromRealm),
      addedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'users', params.request.fromUid, 'friends', params.request.toUid), {
      uid: params.request.fromUid,
      friendUid: params.request.toUid,
      characterName: sanitizeFriendName(params.responderName),
      title: sanitizeFriendTitle(params.responderTitle),
      realmName: sanitizeFriendRealm(params.responderRealm),
      addedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removeFriend(myUid: string, friendUid: string): Promise<void> {
  const path = `users/${myUid}/friends/${friendUid}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'users', myUid, 'friends', friendUid));
    batch.delete(doc(db, 'users', friendUid, 'friends', myUid));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function cancelFriendRequest(requestId: string): Promise<void> {
  const path = `friendRequests/${requestId}`;
  try {
    await deleteDoc(doc(db, 'friendRequests', requestId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export interface PersistentAuditLogEntry {
  id: string;
  timestamp: string;
  actorId: string;
  actorName: string;
  actorLevel: AdminLevel;
  action: string;
  targetId?: string;
  targetName?: string;
  summary: string;
  details?: string;
  isSensitive?: boolean;
  source?: 'cloud' | 'server';
}

function sanitizeAuditDocId(rawId?: string): string {
  const cleaned = (rawId || '').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  if (cleaned.length >= 4) return cleaned;
  return `aud_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export async function recordAdminAuditLogInFirestore(params: {
  id?: string;
  actorUid: string;
  actorName: string;
  actorLevel: AdminLevel;
  action: string;
  targetId?: string;
  targetName?: string;
  summary: string;
  details?: string;
  isSensitive?: boolean;
}): Promise<string | null> {
  if (!params.actorUid || params.actorLevel < 1) return null;
  const logId = sanitizeAuditDocId(params.id);
  const path = `auditLogs/${logId}`;
  const isSensitive = Boolean(params.isSensitive);
  const actorLevel = Math.max(1, Math.min(8, Math.floor(params.actorLevel))) as AdminLevel;
  const visibleToLv4 = !isSensitive && actorLevel <= 4;

  const cleanActorName = (params.actorName || `Admin Lv.${actorLevel}`).trim().slice(0, 80) || `Admin Lv.${actorLevel}`;
  const cleanAction = (params.action || 'admin_action').trim().slice(0, 64) || 'admin_action';
  const cleanTargetId = (params.targetId || '').trim().slice(0, 128);
  const cleanTargetName = (params.targetName || cleanTargetId || 'ระบบ').trim().slice(0, 80) || 'ระบบ';
  const cleanSummary = (params.summary || cleanAction).trim().slice(0, 300) || cleanAction;
  const cleanDetails = (params.details || '').trim().slice(0, 600);

  try {
    await setDoc(doc(db, 'auditLogs', logId), {
      id: logId,
      actorUid: params.actorUid,
      actorName: cleanActorName,
      actorLevel,
      action: cleanAction,
      targetId: cleanTargetId,
      targetName: cleanTargetName,
      summary: cleanSummary,
      details: cleanDetails,
      isSensitive,
      visibleToLv4,
      createdAt: serverTimestamp(),
    });
    return logId;
  } catch (error) {
    console.warn('recordAdminAuditLogInFirestore failed:', error);
    return null;
  }
}

export async function fetchAdminAuditLogsFromFirestore(
  viewerLevel: AdminLevel
): Promise<PersistentAuditLogEntry[]> {
  if (viewerLevel < 4) return [];
  const path = 'auditLogs';
  try {
    const q =
      viewerLevel >= 5
        ? query(collection(db, path), orderBy('createdAt', 'desc'), limit(250))
        : query(collection(db, path), where('visibleToLv4', '==', true), limit(150));

    const snap = await getDocs(q);
    const items: PersistentAuditLogEntry[] = snap.docs.map((d) => {
      const data = d.data();
      const actorLevelRaw = Number(data.actorLevel || 1);
      const actorLevel = Math.max(1, Math.min(8, Math.floor(actorLevelRaw))) as AdminLevel;
      const isSensitive = Boolean(data.isSensitive);
      return {
        id: String(data.id || d.id),
        timestamp: toIsoTimestamp(data.createdAt) || new Date().toISOString(),
        actorId: String(data.actorUid || ''),
        actorName: String(data.actorName || `Admin Lv.${actorLevel}`),
        actorLevel,
        action: String(data.action || 'admin_action'),
        targetId: data.targetId ? String(data.targetId) : undefined,
        targetName: data.targetName ? String(data.targetName) : undefined,
        summary: String(data.summary || ''),
        details: viewerLevel >= 5 && data.details ? String(data.details) : undefined,
        isSensitive,
        source: 'cloud',
      };
    });

    items.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    return items;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

// ============================================================================
// PERMANENT BOT QA REPORTS ARCHIVE (STRICTLY LV.8 ONLY, RETAINED UNLESS DELETED)
// ============================================================================

function sanitizeBotQaDocId(rawId: string): string {
  const cleaned = String(rawId || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 128);
  if (cleaned.length >= 1) return cleaned;
  return `qa_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function toValidBotQaKind(raw: unknown): BotQaReportKind {
  return raw === 'bug' || raw === 'balance' || raw === 'feature_request'
    ? raw
    : 'feature_request';
}

function toValidBotQaSeverity(raw: unknown): BotQaSeverity {
  return raw === 'high' || raw === 'medium' || raw === 'low' ? raw : 'medium';
}

function toValidBotQaStatus(raw: unknown): BotQaStatus {
  return raw === 'new' ||
    raw === 'acknowledged' ||
    raw === 'resolved' ||
    raw === 'dismissed'
    ? raw
    : 'new';
}

export async function fetchBotQaReportsFromFirestore(
  adminLevel: AdminLevel
): Promise<BotQaReport[]> {
  if (adminLevel !== 8 || !auth.currentUser?.uid) return [];
  const path = 'botQaReports';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(500));
    const snap = await getDocs(q);
    const items: BotQaReport[] = snap.docs.map((d) => {
      const data = d.data();
      const createdAtIso =
        typeof data.createdAtIso === 'string' && !Number.isNaN(new Date(data.createdAtIso).getTime())
          ? data.createdAtIso
          : toIsoTimestamp(data.createdAt) || new Date().toISOString();
      const updatedAtIso = toIsoTimestamp(data.updatedAt) || createdAtIso;
      const relatedFiles = Array.isArray(data.relatedFiles)
        ? data.relatedFiles.filter((f): f is string => typeof f === 'string').slice(0, 12)
        : [];
      const rawNote = typeof data.adminNote === 'string' ? data.adminNote.trim() : '';
      return {
        id: String(data.id || d.id),
        kind: toValidBotQaKind(data.kind),
        severity: toValidBotQaSeverity(data.severity),
        status: toValidBotQaStatus(data.status),
        reporterUid: String(data.reporterUid || 'bot_qa'),
        reporterName: String(data.reporterName || 'บอทผู้ทดสอบ'),
        reporterRealm: String(data.reporterRealm || 'ชาวบ้านธรรมดา'),
        title: String(data.title || 'รายงาน QA จากบอท'),
        summary: String(data.summary || ''),
        evidence: String(data.evidence || ''),
        suggestedFix: String(data.suggestedFix || ''),
        relatedFiles,
        monthsSimulated: Number.isFinite(Number(data.monthsSimulated))
          ? Math.max(0, Math.floor(Number(data.monthsSimulated)))
          : 0,
        adminNote: rawNote || undefined,
        createdAt: createdAtIso,
        updatedAt: updatedAtIso,
      };
    });
    items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return items;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveBotQaReportToFirestore(
  report: BotQaReport,
  adminLevel: AdminLevel
): Promise<boolean> {
  if (adminLevel !== 8 || !auth.currentUser?.uid) return false;
  const reportId = sanitizeBotQaDocId(report.id);
  const path = `botQaReports/${reportId}`;
  const ref = doc(db, 'botQaReports', reportId);

  const cleanStatus = toValidBotQaStatus(report.status);
  const cleanNote = String(report.adminNote || '').trim().slice(0, 260);
  const cleanReporterUid = sanitizeBotQaDocId(report.reporterUid || 'bot_qa');
  const cleanReporterName = String(report.reporterName || 'บอทผู้ทดสอบ').trim().slice(0, 80) || 'บอทผู้ทดสอบ';
  const cleanReporterRealm = String(report.reporterRealm || 'ชาวบ้านธรรมดา').trim().slice(0, 80) || 'ชาวบ้านธรรมดา';
  const cleanTitle = String(report.title || 'รายงาน QA จากบอท').trim().slice(0, 200) || 'รายงาน QA จากบอท';
  const cleanSummary = String(report.summary || cleanTitle).trim().slice(0, 1200) || cleanTitle;
  const cleanEvidence = String(report.evidence || 'บันทึกจากระบบทดสอบบอท').trim().slice(0, 1600) || 'บันทึกจากระบบทดสอบบอท';
  const cleanSuggestedFix = String(report.suggestedFix || 'ตรวจสอบและปรับปรุงเพิ่มเติม').trim().slice(0, 1200) || 'ตรวจสอบและปรับปรุงเพิ่มเติม';
  const cleanFiles = Array.isArray(report.relatedFiles)
    ? report.relatedFiles
        .filter((f): f is string => typeof f === 'string' && f.trim().length > 0)
        .map((f) => f.trim().slice(0, 160))
        .slice(0, 12)
    : [];
  const cleanMonths = Number.isFinite(report.monthsSimulated)
    ? Math.max(0, Math.min(100000, Math.floor(report.monthsSimulated)))
    : 0;
  const cleanCreatedAtIso =
    typeof report.createdAt === 'string' &&
    report.createdAt.length >= 10 &&
    report.createdAt.length <= 40 &&
    !Number.isNaN(new Date(report.createdAt).getTime())
      ? report.createdAt
      : new Date().toISOString();

  try {
    const existingSnap = await getDoc(ref);
    if (!existingSnap.exists()) {
      await setDoc(ref, {
        id: reportId,
        kind: toValidBotQaKind(report.kind),
        severity: toValidBotQaSeverity(report.severity),
        status: cleanStatus,
        reporterUid: cleanReporterUid,
        reporterName: cleanReporterName,
        reporterRealm: cleanReporterRealm,
        title: cleanTitle,
        summary: cleanSummary,
        evidence: cleanEvidence,
        suggestedFix: cleanSuggestedFix,
        relatedFiles: cleanFiles,
        monthsSimulated: cleanMonths,
        adminNote: cleanNote,
        createdAtIso: cleanCreatedAtIso,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return true;
    }

    const existingData = existingSnap.data();
    const prevStatus = toValidBotQaStatus(existingData.status);
    const prevNote = String(existingData.adminNote || '').trim();
    if (prevStatus === cleanStatus && prevNote === cleanNote) {
      return true;
    }

    await updateDoc(ref, {
      status: cleanStatus,
      adminNote: cleanNote,
      updatedAt: serverTimestamp(),
    });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateBotQaReportStatusInFirestore(
  report: BotQaReport,
  status: BotQaStatus,
  adminLevel: AdminLevel,
  adminNote?: string
): Promise<boolean> {
  if (adminLevel !== 8 || !auth.currentUser?.uid) return false;
  const reportId = sanitizeBotQaDocId(report.id);
  const path = `botQaReports/${reportId}`;
  const ref = doc(db, 'botQaReports', reportId);
  const cleanNote = String(
    typeof adminNote === 'string' ? adminNote : report.adminNote || ''
  )
    .trim()
    .slice(0, 260);

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      return await saveBotQaReportToFirestore(
        { ...report, id: reportId, status, adminNote: cleanNote || undefined },
        adminLevel
      );
    }
    await updateDoc(ref, {
      status,
      adminNote: cleanNote,
      updatedAt: serverTimestamp(),
    });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteBotQaReportFromFirestore(
  reportId: string,
  adminLevel: AdminLevel
): Promise<boolean> {
  if (adminLevel !== 8 || !auth.currentUser?.uid) return false;
  const cleanId = sanitizeBotQaDocId(reportId);
  const path = `botQaReports/${cleanId}`;
  try {
    await deleteDoc(doc(db, 'botQaReports', cleanId));
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
