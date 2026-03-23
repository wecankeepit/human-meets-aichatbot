import type { CardType } from '../types/card';

/**
 * URL generation utilities for card links and sharing
 */

/**
 * Generate a URL-friendly slug from text (matches URLHandler logic)
 */
export const slugify = (text: string): string => {
  if (!text) return 'untitled';
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w\-]+/g, '')
    .replace(/\-\-+/g, '-')
    .replace(/^-+/, '')
    .replace(/-+$/, '');
};

/**
 * Generate the shareable URL for a card (SPA version for humans)
 */
export const generateCardUrl = (card: CardType): string => {
  const cardSlug = card.slug || slugify(card.pageTitle) || 'untitled';
  const slug = `${cardSlug}-${card.id}`;
  return `${window.location.origin}/card/${slug}`;
};

/**
 * Generate the permalink URL for a card (static HTML version for SEO/bots)
 * Points directly to the static SEO file with permalink parameter
 */
export const generatePermalinkUrl = (card: CardType): string => {
  const cardSlug = card.slug || slugify(card.pageTitle) || 'untitled';
  const slug = `${cardSlug}-${card.id}`;
  return `${window.location.origin}/seo/card/${slug}.html?permalink`;
};

/**
 * Copy text to clipboard with fallback for older browsers
 */
export const copyToClipboard = async (text: string): Promise<boolean> => {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    } else {
      // Fallback for older browsers
      const textArea = document.createElement('textarea');
      textArea.value = text;
      textArea.style.position = 'fixed';
      textArea.style.left = '-999999px';
      textArea.style.top = '-999999px';
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      
      const successful = document.execCommand('copy');
      document.body.removeChild(textArea);
      return successful;
    }
  } catch (err) {
    console.warn('Failed to copy to clipboard:', err);
    return false;
  }
};

/**
 * Show a temporary notification that text was copied
 */
export const showCopyNotification = (message: string = 'Link copied to clipboard!'): void => {
  // Create a temporary notification element
  const notification = document.createElement('div');
  notification.textContent = message;
  notification.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    background: #10b981;
    color: white;
    padding: 12px 16px;
    border-radius: 8px;
    font-size: 14px;
    font-weight: 500;
    z-index: 9999;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    transform: translateX(100%);
    transition: transform 0.3s ease-in-out;
  `;
  
  document.body.appendChild(notification);
  
  // Animate in
  setTimeout(() => {
    notification.style.transform = 'translateX(0)';
  }, 10);
  
  // Animate out and remove
  setTimeout(() => {
    notification.style.transform = 'translateX(100%)';
    setTimeout(() => {
      if (document.body.contains(notification)) {
        document.body.removeChild(notification);
      }
    }, 300);
  }, 2000);
};
