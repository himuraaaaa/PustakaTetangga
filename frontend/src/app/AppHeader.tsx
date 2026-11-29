import { Bell, HelpCircle, Menu } from 'lucide-react';
import { AppController } from './useAppController';

type HeaderProps = Pick<AppController,
  'currentMeta' | 'activeTab' | 'setActiveTab' |
  'setMobileNavOpen' | 'unreadNotifCount' | 'tutorialOpen' | 'startTutorial' |
  'handleCloseTutorial'
>;

export function AppHeader({ app }: { app: HeaderProps }) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#E6E4DD] bg-white/95 backdrop-blur-xs px-5 sm:px-8 h-16 flex items-center justify-between gap-6">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={() => app.setMobileNavOpen(true)}
          className="lg:hidden rounded-md border border-zinc-300 p-2 text-zinc-600 hover:bg-zinc-50 cursor-pointer"
          aria-label="Buka menu navigasi"
        >
          <Menu className="h-4 w-4" />
        </button>
        <div className="min-w-0">
          <h1 className="font-display text-base sm:text-lg font-bold text-zinc-900 truncate">{app.currentMeta.title}</h1>
          <p className="hidden sm:block text-xs text-zinc-500 truncate">{app.currentMeta.subtitle}</p>
        </div>
      </div>
      <div className="flex items-center gap-2.5 shrink-0">
        <button
          type="button"
          onClick={() => (app.tutorialOpen ? app.handleCloseTutorial() : app.startTutorial())}
          title="Panduan Penggunaan"
          aria-label="Buka panduan interaktif"
          aria-pressed={app.tutorialOpen}
          className={`rounded-md border p-2 transition-colors cursor-pointer ${
            app.tutorialOpen
              ? 'border-[#1D4ED8] bg-blue-50 text-[#1D4ED8]'
              : 'border-zinc-300 bg-white text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900'
          }`}
        >
          <HelpCircle className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => app.setActiveTab('reputation')}
          aria-current={app.activeTab === 'reputation' ? 'page' : undefined}
          className={`relative rounded-md border p-2 transition-colors cursor-pointer ${
            app.activeTab === 'reputation'
              ? 'border-[#1D4ED8] bg-blue-50 text-[#1D4ED8]'
              : 'border-zinc-300 bg-white text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900'
          }`}
          aria-label="Buka notifikasi"
        >
          <Bell className="h-4 w-4" />
          {app.unreadNotifCount > 0 && (
            <span className="absolute -top-1.5 -right-1.5 flex h-4 min-w-4 items-center justify-center rounded-sm bg-[#E85D2A] px-1 font-mono text-[10px] font-bold text-white tabular-nums">
              {app.unreadNotifCount}
            </span>
          )}
        </button>
      </div>
    </header>
  );
}
