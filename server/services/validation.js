const EMAIL_REGEX =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

export function hasHeaderInjection(value) {
  return /[\r\n]/.test(String(value || ''));
}

export function isValidEmail(email) {
  if (typeof email !== 'string') return false;
  const trimmed = email.trim();
  if (!trimmed || trimmed.length > 254 || hasHeaderInjection(trimmed)) {
    return false;
  }
  return EMAIL_REGEX.test(trimmed);
}

export function parseEmailList(input) {
  if (!input) return { valid: true, emails: [], invalid: [] };
  const rawList = Array.isArray(input)
    ? input
    : String(input)
        .split(/[,;]+/)
        .map((s) => s.trim())
        .filter(Boolean);

  const emails = [];
  const invalid = [];
  for (const item of rawList) {
    const clean = String(item).trim().toLowerCase();
    if (!clean) continue;
    if (isValidEmail(clean)) {
      if (!emails.includes(clean)) emails.push(clean);
    } else {
      invalid.push(clean);
    }
  }
  return { valid: invalid.length === 0, emails, invalid };
}

export function sanitizeHeaderToken(value) {
  if (!value) return null;
  const cleaned = String(value).replace(/[\r\n]+/g, ' ').trim();
  return cleaned || null;
}

export function validateEmailFields({
  to,
  cc = [],
  bcc = [],
  subject,
  message,
  threadId = null,
  inReplyTo = null,
  references = null,
}) {
  const errors = [];
  const cleanTo = typeof to === 'string' ? to.trim().toLowerCase() : '';
  const cleanSubject = typeof subject === 'string' ? subject.replace(/[\r\n]+/g, ' ').trim() : '';
  const cleanMessage = typeof message === 'string' ? message.replace(/\r\n/g, '\n').trim() : '';

  if (!isValidEmail(cleanTo)) {
    errors.push(
      'Please provide a valid recipient email address (for example, professor@university.edu).'
    );
  }

  const parsedCc = parseEmailList(cc);
  if (!parsedCc.valid) {
    errors.push(`Invalid CC email address: ${parsedCc.invalid.join(', ')}`);
  }

  const parsedBcc = parseEmailList(bcc);
  if (!parsedBcc.valid) {
    errors.push(`Invalid BCC email address: ${parsedBcc.invalid.join(', ')}`);
  }

  if (parsedCc.emails.length + parsedBcc.emails.length > 20) {
    errors.push('Maximum 20 combined CC and BCC recipients are allowed.');
  }

  if (!cleanSubject || cleanSubject.length > 200) {
    errors.push('Email subject must be between 1 and 200 characters.');
  }
  if (!cleanMessage || cleanMessage.length > 20000) {
    errors.push('Email message must be between 1 and 20,000 characters.');
  }

  return {
    valid: errors.length === 0,
    errors,
    data: {
      to: cleanTo,
      cc: parsedCc.emails,
      bcc: parsedBcc.emails,
      subject: cleanSubject,
      message: cleanMessage,
      threadId: sanitizeHeaderToken(threadId),
      inReplyTo: sanitizeHeaderToken(inReplyTo),
      references: sanitizeHeaderToken(references),
    },
  };
}

export function validateChatInput(message) {
  if (typeof message !== 'string') {
    return { valid: false, error: 'Message must be text.' };
  }
  const trimmed = message.trim();
  if (!trimmed) {
    return { valid: false, error: 'Please enter a message.' };
  }
  if (trimmed.length > 4000) {
    return { valid: false, error: 'Message is too long (maximum 4,000 characters).' };
  }
  return { valid: true, text: trimmed };
}
