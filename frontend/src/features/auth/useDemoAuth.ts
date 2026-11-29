import { Dispatch, SetStateAction, useState } from 'react';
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
import { AuthPage, DemoRegistration } from './types';

interface DemoAuthOptions {
  state: AppState;
  setState: Dispatch<SetStateAction<AppState>>;
  setActiveTab: (tab: 'catalog') => void;
  setInspectedUserId: (userId: string) => void;
  setMobileNavOpen: (isOpen: boolean) => void;
  showToast: (success: boolean, message: string) => void;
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

  const activateUser = (user: User) => {
    setState((previousState) => ({
      ...previousState,
      active_user_id: user.id,
    }));
    setInspectedUserId(user.id);
    setActiveTab('catalog');
    setMobileNavOpen(false);
    setAuthPage('app');
  };

  const handleDemoLogin = async (email: string, password: string): Promise<string | null> => {
    if (!password.trim()) return 'Masukkan kata sandi untuk melanjutkan.';
    const normalizedEmail = email.trim().toLowerCase();
    if (isBackendMode) {
      try {
        const result = await apiRequest<AuthResponse>('/auth/login', {
          method: 'POST',
          authenticated: false,
          body: { email: normalizedEmail, password },
        });
        setAccessToken(result.access_token);
        const backendState = await loadBackendState();
        setState(backendState);
        activateUser(result.user);
        showToast(true, `Berhasil masuk sebagai ${result.user.name}.`);
        return null;
      } catch (error) {
        clearAccessToken();
        return getErrorMessage(error);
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
      try {
        const result = await apiRequest<AuthResponse>('/auth/register', {
          method: 'POST',
          authenticated: false,
          body: { name, email, city, password: registration.password },
        });
        setAccessToken(result.access_token);
        const backendState = await loadBackendState();
        setState(backendState);
        activateUser(result.user);
        showToast(true, 'Akun berhasil dibuat.');
        return null;
      } catch (error) {
        clearAccessToken();
        return getErrorMessage(error);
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

  const handleBrowseAsGuest = (): string | null => {
    const guestUser = state.users.find((user) => user.role === 'guest');
    if (!guestUser) return 'Akun tamu tidak tersedia pada data demo ini.';
    activateUser(guestUser);
    return null;
  };

  const handleLogout = () => {
    if (isBackendMode) {
      clearAccessToken();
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
    setMobileNavOpen(false);
    setAuthPage('login');
  };

  const handleOpenRegister = () => {
    setMobileNavOpen(false);
    setAuthPage('register');
  };

  return {
    authPage,
    setAuthPage,
    handleDemoLogin,
    handleDemoRegister,
    handleBrowseAsGuest,
    handleLogout,
    handleOpenLogin,
    handleOpenRegister,
  };
}
