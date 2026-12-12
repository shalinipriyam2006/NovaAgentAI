import React from 'react';
import {
  Activity,
  Bot,
  ChevronLeft,
  ChevronRight,
  Download,
  FileEdit,
  History,
  Home,
  Inbox,
  LayoutDashboard,
  MailOpen,
  Reply,
  Send,
  Settings,
  X,
} from 'lucide-react';
import { NovaLogo } from '../illustrations/NovaLogo.jsx';

export const WORKSPACE_NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'assistant', label: 'AI Assistant', icon: Bot },
  { id: 'inbox', label: 'Inbox', icon: Inbox },
  { id: 'unread', label: 'Unread Emails', icon: MailOpen },
  { id: 'smart-replies', label: 'Smart Replies', icon: Reply },
  { id: 'drafts', label: 'Drafts', icon: FileEdit },
  { id: 'sent', label: 'Sent Emails', icon: Send },
  { id: 'activity', label: 'Email Activity', icon: Activity },
  { id: 'history', label: 'Conversation History', icon: History },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function WorkspaceSidebar({
  activeTab,
  onSelectTab,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  auth,
  pwa,
  unreadCount,
  onBackToLanding,
  onOpenInstall,
}) {
  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-midnight/60 backdrop-blur-sm lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex flex-col border-r border-slate-200 bg-white transition-all duration-200 dark:border-slate-800 dark:bg-deepslate lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0 visible' : '-translate-x-full max-lg:invisible'
        } ${collapsed ? 'lg:w-[76px]' : 'w-64'}`}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-3.5 py-3.5 dark:border-slate-800">
          <button
            type="button"
            onClick={() => onSelectTab('overview')}
            className="flex min-w-0 items-center gap-2.5 text-left"
          >
            <NovaLogo size={32} className="shrink-0" />
            {!collapsed && (
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                  NovaAgent AI
                </div>
                <div className="truncate text-[11px] text-slate-500 dark:text-silver">
                  {auth?.user?.email || 'Authenticated Workspace'}
                </div>
              </div>
            )}
          </button>

          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-silver dark:hover:bg-slate-800 lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={onToggleCollapse}
            className="hidden rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-silver dark:hover:bg-slate-800 lg:inline-flex"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>

        <nav
          className="flex-1 space-y-1 overflow-y-auto px-2.5 py-3"
          aria-label="Workspace navigation"
        >
          {WORKSPACE_NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            const showUnread =
              id === 'unread' && typeof unreadCount === 'number' && unreadCount > 0;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  onSelectTab(id);
                  onCloseMobile();
                }}
                title={collapsed ? label : undefined}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition ${
                  active
                    ? 'bg-brand-600 text-white shadow-sm'
                    : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-midnight/60'
                }`}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" />
                  {!collapsed && <span className="truncate">{label}</span>}
                </span>
                {!collapsed && showUnread && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      active
                        ? 'bg-white/20 text-white'
                        : 'bg-brand-500/15 text-brand-600 dark:text-brand-300'
                    }`}
                  >
                    {unreadCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="space-y-1 border-t border-slate-200 p-2.5 dark:border-slate-800">
          {!pwa?.isInstalled && (
            <button
              type="button"
              onClick={onOpenInstall}
              title="Install NovaAgent App"
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-brand-600 transition hover:bg-brand-50 dark:text-brand-400 dark:hover:bg-midnight/60"
            >
              <Download className="h-4 w-4 shrink-0" />
              {!collapsed && <span>Install App</span>}
            </button>
          )}
          <button
            type="button"
            onClick={onBackToLanding}
            title="Home"
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-100 dark:text-silver dark:hover:bg-midnight/60"
          >
            <Home className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Overview Home</span>}
          </button>
        </div>
      </aside>
    </>
  );
}
