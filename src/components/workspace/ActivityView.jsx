import React, { useEffect, useState } from 'react';
import { Activity, RefreshCw } from 'lucide-react';
import { api } from '../../api/client.js';
import { EmailPreviewCard } from '../EmailPreviewCard.jsx';

export function ActivityView({ auth, onError, onSuccess }) {
  const [logs, setLogs] = useState([]);
  const [pending, setPending] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.getEmailActivity();
      setLogs(res.logs || []);
      setPending(res.pendingApprovals || []);
    } catch (err) {
      onError(err.message || 'Failed to load activity.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [auth?.mode, auth?.authenticated]);

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Email Activity</h2>
            <p className="text-xs text-slate-500 dark:text-silver">
              Audited approvals, drafts, rejections, and delivery status.
            </p>
          </div>
          <button
            type="button"
            onClick={load}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {pending.length > 0 && (
          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
              Pending Approvals ({pending.length})
            </h3>
            {pending.map((item) => (
              <EmailPreviewCard
                key={item.id}
                preview={{ ...item, approvalId: item.id }}
                onApprove={async (id) => {
                  try {
                    const res = await api.approveEmail(id);
                    onSuccess(res.message);
                    load();
                  } catch (err) {
                    onError(err.message);
                    load();
                  }
                }}
                onReject={async (id) => {
                  try {
                    const res = await api.rejectEmail(id);
                    onSuccess(res.message);
                    load();
                  } catch (err) {
                    onError(err.message);
                  }
                }}
                onCancel={async (id) => {
                  try {
                    const res = await api.cancelEmail(id);
                    onSuccess(res.message);
                    load();
                  } catch (err) {
                    onError(err.message);
                  }
                }}
                onEdit={async (payload) => {
                  try {
                    await api.editApproval(payload);
                    onSuccess('Updated approval request.');
                    load();
                  } catch (err) {
                    onError(err.message);
                  }
                }}
              />
            ))}
          </div>
        )}

        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-deepslate">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Execution Audit Log
          </h3>
          {loading ? (
            <div className="mt-3 space-y-2">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-12 animate-pulse rounded-xl bg-slate-200/70 dark:bg-slate-800" />
              ))}
            </div>
          ) : logs.length === 0 ? (
            <p className="mt-3 text-xs text-slate-500 dark:text-silver">
              No execution events recorded yet.
            </p>
          ) : (
            <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
              {logs.map((log) => (
                <div key={log.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs">
                  <div className="min-w-0">
                    <div className="font-medium text-slate-900 dark:text-white">
                      {log.subject}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-silver">
                      To: {log.recipient} · {log.details}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-md bg-brand-500/10 px-2 py-0.5 text-[10px] font-medium text-brand-600 dark:text-brand-300">
                      <Activity className="h-3 w-3" />
                      {log.action.replace(/_/g, ' ')}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {log.createdAt ? new Date(log.createdAt).toLocaleString() : ''}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
