import { MAX_REALM_INDEX } from '../data/cultivationStages';
import type { CloudCharacterSlot, GameState, SlotId } from '../types/game';

export const MAX_CHARACTER_AGE_YEARS = 500000;

export interface SanitizedCharacterSlotFields {
  slotId: SlotId;
  ownerUid: string;
  characterName: string;
  realmIndex: number;
  realmName: string;
  ageYears: number;
  title: string;
  saveData: GameState;
}

export interface LocalSlotBackupEntry {
  slotId: SlotId;
  ownerUid: string;
  characterName: string;
  realmIndex: number;
  realmName: string;
  ageYears: number;
  title: string;
  saveData: GameState;
  updatedAtMs: number;
  pendingSync: boolean;
}

export function sanitizeCharacterSlotFields(params: {
  uid: string;
  slotId: SlotId;
  characterName: string;
  realmIndex: number;
  realmName: string;
  ageYears: number;
  title: string;
  saveData: GameState;
}): SanitizedCharacterSlotFields {
  const cleanName = (params.characterName || '').trim().slice(0, 40) || 'ผู้ฝึกตน';
  const cleanRealmName = (params.realmName || '').trim().slice(0, 80) || 'ชาวบ้านธรรมดา';
  const cleanTitle = (params.title || '').trim().slice(0, 80);
  const rawRealm =
    typeof params.realmIndex === 'number' && Number.isFinite(params.realmIndex)
      ? Math.floor(params.realmIndex)
      : 0;
  const clampedRealm = Math.max(0, Math.min(MAX_REALM_INDEX, rawRealm));
  const rawAge =
    typeof params.ageYears === 'number' && Number.isFinite(params.ageYears)
      ? Math.floor(params.ageYears)
      : 0;
  const clampedAge = Math.max(0, Math.min(MAX_CHARACTER_AGE_YEARS, rawAge));
  const jsonSafeSaveData = JSON.parse(JSON.stringify(params.saveData)) as GameState;

  return {
    slotId: params.slotId,
    ownerUid: params.uid,
    characterName: cleanName,
    realmIndex: clampedRealm,
    realmName: cleanRealmName,
    ageYears: clampedAge,
    title: cleanTitle,
    saveData: jsonSafeSaveData,
  };
}

export function buildCharacterSlotCreatePayload<T>(
  fields: SanitizedCharacterSlotFields,
  timestampValue: T
) {
  return {
    slotId: fields.slotId,
    ownerUid: fields.ownerUid,
    characterName: fields.characterName,
    realmIndex: fields.realmIndex,
    realmName: fields.realmName,
    ageYears: fields.ageYears,
    title: fields.title,
    saveData: fields.saveData,
    createdAt: timestampValue,
    updatedAt: timestampValue,
  };
}

export function buildCharacterSlotUpdatePayload<T>(
  fields: SanitizedCharacterSlotFields,
  timestampValue: T
) {
  return {
    characterName: fields.characterName,
    realmIndex: fields.realmIndex,
    realmName: fields.realmName,
    ageYears: fields.ageYears,
    title: fields.title,
    saveData: fields.saveData,
    updatedAt: timestampValue,
  };
}

export function reconcileCharacterSlots(
  slotIds: readonly SlotId[],
  cloudList: CloudCharacterSlot[] | null,
  localBackups: Partial<Record<SlotId, LocalSlotBackupEntry | null>>
): {
  slots: CloudCharacterSlot[];
  slotsToCacheLocally: CloudCharacterSlot[];
  pendingSlotsToUpload: LocalSlotBackupEntry[];
} {
  const merged = new Map<SlotId, CloudCharacterSlot>();
  const slotsToCacheLocally: CloudCharacterSlot[] = [];
  const pendingSlotsToUpload: LocalSlotBackupEntry[] = [];

  if (cloudList) {
    for (const slot of cloudList) {
      merged.set(slot.slotId, slot);
      const localBackup = localBackups[slot.slotId];
      if (!localBackup || !localBackup.pendingSync) {
        slotsToCacheLocally.push(slot);
      }
    }
  }

  for (const slotId of slotIds) {
    const localBackup = localBackups[slotId];
    if (!localBackup) continue;
    if (cloudList === null || localBackup.pendingSync) {
      merged.set(slotId, {
        slotId: localBackup.slotId,
        ownerUid: localBackup.ownerUid,
        characterName: localBackup.characterName,
        realmIndex: localBackup.realmIndex,
        realmName: localBackup.realmName,
        ageYears: localBackup.ageYears,
        title: localBackup.title,
        saveData: localBackup.saveData,
      });
      if (cloudList !== null && localBackup.pendingSync) {
        pendingSlotsToUpload.push(localBackup);
      }
    }
  }

  const slots = Array.from(merged.values());
  slots.sort((a, b) => slotIds.indexOf(a.slotId) - slotIds.indexOf(b.slotId));

  return {
    slots,
    slotsToCacheLocally,
    pendingSlotsToUpload,
  };
}
