import { FirebaseError, getApp, getApps, initializeApp } from '@firebase/app';
import {
  getAuth,
  type Auth,
} from '@firebase/auth';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY?.trim() ?? '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN?.trim() ?? '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID?.trim() ?? '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID?.trim() ?? '',
};

export const isFirebaseConfigured = Object.values(firebaseConfig).every(Boolean);

export function getFirebaseAuth(): Auth {
  if (!isFirebaseConfigured) {
    throw new Error('Firebase belum dikonfigurasi. Isi variabel VITE_FIREBASE_* di environment frontend.');
  }
  const app = getApps().length > 0
    ? getApp()
    : initializeApp(firebaseConfig);
  return getAuth(app);
}

export function firebaseActionCodeSettings() {
  return { url: window.location.origin };
}

export function getFirebaseErrorMessage(error: unknown): string {
  if (!(error instanceof FirebaseError)) {
    return error instanceof Error ? error.message : 'Terjadi kesalahan autentikasi.';
  }

  const messages: Record<string, string> = {
    'auth/email-already-in-use': 'Email sudah terdaftar di Firebase.',
    'auth/invalid-credential': 'Email atau kata sandi tidak cocok.',
    'auth/invalid-email': 'Format email tidak valid.',
    'auth/network-request-failed': 'Koneksi terganggu. Periksa internet lalu coba lagi.',
    'auth/popup-closed-by-user': 'Jendela Google ditutup sebelum proses selesai.',
    'auth/too-many-requests': 'Terlalu banyak percobaan. Coba lagi beberapa saat.',
    'auth/weak-password': 'Kata sandi terlalu lemah; gunakan minimal 8 karakter.',
    'auth/operation-not-allowed': 'Metode autentikasi ini belum diaktifkan di Firebase.',
    'auth/unauthorized-domain': 'Domain aplikasi belum ditambahkan ke Authorized domains Firebase.',
    'auth/user-not-found': 'Email atau kata sandi tidak cocok.',
  };
  return messages[error.code] ?? 'Autentikasi gagal. Coba lagi atau periksa konfigurasi Firebase.';
}
