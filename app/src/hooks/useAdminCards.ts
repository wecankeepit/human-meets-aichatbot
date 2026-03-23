import { useState, useEffect } from 'react';
import { collection, getDocs, orderBy, limit, query } from 'firebase/firestore';
import { db } from '../firebase-config';
import type { CardType } from '../types/card';


/**
 * Custom hook for fetching all cards from the database (admin only)
 * Used for admin functionality to get all cards including private ones
 * This hook should only be used within AdminGate components
 */
export const useAdminCards = () => {
  const [allCards, setAllCards] = useState<CardType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchAllCards = async () => {
      try {
        setLoading(true);
        setError(null);

        // Build query constraints - no privacy filter for admin
        const queryConstraints = [
          orderBy('dayStamp', 'asc'),
          limit(1000) // Limit to prevent performance issues
        ];

        // Fetch all cards from the database (including private ones)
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
            isViewed: data.isViewed || false,
          });
        });

        setAllCards(cards);
        setLoading(false);
      } catch (err) {
        setError('Failed to fetch admin cards. Please try again later.');
        setLoading(false);
      }
    };

    fetchAllCards();
  }, []);

  return { allCards, loading, error };
};
