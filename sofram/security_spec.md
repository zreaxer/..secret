# Security Specification — Bu Hafta Ne Yesem?

## 1. Data Invariants
1. **Strict Authentication & Email Verification**: All Firestore reads and writes require an authenticated user (`request.auth != null`) with `request.auth.token.email_verified == true`. Unauthenticated requests are unconditionally denied.
2. **PII & Profile Ownership**: `/users/{userId}` stores personal PII (`email`, `displayName`, `photoURL`) and preferences (`selectedMarketId`, `selectedCityId`). Only the matching owner (`request.auth.uid == userId`) may read, create, update, or delete their profile. Listing `/users` globally is strictly denied.
3. **Basket Subcollection Master Gate**: A `/users/{userId}/basket/{itemId}` document can only exist or be modified if its parent `/users/{userId}` profile document exists and `ownerId == userId == request.auth.uid`.
4. **Immutable Ownership & Creation Timestamps**: `uid`, `ownerId`, and `createdAt` are immutable after document creation. `createdAt` on create and `updatedAt` on create/update must strictly equal `request.time`.
5. **Bounded Types & Anti-Poisoning**: Every document ID (`userId`, `itemId`) must match `^[a-zA-Z0-9_\-]+$` and length `<= 128`. Every string field has strict `.size()` bounds. `quantity` must be an integer between `1` and `99`, and `estimatedPriceTry` must be a non-negative number (`>= 0 && <= 100000`).

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Profile Read**: Anonymous user attempts `get(/users/uid_victim)`. -> `PERMISSION_DENIED`
2. **Cross-User PII Read**: Authenticated `uid_attacker` attempts `get(/users/uid_victim)`. -> `PERMISSION_DENIED`
3. **Users Collection Scrape**: Authenticated `uid_attacker` attempts `list(/users)`. -> `PERMISSION_DENIED`
4. **Unverified Email Spoof**: Authenticated user with `email_verified: false` attempts `create(/users/uid_attacker)`. -> `PERMISSION_DENIED`
5. **Identity Spoofing on Profile Create**: `uid_attacker` writes `/users/uid_attacker` with `{ uid: "uid_victim", ... }`. -> `PERMISSION_DENIED`
6. **Shadow Ghost Field on Profile**: `uid_attacker` writes `/users/uid_attacker` with extra `{ isAdmin: true }`. -> `PERMISSION_DENIED`
7. **Client Timestamp Forgery**: `uid_attacker` creates `/users/uid_attacker` with backdated `createdAt` != `request.time`. -> `PERMISSION_DENIED`
8. **Orphaned Basket Item**: `uid_attacker` attempts `create(/users/uid_attacker/basket/item_1)` before `/users/uid_attacker` exists. -> `PERMISSION_DENIED`
9. **Cross-User Basket Write**: `uid_attacker` attempts `create(/users/uid_victim/basket/item_1)` or `ownerId: "uid_victim"`. -> `PERMISSION_DENIED`
10. **Path ID Poisoning**: `uid_attacker` creates `/users/uid_attacker/basket/invalid$id..` or 200-char ID. -> `PERMISSION_DENIED`
11. **Value Poisoning / Type Mismatch**: `uid_attacker` updates basket item with `quantity: -5` or `estimatedPriceTry: "free"` or 5KB `name`. -> `PERMISSION_DENIED`
12. **Immutable Field Tampering**: `uid_attacker` updates `/users/uid_attacker/basket/item_1` trying to alter `createdAt` or `ownerId` or add ghost field `discountOverride`. -> `PERMISSION_DENIED`
