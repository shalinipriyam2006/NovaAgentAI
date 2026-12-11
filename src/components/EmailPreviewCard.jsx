import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  Clock,
  CornerUpLeft,
  Edit3,
  FileText,
  Loader2,
  Save,
  Send,
  X,
  XCircle,
} from 'lucide-react';
import { DeliveryAnimation } from './illustrations/DeliveryAnimation.jsx';

function getStatusMeta(status, mode) {
  switch (status) {
    case 'pending':
      return {
        label: 'Awaiting Approval',
        classes:
          'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-900/60',
        icon: Clock,
      };
    case 'sending':
      return {
        label: 'Sending...',
        classes:
          'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-900/60',
        icon: Loader2,
      };
    case 'approved_sent':
      return {
        label: mode === 'demo' ? 'Simulated Delivery (Demo)' : 'Sent via Gmail',
        classes:
          'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-900/60',
        icon: CheckCircle2,
      };
    case 'rejected':
      return {
        label: 'Rejected — Not Sent',
        classes:
          'bg-slate-200 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
        icon: XCircle,
      };
    case 'cancelled':
      return {
        label: 'Cancelled — Not Sent',
        classes:
          'bg-slate-200 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
        icon: Ban,
      };
    case 'expired':
      return {
        label: 'Approval Expired',
        classes:
          'bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-900/60',
        icon: AlertTriangle,
      };
    case 'superseded':
      return {
        label: 'Replaced by Edit',
        classes:
          'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800/70 dark:text-slate-400 dark:border-slate-700',
        icon: Ban,
      };
    case 'failed':
      return {
        label: 'Delivery Failed',
        classes:
          'bg-red-100 text-red-800 border-red-200 dark:bg-red-950/60 dark:text-red-300 dark:border-red-900/60',
        icon: AlertTriangle,
      };
    default:
      return {
        label: status || 'Prepared',
        classes:
          'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
        icon: FileText,
      };
  }
}

