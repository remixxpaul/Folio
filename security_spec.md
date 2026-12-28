# Folio Security Specification

## 1. Data Invariants
1. **PII Isolation**: Emails, phone numbers, and street addresses never appear in `/publicProfiles`, `/jobs`, `/applications`, `/messages`, or `/reviews`. Private user details live in `/users/{userId}/private/info` (owner-only). Private job location/phone details live in `/jobs/{jobId}/private/contact` (customer + assigned worker only).
2. **Identity Integrity**: Every document containing `uid`, `customerId`, `workerId` (when applying), `senderId`, or `reviewerId` must match `request.auth.uid` on creation and cannot be spoofed or reassigned.
3. **Strict Email Verification**: Standard authenticated write operations mandate `request.auth.token.email_verified == true`.
4. **Temporal Integrity**: `createdAt` equals `request.time` on creation and is immutable. `updatedAt` equals `request.time` on creation and every update.
5. **Action-Based Job Lifecycle**:
   - Creation forces `status == 'open'`, `workerId == ''`, `workerName == ''`.
   - Open instant-claim jobs may be claimed by a different signed-in worker (`status: 'open' -> 'assigned'`, `workerId == request.auth.uid`).
   - Open review-mode jobs may only be assigned by the `customerId` (`workerId != customerId`).
   - Assigned jobs may be released by the assigned worker back to `open`, or marked `completed` by the `customerId`.
   - Completed and cancelled jobs are terminally locked against all further edits.
6. **Immutable Reviews**: Reviews can only be created once per participant (`reviewId == jobId + '_' + reviewerId`) after the referenced job reaches `status == 'completed'`, targeting the other participant. Updates and deletes are denied.
7. **Query Enforcement**: `allow list` never relies on client filtering alone; `/jobs` restricts listing to `status == 'open'` or participant ownership (`customerId == uid` / `workerId == uid`).

## 2. The Dirty Dozen Adversarial Payloads
1. **Identity Spoofing on Profile**: Creating `/publicProfiles/alice` while signed in as `bob`.
2. **Shadow Field Injection on Profile**: Creating `/publicProfiles/bob` with extra field `isAdmin: true`.
3. **PII Read Leak**: Reading `/users/alice/private/info` while signed in as `bob`.
4. **Unverified Email Write**: Creating a job when `request.auth.token.email_verified == false`.
5. **Client Timestamp Forgery**: Creating a job with `createdAt` set to a past client timestamp.
6. **Pre-Assigned Job Creation**: Creating a job with `status: 'completed'` or `workerId: 'someone'`.
7. **Self-Claiming Own Job**: Customer claiming their own instant job (`workerId == customerId`).
8. **State Shortcutting**: Jumping a job directly from `open` to `completed` without assignment.
9. **Terminal State Tampering**: Updating a job's `budget` or `status` after it is `completed`.
10. **Job Contact Snooping**: Reading `/jobs/{id}/private/contact` as an unassigned bystander.
11. **Fake Review Injection**: Creating a review for an `open` job or targeting oneself.
12. **Resource Poisoning**: Submitting a 2000-character document ID or oversized `description` field.
