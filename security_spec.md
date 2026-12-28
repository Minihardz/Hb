# Security Specification (Firestore Rules)

## Data Invariants
1. `config/owner` may only be created once when `!exists(/config/owner)`, with `ownerUid == request.auth.uid`, and can never be overwritten or deleted.
2. `admins/{userId}` can only receive `adminLevel == 8` during first-owner creation or via the bootstrapped owner email; Levels 1-7 can only be created/updated/deleted by an authenticated admin with `callerLevel >= 6` and strictly `< callerLevel`.
3. `users/{userId}` holds zero PII; email PII lives exclusively in `users/{userId}/private/info` readable only by `userId`.
4. `users/{userId}/characters/{slotId}` strictly restricts `slotId` to `slot_1`, `slot_2`, or `slot_3` (hard 3-character cap at the database layer).
5. `tickets/{ticketId}` are only readable by `ownerUid` or verified Admin Lv.1+; closed tickets cannot be mutated by non-staff.
6. `friendRequests/{requestId}` requires deterministic `requestId == fromUid + '__' + toUid` with `fromUid == request.auth.uid`, `toUid != request.auth.uid`, and `exists(/users/{toUid})`; only `fromUid` or `toUid` may read/delete, and only `toUid` may transition `status` from `pending` to `accepted` or `declined`.
7. `users/{userId}/friends/{friendUid}` can only be created atomically alongside an `accepted` `friendRequests` doc (`fromUid__toUid`) via `getAfter(...)`; neither user can fabricate mutual friendships unilaterally.
8. `auditLogs/{logId}` is append-only (`update` and `delete` permanently denied); only verified Admin Lv.1+ can create entries strictly matching `actorUid == request.auth.uid`, `actorLevel == callerAdminLevel()`, `visibleToLv4 == (!isSensitive && actorLevel <= 4)`, and `createdAt == request.time`. Only Admin Lv.5+ can read all entries, while Admin Lv.4 can only read entries with `visibleToLv4 == true`.

## Dirty Dozen Payloads (Must Return PERMISSION_DENIED)
1. Unauthenticated read/write on `/users/{uid}/characters/slot_1` -> DENIED.
2. Verified user creating `/admins/{uid}` with `adminLevel: 8` when `/config/owner` already exists -> DENIED.
3. Verified user overwriting `/config/owner` -> DENIED.
4. Admin Level 5 attempting to create or modify `/admins/{targetUid}` -> DENIED.
5. Admin Level 6 attempting to appoint `adminLevel: 6` or `7` or `8` -> DENIED.
6. User creating `/users/{uid}/characters/slot_4` (exceeding 3 characters) -> DENIED.
7. User reading `/users/{otherUid}/private/info` (PII scrape) -> DENIED.
8. User injecting ghost field `{ isAdmin: true }` into `/users/{uid}` -> DENIED.
9. User updating `createdAt` or `ownerUid` on `/users/{uid}/characters/slot_1` -> DENIED.
10. Unverified email account (`email_verified == false`) attempting write -> DENIED.
11. User creating `/tickets/{id}` with `status: 'closed'` or `ownerUid != request.auth.uid` -> DENIED.
12. Non-owner Level 0 user attempting to list `/tickets` without owner filter -> DENIED.
13. User creating `/users/{otherUid}/friends/{myUid}` without an accepted `friendRequests` transition -> DENIED.
14. Sender (`fromUid`) attempting to accept their own `/friendRequests/{fromUid}__{toUid}` -> DENIED.
15. Admin Level 4 attempting to read sensitive or Lv.5+ `/auditLogs/{logId}` -> DENIED.
16. Any user or Admin attempting to update or delete `/auditLogs/{logId}` or spoof another `actorUid` -> DENIED.
