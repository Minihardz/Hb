import { and, desc, eq, sql } from 'drizzle-orm';
import { db } from './index.ts';
import { characterSlots, users } from './schema.ts';

export async function getOrCreateUser(uid: string, email: string, displayName?: string) {
  try {
    const result = await db
      .insert(users)
      .values({
        uid,
        email,
        displayName: displayName || null,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email,
          displayName: displayName || null,
          updatedAt: new Date(),
        },
      })
      .returning();
    return result[0];
  } catch (error) {
    console.error('Database user upsert failed:', error);
    throw new Error('Database query failed.', { cause: error });
  }
}

export async function deleteUserAccount(uid: string) {
  try {
    await db.delete(characterSlots).where(eq(characterSlots.ownerUid, uid));
    await db.delete(users).where(eq(users.uid, uid));
    return true;
  } catch (error) {
    console.error('Database deleteUserAccount failed:', error);
    throw new Error('Database query failed.', { cause: error });
  }
}

export async function getUserSlots(ownerUid: string) {
  try {
    const rows = await db
      .select()
      .from(characterSlots)
      .where(eq(characterSlots.ownerUid, ownerUid));
    return rows;
  } catch (error) {
    console.error('Database getUserSlots failed:', error);
    throw new Error('Database query failed.', { cause: error });
  }
}

export async function upsertUserSlot(
  ownerUid: string,
  slotId: string,
  characterName: string,
  realmIndex: number,
  realmName: string,
  ageYears: number,
  title: string,
  saveData: unknown
) {
  try {
    const result = await db
      .insert(characterSlots)
      .values({
        ownerUid,
        slotId,
        characterName,
        realmIndex,
        realmName,
        ageYears,
        title,
        saveData,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [characterSlots.ownerUid, characterSlots.slotId],
        set: {
          characterName,
          realmIndex,
          realmName,
          ageYears,
          title,
          saveData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return result[0];
  } catch (error) {
    console.error('Database upsertUserSlot failed:', error);
    throw new Error('Database query failed.', { cause: error });
  }
}

export async function deleteUserSlot(ownerUid: string, slotId: string) {
  try {
    await db
      .delete(characterSlots)
      .where(and(eq(characterSlots.ownerUid, ownerUid), eq(characterSlots.slotId, slotId)));
    return true;
  } catch (error) {
    console.error('Database deleteUserSlot failed:', error);
    throw new Error('Database query failed.', { cause: error });
  }
}

export async function listUsersWithSlotCounts(maxRows = 120) {
  try {
    const rows = await db
      .select({
        uid: users.uid,
        displayName: users.displayName,
        slotCount: sql<number>`count(${characterSlots.id})::int`,
        updatedAt: users.updatedAt,
      })
      .from(users)
      .leftJoin(characterSlots, eq(users.uid, characterSlots.ownerUid))
      .groupBy(users.id, users.uid, users.displayName, users.updatedAt)
      .orderBy(desc(users.updatedAt))
      .limit(maxRows);
    return rows;
  } catch (error) {
    console.error('Database listUsersWithSlotCounts failed:', error);
    throw new Error('Database query failed.', { cause: error });
  }
}
