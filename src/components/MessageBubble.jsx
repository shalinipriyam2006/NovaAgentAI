import React from 'react';
import { Bot, User, Wrench } from 'lucide-react';
import { EmailPreviewCard } from './EmailPreviewCard.jsx';

export function MessageBubble({
  message,
  onApproveEmail,
  onRejectEmail,
  onCancelEmail,
  onEditEmail,
}) {
  const isUser = message.role === 'user';

  return (
    <div
      className={`animate-message-in flex gap-3 ${
        isUser ? 'justify-end' : 'justify-start'
      }`}
    >
      {!isUser && (
        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm">
          <Bot className="h-4 w-4" />
        </div>
      )}

      <div className={`max-w-2xl ${isUser ? 'order-first' : 'w-full'}`}>
        <div
          className={`rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm ${
            isUser
              ? 'bg-brand-600 text-white'
              : 'border border-slate-200 bg-white text-slate-800 dark:border-slate-800 dark:bg-deepslate dark:text-slate-100'
          }`}
        >
          <div className="whitespace-pre-wrap break-words">{message.content}</div>

          {!isUser && Array.isArray(message.toolTrace) && message.toolTrace.length > 0 && (
            <div className="mt-2.5 flex flex-wrap gap-1.5 border-t border-slate-100 pt-2 dark:border-slate-800">
              {message.toolTrace.map((t, idx) => (
                <span
                  key={`${t.tool}-${idx}`}
                  title={t.summary}
                  className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-midnight dark:text-silver"
                >
                  <Wrench className="h-2.5 w-2.5 text-brand-500" />
                  {t.tool}
                </span>
              ))}
            </div>
          )}
        </div>

        {!isUser && message.emailPreview && (
          <EmailPreviewCard
            preview={message.emailPreview}
            onApprove={onApproveEmail}
            onReject={onRejectEmail}
            onCancel={onCancelEmail}
            onEdit={onEditEmail}
          />
        )}
      </div>

      {isUser && (
        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
          <User className="h-4 w-4" />
        </div>
      )}
    </div>
  );
}
