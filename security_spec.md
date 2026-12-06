# Firestore Security Specification — 배움터 (Baeumteo)

## 1. Data Invariants

1. **Default Deny**: Any path not explicitly matched (`/users/{userId}` or `/users/{userId}/messages/{messageId}`) is strictly denied.
2. **PII Isolation**: User profile documents contain PII (`email`, `name`). `get`, `create`, `update`, and `delete` are strictly restricted to the verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`). `list` on `/users` is strictly forbidden.
3. **Master Gate**: A chat message at `/users/{userId}/messages/{messageId}` cannot be read, created, or deleted unless the parent user profile `/users/{userId}` exists (`exists(...)`) and belongs to the verified caller.
4. **Immutability & Server Timestamps**: `uid` and `createdAt` on `UserProfile` are immutable after creation; `createdAt` and `updatedAt` must equal `request.time`. `ChatMessage` documents are append-only (updates are forbidden) and require `createdAt == request.time`.
5. **Volumetric & Key Constraints**: Every string has explicit `.size()` min/max bounds matching `firebase-blueprint.json`, IDs match `^[a-zA-Z0-9_\-]+$`, and `hasAll` / `hasOnly` / `affectedKeys().hasOnly(...)` block shadow fields.

## 2. The "Dirty Dozen" Adversarial Payloads

| # | Attack Class | Target Path | Adversarial Payload / Action | Expected Result |
|---|--------------|-------------|------------------------------|-----------------|
| 1 | Unauthenticated Read | `/users/user_a` | `GET` with `auth: null` | `PERMISSION_DENIED` |
| 2 | Cross-User PII Theft | `/users/user_b` | `GET` as verified `user_a` | `PERMISSION_DENIED` |
| 3 | User Enumeration (Blanket List) | `/users` | `LIST` as verified `user_a` | `PERMISSION_DENIED` |
| 4 | Unverified Email Write | `/users/user_a` | `CREATE` with `email_verified: false` | `PERMISSION_DENIED` |
| 5 | Shadow Field / Privilege Escalation | `/users/user_a` | `CREATE` with extra `{ "isAdmin": true, "role": "admin" }` | `PERMISSION_DENIED` |
| 6 | Identity Spoofing | `/users/user_a` | `CREATE` with `{ "uid": "user_b", ... }` | `PERMISSION_DENIED` |
| 7 | Client Timestamp Spoofing | `/users/user_a` | `CREATE` with client-forged `createdAt` != `request.time` | `PERMISSION_DENIED` |
| 8 | Immutable Field Tampering | `/users/user_a` | `UPDATE` modifying `uid` or `createdAt` | `PERMISSION_DENIED` |
| 9 | Value Poisoning (Oversized String) | `/users/user_a` | `UPDATE` setting `name` to 500-char string | `PERMISSION_DENIED` |
| 10 | ID Poisoning | `/users/user_a/messages/bad$id..!` | `CREATE` with invalid document ID characters | `PERMISSION_DENIED` |
| 11 | Orphaned Subcollection Write | `/users/user_a/messages/msg_1` | `CREATE` when parent `/users/user_a` does not exist | `PERMISSION_DENIED` |
| 12 | Immutable Message Tampering | `/users/user_a/messages/msg_1` | `UPDATE` altering `content` or `role` | `PERMISSION_DENIED` |
