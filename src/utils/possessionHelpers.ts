import { AdminLevel, CloudCharacterSlot, GameState, SlotId } from '../types/game';

export interface PossessionReturnSnapshot {
  slots: CloudCharacterSlot[];
  activeSlotId: SlotId | null;
  gameState: GameState | null;
  lobbyScreen: 'start' | 'creator';
}

export interface PossessionSession {
  targetUid: string;
  targetDisplayName: string;
  targetAdminLevel: AdminLevel;
  isSynthetic: boolean;
  slots: CloudCharacterSlot[];
  returnSnapshot: PossessionReturnSnapshot;
}

/**
 * Possession Mode ("โหมดสิงร่าง") is strictly exclusive to Supreme Admin Lv.8
 * and cannot be triggered on one's own account.
 */
export function canUsePossessionMode(
  adminLevel: AdminLevel,
  actorUid: string | null | undefined,
  targetUid: string | null | undefined
): boolean {
  if (adminLevel !== 8) return false;
  const cleanActor = (actorUid || '').trim();
  const cleanTarget = (targetUid || '').trim();
  if (!cleanActor || !cleanTarget) return false;
  return cleanActor !== cleanTarget;
}

export function upsertSlotInList(
  slots: CloudCharacterSlot[],
  nextSlot: CloudCharacterSlot,
  slotOrder: readonly SlotId[]
): CloudCharacterSlot[] {
  const withoutExisting = slots.filter((s) => s.slotId !== nextSlot.slotId);
  return [...withoutExisting, nextSlot].sort(
    (a, b) => slotOrder.indexOf(a.slotId) - slotOrder.indexOf(b.slotId)
  );
}

export function removeSlotFromList(
  slots: CloudCharacterSlot[],
  slotId: SlotId
): CloudCharacterSlot[] {
  return slots.filter((s) => s.slotId !== slotId);
}

/**
 * While Lv.8 is possessing another account, chat & plaza identity must show
 * the target account's real admin level (usually 0) and never leak Lv.8.
 */
export function resolveEffectiveChatAdminLevel(
  realAdminLevel: AdminLevel,
  possession: PossessionSession | null
): AdminLevel {
  if (!possession) return realAdminLevel;
  return possession.targetAdminLevel;
}

export function resolveEffectiveAccountUid(
  realUid: string | null | undefined,
  possession: PossessionSession | null
): string | null {
  if (possession) return possession.targetUid;
  return realUid || null;
}

/**
 * Never overwrite Lv.8's own browser localStorage save with a possessed target's state.
 */
export function shouldWriteLocalSaveBackup(possession: PossessionSession | null): boolean {
  return possession === null;
}
