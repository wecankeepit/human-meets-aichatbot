/**
 * CardType represents a single prompt-response pair from the cards collection
 * Based on the database schema defined in Section 5.1 of the SRS document
 */
export type CardType = {
  id: string; // Document ID
  dedupid: string;
  category: string;
  dayStamp: string; // Format: YYYYMMDD_XXXX (sequential counter within day)
  pageTitle: string;
  slug?: string; // URL-friendly identifier derived from pageTitle
  prompt: string;
  response: string;
  promptLen: number;
  responseLen: number;
  reltimeTimezero: number;
  reltimeLast: number;
  semanticSid: string;
  sessionTitle: string;
  imageUrl: string;
  isPrivate?: boolean; // Whether the card is private (default: false)
  isViewed?: boolean; // Whether the card has been viewed by admin (default: false)
  cardReviewed?: boolean; // Whether the card has been reviewed (default: false)
  _highlightResult?: any; // Deprecated - no longer using Algolia highlighting
  isStarred?: boolean; // Whether the current user has starred this card (computed field)
};

// User types for starring functionality
export interface UserProfile {
  id: string; // Unique user identifier (Firebase Auth UID or anonymous ID)
  type: 'authenticated' | 'anonymous';
  email?: string; // Only for authenticated users
  displayName?: string; // Only for authenticated users
  createdAt: string;
  lastSeenAt: string;
  starredCardIds: string[]; // Array of dedupid values for starred cards
}

// Starred card reference type
export interface StarredCard {
  id: string; // Document ID in starredCards collection
  userId: string; // Reference to user ID
  dedupid: string; // Reference to card dedupid
  starredAt: string;
}
