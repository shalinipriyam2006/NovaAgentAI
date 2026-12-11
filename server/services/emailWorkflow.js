import { getEnv } from '../config/env.js';
import { computeEmailContentHash } from './crypto.js';
import { createGmailDraft, sendGmailMessage } from './gmailService.js';
import { storage } from './storageService.js';
import { validateEmailFields } from './validation.js';

export class WorkflowError extends Error {
  constructor(message, statusCode = 400, code = 'WORKFLOW_ERROR') {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
  }
}

export function prepareEmailProposal({
  to,
  cc = [],
  bcc = [],
  subject,
  message,
  threadId = null,
  inReplyTo = null,
  references = null,
}) {
  const checked = validateEmailFields({
    to,
    cc,
    bcc,
    subject,
    message,
    threadId,
    inReplyTo,
    references,
  });
  if (!checked.valid) {
    return {
      success: false,
      errors: checked.errors,
    };
  }
  const contentHash = computeEmailContentHash(checked.data);
  return {
    success: true,
    email: checked.data,
    contentHash,
  };
}

export async function createDraftWorkflow({
  ownerId,
  ownerType,
  userId,
  conversationId = null,
  to,
  cc = [],
  bcc = [],
  subject,
  message,
  threadId = null,
  inReplyTo = null,
  references = null,
  replyToMessageId = null,
  tone = 'formal',
  isReply = false,
  gmailCreator = createGmailDraft,
}) {
  const checked = validateEmailFields({
    to,
    cc,
    bcc,
    subject,
    message,
    threadId,
    inReplyTo,
    references,
  });
  if (!checked.valid) {
    throw new WorkflowError(checked.errors.join(' '), 400, 'INVALID_EMAIL_FIELDS');
  }

  const mode = ownerType === 'live' ? 'live' : 'demo';
  const contentHash = computeEmailContentHash(checked.data);

  if (conversationId) {
    await storage.supersedePendingApprovals({ ownerId, conversationId });
  }

  let gmailDraftId = null;
  if (mode === 'live') {
    if (!userId) {
      throw new WorkflowError(
        'Google authentication is required to create a live Gmail draft.',
        401
      );
    }
    const gmailResult = await gmailCreator({
      userId,
      to: checked.data.to,
      cc: checked.data.cc,
      bcc: checked.data.bcc,
      subject: checked.data.subject,
      message: checked.data.message,
      threadId: checked.data.threadId,
      inReplyTo: checked.data.inReplyTo,
      references: checked.data.references,
    });
    gmailDraftId = gmailResult.gmailDraftId;
  }

  const draft = await storage.createEmailDraft({
    ownerId,
    conversationId,
    mode,
    to: checked.data.to,
    cc: checked.data.cc,
    bcc: checked.data.bcc,
    subject: checked.data.subject,
    message: checked.data.message,
    threadId: checked.data.threadId,
    inReplyTo: checked.data.inReplyTo,
    references: checked.data.references,
    replyToMessageId,
    tone,
    isReply: Boolean(isReply || checked.data.threadId),
    contentHash,
    gmailDraftId,
    status: 'drafted',
  });

  await storage.addExecutionLog({
    ownerId,
    conversationId,
    draftId: draft.id,
    mode,
    action: 'draft_created',
    recipient: checked.data.to,
    subject: checked.data.subject,
    details:
      mode === 'live'
        ? `Created Gmail draft (${gmailDraftId})`
        : 'Created simulated demo draft (no Gmail API call)',
  });

  return draft;
}

