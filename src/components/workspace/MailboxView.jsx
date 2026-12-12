import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckSquare,
  Clock,
  CornerUpLeft,
  Loader2,
  Mail,
  RefreshCw,
  Search,
  Sparkles,
} from 'lucide-react';
import { api } from '../../api/client.js';
import { sanitizeEmailHtml } from '../../utils/sanitizeHtml.js';
import { EmptyStateIllustration } from '../illustrations/EmptyStateIllustration.jsx';

const QUICK_SEARCHES = [
  { label: 'Latest', query: 'in:inbox' },
  { label: 'Unread', query: 'is:unread' },
  { label: 'Important', query: 'is:important' },
  { label: 'Today', query: 'newer_than:1d' },
];

export function MailboxView({
  folder = 'inbox',
  auth,
  initialQuery = '',
  onOpenSmartReply,
  onOpenPrivacy,
  onError,
}) {
  const [messages, setMessages] = useState([]);
  const [nextPageToken, setNextPageToken] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [queryInput, setQueryInput] = useState(initialQuery);
  const [nlMode, setNlMode] = useState(true);
  const [appliedQuery, setAppliedQuery] = useState('');

  const [selectedId, setSelectedId] = useState(null);
  const [emailDetail, setEmailDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [summary, setSummary] = useState(null);
  const [summarizing, setSummarizing] = useState(false);

  const loadFolder = async ({ q = queryInput, nl = nlMode, pageToken = null, append = false } = {}) => {
    if (append) setLoadingMore(true);
    else setLoading(true);
    setLoadError('');

    try {
      const res = await api.listEmails({
        folder,
        q,
        nl: Boolean(q && nl),
        limit: 15,
        pageToken,
      });
      setMessages((prev) => (append ? [...prev, ...(res.messages || [])] : res.messages || []));
      setNextPageToken(res.nextPageToken || null);
      setAppliedQuery(res.appliedQuery || '');
    } catch (err) {
      const msg = err.message || 'Failed to load Gmail messages.';
      setLoadError(msg);
      onError(msg);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    setSelectedId(null);
    setEmailDetail(null);
    setSummary(null);
    const q = folder === 'inbox' ? initialQuery : '';
    setQueryInput(q);
    loadFolder({ q, nl: Boolean(q) });
  }, [folder, initialQuery, auth?.user?.id]);

  const handleOpenEmail = async (msg) => {
    setSelectedId(msg.id);
    setSummary(null);
    setDetailLoading(true);
    try {
      const res = await api.getEmailDetail(msg.id);
      setEmailDetail(res.email);
    } catch (err) {
      onError(err.message || 'Unable to load full email.');
    } finally {
      setDetailLoading(false);
    }
  };

  const handleSummarize = async () => {
    if (!emailDetail?.id || summarizing) return;
    if (!auth?.aiProcessingConsent) {
      onOpenPrivacy();
      return;
    }
    setSummarizing(true);
    try {
      const res = await api.summarizeEmail(emailDetail.id);
      setSummary(res.summary);
    } catch (err) {
      if (err.code === 'AI_CONSENT_REQUIRED') onOpenPrivacy();
      onError(err.message || 'Failed to summarize email.');
    } finally {
      setSummarizing(false);
    }
  };

  const title =
    folder === 'unread' ? 'Unread Emails' : folder === 'sent' ? 'Sent Emails' : 'Inbox';

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="border-b border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-deepslate/60">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">{title}</h2>
            <p className="text-[11px] text-slate-500 dark:text-silver">
              {auth?.user?.email}
              {appliedQuery ? ` · Query: ${appliedQuery}` : ''}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {folder !== 'sent' && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  loadFolder({ q: queryInput, nl: nlMode });
                }}
                className="flex items-center gap-1.5"
              >
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="search"
                    value={queryInput}
                    onChange={(e) => setQueryInput(e.target.value)}
                    placeholder="e.g. Find internship emails..."
                    className="w-48 rounded-xl border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-2.5 text-xs text-slate-900 focus:border-brand-500 focus:outline-none dark:border-slate-700 dark:bg-midnight dark:text-white sm:w-64"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setNlMode((v) => !v)}
                  title="Toggle Natural Language AI search conversion"
                  className={`rounded-xl border px-2.5 py-1.5 text-[11px] font-medium transition ${
                    nlMode
                      ? 'border-brand-500/40 bg-brand-500/10 text-brand-600 dark:text-brand-300'
                      : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-silver'
                  }`}
                >
                  AI Search
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-brand-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-brand-700"
                >
                  Search
                </button>
              </form>
            )}
            <button
              type="button"
              onClick={() => loadFolder({ q: queryInput, nl: nlMode })}
              aria-label="Refresh emails"
              className="rounded-xl border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-silver dark:hover:bg-slate-800"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {folder === 'inbox' && (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {QUICK_SEARCHES.map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={() => {
                  setQueryInput(chip.query);
                  loadFolder({ q: chip.query, nl: false });
                }}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-midnight dark:text-silver dark:hover:text-white"
              >
                {chip.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="grid min-h-0 flex-1 lg:grid-cols-[360px_1fr]">
        <div className="overflow-y-auto border-b border-slate-200 dark:border-slate-800 lg:border-b-0 lg:border-r">
          {loading ? (
            <div className="space-y-2 p-3">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-20 animate-pulse rounded-xl bg-slate-200/70 dark:bg-slate-800/60"
                />
              ))}
            </div>
          ) : loadError ? (
            <div className="m-3 rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-800 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
              <div className="flex items-center gap-2 font-semibold">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>Unable to load Gmail folder</span>
              </div>
              <p className="mt-1">{loadError}</p>
              <button
                type="button"
                onClick={() => loadFolder({ q: queryInput, nl: nlMode })}
                className="mt-3 rounded-lg bg-red-600 px-3 py-1 text-white hover:bg-red-700"
              >
                Retry
              </button>
            </div>
          ) : messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-8 text-center">
              <EmptyStateIllustration className="h-28 w-36" />
              <p className="mt-3 text-sm font-medium text-slate-700 dark:text-slate-200">
                No emails found
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-silver">
                Try adjusting your search query or refresh the folder.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {messages.map((msg) => {
                const active = msg.id === selectedId;
                return (
                  <button
                    key={msg.id}
                    type="button"
                    onClick={() => handleOpenEmail(msg)}
                    className={`w-full px-4 py-3 text-left transition ${
                      active
                        ? 'bg-brand-500/10 dark:bg-brand-500/15'
                        : 'hover:bg-slate-50 dark:hover:bg-deepslate/70'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`truncate text-xs ${
                          msg.isUnread
                            ? 'font-bold text-slate-900 dark:text-white'
                            : 'font-medium text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        {folder === 'sent' ? `To: ${msg.to}` : msg.from}
                      </span>
                      <span className="shrink-0 text-[10px] text-slate-400">
                        {msg.date ? new Date(msg.date).toLocaleDateString() : ''}
                      </span>
                    </div>
                    <div className="mt-0.5 flex items-center gap-1.5">
                      {msg.isUnread && (
                        <span className="h-2 w-2 shrink-0 rounded-full bg-brand-500" />
                      )}
                      <span className="truncate text-xs font-semibold text-slate-800 dark:text-slate-100">
                        {msg.subject}
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-[11px] text-slate-500 dark:text-silver">
                      {msg.snippet}
                    </p>
                  </button>
                );
              })}

              {nextPageToken && (
                <div className="p-3 text-center">
                  <button
                    type="button"
                    onClick={() =>
                      loadFolder({
                        q: queryInput,
                        nl: nlMode,
                        pageToken: nextPageToken,
                        append: true,
                      })
                    }
                    disabled={loadingMore}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200"
                  >
                    {loadingMore && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    Load More
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="overflow-y-auto bg-slate-50/50 p-4 dark:bg-midnight/60 sm:p-6">
          {detailLoading ? (
            <div className="space-y-3">
              <div className="h-7 w-2/3 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800" />
              <div className="h-4 w-1/2 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800" />
              <div className="h-48 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
            </div>
          ) : !emailDetail ? (
            <div className="flex h-full flex-col items-center justify-center py-12 text-center">
              <Mail className="h-10 w-10 text-slate-300 dark:text-slate-700" />
              <p className="mt-3 text-sm font-medium text-slate-600 dark:text-silver">
                Select an email to read its full content, summarize key actions, or craft a reply.
              </p>
            </div>
          ) : (
            <div className="mx-auto max-w-3xl space-y-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-deepslate">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
                  <div className="min-w-0">
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      {emailDetail.subject}
                    </h3>
                    <div className="mt-1 text-xs text-slate-600 dark:text-silver">
                      <span className="font-medium text-slate-800 dark:text-slate-200">From:</span>{' '}
                      {emailDetail.from}
                    </div>
                    {emailDetail.to && (
                      <div className="text-xs text-slate-500 dark:text-silver">
                        <span className="font-medium">To:</span> {emailDetail.to}
                      </div>
                    )}
                    <div className="mt-0.5 text-[11px] text-slate-400">
                      {emailDetail.date ? new Date(emailDetail.date).toLocaleString() : ''}
                    </div>
                  </div>

                  {folder !== 'sent' && (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleSummarize}
                        disabled={summarizing}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-accent-500/40 bg-accent-500/10 px-3 py-1.5 text-xs font-medium text-accent-600 transition hover:bg-accent-500/20 disabled:opacity-50 dark:text-accent-400"
                      >
                        {summarizing ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Sparkles className="h-3.5 w-3.5" />
                        )}
                        {auth?.aiProcessingConsent ? 'Summarize' : 'Enable AI to Summarize'}
                      </button>

                      <button
                        type="button"
                        onClick={() => onOpenSmartReply(emailDetail)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-brand-700"
                      >
                        <CornerUpLeft className="h-3.5 w-3.5" />
                        Smart Reply
                      </button>
                    </div>
                  )}
                </div>

                {summary && (
                  <div className="mt-4 rounded-xl border border-accent-500/30 bg-accent-500/5 p-4 text-xs dark:bg-accent-500/10">
                    <div className="flex items-center gap-1.5 font-semibold text-accent-600 dark:text-accent-400">
                      <Sparkles className="h-3.5 w-3.5" />
                      AI Email Summary (Grounded in Original Content)
                    </div>
                    <p className="mt-2 leading-relaxed text-slate-800 dark:text-slate-200">
                      {summary.summary}
                    </p>
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      {summary.importantPoints?.length > 0 && (
                        <div>
                          <div className="font-semibold text-slate-700 dark:text-slate-200">
                            Important Points
                          </div>
                          <ul className="mt-1 list-disc space-y-1 pl-4 text-slate-600 dark:text-silver">
                            {summary.importantPoints.map((pt, i) => (
                              <li key={i}>{pt}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {summary.requiredActions?.length > 0 && (
                        <div>
                          <div className="flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-200">
                            <CheckSquare className="h-3.5 w-3.5 text-brand-500" />
                            Required Actions
                          </div>
                          <ul className="mt-1 list-disc space-y-1 pl-4 text-slate-600 dark:text-silver">
                            {summary.requiredActions.map((act, i) => (
                              <li key={i}>{act}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {summary.deadlines?.length > 0 && (
                        <div>
                          <div className="flex items-center gap-1 font-semibold text-amber-700 dark:text-amber-300">
                            <Clock className="h-3.5 w-3.5" />
                            Deadlines
                          </div>
                          <ul className="mt-1 list-disc space-y-1 pl-4 text-slate-600 dark:text-silver">
                            {summary.deadlines.map((d, i) => (
                              <li key={i}>{d}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {summary.relevantDates?.length > 0 && (
                        <div>
                          <div className="flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-200">
                            <Calendar className="h-3.5 w-3.5 text-brand-500" />
                            Relevant Dates
                          </div>
                          <ul className="mt-1 list-disc space-y-1 pl-4 text-slate-600 dark:text-silver">
                            {summary.relevantDates.map((dt, i) => (
                              <li key={i}>{dt}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                <div className="mt-4">
                  {emailDetail.htmlBody ? (
                    <div
                      className="prose prose-sm max-w-none break-words text-slate-800 dark:prose-invert dark:text-slate-200"
                      dangerouslySetInnerHTML={{
                        __html: sanitizeEmailHtml(emailDetail.htmlBody),
                      }}
                    />
                  ) : (
                    <div className="whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                      {emailDetail.textBody || emailDetail.snippet}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
