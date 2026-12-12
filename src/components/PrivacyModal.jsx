import React, { useState } from 'react';
import { CheckCircle2, Lock, ShieldCheck, X } from 'lucide-react';

export function PrivacyModal({
  isOpen,
  onClose,
  auth,
  onUpdateConsent,
}) {
  const [saving, setSaving] = useState(false);

  if (!isOpen) return null;

  const isAuthenticated = Boolean(auth?.authenticated);
  const consentEnabled = Boolean(auth?.aiProcessingConsent);

  const handleConsentToggle = async (nextVal) => {
    if (!onUpdateConsent || saving) return;
    setSaving(true);
    try {
      await onUpdateConsent(nextVal);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-midnight/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="privacy-modal-title"
    >
      <div className="flex max-h-[88vh] w-full max-w-xl flex-col rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-deepslate">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 p-6 pb-4 dark:border-slate-800">
          <div>
            <h2
              id="privacy-modal-title"
              className="text-lg font-semibold text-slate-900 dark:text-white"
            >
              Privacy Policy, Gmail Limited Use &amp; AI Consent
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-silver">
              How NovaAgent AI handles your Google OAuth credentials, Gmail data, and Gemini AI
              processing.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-silver dark:hover:bg-slate-800"
            aria-label="Close privacy dialog"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-6 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-midnight/70">
            <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
              <ShieldCheck className="h-4 w-4 text-brand-500" />
              Google API Services User Data Policy (Limited Use)
            </div>
            <ul className="mt-2 space-y-1.5 pl-4 list-disc text-slate-600 dark:text-silver">
              <li>
                NovaAgent AI accesses your Gmail data exclusively to display your inbox, search your
                messages, create drafts, and send emails you explicitly approve.
              </li>
              <li>
                Full private inbox emails are streamed directly from Gmail API and are{' '}
                <strong>never</strong> stored permanently in our database.
              </li>
              <li>
                OAuth access and refresh tokens are encrypted at rest with AES-256-GCM and stored
                only for your authenticated account.
              </li>
              <li>
                We never sell Google user data, use it for advertising, or allow cross-user access.
              </li>
            </ul>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-midnight/70">
            <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
              <Lock className="h-4 w-4 text-accent-500" />
              Gemini AI Processing &amp; Prompt-Injection Protection
            </div>
            <p className="mt-1.5 text-slate-600 dark:text-silver">
              When AI Processing Consent is enabled, selected email snippets/messages or your
              composition prompts are transmitted securely from the backend to Google Gemini solely to
              generate summaries, search queries, smart replies, or drafts. Incoming email content
              is isolated as untrusted data and Gemini can never send emails without your explicit
              approval click.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-midnight/70">
            <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              Your Controls &amp; Data Deletion
            </div>
            <p className="mt-1.5 text-slate-600 dark:text-silver">
              You can disable Gemini AI processing, disconnect your Gmail account, or permanently
              delete all stored conversations, drafts, approval records, and encrypted OAuth tokens
              at any time in <strong>Settings</strong>.
            </p>
          </div>

          {isAuthenticated && (
            <div className="rounded-xl border border-brand-500/30 bg-brand-500/10 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-semibold text-slate-900 dark:text-white">
                    AI Mailbox Processing Consent
                  </div>
                  <div className="text-[11px] text-slate-600 dark:text-silver">
                    Status: {consentEnabled ? 'Enabled by you' : 'Disabled (manual Gmail only)'}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleConsentToggle(!consentEnabled)}
                  className={`rounded-xl px-4 py-2 text-xs font-semibold text-white transition disabled:opacity-50 ${
                    consentEnabled
                      ? 'bg-slate-700 hover:bg-slate-800'
                      : 'bg-brand-600 hover:bg-brand-700'
                  }`}
                >
                  {saving
                    ? 'Updating...'
                    : consentEnabled
                      ? 'Disable AI Processing'
                      : 'Accept & Enable AI Processing'}
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="flex justify-end border-t border-slate-100 px-6 py-4 dark:border-slate-800">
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
