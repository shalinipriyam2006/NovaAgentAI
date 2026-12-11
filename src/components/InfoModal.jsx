import React from 'react';
import { Lock, ShieldCheck, Sparkles, X } from 'lucide-react';

export function InfoModal({ isOpen, onClose, auth }) {
  if (!isOpen) return null;

  const caps = auth?.capabilities || {};

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-midnight/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="info-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-deepslate">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="info-modal-title"
              className="text-lg font-semibold text-slate-900 dark:text-white"
            >
              Demo Mode &amp; Authenticated Live Mode
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-silver">
              How NovaAgent AI protects your Gmail account and enforces human approval.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-silver dark:hover:bg-slate-800"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-3.5 text-sm text-slate-700 dark:text-slate-300">
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 dark:border-amber-900/50 dark:bg-amber-950/30">
            <div className="flex items-center gap-2 font-medium text-amber-900 dark:text-amber-300">
              <Sparkles className="h-4 w-4" />
              Public Demo Mode
            </div>
            <p className="mt-1 text-xs leading-relaxed text-amber-800 dark:text-amber-200/90">
              Visitors can explore sample inbox emails, run summaries, draft smart replies, and test
              Approve / Edit / Reject / Cancel without touching any real Gmail account.
            </p>
          </div>

          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 dark:border-emerald-900/50 dark:bg-emerald-950/30">
            <div className="flex items-center gap-2 font-medium text-emerald-900 dark:text-emerald-300">
              <ShieldCheck className="h-4 w-4" />
              Authenticated Live Mode (Google OAuth 2.0)
            </div>
            <p className="mt-1 text-xs leading-relaxed text-emerald-800 dark:text-emerald-200/90">
              Connecting your Google account requests minimum-necessary{' '}
              <code>gmail.readonly</code> and <code>gmail.compose</code> scopes with PKCE and
              AES-256-GCM encrypted token storage.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-midnight/70">
            <div className="flex items-center gap-2 font-medium text-slate-900 dark:text-white">
              <Lock className="h-4 w-4 text-brand-500" />
              Google OAuth Testing Mode Notice
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-silver">
              While the Google Cloud OAuth app is in Testing mode, only configured Test Users in
              Google Cloud Console can authorize Gmail access. Public access for arbitrary Google
              accounts requires Google OAuth verification.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
            <div className="rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-800">
              <span className="text-slate-500 dark:text-silver">AI Model:</span>{' '}
              <span className="font-medium text-slate-900 dark:text-white">
                {caps.geminiModel || 'Not set'}
              </span>
            </div>
            <div className="rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-800">
              <span className="text-slate-500 dark:text-silver">Google OAuth:</span>{' '}
              <span className="font-medium text-slate-900 dark:text-white">
                {caps.googleOAuthConfigured ? 'Configured' : 'Setup Required'}
              </span>
            </div>
          </div>
        </div>

        <div className="mt-5 flex justify-end gap-2">
          {caps.googleOAuthConfigured && !auth?.authenticated && (
            <a
              href="/api/auth/google"
              className="rounded-xl bg-brand-600 px-4 py-2 text-xs font-medium text-white hover:bg-brand-700"
            >
              Connect Gmail
            </a>
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
