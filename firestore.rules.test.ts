/**
 * Payload-First Security Test Cases for 배움터 Firestore Rules.
 * Verifies the 12 adversarial payloads ("Dirty Dozen") against our schema invariants.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; emailVerified: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_PAYLOADS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unauthenticated profile read',
    operation: 'get',
    path: '/users/user_a',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Cross-user PII read',
    operation: 'get',
    path: '/users/user_b',
    auth: { uid: 'user_a', emailVerified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Blanket users collection list',
    operation: 'list',
    path: '/users',
    auth: { uid: 'user_a', emailVerified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Unverified email profile create',
    operation: 'create',
    path: '/users/user_a',
    auth: { uid: 'user_a', emailVerified: false },
    payload: {
      uid: 'user_a',
      name: '김서연',
      email: 'seoyeon@example.kr',
      provider: 'password',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Shadow field injection (isAdmin)',
    operation: 'create',
    path: '/users/user_a',
    auth: { uid: 'user_a', emailVerified: true },
    payload: {
      uid: 'user_a',
      name: '김서연',
      email: 'seoyeon@example.kr',
      provider: 'google.com',
      isAdmin: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Identity spoofing in uid field',
    operation: 'create',
    path: '/users/user_a',
    auth: { uid: 'user_a', emailVerified: true },
    payload: {
      uid: 'user_b',
      name: '김서연',
      email: 'seoyeon@example.kr',
      provider: 'google.com',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Forged client timestamp on create',
    operation: 'create',
    path: '/users/user_a',
    auth: { uid: 'user_a', emailVerified: true },
    payload: {
      uid: 'user_a',
      name: '김서연',
      email: 'seoyeon@example.kr',
      provider: 'google.com',
      createdAt: '2020-01-01T00:00:00Z',
      updatedAt: '2020-01-01T00:00:00Z',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Immutable createdAt tampering on update',
    operation: 'update',
    path: '/users/user_a',
    auth: { uid: 'user_a', emailVerified: true },
    payload: {
      createdAt: '2020-01-01T00:00:00Z',
      name: '김서연',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Value poisoning with oversized name (> 50 chars)',
    operation: 'update',
    path: '/users/user_a',
    auth: { uid: 'user_a', emailVerified: true },
    payload: {
      name: '가'.repeat(500),
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'ID poisoning in message path variable',
    operation: 'create',
    path: '/users/user_a/messages/invalid$id..!',
    auth: { uid: 'user_a', emailVerified: true },
    payload: {
      userId: 'user_a',
      role: 'user',
      content: '안녕하세요',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Orphaned message creation without parent user doc',
    operation: 'create',
    path: '/users/user_ghost/messages/msg_1',
    auth: { uid: 'user_ghost', emailVerified: true },
    payload: {
      userId: 'user_ghost',
      role: 'user',
      content: '질문 있습니다',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Immutable chat message update attempt',
    operation: 'update',
    path: '/users/user_a/messages/msg_1',
    auth: { uid: 'user_a', emailVerified: true },
    payload: {
      content: '변조된 메시지',
    },
    expected: 'PERMISSION_DENIED',
  },
];
