import { useState, useEffect } from 'react';
import { collection, query, where, limit, getDocs, orderBy } from 'firebase/firestore';
import { db } from '../firebase-config';
import type { CardType } from '../types/card';





/**
 * Helper function to format date to YYYYMMDD string format for Firestore queries
 * @param date - JavaScript Date object
 * @returns String in format "YYYYMMDD"
 */
const formatDateToYYYYMMDDForQuery = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}${month}${day}`;
};

/**
 * Custom hook for fetching cards from Firestore with proper server-side filtering
 * 
 * This hook uses Firestore queries to fetch all cards from the selected dates.
 * For non-admin users, it filters out private cards.
 * 
 * @param selectedDates - Array of dates to filter cards by. Cards from all these dates will be fetched.
 * @param hasUserInteracted - Whether the user has interacted with the interface (shows all cards vs first 3)
 * @param isAdmin - Whether the current user is an admin (determines if private cards are included)
 * @returns {Object} Object containing cards array, loading state, and error state
 */
export const useCards = (selectedDates: Date[] = [], hasUserInteracted: boolean = false, isAdmin: boolean = false) => {
  const [cards, setCards] = useState<CardType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (selectedDates.length === 0) {
      setCards([]);
      setLoading(false);
      return;
    }

    const fetchCards = async () => {
      try {
        setLoading(true);
        setError(null);

        // Determine how many cards to fetch based on user interaction
        const cardsLimit = hasUserInteracted ? 1000 : 3;
        
        // Fetch cards from all selected dates
        const allCards: CardType[] = [];
        
        for (const selectedDate of selectedDates) {
          // Create the date prefix for the selected date
          const selectedDateString = formatDateToYYYYMMDDForQuery(selectedDate);
          const datePrefix = selectedDateString + '_';
          // Create proper end-of-day boundary for YYYYMMDD_XXXX format
          const nextDayString = formatDateToYYYYMMDDForQuery(new Date(selectedDate.getTime() + 24 * 60 * 60 * 1000));
          const datePrefixEnd = nextDayString + '_';

          // Build query constraints
          const queryConstraints = [
            where('dayStamp', '>=', datePrefix),
            where('dayStamp', '<', datePrefixEnd),
            orderBy('dayStamp', 'asc'),
            limit(cardsLimit)
          ];

          // Add isPrivate filter for non-admin users
          if (!isAdmin) {
            queryConstraints.unshift(where('isPrivate', '==', false));
          }

          // Query for cards from this date
          const cardsQuery = query(
            collection(db, 'cards'),
            ...queryConstraints
          );

          const querySnapshot = await getDocs(cardsQuery);
          
          querySnapshot.forEach((doc) => {
            const data = doc.data();
            
            allCards.push({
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
        }

        // Sort all cards by dayStamp
        allCards.sort((a, b) => a.dayStamp.localeCompare(b.dayStamp));

        setCards(allCards);
        setLoading(false);
        setError(null);
      } catch (err) {
        setError('Failed to fetch cards. Please try again later.');
        setLoading(false);
      }
    };

    fetchCards();
  }, [selectedDates, hasUserInteracted, isAdmin]);

  return { cards, loading, error };
};
