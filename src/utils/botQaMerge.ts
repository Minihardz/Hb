import type { BotQaReport, BotQaStatus } from '../types/game.ts';

function normalizeTitleKey(title: string): string {
  return String(title || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '');
}

function toTimestampMs(iso: string | null | undefined): number {
  if (!iso) return 0;
  const ms = new Date(iso).getTime();
  return Number.isFinite(ms) ? ms : 0;
}

const STATUS_PROGRESS_RANK: Record<BotQaStatus, number> = {
  new: 0,
  acknowledged: 1,
  resolved: 2,
  dismissed: 2,
};

/**
 * Picks the winning version when the same Bot QA report exists in two sources
 * (e.g., server memory/Cloud SQL and Firestore permanent archive).
 * - Never loses an admin-reviewed status (`acknowledged` / `resolved` / `dismissed`)
 *   to a freshly-booted server's `'new'` copy.
 * - Among two reviewed copies (or two `'new'` copies), keeps the one with the newer `updatedAt`.
 * - Preserves the earlier `createdAt` so history timestamps don't jump forward on re-sync.
 */
export function pickPreferredBotQaReport(a: BotQaReport, b: BotQaReport): BotQaReport {
  const aUpdated = toTimestampMs(a.updatedAt || a.createdAt);
  const bUpdated = toTimestampMs(b.updatedAt || b.createdAt);

  const aReviewed = a.status !== 'new';
  const bReviewed = b.status !== 'new';

  let winner: BotQaReport;
  let loser: BotQaReport;

  if (aReviewed !== bReviewed) {
    // If one has been reviewed by Lv.8 and the other is still 'new', prefer the reviewed one
    // unless the 'new' one was explicitly re-opened strictly later (with a newer updatedAt).
    if (aReviewed) {
      winner = bUpdated > aUpdated + 1000 ? b : a;
    } else {
      winner = aUpdated > bUpdated + 1000 ? a : b;
    }
  } else if (aUpdated !== bUpdated) {
    winner = bUpdated > aUpdated ? b : a;
  } else if (STATUS_PROGRESS_RANK[b.status] !== STATUS_PROGRESS_RANK[a.status]) {
    winner = STATUS_PROGRESS_RANK[b.status] > STATUS_PROGRESS_RANK[a.status] ? b : a;
  } else {
    winner = a;
  }

  loser = winner === a ? b : a;

  const aCreated = toTimestampMs(a.createdAt);
  const bCreated = toTimestampMs(b.createdAt);
  const earliestCreatedAt =
    aCreated > 0 && bCreated > 0
      ? aCreated <= bCreated
        ? a.createdAt
        : b.createdAt
      : winner.createdAt || loser.createdAt;

  return {
    ...winner,
    createdAt: earliestCreatedAt,
    adminNote: winner.adminNote ?? loser.adminNote,
    relatedFiles:
      winner.relatedFiles.length > 0 ? winner.relatedFiles : loser.relatedFiles,
  };
}

/**
 * Merges Bot QA reports from multiple persistent layers (e.g., server Cloud SQL + Firestore).
 * - Preserves EVERY report from both layers unless its ID is explicitly in `deletedIds`.
 * - Deduplicates by exact `id` first, then by normalized title (preferring the reviewed / newer entry).
 * - Never truncates old reports automatically.
 * - Sorts newest `createdAt` first.
 */
export function mergeBotQaReports(
  primaryReports: readonly BotQaReport[],
  secondaryReports: readonly BotQaReport[],
  deletedIds?: ReadonlySet<string>
): BotQaReport[] {
  const byId = new Map<string, BotQaReport>();

  const ingest = (list: readonly BotQaReport[]) => {
    for (const rep of list) {
      if (!rep || !rep.id) continue;
      if (deletedIds && deletedIds.has(rep.id)) continue;
      const existing = byId.get(rep.id);
      if (!existing) {
        byId.set(rep.id, { ...rep, relatedFiles: [...(rep.relatedFiles || [])] });
      } else {
        byId.set(rep.id, pickPreferredBotQaReport(existing, rep));
      }
    }
  };

  ingest(primaryReports);
  ingest(secondaryReports);

  // Deduplicate accidental same-title duplicates generated after a cold restart
  const byTitle = new Map<string, BotQaReport>();
  for (const rep of byId.values()) {
    const titleKey = normalizeTitleKey(rep.title);
    if (!titleKey) {
      byTitle.set(`__id_${rep.id}`, rep);
      continue;
    }
    const prev = byTitle.get(titleKey);
    if (!prev) {
      byTitle.set(titleKey, rep);
    } else {
      byTitle.set(titleKey, pickPreferredBotQaReport(prev, rep));
    }
  }

  return Array.from(byTitle.values()).sort(
    (a, b) => toTimestampMs(b.createdAt) - toTimestampMs(a.createdAt)
  );
}

/**
 * Returns reports present in `source` that are missing from `target` (by id or normalized title)
 * or have a strictly newer `updatedAt` / changed status compared to `target`.
 * Used to sync only deltas and avoid redundant Firestore/DB writes.
 */
export function diffBotQaReportsToSync(
  sourceReports: readonly BotQaReport[],
  targetReports: readonly BotQaReport[]
): BotQaReport[] {
  const targetById = new Map<string, BotQaReport>();
  const targetByTitle = new Map<string, BotQaReport>();
  for (const t of targetReports) {
    if (!t?.id) continue;
    targetById.set(t.id, t);
    const tk = normalizeTitleKey(t.title);
    if (tk) targetByTitle.set(tk, t);
  }

  const toSync: BotQaReport[] = [];
  for (const src of sourceReports) {
    if (!src?.id) continue;
    const match = targetById.get(src.id) || targetByTitle.get(normalizeTitleKey(src.title));
    if (!match) {
      toSync.push(src);
      continue;
    }
    const preferred = pickPreferredBotQaReport(match, src);
    const statusChanged = preferred.status !== match.status;
    const noteChanged = (preferred.adminNote || '') !== (match.adminNote || '');
    const srcNewer = toTimestampMs(preferred.updatedAt) > toTimestampMs(match.updatedAt);
    if ((statusChanged || noteChanged) && (srcNewer || preferred.status === src.status)) {
      toSync.push({
        ...preferred,
        id: match.id, // keep target doc ID stable when updating an existing record
      });
    }
  }
  return toSync;
}

export function computeBotQaReportCounts(reports: readonly BotQaReport[]): {
  totalReports: number;
  newCount: number;
  bugCount: number;
  balanceCount: number;
  featureCount: number;
} {
  let newCount = 0;
  let bugCount = 0;
  let balanceCount = 0;
  let featureCount = 0;

  for (const r of reports) {
    if (r.status === 'new') newCount += 1;
    if (r.kind === 'bug') bugCount += 1;
    else if (r.kind === 'balance') balanceCount += 1;
    else if (r.kind === 'feature_request') featureCount += 1;
  }

  return {
    totalReports: reports.length,
    newCount,
    bugCount,
    balanceCount,
    featureCount,
  };
}
