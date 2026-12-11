import React, { useCallback, useEffect, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import { api } from './api/client.js';
import { ChatWindow } from './components/ChatWindow.jsx';
import { Composer } from './components/Composer.jsx';
import { InfoModal } from './components/InfoModal.jsx';
import { LandingPage } from './components/landing/LandingPage.jsx';
import { ActivityView } from './components/workspace/ActivityView.jsx';
import { ConversationsView } from './components/workspace/ConversationsView.jsx';
import { DraftsAndComposerView } from './components/workspace/DraftsAndComposerView.jsx';
import { MailboxView } from './components/workspace/MailboxView.jsx';
import { OverviewView } from './components/workspace/OverviewView.jsx';
import { SettingsView } from './components/workspace/SettingsView.jsx';
import { SmartRepliesView } from './components/workspace/SmartRepliesView.jsx';
import { WorkspaceSidebar } from './components/workspace/WorkspaceSidebar.jsx';
import { WorkspaceTopBar } from './components/workspace/WorkspaceTopBar.jsx';
import { useTheme } from './hooks/useTheme.js';

export default function App() {
  const { themeMode, setThemeMode } = useTheme();
  const [view, setView] = useState(() =>
    typeof window !== 'undefined' && window.location.pathname.startsWith('/app')
      ? 'workspace'
      : 'landing'
  );
  const [activeTab, setActiveTab] = useState('overview');

  const [auth, setAuth] = useState(null);
  const [unreadCount, setUnreadCount] = useState(null);
  const [conversations, setConversations] = useState([]);
  const [activeConversationId, setActiveConversationId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  const [globalSearch, setGlobalSearch] = useState('');
  const [inboxQuery, setInboxQuery] = useState('');
  const [replyEmailTarget, setReplyEmailTarget] = useState(null);

  const [errorBanner, setErrorBanner] = useState('');
  const [successBanner, setSuccessBanner] = useState('');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);

  const loadBootstrap = useCallback(async () => {
    try {
      const [meData, convData] = await Promise.all([
        api.getAuthMe(),
        api.listConversations(),
      ]);
      setAuth(meData);
      setConversations(convData.conversations || []);
      if (meData.authenticated && !meData.scopeValid) {
        setView('workspace');
        setActiveTab('settings');
      }
      api
        .getEmailStats()
        .then((s) => setUnreadCount(s?.stats?.unreadCount ?? null))
        .catch(() => {});
    } catch (err) {
      setErrorBanner(err.message || 'Unable to reach NovaAgent backend.');
    }
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const authError = params.get('authError');
    const connected = params.get('connected');
    if (authError) {
      setErrorBanner(authError);
      setView('workspace');
    } else if (connected === '1') {
      setSuccessBanner('Google account connected. Authenticated Live Mode is active.');
      setView('workspace');
      setActiveTab('overview');
    }
    if (authError || connected) {
      window.history.replaceState({}, document.title, window.location.pathname);
    }
    loadBootstrap();
  }, [loadBootstrap]);

  const enterWorkspace = (targetTab = 'overview') => {
    setActiveTab(targetTab);
    setView('workspace');
  };

  const handleSelectConversation = async (id) => {
    setErrorBanner('');
    try {
      const data = await api.getConversation(id);
      setActiveConversationId(id);
      setMessages(data.messages || []);
      setActiveTab('assistant');
    } catch (err) {
      setErrorBanner(err.message || 'Failed to load conversation.');
    }
  };

  const handleNewChat = () => {
    setActiveConversationId(null);
    setMessages([]);
    setErrorBanner('');
    setActiveTab('assistant');
  };

  const handleDeleteConversation = async (id) => {
    try {
      await api.deleteConversation(id);
      setConversations((prev) => prev.filter((c) => c.id !== id));
      if (activeConversationId === id) {
        setActiveConversationId(null);
        setMessages([]);
      }
    } catch (err) {
      setErrorBanner(err.message || 'Could not delete conversation.');
    }
  };

  const handleSendChat = async (overrideText) => {
    const text = (typeof overrideText === 'string' ? overrideText : chatInput).trim();
    if (!text || isProcessing) return;

    setErrorBanner('');
    setSuccessBanner('');
    if (typeof overrideText !== 'string') {
      setChatInput('');
    }

    const tempId = `temp-${Date.now()}`;
    setMessages((prev) => [
      ...prev,
      { id: tempId, role: 'user', content: text, createdAt: new Date().toISOString() },
    ]);
    setIsProcessing(true);

    try {
      const res = await api.sendChat({
        message: text,
        conversationId: activeConversationId,
      });

      setActiveConversationId(res.conversation.id);
      setMessages((prev) => [
        ...prev.filter((m) => m.id !== tempId),
        res.userMessage,
        res.assistantMessage,
      ]);
      setConversations((prev) => [
        res.conversation,
        ...prev.filter((c) => c.id !== res.conversation.id),
      ]);
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m.id !== tempId));
      if (typeof overrideText !== 'string') setChatInput(text);
      setErrorBanner(err.message || 'Failed to get response from NovaAgent AI.');
    } finally {
      setIsProcessing(false);
    }
  };

  const refreshActiveConversation = async (convId) => {
    if (!convId) return;
    const data = await api.getConversation(convId);
    setMessages(data.messages || []);
  };

  const handleApproveEmail = async (approvalId) => {
    setErrorBanner('');
    try {
      const res = await api.approveEmail(approvalId);
      setSuccessBanner(res.message);
      await refreshActiveConversation(activeConversationId);
    } catch (err) {
      setErrorBanner(err.message || 'Failed to approve and send email.');
      await refreshActiveConversation(activeConversationId).catch(() => {});
    }
  };

  const handleRejectEmail = async (approvalId) => {
    setErrorBanner('');
    try {
      const res = await api.rejectEmail(approvalId);
      setSuccessBanner(res.message);
      await refreshActiveConversation(activeConversationId);
    } catch (err) {
      setErrorBanner(err.message || 'Failed to reject email.');
      await refreshActiveConversation(activeConversationId).catch(() => {});
    }
  };

  const handleCancelEmail = async (approvalId) => {
    setErrorBanner('');
    try {
      const res = await api.cancelEmail(approvalId);
      setSuccessBanner(res.message);
      await refreshActiveConversation(activeConversationId);
    } catch (err) {
      setErrorBanner(err.message || 'Failed to cancel email.');
      await refreshActiveConversation(activeConversationId).catch(() => {});
    }
  };

  const handleEditEmail = async (payload) => {
    setErrorBanner('');
    try {
      await api.editApproval(payload);
      setSuccessBanner('Draft updated. Fresh approval is required before sending.');
      await refreshActiveConversation(activeConversationId);
    } catch (err) {
      setErrorBanner(err.message || 'Failed to update draft.');
    }
  };

  const handleLogout = async () => {
    try {
      await api.logout();
      setActiveConversationId(null);
      setMessages([]);
      setSuccessBanner('Disconnected Google account. Switched to Public Demo Mode.');
      await loadBootstrap();
    } catch (err) {
      setErrorBanner(err.message || 'Failed to disconnect Google account.');
    }
  };

  const handleGlobalSearchSubmit = (q) => {
    setInboxQuery(q.trim());
    setActiveTab('inbox');
  };

  return (
    <MotionConfig reducedMotion="user">
      {view === 'landing' ? (
        <>
          <LandingPage
            auth={auth}
            themeMode={themeMode}
            onChangeThemeMode={setThemeMode}
            onEnterWorkspace={enterWorkspace}
            onOpenSetupInfo={() => setInfoOpen(true)}
          />
          <InfoModal isOpen={infoOpen} onClose={() => setInfoOpen(false)} auth={auth} />
        </>
      ) : (
        <div className="flex h-full bg-ice text-slate-900 dark:bg-midnight dark:text-ice">
          <WorkspaceSidebar
            activeTab={activeTab}
            onSelectTab={setActiveTab}
            collapsed={sidebarCollapsed}
            onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
            mobileOpen={mobileMenuOpen}
            onCloseMobile={() => setMobileMenuOpen(false)}
            auth={auth}
            unreadCount={unreadCount}
            onBackToLanding={() => setView('landing')}
          />

          <div className="flex min-w-0 flex-1 flex-col">
            <WorkspaceTopBar
              auth={auth}
              searchQuery={globalSearch}
              onSearchChange={setGlobalSearch}
              onSearchSubmit={handleGlobalSearchSubmit}
              onOpenMobileMenu={() => setMobileMenuOpen(true)}
              themeMode={themeMode}
              onChangeThemeMode={setThemeMode}
              onLogout={handleLogout}
              onSelectTab={setActiveTab}
              onOpenInfo={() => setInfoOpen(true)}
            />

            {(errorBanner || successBanner) && (
              <div className="border-b border-slate-200 px-4 py-2 dark:border-slate-800">
                <div
                  className={`mx-auto flex max-w-5xl items-center justify-between gap-3 rounded-xl px-3.5 py-2 text-xs font-medium ${
                    errorBanner
                      ? 'bg-red-50 text-red-800 dark:bg-red-950/60 dark:text-red-300'
                      : 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {errorBanner ? (
                      <AlertCircle className="h-4 w-4 shrink-0" />
                    ) : (
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                    )}
                    <span>{errorBanner || successBanner}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setErrorBanner('');
                      setSuccessBanner('');
                    }}
                    className="rounded-md p-1 hover:bg-black/5 dark:hover:bg-white/10"
                    aria-label="Dismiss notification"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}

            {activeTab === 'overview' && (
              <OverviewView
                auth={auth}
                onNavigate={setActiveTab}
                onError={setErrorBanner}
              />
            )}

            {activeTab === 'assistant' && (
              <>
                <ChatWindow
                  messages={messages}
                  isProcessing={isProcessing}
                  onSelectStarter={(prompt) => handleSendChat(prompt)}
                  onNewChat={handleNewChat}
                  onApproveEmail={handleApproveEmail}
                  onRejectEmail={handleRejectEmail}
                  onCancelEmail={handleCancelEmail}
                  onEditEmail={handleEditEmail}
                  auth={auth}
                />
                <Composer
                  value={chatInput}
                  onChange={setChatInput}
                  onSend={() => handleSendChat()}
                  disabled={isProcessing}
                />
              </>
            )}

            {(activeTab === 'inbox' || activeTab === 'unread' || activeTab === 'sent') && (
              <MailboxView
                folder={activeTab}
                auth={auth}
                initialQuery={inboxQuery}
                onOpenSmartReply={(email) => {
                  setReplyEmailTarget(email);
                  setActiveTab('smart-replies');
                }}
                onError={setErrorBanner}
              />
            )}

            {activeTab === 'smart-replies' && (
              <SmartRepliesView
                auth={auth}
                preselectedEmail={replyEmailTarget}
                onError={setErrorBanner}
                onSuccess={setSuccessBanner}
              />
            )}

            {activeTab === 'drafts' && (
              <DraftsAndComposerView
                auth={auth}
                onError={setErrorBanner}
                onSuccess={setSuccessBanner}
              />
            )}

            {activeTab === 'activity' && (
              <ActivityView
                auth={auth}
                onError={setErrorBanner}
                onSuccess={setSuccessBanner}
              />
            )}

            {activeTab === 'history' && (
              <ConversationsView
                conversations={conversations}
                activeConversationId={activeConversationId}
                onSelectConversation={handleSelectConversation}
                onNewChat={handleNewChat}
                onDeleteConversation={handleDeleteConversation}
              />
            )}

            {activeTab === 'settings' && (
              <SettingsView
                auth={auth}
                themeMode={themeMode}
                onChangeThemeMode={setThemeMode}
                onLogout={handleLogout}
                onSuccess={setSuccessBanner}
                onError={setErrorBanner}
              />
            )}
          </div>

          <InfoModal isOpen={infoOpen} onClose={() => setInfoOpen(false)} auth={auth} />
        </div>
      )}
    </MotionConfig>
  );
}
