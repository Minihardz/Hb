import { integer, jsonb, pgTable, serial, text, timestamp, uniqueIndex } from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const characterSlots = pgTable(
  'character_slots',
  {
    id: serial('id').primaryKey(),
    ownerUid: text('owner_uid').notNull(),
    slotId: text('slot_id').notNull(),
    characterName: text('character_name').notNull(),
    realmIndex: integer('realm_index').notNull().default(0),
    realmName: text('realm_name').notNull().default('ชาวบ้านธรรมดา'),
    ageYears: integer('age_years').notNull().default(0),
    title: text('title').notNull().default(''),
    saveData: jsonb('save_data').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('character_slots_owner_slot_unique').on(table.ownerUid, table.slotId)]
);

export const botQaReports = pgTable('bot_qa_reports', {
  id: text('id').primaryKey(),
  kind: text('kind').notNull(),
  severity: text('severity').notNull(),
  status: text('status').notNull().default('new'),
  reporterUid: text('reporter_uid').notNull(),
  reporterName: text('reporter_name').notNull(),
  reporterRealm: text('reporter_realm').notNull(),
  title: text('title').notNull(),
  summary: text('summary').notNull(),
  evidence: text('evidence').notNull(),
  suggestedFix: text('suggested_fix').notNull(),
  relatedFiles: jsonb('related_files').$type<string[]>().notNull().default([]),
  monthsSimulated: integer('months_simulated').notNull().default(0),
  adminNote: text('admin_note'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const botQaStats = pgTable('bot_qa_stats', {
  id: text('id').primaryKey(),
  lastRunAt: timestamp('last_run_at', { withTimezone: true }),
  totalMonthsSimulated: integer('total_months_simulated').notNull().default(0),
  totalAnomaliesFound: integer('total_anomalies_found').notNull().default(0),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export interface GiftCodeRewardItemRow {
  itemId: string;
  quantity: number;
}

export const giftCodes = pgTable('gift_codes', {
  code: text('code').primaryKey(),
  title: text('title').notNull().default('โค้ดแจกของรางวัล'),
  description: text('description').notNull().default(''),
  silver: integer('silver').notNull().default(0),
  spiritStones: integer('spirit_stones').notNull().default(0),
  fame: integer('fame').notNull().default(0),
  items: jsonb('items').$type<GiftCodeRewardItemRow[]>().notNull().default([]),
  maxClaims: integer('max_claims').notNull().default(50),
  claimedCount: integer('claimed_count').notNull().default(0),
  active: integer('active').notNull().default(1),
  createdByUid: text('created_by_uid').notNull(),
  createdByName: text('created_by_name').notNull(),
  createdByLevel: integer('created_by_level').notNull().default(5),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const giftCodeRedemptions = pgTable(
  'gift_code_redemptions',
  {
    id: serial('id').primaryKey(),
    code: text('code').notNull(),
    claimerUid: text('claimer_uid').notNull(),
    claimerName: text('claimer_name').notNull(),
    redeemedAt: timestamp('redeemed_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex('gift_code_redemptions_code_uid_unique').on(table.code, table.claimerUid)]
);




