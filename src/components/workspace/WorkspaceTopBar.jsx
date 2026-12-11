import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  LogOut,
  Menu,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react';
import { ThemeSwitcher } from '../ThemeSwitcher.jsx';

export function WorkspaceTopBar({
  auth,
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  onOpenMobileMenu,
  themeMode,
  onChangeThemeMode,
  onLogout,
  onSelectTab,
  onOpenInfo,
}) {
  const [profileOpen, setProfileOpen] = useState(false);
  const isLive = auth?.mode === 'live' && auth?.authenticated;
  const googleConfigured = auth?.capabilities?.googleOAuthConfigured;
  const needsReconnect = Boolean(auth?.needsReconnect);

  return (
    <header className="relative z-20 flex items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 py-2.5 backdrop-blur-md dark:border-slate-800 dark:bg-deepslate/95">
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 dark:text-silver dark:hover:bg-slate-800 lg:hidden"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSearchSubmit(searchQuery);
          }}
          className="relative flex w-full max-w-md items-center"
        >
          <Search className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search emails..."
            aria-label="Global email search"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-1.5 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:bg-white focus:outline-none dark:border-slate-700/80 dark:bg-midnight dark:text-white dark:placeholder:text-slate-500"
          />
        </form>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {needsReconnect ? (
          <a
            href="/api/auth/google"
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-red-300 bg-red-50 px-2.5 py-1.5 text-xs font-medium text-red-700 transition hover:bg-red-100 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300"
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            <span>Reconnect Gmail</span>
          </a>
        ) : isLive ? (
          <span className="hidden items-center gap-1.5 whitespace-nowrap rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300 md:inline-flex">
            <CheckCircle2 className="h-3 w-3" />
            Live Gmail
          </span>
        ) : (
          <button
            type="button"
            onClick={onOpenInfo}
            className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-800 transition hover:bg-amber-100 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-300"
          >
            <Sparkles className="h-3 w-3" />
            <span>Demo Mode</span>
          </button>
        )}

        <ThemeSwitcher themeMode={themeMode} onChangeMode={onChangeThemeMode} compact />

        <div className="relative">
          <button
            type="button"
            onClick={() => setProfileOpen((p) => !p)}
            aria-label="Open profile menu"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 dark:border-slate-700/80 dark:bg-midnight dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <User className="h-3.5 w-3.5 text-brand-500" />
            <span className="hidden max-w-[120px] truncate sm:inline">
              {isLive ? auth.user?.name || auth.user?.email : 'Guest Demo'}
            </span>
          </button>

          {profileOpen && (
            <>
              <div
                className="fixed inset-0 z-30"
                onClick={() => setProfileOpen(false)}
                aria-hidden="true"
              />
              <div className="absolute right-0 z-40 mt-2 w-64 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl dark:border-slate-700 dark:bg-deepslate">
                <div className="border-b border-slate-100 px-3 py-2 dark:border-slate-800">
                  <div className="text-xs font-semibold text-slate-900 dark:text-white">
                    {isLive ? auth.user?.name || 'Connected Account' : 'Public Demo Visitor'}
                  </div>
                  <div className="truncate text-[11px] text-slate-500 dark:text-silver">
                    {isLive
                      ? auth.user?.email
                      : 'Sample emails & simulated sending active'}
                  </div>
                </div>

                <div className="mt-1 space-y-1">
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      onSelectTab('settings');
                    }}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-midnight"
                  >
                    <Settings className="h-3.5 w-3.5" />
                    Workspace Settings
                  </button>

                  {isLive ? (
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        onLogout();
                      }}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Disconnect Google Account
                    </button>
                  ) : googleConfigured ? (
                    <a
                      href="/api/auth/google"
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-brand-600 hover:bg-brand-50 dark:text-brand-400 dark:hover:bg-brand-950/40"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Connect Gmail (OAuth 2.0)
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        onOpenInfo();
                      }}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-midnight"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Gmail Setup Instructions
                    </button>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
