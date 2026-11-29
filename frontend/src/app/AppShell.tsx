import { AppContent } from './AppContent';
import { AppHeader } from './AppHeader';
import { AppOverlays } from './AppOverlays';
import { AppSidebar } from './AppSidebar';
import { AppController } from './useAppController';
import { LoginPage } from '../pages/auth/LoginPage';
import { RegisterPage } from '../pages/auth/RegisterPage';

export function AppShell({ app }: { app: AppController }) {
  if (app.authPage === 'login') {
    return (
      <LoginPage
        onLogin={app.handleDemoLogin}
        onOpenRegister={app.handleOpenRegister}
        onBrowseAsGuest={app.handleBrowseAsGuest}
        backendMode={app.backendMode}
      />
    );
  }
  if (app.authPage === 'register') {
    return (
      <RegisterPage
        onRegister={app.handleDemoRegister}
        onOpenLogin={app.handleOpenLogin}
        onBrowseAsGuest={app.handleBrowseAsGuest}
        backendMode={app.backendMode}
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
    </div>
  );
}
