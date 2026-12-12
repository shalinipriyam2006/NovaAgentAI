import React, { useCallback, useEffect, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { AlertCircle, CheckCircle2, RefreshCw, WifiOff, X } from 'lucide-react';
import { api } from './api/client.js';
import { ChatWindow } from './components/ChatWindow.jsx';
import { Composer } from './components/Composer.jsx';
import { InstallAppModal } from './components/InstallAppModal.jsx';
import { PrivacyModal } from './components/PrivacyModal.jsx';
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
import { usePwaInstall } from './hooks/usePwaInstall.js';
import { useTheme } from './hooks/useTheme.js';

export default function App() {
  const { themeMode, setThemeMode } = useTheme();
  const pwa = usePwaInstall();

  const [view, setView] = useState('landing');
  const [activeTab, setActiveTab] = useState('overview');

  const [auth, setAuth] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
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
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [installOpen, setInstallOpen] = useState(false);

  const loadBootstrap = useCallback(async () => {
    setAuthLoading(true);
    try {
      const meData = await api.getAuthMe();
      setAuth(meData);

      if (meData.authenticated) {
        const [convData] = await Promise.all([api.listConversations()]);
        setConversations(convData.conversations || []);
        setView('workspace');
        if (!meData.scopeValid) {
          setActiveTab('settings');
        }
        api
          .getEmailStats()
          .then((s) => setUnreadCount(s?.stats?.unreadCount ?? null))
          .catch(() => {});
      } else {
        setConversations([]);
        setView('landing');
      }
    } catch (err) {
      setErrorBanner(err.message || 'Unable to reach NovaAgent backend.');
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const authError = params.get('authError');
    const connected = params.get('connected');
    if (authError) {
      setErrorBanner(authError);
    } else if (connected === '1') {
      setSuccessBanner('Google account connected successfully.');
      setActiveTab('overview');
    }
    if (authError || connected) {
      window.history.replaceState({}, document.title, window.location.pathname);
    }
    loadBootstrap();
  }, [loadBootstrap]);

  const enterWorkspace = (targetTab = 'overview') => {
    if (!auth?.authenticated) {
      window.location.href = '/api/auth/google';
      return;
    }
    setActiveTab(targetTab);
    setView('workspace');
  };

  const handleUpdateConsent = async (consent) => {
    try {
      const res = await api.updateConsent(consent);
      setAuth((prev) =>
        prev
          ? {
              ...prev,
              aiProcessingConsent: res.aiProcessingConsent,
              user: prev.user
                ? { ...prev.user, aiProcessingConsent: res.aiProcessingConsent }
                : prev.user,
            }
          : prev
      );
      setSuccessBanner(
        res.aiProcessingConsent
          ? 'AI mailbox processing consent enabled.'
          : 'AI mailbox processing disabled. Manual Gmail features remain active.'
      );
    } catch (err) {
      setErrorBanner(err.message || 'Could not update consent.');
    }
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
      if (err.code === 'AI_CONSENT_REQUIRED') setPrivacyOpen(true);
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
      setSuccessBanner('Signed out.');
      await loadBootstrap();
    } catch (err) {
      setErrorBanner(err.message || 'Failed to sign out.');
    }
  };

  const handleDisconnectGmail = async () => {
    try {
      await api.disconnectGmail();
      setActiveConversationId(null);
      setMessages([]);
      setSuccessBanner('Gmail disconnected and OAuth tokens revoked.');
      await loadBootstrap();
    } catch (err) {
      setErrorBanner(err.message || 'Failed to disconnect Gmail.');
    }
  };

  const handleDeleteAccountData = async () => {
    try {
      const res = await api.deleteAccountData();
      setActiveConversationId(null);
      setMessages([]);
      setSuccessBanner(res.message);
      await loadBootstrap();
    } catch (err) {
      setErrorBanner(err.message || 'Failed to delete stored data.');
    }
  };

  const handleGlobalSearchSubmit = (q) => {
    setInboxQuery(q.trim());
    setActiveTab('inbox');
  };

  const globalTopNotices = (
    <>
      {!pwa.isOnline && (
        <div className="border-b border-amber-300 bg-amber-50 px-4 py-2 text-xs font-medium text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/60 dark:text-amber-200">
          <div className="mx-auto flex max-w-5xl items-center gap-2">
            <WifiOff className="h-4 w-4 shrink-0" />
            <span>
              You are offline. Real Gmail and Gemini AI operations require an active internet
              connection.
            </span>
          </div>
        </div>
      )}

      {pwa.hasUpdate && (
        <div className="border-b border-brand-500/30 bg-brand-500/10 px-4 py-2 text-xs font-medium text-brand-800 dark:text-brand-200">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-2">
            <span>A new version of NovaAgent AI is available.</span>
            <button
              type="button"
              onClick={pwa.applyUpdate}
              className="inline-flex items-center gap-1 rounded-lg bg-brand-600 px-3 py-1 text-white hover:bg-brand-700"
            >
              <RefreshCw className="h-3 w-3" />
              Update Now
            </button>
          </div>
        </div>
      )}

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
    </>
  );

  if (authLoading && !auth) {
    return (
      <div className="flex h-full items-center justify-center bg-ice dark:bg-midnight">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
      </div>
    );
  }

  const showWorkspace = view === 'workspace' && auth?.authenticated;

  return (
    <MotionConfig reducedMotion="user">
      {!showWorkspace ? (
        <div className="min-h-full bg-ice dark:bg-midnight">
          {globalTopNotices}
          <LandingPage
            auth={auth}
            pwa={pwa}
            themeMode={themeMode}
            onChangeThemeMode={setThemeMode}
            onEnterWorkspace={enterWorkspace}
            onOpenPrivacy={() => setPrivacyOpen(true)}
            onOpenInstall={() => setInstallOpen(true)}
          />
        </div>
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
            pwa={pwa}
            unreadCount={unreadCount}
            onBackToLanding={() => setView('landing')}
            onOpenInstall={() => setInstallOpen(true)}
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
              onOpenPrivacy={() => setPrivacyOpen(true)}
            />

            {globalTopNotices}

            {activeTab === 'overview' && (
              <OverviewView auth={auth} onNavigate={setActiveTab} onError={setErrorBanner} />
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
                  onAcceptConsent={handleUpdateConsent}
                  onOpenPrivacy={() => setPrivacyOpen(true)}
                  auth={auth}
                />
                {auth?.aiProcessingConsent && (
                  <Composer
                    value={chatInput}
                    onChange={setChatInput}
                    onSend={() => handleSendChat()}
                    disabled={isProcessing}
                  />
                )}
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
                onOpenPrivacy={() => setPrivacyOpen(true)}
                onError={setErrorBanner}
              />
            )}

            {activeTab === 'smart-replies' && (
              <SmartRepliesView
                auth={auth}
                preselectedEmail={replyEmailTarget}
                onOpenPrivacy={() => setPrivacyOpen(true)}
                onError={setErrorBanner}
                onSuccess={setSuccessBanner}
              />
            )}

            {activeTab === 'drafts' && (
              <DraftsAndComposerView
                auth={auth}
                onOpenPrivacy={() => setPrivacyOpen(true)}
                onError={setErrorBanner}
                onSuccess={setSuccessBanner}
              />
            )}

            {activeTab === 'activity' && (
              <ActivityView auth={auth} onError={setErrorBanner} onSuccess={setSuccessBanner} />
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
                pwa={pwa}
                themeMode={themeMode}
                onChangeThemeMode={setThemeMode}
                onUpdateConsent={handleUpdateConsent}
                onDisconnectGmail={handleDisconnectGmail}
                onDeleteAccountData={handleDeleteAccountData}
                onLogout={handleLogout}
                onOpenPrivacy={() => setPrivacyOpen(true)}
                onOpenInstall={() => setInstallOpen(true)}
                onSuccess={setSuccessBanner}
                onError={setErrorBanner}
              />
            )}
          </div>
        </div>
      )}

      <PrivacyModal
        isOpen={privacyOpen}
        onClose={() => setPrivacyOpen(false)}
        auth={auth}
        onUpdateConsent={handleUpdateConsent}
      />

      <InstallAppModal
        isOpen={installOpen}
        onClose={() => setInstallOpen(false)}
        pwa={pwa}
      />
    </MotionConfig>
  );
}
