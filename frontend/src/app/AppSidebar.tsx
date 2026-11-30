import { LogOut, MapPin } from 'lucide-react';
import { AppController } from './useAppController';
import { NavTab } from './useAppController';

type SidebarProps = Pick<AppController, 'navItems' | 'activeTab' | 'setActiveTab' | 'setMobileNavOpen' | 'activeUser' | 'mobileNavOpen' | 'handleLogout' | 'handleOpenLogin'>;

export function AppSidebar({ app }: { app: SidebarProps }) {
  const userInitials = app.activeUser.name
    .split(' ')
    .map((namePart) => namePart[0])
    .slice(0, 2)
    .join('');

  const content = (
    <div className="flex h-full flex-col justify-between bg-[#F5F4EF] border-r border-[#E6E4DD] px-5 py-6">
      <div className="space-y-8">
        <div className="px-1">
          <span className="font-display text-lg font-extrabold tracking-tight text-zinc-900 whitespace-nowrap block">
            PustakaTetangga
          </span>
          <span className="block h-0.5 w-7 bg-[#E85D2A] mt-1.5" />
        </div>
        <nav className="space-y-1" aria-label="Navigasi utama">
          {app.navItems.map((item) => {
            const Icon = item.icon;
            const isActive = app.activeTab === item.id ||
              (item.id === 'profile' && app.activeTab.startsWith('profile-')) ||
              (item.id === 'my-copies' && app.activeTab === 'add-copy');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  app.setActiveTab(item.id as NavTab);
                  app.setMobileNavOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-2 rounded-md px-2.5 py-2 text-sm transition-colors cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-white text-zinc-900 font-semibold border border-[#E6E4DD]'
                    : 'text-zinc-600 font-medium hover:text-zinc-900 hover:bg-black/[0.03] border border-transparent'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-[#1D4ED8]' : 'text-zinc-400'}`} />
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="font-mono text-[11px] font-semibold text-[#E85D2A] tabular-nums">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>
      <div className="border-t border-[#E6E4DD] pt-4">
        <div className="flex items-center gap-3 rounded-md border border-[#E6E4DD] bg-white/70 p-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-zinc-900 font-display text-xs font-bold text-white">
            {userInitials}
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-zinc-900">
              {app.activeUser.name}
            </p>
            <p className="mt-1 flex items-center gap-1 truncate text-[11px] text-zinc-500">
              <MapPin className="h-3 w-3 shrink-0" />
              {app.activeUser.city}
            </p>
          </div>
        </div>
        {app.activeUser.role !== 'guest' ? (
          <button
            type="button"
            onClick={app.handleLogout}
            className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-md border border-zinc-300 bg-white px-3 py-2 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-50 hover:text-zinc-900 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            Keluar
          </button>
        ) : (
          <button
            type="button"
            onClick={app.handleOpenLogin}
            className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#1D4ED8] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-800 cursor-pointer"
          >
            Masuk / Daftar
          </button>
        )}
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-60 shrink-0 sticky top-0 h-screen">{content}</aside>
      {app.mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-zinc-950/30" onClick={() => app.setMobileNavOpen(false)} />
          <div className="relative z-10 w-60 h-full">{content}</div>
        </div>
      )}
    </>
  );
}
