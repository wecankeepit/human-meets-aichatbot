/**
 * User identification utilities for starring functionality
 *
 * This module provides client-side user identification that works for both
 * authenticated and anonymous users. For anonymous users, we create a
 * persistent identifier that can survive across sessions using localStorage
 * and browser fingerprinting techniques.
 */

// Custom interface for Firebase User to avoid module resolution issues
export interface FirebaseUser {
  uid: string;
  email?: string | null;
  displayName?: string | null;
}

export interface UserIdentifier {
  id: string;
  type: 'authenticated' | 'anonymous';
  displayName?: string;
  email?: string;
}

// Generate a consistent anonymous user ID based on browser characteristics
const generateAnonymousId = (): string => {
  // Check if we already have an ID stored
  const storedId = localStorage.getItem('anonymous_user_id');
  if (storedId) {
    return storedId;
  }

  // Create a new anonymous ID based on browser characteristics
  const characteristics = [
    navigator.userAgent,
    navigator.language,
    screen.width,
    screen.height,
    screen.colorDepth,
    new Date().getTimezoneOffset(),
    navigator.platform,
    navigator.hardwareConcurrency || 'unknown'
  ].join('|');

  // Simple hash function to create a consistent ID
  let hash = 0;
  for (let i = 0; i < characteristics.length; i++) {
    const char = characteristics.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32-bit integer
  }

  // Convert to positive number and create a hex string
  const anonymousId = Math.abs(hash).toString(16).padStart(8, '0');

  // Store it for future use
  try {
    localStorage.setItem('anonymous_user_id', anonymousId);
  } catch (error) {
    console.error('Failed to store anonymous user ID in localStorage:', error);
  }

  return anonymousId;
};

/**
 * Get the current user identifier
 * Works for both authenticated and anonymous users
 */
export const getCurrentUserIdentifier = (authUser: FirebaseUser | null): UserIdentifier => {
  if (authUser) {
    return {
      id: authUser.uid,
      type: 'authenticated',
      displayName: authUser.displayName || undefined,
      email: authUser.email || undefined
    };
  } else {
    const anonymousId = generateAnonymousId();
    return {
      id: anonymousId,
      type: 'anonymous'
    };
  }
};

/**
 * Check if two user identifiers refer to the same user
 */
export const isSameUser = (user1: UserIdentifier, user2: UserIdentifier): boolean => {
  return user1.id === user2.id && user1.type === user2.type;
};

/**
 * Get a display-friendly user identifier for debugging/logging
 */
export const getUserDisplayId = (user: UserIdentifier): string => {
  if (user.type === 'authenticated') {
    return user.displayName || user.email || user.id.slice(0, 8);
  } else {
    return `anon_${user.id.slice(0, 8)}`;
  }
};