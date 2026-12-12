import React from 'react';
import { Download, Laptop, Share, Smartphone, X } from 'lucide-react';
import { NovaLogo } from './illustrations/NovaLogo.jsx';

export function InstallAppModal({ isOpen, onClose, pwa }) {
  if (!isOpen) return null;

  const handleInstallClick = async () => {
    const res = await pwa.promptInstall();
    if (res?.outcome === 'accepted') {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-midnight/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="install-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-deepslate">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <NovaLogo size={38} />
            <div>
              <h2
                id="install-modal-title"
                className="text-base font-semibold text-slate-900 dark:text-white"
              >
                Install NovaAgent AI App
              </h2>
              <p className="text-xs text-slate-500 dark:text-silver">
                Standalone app experience for Desktop, Android, and iPhone
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-silver dark:hover:bg-slate-800"
            aria-label="Close install dialog"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-3 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
          {pwa.isInstalled ? (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300">
              NovaAgent AI is already running in standalone installed mode.
            </div>
          ) : pwa.canPromptInstall ? (
            <div className="space-y-3">
              <p>
                Your browser supports direct app installation. Install NovaAgent AI for instant
                launch, standalone window mode, and offline fallback protection.
              </p>
              <button
                type="button"
                onClick={handleInstallClick}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
              >
                <Download className="h-4 w-4" />
                Install NovaAgent AI
              </button>
            </div>
          ) : null}

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-midnight/70">
            <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
              <Smartphone className="h-4 w-4 text-brand-500" />
              iPhone / iPad (Safari — Add to Home Screen)
            </div>
            <ol className="mt-1.5 list-decimal space-y-1 pl-4 text-slate-600 dark:text-silver">
              <li>
                Open this site in <strong>Safari</strong> on your iPhone or iPad.
              </li>
              <li>
                Tap the <Share className="inline h-3.5 w-3.5 text-brand-500" />{' '}
                <strong>Share</strong> icon in the browser toolbar.
              </li>
              <li>
                Select <strong>Add to Home Screen</strong> and tap <strong>Add</strong>.
              </li>
            </ol>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-midnight/70">
            <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
              <Laptop className="h-4 w-4 text-accent-500" />
              Android Chrome &amp; Desktop (Chrome / Edge)
            </div>
            <p className="mt-1 text-slate-600 dark:text-silver">
              If the prompt is not shown automatically, open your browser menu (<strong>⋮</strong>)
              and choose <strong>Install app</strong> or <strong>Add to Home screen</strong>.
            </p>
          </div>

          <p className="text-[11px] text-slate-500 dark:text-silver">
            Privacy Note: Only public static assets are cached for the app shell. Private emails,
            OAuth tokens, and authenticated API responses are never cached offline.
          </p>
        </div>

        <div className="mt-5 flex justify-end">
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
