const BLOCKED_TAGS = new Set([
  'script',
  'style',
  'iframe',
  'object',
  'embed',
  'form',
  'input',
  'button',
  'textarea',
  'select',
  'meta',
  'link',
  'base',
  'svg',
  'math',
]);

const ALLOWED_TAGS = new Set([
  'div',
  'p',
  'br',
  'span',
  'strong',
  'b',
  'em',
  'i',
  'u',
  'a',
  'ul',
  'ol',
  'li',
  'blockquote',
  'pre',
  'code',
  'h1',
  'h2',
  'h3',
  'h4',
  'table',
  'thead',
  'tbody',
  'tr',
  'td',
  'th',
  'hr',
]);

function isSafeHref(url = '') {
  const trimmed = String(url).trim().toLowerCase();
  return (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('mailto:')
  );
}

export function sanitizeEmailHtml(html) {
  if (!html || typeof window === 'undefined' || typeof DOMParser === 'undefined') {
    return '';
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(String(html), 'text/html');

  function cleanNode(node) {
    if (node.nodeType === Node.TEXT_NODE) return;
    if (node.nodeType !== Node.ELEMENT_NODE) {
      node.remove();
      return;
    }

    const tag = node.tagName.toLowerCase();
    if (BLOCKED_TAGS.has(tag)) {
      node.remove();
      return;
    }

    if (!ALLOWED_TAGS.has(tag)) {
      // Unwrap disallowed layout wrappers while keeping safe inner text
      const children = [...node.childNodes];
      children.forEach(cleanNode);
      const fragment = doc.createDocumentFragment();
      while (node.firstChild) fragment.appendChild(node.firstChild);
      node.replaceWith(fragment);
      return;
    }

    for (const attr of [...node.attributes]) {
      const name = attr.name.toLowerCase();
      if (name.startsWith('on') || name === 'style' || name === 'srcdoc') {
        node.removeAttribute(attr.name);
        continue;
      }
      if (tag === 'a' && name === 'href') {
        if (!isSafeHref(attr.value)) {
          node.removeAttribute('href');
        } else {
          node.setAttribute('target', '_blank');
          node.setAttribute('rel', 'noopener noreferrer nofollow');
        }
        continue;
      }
      if (!['href', 'target', 'rel', 'colspan', 'rowspan'].includes(name)) {
        node.removeAttribute(attr.name);
      }
    }

    [...node.childNodes].forEach(cleanNode);
  }

  [...doc.body.childNodes].forEach(cleanNode);
  return doc.body.innerHTML;
}
