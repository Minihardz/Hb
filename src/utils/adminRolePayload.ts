import { AdminLevel } from '../types/game';

export const FIRESTORE_DOC_ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;

export interface SanitizedAdminRoleAppointment {
  mode: 'delete' | 'upsert';
  actorUid: string;
  targetUid: string;
  displayName: string;
  adminLevel: AdminLevel;
}

/**
 * Normalizes and validates outgoing `/admins/{targetUid}` write inputs so they
 * strictly conform to `firebase-blueprint.json` and `firestore.rules` before
 * issuing any Firestore write.
 */
export function buildAdminRoleAppointment(input: {
  actorUid: string;
  targetUid: string;
  displayName?: string | null;
  newLevel: number;
}): SanitizedAdminRoleAppointment {
  const actorUid = String(input.actorUid || '').trim();
  const targetUid = String(input.targetUid || '').trim();

  if (!FIRESTORE_DOC_ID_REGEX.test(actorUid)) {
    throw new Error('รหัสผู้แต่งตั้งไม่ถูกต้อง');
  }
  if (!FIRESTORE_DOC_ID_REGEX.test(targetUid)) {
    throw new Error('รหัสบัญชีเป้าหมายไม่ถูกต้อง');
  }
  if (actorUid === targetUid) {
    throw new Error('ไม่สามารถปรับระดับสิทธิ์ของบัญชีตนเองผ่านหน้าต่างแต่งตั้งได้');
  }

  const parsedLevel = Number.isFinite(input.newLevel) ? Math.floor(input.newLevel) : -1;
  if (parsedLevel < 0 || parsedLevel > 7) {
    throw new Error('ระดับตำแหน่งที่แต่งตั้งได้ต้องอยู่ระหว่าง Lv.0 ถึง Lv.7');
  }

  const trimmedName = String(input.displayName || '').trim().slice(0, 80);
  const displayName = trimmedName.length >= 1 ? trimmedName : 'ผู้ฝึกตน';

  return {
    mode: parsedLevel === 0 ? 'delete' : 'upsert',
    actorUid,
    targetUid,
    displayName,
    adminLevel: parsedLevel as AdminLevel,
  };
}
