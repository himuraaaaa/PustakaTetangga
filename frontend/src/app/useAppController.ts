import {
  ArrowLeftRight,
  BookOpen,
  Library,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { TUTORIAL_STEPS } from '../components/InteractiveTutorial';
import { createInitialSeedState } from '../data/seed';
import { markAllNotificationsRead, markNotificationRead } from '../engine/lendingEngine';
import { useDemoAuth } from '../features/auth/useDemoAuth';
import { loadBackendState } from '../features/api/backendState';
import {
  apiRequest,
  ApiError,
  clearAccessToken,
  getAccessToken,
  getErrorMessage,
  isBackendMode,
} from '../features/api/client';
import { ActionResult, AppState } from '../types/p2p';

export type NavTab =
  | 'catalog'
  | 'loans'
  | 'my-copies'
  | 'add-copy'
  | 'reputation'
  | 'profile'
  | 'profile-reputation'
  | 'profile-loans'
  | 'profile-account'
  | 'admin';

export const STORAGE_KEY = 'pustakatetangga_p2p_state_v1';
const TUTORIAL_DONE_KEY = 'pustakatetangga_tutorial_done_v1';

export const PAGE_TITLES: Record<NavTab, { title: string; subtitle: string }> = {
  catalog: { title: 'Jelajahi Buku', subtitle: 'Temukan buku menarik dari sesama pembaca dan ajukan pinjaman secara langsung' },
  loans: { title: 'Peminjaman', subtitle: 'Pantau pengajuan, jadwal ketemu serah-terima, dan batas kembali buku yang kamu pinjam' },
  'my-copies': { title: 'Rak Buku Saya', subtitle: 'Kelola koleksi buku pribadimu serta transaksi buku yang sedang dipinjamkan' },
  'add-copy': { title: 'Tambah Koleksi Buku', subtitle: 'Tulis judul, penulis, serta atur kondisi dan catatan pertemuan untuk peminjam' },
  reputation: { title: 'Notifikasi', subtitle: 'Kabar terbaru peminjaman dan daftar tunggu buku' },
  profile: { title: 'Profil Pembaca', subtitle: 'Riwayat pinjam-meminjam dan penilaian kebiasaan membaca di komunitas' },
  'profile-reputation': { title: 'Penilaian Saya', subtitle: 'Lihat poin reputasi dan perubahan skor akunmu' },
  'profile-loans': { title: 'Riwayat Pinjam-Meminjam', subtitle: 'Lihat buku yang pernah kamu pinjam dan pinjamkan' },
  'profile-account': { title: 'Kelola Akun Saya', subtitle: 'Perbarui lokasi dan pengaturan kata sandi' },
  admin: { title: 'Kelola Katalog', subtitle: 'Tambah kategori, judul buku baru, dan pantau aktivitas komunitas' },
};

export function useAppController() {
  const [state, setState] = useState<AppState>(() => {
    if (isBackendMode) return createInitialSeedState();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as AppState;
        if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.loans)) {
          const guest = parsed.users.find((user) => user.role === 'guest');
          return guest ? { ...parsed, active_user_id: guest.id } : parsed;
        }
      }
    } catch {
      // Fall back to the seed state when storage is unavailable or corrupted.
    }
    return createInitialSeedState();
  });
  const [isInitialBackendLoad, setIsInitialBackendLoad] = useState(
    () => isBackendMode && Boolean(getAccessToken())
  );
  const [pendingBackendActions, setPendingBackendActions] = useState(0);
  const [activeTab, setActiveTab] = useState<NavTab>('catalog');
  const [locationPromptOpen, setLocationPromptOpen] = useState(false);
  const [inspectedUserId, setInspectedUserId] = useState(state.active_user_id);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);
  const [tutorialOpen, setTutorialOpen] = useState(() => {
    try {
      return localStorage.getItem(TUTORIAL_DONE_KEY) !== '1';
    } catch {
      return true;
    }
  });
  const [tutorialStepIndex, setTutorialStepIndex] = useState(0);
  const [tourOpenDemoBookSignal, setTourOpenDemoBookSignal] = useState(0);

  const showToast = useCallback((ok: boolean, text: string) => setToast({ ok, text }), []);
  const refreshBackendState = useCallback(async () => {
    const backendState = await loadBackendState();
    setState(backendState);
    setInspectedUserId((current) =>
      backendState.users.some((user) => user.id === current)
        ? current
        : backendState.active_user_id
    );
    return backendState;
  }, []);
  useEffect(() => {
    if (isBackendMode) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors.
    }
  }, [state]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!tutorialOpen) return;
    const step = TUTORIAL_STEPS[tutorialStepIndex];
    if (!step) return;
    const timer = window.setTimeout(() => {
      const targetElement = document.querySelector(`[data-tour="${step.target}"]`);
      if (targetElement instanceof HTMLElement) {
        targetElement.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }, 90);
    return () => window.clearTimeout(timer);
  }, [tutorialOpen, tutorialStepIndex, activeTab]);

  const markTutorialSeen = () => {
    try {
      localStorage.setItem(TUTORIAL_DONE_KEY, '1');
    } catch {
      // Ignore storage errors.
    }
  };
  const startTutorial = () => {
    setMobileNavOpen(false);
    setTutorialStepIndex(0);
    setActiveTab(TUTORIAL_STEPS[0].tab);
    setTutorialOpen(true);
  };
  const handleCloseTutorial = () => {
    setTutorialOpen(false);
    markTutorialSeen();
  };
  const handleTutorialStepChange = (nextIndex: number) => {
    const safeIndex = Math.max(0, Math.min(TUTORIAL_STEPS.length - 1, nextIndex));
    setTutorialStepIndex(safeIndex);
    setActiveTab(TUTORIAL_STEPS[safeIndex].tab);
  };
  const handleTriggerStepAction = (stepId: string) => {
    if (stepId === 'browse-books') {
      setActiveTab('catalog');
      setTourOpenDemoBookSignal((prev) => prev + 1);
    }
  };
  const handleCompleteTutorial = () => {
    setTutorialOpen(false);
    markTutorialSeen();
    showToast(true, 'Panduan selesai! Selamat meminjam dan berbagi buku.');
  };
  const applyAction = (result: ActionResult) => {
    if (result.ok) setState(result.state);
    showToast(result.ok, result.message);
  };
  const demoAuth = useDemoAuth({
    state,
    setState,
    setActiveTab,
    setInspectedUserId,
    setMobileNavOpen,
    showToast,
  });
  const runBackendAction = useCallback(async (
    request: () => Promise<unknown>,
    successMessage: string,
  ): Promise<boolean> => {
    setPendingBackendActions((count) => count + 1);
    try {
      await request();
      await refreshBackendState();
      showToast(true, successMessage);
      return true;
    } catch (error) {
      if (error instanceof ApiError && error.code === 'profile_incomplete') {
        setLocationPromptOpen(true);
        return false;
      }
      if (error instanceof ApiError && error.status === 401) {
        clearAccessToken();
        demoAuth.setAuthPage('login');
      }
      showToast(false, getErrorMessage(error));
      return false;
    } finally {
      setPendingBackendActions((count) => Math.max(0, count - 1));
    }
  }, [demoAuth.setAuthPage, refreshBackendState, showToast]);
  useEffect(() => {
    if (isBackendMode && getAccessToken()) {
      let active = true;
      loadBackendState()
        .then((backendState) => {
          if (active) {
            setState(backendState);
            setInspectedUserId(backendState.active_user_id);
          }
        })
        .catch((error: unknown) => {
          if (!active) return;
          clearAccessToken();
          demoAuth.setAuthPage('login');
          showToast(false, getErrorMessage(error));
        })
        .finally(() => {
          if (active) setIsInitialBackendLoad(false);
        });
      return () => { active = false; };
    }
    return undefined;
  }, []);

  useEffect(() => {
    if (!isBackendMode) return;
    const timer = window.setInterval(() => {
      setState((previousState) => ({
        ...previousState,
        simulated_now: new Date().toISOString(),
      }));
    }, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const activeUser =
    state.users.find((user) => user.id === state.active_user_id) ??
    state.users.find((user) => user.role === 'guest') ??
    state.users[1];
  const unreadNotifCount = state.notifications.filter(
    (notification) => notification.user_id === state.active_user_id && !notification.read_at
  ).length;
  const { borrowerPendingCount, ownerPendingCount } = useMemo(() => {
    if (activeUser.role === 'guest') return { borrowerPendingCount: 0, ownerPendingCount: 0 };
    let borrowerCount = 0;
    let ownerCount = 0;
    for (const loan of state.loans) {
      const bookCopy = state.book_copies.find((candidateCopy) => candidateCopy.id === loan.copy_id);
      const isOwner = bookCopy?.owner_id === activeUser.id;
      const isBorrower = loan.borrower_id === activeUser.id;
      if (isBorrower && loan.status === 'approved' && !loan.borrower_confirmed_at) borrowerCount += 1;
      if (isOwner) {
        if (loan.status === 'requested') ownerCount += 1;
        else if (loan.status === 'handed_over' && loan.extension_requested) ownerCount += 1;
        else if (loan.status === 'approved' && !loan.owner_confirmed_at) ownerCount += 1;
      }
    }
    return { borrowerPendingCount: borrowerCount, ownerPendingCount: ownerCount };
  }, [state.loans, state.book_copies, activeUser]);

  const handleSwitchActor = (userId: string) => {
    if (isBackendMode) {
      showToast(false, 'Untuk mengganti akun, keluar lalu masuk dengan akun lain.');
      return;
    }
    const target = state.users.find((u) => u.id === userId);
    setState((previousState) => ({ ...previousState, active_user_id: userId }));
    if (target && target.role !== 'guest') setInspectedUserId(target.id);
    if (target) showToast(true, `Sekarang kamu masuk sebagai ${target.name}.`);
  };
  const navItems = [
    { id: 'catalog' as NavTab, label: 'Jelajahi Buku', icon: BookOpen },
    { id: 'loans' as NavTab, label: 'Peminjaman', icon: ArrowLeftRight, badge: borrowerPendingCount },
    { id: 'my-copies' as NavTab, label: 'Rak Buku Saya', icon: Library, badge: ownerPendingCount },
    { id: 'profile' as NavTab, label: 'Profil Saya', icon: UserCheck },
    ...(activeUser.role === 'admin'
      ? [{ id: 'admin' as NavTab, label: 'Kelola Katalog', icon: ShieldCheck }]
      : []),
  ];

  return {
    state, setState, activeTab, setActiveTab, inspectedUserId, setInspectedUserId,
    mobileNavOpen, setMobileNavOpen, toast, setToast, tutorialOpen, setTutorialOpen,
    locationPromptOpen, setLocationPromptOpen,
    tutorialStepIndex, tourOpenDemoBookSignal, activeUser, unreadNotifCount,
    isInitialBackendLoad, pendingBackendActions,
    navItems, currentMeta: PAGE_TITLES[activeTab], showToast, startTutorial, applyAction,
    backendMode: isBackendMode, runBackendAction, refreshBackendState,
    handleSwitchActor, handleCloseTutorial, handleTutorialStepChange,
    handleTriggerStepAction, handleCompleteTutorial,
    ...demoAuth,
    onMarkRead: (notifId: string) => {
      if (isBackendMode) {
        void runBackendAction(
          () => apiRequest<void>(`/notifications/${notifId}/read`, { method: 'PATCH' }),
          'Notifikasi ditandai sudah dibaca.',
        );
      } else {
        setState((prev) => markNotificationRead(prev, notifId));
      }
    },
    onMarkAllRead: () => {
      if (isBackendMode) {
        void runBackendAction(
          () => apiRequest<void>('/notifications/read-all', { method: 'POST', body: {} }),
          'Semua notifikasi ditandai sudah dibaca.',
        );
      } else {
        setState((prev) => markAllNotificationsRead(prev, prev.active_user_id));
      }
    },
  };
}

export type AppController = ReturnType<typeof useAppController>;
