/**
 * Security Rules Verification Contract ("Dirty Dozen" Adversarial Payloads)
 * Maps each adversarial payload from security_spec.md to its expected PERMISSION_DENIED rule gate.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  expectedResult: 'PERMISSION_DENIED';
  blockingRule: string;
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unauthenticated Profile Read',
    operation: 'get',
    path: '/users/user_a',
    auth: null,
    expectedResult: 'PERMISSION_DENIED',
    blockingRule: 'isOwner(userId) requires isVerifiedSignedIn()',
  },
  {
    id: 2,
    name: 'Cross-User PII Read',
    operation: 'get',
    path: '/users/user_victim',
    auth: { uid: 'user_attacker', email_verified: true },
    expectedResult: 'PERMISSION_DENIED',
    blockingRule: 'request.auth.uid == userId fails',
  },
  {
    id: 3,
    name: 'Global Users Collection Scrape',
    operation: 'list',
    path: '/users',
    auth: { uid: 'user_attacker', email_verified: true },
    expectedResult: 'PERMISSION_DENIED',
    blockingRule: 'Default deny + no allow list rule on /users',
  },
  {
    id: 4,
    name: 'Unverified Email Spoof',
    operation: 'create',
    path: '/users/user_attacker',
    auth: { uid: 'user_attacker', email_verified: false },
    payload: {
      uid: 'user_attacker',
      displayName: 'Spoofer',
      email: 'admin@example.com',
      selectedMarketId: 'bim',
      selectedCityId: 'istanbul',
    },
    expectedResult: 'PERMISSION_DENIED',
    blockingRule: 'request.auth.token.email_verified == true fails',
  },
  {
    id: 5,
    name: 'Identity Spoofing on Profile Create',
    operation: 'create',
    path: '/users/user_attacker',
    auth: { uid: 'user_attacker', email_verified: true },
    payload: {
      uid: 'user_victim',
      displayName: 'Fake',
      email: 'attacker@example.com',
      selectedMarketId: 'bim',
      selectedCityId: 'istanbul',
    },
    expectedResult: 'PERMISSION_DENIED',
    blockingRule: 'isValidUserProfile enforces data.uid == request.auth.uid',
  },
  {
    id: 6,
    name: 'Shadow Ghost Field on Profile',
    operation: 'create',
    path: '/users/user_attacker',
    auth: { uid: 'user_attacker', email_verified: true },
    payload: {
      uid: 'user_attacker',
      displayName: 'Attacker',
      email: 'attacker@example.com',
      selectedMarketId: 'bim',
      selectedCityId: 'istanbul',
      isAdmin: true,
    },
    expectedResult: 'PERMISSION_DENIED',
    blockingRule: "data.keys().hasOnly([...]) rejects 'isAdmin'",
  },
  {
    id: 7,
    name: 'Client Timestamp Forgery',
    operation: 'create',
    path: '/users/user_attacker',
    auth: { uid: 'user_attacker', email_verified: true },
    payload: {
      uid: 'user_attacker',
      displayName: 'Attacker',
      email: 'attacker@example.com',
      selectedMarketId: 'bim',
      selectedCityId: 'istanbul',
      createdAt: '2020-01-01T00:00:00Z',
      updatedAt: '2020-01-01T00:00:00Z',
    },
    expectedResult: 'PERMISSION_DENIED',
    blockingRule: 'incoming().createdAt == request.time fails',
  },
  {
    id: 8,
    name: 'Orphaned Basket Item Without Parent User',
    operation: 'create',
    path: '/users/user_attacker/basket/item_1',
    auth: { uid: 'user_attacker', email_verified: true },
    payload: {
      ownerId: 'user_attacker',
      name: 'Süt',
      amount: '1 L',
      selectedMarket: 'BİM',
      estimatedPriceTry: 32.5,
      packageSize: '1 L',
      checked: false,
      quantity: 1,
    },
    expectedResult: 'PERMISSION_DENIED',
    blockingRule: 'exists(/databases/$(database)/documents/users/$(userId)) fails',
  },
  {
    id: 9,
    name: 'Cross-User Basket Write',
    operation: 'create',
    path: '/users/user_victim/basket/item_1',
    auth: { uid: 'user_attacker', email_verified: true },
    payload: {
      ownerId: 'user_victim',
      name: 'Süt',
      amount: '1 L',
      selectedMarket: 'BİM',
      estimatedPriceTry: 32.5,
      packageSize: '1 L',
      checked: false,
      quantity: 1,
    },
    expectedResult: 'PERMISSION_DENIED',
    blockingRule: 'isOwner(userId) fails for non-matching UID',
  },
  {
    id: 10,
    name: 'Path ID Poisoning',
    operation: 'create',
    path: '/users/user_attacker/basket/bad$id..script',
    auth: { uid: 'user_attacker', email_verified: true },
    expectedResult: 'PERMISSION_DENIED',
    blockingRule: 'isValidId(itemId) regex ^[a-zA-Z0-9_\\-]+$ fails',
  },
  {
    id: 11,
    name: 'Value Poisoning (Negative Quantity)',
    operation: 'update',
    path: '/users/user_attacker/basket/item_1',
    auth: { uid: 'user_attacker', email_verified: true },
    payload: {
      quantity: -5,
    },
    expectedResult: 'PERMISSION_DENIED',
    blockingRule: 'isValidBasketItem checks data.quantity is int && >= 1 && <= 99',
  },
  {
    id: 12,
    name: 'Immutable Field Tampering on Update',
    operation: 'update',
    path: '/users/user_attacker/basket/item_1',
    auth: { uid: 'user_attacker', email_verified: true },
    payload: {
      ownerId: 'user_other',
      checked: true,
    },
    expectedResult: 'PERMISSION_DENIED',
    blockingRule: 'incoming().ownerId == existing().ownerId and affectedKeys().hasOnly(...) reject write',
  },
];
