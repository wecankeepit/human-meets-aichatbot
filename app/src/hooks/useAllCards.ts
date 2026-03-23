import { useState, useEffect } from 'react';
import { collection, getDocs, orderBy, query, where } from 'firebase/firestore';
import { db } from '../firebase-config';
import type { CardType } from '../types/card';


/**
 * Custom hook for fetching all cards from the database
 * Used for carousel functionality and timeline navigation
 * For non-admin users, it filters out private cards.
 * Fetches all cards (no limit) to support full timeline navigation.
 *
 * @param isAdmin - Whether the current user is an admin (determines if private cards are included)
 * @param shouldFetch - Whether to fetch cards (defaults to true for backwards compatibility)
 */
export const useAllCards = (isAdmin: boolean = false, shouldFetch: boolean = true) => {
  const [allCards, setAllCards] = useState<CardType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!shouldFetch) {
      setAllCards([]);
      setLoading(false);
      setError(null);
      return;
    }

    const fetchAllCards = async () => {
      try {
        console.log('🔥 useAllCards: Starting big Firebase download...');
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
            cardReviewed: data.cardReviewed || false,
          });
        });

        setAllCards(cards);
        setLoading(false);
        console.log(`🔥 useAllCards: Big Firebase download complete! Loaded ${cards.length} cards`);
      } catch (err) {
        setError('Failed to fetch cards for carousel. Please try again later.');
        setLoading(false);
        console.error('🔥 useAllCards: Big Firebase download failed:', err);
      }
    };

    fetchAllCards();
  }, [isAdmin, shouldFetch]);

  return { allCards, loading, error };
};
