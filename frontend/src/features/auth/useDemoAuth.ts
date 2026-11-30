import { FirebaseError } from '@firebase/app';
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User as FirebaseUser,
} from '@firebase/auth';
import { Dispatch, SetStateAction, useCallback, useEffect, useRef, useState } from 'react';
import { LENDING_CONFIG } from '../../engine/lendingEngine';
import { loadBackendState } from '../api/backendState';
import {
  apiRequest,
  AuthResponse,
  clearAccessToken,
  getAccessToken,
  getErrorMessage,
  isBackendMode,
  setAccessToken,
} from '../api/client';
import { AppState, User } from '../../types/p2p';
import {
  firebaseActionCodeSettings,
  getFirebaseAuth,
  getFirebaseErrorMessage,
  isFirebaseConfigured,
} from './firebase';
import { AuthPage, DemoRegistration } from './types';

const PENDING_CITY_KEY = 'pustakatetangga_pending_firebase_city';

interface DemoAuthOptions {
  state: AppState;
  setState: Dispatch<SetStateAction<AppState>>;
  setActiveTab: (tab: 'catalog') => void;
  setInspectedUserId: (userId: string) => void;
  setMobileNavOpen: (isOpen: boolean) => void;
  showToast: (success: boolean, message: string) => void;
}

function storedCity(): string {
  try {
    return localStorage.getItem(PENDING_CITY_KEY) ?? '';
  } catch {
    return '';
  }
}

function storeCity(city: string): void {
  try {
    localStorage.setItem(PENDING_CITY_KEY, city);
  } catch {
    // The verification screen still holds the city in React state.
  }
}

function clearStoredCity(): void {
  try {
    localStorage.removeItem(PENDING_CITY_KEY);
  } catch {
    // The key is non-sensitive; an unavailable storage area needs no recovery.
  }
}

