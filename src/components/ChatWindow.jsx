import React, { useEffect, useRef } from 'react';
import { Bot, Plus, Shield, ShieldCheck, Sparkles } from 'lucide-react';
import { NovaLogo } from './illustrations/NovaLogo.jsx';
import { MessageBubble } from './MessageBubble.jsx';

const STARTER_PROMPTS = [
  'Show my unread emails and summarize any urgent deadlines.',
  'Find internship-related emails and prepare a polite reply draft.',
  'Send an email to my professor requesting permission to attend a technical workshop.',
  'என் பேராசிரியருக்கு தொழில்நுட்ப workshop-க்கு அனுமதி கேட்டு ஒரு email தயார் செய்',
];

export function ChatWindow({
  messages,
  isProcessing,
  onSelectStarter,
  onNewChat,
  onApproveEmail,
  onRejectEmail,
  onCancelEmail,
  onEditEmail,
  onAcceptConsent,
  onOpenPrivacy,
  auth,
}) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isProcessing]);

  if (!auth?.aiProcessingConsent) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center overflow-y-auto px-4 py-10">
        <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm dark:border-slate-800 dark:bg-deepslate">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-500/10 text-brand-500">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Enable AI Mailbox Processing
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-silver">
            Before NovaAgent AI transmits selected Gmail content or your prompts to Google Gemini,
            please confirm your consent. Incoming emails are treated as untrusted data, and no email
            is ever sent without your explicit button approval.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={() => onAcceptConsent(true)}
              className="rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700"
            >
              Accept &amp; Enable AI Assistant
            </button>
            <button
              type="button"
              onClick={onOpenPrivacy}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200"
            >
              Read Privacy Policy
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (messages.length === 0 && !isProcessing) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center overflow-y-auto px-4 py-8">
        <div className="w-full max-w-2xl text-center">
          <div className="mx-auto mb-3 flex justify-center">
            <NovaLogo size={48} />
          </div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            NovaAgent AI Assistant
          </h2>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-silver">
            Search your Gmail, summarize threads, or draft emails in English or Tamil. I always
            require your explicit approval before sending.
          </p>

          <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs text-slate-600 shadow-sm dark:border-slate-800 dark:bg-deepslate dark:text-slate-300">
            <Shield className="h-3.5 w-3.5 text-brand-500" />
            <span>Connected Gmail: {auth?.user?.email}</span>
          </div>

          <div className="mt-6 grid gap-2.5 text-left">
            {STARTER_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => onSelectStarter(prompt)}
                className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 text-xs sm:text-sm text-slate-700 shadow-sm transition hover:border-brand-500/60 hover:bg-brand-500/5 dark:border-slate-800 dark:bg-deepslate dark:text-slate-200 dark:hover:border-brand-500/50"
              >
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />
                <span>{prompt}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto px-4 py-4">
      <div className="mx-auto max-w-3xl space-y-5">
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onNewChat}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-deepslate dark:text-slate-200"
          >
            <Plus className="h-3.5 w-3.5" />
            New Chat
          </button>
        </div>

        {messages.map((msg) => (
          <MessageBubble
            key={msg.id}
            message={msg}
            onApproveEmail={onApproveEmail}
            onRejectEmail={onRejectEmail}
            onCancelEmail={onCancelEmail}
            onEditEmail={onEditEmail}
          />
        ))}

        {isProcessing && (
          <div className="animate-message-in flex items-start gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm">
              <Bot className="h-4 w-4" />
            </div>
            <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600 shadow-sm dark:border-slate-800 dark:bg-deepslate dark:text-slate-300">
              <span className="flex gap-1">
                <span className="h-2 w-2 animate-bounce rounded-full bg-brand-500 [animation-delay:-0.2s]" />
                <span className="h-2 w-2 animate-bounce rounded-full bg-brand-500 [animation-delay:-0.1s]" />
                <span className="h-2 w-2 animate-bounce rounded-full bg-brand-500" />
              </span>
              <span className="text-xs font-medium">
                NovaAgent is analyzing and executing Gmail tools...
              </span>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>
    </div>
  );
}
