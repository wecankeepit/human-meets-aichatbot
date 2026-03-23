import { useEffect, useCallback } from 'react';
import { collection, query, where, limit, getDocs, orderBy, getDoc, doc } from 'firebase/firestore';
import { db } from '../firebase-config';
import { searchIndex, ALGOLIA_INDEX_NAME_EXPORT } from '../algolia-config';
import type { CardType } from '../types/card';
import type { AppState } from '../types/state';


/**
 * Helper function to format date to YYYYMMDD string format for Firestore queries
 */
const formatDateToYYYYMMDDForQuery = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}${month}${day}`;
};


/**
 * Groups dates into continuous ranges to minimize Firestore queries
 * Turns 366 individual day queries into 1 year range query
 */
interface DateRange {
  start: Date;
  end: Date;
}

const groupDatesIntoRanges = (dates: Date[]): DateRange[] => {
  if (dates.length === 0) return [];

  // Sort dates chronologically
  const sortedDates = [...dates].sort((a, b) => a.getTime() - b.getTime());
  
  const ranges: DateRange[] = [];
  let currentRangeStart = sortedDates[0];
  let currentRangeEnd = sortedDates[0];

  for (let i = 1; i < sortedDates.length; i++) {
    const currentDate = sortedDates[i];
    const previousDate = sortedDates[i - 1];
    
    // Check if current date is consecutive (next day) to the previous date
    const daysDifference = Math.round((currentDate.getTime() - previousDate.getTime()) / (1000 * 60 * 60 * 24));
    
    if (daysDifference === 1) {
      // Consecutive date - extend current range
      currentRangeEnd = currentDate;
    } else {
      // Non-consecutive date - finalize current range and start new one
      ranges.push({ start: currentRangeStart, end: currentRangeEnd });
      currentRangeStart = currentDate;
      currentRangeEnd = currentDate;
    }
  }
  
  // Add the final range
  ranges.push({ start: currentRangeStart, end: currentRangeEnd });
  
  return ranges;
};

/**
 * Custom hook for state-driven data fetching
 * Fetches cards based on current state machine state and group index
 * For non-admin users, it filters out private cards.
 * 
 * @param state - Current application state
 * @param updateCurrentCards - Function to update current cards
 * @param setLoading - Function to set loading state
 * @param setError - Function to set error state
 * @param isAdmin - Whether the current user is an admin (determines if private cards are included)
 */
export const useStateDrivenData = (
  state: AppState,
  updateCurrentCards: (cards: CardType[], totalResults: number) => void,
  setLoading: (loading: boolean) => void,
  setError: (error: string | null) => void,
  isAdmin: boolean = false,
  refreshTrigger: number = 0,
  allFirebaseCards: CardType[] = []
) => {
  // Fetch initial curated cards (3 cards for STATE 1 initial load)
  const fetchInitialCards = useCallback(async () => {
    if (!state.isInitialLoad || state.hasUserInteracted) {
      return;
    }

    // CRITICAL FIX: Never run initial cards fetch on filter URLs
    if (typeof window !== 'undefined' && window.location.pathname.startsWith('/filter')) {
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // Get active dates from the activity data hook
      // We need to fetch this data here since we can't pass it as a parameter
      const activityDocRef = doc(db, 'metadata', 'calendarActivity');
      const activityDoc = await getDoc(activityDocRef);
      
      if (!activityDoc.exists()) {
        // Fallback to chronological fetch if no activity data
        const fallbackQueryConstraints: any[] = [
          orderBy('dayStamp', 'asc'),
          limit(3)
        ];

        // Add isPrivate filter for non-admin users
        if (!isAdmin) {
          fallbackQueryConstraints.unshift(where('isPrivate', '==', false));
        }

        const fallbackQuery = query(
          collection(db, 'cards'),
          ...fallbackQueryConstraints
        );
        const fallbackSnapshot = await getDocs(fallbackQuery);
        const fallbackCards: CardType[] = [];
        
        fallbackSnapshot.forEach((doc) => {
          const data = doc.data();
          fallbackCards.push({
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
        
        updateCurrentCards(fallbackCards, fallbackCards.length);
        return;
      }
      
      const data = activityDoc.data();
      const activeDatesArray = data.activeDates || [];
      
      if (activeDatesArray.length === 0) {
        // Fallback to chronological fetch if no active dates
        const fallbackQueryConstraints: any[] = [
          orderBy('dayStamp', 'asc'),
          limit(3)
        ];

        // Add isPrivate filter for non-admin users
        if (!isAdmin) {
          fallbackQueryConstraints.unshift(where('isPrivate', '==', false));
        }

        const fallbackQuery = query(
          collection(db, 'cards'),
          ...fallbackQueryConstraints
        );
        const fallbackSnapshot = await getDocs(fallbackQuery);
        const fallbackCards: CardType[] = [];
        
        fallbackSnapshot.forEach((doc) => {
          const data = doc.data();
          fallbackCards.push({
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
        
        updateCurrentCards(fallbackCards, fallbackCards.length);
        return;
      }

      // Select a random date from the active dates
      const randomIndex = Math.floor(Math.random() * activeDatesArray.length);
      const randomDateString = activeDatesArray[randomIndex];
      
      // Parse the random date
      const [year, month, day] = randomDateString.split('-').map(Number);
      const randomDate = new Date(year, month - 1, day); // month is 0-indexed
      
      // Create the date prefix for the selected date
      const selectedDateString = formatDateToYYYYMMDDForQuery(randomDate);
      const datePrefix = selectedDateString + '_';
      // Create proper end-of-day boundary for YYYYMMDD_HHMM format
      const nextDayString = formatDateToYYYYMMDDForQuery(new Date(randomDate.getTime() + 24 * 60 * 60 * 1000));
      const datePrefixEnd = nextDayString + '_';
      
      // Build query constraints for the selected date
      const dateQueryConstraints = [
        where('dayStamp', '>=', datePrefix),
        where('dayStamp', '<', datePrefixEnd),
        orderBy('dayStamp', 'asc'),
        limit(3)
      ];

      // Add isPrivate filter for non-admin users
      if (!isAdmin) {
        dateQueryConstraints.unshift(where('isPrivate', '==', false));
      }

      // First, try to get 3 cards from the selected date
      let cardsQuery = query(
        collection(db, 'cards'),
        ...dateQueryConstraints
      );

      let querySnapshot = await getDocs(cardsQuery);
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
            isViewed: data.isViewed || false,
            cardReviewed: data.cardReviewed || false,
        });
      });

      // If we have fewer than 3 cards from the selected date, get additional cards from subsequent dates
      if (finalCards.length < 3) {
        // Build query constraints for additional cards
        const additionalQueryConstraints = [
          where('dayStamp', '>=', datePrefixEnd),
          orderBy('dayStamp', 'asc'),
          limit(3 - finalCards.length)
        ];

        // Add isPrivate filter for non-admin users
        if (!isAdmin) {
          additionalQueryConstraints.unshift(where('isPrivate', '==', false));
        }
        
        const additionalCardsQuery = query(
          collection(db, 'cards'),
          ...additionalQueryConstraints
        );
        
        const additionalSnapshot = await getDocs(additionalCardsQuery);
        
        additionalSnapshot.forEach((doc) => {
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
            isViewed: data.isViewed || false,
            cardReviewed: data.cardReviewed || false,
          });
        });
      }

      updateCurrentCards(finalCards, finalCards.length);
    } catch (err) {
      setError('Failed to fetch initial cards. Please try again later.');
    }
  }, [state.isInitialLoad, state.hasUserInteracted, isAdmin]);

  // Fetch cards based on date filters
  const fetchDateFilteredCards = useCallback(async () => {
    if (state.selectedDates.length === 0 || !state.hasUserInteracted) {
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const allCards: CardType[] = [];
      
      // Optimize: Group dates into continuous ranges to minimize Firestore queries
      const dateRanges = groupDatesIntoRanges(state.selectedDates);
      
      // Fetch cards using optimized date ranges
      for (const dateRange of dateRanges) {
        const startDateString = formatDateToYYYYMMDDForQuery(dateRange.start);
        const startPrefix = startDateString + '_';
        
        // For end date, we want to include the entire end date, so we use the next day as the exclusive upper bound
        const nextDay = new Date(dateRange.end.getTime() + 24 * 60 * 60 * 1000);
        const endDateString = formatDateToYYYYMMDDForQuery(nextDay);
        const endPrefix = endDateString + '_';
        
        // Build query constraints
        const queryConstraints = [
          where('dayStamp', '>=', startPrefix),
          where('dayStamp', '<', endPrefix),
          orderBy('dayStamp', 'asc')
        ];

        // Add isPrivate filter for non-admin users
        if (!isAdmin) {
          queryConstraints.unshift(where('isPrivate', '==', false));
        }
        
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
            isViewed: data.isViewed || false,
            cardReviewed: data.cardReviewed || false,
          });
        });
      }

      // Sort all cards by dayStamp
      allCards.sort((a, b) => a.dayStamp.localeCompare(b.dayStamp));

      // Apply pagination based on current group index
      const startIndex = (state.currentGroupIndex - 1) * state.pageSize;
      const endIndex = startIndex + state.pageSize;
      const paginatedCards = allCards.slice(startIndex, endIndex);

      updateCurrentCards(paginatedCards, allCards.length);
    } catch (err) {
      setError('Failed to fetch cards. Please try again later.');
    }
  }, [state.selectedDates, state.hasUserInteracted, state.currentGroupIndex, state.pageSize, isAdmin]);

  // Fetch tag/category filtered results
  const fetchTagFilteredResults = useCallback(async () => {
    const tagFilters = state.activeFilters.filter(f => f.type === 'tag');
    if (tagFilters.length === 0) {
      return;
    }

    setLoading(true);
    setError(null);

    try {
      let allResults: CardType[] = [];

      if (state.searchMode === 'and' && tagFilters.length > 1) {
        // AND logic: find cards that match ALL tag filters
        // First, get all cards for the first tag (could be category or sessionTitle)
        const firstTag = tagFilters[0].value;

        // Try category first, then sessionTitle if no results
        let firstTagQueryConstraints = [
          where('category', '==', firstTag),
          orderBy('dayStamp', 'asc')
        ];

        // Add isPrivate filter for non-admin users
        if (!isAdmin) {
          firstTagQueryConstraints.unshift(where('isPrivate', '==', false));
        }

        let firstTagQuery = query(
          collection(db, 'cards'),
          ...firstTagQueryConstraints
        );

        let firstSnapshot = await getDocs(firstTagQuery);
        let candidateCards: CardType[] = [];

        firstSnapshot.forEach((doc) => {
          const data = doc.data();
          candidateCards.push({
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

        // If no results found for category, try sessionTitle
        if (candidateCards.length === 0) {
          firstTagQueryConstraints = [
            where('sessionTitle', '==', firstTag),
            orderBy('dayStamp', 'asc')
          ];

          // Add isPrivate filter for non-admin users
          if (!isAdmin) {
            firstTagQueryConstraints.unshift(where('isPrivate', '==', false));
          }

          firstTagQuery = query(
            collection(db, 'cards'),
            ...firstTagQueryConstraints
          );

          firstSnapshot = await getDocs(firstTagQuery);

          firstSnapshot.forEach((doc) => {
            const data = doc.data();
            candidateCards.push({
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
        }

        // Filter candidates to match other tags (intersection)
        // For now, with AND logic on tags, we'll only show results if a card somehow matches multiple tags
        // This is rare but could happen if tags contain overlapping terms
        for (let i = 1; i < tagFilters.length; i++) {
          const tag = tagFilters[i].value;
          candidateCards = candidateCards.filter(card =>
            card.category.toLowerCase().includes(tag.toLowerCase()) ||
            card.sessionTitle.toLowerCase().includes(tag.toLowerCase()) ||
            card.prompt.toLowerCase().includes(tag.toLowerCase()) ||
            card.response.toLowerCase().includes(tag.toLowerCase())
          );
        }

        allResults = candidateCards;
      } else {
        // OR logic: find cards that match ANY tag filter
        const seenIds = new Set<string>();

        for (const tagFilter of tagFilters) {
          const tagValue = tagFilter.value;

          // Try category first
          let categoryQueryConstraints = [
            where('category', '==', tagValue)
          ];

          // Add isPrivate filter for non-admin users
          if (!isAdmin) {
            categoryQueryConstraints.unshift(where('isPrivate', '==', false));
          }

          let categoryQuery = query(
            collection(db, 'cards'),
            ...categoryQueryConstraints
          );

          let snapshot = await getDocs(categoryQuery);

          snapshot.forEach((doc) => {
            if (!seenIds.has(doc.id)) {
              seenIds.add(doc.id);
              const data = doc.data();

              allResults.push({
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
            }
          });

          // If no results found for category, try sessionTitle
          if (allResults.length === 0 || !seenIds.has(snapshot.docs[0]?.id || '')) {
            let sessionTitleQueryConstraints = [
              where('sessionTitle', '==', tagValue)
            ];

            // Add isPrivate filter for non-admin users
            if (!isAdmin) {
              sessionTitleQueryConstraints.unshift(where('isPrivate', '==', false));
            }

            const sessionTitleQuery = query(
              collection(db, 'cards'),
              ...sessionTitleQueryConstraints
            );

            const sessionTitleSnapshot = await getDocs(sessionTitleQuery);

            sessionTitleSnapshot.forEach((doc) => {
              if (!seenIds.has(doc.id)) {
                seenIds.add(doc.id);
                const data = doc.data();

                allResults.push({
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
              }
            });
          }
        }
      }

      // Sort by dayStamp
      allResults.sort((a, b) => a.dayStamp.localeCompare(b.dayStamp));

      // Apply pagination based on current group index
      const startIndex = (state.currentGroupIndex - 1) * state.pageSize;
      const endIndex = startIndex + state.pageSize;
      const paginatedResults = allResults.slice(startIndex, endIndex);

      updateCurrentCards(paginatedResults, allResults.length);
    } catch (error) {
      setError('Tag filtering failed. Please try again later.');
    }
  }, [state.activeFilters, state.currentGroupIndex, state.searchMode, state.pageSize, isAdmin]);



  // Fetch search results
  const fetchSearchResults = useCallback(async () => {
    // Combine committed search terms with current query
    const allSearchTerms = [...state.searchTerms];
    if (state.searchQuery && state.searchQuery.trim()) {
      allSearchTerms.push(state.searchQuery.trim());
    }

    if (allSearchTerms.length === 0) {
      return;
    }

    setLoading(true);
    setError(null);

    try {
      let allResults: any[] = [];
      
      if (state.searchMode === 'and' && allSearchTerms.length > 1) {
        // AND logic: search for all terms together using Algolia's AND syntax
        const combinedQuery = allSearchTerms.map(term => `"${term}"`).join(' AND ');
        
        const searchParams: any = {
          indexName: ALGOLIA_INDEX_NAME_EXPORT,
          query: combinedQuery,
          attributesToRetrieve: ['objectID', 'prompt', 'response', 'pageTitle', 'sessionTitle', 'category', 'imageUrl', 'semanticSid', 'isViewed', 'dayStamp', 'promptLen', 'responseLen', 'reltimeTimezero', 'reltimeLast'],
          hitsPerPage: 1000,
          snippetEllipsisText: '...',
          restrictHighlightAndSnippetArrays: true,
          getRankingInfo: true,
          clickAnalytics: true,
          typoTolerance: false,
        };
        
        const result = await searchIndex.search({
          requests: [searchParams]
        });
        
        allResults = (result.results[0] as any).hits || [];
      } else {
        // OR logic: search for each term separately and combine

        const searchPromises = allSearchTerms.map(term => {
          const searchParams: any = {
            indexName: ALGOLIA_INDEX_NAME_EXPORT,
            query: term,
            attributesToRetrieve: ['objectID', 'prompt', 'response', 'pageTitle', 'sessionTitle', 'category', 'imageUrl', 'semanticSid', 'isViewed', 'dayStamp', 'promptLen', 'responseLen', 'reltimeTimezero', 'reltimeLast'],
            hitsPerPage: 1000,
            snippetEllipsisText: '...',
            restrictHighlightAndSnippetArrays: true,
            getRankingInfo: true,
            clickAnalytics: true,
            typoTolerance: false, // Consistent with AND mode - strict matching only
          };

          return searchIndex.search({
            requests: [searchParams]
          });
        });
        
        const results = await Promise.all(searchPromises);
        
        // Combine and deduplicate results
        const seenIds = new Set<string>();
        results.forEach((result) => {
          const hits = (result.results[0] as any).hits || [];
          hits.forEach((hit: any) => {
            if (!seenIds.has(hit.objectID)) {
              seenIds.add(hit.objectID);
              allResults.push(hit);
            }
          });
        });
      }

      // Transform to CardType format with hybrid enrichment for admin mode
      let transformedResults: CardType[] = [];
      
      if (isAdmin && allFirebaseCards.length > 0) {
        // Admin mode: Use hybrid approach - enrich Algolia results with Firebase data
        const firebaseCardsMap = new Map(
          allFirebaseCards.map(card => [card.id, card])
        );
        
        // Enrich Algolia results with Firebase data
        const enrichedResults = allResults.map((hit: any, index: number) => {
          // Try to find a valid ID from multiple sources
          const findValidId = () => {
            const candidates = [
              { name: 'objectID', value: hit.objectID },
              { name: 'id', value: hit.id }, 
              { name: '_id', value: hit._id },
              { name: 'dedupid', value: hit.dedupid },
            ];
            
            for (const candidate of candidates) {
              const value = candidate.value;
              const isValid = value && 
                             value !== '-' && 
                             value !== '' && 
                             value !== null && 
                             value !== undefined &&
                             typeof value === 'string' &&
                             value.length > 0;
              
              if (isValid) {
                return value;
              }
            }
            
            const fallbackId = `unknown_${index}`;
            return fallbackId;
          };
          
          const validId = findValidId();
          const firebaseCard = firebaseCardsMap.get(validId);
          
          return {
            id: validId,
            dedupid: hit.dedupid || validId,
            category: hit.category || '',
            dayStamp: hit.dayStamp || '',
            pageTitle: hit.pageTitle || '',
            prompt: hit.prompt || '',
            response: hit.response || '',
            promptLen: hit.promptLen || 0,
            responseLen: hit.responseLen || 0,
            reltimeTimezero: hit.reltimeTimezero || 0,
            reltimeLast: hit.reltimeLast || 0,
            semanticSid: hit.semanticSid || '',
            sessionTitle: hit.sessionTitle || '',
            imageUrl: hit.imageUrl || '',
            isPrivate: firebaseCard?.isPrivate || false,
            isViewed: firebaseCard?.isViewed || false,
            cardReviewed: firebaseCard?.cardReviewed || false,
            _highlightResult: undefined,
          };
        });
        
        // Also include private cards that match the search but weren't in Algolia
        const privateCardsMatchingSearch = allFirebaseCards.filter(card => 
          card.isPrivate && 
          allSearchTerms.some(term => 
            card.prompt.toLowerCase().includes(term.toLowerCase()) ||
            card.response.toLowerCase().includes(term.toLowerCase()) ||
            card.pageTitle.toLowerCase().includes(term.toLowerCase()) ||
            card.sessionTitle.toLowerCase().includes(term.toLowerCase())
          )
        );
        
        // Combine and deduplicate
        const seenIds = new Set<string>();
        const combinedResults: CardType[] = [];
        
        // Add enriched Algolia results
        enrichedResults.forEach(card => {
          if (!seenIds.has(card.id)) {
            seenIds.add(card.id);
            combinedResults.push(card);
          }
        });
        
        // Add private cards that weren't in Algolia
        privateCardsMatchingSearch.forEach(card => {
          if (!seenIds.has(card.id)) {
            seenIds.add(card.id);
            combinedResults.push(card);
          }
        });
        
        transformedResults = combinedResults;
      } else {
        // Non-admin mode or no Firebase data: Use original transformation
        transformedResults = allResults.map((hit: any, index: number) => {
          const findValidId = () => {
            const candidates = [
              { name: 'objectID', value: hit.objectID },
              { name: 'id', value: hit.id }, 
              { name: '_id', value: hit._id },
              { name: 'dedupid', value: hit.dedupid },
            ];
            
            for (const candidate of candidates) {
              const value = candidate.value;
              const isValid = value && 
                             value !== '-' && 
                             value !== '' && 
                             value !== null && 
                             value !== undefined &&
                             typeof value === 'string' &&
                             value.length > 0;
              
              if (isValid) {
                return value;
              }
            }
            
            const fallbackId = `unknown_${index}`;
            return fallbackId;
          };
          
          const validId = findValidId();
          
          return {
            id: validId,
            dedupid: hit.dedupid || validId,
            category: hit.category || '',
            dayStamp: hit.dayStamp || '',
            pageTitle: hit.pageTitle || '',
            prompt: hit.prompt || '',
            response: hit.response || '',
            promptLen: hit.promptLen || 0,
            responseLen: hit.responseLen || 0,
            reltimeTimezero: hit.reltimeTimezero || 0,
            reltimeLast: hit.reltimeLast || 0,
            semanticSid: hit.semanticSid || '',
            sessionTitle: hit.sessionTitle || '',
            imageUrl: hit.imageUrl || '',
            isPrivate: false, // All Algolia results are public since only public documents are indexed
            isViewed: hit.isViewed || false,
            cardReviewed: hit.cardReviewed || false,
            _highlightResult: undefined,
          };
        });
      }

      // Apply pagination based on current group index
      const startIndex = (state.currentGroupIndex - 1) * state.pageSize;
      const endIndex = startIndex + state.pageSize;
      const paginatedResults = transformedResults.slice(startIndex, endIndex);

      updateCurrentCards(paginatedResults, transformedResults.length);
    } catch (error) {
      setError('Search failed. Please try again later.');
    }
  }, [state.searchTerms, state.searchQuery, state.currentGroupIndex, state.searchMode, state.pageSize, isAdmin, allFirebaseCards]);

  // Fetch combined tag and search results
  const fetchCombinedTagSearchResults = useCallback(async () => {
    const tagFilters = state.activeFilters.filter(f => f.type === 'tag');

    // Combine committed search terms with current query
    const allSearchTerms = [...state.searchTerms];
    if (state.searchQuery && state.searchQuery.trim()) {
      allSearchTerms.push(state.searchQuery.trim());
    }

    if (tagFilters.length === 0 || allSearchTerms.length === 0) {
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // First, get search results using Algolia
      let searchResults: any[] = [];

      if (state.searchMode === 'and' && allSearchTerms.length > 1) {
        // AND logic: search for all terms together using Algolia's AND syntax
        const combinedQuery = allSearchTerms.map(term => `"${term}"`).join(' AND ');

        const searchParams: any = {
          indexName: ALGOLIA_INDEX_NAME_EXPORT,
          query: combinedQuery,
          attributesToRetrieve: ['objectID', 'prompt', 'response', 'pageTitle', 'sessionTitle', 'category', 'imageUrl', 'semanticSid', 'isViewed', 'dayStamp', 'promptLen', 'responseLen', 'reltimeTimezero', 'reltimeLast'],
          hitsPerPage: 1000,
          snippetEllipsisText: '...',
          restrictHighlightAndSnippetArrays: true,
          getRankingInfo: true,
          clickAnalytics: true,
          typoTolerance: false,
        };

        const result = await searchIndex.search({
          requests: [searchParams]
        });

        searchResults = (result.results[0] as any).hits || [];
      } else {
        // OR logic: search for each term separately and combine
        const searchPromises = allSearchTerms.map(term => {
          const searchParams: any = {
            indexName: ALGOLIA_INDEX_NAME_EXPORT,
            query: term,
            attributesToRetrieve: ['objectID', 'prompt', 'response', 'pageTitle', 'sessionTitle', 'category', 'imageUrl', 'semanticSid', 'isViewed', 'dayStamp', 'promptLen', 'responseLen', 'reltimeTimezero', 'reltimeLast'],
            hitsPerPage: 1000,
            snippetEllipsisText: '...',
            restrictHighlightAndSnippetArrays: true,
            getRankingInfo: true,
            clickAnalytics: true,
            typoTolerance: false,
          };

          return searchIndex.search({
            requests: [searchParams]
          });
        });

        const results = await Promise.all(searchPromises);

        // Combine and deduplicate search results
        const seenIds = new Set<string>();
        results.forEach((result) => {
          const hits = (result.results[0] as any).hits || [];
          hits.forEach((hit: any) => {
            if (!seenIds.has(hit.objectID)) {
              seenIds.add(hit.objectID);
              searchResults.push(hit);
            }
          });
        });
      }

      // Transform search results to CardType format with hybrid enrichment for admin mode
      let transformedSearchResults: CardType[] = [];

      if (isAdmin && allFirebaseCards.length > 0) {
        // Admin mode: Use hybrid approach - enrich Algolia results with Firebase data
        const firebaseCardsMap = new Map(
          allFirebaseCards.map(card => [card.id, card])
        );

        // Enrich Algolia results with Firebase data
        const enrichedResults = searchResults.map((hit: any, index: number) => {
          const findValidId = () => {
            const candidates = [
              { name: 'objectID', value: hit.objectID },
              { name: 'id', value: hit.id },
              { name: '_id', value: hit._id },
              { name: 'dedupid', value: hit.dedupid },
            ];

            for (const candidate of candidates) {
              const value = candidate.value;
              const isValid = value &&
                             value !== '-' &&
                             value !== '' &&
                             value !== null &&
                             value !== undefined &&
                             typeof value === 'string' &&
                             value.length > 0;

              if (isValid) {
                return value;
              }
            }

            return `unknown_tag_search_${index}`;
          };

          const validId = findValidId();
          const firebaseCard = firebaseCardsMap.get(validId);

          return {
            id: validId,
            dedupid: hit.dedupid || validId,
            category: hit.category || '',
            dayStamp: hit.dayStamp || '',
            pageTitle: hit.pageTitle || '',
            prompt: hit.prompt || '',
            response: hit.response || '',
            promptLen: hit.promptLen || 0,
            responseLen: hit.responseLen || 0,
            reltimeTimezero: hit.reltimeTimezero || 0,
            reltimeLast: hit.reltimeLast || 0,
            semanticSid: hit.semanticSid || '',
            sessionTitle: hit.sessionTitle || '',
            imageUrl: hit.imageUrl || '',
            isPrivate: firebaseCard?.isPrivate || false,
            isViewed: firebaseCard?.isViewed || false,
            cardReviewed: firebaseCard?.cardReviewed || false,
            _highlightResult: undefined,
          };
        });

        // Also include private cards that match the search but weren't in Algolia
        const privateCardsMatchingSearch = allFirebaseCards.filter(card =>
          card.isPrivate &&
          allSearchTerms.some(term =>
            card.prompt.toLowerCase().includes(term.toLowerCase()) ||
            card.response.toLowerCase().includes(term.toLowerCase()) ||
            card.pageTitle.toLowerCase().includes(term.toLowerCase()) ||
            card.sessionTitle.toLowerCase().includes(term.toLowerCase())
          )
        );

        // Combine and deduplicate
        const seenIds = new Set<string>();
        const combinedResults: CardType[] = [];

        // Add enriched Algolia results
        enrichedResults.forEach(card => {
          if (!seenIds.has(card.id)) {
            seenIds.add(card.id);
            combinedResults.push(card);
          }
        });

        // Add private cards that weren't in Algolia
        privateCardsMatchingSearch.forEach(card => {
          if (!seenIds.has(card.id)) {
            seenIds.add(card.id);
            combinedResults.push(card);
          }
        });

        transformedSearchResults = combinedResults;
      } else {
        // Non-admin mode or no Firebase data: Use original transformation
        transformedSearchResults = searchResults.map((hit: any, index: number) => {
          const findValidId = () => {
            const candidates = [
              { name: 'objectID', value: hit.objectID },
              { name: 'id', value: hit.id },
              { name: '_id', value: hit._id },
              { name: 'dedupid', value: hit.dedupid },
            ];

            for (const candidate of candidates) {
              const value = candidate.value;
              const isValid = value &&
                             value !== '-' &&
                             value !== '' &&
                             value !== null &&
                             value !== undefined &&
                             typeof value === 'string' &&
                             value.length > 0;

              if (isValid) {
                return value;
              }
            }

            return `unknown_tag_search_${index}`;
          };

          const validId = findValidId();

          return {
            id: validId,
            dedupid: hit.dedupid || validId,
            category: hit.category || '',
            dayStamp: hit.dayStamp || '',
            pageTitle: hit.pageTitle || '',
            prompt: hit.prompt || '',
            response: hit.response || '',
            promptLen: hit.promptLen || 0,
            responseLen: hit.responseLen || 0,
            reltimeTimezero: hit.reltimeTimezero || 0,
            reltimeLast: hit.reltimeLast || 0,
            semanticSid: hit.semanticSid || '',
            sessionTitle: hit.sessionTitle || '',
            imageUrl: hit.imageUrl || '',
            isPrivate: false, // All Algolia results are public since only public documents are indexed
            isViewed: hit.isViewed || false,
            cardReviewed: hit.cardReviewed || false,
            _highlightResult: undefined,
          };
        });
      }

      // Now apply tag filtering to the search results based on search mode
      let filteredResults: CardType[] = [];

      if (state.searchMode === 'and') {
        // AND logic: card must match ALL tag filters AND the search results
        filteredResults = transformedSearchResults.filter(card => {
          return tagFilters.every(tagFilter => {
            const tagValue = tagFilter.value.toLowerCase();
            return card.category.toLowerCase().includes(tagValue) ||
                   card.sessionTitle.toLowerCase().includes(tagValue) ||
                   card.prompt.toLowerCase().includes(tagValue) ||
                   card.response.toLowerCase().includes(tagValue) ||
                   card.pageTitle.toLowerCase().includes(tagValue);
          });
        });
      } else {
        // OR logic: card must match ANY tag filter AND be in search results
        // Since we're already filtering by search results, just check if any tag matches
        filteredResults = transformedSearchResults.filter(card => {
          return tagFilters.some(tagFilter => {
            const tagValue = tagFilter.value.toLowerCase();
            return card.category.toLowerCase().includes(tagValue) ||
                   card.sessionTitle.toLowerCase().includes(tagValue) ||
                   card.prompt.toLowerCase().includes(tagValue) ||
                   card.response.toLowerCase().includes(tagValue) ||
                   card.pageTitle.toLowerCase().includes(tagValue);
          });
        });
      }

      // Sort by dayStamp
      filteredResults.sort((a, b) => a.dayStamp.localeCompare(b.dayStamp));

      // Apply pagination based on current group index
      const startIndex = (state.currentGroupIndex - 1) * state.pageSize;
      const endIndex = startIndex + state.pageSize;
      const paginatedResults = filteredResults.slice(startIndex, endIndex);

      updateCurrentCards(paginatedResults, filteredResults.length);
    } catch (error) {
      setError('Failed to fetch combined tag and search results. Please try again later.');
    }
  }, [state.activeFilters, state.searchTerms, state.searchQuery, state.currentGroupIndex, state.searchMode, state.pageSize, isAdmin, allFirebaseCards]);

  // Fetch combined search and date results
  const fetchCombinedResults = useCallback(async () => {
    // Combine committed search terms with current query
    const allSearchTerms = [...state.searchTerms];
    if (state.searchQuery && state.searchQuery.trim()) {
      allSearchTerms.push(state.searchQuery.trim());
    }

    if (allSearchTerms.length === 0 || state.selectedDates.length === 0 || !state.hasUserInteracted) {
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // First, get search results
      let searchResults: any[] = [];
      
      if (state.searchMode === 'and' && allSearchTerms.length > 1) {
        // AND logic: search for all terms together using Algolia's AND syntax
        const combinedQuery = allSearchTerms.map(term => `"${term}"`).join(' AND ');
        
        const searchParams: any = {
          indexName: ALGOLIA_INDEX_NAME_EXPORT,
          query: combinedQuery,
          attributesToRetrieve: ['objectID', 'prompt', 'response', 'pageTitle', 'sessionTitle', 'category', 'imageUrl', 'semanticSid', 'isViewed', 'dayStamp', 'promptLen', 'responseLen', 'reltimeTimezero', 'reltimeLast'],
          hitsPerPage: 1000,
          snippetEllipsisText: '...',
          restrictHighlightAndSnippetArrays: true,
          getRankingInfo: true,
          clickAnalytics: true,
          typoTolerance: false,
        };
        
        const result = await searchIndex.search({
          requests: [searchParams]
        });
        
        searchResults = (result.results[0] as any).hits || [];
      } else {
        // OR logic: search for each term separately and combine
        const searchPromises = allSearchTerms.map(term => {
          const searchParams: any = {
            indexName: ALGOLIA_INDEX_NAME_EXPORT,
            query: term,
            attributesToRetrieve: ['objectID', 'prompt', 'response', 'pageTitle', 'sessionTitle', 'category', 'imageUrl', 'semanticSid', 'isViewed', 'dayStamp', 'promptLen', 'responseLen', 'reltimeTimezero', 'reltimeLast'],
            hitsPerPage: 1000,
            snippetEllipsisText: '...',
            restrictHighlightAndSnippetArrays: true,
            getRankingInfo: true,
            clickAnalytics: true,
          };

          return searchIndex.search({
            requests: [searchParams]
          });
        });
        
        const results = await Promise.all(searchPromises);
        
        // Combine and deduplicate search results
        const seenIds = new Set<string>();
        results.forEach((result) => {
          const hits = (result.results[0] as any).hits || [];
          hits.forEach((hit: any) => {
            if (!seenIds.has(hit.objectID)) {
              seenIds.add(hit.objectID);
              searchResults.push(hit);
            }
          });
        });
      }

      // Transform search results to CardType format with hybrid enrichment for admin mode
      let transformedSearchResults: CardType[] = [];
      
      if (isAdmin && allFirebaseCards.length > 0) {
        // Admin mode: Use hybrid approach - enrich Algolia results with Firebase data
        const firebaseCardsMap = new Map(
          allFirebaseCards.map(card => [card.id, card])
        );
        
        // Enrich Algolia results with Firebase data
        const enrichedResults = searchResults.map((hit: any, index: number) => {
          const findValidId = () => {
            const candidates = [
              { name: 'objectID', value: hit.objectID },
              { name: 'id', value: hit.id }, 
              { name: '_id', value: hit._id },
              { name: 'dedupid', value: hit.dedupid },
            ];
            
            for (const candidate of candidates) {
              const value = candidate.value;
              const isValid = value && 
                             value !== '-' && 
                             value !== '' && 
                             value !== null && 
                             value !== undefined &&
                             typeof value === 'string' &&
                             value.length > 0;
              
              if (isValid) {
                return value;
              }
            }
            
            return `unknown_combined_${index}`;
          };
          
          const validId = findValidId();
          const firebaseCard = firebaseCardsMap.get(validId);
          
          return {
            id: validId,
            dedupid: hit.dedupid || validId,
            category: hit.category || '',
            dayStamp: hit.dayStamp || '',
            pageTitle: hit.pageTitle || '',
            prompt: hit.prompt || '',
            response: hit.response || '',
            promptLen: hit.promptLen || 0,
            responseLen: hit.responseLen || 0,
            reltimeTimezero: hit.reltimeTimezero || 0,
            reltimeLast: hit.reltimeLast || 0,
            semanticSid: hit.semanticSid || '',
            sessionTitle: hit.sessionTitle || '',
            imageUrl: hit.imageUrl || '',
            isPrivate: firebaseCard?.isPrivate || false,
            isViewed: firebaseCard?.isViewed || false,
            cardReviewed: firebaseCard?.cardReviewed || false,
            _highlightResult: undefined,
          };
        });
        
        // Also include private cards that match the search but weren't in Algolia
        const privateCardsMatchingSearch = allFirebaseCards.filter(card => 
          card.isPrivate && 
          allSearchTerms.some(term => 
            card.prompt.toLowerCase().includes(term.toLowerCase()) ||
            card.response.toLowerCase().includes(term.toLowerCase()) ||
            card.pageTitle.toLowerCase().includes(term.toLowerCase()) ||
            card.sessionTitle.toLowerCase().includes(term.toLowerCase())
          )
        );
        
        // Combine and deduplicate
        const seenIds = new Set<string>();
        const combinedResults: CardType[] = [];
        
        // Add enriched Algolia results
        enrichedResults.forEach(card => {
          if (!seenIds.has(card.id)) {
            seenIds.add(card.id);
            combinedResults.push(card);
          }
        });
        
        // Add private cards that weren't in Algolia
        privateCardsMatchingSearch.forEach(card => {
          if (!seenIds.has(card.id)) {
            seenIds.add(card.id);
            combinedResults.push(card);
          }
        });
        
        transformedSearchResults = combinedResults;
      } else {
        // Non-admin mode or no Firebase data: Use original transformation
        transformedSearchResults = searchResults.map((hit: any, index: number) => {
          const findValidId = () => {
            const candidates = [
              { name: 'objectID', value: hit.objectID },
              { name: 'id', value: hit.id }, 
              { name: '_id', value: hit._id },
              { name: 'dedupid', value: hit.dedupid },
            ];
            
            for (const candidate of candidates) {
              const value = candidate.value;
              const isValid = value && 
                             value !== '-' && 
                             value !== '' && 
                             value !== null && 
                             value !== undefined &&
                             typeof value === 'string' &&
                             value.length > 0;
              
              if (isValid) {
                return value;
              }
            }
            
            return `unknown_combined_${index}`;
          };
          
          const validId = findValidId();
          
          return {
            id: validId,
            dedupid: hit.dedupid || validId,
            category: hit.category || '',
            dayStamp: hit.dayStamp || '',
            pageTitle: hit.pageTitle || '',
            prompt: hit.prompt || '',
            response: hit.response || '',
            promptLen: hit.promptLen || 0,
            responseLen: hit.responseLen || 0,
            reltimeTimezero: hit.reltimeTimezero || 0,
            reltimeLast: hit.reltimeLast || 0,
            semanticSid: hit.semanticSid || '',
            sessionTitle: hit.sessionTitle || '',
            imageUrl: hit.imageUrl || '',
            isPrivate: false, // All Algolia results are public since only public documents are indexed
            isViewed: hit.isViewed || false,
            cardReviewed: hit.cardReviewed || false,
            _highlightResult: undefined,
          };
        });
      }

      // Then, get date-filtered cards using optimized range queries
      const dateCards: CardType[] = [];
      const dateRanges = groupDatesIntoRanges(state.selectedDates);
      
      for (const dateRange of dateRanges) {
        const startDateString = formatDateToYYYYMMDDForQuery(dateRange.start);
        const startPrefix = startDateString + '_';
        
        const nextDay = new Date(dateRange.end.getTime() + 24 * 60 * 60 * 1000);
        const endDateString = formatDateToYYYYMMDDForQuery(nextDay);
        const endPrefix = endDateString + '_';
        
        // Build query constraints for date cards
        const dateCardsQueryConstraints = [
          where('dayStamp', '>=', startPrefix),
          where('dayStamp', '<', endPrefix),
          orderBy('dayStamp', 'asc')
        ];

        // Add isPrivate filter for non-admin users
        if (!isAdmin) {
          dateCardsQueryConstraints.unshift(where('isPrivate', '==', false));
        }

        const cardsQuery = query(
          collection(db, 'cards'),
          ...dateCardsQueryConstraints
        );

        const querySnapshot = await getDocs(cardsQuery);
        
        querySnapshot.forEach((doc) => {
          const data = doc.data();
          dateCards.push({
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
      }

      // Combine results based on search mode
      let finalResults: CardType[] = [];
      
      if (state.searchMode === 'or') {
        // OR logic: combine search results and date cards
        const combinedCards = [...transformedSearchResults];
        
        // Add date cards that aren't already in search results
        dateCards.forEach(dateCard => {
          const isDuplicate = combinedCards.some(card => card.id === dateCard.id);
          if (!isDuplicate) {
            // Add the date card without _highlightResult property
            combinedCards.push({
              ...dateCard,
              isPrivate: dateCard.isPrivate || false,
              cardReviewed: dateCard.cardReviewed || false,
              _highlightResult: undefined
            });
          }
        });
        
        finalResults = combinedCards;
      } else {
        // AND logic: only include search results that are also in the selected dates
        const selectedDateStrings = state.selectedDates.map(date => formatDateToYYYYMMDDForQuery(date));
        
        finalResults = transformedSearchResults.filter((result: CardType) => {
          if (!result.dayStamp) return false;
          const resultDatePrefix = result.dayStamp.substring(0, 8); // YYYYMMDD
          return selectedDateStrings.includes(resultDatePrefix);
        });
      }

      // Sort by dayStamp
      finalResults.sort((a, b) => a.dayStamp.localeCompare(b.dayStamp));

      // Apply pagination based on current group index
      const startIndex = (state.currentGroupIndex - 1) * state.pageSize;
      const endIndex = startIndex + state.pageSize;
      const paginatedResults = finalResults.slice(startIndex, endIndex);

      updateCurrentCards(paginatedResults, finalResults.length);
    } catch (error) {
      setError('Failed to fetch combined results. Please try again later.');
    }
  }, [state.searchTerms, state.searchQuery, state.selectedDates, state.hasUserInteracted, state.currentGroupIndex, state.searchMode, state.pageSize, isAdmin, allFirebaseCards]);

  // Main effect to coordinate data fetching
  useEffect(() => {
    const tagFilters = state.activeFilters.filter(f => f.type === 'tag');
    const hasSearchTerms = state.searchTerms.length > 0 || (state.searchQuery && state.searchQuery.trim());

    if (state.isInitialLoad && !state.hasUserInteracted) {
      fetchInitialCards();
    } else if (hasSearchTerms && state.selectedDates.length > 0 && state.hasUserInteracted) {
      fetchCombinedResults();
    } else if (hasSearchTerms && tagFilters.length > 0) {
      fetchCombinedTagSearchResults();
    } else if (hasSearchTerms) {
      fetchSearchResults();
    } else if (tagFilters.length > 0) {
      fetchTagFilteredResults();
    } else if (state.selectedDates.length > 0 && state.hasUserInteracted) {
      fetchDateFilteredCards();
    } else {
      // No active filters, clear cards
      updateCurrentCards([], 0);
    }
  }, [
    state.isInitialLoad,
    state.hasUserInteracted,
    state.searchTerms,
    state.searchQuery,
    state.selectedDates,
    state.activeFilters,
    state.currentGroupIndex,
    state.searchMode,
    state.pageSize,
    fetchInitialCards,
    fetchSearchResults,
    fetchDateFilteredCards,
    fetchTagFilteredResults,
    fetchCombinedResults,
    fetchCombinedTagSearchResults,
    refreshTrigger
  ]);
};
