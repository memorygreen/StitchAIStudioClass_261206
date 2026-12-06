import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  createUserWithEmailAndPassword,
  deleteUser,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile as updateFirebaseAuthProfile,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import {
  BLUEPRINT_LIMITS,
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
} from '../firebase.ts';
import type { AuthProviderType, User } from '../types.ts';

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  login: (email: string, password: string) => Promise<User>;
  signup: (name: string, email: string, password: string, passwordConfirm: string) => Promise<User>;
  loginWithGoogle: () => Promise<User>;
  logout: () => Promise<void>;
  updateProfile: (name: string, email: string) => Promise<User>;
  deleteAccount: () => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshVerificationStatus: () => Promise<boolean>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function detectProvider(firebaseUser: FirebaseUser): AuthProviderType {
  const isGoogle = firebaseUser.providerData.some((p) => p.providerId === 'google.com');
  return isGoogle ? 'google.com' : 'password';
}

function sanitizeName(raw: string | null | undefined, email: string): string {
  const trimmed = (raw ?? '').trim();
  if (trimmed.length >= BLUEPRINT_LIMITS.NAME_MIN_LENGTH) {
    return trimmed.slice(0, BLUEPRINT_LIMITS.NAME_MAX_LENGTH);
  }
  const emailPrefix = email.split('@')[0]?.trim() || '학습자';
  return emailPrefix.slice(0, BLUEPRINT_LIMITS.NAME_MAX_LENGTH);
}

function sanitizeEmail(raw: string | null | undefined): string {
  return (raw ?? '').trim().toLowerCase().slice(0, BLUEPRINT_LIMITS.EMAIL_MAX_LENGTH);
}

function mapFirebaseAuthError(error: unknown, fallback: string): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';

  switch (code) {
    case 'auth/email-already-in-use':
      return '이미 가입된 이메일 주소입니다. 로그인을 시도해 주세요.';
    case 'auth/invalid-email':
      return '올바른 이메일 형식을 입력해 주세요.';
    case 'auth/weak-password':
      return '비밀번호는 6자 이상으로 입력해 주세요.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return '이메일 또는 비밀번호가 올바르지 않습니다.';
    case 'auth/operation-not-allowed':
      return 'Firebase Console에서 이메일/비밀번호 로그인 제공업체를 활성화해 주세요. (Authentication > Sign-in method)';
    case 'auth/too-many-requests':
      return '요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.';
    case 'auth/popup-closed-by-user':
      return 'Google 로그인 창이 닫혔습니다. 다시 시도해 주세요.';
    case 'auth/popup-blocked':
      return '브라우저에서 팝업이 차단되었습니다. 팝업 차단을 해제한 뒤 다시 시도해 주세요.';
    case 'auth/cancelled-popup-request':
      return '이미 로그인 창이 열려 있습니다. 잠시 후 다시 시도해 주세요.';
    case 'auth/requires-recent-login':
      return '보안을 위해 다시 로그인한 뒤 회원 탈퇴를 진행해 주세요.';
    case 'auth/network-request-failed':
      return '네트워크 연결을 확인한 뒤 다시 시도해 주세요.';
    default:
      if (error instanceof Error && error.message && !error.message.startsWith('{')) {
        return error.message;
      }
      return fallback;
  }
}

function buildFallbackUser(firebaseUser: FirebaseUser): User {
  const rawEmail =
    firebaseUser.email ||
    firebaseUser.providerData.find((p) => typeof p.email === 'string' && p.email.trim().length > 0)
      ?.email ||
    '';
  const email = sanitizeEmail(rawEmail);
  return {
    id: firebaseUser.uid,
    name: sanitizeName(firebaseUser.displayName, email),
    email,
    provider: detectProvider(firebaseUser),
    emailVerified: firebaseUser.emailVerified,
    createdAt: firebaseUser.metadata.creationTime ?? new Date().toISOString(),
  };
}

const inFlightProfileSyncs = new Map<string, Promise<User>>();
const pendingSignupNames = new Map<string, string>();

