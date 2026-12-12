import React, { useEffect, useState } from 'react';
import {
  CheckCircle,
  Eye,
  FileEdit,
  FilePlus2,
  Loader2,
  Send,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { api } from '../../api/client.js';
import { EmailPreviewCard } from '../EmailPreviewCard.jsx';
import { EmptyStateIllustration } from '../illustrations/EmptyStateIllustration.jsx';

const TONES = ['formal', 'friendly', 'concise', 'detailed'];

export function DraftsAndComposerView({ auth, onOpenPrivacy, onError, onSuccess }) {
  const [to, setTo] = useState('');
  const [cc, setCc] = useState('');
  const [bcc, setBcc] = useState('');
  const [showCcBcc, setShowCcBcc] = useState(false);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [tone, setTone] = useState('formal');
  const [aiPrompt, setAiPrompt] = useState('');
  const [previewMode, setPreviewMode] = useState(false);

  const [assisting, setAssisting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [approvalPreview, setApprovalPreview] = useState(null);

  const [drafts, setDrafts] = useState([]);
  const [loadingDrafts, setLoadingDrafts] = useState(true);

  const loadDrafts = async () => {
    setLoadingDrafts(true);
    try {
      const res = await api.listEmails({ folder: 'drafts', limit: 15 });
      setDrafts(res.drafts || []);
    } catch (err) {
      onError(err.message || 'Unable to load Gmail drafts.');
    } finally {
      setLoadingDrafts(false);
    }
  };

  useEffect(() => {
    loadDrafts();
  }, [auth?.user?.id]);

  const handleAiAssist = async (action) => {
    if (assisting) return;
    if (!auth?.aiProcessingConsent) {
      onOpenPrivacy();
      return;
    }
    setAssisting(true);
    try {
      const res = await api.aiAssistWriting({
        action,
        tone,
        subject,
        text: message,
        prompt: aiPrompt,
      });
      if (res.subject) setSubject(res.subject);
      if (res.message) setMessage(res.message);
    } catch (err) {
      if (err.code === 'AI_CONSENT_REQUIRED') onOpenPrivacy();
      onError(err.message || 'AI writing assist failed.');
    } finally {
      setAssisting(false);
    }
  };

  const handleSaveOrSend = async (saveOnly) => {
    setSubmitting(true);
    setApprovalPreview(null);
    try {
      const res = await api.createDraft({
        to,
        cc,
        bcc,
        subject,
        message,
        tone,
        saveOnly,
      });
      await loadDrafts();
      if (saveOnly) {
        onSuccess(`Draft saved to Gmail (${res.draft?.gmailDraftId}).`);
      } else {
        setApprovalPreview(res.emailPreview);
      }
    } catch (err) {
      onError(err.message || 'Failed to save draft.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-deepslate">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <FileEdit className="h-4 w-4 text-brand-500" />
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Email Composer
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setPreviewMode((p) => !p)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Eye className="h-3.5 w-3.5" />
                {previewMode ? 'Edit Mode' : 'Preview'}
              </button>
            </div>

            <div className="mt-4 rounded-xl border border-brand-500/20 bg-brand-500/5 p-3.5 dark:bg-brand-500/10">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-600 dark:text-brand-300">
                  <Sparkles className="h-3.5 w-3.5" />
                  AI Writing Assistant (English &amp; Tamil)
                </span>
                <div className="flex flex-wrap gap-1">
                  {TONES.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setTone(t)}
                      className={`rounded-lg px-2 py-0.5 text-[11px] font-medium capitalize ${
                        tone === t
                          ? 'bg-brand-600 text-white'
                          : 'bg-white/80 text-slate-600 dark:bg-midnight dark:text-silver'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-2.5 flex flex-wrap gap-2">
                <input
                  type="text"
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  placeholder="Describe the email (English or Tamil)..."
                  className="min-w-[200px] flex-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-brand-500 focus:outline-none dark:border-slate-700 dark:bg-midnight dark:text-white"
                />
                <button
                  type="button"
                  onClick={() => handleAiAssist('draft')}
                  disabled={assisting || !aiPrompt.trim()}
                  className="inline-flex items-center gap-1 rounded-xl bg-brand-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-brand-700 disabled:opacity-50"
                >
                  {assisting ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Wand2 className="h-3.5 w-3.5" />
                  )}
                  Generate
                </button>
                <button
                  type="button"
                  onClick={() => handleAiAssist('grammar')}
                  disabled={assisting || !message.trim()}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-midnight dark:text-slate-200"
                >
                  <CheckCircle className="h-3.5 w-3.5 text-emerald-500" />
                  Fix Grammar
                </button>
                <button
                  type="button"
                  onClick={() => handleAiAssist('rewrite')}
                  disabled={assisting || !message.trim()}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-midnight dark:text-slate-200"
                >
                  Rewrite ({tone})
                </button>
              </div>
            </div>

            {previewMode ? (
              <div className="mt-4 space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm dark:border-slate-800 dark:bg-midnight">
                <div>
                  <strong>To:</strong> {to || '(empty)'}
                </div>
                {cc && (
                  <div>
                    <strong>CC:</strong> {cc}
                  </div>
                )}
                {bcc && (
                  <div>
                    <strong>BCC:</strong> {bcc}
                  </div>
                )}
                <div>
                  <strong>Subject:</strong> {subject || '(empty)'}
                </div>
                <div className="mt-2 whitespace-pre-wrap border-t border-slate-200 pt-3 dark:border-slate-800">
                  {message || '(empty message)'}
                </div>
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                <div className="flex items-center gap-2">
                  <input
                    type="email"
                    value={to}
                    onChange={(e) => setTo(e.target.value)}
                    placeholder="To (e.g., professor@university.edu)"
                    className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-brand-500 focus:outline-none dark:border-slate-700 dark:bg-midnight dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCcBcc((s) => !s)}
                    className="rounded-xl border border-slate-200 px-2.5 py-2 text-xs text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-silver"
                  >
                    CC / BCC
                  </button>
                </div>

                {showCcBcc && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input
                      type="text"
                      value={cc}
                      onChange={(e) => setCc(e.target.value)}
                      placeholder="CC (comma-separated)"
                      className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-brand-500 focus:outline-none dark:border-slate-700 dark:bg-midnight dark:text-white"
                    />
                    <input
                      type="text"
                      value={bcc}
                      onChange={(e) => setBcc(e.target.value)}
                      placeholder="BCC (comma-separated)"
                      className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-brand-500 focus:outline-none dark:border-slate-700 dark:bg-midnight dark:text-white"
                    />
                  </div>
                )}

                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Subject"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-brand-500 focus:outline-none dark:border-slate-700 dark:bg-midnight dark:text-white"
                />

                <textarea
                  rows={8}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Write your email message..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-900 focus:border-brand-500 focus:outline-none dark:border-slate-700 dark:bg-midnight dark:text-white"
                />
              </div>
            )}

            <div className="mt-4 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => handleSaveOrSend(true)}
                disabled={submitting || !to || !subject || !message}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <FilePlus2 className="h-3.5 w-3.5" />
                Save Draft
              </button>

              <button
                type="button"
                onClick={() => handleSaveOrSend(false)}
                disabled={submitting || !to || !subject || !message}
                className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-xs font-medium text-white hover:bg-brand-700 disabled:opacity-50"
              >
                {submitting ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Send className="h-3.5 w-3.5" />
                )}
                Send for Approval
              </button>
            </div>
          </div>

          {approvalPreview && (
            <EmailPreviewCard
              preview={approvalPreview}
              onApprove={async (id) => {
                try {
                  const res = await api.approveEmail(id);
                  setApprovalPreview((p) => ({ ...p, status: 'approved_sent' }));
                  onSuccess(res.message);
                  loadDrafts();
                } catch (err) {
                  onError(err.message);
                }
              }}
              onReject={async (id) => {
                try {
                  const res = await api.rejectEmail(id);
                  setApprovalPreview((p) => ({ ...p, status: 'rejected' }));
                  onSuccess(res.message);
                  loadDrafts();
                } catch (err) {
                  onError(err.message);
                }
              }}
              onCancel={async (id) => {
                try {
                  const res = await api.cancelEmail(id);
                  setApprovalPreview((p) => ({ ...p, status: 'cancelled' }));
                  onSuccess(res.message);
                  loadDrafts();
                } catch (err) {
                  onError(err.message);
                }
              }}
              onEdit={async (payload) => {
                try {
                  const res = await api.editApproval(payload);
                  setApprovalPreview(res.emailPreview);
                  onSuccess('Updated email. Fresh approval required.');
                  loadDrafts();
                } catch (err) {
                  onError(err.message);
                }
              }}
            />
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-deepslate">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Gmail Drafts
          </h3>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-silver">
            Click a draft to load it into the composer.
          </p>

          <div className="mt-3 space-y-2">
            {loadingDrafts ? (
              <div className="space-y-2">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="h-16 animate-pulse rounded-xl bg-slate-200/70 dark:bg-slate-800"
                  />
                ))}
              </div>
            ) : drafts.length === 0 ? (
              <div className="py-6 text-center">
                <EmptyStateIllustration variant="drafts" className="mx-auto h-24 w-32" />
                <p className="mt-2 text-xs text-slate-500 dark:text-silver">
                  No Gmail drafts found.
                </p>
              </div>
            ) : (
              drafts.map((d) => (
                <button
                  key={d.gmailDraftId || d.id}
                  type="button"
                  onClick={() => {
                    setTo(d.to || '');
                    setCc(d.cc || '');
                    setSubject(d.subject || '');
                    setMessage(d.textBody || d.snippet || '');
                  }}
                  className="w-full rounded-xl border border-slate-200 p-3 text-left text-xs transition hover:border-brand-500/50 dark:border-slate-800 dark:hover:bg-midnight"
                >
                  <div className="truncate font-semibold text-slate-900 dark:text-white">
                    {d.subject || '(No Subject)'}
                  </div>
                  <div className="truncate text-[11px] text-slate-500 dark:text-silver">
                    To: {d.to || '(unspecified)'}
                  </div>
                  <p className="mt-1 line-clamp-2 text-[11px] text-slate-600 dark:text-slate-400">
                    {d.snippet}
                  </p>
                </button>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
