import { desc, eq } from 'drizzle-orm';
import { db } from './index.ts';
import { botQaReports, botQaStats } from './schema.ts';
import type { BotQaReport, BotQaReportKind, BotQaSeverity, BotQaStatus } from '../types/game.ts';

const GLOBAL_STATS_ID = 'global';

function hasSqlConfig(): boolean {
  return Boolean(process.env['SQL_HOST'] && process.env['SQL_DB_NAME'] && process.env['SQL_USER']);
}

function toSafeKind(raw: string): BotQaReportKind {
  if (raw === 'bug' || raw === 'balance' || raw === 'feature_request') return raw;
  return 'feature_request';
}

function toSafeSeverity(raw: string): BotQaSeverity {
  if (raw === 'high' || raw === 'medium' || raw === 'low') return raw;
  return 'medium';
}

function toSafeStatus(raw: string): BotQaStatus {
  if (raw === 'new' || raw === 'acknowledged' || raw === 'resolved' || raw === 'dismissed') {
    return raw;
  }
  return 'new';
}

function toValidDate(iso: string | null | undefined, fallback = new Date()): Date {
  if (!iso) return fallback;
  const parsed = new Date(iso);
  return Number.isNaN(parsed.getTime()) ? fallback : parsed;
}

export interface PersistedBotQaStats {
  lastRunAt: string | null;
  totalMonthsSimulated: number;
  totalAnomaliesFound: number;
}

export async function loadAllBotQaReportsFromDb(): Promise<BotQaReport[] | null> {
  if (!hasSqlConfig()) return null;
  try {
    const rows = await db
      .select()
      .from(botQaReports)
      .orderBy(desc(botQaReports.createdAt));

    return rows.map((row) => ({
      id: row.id,
      kind: toSafeKind(row.kind),
      severity: toSafeSeverity(row.severity),
      status: toSafeStatus(row.status),
      reporterUid: row.reporterUid,
      reporterName: row.reporterName,
      reporterRealm: row.reporterRealm,
      title: row.title,
      summary: row.summary,
      evidence: row.evidence,
      suggestedFix: row.suggestedFix,
      relatedFiles: Array.isArray(row.relatedFiles)
        ? row.relatedFiles.filter((f): f is string => typeof f === 'string')
        : [],
      monthsSimulated: Number.isFinite(row.monthsSimulated) ? row.monthsSimulated : 0,
      adminNote: row.adminNote ?? undefined,
      createdAt: row.createdAt ? row.createdAt.toISOString() : new Date().toISOString(),
      updatedAt: row.updatedAt ? row.updatedAt.toISOString() : new Date().toISOString(),
    }));
  } catch (err) {
    console.warn('loadAllBotQaReportsFromDb failed:', err instanceof Error ? err.message : String(err));
    return null;
  }
}

export async function loadBotQaStatsFromDb(): Promise<PersistedBotQaStats | null> {
  if (!hasSqlConfig()) return null;
  try {
    const rows = await db
      .select()
      .from(botQaStats)
      .where(eq(botQaStats.id, GLOBAL_STATS_ID))
      .limit(1);

    const row = rows[0];
    if (!row) return null;
    return {
      lastRunAt: row.lastRunAt ? row.lastRunAt.toISOString() : null,
      totalMonthsSimulated: Number.isFinite(row.totalMonthsSimulated) ? row.totalMonthsSimulated : 0,
      totalAnomaliesFound: Number.isFinite(row.totalAnomaliesFound) ? row.totalAnomaliesFound : 0,
    };
  } catch (err) {
    console.warn('loadBotQaStatsFromDb failed:', err instanceof Error ? err.message : String(err));
    return null;
  }
}

export async function upsertBotQaReportInDb(report: BotQaReport): Promise<boolean> {
  if (!hasSqlConfig()) return false;
  try {
    const createdAt = toValidDate(report.createdAt);
    const updatedAt = toValidDate(report.updatedAt, createdAt);
    await db
      .insert(botQaReports)
      .values({
        id: report.id,
        kind: report.kind,
        severity: report.severity,
        status: report.status,
        reporterUid: report.reporterUid,
        reporterName: report.reporterName,
        reporterRealm: report.reporterRealm,
        title: report.title,
        summary: report.summary,
        evidence: report.evidence,
        suggestedFix: report.suggestedFix,
        relatedFiles: report.relatedFiles,
        monthsSimulated: report.monthsSimulated,
        adminNote: report.adminNote ?? null,
        createdAt,
        updatedAt,
      })
      .onConflictDoUpdate({
        target: botQaReports.id,
        set: {
          status: report.status,
          adminNote: report.adminNote ?? null,
          updatedAt,
        },
      });
    return true;
  } catch (err) {
    console.warn('upsertBotQaReportInDb failed:', err instanceof Error ? err.message : String(err));
    return false;
  }
}

export async function updateBotQaReportStatusInDb(
  id: string,
  status: BotQaStatus,
  updatedAtIso: string,
  adminNote?: string
): Promise<boolean> {
  if (!hasSqlConfig()) return false;
  try {
    const patch: {
      status: string;
      updatedAt: Date;
      adminNote?: string | null;
    } = {
      status,
      updatedAt: toValidDate(updatedAtIso),
    };
    if (typeof adminNote === 'string') {
      patch.adminNote = adminNote;
    }
    await db.update(botQaReports).set(patch).where(eq(botQaReports.id, id));
    return true;
  } catch (err) {
    console.warn('updateBotQaReportStatusInDb failed:', err instanceof Error ? err.message : String(err));
    return false;
  }
}

export async function deleteBotQaReportFromDb(id: string): Promise<boolean> {
  if (!hasSqlConfig()) return false;
  try {
    await db.delete(botQaReports).where(eq(botQaReports.id, id));
    return true;
  } catch (err) {
    console.warn('deleteBotQaReportFromDb failed:', err instanceof Error ? err.message : String(err));
    return false;
  }
}

export async function saveBotQaStatsInDb(stats: PersistedBotQaStats): Promise<boolean> {
  if (!hasSqlConfig()) return false;
  try {
    const now = new Date();
    const lastRunAt = stats.lastRunAt ? toValidDate(stats.lastRunAt, now) : null;
    await db
      .insert(botQaStats)
      .values({
        id: GLOBAL_STATS_ID,
        lastRunAt,
        totalMonthsSimulated: stats.totalMonthsSimulated,
        totalAnomaliesFound: stats.totalAnomaliesFound,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: botQaStats.id,
        set: {
          lastRunAt,
          totalMonthsSimulated: stats.totalMonthsSimulated,
          totalAnomaliesFound: stats.totalAnomaliesFound,
          updatedAt: now,
        },
      });
    return true;
  } catch (err) {
    console.warn('saveBotQaStatsInDb failed:', err instanceof Error ? err.message : String(err));
    return false;
  }
}
