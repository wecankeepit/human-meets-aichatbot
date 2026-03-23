import { useState, useEffect } from 'react';
import { collection, getDocs, orderBy, query, where } from 'firebase/firestore';
import { db } from '../firebase-config';
import type { CardType } from '../types/card';


/**
 * Custom hook for fetching all cards from the database only when needed
 * Used for modal timeline navigation - only fetches when modal is opened
 * For non-admin users, it filters out private cards.
 * Fetches all cards (no limit) to support full timeline navigation.
 *
 * @param isModalOpen - Whether a modal is currently open (triggers the fetch)
 * @param isAdmin - Whether the current user is an admin (determines if private cards are included)
 */
export const useModalCards = (isModalOpen: boolean, isAdmin: boolean = false, refreshTrigger: number = 0) => {
  const [allCards, setAllCards] = useState<CardType[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasLoaded, setHasLoaded] = useState(false);

  useEffect(() => {
    // Reset hasLoaded when refreshTrigger changes to force re-fetch
    if (refreshTrigger > 0) {
      setHasLoaded(false);
    }
    
    // Only fetch if modal is open and we haven't loaded yet
    if (!isModalOpen || hasLoaded) {
      return;
    }

    const fetchAllCards = async () => {
      try {
        setLoading(true);
        setError(null);

        // Build query constraints - where clauses must come before orderBy
        const queryConstraints: any[] = [];

        // Add isPrivate filter for non-admin users first
        if (!isAdmin) {
          queryConstraints.push(where('isPrivate', '==', false));
        }

        // Add orderBy after where clauses
        queryConstraints.push(orderBy('dayStamp', 'asc'));

        // Fetch all cards from the database
        const cardsQuery = query(
          collection(db, 'cards'),
          ...queryConstraints
        );

        const querySnapshot = await getDocs(cardsQuery);
        const cards: CardType[] = [];

        querySnapshot.forEach((doc) => {
          const data = doc.data();
          cards.push({
            id: doc.id,
            dedupid: doc.id,
            category: data.category || '',
            dayStamp: data.dayStamp || '',
            pageTitle: data.pageTitle || '',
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
          });
        });

        setAllCards(cards);
        setHasLoaded(true);
        setLoading(false);

        // Console output when big Firebase request completes
        console.log(`🔥 Big Firebase request completed! Loaded ${cards.length} cards for carousel functionality.`);
      } catch (err) {
        setError('Failed to fetch cards for timeline navigation. Please try again later.');
        setLoading(false);
      }
    };

    fetchAllCards();
  }, [isModalOpen, isAdmin, hasLoaded, refreshTrigger]);

  return { allCards, loading, error, hasLoaded };
};
