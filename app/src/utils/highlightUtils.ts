/**
 * Client-side highlighting utilities
 * Replaces Algolia highlighting with pure client-side text processing
 * and safe HTML sanitization.
 */

// Note: We intentionally avoid a generic escape util here because we prefer
// to sanitize and preserve allowed markup below. If plain-text escaping is
// needed in the future, add a scoped helper and ensure it is used.

/**
 * Very small allowlist-based HTML sanitizer suitable for our stored content.
 * - Keeps basic formatting tags
 * - Removes dangerous tags and unknown attributes
 * - Ensures safe anchors (no javascript: URLs)
 */
function sanitizeHtmlAllowlist(dirtyHtml: string): string {
  const container = document.createElement('div');
  container.innerHTML = dirtyHtml ?? '';

  const allowedTags = new Set([
    'p', 'br', 'em', 'strong', 'b', 'i', 'u', 'mark', 'span', 'a',
    'ul', 'ol', 'li', 'blockquote', 'code', 'pre'
  ]);
  const globalAllowedAttrs = new Set(['class']);
  const anchorAllowedAttrs = new Set(['href', 'title', 'target', 'rel']);

  const sanitizeNode = (node: Node) => {
    // Remove comments entirely
    if (node.nodeType === Node.COMMENT_NODE) {
      node.parentNode?.removeChild(node);
      return;
    }

    if (node.nodeType === Node.ELEMENT_NODE) {
      const el = node as HTMLElement;
      const tag = el.tagName.toLowerCase();

      // Remove script/style and any non-allowed tags by unwrapping children
      if (tag === 'script' || tag === 'style' || !allowedTags.has(tag)) {
        const parent = el.parentNode;
        if (!parent) return;
        const fragment = document.createDocumentFragment();
        while (el.firstChild) fragment.appendChild(el.firstChild);
        parent.replaceChild(fragment, el);
        // Children moved; no need to recurse into el (it's detached)
        return;
      }

      // Clean attributes
      const allowedForThis = new Set(globalAllowedAttrs);
      if (tag === 'a') {
        anchorAllowedAttrs.forEach(a => allowedForThis.add(a));
      }

      // Copy to array first because we'll mutate while iterating
      Array.from(el.attributes).forEach(attr => {
        const name = attr.name.toLowerCase();
        if (!allowedForThis.has(name)) {
          el.removeAttribute(attr.name);
          return;
        }

        if (tag === 'a' && name === 'href') {
          const value = attr.value.trim();
          const isSafe = /^(https?:|mailto:|tel:|#|\/)/i.test(value);
          if (!isSafe) {
            el.removeAttribute('href');
          }
        }

        if (tag === 'a' && name === 'target') {
          const target = attr.value.trim();
          if (target !== '_blank' && target !== '_self') {
            el.setAttribute('target', '_self');
          }
          if (el.getAttribute('target') === '_blank') {
            const rel = el.getAttribute('rel') || '';
            if (!/noopener/i.test(rel) || !/noreferrer/i.test(rel)) {
              el.setAttribute('rel', 'noopener noreferrer');
            }
          }
        }
      });

      // Recurse into children (capture next sibling first in case of mutations)
      const children = Array.from(el.childNodes);
      children.forEach(child => sanitizeNode(child));
    }
  };

  Array.from(container.childNodes).forEach(n => sanitizeNode(n));
  return container.innerHTML;
}

/**
 * Highlight terms inside text nodes of a sanitized element, preserving markup.
 */
function highlightInElement(rootEl: HTMLElement, searchTerms: string[]) {
  const cleanedTerms = searchTerms
    .map(t => t.trim())
    .filter(Boolean)
    .sort((a, b) => b.length - a.length);
  if (cleanedTerms.length === 0) return;

  const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(`(${cleanedTerms.map(escapeRegex).join('|')})`, 'gi');

  const walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT);
  const textNodes: Text[] = [];
  let current: Node | null = walker.nextNode();
  while (current) {
    // Skip empty or whitespace-only nodes
    if (current.nodeType === Node.TEXT_NODE && current.nodeValue && current.nodeValue.trim()) {
      textNodes.push(current as Text);
    }
    current = walker.nextNode();
  }

  textNodes.forEach(node => {
    const text = node.nodeValue || '';
    if (!pattern.test(text)) {
      // Reset lastIndex for subsequent tests
      pattern.lastIndex = 0;
      return;
    }
    pattern.lastIndex = 0;

    const parts = text.split(pattern);
    const fragment = document.createDocumentFragment();
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      if (part === undefined || part === '') continue;
      // Odd indices are matches because of the capturing group
      if (i % 2 === 1) {
        const mark = document.createElement('mark');
        mark.textContent = part;
        fragment.appendChild(mark);
      } else {
        fragment.appendChild(document.createTextNode(part));
      }
    }
    node.parentNode?.replaceChild(fragment, node);
  });
}

/**
 * Highlights search terms in text or HTML content, returning sanitized HTML
 * with highlighted terms wrapped in <mark> tags.
 */
export function highlightText(text: string, searchTerms: string[]): string {
  // If no content, return empty string
  if (!text) return '';

  // If there are no search terms, still sanitize to allow safe HTML rendering
  if (!searchTerms || searchTerms.length === 0) {
    return sanitizeHtmlAllowlist(text);
  }

  // 1) Sanitize first to strip unsafe markup while preserving allowed tags
  const sanitizedHtml = sanitizeHtmlAllowlist(text);

  // 2) Highlight inside text nodes only
  const container = document.createElement('div');
  container.innerHTML = sanitizedHtml;
  highlightInElement(container, searchTerms);
  return container.innerHTML;
}

/**
 * Highlights search terms in both prompt and response text
 */
export function highlightCardContent(card: { prompt: string; response: string }, searchTerms: string[]) {
  return {
    highlightedPrompt: highlightText(card.prompt, searchTerms),
    highlightedResponse: highlightText(card.response, searchTerms)
  };
}
 