import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  KeyRound,
  LogOut,
  ShieldCheck,
} from 'lucide-react';
import { api } from '../../api/client.js';
import { ThemeSwitcher } from '../ThemeSwitcher.jsx';

export function SettingsView({
  auth,
  themeMode,
  onChangeThemeMode,
  onLogout,
  onSuccess,
  onError,
}) {
  const [defaultTone, setDefaultTone] = useState(
    auth?.user?.preferences?.defaultTone || 'formal'
  );
  const [language, setLanguage] = useState(auth?.user?.preferences?.language || 'auto');
  const [saving, setSaving] = useState(false);

  const isLive = auth?.mode === 'live' && auth?.authenticated;
  const caps = auth?.capabilities || {};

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

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto max-w-3xl space-y-6">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Workspace Settings
          </h2>
          <p className="text-xs text-slate-500 dark:text-silver">
            Manage appearance, Gmail OAuth diagnostics, and AI configuration.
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

        {/* Gmail Authentication & Diagnostics */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 dark:border-slate-800 dark:bg-deepslate">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Gmail Authentication Diagnostics
            </h3>
            {isLive ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="h-3 w-3" />
                Connected
              </span>
            ) : (
              <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-300">
                Demo Mode
              </span>
            )}
          </div>

          {isLive ? (
            <div className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
              <div>
                <strong>Account:</strong> {auth.user?.email}
              </div>
              <div>
                <strong>Token Status:</strong> {auth.tokenStatus}
              </div>
              <div>
                <strong>Gmail Read + Compose Scopes:</strong>{' '}
                {auth.scopeValid ? (
                  <span className="text-emerald-600 dark:text-emerald-400">Granted</span>
                ) : (
                  <span className="text-red-600 dark:text-red-400">
                    Incomplete (Reconnect required)
                  </span>
                )}
              </div>
              <div className="flex flex-wrap gap-2 pt-2">
                <a
                  href="/api/auth/google"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-brand-700"
                >
                  <KeyRound className="h-3.5 w-3.5" />
                  Reconnect / Refresh Scopes
                </a>
                <button
                  type="button"
                  onClick={onLogout}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Disconnect
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2 text-xs text-slate-600 dark:text-silver">
              <p>{auth?.oauthNotice}</p>
              {caps.googleOAuthConfigured ? (
                <a
                  href="/api/auth/google"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-xs font-medium text-white hover:bg-brand-700"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Connect Google Account
                </a>
              ) : (
                <div className="flex items-start gap-2 rounded-xl border border-amber-300/60 bg-amber-50 p-3 text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    Set <code>GOOGLE_CLIENT_ID</code>, <code>GOOGLE_CLIENT_SECRET</code>, and{' '}
                    <code>GOOGLE_REDIRECT_URI</code> in your environment to enable Google sign-in.
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Environment Readiness */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2 text-xs dark:border-slate-800 dark:bg-deepslate">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Environment Readiness
          </h3>
          <div className="grid gap-2 sm:grid-cols-2">
            <div>
              <strong>Gemini AI:</strong>{' '}
              {caps.geminiConfigured ? `Configured (${caps.geminiModel})` : 'Missing GEMINI_API_KEY'}
            </div>
            <div>
              <strong>MongoDB Atlas:</strong>{' '}
              {caps.mongodbConfigured ? 'Configured' : 'Using ephemeral memory (missing MONGODB_URI)'}
            </div>
            <div>
              <strong>Google OAuth:</strong>{' '}
              {caps.googleOAuthConfigured ? 'Configured' : 'Missing OAuth env vars'}
            </div>
            <div>
              <strong>OAuth Redirect URI:</strong>{' '}
              <span className="break-words">{caps.googleRedirectUri || '—'}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