export async function requestEmailApprovalWorkflow({
  ownerId,
  ownerType,
  userId,
  conversationId = null,
  draftId = null,
  to,
  cc = [],
  bcc = [],
  subject,
  message,
  threadId = null,
  inReplyTo = null,
  references = null,
  replyToMessageId = null,
  tone = 'formal',
  isReply = false,
  gmailCreator = createGmailDraft,
}) {
  const checked = validateEmailFields({
    to,
    cc,
    bcc,
    subject,
    message,
    threadId,
    inReplyTo,
    references,
  });
  if (!checked.valid) {
    throw new WorkflowError(checked.errors.join(' '), 400, 'INVALID_EMAIL_FIELDS');
  }

  const mode = ownerType === 'live' ? 'live' : 'demo';
  const contentHash = computeEmailContentHash(checked.data);

  let draft = draftId ? await storage.getDraftById(draftId, ownerId) : null;
  if (!draft && draftId && conversationId) {
    draft = await storage.getLatestDraftForConversation(conversationId, ownerId);
  }

  if (!draft || (draftId && draft.id !== String(draftId)) || draft.contentHash !== contentHash) {
    draft = await createDraftWorkflow({
      ownerId,
      ownerType,
      userId,
      conversationId,
      to: checked.data.to,
      cc: checked.data.cc,
      bcc: checked.data.bcc,
      subject: checked.data.subject,
      message: checked.data.message,
      threadId: checked.data.threadId,
      inReplyTo: checked.data.inReplyTo,
      references: checked.data.references,
      replyToMessageId,
      tone,
      isReply,
      gmailCreator,
    });
  } else if (conversationId) {
    await storage.supersedePendingApprovals({ ownerId, conversationId });
  }

  const { approvalTtlMinutes } = getEnv();
  const expiresAt = new Date(Date.now() + approvalTtlMinutes * 60 * 1000);

  const approval = await storage.createEmailApproval({
    ownerId,
    conversationId,
    draftId: draft.id,
    mode,
    to: checked.data.to,
    cc: checked.data.cc,
    bcc: checked.data.bcc,
    subject: checked.data.subject,
    message: checked.data.message,
    threadId: checked.data.threadId,
    inReplyTo: checked.data.inReplyTo,
    references: checked.data.references,
    replyToMessageId,
    isReply: Boolean(isReply || checked.data.threadId),
    contentHash,
    expiresAt,
  });

  await storage.addExecutionLog({
    ownerId,
    conversationId,
    draftId: draft.id,
    approvalId: approval.id,
    mode,
    action: 'approval_requested',
    recipient: checked.data.to,
    subject: checked.data.subject,
    details: `Pending human approval until ${expiresAt.toISOString()}`,
  });

  return {
    draftId: draft.id,
    approvalId: approval.id,
    to: approval.to,
    cc: approval.cc || [],
    bcc: approval.bcc || [],
    subject: approval.subject,
    message: approval.message,
    threadId: approval.threadId || null,
    inReplyTo: approval.inReplyTo || null,
    references: approval.references || null,
    isReply: Boolean(approval.isReply),
    status: approval.status,
    mode: approval.mode,
    gmailDraftId: draft.gmailDraftId || null,
    expiresAt: approval.expiresAt,
  };
}

export async function editPendingApprovalWorkflow({
  ownerId,
  ownerType,
  userId,
  approvalId,
  to,
  cc = [],
  bcc = [],
  subject,
  message,
  gmailCreator = createGmailDraft,
}) {
  if (!approvalId) {
    throw new WorkflowError('Approval ID is required.', 400, 'MISSING_APPROVAL_ID');
  }
  const existing = await storage.getApprovalById(approvalId, ownerId);
  if (!existing) {
    throw new WorkflowError('Approval request not found or unauthorized.', 404, 'APPROVAL_NOT_FOUND');
  }
  if (existing.status !== 'pending') {
    throw new WorkflowError(
      `Only pending approvals can be edited (current status: ${existing.status}).`,
      409,
      'NOT_EDITABLE'
    );
  }

  await storage.supersedeApprovalById(approvalId, ownerId);
  await storage.updateMessagePreviewStatus({
    ownerId,
    approvalId: existing.id,
    status: 'superseded',
  });

  await storage.addExecutionLog({
    ownerId,
    conversationId: existing.conversationId,
    draftId: existing.draftId,
    approvalId: existing.id,
    mode: existing.mode,
    action: 'edited',
    recipient: to || existing.to,
    subject: subject || existing.subject,
    details: 'User edited email content; previous approval invalidated and new approval required.',
  });

  const updatedPreview = await requestEmailApprovalWorkflow({
    ownerId,
    ownerType,
    userId,
    conversationId: existing.conversationId,
    to: to ?? existing.to,
    cc: cc ?? existing.cc ?? [],
    bcc: bcc ?? existing.bcc ?? [],
    subject: subject ?? existing.subject,
    message: message ?? existing.message,
    threadId: existing.threadId,
    inReplyTo: existing.inReplyTo,
    references: existing.references,
    replyToMessageId: existing.replyToMessageId,
    isReply: existing.isReply,
    gmailCreator,
  });

  if (existing.conversationId) {
    await storage.addMessage({
      conversationId: existing.conversationId,
      ownerId,
      role: 'assistant',
      content: `Email updated for **${updatedPreview.to}** ("${updatedPreview.subject}"). Because the content changed, a fresh approval is required before sending.`,
      emailPreview: updatedPreview,
    });
  }

  return updatedPreview;
}

