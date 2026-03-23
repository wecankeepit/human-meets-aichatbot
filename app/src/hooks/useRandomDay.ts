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
 * Custom hook for fetching a random day's cards from Firestore
 * 
 * This hook selects a random day from the available active dates and fetches
 * the first 3 cards from that day or after, sorted by timestamp.
 * For non-admin users, it filters out private cards.
 * 
 * @param activeDates - Array of active dates in YYYY-MM-DD format
 * @param shouldFetch - Boolean to control when to fetch (true on initial load)
 * @param refreshTrigger - Number that triggers a refresh when changed
 * @param isAdmin - Whether the current user is an admin (determines if private cards are included)
 * @returns {Object} Object containing cards array, loading state, error state, and selected date
 */
export const useRandomDay = (activeDates: string[], shouldFetch: boolean = false, refreshTrigger: number = 0, isAdmin: boolean = false) => {
  const [cards, setCards] = useState<CardType[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);

  useEffect(() => {
    if (!shouldFetch || activeDates.length === 0) {
      setCards([]);
      setLoading(false);
      setError(null);
      setSelectedDate(null);
      return;
    }

    const fetchRandomDayCards = async () => {
      try {
        setLoading(true);
        setError(null);

        // Select a random date from the active dates
        const randomIndex = Math.floor(Math.random() * activeDates.length);
        const randomDateString = activeDates[randomIndex];
        
        // Parse the random date
        const [year, month, day] = randomDateString.split('-').map(Number);
        const randomDate = new Date(year, month - 1, day); // month is 0-indexed
        
        setSelectedDate(randomDate);

        // Create the date prefix for the selected date to start chronological query
        const selectedDateString = formatDateToYYYYMMDDForQuery(randomDate);
        const datePrefix = selectedDateString + '_';
        
        // Streamlined: Single query forward from random date to get 10 cards chronologically
        const queryConstraints: any[] = [
          where('dayStamp', '>=', datePrefix),
          orderBy('dayStamp', 'asc'),
          limit(10) // Get 10 cards forward from random date
        ];

        // Add isPrivate filter for non-admin users first (most selective)
        if (!isAdmin) {
          queryConstraints.unshift(where('isPrivate', '==', false));
        }

        // Single optimized query - get more cards to avoid second request
        const cardsQuery = query(
          collection(db, 'cards'),
          ...queryConstraints
        );

        const querySnapshot = await getDocs(cardsQuery);
        let finalCards: CardType[] = [];
        
        querySnapshot.forEach((doc) => {
          const data = doc.data();
          finalCards.push({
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

        // Take first 3 cards from the chronological query results
        // This approach queries forward from random date to find cards with images
        const cardsToShow = finalCards.slice(0, 3);

        setCards(cardsToShow);
        setLoading(false);
        setError(null);
      } catch (err) {
        setError('Failed to fetch cards. Please try again later.');
        setLoading(false);
      }
    };

    fetchRandomDayCards();
  }, [activeDates, shouldFetch, refreshTrigger, isAdmin]);

  return { cards, loading, error, selectedDate };
};
