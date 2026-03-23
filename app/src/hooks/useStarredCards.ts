/**
 * Custom hook for starred cards functionality
 *
 * This hook provides:
 * - Current user identification
 * - Star/unstar card functionality
 * - Loading states for star operations
 * - Starred cards filtering
 */

import { useState, useEffect, useCallback } from 'react';
// import type { FirebaseUser } from '../utils/userUtils';
import { useAuth } from './useAuth';
import {
  getCurrentUserIdentifier,
  type UserIdentifier,
  isSameUser
} from '../utils/userUtils';
import {
  starCard,
  unstarCard,
  toggleCardStar,
  getStarredCardIds
} from '../services/starService';
import type { UserProfile } from '../types/card';
import type { CardType } from '../types/card';

// Shared state for starred cards to ensure all hook instances stay synchronized
const starredCardsState = {
  listeners: new Set<() => void>(),
  starredCardIds: [] as string[],
  userIdentifier: null as UserIdentifier | null,
  
  subscribe(listener: () => void) {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  },
  
  notify() {
    this.listeners.forEach(listener => listener());
  },
  
  updateStarredCards(starredCardIds: string[], userIdentifier: UserIdentifier | null) {
    this.starredCardIds = starredCardIds;
    this.userIdentifier = userIdentifier;
    this.notify();
  }
};

interface UseStarredCardsReturn {
  userIdentifier: UserIdentifier | null;
  userProfile: UserProfile | null;
  isLoading: boolean;
  starredCardIds: string[];
  // Actions
  toggleStar: (dedupid: string) => Promise<boolean>;
  starCardById: (dedupid: string) => Promise<void>;
  unstarCardById: (dedupid: string) => Promise<void>;
  // Utilities
  isCardStarred: (dedupid: string) => boolean;
  getStarredCards: (cards: CardType[]) => CardType[];
  refreshStarredCards: () => Promise<void>;
}