export async function approveAndSendEmailWorkflow({
  ownerId,
  ownerType,
  userId,
  approvalId,
  gmailSender = sendGmailMessage,
}) {
  if (!approvalId) {
    throw new WorkflowError('Approval ID is required.', 400, 'MISSING_APPROVAL_ID');
  }

  const existing = await storage.getApprovalById(approvalId, ownerId);
  if (!existing) {
    throw new WorkflowError(
      'Approval request not found or you do not have permission to approve it.',
      404,
      'APPROVAL_NOT_FOUND'
    );
  }

  if (existing.status === 'approved_sent') {
    await storage.addExecutionLog({
      ownerId,
      conversationId: existing.conversationId,
      draftId: existing.draftId,
      approvalId: existing.id,
      mode: existing.mode,
      action: 'duplicate_blocked',
      recipient: existing.to,
      subject: existing.subject,
      details: 'Blocked duplicate send attempt on already-sent approval.',
    });
    throw new WorkflowError(
      'This email has already been sent. Duplicate sending has been prevented.',
      409,
      'ALREADY_SENT'
    );
  }

  if (existing.status === 'sending') {
    throw new WorkflowError('This email is currently being sent. Please wait.', 409, 'SEND_IN_PROGRESS');
  }
  if (existing.status === 'rejected' || existing.status === 'cancelled') {
    throw new WorkflowError(
      `This email was ${existing.status} and cannot be sent.`,
      409,
      'ALREADY_REJECTED'
    );
  }
  if (existing.status === 'superseded') {
    throw new WorkflowError(
      'This draft was replaced by a newer email revision. Please approve the latest preview.',
      409,
      'SUPERSEDED'
    );
  }
  if (existing.status === 'expired' || new Date(existing.expiresAt) <= new Date()) {
    await storage.markApprovalExpired(existing.id, ownerId);
    await storage.updateMessagePreviewStatus({ ownerId, approvalId: existing.id, status: 'expired' });
    throw new WorkflowError(
      'This approval request has expired. Please prepare a fresh email draft.',
      410,
      'APPROVAL_EXPIRED'
    );
  }

  const recomputedHash = computeEmailContentHash({
    to: existing.to,
    cc: existing.cc || [],
    bcc: existing.bcc || [],
    subject: existing.subject,
    message: existing.message,
    threadId: existing.threadId || null,
    inReplyTo: existing.inReplyTo || null,
    references: existing.references || null,
  });
  if (recomputedHash !== existing.contentHash) {
    throw new WorkflowError(
      'Email content integrity check failed. Please generate a new approval request.',
      409,
      'CONTENT_MISMATCH'
    );
  }

  if (existing.mode === 'live' && ownerType !== 'live') {
    throw new WorkflowError(
      'Authentication required. Please sign in with Google to send a live email.',
      401,
      'AUTH_REQUIRED'
    );
  }

  const claimed = await storage.claimPendingApproval({
    approvalId: existing.id,
    ownerId,
    expectedHash: recomputedHash,
  });
  if (!claimed) {
    throw new WorkflowError(
      'This approval is no longer pending or was already processed.',
      409,
      'ALREADY_PROCESSED'
    );
  }

  if (claimed.mode === 'demo') {
    const simulatedId = `demo-sim-${claimed.id.slice(-8)}`;
    const finalized = await storage.finalizeApproval({
      approvalId: claimed.id,
      draftId: claimed.draftId,
      ownerId,
      status: 'approved_sent',
      draftStatus: 'sent',
      gmailMessageId: simulatedId,
    });
    await storage.updateMessagePreviewStatus({
      ownerId,
      approvalId: claimed.id,
      status: 'approved_sent',
    });
    await storage.addExecutionLog({
      ownerId,
      conversationId: claimed.conversationId,
      draftId: claimed.draftId,
      approvalId: claimed.id,
      mode: 'demo',
      action: 'approved_and_sent',
      recipient: claimed.to,
      subject: claimed.subject,
      gmailMessageId: simulatedId,
      details: 'Demo Mode simulation completed. No real Gmail message was sent.',
    });
    if (claimed.conversationId) {
      await storage.addMessage({
        conversationId: claimed.conversationId,
        ownerId,
        role: 'assistant',
        content: `Demo Mode Simulation: Approval verified for **${claimed.to}** ("${claimed.subject}"). In Authenticated Live Mode, this action sends the email via your connected Gmail account. No real email was sent in Demo Mode.`,
      });
    }

    return {
      success: true,
      mode: 'demo',
      simulated: true,
      approval: finalized,
      message:
        'Demo Mode: Simulated email delivery completed. Connect your Google account for real Gmail sending.',
    };
  }

  try {
    const gmailResult = await gmailSender({
      userId,
      to: claimed.to,
      cc: claimed.cc || [],
      bcc: claimed.bcc || [],
      subject: claimed.subject,
      message: claimed.message,
      threadId: claimed.threadId || null,
      inReplyTo: claimed.inReplyTo || null,
      references: claimed.references || null,
    });

    const finalized = await storage.finalizeApproval({
      approvalId: claimed.id,
      draftId: claimed.draftId,
      ownerId,
      status: 'approved_sent',
      draftStatus: 'sent',
      gmailMessageId: gmailResult.gmailMessageId,
    });

    await storage.updateMessagePreviewStatus({
      ownerId,
      approvalId: claimed.id,
      status: 'approved_sent',
    });

    await storage.addExecutionLog({
      ownerId,
      conversationId: claimed.conversationId,
      draftId: claimed.draftId,
      approvalId: claimed.id,
      mode: 'live',
      action: 'approved_and_sent',
      recipient: claimed.to,
      subject: claimed.subject,
      gmailMessageId: gmailResult.gmailMessageId,
      details: claimed.threadId
        ? `Threaded reply sent via Gmail API (thread: ${gmailResult.threadId || claimed.threadId}).`
        : 'Email sent via Gmail API after verified user approval.',
    });

    if (claimed.conversationId) {
      await storage.addMessage({
        conversationId: claimed.conversationId,
        ownerId,
        role: 'assistant',
        content: `Email sent successfully to **${claimed.to}** with subject "${claimed.subject}". (Gmail Message ID: ${gmailResult.gmailMessageId})`,
      });
    }

    return {
      success: true,
      mode: 'live',
      simulated: false,
      gmailMessageId: gmailResult.gmailMessageId,
      gmailThreadId: gmailResult.threadId || null,
      approval: finalized,
      message: `Email sent successfully to ${claimed.to}.`,
    };
  } catch (err) {
    await storage.finalizeApproval({
      approvalId: claimed.id,
      draftId: claimed.draftId,
      ownerId,
      status: 'failed',
      draftStatus: 'failed',
      failureReason: err.message,
    });
    await storage.updateMessagePreviewStatus({
      ownerId,
      approvalId: claimed.id,
      status: 'failed',
    });
    await storage.addExecutionLog({
      ownerId,
      conversationId: claimed.conversationId,
      draftId: claimed.draftId,
      approvalId: claimed.id,
      mode: 'live',
      action: 'send_failed',
      recipient: claimed.to,
      subject: claimed.subject,
      details: err.message,
    });

    throw new WorkflowError(`Failed to send email via Gmail: ${err.message}`, err.statusCode || 502, 'GMAIL_SEND_FAILED');
  }
}

