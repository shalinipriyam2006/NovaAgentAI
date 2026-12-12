import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  KeyRound,
  LogOut,
  ShieldCheck,
  Trash2,
  Unplug,
} from 'lucide-react';
import { api } from '../../api/client.js';
import { ThemeSwitcher } from '../ThemeSwitcher.jsx';

export function SettingsView({
  auth,
  pwa,
  themeMode,
  onChangeThemeMode,
  onUpdateConsent,
  onDisconnectGmail,
  onDeleteAccountData,
  onLogout,
  onOpenPrivacy,
  onOpenInstall,
  onSuccess,
  onError,
}) {
  const [defaultTone, setDefaultTone] = useState(
    auth?.user?.preferences?.defaultTone || 'formal'
  );
  const [language, setLanguage] = useState(auth?.user?.preferences?.language || 'auto');
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handleSavePrefs = async () => {
    setSaving(true);
    try {
      await api.updatePreferences({ theme: themeMode, defaultTone, language });
      onSuccess('Preferences saved.');
    } catch (err) {
      onError(err.message || 'Failed to save preferences.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAll = async () => {
    setDeleting(true);
    try {
      await onDeleteAccountData();
      setConfirmDelete(false);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto max-w-3xl space-y-6">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Workspace Settings
          </h2>
          <p className="text-xs text-slate-500 dark:text-silver">
            Manage appearance, AI processing consent, Gmail connection, and stored data.
          </p>
        </div>

        {/* Appearance & Preferences */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-deepslate">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Appearance &amp; AI Defaults
          </h3>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-slate-800 dark:text-slate-200">
                Theme Mode
              </div>
              <div className="text-[11px] text-slate-500 dark:text-silver">
                Choose Light, Dark (Midnight Navy), or match your OS.
              </div>
            </div>
            <ThemeSwitcher themeMode={themeMode} onChangeMode={onChangeThemeMode} />
          </div>

          <div className="grid gap-3 pt-2 sm:grid-cols-2">
            <div>
              <label
                htmlFor="settings-default-tone"
                className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Default Reply Tone
              </label>
              <select
                id="settings-default-tone"
                value={defaultTone}
                onChange={(e) => setDefaultTone(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-midnight dark:text-white"
              >
                <option value="formal">Formal</option>
                <option value="friendly">Friendly</option>
                <option value="concise">Concise</option>
                <option value="detailed">Detailed</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="settings-input-language"
                className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Input Language
              </label>
              <select
                id="settings-input-language"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-midnight dark:text-white"
              >
                <option value="auto">Auto (English &amp; Tamil)</option>
                <option value="en">English</option>
                <option value="ta">Tamil Instructions → English Email</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleSavePrefs}
              disabled={saving}
              className="rounded-xl bg-brand-600 px-4 py-2 text-xs font-medium text-white hover:bg-brand-700 disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Preferences'}
            </button>
          </div>
        </div>

        {/* AI Processing Consent */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 dark:border-slate-800 dark:bg-deepslate">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                AI Processing Consent &amp; Privacy
              </h3>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-silver">
                Control whether selected mailbox content may be sent to Google Gemini for summaries,
                smart replies, and drafting.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onUpdateConsent(!auth?.aiProcessingConsent)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold text-white transition ${
                auth?.aiProcessingConsent
                  ? 'bg-emerald-600 hover:bg-emerald-700'
                  : 'bg-brand-600 hover:bg-brand-700'
              }`}
            >
              {auth?.aiProcessingConsent ? 'AI Consent: Enabled' : 'Enable AI Consent'}
            </button>
          </div>
          <button
            type="button"
            onClick={onOpenPrivacy}
            className="text-xs font-medium text-brand-600 hover:underline dark:text-brand-400"
          >
            View Privacy Policy &amp; Gmail API Limited Use Disclosure
          </button>
        </div>

        {/* Gmail Connection */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 dark:border-slate-800 dark:bg-deepslate">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Gmail Connection
            </h3>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="h-3 w-3" />
              {auth?.user?.email}
            </span>
          </div>

          <div className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
            <div>
              <strong>Token Status:</strong> {auth?.tokenStatus}
            </div>
            <div>
              <strong>Gmail Read + Compose Permissions:</strong>{' '}
              {auth?.scopeValid ? (
                <span className="text-emerald-600 dark:text-emerald-400">Granted</span>
              ) : (
                <span className="text-red-600 dark:text-red-400">
                  Incomplete (Reconnect required)
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-2">
            <a
              href="/api/auth/google"
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-brand-700"
            >
              <KeyRound className="h-3.5 w-3.5" />
              Reconnect Google
            </a>
            <button
              type="button"
              onClick={onDisconnectGmail}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Unplug className="h-3.5 w-3.5" />
              Disconnect Gmail &amp; Revoke Tokens
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>

        {/* Install App */}
        {!pwa?.isInstalled && (
          <div className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-wrap items-center justify-between gap-3 dark:border-slate-800 dark:bg-deepslate">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Install NovaAgent AI App
              </h3>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-silver">
                Install as a standalone app on Android, iPhone, or Desktop.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenInstall}
              className="inline-flex items-center gap-1.5 rounded-xl border border-brand-500/40 bg-brand-500/10 px-4 py-2 text-xs font-semibold text-brand-600 hover:bg-brand-500/20 dark:text-brand-300"
            >
              <Download className="h-3.5 w-3.5" />
              Install App
            </button>
          </div>
        )}

        {/* Stored Data Deletion */}
        <div className="rounded-2xl border border-red-200 bg-red-50/60 p-5 space-y-3 dark:border-red-900/50 dark:bg-red-950/20">
          <div className="flex items-center gap-2 text-sm font-semibold text-red-700 dark:text-red-300">
            <ShieldCheck className="h-4 w-4" />
            <span>Delete Stored Data</span>
          </div>
          <p className="text-xs text-red-700/90 dark:text-red-200/80">
            Permanently delete all conversations, messages, draft metadata, approval records,
            execution logs, and encrypted Google OAuth tokens stored for your account in MongoDB.
          </p>

          {confirmDelete ? (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={deleting}
                onClick={handleDeleteAll}
                className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {deleting ? 'Deleting...' : 'Confirm Permanent Deletion'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-red-300 bg-white px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 dark:border-red-800 dark:bg-midnight dark:text-red-300"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete All My Stored Data
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