export function useDemoAuth({
  state,
  setState,
  setActiveTab,
  setInspectedUserId,
  setMobileNavOpen,
  showToast,
}: DemoAuthOptions) {
  const [authPage, setAuthPage] = useState<AuthPage>(() =>
    isBackendMode && !getAccessToken() ? 'login' : 'app'
  );
  const [verificationEmail, setVerificationEmail] = useState('');
  const [verificationCity, setVerificationCity] = useState(storedCity);
  const [verificationError, setVerificationError] = useState('');
  const [authError, setAuthError] = useState('');
  const firebaseLoginInProgress = useRef(false);

  const activateUser = useCallback((user: User) => {
    setState((previousState) => ({
      ...previousState,
      active_user_id: user.id,
    }));
    setInspectedUserId(user.id);
    setActiveTab('catalog');
    setMobileNavOpen(false);
    setAuthPage('app');
  }, [setActiveTab, setInspectedUserId, setMobileNavOpen, setState]);

  const completeFirebaseLogin = useCallback(async (
    firebaseUser: FirebaseUser,
    city: string,
  ): Promise<string | null> => {
    if (!firebaseUser.email) return 'Akun Firebase tidak memiliki email.';
    if (!firebaseUser.emailVerified) {
      setVerificationEmail(firebaseUser.email);
      setAuthPage('verify-email');
      return 'Verifikasi email sebelum melanjutkan.';
    }
    if (firebaseLoginInProgress.current) return null;

    firebaseLoginInProgress.current = true;
    try {
      const idToken = await firebaseUser.getIdToken(true);
      const result = await apiRequest<AuthResponse>('/auth/firebase', {
        method: 'POST',
        authenticated: false,
        body: {
          id_token: idToken,
          name: firebaseUser.displayName ?? '',
          city: city.trim(),
        },
      });
      setAccessToken(result.access_token);
      try {
        const backendState = await loadBackendState();
        setState(backendState);
        activateUser(result.user);
      } catch (error) {
        clearAccessToken();
        throw error;
      }
      clearStoredCity();
      setVerificationCity('');
      setVerificationEmail('');
      setVerificationError('');
      showToast(true, `Berhasil masuk sebagai ${result.user.name}.`);
      return null;
    } catch (error) {
      clearAccessToken();
      return error instanceof FirebaseError ? getFirebaseErrorMessage(error) : getErrorMessage(error);
    } finally {
      firebaseLoginInProgress.current = false;
    }
  }, [activateUser, setState, showToast]);

  useEffect(() => {
    if (!isBackendMode || !isFirebaseConfigured) return undefined;
    const unsubscribe = onAuthStateChanged(getFirebaseAuth(), (firebaseUser) => {
      if (!firebaseUser || getAccessToken()) return;
      setVerificationEmail(firebaseUser.email ?? '');
      if (!firebaseUser.emailVerified) {
        setAuthPage('verify-email');
        return;
      }
      void completeFirebaseLogin(firebaseUser, storedCity()).then((error) => {
        if (error) {
          setAuthError(error);
          setAuthPage('login');
        }
      });
    });
    return unsubscribe;
  }, [completeFirebaseLogin, showToast]);

  const handleDemoLogin = async (email: string, password: string): Promise<string | null> => {
    setAuthError('');
    if (!password.trim()) return 'Masukkan kata sandi untuk melanjutkan.';
    const normalizedEmail = email.trim().toLowerCase();
    if (isBackendMode) {
      try {
        const credential = await signInWithEmailAndPassword(
          getFirebaseAuth(),
          normalizedEmail,
          password,
        );
        return await completeFirebaseLogin(credential.user, '');
      } catch (error) {
        clearAccessToken();
        return getFirebaseErrorMessage(error);
      }
    }

    const user = state.users.find(
      (candidate) =>
        candidate.role !== 'guest' &&
        candidate.email.trim().toLowerCase() === normalizedEmail
    );
    if (!user) return 'Email belum terdaftar. Silakan buat akun demo terlebih dahulu.';

    activateUser(user);
    showToast(true, `Mode demo: masuk sebagai ${user.name}.`);
    return null;
  };

  const handleDemoRegister = async (registration: DemoRegistration): Promise<string | null> => {
    const name = registration.name.trim();
    const email = registration.email.trim().toLowerCase();
    const city = registration.city.trim();
    if (!name || !email || !city) {
      return 'Lengkapi nama, email, dan kota terlebih dahulu.';
    }
    if (isBackendMode) {
      let firebaseUser: FirebaseUser;
      try {
        const credential = await createUserWithEmailAndPassword(
          getFirebaseAuth(),
          email,
          registration.password,
        );
        firebaseUser = credential.user;
      } catch (error) {
        return getFirebaseErrorMessage(error);
      }

      storeCity(city);
      setVerificationCity(city);
      setVerificationEmail(email);
      setVerificationError('');
      setAuthPage('verify-email');
      try {
        await updateProfile(firebaseUser, { displayName: name });
        await sendEmailVerification(firebaseUser, firebaseActionCodeSettings());
        showToast(true, 'Tautan verifikasi dikirim. Verifikasi email sebelum masuk.');
        return null;
      } catch (error) {
        setVerificationError(getFirebaseErrorMessage(error));
        return null;
      }
    }

    const emailExists = state.users.some(
      (user) => user.email.trim().toLowerCase() === email
    );
    if (emailExists) return 'Email ini sudah digunakan.';

    const newUser: User = {
      id: `u-${crypto.randomUUID()}`,
      name,
      email,
      role: 'member',
      city,
      reputation_score: LENDING_CONFIG.INITIAL_REPUTATION,
      created_at: new Date().toISOString(),
    };
    setState((previousState) => ({
      ...previousState,
      users: [...previousState.users, newUser],
      active_user_id: newUser.id,
    }));
    setInspectedUserId(newUser.id);
    setActiveTab('catalog');
    setMobileNavOpen(false);
    setAuthPage('app');
    showToast(true, 'Akun demo berhasil dibuat.');
    return null;
  };

  const handleGoogleLogin = async (city: string): Promise<string | null> => {
    setAuthError('');
    if (!isBackendMode) return 'Google Sign-In hanya tersedia pada mode backend.';
    if (city.trim().length > 120) return 'Nama kota tidak boleh lebih dari 120 karakter.';
    try {
      const credential = await signInWithPopup(getFirebaseAuth(), new GoogleAuthProvider());
      return await completeFirebaseLogin(credential.user, city);
    } catch (error) {
      return getFirebaseErrorMessage(error);
    }
  };

  const handleSendPasswordReset = async (email: string): Promise<string | null> => {
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) return 'Masukkan email terlebih dahulu.';
    try {
      await sendPasswordResetEmail(
        getFirebaseAuth(),
        normalizedEmail,
        firebaseActionCodeSettings(),
      );
      return null;
    } catch (error) {
      if (error instanceof FirebaseError && error.code === 'auth/user-not-found') return null;
      return getFirebaseErrorMessage(error);
    }
  };

  const handleResendVerification = async (): Promise<string | null> => {
    const firebaseUser = getFirebaseAuth().currentUser;
    if (!firebaseUser) return 'Sesi verifikasi berakhir. Silakan masuk kembali.';
    try {
      await sendEmailVerification(firebaseUser, firebaseActionCodeSettings());
      return null;
    } catch (error) {
      return getFirebaseErrorMessage(error);
    }
  };

  const handleCheckVerification = async (city: string): Promise<string | null> => {
    const firebaseUser = getFirebaseAuth().currentUser;
    if (!firebaseUser) return 'Sesi verifikasi berakhir. Silakan masuk kembali.';
    try {
      await reload(firebaseUser);
      if (!firebaseUser.emailVerified) {
        return 'Email belum terverifikasi. Buka tautan di email terlebih dahulu.';
      }
      return await completeFirebaseLogin(firebaseUser, city);
    } catch (error) {
      return getFirebaseErrorMessage(error);
    }
  };

  const handleCancelVerification = async () => {
    try {
      if (isFirebaseConfigured) await signOut(getFirebaseAuth());
      clearStoredCity();
      setVerificationCity('');
      setVerificationEmail('');
      setVerificationError('');
      clearAccessToken();
      setAuthPage('login');
    } catch (error) {
      showToast(false, getFirebaseErrorMessage(error));
    }
  };

  const handleBrowseAsGuest = (): string | null => {
    const guestUser = state.users.find((user) => user.role === 'guest');
    if (!guestUser) return 'Akun tamu tidak tersedia pada data demo ini.';
    activateUser(guestUser);
    return null;
  };

  const handleLogout = () => {
    if (isBackendMode) {
      clearAccessToken();
      if (isFirebaseConfigured) {
        void signOut(getFirebaseAuth()).catch((error: unknown) => {
          showToast(false, getFirebaseErrorMessage(error));
        });
      }
      setActiveTab('catalog');
      setMobileNavOpen(false);
      setAuthPage('login');
      return;
    }
    const guestUser = state.users.find((user) => user.role === 'guest');
    if (!guestUser) {
      showToast(false, 'Akun tamu tidak tersedia pada data demo ini.');
      return;
    }
    setState((previousState) => ({
      ...previousState,
      active_user_id: guestUser.id,
    }));
    setActiveTab('catalog');
    setMobileNavOpen(false);
    setAuthPage('login');
  };

  const handleOpenLogin = () => {
    setAuthError('');
    setMobileNavOpen(false);
    setAuthPage('login');
  };

  const handleOpenRegister = () => {
    setAuthError('');
    setMobileNavOpen(false);
    setAuthPage('register');
  };

  const handleOpenForgotPassword = () => {
    setAuthError('');
    setMobileNavOpen(false);
    setAuthPage('forgot-password');
  };

  return {
    authPage,
    setAuthPage,
    verificationEmail,
    verificationCity,
    verificationError,
    authError,
    handleDemoLogin,
    handleDemoRegister,
    handleGoogleLogin,
    handleSendPasswordReset,
    handleResendVerification,
    handleCheckVerification,
    handleCancelVerification,
    handleBrowseAsGuest,
    handleLogout,
    handleOpenLogin,
    handleOpenRegister,
    handleOpenForgotPassword,
  };
}
