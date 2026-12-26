# DriveEase Firestore Security Specification

## 1. Data Invariants
1. **Strict User Ownership & PII Isolation**: All profile, application, document, payment, and appointment records reside under `/users/{userId}` and can only be read or written by the verified authenticated owner (`request.auth.uid == userId && request.auth.token.email_verified == true` for writes).
2. **Identity Integrity**: `uid` / `ownerId` inside every document must equal the path `{userId}` and `request.auth.uid`, and cannot change on update.
3. **No Fabricated Official Actions**:
   - Client document writes may only set `status` to `'Not Uploaded'` or `'Uploaded'` (never `'Accepted'`).
   - Client payment and appointment writes must set `isDemo == true`.
4. **Temporal & Schema Integrity**: Every `create` validates `createdAt == request.time`, `updatedAt == request.time`, and exact key allowlists via `hasAll` + `hasOnly`. Every `update` validates `updatedAt == request.time`, `createdAt == existing().createdAt`, and `affectedKeys().hasOnly(...)`.
5. **Resource Bounds**: Every document ID passes `isValidId()`, every string enforces `.size()` limits, and arrays enforce `.size() <= 6`.

## 2. Dirty Dozen Negative Test Payloads
1. Cross-user profile read: User B attempts `GET /users/userA`.
2. Unverified email write: User with `email_verified: false` writes `/users/userA/applications/app1`.
3. Owner spoofing: User A writes `/users/userA/applications/app1` with `ownerId: "userB"`.
4. Shadow ghost field: Create `UserProfile` with extra `isAdmin: true`.
5. Forged timestamp: Create `ApplicationRecord` with client timestamp instead of `request.time`.
6. Falsified document verification: Create/update `DocumentMetadata` with `status: "Accepted"`.
7. Real payment spoofing: Create `PaymentDemoRecord` with `isDemo: false`.
8. Real appointment spoofing: Create `AppointmentDemoRecord` with `isDemo: false`.
9. Oversized ID poisoning: Create application at ID `a`.repeat(200) or containing spaces/slashes.
10. Unbounded array injection: Create application with 25 entries in `vehicleClasses`.
11. Immutable field mutation: Update `ApplicationRecord` attempting to alter `createdAt` or `ownerId`.
12. Terminal state tampering: Update cancelled appointment attempting to resurrect `status` or change `bookingRef`.
