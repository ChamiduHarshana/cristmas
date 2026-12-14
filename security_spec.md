# Security Specification — Instant 3D Christmas AR Surprise

## 1. Data Invariants
1. **No PII Exposure**: Surprise documents in `/surprises/{surpriseId}` must never store user emails, phone numbers, or private account identifiers beyond `creatorUid`.
2. **Public Single-Doc Read Only**: Unauthenticated viewers with a direct surprise ID (`get`) can open and view `/surprises/{surpriseId}`, while collection-wide `list` queries are strictly locked to `resource.data.creatorUid == request.auth.uid`.
3. **Owner-Only Mutations**: Only authenticated, email-verified users may create surprises, and `creatorUid` must strictly equal `request.auth.uid`. Only the original owner may update or delete a surprise.
4. **Immutable Ownership & Creation Time**: `creatorUid` and `createdAt` can never be changed after creation.
5. **Strict Server Timestamps & Bounded Payloads**: `createdAt` (on create) and `updatedAt` (on create/update) must equal `request.time`. All string fields and document IDs have strict type, regex, and `.size()` caps to prevent resource poisoning or shadow fields.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Identity Spoofing on Create**: `{ creatorUid: "victim_uid", ... }` by `attacker_uid` -> DENIED.
2. **Unverified Email Create**: Verified check fails when `email_verified: false` -> DENIED.
3. **Shadow Field Injection on Create**: Valid fields + `isFeatured: true` -> DENIED by `hasOnly(...)`.
4. **Client Timestamp Forgery**: `createdAt: Timestamp(2020-01-01)` instead of `request.time` -> DENIED.
5. **Invalid Scene Enum**: `sceneType: "hacked_scene"` -> DENIED.
6. **Document ID Poisoning**: Creating `/surprises/../../admin$bad` or 200-char ID -> DENIED by `isValidId(surpriseId)`.
7. **Oversized Wish Payload (Denial of Wallet)**: `wishMessage` length > 1500 chars -> DENIED.
8. **Blanket List Scraping**: Unauthenticated or cross-user `list` on `/surprises` without `where('creatorUid', '==', auth.uid)` -> DENIED.
9. **Cross-Owner Update Hijack**: `attacker_uid` updates `victim_uid`'s surprise -> DENIED.
10. **Ownership Transfer on Update**: Owner sets `creatorUid: "other_uid"` on update -> DENIED.
11. **Value Poisoning on Update**: Owner updates `senderName: 12345` or `wishMessage: ""` -> DENIED by `isValidSurprise(incoming())`.
12. **Cross-Owner Delete**: `attacker_uid` deletes `victim_uid`'s surprise -> DENIED.
