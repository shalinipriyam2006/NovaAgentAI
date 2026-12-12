import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Bot,
  FileEdit,
  Inbox,
  MailOpen,
  RefreshCw,
  Reply,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { api } from '../../api/client.js';

export function OverviewView({ auth, onNavigate, onError }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const loadStats = async () => {
    setLoading(true);
    setLoadError('');
    try {
      const res = await api.getEmailStats();
      setData(res);
    } catch (err) {
      const msg = err.message || 'Could not load Gmail overview.';
      setLoadError(msg);
      onError(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStats();
  }, [auth?.user?.id]);

  const stats = data?.stats || {};

  const cards = [
    {
      label: 'Inbox Messages',
      value: loading ? '…' : stats.inboxTotal ?? '—',
      icon: Inbox,
      tab: 'inbox',
    },
    {
      label: 'Unread Emails',
      value: loading ? '…' : stats.unreadCount ?? '—',
      icon: MailOpen,
      tab: 'unread',
    },
    {
      label: 'Gmail Drafts',
      value: loading ? '…' : stats.draftsCount ?? '—',
      icon: FileEdit,
      tab: 'drafts',
    },
    {
      label: 'Sent Emails',
      value: loading ? '…' : stats.sentTotal ?? '—',
      icon: Send,
      tab: 'sent',
    },
  ];

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              Workspace Overview
            </h2>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-silver">
              Connected Gmail statistics for {auth?.user?.email}
            </p>
          </div>
          <button
            type="button"
            onClick={loadStats}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-deepslate dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {loadError && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-800 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{loadError}</span>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={loadStats}
                className="rounded-lg bg-red-600 px-3 py-1 text-white hover:bg-red-700"
              >
                Retry
              </button>
              <a
                href="/api/auth/google"
                className="rounded-lg border border-red-300 px-3 py-1 hover:bg-red-100 dark:border-red-800"
              >
                Reconnect Google
              </a>
            </div>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {cards.map(({ label, value, icon: Icon, tab }) => (
            <button
              key={label}
              type="button"
              onClick={() => onNavigate(tab)}
              className="rounded-2xl border border-slate-200 bg-white p-4 text-left transition hover:border-brand-500/50 dark:border-slate-800 dark:bg-deepslate"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500 dark:text-silver">
                  {label}
                </span>
                <Icon className="h-4 w-4 text-brand-500" />
              </div>
              <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
                {value}
              </div>
            </button>
          ))}
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-deepslate">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Quick Actions
            </h3>
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onNavigate('assistant')}
                className="flex items-center gap-2 rounded-xl bg-brand-600 px-3.5 py-2.5 text-xs font-medium text-white hover:bg-brand-700"
              >
                <Bot className="h-4 w-4" />
                Ask AI Assistant
              </button>
              <button
                type="button"
                onClick={() => onNavigate('drafts')}
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-medium text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-midnight dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <FileEdit className="h-4 w-4 text-accent-500" />
                Compose Email
              </button>
              <button
                type="button"
                onClick={() => onNavigate('unread')}
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-medium text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-midnight dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <MailOpen className="h-4 w-4 text-brand-500" />
                Read Unread
              </button>
              <button
                type="button"
                onClick={() => onNavigate('smart-replies')}
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-medium text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-midnight dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Reply className="h-4 w-4 text-emerald-500" />
                Smart Reply
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-deepslate">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Recent Email Activity
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('activity')}
                className="text-xs font-medium text-brand-600 hover:underline dark:text-brand-400"
              >
                View all
              </button>
            </div>

            <div className="mt-3 space-y-2">
              {(data?.recentActivity || []).length === 0 ? (
                <div className="flex items-center gap-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-500 dark:bg-midnight dark:text-silver">
                  <ShieldCheck className="h-4 w-4 text-brand-500" />
                  <span>No email actions recorded yet for this account.</span>
                </div>
              ) : (
                data.recentActivity.slice(0, 4).map((log) => (
                  <div
                    key={log.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 text-xs dark:border-slate-800 dark:bg-midnight"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-medium text-slate-800 dark:text-slate-200">
                        {log.subject}
                      </div>
                      <div className="truncate text-[11px] text-slate-500 dark:text-silver">
                        To: {log.recipient}
                      </div>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-brand-500/10 px-2 py-0.5 text-[10px] font-medium text-brand-600 dark:text-brand-300">
                      <Activity className="h-3 w-3" />
                      {log.action.replace(/_/g, ' ')}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