async function performProfileSync(
  firebaseUser: FirebaseUser,
  overrideName?: string,
): Promise<User> {
  const fallbackUser = buildFallbackUser(firebaseUser);
  if (!BLUEPRINT_LIMITS.ID_PATTERN.test(firebaseUser.uid)) {
    return fallbackUser;
  }

  const email = fallbackUser.email;
  const preferredName = overrideName ?? pendingSignupNames.get(email) ?? firebaseUser.displayName;
  const name = sanitizeName(preferredName, email);
  const provider = fallbackUser.provider;

  if (!BLUEPRINT_LIMITS.EMAIL_PATTERN.test(email)) {
    return fallbackUser;
  }

  const userPath = `users/${firebaseUser.uid}`;
  const userRef = doc(db, 'users', firebaseUser.uid);

  try {
    return await runTransaction(db, async (tx) => {
      const snap = await tx.get(userRef);
      if (snap.exists()) {
        const data = snap.data();
        const createdTs = data.createdAt as Timestamp | undefined;
        return {
          id: firebaseUser.uid,
          name: typeof data.name === 'string' && data.name.trim() ? data.name : name,
          email:
            typeof data.email === 'string' && data.email.trim() ? data.email : fallbackUser.email,
          provider: data.provider === 'google.com' ? 'google.com' : 'password',
          emailVerified: firebaseUser.emailVerified,
          createdAt: createdTs?.toDate ? createdTs.toDate().toISOString() : fallbackUser.createdAt,
        };
      }

      tx.set(userRef, {
        uid: firebaseUser.uid,
        name,
        email,
        provider,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      return {
        id: firebaseUser.uid,
        name,
        email,
        provider,
        emailVerified: firebaseUser.emailVerified,
        createdAt: new Date().toISOString(),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

async function ensureFirestoreProfile(
  firebaseUser: FirebaseUser,
  overrideName?: string,
): Promise<User> {
  const existingPromise = inFlightProfileSyncs.get(firebaseUser.uid);
  if (existingPromise) {
    return existingPromise;
  }

  const syncPromise = performProfileSync(firebaseUser, overrideName).finally(() => {
    inFlightProfileSyncs.delete(firebaseUser.uid);
  });
  inFlightProfileSyncs.set(firebaseUser.uid, syncPromise);
  return syncPromise;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        setUser(null);
        setAuthReady(true);
        return;
      }

      try {
        const syncedUser = await ensureFirestoreProfile(firebaseUser);
        setUser(syncedUser);
      } catch (err) {
        console.error('Failed to sync Firestore profile:', err);
        setUser(buildFallbackUser(firebaseUser));
      } finally {
        setAuthReady(true);
      }
    });

    return unsubscribe;
  }, []);

  const login = useCallback(async (email: string, password: string): Promise<User> => {
    const normalizedEmail = sanitizeEmail(email);
    if (!BLUEPRINT_LIMITS.EMAIL_PATTERN.test(normalizedEmail)) {
      throw new Error('올바른 이메일 형식을 입력해 주세요.');
    }
    if (!password) {
      throw new Error('비밀번호를 입력해 주세요.');
    }

    try {
      const cred = await signInWithEmailAndPassword(auth, normalizedEmail, password);
      const syncedUser = await ensureFirestoreProfile(cred.user);
      setUser(syncedUser);
      return syncedUser;
    } catch (error) {
      throw new Error(mapFirebaseAuthError(error, '로그인에 실패했습니다.'));
    }
  }, []);

  const signup = useCallback(
    async (
      name: string,
      email: string,
      password: string,
      passwordConfirm: string,
    ): Promise<User> => {
      const trimmedName = name.trim();
      const normalizedEmail = sanitizeEmail(email);

      if (
        trimmedName.length < BLUEPRINT_LIMITS.NAME_MIN_LENGTH ||
        trimmedName.length > BLUEPRINT_LIMITS.NAME_MAX_LENGTH
      ) {
        throw new Error('이름을 1자 이상 50자 이하로 입력해 주세요.');
      }
      if (
        normalizedEmail.length < BLUEPRINT_LIMITS.EMAIL_MIN_LENGTH ||
        normalizedEmail.length > BLUEPRINT_LIMITS.EMAIL_MAX_LENGTH ||
        !BLUEPRINT_LIMITS.EMAIL_PATTERN.test(normalizedEmail)
      ) {
        throw new Error('올바른 이메일 형식을 입력해 주세요.');
      }
      if (password.length < 6 || password.length > 128) {
        throw new Error('비밀번호는 6자 이상 128자 이하로 입력해 주세요.');
      }
      if (password !== passwordConfirm) {
        throw new Error('비밀번호와 비밀번호 확인이 일치하지 않습니다.');
      }

      pendingSignupNames.set(normalizedEmail, trimmedName);
      try {
        const cred = await createUserWithEmailAndPassword(auth, normalizedEmail, password);
        await updateFirebaseAuthProfile(cred.user, { displayName: trimmedName });
        try {
          await sendEmailVerification(cred.user);
        } catch {
          // Verification email delivery issues should not block account creation
        }

        const syncedUser = await ensureFirestoreProfile(cred.user, trimmedName);
        setUser(syncedUser);
        return syncedUser;
      } catch (error) {
        throw new Error(mapFirebaseAuthError(error, '회원가입에 실패했습니다.'));
      } finally {
        pendingSignupNames.delete(normalizedEmail);
      }
    },
    [],
  );

  const loginWithGoogle = useCallback(async (): Promise<User> => {
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const syncedUser = await ensureFirestoreProfile(cred.user);
      setUser(syncedUser);
      return syncedUser;
    } catch (error) {
      throw new Error(mapFirebaseAuthError(error, 'Google 계정 로그인에 실패했습니다.'));
    }
  }, []);

  const logout = useCallback(async () => {
    await signOut(auth);
    setUser(null);
  }, []);

  const updateProfile = useCallback(async (name: string, email: string): Promise<User> => {
    const currentUser = auth.currentUser;
    if (!currentUser) {
      throw new Error('로그인이 필요합니다.');
    }

    const trimmedName = name.trim();
    const normalizedEmail = sanitizeEmail(email);

    if (
      trimmedName.length < BLUEPRINT_LIMITS.NAME_MIN_LENGTH ||
      trimmedName.length > BLUEPRINT_LIMITS.NAME_MAX_LENGTH
    ) {
      throw new Error('이름을 1자 이상 50자 이하로 입력해 주세요.');
    }
    if (
      normalizedEmail.length < BLUEPRINT_LIMITS.EMAIL_MIN_LENGTH ||
      normalizedEmail.length > BLUEPRINT_LIMITS.EMAIL_MAX_LENGTH ||
      !BLUEPRINT_LIMITS.EMAIL_PATTERN.test(normalizedEmail)
    ) {
      throw new Error('올바른 이메일 형식을 입력해 주세요.');
    }

    const provider = detectProvider(currentUser);

    await updateFirebaseAuthProfile(currentUser, { displayName: trimmedName });

    if (BLUEPRINT_LIMITS.ID_PATTERN.test(currentUser.uid)) {
      const userPath = `users/${currentUser.uid}`;
      const userRef = doc(db, 'users', currentUser.uid);

      let existingSnap;
      try {
        existingSnap = await getDoc(userRef);
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, userPath);
      }

      if (existingSnap.exists()) {
        try {
          await updateDoc(userRef, {
            name: trimmedName,
            email: normalizedEmail,
            provider,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, userPath);
        }
      } else {
        try {
          await setDoc(userRef, {
            uid: currentUser.uid,
            name: trimmedName,
            email: normalizedEmail,
            provider,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, userPath);
        }
      }
    }

    const updatedUser: User = {
      id: currentUser.uid,
      name: trimmedName,
      email: normalizedEmail,
      provider,
      emailVerified: currentUser.emailVerified,
      createdAt: currentUser.metadata.creationTime ?? new Date().toISOString(),
    };
    setUser(updatedUser);
    return updatedUser;
  }, []);

  const deleteAccount = useCallback(async () => {
    const currentUser = auth.currentUser;
    if (!currentUser) {
      throw new Error('로그인이 필요합니다.');
    }

    const uid = currentUser.uid;
    if (BLUEPRINT_LIMITS.ID_PATTERN.test(uid)) {
      const messagesPath = `users/${uid}/messages`;
      try {
        const msgQuery = query(
          collection(db, 'users', uid, 'messages'),
          where('userId', '==', uid),
          limit(100),
        );
        const snap = await getDocs(msgQuery);
        if (!snap.empty) {
          const batch = writeBatch(db);
          snap.docs.forEach((d) => batch.delete(d.ref));
          await batch.commit();
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        if (!message.includes('Missing or insufficient permissions')) {
          handleFirestoreError(error, OperationType.DELETE, messagesPath);
        }
      }

      const userPath = `users/${uid}`;
      try {
        await deleteDoc(doc(db, 'users', uid));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, userPath);
      }
    }

    try {
      await deleteUser(currentUser);
      setUser(null);
    } catch (error) {
      throw new Error(mapFirebaseAuthError(error, '회원 탈퇴 처리 중 오류가 발생했습니다.'));
    }
  }, []);

  const resendVerificationEmail = useCallback(async () => {
    const currentUser = auth.currentUser;
    if (!currentUser) {
      throw new Error('로그인이 필요합니다.');
    }
    try {
      await sendEmailVerification(currentUser);
    } catch (error) {
      throw new Error(mapFirebaseAuthError(error, '인증 메일 발송에 실패했습니다.'));
    }
  }, []);

  const refreshVerificationStatus = useCallback(async (): Promise<boolean> => {
    const currentUser = auth.currentUser;
    if (!currentUser) {
      return false;
    }
    await reload(currentUser);
    await currentUser.getIdToken(true);
    const syncedUser = await ensureFirestoreProfile(currentUser);
    setUser(syncedUser);
    return currentUser.emailVerified;
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      authReady,
      login,
      signup,
      loginWithGoogle,
      logout,
      updateProfile,
      deleteAccount,
      resendVerificationEmail,
      refreshVerificationStatus,
    }),
    [
      user,
      authReady,
      login,
      signup,
      loginWithGoogle,
      logout,
      updateProfile,
      deleteAccount,
      resendVerificationEmail,
      refreshVerificationStatus,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