export async function rejectEmailWorkflow({ ownerId, approvalId, reason = 'rejected' }) {
  if (!approvalId) {
    throw new WorkflowError('Approval ID is required.', 400, 'MISSING_APPROVAL_ID');
  }

  const finalStatus = reason === 'cancelled' ? 'cancelled' : 'rejected';

  const existing = await storage.getApprovalById(approvalId, ownerId);
  if (!existing) {
    throw new WorkflowError(
      'Approval request not found or you do not have permission to update it.',
      404,
      'APPROVAL_NOT_FOUND'
    );
  }

  if (existing.status === 'approved_sent') {
    throw new WorkflowError(
      'This email has already been sent and cannot be cancelled.',
      409,
      'ALREADY_SENT'
    );
  }
  if (existing.status === 'rejected' || existing.status === 'cancelled') {
    return {
      success: true,
      alreadyRejected: true,
      approval: existing,
      message: 'This email request was already cancelled.',
    };
  }

  const updated = await storage.rejectPendingApproval({ approvalId, ownerId, finalStatus });
  if (!updated) {
    throw new WorkflowError('Unable to update this approval request.', 409, 'REJECT_CONFLICT');
  }

  await storage.updateMessagePreviewStatus({
    ownerId,
    approvalId: existing.id,
    status: finalStatus,
  });

  await storage.addExecutionLog({
    ownerId,
    conversationId: existing.conversationId,
    draftId: existing.draftId,
    approvalId: existing.id,
    mode: existing.mode,
    action: finalStatus,
    recipient: existing.to,
    subject: existing.subject,
    details: `User ${finalStatus} the email approval request. Email was not sent.`,
  });

  if (existing.conversationId) {
    await storage.addMessage({
      conversationId: existing.conversationId,
      ownerId,
      role: 'assistant',
      content: `Email ${finalStatus}. The message to **${existing.to}** ("${existing.subject}") was not sent. Let me know if you would like to revise it or start a different email.`,
    });
  }

  return {
    success: true,
    approval: updated,
    message:
      finalStatus === 'cancelled'
        ? 'Email approval cancelled. No email was sent.'
        : 'Email rejected. No email was sent.',
  };
}
