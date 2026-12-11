import React from 'react';
import { MessageSquare, Plus, Trash2 } from 'lucide-react';

export function ConversationsView({
  conversations,
  activeConversationId,
  onSelectConversation,
  onNewChat,
  onDeleteConversation,
}) {
  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto max-w-3xl space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Conversation History
            </h2>
            <p className="text-xs text-slate-500 dark:text-silver">
              Isolated per account with 10-message sliding context memory.
            </p>
          </div>
          <button
            type="button"
            onClick={onNewChat}
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-brand-700"
          >
            <Plus className="h-3.5 w-3.5" />
            New Chat
          </button>
        </div>

        <div className="space-y-2">
          {conversations.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-deepslate dark:text-silver">
              No saved conversations yet. Start chatting in AI Assistant!
            </div>
          ) : (
            conversations.map((conv) => (
              <div
                key={conv.id}
                className={`flex items-center justify-between rounded-2xl border p-3.5 transition ${
                  conv.id === activeConversationId
                    ? 'border-brand-500 bg-brand-500/10'
                    : 'border-slate-200 bg-white hover:border-brand-500/40 dark:border-slate-800 dark:bg-deepslate'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectConversation(conv.id)}
                  className="flex min-w-0 flex-1 items-center gap-3 text-left"
                >
                  <MessageSquare className="h-4 w-4 shrink-0 text-brand-500" />
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-slate-900 dark:text-white">
                      {conv.title || 'New Conversation'}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-silver">
                      Updated {conv.lastMessageAt ? new Date(conv.lastMessageAt).toLocaleString() : ''}
                    </div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteConversation(conv.id)}
                  className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/50 dark:hover:text-red-400"
                  aria-label={`Delete ${conv.title}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
