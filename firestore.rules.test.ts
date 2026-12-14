/**
 * Security Rules Verification Spec for /surprises/{surpriseId}
 * Documents expected ALLOW and PERMISSION_DENIED outcomes for the Dirty Dozen payloads.
 */

export interface SecurityTestCase {
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  auth: { uid: string; email_verified: boolean } | null;
  docId?: string;
  payload?: Record<string, unknown>;
  expected: 'ALLOW' | 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: SecurityTestCase[] = [
  {
    name: '1. Identity spoofing on create',
    operation: 'create',
    auth: { uid: 'attacker_uid', email_verified: true },
    docId: 'surprise_01',
    payload: {
      creatorUid: 'victim_uid',
      senderName: 'Attacker',
      recipientName: 'Friend',
      sceneType: 'tree',
      wishMessage: 'Merry Christmas!',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '2. Unverified email create',
    operation: 'create',
    auth: { uid: 'user_1', email_verified: false },
    docId: 'surprise_02',
    payload: {
      creatorUid: 'user_1',
      senderName: 'User',
      recipientName: 'Friend',
      sceneType: 'tree',
      wishMessage: 'Merry Christmas!',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '3. Shadow field injection on create',
    operation: 'create',
    auth: { uid: 'user_1', email_verified: true },
    docId: 'surprise_03',
    payload: {
      creatorUid: 'user_1',
      senderName: 'User',
      recipientName: 'Friend',
      sceneType: 'tree',
      wishMessage: 'Merry Christmas!',
      isAdmin: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '4. Client timestamp forgery',
    operation: 'create',
    auth: { uid: 'user_1', email_verified: true },
    docId: 'surprise_04',
    payload: {
      creatorUid: 'user_1',
      senderName: 'User',
      recipientName: 'Friend',
      sceneType: 'tree',
      wishMessage: 'Merry Christmas!',
      createdAt: '2020-01-01T00:00:00Z',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '5. Invalid sceneType enum',
    operation: 'create',
    auth: { uid: 'user_1', email_verified: true },
    docId: 'surprise_05',
    payload: {
      creatorUid: 'user_1',
      senderName: 'User',
      recipientName: 'Friend',
      sceneType: 'invalid_scene',
      wishMessage: 'Merry Christmas!',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '6. Document ID poisoning',
    operation: 'create',
    auth: { uid: 'user_1', email_verified: true },
    docId: 'bad$id!with*spaces',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '7. Oversized wishMessage payload',
    operation: 'create',
    auth: { uid: 'user_1', email_verified: true },
    docId: 'surprise_07',
    payload: {
      creatorUid: 'user_1',
      senderName: 'User',
      recipientName: 'Friend',
      sceneType: 'gift',
      wishMessage: 'x'.repeat(2000),
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '8. Unauthenticated or cross-user list scraping',
    operation: 'list',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '9. Cross-owner update hijack',
    operation: 'update',
    auth: { uid: 'attacker_uid', email_verified: true },
    docId: 'surprise_owned_by_victim',
    payload: { senderName: 'Hacked' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '10. Ownership transfer on update',
    operation: 'update',
    auth: { uid: 'owner_uid', email_verified: true },
    docId: 'surprise_owned_by_owner',
    payload: { creatorUid: 'other_uid' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '11. Value type poisoning on update',
    operation: 'update',
    auth: { uid: 'owner_uid', email_verified: true },
    docId: 'surprise_owned_by_owner',
    payload: { senderName: 12345 },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '12. Cross-owner delete',
    operation: 'delete',
    auth: { uid: 'attacker_uid', email_verified: true },
    docId: 'surprise_owned_by_victim',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: 'Positive: Public single-document get without login',
    operation: 'get',
    auth: null,
    docId: 'valid_surprise_id_123',
    expected: 'ALLOW',
  },
];
