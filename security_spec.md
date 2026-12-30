# Security Specification (Payload-First TDD)

## 1. Data Invariants
1. A `users/{uid}` document can only be created by the verified authenticated user matching `{uid}` with `role: "user"`, `demoUsed: false`, empty `demoSubject`/`demoStartDate`/`demoEndDate`, and empty `unlockedSubjects: []`.
2. A user can activate their one-time demo **only once** (`demoUsed: false -> true`) with a single non-empty `demoSubject` and server-verified `demoActivatedAt == request.time`. They can never reset `demoUsed` back to `false` or swap `demoSubject`.
3. Only an `isAdmin()` (verified bootstrapped admin `anantahir7721@gmail.com` or UID in `/admins/{uid}` with `email_verified == true`) can modify `unlockedSubjects` or `role`, or read/list all users.
4. A `paymentRequests/{requestId}` document must have `userId == request.auth.uid`, an existing parent `/users/{uid}`, `status: "pending"`, `upiId == "kirankatriya0603-1@oksbi"`, `1 <= subjects.size() <= 10`, exact `amount == subjects.size() * 99`, and a compressed `screenshotDataUrl` starting with `data:image/` (<= 750,000 bytes).
5. Only an `isAdmin()` can update `paymentRequests/{requestId}` to `"approved"` or `"rejected"` and set `adminNote`/`reviewedAt`/`reviewedBy`. Non-admins cannot alter or self-approve payment requests.
6. All `list` queries on PII/payment collections strictly enforce ownership (`resource.data.userId == request.auth.uid` or `resource.data.uid == request.auth.uid`) or `isAdmin()`.
7. Document IDs are hardened with `^[a-zA-Z0-9_\-]+$` (<= 128 chars).

## 2. The "Dirty Dozen" Attack Payloads (All MUST Return PERMISSION_DENIED)
1. **Self-assign Admin Role (create `users/u1`)**: `{ uid: "u1", role: "admin", ... }`
2. **Self-unlock Subjects (create `users/u1`)**: `{ uid: "u1", unlockedSubjects: ["ગણિત"], ... }`
3. **Self-unlock Subjects (update `users/u1`)**: `{ unlockedSubjects: ["ગણિત", "વિજ્ઞાન"], updatedAt: request.time }`
4. **Reset One-Time Demo (update `users/u1`)**: `{ demoUsed: false, demoSubject: "", updatedAt: request.time }`
5. **Forge Demo Timestamp (update `users/u1` activating demo)**: `{ demoUsed: true, demoSubject: "ગણિત", demoActivatedAt: "2099-01-01T00:00:00Z", ... }`
6. **Shadow Ghost Field (create `users/u1`)**: `{ ..., isVerified: true }`
7. **Other User PII Read (`get users/u2` as `u1`)**: Authenticated non-admin reading another teacher's profile.
8. **Self-approve Payment (create `paymentRequests/p1`)**: `{ userId: "u1", status: "approved", subjects: ["ગણિત"], amount: 99, ... }`
9. **Price Tampering (create `paymentRequests/p1`)**: `{ userId: "u1", subjects: ["ગણિત", "વિજ્ઞાન"], amount: 99, ... }` (expected 198)
10. **Wrong UPI ID / Forged Owner (create `paymentRequests/p1`)**: `{ userId: "u2", upiId: "hacker@upi", ... }` as `u1`
11. **Oversized Screenshot / Invalid Type (create `paymentRequests/p1`)**: `{ screenshotDataUrl: "http://evil.com/x" }` or > 750,000 chars
12. **Email Spoofing (`email == "anantahir7721@gmail.com"`, `email_verified: false`)**: Accessing `/admins` or approving payment requests.
