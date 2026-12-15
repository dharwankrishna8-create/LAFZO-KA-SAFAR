# Security Specification — Lafzon Ka Safar

## 1. Data Invariants
1. **Admin-Only Verification**: `UserProfile.isVerified` can only be `true` when set by an administrator (`isAdmin()`). Standard users must create profiles with `isVerified == false` and cannot modify `isVerified` or `status` on update.
2. **PII Isolation**: User email, blocked/muted user lists, and privacy preferences live strictly in `/users/{userId}/private/info`, readable and writable only by the owner (`isOwner(userId)`) or an administrator.
3. **Unique Username & Ownership**: `/usernames/{username}` maps strictly to `uid == request.auth.uid` and cannot be reassigned or hijacked.
4. **Author & Timestamp Integrity**: Every post, comment, media asset, and report must match `authorId == request.auth.uid` (or `ownerId`/`reporterId`), validate `createdAt == request.time` on creation, and keep `authorId` and `createdAt` immutable on update.
5. **Draft & Moderation Isolation**: Posts with `isDraft == true` or `isModeratedHidden == true` are never exposed in public `list` or `get` queries; only the author or an administrator may read them.
6. **Atomic Social Counters**: Creating/deleting a like or follow must atomically sync with the parent counter (`likesCount`, `followersCount`, `followingCount`) using `existsAfter()` / `!existsAfter()`.
7. **Admin-Only Configuration**: `/app_config/*`, `/announcements/*`, and `/admins/*` mutations are strictly restricted to verified administrators.

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Self-Verification Create**: User creates `/users/{uid}` with `{ isVerified: true }`.
2. **Self-Verification Shadow Update**: User updates `/users/{uid}` changing `isVerified: true` alongside `bio`.
3. **Ghost Field Injection**: User creates `/posts/{postId}` including an undeclared field `{ adminOverride: true }`.
4. **Email Spoofing Admin**: Unverified email token (`email_verified: false`, `email: "dharwankrishna8@gmail.com"`) attempts to write `/app_config/main`.
5. **PII Cross-Read**: User B attempts `get` on `/users/{userA}/private/info`.
6. **Draft Scraping**: User B runs `list` on `/posts` without filtering `isDraft == false`.
7. **ID Poisoning**: User creates `/posts/{1500_char_string}` with oversized or invalid characters in document ID.
8. **Author Spoofing**: User B creates `/posts/{postId}` with `authorId: userA`.
9. **Client Timestamp Forgery**: User creates `/posts/{postId}` with backdated `createdAt`.
10. **Counter Manipulation**: User updates `/posts/{postId}` setting `likesCount: 9999` without creating `/likes/{uid}`.
11. **Report Tampering**: Normal user updates `/reports/{reportId}` setting `status: "resolved"`.
12. **App Branding Hijack**: Normal user updates `/app_config/main` changing `logoUrl` or `currentVersion`.
