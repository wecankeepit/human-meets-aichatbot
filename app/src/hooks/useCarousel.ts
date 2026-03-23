import { useState, useEffect, useCallback, useMemo } from 'react';
import type { CardType } from '../types/card';

interface UseCarouselProps {
  allCards: CardType[];
  fullCardArray?: CardType[];
  activeDates?: Set<string>;
  isUserInteracting: boolean;
  carouselInterval?: number; // in milliseconds
  onRefreshTrigger?: () => void; // Callback to trigger new random day fetch
  onSelectedDateChange?: (date: Date | null) => void; // Callback to notify when selected date changes
}

/**
 * Custom hook for managing carousel animation of random day card selections
 * Uses hybrid approach: Firebase for initial load, then internal data for performance
 * Automatically switches to internal data selection after full card array is loaded
 * Cycles through cards from randomly selected days until user interaction
 */
export const useCarousel = ({
  allCards,
  fullCardArray,
  activeDates,
  isUserInteracting,
  carouselInterval = 12000, // 12 seconds default
  onRefreshTrigger,
  onSelectedDateChange
}: UseCarouselProps) => {

  const [currentCarouselCards, setCurrentCarouselCards] = useState<CardType[]>([]);
  const [isAnimating, setIsAnimating] = useState(false);
  const [carouselIndex, setCarouselIndex] = useState(0);
  const [useInternalData, setUseInternalData] = useState(false);

  // Helper function to check if a card has a valid image URL
  const hasValidImageUrl = useCallback((card: CardType): boolean => {
    if (!card.imageUrl) return false;
    if (typeof card.imageUrl !== 'string') return false;
    const trimmedUrl = card.imageUrl.trim();
    if (!trimmedUrl) return false;

    // Check if it's a valid URL or relative path
    try {
      new URL(trimmedUrl);
      return true;
    } catch {
      // Check if it's a relative path
      return trimmedUrl.startsWith('/') || trimmedUrl.startsWith('./');
    }
  }, []);

  // Helper function to format date to YYYYMMDD string format for Firestore queries
  const formatDateToYYYYMMDDForQuery = useCallback((date: Date): string => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}${month}${day}`;
  }, []);

  // Select random day cards from internal data store
  const selectRandomDayFromInternal = useCallback((): { cards: CardType[], selectedDate: Date | null } => {
    if (!fullCardArray || !activeDates || activeDates.size === 0) {
      return { cards: allCards, selectedDate: null };
    }

    // Select a random date from active dates
    const activeDatesArray = Array.from(activeDates);
    const randomIndex = Math.floor(Math.random() * activeDatesArray.length);
    const randomDateString = activeDatesArray[randomIndex];


    // Parse the random date
    const [year, month, day] = randomDateString.split('-').map(Number);
    const randomDate = new Date(year, month - 1, day);

    // Create the date prefix for the selected date
    const selectedDateString = formatDateToYYYYMMDDForQuery(randomDate);
    const datePrefix = selectedDateString + '_';
    // Create proper end-of-day boundary for YYYYMMDD_XXXX format
    const nextDayString = formatDateToYYYYMMDDForQuery(new Date(randomDate.getTime() + 24 * 60 * 60 * 1000));
    const datePrefixEnd = nextDayString + '_';

    // Filter cards from the selected date
    const dayCards = fullCardArray.filter(card =>
      card.dayStamp >= datePrefix && card.dayStamp < datePrefixEnd
    );

    // Sort by dayStamp ascending
    dayCards.sort((a, b) => a.dayStamp.localeCompare(b.dayStamp));

    // Get additional cards chronologically forward to ensure we have enough options
    const additionalCards = fullCardArray.filter(card =>
      card.dayStamp >= datePrefixEnd
    );

    // Sort additional cards by dayStamp
    additionalCards.sort((a, b) => a.dayStamp.localeCompare(b.dayStamp));

    // Combine day cards with next 10 chronological cards for better selection pool
    const combinedCards = [...dayCards, ...additionalCards.slice(0, 10)];
    const sortedCombinedCards = combinedCards.sort((a, b) => a.dayStamp.localeCompare(b.dayStamp));

    // Filter combined cards with valid image URLs for carousel display
    const cardsWithImages = sortedCombinedCards.filter(hasValidImageUrl);

    // If no cards have valid images, return first 3 combined cards as fallback
    if (cardsWithImages.length === 0) {
      return { cards: sortedCombinedCards.slice(0, 3), selectedDate: randomDate };
    }

    // Return up to 3 cards with valid images from chronological pool
    const finalCards = cardsWithImages.slice(0, 3);

    return { cards: finalCards, selectedDate: randomDate };
  }, [fullCardArray, activeDates, allCards, hasValidImageUrl, formatDateToYYYYMMDDForQuery]);

  // Detect when full card array becomes available and switch to internal data
  useEffect(() => {
    if (fullCardArray && fullCardArray.length > 0 && !useInternalData) {
      setUseInternalData(true);
    }
  }, [fullCardArray, useInternalData]);

  // Generate carousel cards (Firebase or internal data)
  const generateCarouselCards = useCallback(() => {
    if (allCards.length === 0) {
      return { cards: [], selectedDate: null };
    }

    // Use internal data if available, otherwise use Firebase data
    if (useInternalData && fullCardArray) {
      const result = selectRandomDayFromInternal();
      // Notify about selected date change
      if (onSelectedDateChange) {
        onSelectedDateChange(result.selectedDate);
      }
      return result;
    }

    // Fallback to Firebase data with image filtering
    const cardsWithImages = allCards.filter(hasValidImageUrl);

    // If no cards have valid images, return original cards (fallback)
    if (cardsWithImages.length === 0) {
      return { cards: allCards.slice(0, 3), selectedDate: null };
    }

    // Return up to 3 cards with valid images
    return { cards: cardsWithImages.slice(0, 3), selectedDate: null };
  }, [allCards, hasValidImageUrl, useInternalData, fullCardArray, selectRandomDayFromInternal, onSelectedDateChange]);

  // Simple animate to new cards
  const animateToNewCards = useCallback(() => {
    if (isUserInteracting || allCards.length === 0) {
      return;
    }

    setIsAnimating(true);

    if (useInternalData && fullCardArray) {
      // Use internal data - generate new cards immediately
      const result = selectRandomDayFromInternal();
      setCurrentCarouselCards(result.cards);
      // Notify about selected date change
      if (onSelectedDateChange) {
        onSelectedDateChange(result.selectedDate);
      }
    } else {
      // Use Firebase - trigger new random day fetch
      if (onRefreshTrigger) {
        onRefreshTrigger();
      }
    }

    // Animation timing
    setTimeout(() => {
      setCarouselIndex(prev => prev + 1);

      // Fade in new cards
      setTimeout(() => {
        setIsAnimating(false);
      }, 300);
    }, 300);
  }, [isUserInteracting, allCards, useInternalData, fullCardArray, onRefreshTrigger, selectRandomDayFromInternal, onSelectedDateChange]);

  // Initialize carousel with first set of cards
  useEffect(() => {
    if (allCards.length > 0 && currentCarouselCards.length === 0) {
      const result = generateCarouselCards();
      setCurrentCarouselCards(result.cards);
    }
  }, [allCards, currentCarouselCards.length, generateCarouselCards]);

  // Update carousel cards when new random day data arrives (only when not using internal data)
  useEffect(() => {
    if (allCards.length > 0 && currentCarouselCards.length > 0 && !useInternalData) {
      const result = generateCarouselCards();
      setCurrentCarouselCards(result.cards);
    }
  }, [allCards, generateCarouselCards, useInternalData]);

  // Set up carousel interval
  useEffect(() => {
    if (isUserInteracting || allCards.length === 0) {
      return;
    }

    const interval = setInterval(() => {
      animateToNewCards();
    }, carouselInterval);

    return () => clearInterval(interval);
  }, [isUserInteracting, allCards.length, carouselInterval, animateToNewCards]);

  // Stop carousel when user starts interacting
  useEffect(() => {
    if (isUserInteracting) {
      setIsAnimating(false);
    }
  }, [isUserInteracting]);

  // Memoize the current carousel cards to prevent unnecessary re-renders
  const memoizedCarouselCards = useMemo(() => currentCarouselCards, [currentCarouselCards.length, currentCarouselCards[0]?.id, currentCarouselCards[1]?.id, currentCarouselCards[2]?.id]);

  const result = {
    currentCarouselCards: memoizedCarouselCards,
    isAnimating,
    carouselIndex,
    animateToNewCards
  };

  return result;
};