export function EmailPreviewCard({
  preview,
  onApprove,
  onReject,
  onCancel,
  onEdit,
}) {
  const [busyAction, setBusyAction] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [draftTo, setDraftTo] = useState(preview?.to || '');
  const [draftCc, setDraftCc] = useState((preview?.cc || []).join(', '));
  const [draftBcc, setDraftBcc] = useState((preview?.bcc || []).join(', '));
  const [draftSubject, setDraftSubject] = useState(preview?.subject || '');
  const [draftMessage, setDraftMessage] = useState(preview?.message || '');

  if (!preview) return null;

  const isPending = preview.status === 'pending';
  const statusMeta = getStatusMeta(preview.status, preview.mode);
  const StatusIcon = statusMeta.icon;

  const openEditor = () => {
    setDraftTo(preview.to || '');
    setDraftCc((preview.cc || []).join(', '));
    setDraftBcc((preview.bcc || []).join(', '));
    setDraftSubject(preview.subject || '');
    setDraftMessage(preview.message || '');
    setIsEditing(true);
  };

  const handleAction = async (actionName, fn) => {
    if (busyAction || !isPending || !fn) return;
    setBusyAction(actionName);
    try {
      await fn(preview.approvalId);
    } finally {
      setBusyAction(null);
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!onEdit || busyAction) return;
    setBusyAction('edit');
    try {
      await onEdit({
        approvalId: preview.approvalId,
        to: draftTo,
        cc: draftCc,
        bcc: draftBcc,
        subject: draftSubject,
        message: draftMessage,
      });
      setIsEditing(false);
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="mt-3 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700/80 dark:bg-deepslate"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/90 px-4 py-2.5 dark:border-slate-800 dark:bg-midnight/60">
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-100">
          <FileText className="h-4 w-4 text-brand-500" />
          <span>Human-in-the-Loop Approval</span>
          {preview.isReply && (
            <span className="inline-flex items-center gap-1 rounded-md bg-accent-500/15 px-1.5 py-0.5 text-[10px] font-medium text-accent-600 dark:text-accent-400">
              <CornerUpLeft className="h-2.5 w-2.5" />
              Threaded Reply
            </span>
          )}
          {preview.gmailDraftId && (
            <span className="rounded-md bg-emerald-100 px-1.5 py-0.5 text-[10px] font-medium text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
              Gmail Draft Saved
            </span>
          )}
          {preview.mode === 'demo' && (
            <span className="rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
              Demo Mode
            </span>
          )}
        </div>

        {preview.status === 'approved_sent' ? (
          <DeliveryAnimation
            label={preview.mode === 'demo' ? 'Simulated Delivery (Demo)' : 'Sent via Gmail'}
          />
        ) : (
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${statusMeta.classes}`}
          >
            <StatusIcon
              className={`h-3 w-3 ${preview.status === 'sending' ? 'animate-spin' : ''}`}
            />
            {statusMeta.label}
          </span>
        )}
      </div>

      {isEditing ? (
        <form onSubmit={handleSaveEdit} className="space-y-3 p-4 text-sm">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-silver">
              To
            </label>
            <input
              type="email"
              required
              value={draftTo}
              onChange={(e) => setDraftTo(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-brand-500 focus:outline-none dark:border-slate-700 dark:bg-midnight dark:text-white"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-silver">
                CC (optional)
              </label>
              <input
                type="text"
                value={draftCc}
                onChange={(e) => setDraftCc(e.target.value)}
                placeholder="email1@domain.com, email2@domain.com"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-brand-500 focus:outline-none dark:border-slate-700 dark:bg-midnight dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-silver">
                BCC (optional)
              </label>
              <input
                type="text"
                value={draftBcc}
                onChange={(e) => setDraftBcc(e.target.value)}
                placeholder="email@domain.com"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-brand-500 focus:outline-none dark:border-slate-700 dark:bg-midnight dark:text-white"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-silver">
              Subject
            </label>
            <input
              type="text"
              required
              value={draftSubject}
              onChange={(e) => setDraftSubject(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-brand-500 focus:outline-none dark:border-slate-700 dark:bg-midnight dark:text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-silver">
              Message
            </label>
            <textarea
              rows={6}
              required
              value={draftMessage}
              onChange={(e) => setDraftMessage(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-900 focus:border-brand-500 focus:outline-none dark:border-slate-700 dark:bg-midnight dark:text-white"
            />
          </div>
          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <X className="h-3.5 w-3.5" />
              Cancel Edit
            </button>
            <button
              type="submit"
              disabled={busyAction === 'edit'}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-brand-700 disabled:opacity-50"
            >
              {busyAction === 'edit' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              Save &amp; Require New Approval
            </button>
          </div>
        </form>
      ) : (
        <div className="space-y-3 p-4 text-sm">
          <div className="grid grid-cols-[72px_1fr] items-baseline gap-2 border-b border-slate-100 pb-2 dark:border-slate-800">
            <span className="text-xs font-medium text-slate-500 dark:text-silver">To</span>
            <span className="break-all font-medium text-slate-900 dark:text-white">
              {preview.to}
            </span>
          </div>

          {preview.cc?.length > 0 && (
            <div className="grid grid-cols-[72px_1fr] items-baseline gap-2 border-b border-slate-100 pb-2 dark:border-slate-800">
              <span className="text-xs font-medium text-slate-500 dark:text-silver">CC</span>
              <span className="break-all text-xs text-slate-700 dark:text-slate-300">
                {preview.cc.join(', ')}
              </span>
            </div>
          )}

          {preview.bcc?.length > 0 && (
            <div className="grid grid-cols-[72px_1fr] items-baseline gap-2 border-b border-slate-100 pb-2 dark:border-slate-800">
              <span className="text-xs font-medium text-slate-500 dark:text-silver">BCC</span>
              <span className="break-all text-xs text-slate-700 dark:text-slate-300">
                {preview.bcc.join(', ')}
              </span>
            </div>
          )}

          <div className="grid grid-cols-[72px_1fr] items-baseline gap-2 border-b border-slate-100 pb-2 dark:border-slate-800">
            <span className="text-xs font-medium text-slate-500 dark:text-silver">Subject</span>
            <span className="font-medium text-slate-900 dark:text-white">
              {preview.subject}
            </span>
          </div>

          <div>
            <div className="mb-1.5 text-xs font-medium text-slate-500 dark:text-silver">
              Message
            </div>
            <div className="whitespace-pre-wrap rounded-xl border border-slate-200/70 bg-slate-50 p-3.5 text-[13.5px] leading-relaxed text-slate-800 dark:border-slate-800 dark:bg-midnight/80 dark:text-slate-200">
              {preview.message}
            </div>
          </div>
        </div>
      )}

      {isPending && !isEditing && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50/70 px-4 py-3 dark:border-slate-800 dark:bg-midnight/40">
          <p className="text-xs text-slate-500 dark:text-silver">
            {preview.mode === 'demo'
              ? 'Demo Mode simulates delivery without touching any real Gmail account.'
              : 'Exact content above is cryptographically locked until you approve.'}
          </p>

          <div className="flex flex-wrap items-center gap-2">
            {onEdit && (
              <button
                type="button"
                onClick={openEditor}
                disabled={Boolean(busyAction)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-deepslate dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Edit3 className="h-3.5 w-3.5" />
                Edit
              </button>
            )}

            {onCancel && (
              <button
                type="button"
                onClick={() => handleAction('cancel', onCancel)}
                disabled={Boolean(busyAction)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-deepslate dark:text-silver dark:hover:bg-slate-800"
              >
                {busyAction === 'cancel' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Ban className="h-3.5 w-3.5" />
                )}
                Cancel
              </button>
            )}

            <button
              type="button"
              onClick={() => handleAction('reject', onReject)}
              disabled={Boolean(busyAction)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 transition hover:bg-red-100 disabled:opacity-50 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300 dark:hover:bg-red-950/70"
            >
              {busyAction === 'reject' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <XCircle className="h-3.5 w-3.5" />
              )}
              Reject
            </button>

            <button
              type="button"
              onClick={() => handleAction('approve', onApprove)}
              disabled={Boolean(busyAction)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-1.5 text-xs font-medium text-white shadow-sm transition hover:bg-brand-700 disabled:opacity-50"
            >
              {busyAction === 'approve' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
              {preview.mode === 'demo' ? 'Approve and Simulate Send' : 'Approve and Send'}
            </button>
          </div>
        </div>
      )}
    </motion.div>
  );
}