export const useStarredCards = (): UseStarredCardsReturn => {
  const { firebaseUser } = useAuth();
  const [userIdentifier, setUserIdentifier] = useState<UserIdentifier | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [starredCardIds, setStarredCardIds] = useState<string[]>([]);

  // Subscribe to shared state changes
  useEffect(() => {
    const unsubscribe = starredCardsState.subscribe(() => {
      // Only update if the user identifier matches
      if (starredCardsState.userIdentifier && userIdentifier && 
          isSameUser(starredCardsState.userIdentifier, userIdentifier)) {
        setStarredCardIds(starredCardsState.starredCardIds);
      }
    });
    
    return unsubscribe;
  }, [userIdentifier]);

  // Initialize user identifier when auth state changes
  useEffect(() => {
    const identifier = getCurrentUserIdentifier(firebaseUser);
    setUserIdentifier(prevIdentifier => {
      // Only update if the identifier actually changed
      if (!prevIdentifier || !isSameUser(prevIdentifier, identifier)) {
        return identifier;
      }
      return prevIdentifier;
    });
  }, [firebaseUser]);

  // Load starred cards when user identifier is available
  const refreshStarredCards = useCallback(async () => {
    if (!userIdentifier) {
      setStarredCardIds([]);
      setUserProfile(null);
      starredCardsState.updateStarredCards([], null);
      return;
    }

    setIsLoading(true);
    try {
      const starredIds = await getStarredCardIds(userIdentifier);
      setStarredCardIds(starredIds);
      starredCardsState.updateStarredCards(starredIds, userIdentifier);
      // Note: We're not storing the full profile for now
      // but the service functions handle user profile creation
    } catch (error) {
      console.error('Error loading starred cards:', error);
      setStarredCardIds([]);
      starredCardsState.updateStarredCards([], userIdentifier);
    } finally {
      setIsLoading(false);
    }
  }, [userIdentifier]);

  // Refresh starred cards when user identifier changes
  useEffect(() => {
    refreshStarredCards();
  }, [refreshStarredCards]);

  // Toggle star status for a card
  const toggleStar = useCallback(async (dedupid: string): Promise<boolean> => {
    if (!userIdentifier) {
      console.warn('Cannot toggle star: no user identifier');
      return false;
    }

    setIsLoading(true);
    try {
      const isNowStarred = await toggleCardStar(userIdentifier, dedupid);

      // Update local state immediately for responsive UI
      const newStarredCardIds = isNowStarred
        ? [...(starredCardIds || []), dedupid]
        : (starredCardIds || []).filter(id => id !== dedupid);
      
      setStarredCardIds(newStarredCardIds);
      starredCardsState.updateStarredCards(newStarredCardIds, userIdentifier);

      // Refresh starred cards in background to ensure all hook instances stay synchronized
      refreshStarredCards().catch(error => {
        console.error('Error refreshing starred cards:', error);
      });

      return isNowStarred;
    } catch (error) {
      console.error('Error toggling star:', error);
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [userIdentifier, refreshStarredCards]);

  // Star a specific card
  const starCardById = useCallback(async (dedupid: string): Promise<void> => {
    if (!userIdentifier) {
      console.warn('Cannot star card: no user identifier');
      return;
    }

    if (starredCardIds && starredCardIds.includes(dedupid)) {
      return; // Already starred
    }

    setIsLoading(true);
    try {
      await starCard(userIdentifier, dedupid);
      const newStarredCardIds = [...(starredCardIds || []), dedupid];
      setStarredCardIds(newStarredCardIds);
      starredCardsState.updateStarredCards(newStarredCardIds, userIdentifier);
      
      // Refresh starred cards in background to ensure all hook instances stay synchronized
      refreshStarredCards().catch(error => {
        console.error('Error refreshing starred cards:', error);
      });
    } catch (error) {
      console.error('Error starring card:', error);
    } finally {
      setIsLoading(false);
    }
  }, [userIdentifier, starredCardIds, refreshStarredCards]);

  // Unstar a specific card
  const unstarCardById = useCallback(async (dedupid: string): Promise<void> => {
    if (!userIdentifier) {
      console.warn('Cannot unstar card: no user identifier');
      return;
    }

    if (!starredCardIds || !starredCardIds.includes(dedupid)) {
      return; // Not starred
    }

    setIsLoading(true);
    try {
      await unstarCard(userIdentifier, dedupid);
      const newStarredCardIds = (starredCardIds || []).filter(id => id !== dedupid);
      setStarredCardIds(newStarredCardIds);
      starredCardsState.updateStarredCards(newStarredCardIds, userIdentifier);
      
      // Refresh starred cards in background to ensure all hook instances stay synchronized
      refreshStarredCards().catch(error => {
        console.error('Error refreshing starred cards:', error);
      });
    } catch (error) {
      console.error('Error unstarring card:', error);
    } finally {
      setIsLoading(false);
    }
  }, [userIdentifier, starredCardIds, refreshStarredCards]);

  // Check if a card is starred
  // const isCardStarredCheck = useCallback((dedupid: string): boolean => {
  //   return starredCardIds ? starredCardIds.includes(dedupid) : false;
  // }, [starredCardIds]);

  // Filter cards to only show starred ones
  const getStarredCards = useCallback((cards: CardType[]): CardType[] => {
    return cards.filter(card => starredCardIds ? starredCardIds.includes(card.dedupid) : false);
  }, [starredCardIds]);

  // Create isCardStarred function for components
  const isCardStarred = useCallback((dedupid: string): boolean => {
    return starredCardIds ? starredCardIds.includes(dedupid) : false;
  }, [starredCardIds]);

  return {
    userIdentifier,
    userProfile,
    isLoading,
    starredCardIds,
    toggleStar,
    starCardById,
    unstarCardById,
    isCardStarred,
    getStarredCards,
    refreshStarredCards
  };
};
