async function request(path, options = {}) {
  const res = await fetch(path, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const error = new Error(data.error || `Request failed (${res.status})`);
    error.status = res.status;
    error.code = data.code;
    error.requiresReconnect = Boolean(data.requiresReconnect);
    throw error;
  }
  return data;
}

export const api = {
  getHealth: () => request('/api/health', { method: 'GET' }),
  getAuthMe: () => request('/api/auth/me', { method: 'GET' }),
  updatePreferences: (prefs) =>
    request('/api/auth/preferences', {
      method: 'PATCH',
      body: JSON.stringify(prefs),
    }),
  updateConsent: (aiProcessingConsent) =>
    request('/api/auth/consent', {
      method: 'PATCH',
      body: JSON.stringify({ aiProcessingConsent }),
    }),
  disconnectGmail: () => request('/api/auth/disconnect', { method: 'POST' }),
  deleteAccountData: () => request('/api/auth/account-data', { method: 'DELETE' }),
  logout: () => request('/api/auth/logout', { method: 'POST' }),

  listConversations: () => request('/api/conversations', { method: 'GET' }),
  getConversation: (id) =>
    request(`/api/conversations/${encodeURIComponent(id)}`, { method: 'GET' }),
  deleteConversation: (id) =>
    request(`/api/conversations/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  sendChat: ({ message, conversationId }) =>
    request('/api/chat', {
      method: 'POST',
      body: JSON.stringify({ message, conversationId }),
    }),

  createDraft: (payload) =>
    request('/api/email/draft', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  editApproval: (payload) =>
    request('/api/email/edit', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  approveEmail: (approvalId) =>
    request('/api/email/approve', {
      method: 'POST',
      body: JSON.stringify({ approvalId }),
    }),
  rejectEmail: (approvalId) =>
    request('/api/email/reject', {
      method: 'POST',
      body: JSON.stringify({ approvalId }),
    }),
  cancelEmail: (approvalId) =>
    request('/api/email/cancel', {
      method: 'POST',
      body: JSON.stringify({ approvalId }),
    }),

  listEmails: ({ folder = 'inbox', q = '', nl = false, limit = 15, pageToken = null } = {}) => {
    const params = new URLSearchParams({ folder, limit: String(limit) });
    if (q) params.set('q', q);
    if (nl) params.set('nl', '1');
    if (pageToken) params.set('pageToken', pageToken);
    return request(`/api/emails?${params.toString()}`, { method: 'GET' });
  },
  getEmailStats: () => request('/api/emails/stats', { method: 'GET' }),
  getEmailActivity: () => request('/api/emails/activity', { method: 'GET' }),
  getEmailDetail: (id) => request(`/api/emails/${encodeURIComponent(id)}`, { method: 'GET' }),
  summarizeEmail: (id) =>
    request(`/api/emails/${encodeURIComponent(id)}/summarize`, { method: 'POST', body: '{}' }),
  generateSmartReply: (id, { style = 'formal', instructions = '' } = {}) =>
    request(`/api/emails/${encodeURIComponent(id)}/smart-reply`, {
      method: 'POST',
      body: JSON.stringify({ style, instructions }),
    }),
  aiAssistWriting: (payload) =>
    request('/api/emails/ai-assist', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
