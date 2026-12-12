import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  CornerUpLeft,
  FilePlus2,
  Loader2,
  Send,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { api } from '../../api/client.js';
import { EmailPreviewCard } from '../EmailPreviewCard.jsx';

const STYLES = ['formal', 'friendly', 'concise', 'detailed'];

export function SmartRepliesView({
  auth,
  preselectedEmail = null,
  onOpenPrivacy,
  onError,
  onSuccess,
}) {
  const [recentEmails, setRecentEmails] = useState([]);
  const [selectedEmail, setSelectedEmail] = useState(preselectedEmail);
  const [loadingList, setLoadingList] = useState(false);

  const [style, setStyle] = useState('formal');
  const [instructions, setInstructions] = useState('');
  const [generating, setGenerating] = useState(false);

  const [to, setTo] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [threadMeta, setThreadMeta] = useState(null);
  const [copied, setCopied] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [approvalPreview, setApprovalPreview] = useState(null);

  useEffect(() => {
    if (preselectedEmail) {
      setSelectedEmail(preselectedEmail);
      setTo(preselectedEmail.fromEmail || '');
      const subj = preselectedEmail.subject || '';
      setSubject(/^re:/i.test(subj) ? subj : `Re: ${subj}`);
      setThreadMeta({
        threadId: preselectedEmail.threadId || null,
        inReplyTo: preselectedEmail.messageIdHeader || null,
        references: preselectedEmail.references || preselectedEmail.messageIdHeader || null,
        replyToMessageId: preselectedEmail.id,
      });
    }
  }, [preselectedEmail]);

  useEffect(() => {
    const loadInbox = async () => {
      setLoadingList(true);
      try {
        const res = await api.listEmails({ folder: 'inbox', limit: 10 });
        setRecentEmails(res.messages || []);
      } catch (err) {
        onError(err.message || 'Unable to load recent emails.');
      } finally {
        setLoadingList(false);
      }
    };
    loadInbox();
  }, [auth?.user?.id]);

  const handleSelectEmail = async (stub) => {
    setApprovalPreview(null);
    try {
      const res = await api.getEmailDetail(stub.id);
      const full = res.email;
      setSelectedEmail(full);
      setTo(full.fromEmail || '');
      const subj = full.subject || '';
      setSubject(/^re:/i.test(subj) ? subj : `Re: ${subj}`);
      setThreadMeta({
        threadId: full.threadId || null,
        inReplyTo: full.messageIdHeader || null,
        references: full.references || full.messageIdHeader || null,
        replyToMessageId: full.id,
      });
    } catch (err) {
      onError(err.message || 'Unable to read selected email.');
    }
  };

  const handleGenerate = async () => {
    if (!selectedEmail?.id || generating) return;
    if (!auth?.aiProcessingConsent) {
      onOpenPrivacy();
      return;
    }
    setGenerating(true);
    setApprovalPreview(null);
    try {
      const res = await api.generateSmartReply(selectedEmail.id, { style, instructions });
      const r = res.reply;
      setTo(r.to || selectedEmail.fromEmail || '');
      setSubject(r.subject || '');
      setMessage(r.message || '');
      setThreadMeta({
        threadId: r.threadId || selectedEmail.threadId || null,
        inReplyTo: r.inReplyTo || selectedEmail.messageIdHeader || null,
        references: r.references || selectedEmail.references || null,
        replyToMessageId: r.replyToMessageId || selectedEmail.id,
      });
    } catch (err) {
      if (err.code === 'AI_CONSENT_REQUIRED') onOpenPrivacy();
      onError(err.message || 'Failed to generate smart reply.');
    } finally {
      setGenerating(false);
    }
  };

  const handleCopy = async () => {
    if (!message) return;
    await navigator.clipboard.writeText(`Subject: ${subject}\n\n${message}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleCreateDraftOrApproval = async (saveOnly) => {
    setSavingDraft(true);
    try {
      const res = await api.createDraft({
        to,
        subject,
        message,
        threadId: threadMeta?.threadId || null,
        inReplyTo: threadMeta?.inReplyTo || null,
        references: threadMeta?.references || null,
        replyToMessageId: threadMeta?.replyToMessageId || null,
        tone: style,
        isReply: true,
        saveOnly,
      });
      if (saveOnly) {
        onSuccess(`Saved threaded reply as Gmail draft (${res.draft?.gmailDraftId}).`);
      } else {
        setApprovalPreview(res.emailPreview);
      }
    } catch (err) {
      onError(err.message || 'Failed to save draft.');
    } finally {
      setSavingDraft(false);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-[320px_1fr]">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-deepslate">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Select Email to Reply To
          </h2>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-silver">
            Replies preserve Gmail Thread ID &amp; headers.
          </p>

          <div className="mt-3 space-y-1.5">
            {loadingList ? (
              <div className="space-y-2">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="h-14 animate-pulse rounded-xl bg-slate-200/70 dark:bg-slate-800"
                  />
                ))}
              </div>
            ) : recentEmails.length === 0 ? (
              <p className="py-4 text-xs text-slate-500 dark:text-silver">
                No inbox emails found.
              </p>
            ) : (
              recentEmails.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => handleSelectEmail(m)}
                  className={`w-full rounded-xl border p-2.5 text-left text-xs transition ${
                    selectedEmail?.id === m.id
                      ? 'border-brand-500 bg-brand-500/10'
                      : 'border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-midnight'
                  }`}
                >
                  <div className="truncate font-semibold text-slate-900 dark:text-white">
                    {m.subject}
                  </div>
                  <div className="truncate text-[11px] text-slate-500 dark:text-silver">
                    {m.from}
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-deepslate">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CornerUpLeft className="h-4 w-4 text-brand-500" />
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Smart Reply Studio
                </h2>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {STYLES.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setStyle(s)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium capitalize transition ${
                      style === s
                        ? 'bg-brand-600 text-white'
                        : 'border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-silver'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            {!auth?.aiProcessingConsent && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300/60 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
                <span className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 shrink-0" />
                  AI processing consent is required before generating AI smart replies.
                </span>
                <button
                  type="button"
                  onClick={onOpenPrivacy}
                  className="rounded-lg bg-amber-600 px-3 py-1 font-medium text-white hover:bg-amber-700"
                >
                  Review Consent
                </button>
              </div>
            )}

            {selectedEmail ? (
              <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs dark:border-slate-800 dark:bg-midnight">
                <div className="font-semibold text-slate-800 dark:text-slate-100">
                  Original: {selectedEmail.subject}
                </div>
                <div className="mt-0.5 text-slate-500 dark:text-silver">
                  From: {selectedEmail.from}
                </div>
                <p className="mt-2 line-clamp-4 whitespace-pre-wrap text-slate-700 dark:text-slate-300">
                  {selectedEmail.textBody || selectedEmail.snippet}
                </p>
              </div>
            ) : (
              <div className="mt-4 rounded-xl border border-dashed border-slate-300 p-4 text-center text-xs text-slate-500 dark:border-slate-700 dark:text-silver">
                Choose an email on the left to generate a context-aware threaded reply.
              </div>
            )}

            <div className="mt-4 flex flex-wrap gap-2">
              <input
                type="text"
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="Optional instructions in English or Tamil..."
                className="min-w-[220px] flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-brand-500 focus:outline-none dark:border-slate-700 dark:bg-midnight dark:text-white"
              />
              <button
                type="button"
                onClick={handleGenerate}
                disabled={!selectedEmail || generating}
                className="inline-flex items-center gap-1.5 rounded-xl bg-accent-600 px-4 py-2 text-xs font-medium text-white hover:bg-accent-500 disabled:opacity-50"
              >
                {generating ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" />
                )}
                Generate Smart Reply
              </button>
            </div>

            <div className="mt-5 space-y-3 border-t border-slate-200 pt-4 dark:border-slate-800">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-silver">
                    To (Original Sender)
                  </label>
                  <input
                    type="email"
                    value={to}
                    onChange={(e) => setTo(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-brand-500 focus:outline-none dark:border-slate-700 dark:bg-midnight dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-silver">
                    Subject
                  </label>
                  <input
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-brand-500 focus:outline-none dark:border-slate-700 dark:bg-midnight dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-silver">
                  Editable Reply
                </label>
                <textarea
                  rows={7}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Write or generate a reply..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-900 focus:border-brand-500 focus:outline-none dark:border-slate-700 dark:bg-midnight dark:text-white"
                />
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={handleCopy}
                  disabled={!message}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-emerald-500" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copied ? 'Copied' : 'Copy'}
                </button>

                <button
                  type="button"
                  onClick={() => handleCreateDraftOrApproval(true)}
                  disabled={!to || !subject || !message || savingDraft}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <FilePlus2 className="h-3.5 w-3.5" />
                  Save Gmail Draft
                </button>

                <button
                  type="button"
                  onClick={() => handleCreateDraftOrApproval(false)}
                  disabled={!to || !subject || !message || savingDraft}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-xs font-medium text-white hover:bg-brand-700 disabled:opacity-50"
                >
                  {savingDraft ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Send className="h-3.5 w-3.5" />
                  )}
                  Send for Approval
                </button>
              </div>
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
                } catch (err) {
                  onError(err.message);
                }
              }}
              onReject={async (id) => {
                try {
                  const res = await api.rejectEmail(id);
                  setApprovalPreview((p) => ({ ...p, status: 'rejected' }));
                  onSuccess(res.message);
                } catch (err) {
                  onError(err.message);
                }
              }}
              onCancel={async (id) => {
                try {
                  const res = await api.cancelEmail(id);
                  setApprovalPreview((p) => ({ ...p, status: 'cancelled' }));
                  onSuccess(res.message);
                } catch (err) {
                  onError(err.message);
                }
              }}
              onEdit={async (payload) => {
                try {
                  const res = await api.editApproval(payload);
                  setApprovalPreview(res.emailPreview);
                  onSuccess('Updated draft. Please review and approve.');
                } catch (err) {
                  onError(err.message);
                }
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}
