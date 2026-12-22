# Firestore Security Specification — The Great War Museum

## 1. Data Invariants
1. A visitor's collection document at `/users/{userId}` can only be read, created, updated, or deleted by the verified authenticated user whose `request.auth.uid == userId` and `request.auth.token.email_verified == true`.
2. `savedArtefactIds` is strictly bounded (`size() <= 100`) and validates element shape when non-empty.
3. No PII (`email`, `phone`, `address`) is stored in `/users/{userId}` or `/users/{userId}/notes/{artefactId}`.
4. An `ArtefactCuratorNote` at `/users/{userId}/notes/{artefactId}` cannot exist or be modified unless the parent `/users/{userId}` folio exists and is owned by `request.auth.uid`, and `artefactId` matches the document ID.
5. `ownerId`, `artefactId`, and `createdAt` are immutable once written; `createdAt` and `updatedAt` must equal `request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Be Denied)
1. **Cross-Tenant Read**: User B attempts `get(/users/userA)` -> `PERMISSION_DENIED`.
2. **Cross-Tenant List**: User B attempts `list(/users/userA/notes)` -> `PERMISSION_DENIED`.
3. **Spoofed Owner on Create**: User A attempts `create(/users/userA)` with `{ ownerId: "userB", ... }` -> `PERMISSION_DENIED`.
4. **Shadow Field Injection**: User A attempts `create(/users/userA)` with `{ ownerId, savedArtefactIds, isAdmin: true, ... }` -> `PERMISSION_DENIED` (`keys().hasOnly`).
5. **Unverified Email Bypass**: Authenticated user with `email_verified: false` attempts write -> `PERMISSION_DENIED`.
6. **Oversized ID Poisoning**: User A attempts `create(/users/userA/notes/<1500-char-id>)` -> `PERMISSION_DENIED` (`isValidId`).
7. **Unbounded Array Flood**: User A sends `savedArtefactIds` with 101 items -> `PERMISSION_DENIED`.
8. **Array Type Poisoning**: User A sends `savedArtefactIds: [12345]` -> `PERMISSION_DENIED`.
9. **Note Text Exhaustion**: User A sends note `text` of length 2001 characters -> `PERMISSION_DENIED`.
10. **Immutable Field Tampering**: User A attempts `update(/users/userA)` modifying `createdAt` or `ownerId` -> `PERMISSION_DENIED`.
11. **Backdated Timestamp Spoof**: User A sends `updatedAt: "2020-01-01T00:00:00Z"` instead of `request.time` -> `PERMISSION_DENIED`.
12. **Orphaned Note Write**: User A creates `/users/userA/notes/art-enigma-m3` before `/users/userA` exists -> `PERMISSION_DENIED` (Master Gate `get()`).
