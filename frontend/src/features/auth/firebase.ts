import { getApp, getApps, initializeApp } from '@firebase/app';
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
  let code: string | undefined;
  if (typeof error === 'object' && error !== null) {
    if ('code' in error && typeof error.code === 'string' && error.code.startsWith('auth/')) {
      code = error.code;
    } else if ('message' in error && typeof error.message === 'string') {
      code = error.message.match(/\((auth\/[a-z0-9-]+)\)/i)?.[1];
    }
  }

  const messages: Record<string, string> = {
    'auth/configuration-not-found': 'Login belum siap saat ini. Silakan coba lagi nanti.',
    'auth/email-already-in-use': 'Email ini sudah terdaftar. Silakan masuk atau pilih "Lupa kata sandi?" jika perlu mengatur ulang.',
    'auth/invalid-credential': 'Kami tidak bisa memverifikasi akun ini. Coba lagi; jika memilih Google, pastikan akun yang dipilih benar. Jika masuk dengan email, periksa email dan kata sandi.',
    'auth/invalid-login-credentials': 'Email atau kata sandi tidak cocok. Coba periksa kembali, atau pilih "Lupa kata sandi?" jika perlu mengatur ulang.',
    'auth/invalid-email': 'Format email tidak valid.',
    'auth/network-request-failed': 'Koneksi terganggu. Periksa internet lalu coba lagi.',
    'auth/popup-closed-by-user': 'Jendela masuk Google tertutup sebelum proses selesai. Silakan coba lagi.',
    'auth/too-many-requests': 'Terlalu banyak percobaan masuk. Tunggu beberapa menit sebelum mencoba lagi.',
    'auth/weak-password': 'Kata sandi terlalu lemah; gunakan minimal 8 karakter.',
    'auth/operation-not-allowed': 'Cara masuk ini belum tersedia. Coba metode lain atau hubungi pengelola aplikasi.',
    'auth/unauthorized-domain': 'Login belum tersedia dari alamat situs ini. Coba lagi nanti atau hubungi pengelola aplikasi.',
    'auth/user-not-found': 'Email atau kata sandi tidak cocok. Coba periksa kembali, atau pilih "Lupa kata sandi?" jika perlu mengatur ulang.',
    'auth/wrong-password': 'Email atau kata sandi tidak cocok. Coba periksa kembali, atau pilih "Lupa kata sandi?" jika perlu mengatur ulang.',
  };
  return (code && messages[code]) ||
    'Maaf, proses akun belum berhasil. Coba lagi. Jika masalah tetap terjadi, hubungi pengelola aplikasi.';
}
