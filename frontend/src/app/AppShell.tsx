import { LoaderCircle } from 'lucide-react';
import { AppContent } from './AppContent';
import { AppHeader } from './AppHeader';
import { AppOverlays } from './AppOverlays';
import { AppSidebar } from './AppSidebar';
import { AppController } from './useAppController';
import { LoginPage } from '../pages/auth/LoginPage';
import { RegisterPage } from '../pages/auth/RegisterPage';
import { ForgotPasswordPage } from '../pages/auth/ForgotPasswordPage';
import { VerifyEmailPage } from '../pages/auth/VerifyEmailPage';

export function AppShell({ app }: { app: AppController }) {
  if (app.isInitialBackendLoad) {
    return (
      <div
        className="flex min-h-screen items-center justify-center bg-[#FAF9F5]"
        role="status"
        aria-live="polite"
      >
        <div className="flex items-center gap-3 rounded-lg border border-[#E6E4DD] bg-white px-5 py-4 text-sm text-zinc-600 shadow-sm">
          <LoaderCircle className="h-5 w-5 animate-spin text-[#1D4ED8]" />
          <span>Memuat data akun...</span>
        </div>
      </div>
    );
  }

  if (app.authPage === 'login') {
    return (
      <LoginPage
        onLogin={app.handleDemoLogin}
        onGoogleLogin={app.handleGoogleLogin}
        onOpenRegister={app.handleOpenRegister}
        onOpenForgotPassword={app.handleOpenForgotPassword}
        onBrowseAsGuest={app.handleBrowseAsGuest}
        initialError={app.authError}
        backendMode={app.backendMode}
      />
    );
  }
  if (app.authPage === 'register') {
    return (
      <RegisterPage
        onRegister={app.handleDemoRegister}
        onGoogleLogin={app.handleGoogleLogin}
        onOpenLogin={app.handleOpenLogin}
        onBrowseAsGuest={app.handleBrowseAsGuest}
        backendMode={app.backendMode}
      />
    );
  }
  if (app.authPage === 'forgot-password') {
    return (
      <ForgotPasswordPage
        onSendReset={app.handleSendPasswordReset}
        onBack={app.handleOpenLogin}
      />
    );
  }
  if (app.authPage === 'verify-email') {
    return (
      <VerifyEmailPage
        email={app.verificationEmail}
        initialCity={app.verificationCity}
        initialError={app.verificationError}
        onResend={app.handleResendVerification}
        onCheckVerified={app.handleCheckVerification}
        onCancel={app.handleCancelVerification}
      />
    );
  }

  return (
    <div className="min-h-screen flex bg-white text-zinc-900">
      <AppSidebar app={app} />
      <div className="flex-1 min-w-0 flex flex-col">
        <AppHeader app={app} />
        <main className="flex-1 px-5 sm:px-8 py-7 max-w-[1220px] w-full mx-auto">
          <AppContent app={app} />
        </main>
      </div>
      <AppOverlays app={app} />
      {app.pendingBackendActions > 0 && (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center bg-white/65 backdrop-blur-[2px]"
          role="status"
          aria-live="polite"
        >
          <div className="flex items-center gap-3 rounded-lg border border-[#E6E4DD] bg-white px-5 py-4 text-sm text-zinc-600 shadow-md">
            <LoaderCircle className="h-5 w-5 animate-spin text-[#1D4ED8]" />
            <span>Menyimpan dan menyinkronkan data...</span>
          </div>
        </div>
      )}
    </div>
  );
}
