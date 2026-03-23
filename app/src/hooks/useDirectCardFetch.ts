import { useState, useCallback } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase-config';
import type { CardType } from '../types/card';

/**
 * Custom hook for fetching individual cards directly by ID
 * This bypasses the need to wait for the full dataset to load
 * Perfect for URL-based card access where we need immediate loading
 */
export const useDirectCardFetch = (isAdmin: boolean = false) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /**
   * Fetches a single card directly from Firebase by its document ID
   * @param cardId - The Firebase document ID of the card to fetch
   * @returns Promise<CardType | null> - The card if found and accessible, null otherwise
   */
  const fetchCardById = useCallback(async (cardId: string): Promise<CardType | null> => {
    if (!cardId) {
      return null;
    }

    setLoading(true);
    setError(null);

    try {
      // Direct document fetch by ID - much faster than querying collection
      const cardDocRef = doc(db, 'cards', cardId);
      const cardDoc = await getDoc(cardDocRef);
      
      if (!cardDoc.exists()) {
        setLoading(false);
        return null;
      }
      
      const data = cardDoc.data();
      
      // Check if user has access to this card
      if (!isAdmin && data.isPrivate === true) {
        setLoading(false);
        return null;
      }
      
      // Transform to CardType format
      const card: CardType = {
        id: cardDoc.id,
        dedupid: cardDoc.id,
        category: data.category || '',
        dayStamp: data.dayStamp || '',
        pageTitle: data.pageTitle || '',
        slug: data.slug || undefined,
        prompt: data.prompt || '',
        response: data.response || '',
        promptLen: data.promptLen || 0,
        responseLen: data.responseLen || 0,
        reltimeTimezero: data.reltimeTimezero || 0,
        reltimeLast: data.reltimeLast || 0,
        semanticSid: data.semanticSid || '',
        sessionTitle: data.sessionTitle || '',
        imageUrl: data.imageUrl || '',
        isPrivate: data.isPrivate || false,
        isViewed: data.isViewed || false,
        cardReviewed: data.cardReviewed || false,
      };
      
      setLoading(false);
      return card;
      
    } catch (err) {
      console.error('Error fetching card by ID:', err);
      setError('Failed to fetch card');
      setLoading(false);
      return null;
    }
  }, [isAdmin]);

  /**
   * Clears any existing error state
   */
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    fetchCardById,
    loading,
    error,
    clearError
  };
};
