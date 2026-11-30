import { FirebaseError } from '@firebase/app';
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  EmailAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  updatePassword,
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
  const [hasPasswordProvider, setHasPasswordProvider] = useState(false);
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
    setHasPasswordProvider(
      firebaseUser.providerData.some((provider) => provider.providerId === 'password')
    );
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
      if (!firebaseUser) {
        setHasPasswordProvider(false);
        return;
      }
      setHasPasswordProvider(
        firebaseUser.providerData.some((provider) => provider.providerId === 'password')
      );
      if (getAccessToken()) return;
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

  const handleUpdateCity = async (city: string): Promise<string | null> => {
    const normalizedCity = city.trim();
    if (!normalizedCity) return 'Masukkan kota atau lokasi terlebih dahulu.';
    if (normalizedCity.length > 120) return 'Nama kota tidak boleh lebih dari 120 karakter.';
    if (isBackendMode) {
      try {
        const updatedUser = await apiRequest<User>('/auth/me', {
          method: 'PATCH',
          body: { city: normalizedCity },
        });
        setState((previousState) => ({
          ...previousState,
          users: previousState.users.map((user) =>
            user.id === updatedUser.id ? updatedUser : user
          ),
        }));
      } catch (error) {
        return getErrorMessage(error);
      }
    } else {
      setState((previousState) => ({
        ...previousState,
        users: previousState.users.map((user) =>
          user.id === previousState.active_user_id
            ? { ...user, city: normalizedCity }
            : user
        ),
      }));
    }
    showToast(true, 'Lokasi berhasil disimpan.');
    return null;
  };

  const handleChangePassword = async (
    currentPassword: string,
    newPassword: string,
  ): Promise<string | null> => {
    if (!isBackendMode) return 'Pengaturan kata sandi tersedia setelah masuk ke akun Firebase.';
    if (newPassword.length < 8) return 'Kata sandi baru minimal 8 karakter.';
    const firebaseUser = getFirebaseAuth().currentUser;
    if (!firebaseUser?.email) return 'Sesi akun berakhir. Silakan masuk kembali.';
    if (!firebaseUser.providerData.some((provider) => provider.providerId === 'password')) {
      return 'Akun ini menggunakan Google. Kata sandi dapat diubah melalui Akun Google.';
    }
    if (!currentPassword) return 'Masukkan kata sandi saat ini.';
    try {
      const credential = EmailAuthProvider.credential(firebaseUser.email, currentPassword);
      await reauthenticateWithCredential(firebaseUser, credential);
      await updatePassword(firebaseUser, newPassword);
      setHasPasswordProvider(true);
      showToast(true, 'Kata sandi berhasil diubah.');
      return null;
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
      setHasPasswordProvider(false);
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
      setHasPasswordProvider(false);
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
    hasPasswordProvider,
    handleDemoLogin,
    handleDemoRegister,
    handleGoogleLogin,
    handleUpdateCity,
    handleChangePassword,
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
