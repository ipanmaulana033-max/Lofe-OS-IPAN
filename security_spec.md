# LIFE OS Security Specification (Phase 0)

## 1. Data Invariants
1. Every document under `/users/{userId}` and its subcollections (`projects`, `tasks`, `calendarEvents`, `scheduleProposals`, `habits`, `habitLogs`, `memories`, `dailyReviews`) MUST strictly belong to `request.auth.uid == userId` with `request.auth.token.email_verified == true`.
2. Every document ID (`userId`, `projectId`, `taskId`, `eventId`, `proposalId`, `habitId`, `logId`, `memoryId`, `reviewId`) MUST match `^[a-zA-Z0-9_\-]+$` and be `<= 128` characters.
3. Immutable ownership & temporal fields (`userId`, `createdAt`) MUST NOT be altered after creation, and `createdAt` / `updatedAt` MUST equal `request.time`.
4. `scheduleProposals` terminal states (`accepted`, `rejected`, `expired`) are locked once settled; no client may mutate a settled proposal.
5. `tasks` linked to a `projectId` (non-empty) require that the referenced project document exists under `/users/{userId}/projects/{projectId}`.
6. `habitLogs` require that the referenced `habitId` exists under `/users/{userId}/habits/{habitId}`.

## 2. The "Dirty Dozen" Adversarial Payloads (All Must Return PERMISSION_DENIED)
1. **Cross-User Read**: User B attempts `get(/users/userA/tasks/task1)`.
2. **Cross-User List**: User B attempts `list(/users/userA/tasks)`.
3. **Identity Spoofing on Create**: User A attempts to create `/users/userA/tasks/task1` with `userId: "userB"`.
4. **Shadow Ghost Field on Create**: User A attempts to create `/users/userA` with extra field `isAdmin: true`.
5. **Shadow Ghost Field on Update**: User A attempts to update `/users/userA/tasks/task1` adding `secretBypass: true`.
6. **ID Poisoning**: User A attempts to create `/users/userA/tasks/bad$id/..` or a 200-char ID.
7. **Unverified Email Write**: User A with `email_verified: false` attempts to write a task.
8. **Timestamp Forgery on Create**: User A submits `createdAt` set to a past client timestamp instead of `request.time`.
9. **Immutable Ownership Mutation**: User A updates `userId` on an existing project.
10. **Orphaned Task Reference**: User A creates a task with `projectId: "nonexistent_proj"`.
11. **Terminal Proposal Mutation**: User A updates a `scheduleProposals` doc whose existing `status == "accepted"` back to `"pending"`.
12. **Value Size Exhaustion**: User A creates a task with a 5,000-character `title` exceeding the 200-character limit.
