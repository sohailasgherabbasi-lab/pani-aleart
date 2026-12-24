# Paani Alert Karachi — Security Specification

## 1. Data Invariants
1. **No PII in Public Feed**: `/complaints/{complaintId}` never stores phone numbers, emails, or private house numbers. All public list queries explicitly filter `isPublic == true`.
2. **PII Isolation on Tankers**: `/tankerRequests/{requestId}` stores citizen `phone` and `address`. Reads and lists are strictly limited to `requesterUid == request.auth.uid` or verified admins.
3. **Immutable Identity & Timestamps**: `reporterUid`, `requesterUid`, `createdAt`, and `ticketId`/`tokenCode` cannot be mutated after creation. Timestamps must match `request.time`.
4. **No Self-Assigned Status or Admin Escalation**: Citizens creating a complaint must set `status == 'Pending'`, `upvotes == 1`, `verifications == 1`. Only verified admins can transition `status` (`Pending` → `In Progress` → `Resolved`) or toggle global heavy rain alerts.
5. **Terminal State Protection**: Once a complaint reaches `Resolved`, non-admin updates (votes/verifications) are rejected.
6. **Atomic Vote Tracking**: Every complaint vote or verification writes `/complaints/{complaintId}/votes/{uid}` and increments the corresponding counter by exactly `+1` inside the same batch.
7. **Strict Validation**: Every string field enforces `.size()` limits, enums are allowlisted, IDs match `^[a-zA-Z0-9_\-]+$`, and `hasOnly()` blocks shadow fields.

## 2. Dirty Dozen Attack Payloads
1. **Shadow Field Injection on Complaint Create**: Adding `{ isVerified: true, role: "admin" }` → rejected by `hasOnly`.
2. **Identity Spoofing on Complaint Create**: Setting `reporterUid` to another user's UID → rejected by `incoming().reporterUid == request.auth.uid`.
3. **Fake Initial Status**: Creating a complaint with `status: "Resolved"` → rejected by `incoming().status == 'Pending'`.
4. **Inflated Initial Counter**: Creating a complaint with `upvotes: 9999` → rejected by `incoming().upvotes == 1`.
5. **Unverified Admin Email Spoof**: Updating complaint status with matching admin email but `email_verified: false` → rejected by `isVerifiedEmail()`.
6. **Non-Admin Status Change**: Citizen updating `status` field directly → rejected by `affectedKeys().hasOnly(...)`.
7. **Vote Poisoning**: Non-admin setting `upvotes: 500` instead of incrementing by `+1` → rejected by `incoming().upvotes == existing().upvotes + 1`.
8. **Cross-User Tanker PII Read**: Citizen A reading Citizen B's `/tankerRequests/{id}` → rejected by `existing().requesterUid == request.auth.uid || isAdmin()`.
9. **Blanket Tanker List Scrape**: Listing `/tankerRequests` without `where('requesterUid', '==', uid)` → rejected by query rule.
10. **ID Poisoning**: Creating `/complaints/{1500-char-id}` → rejected by `isValidId(complaintId)`.
11. **Value Poisoning on Description**: Sending a 50KB description string → rejected by `description.size() <= 600`.
12. **Client-Tampered Timestamp**: Sending backdated `createdAt` instead of `serverTimestamp()` → rejected by `incoming().createdAt == request.time`.
