import { useMemo, useCallback } from 'react';
import { formatDateToYYYYMMDD } from '../utils/calendarUtils';
import { parseTimestampString } from '../utils/dateUtils';
import type { CardType } from '../types/card';

/**
 * Custom hook for calendar synchronization logic
 * Based on Section F-04 of the SRS v4.0
 *
 * Performs client-side analysis of currently visible card timestamps
 * and provides data for calendar highlighting and auto-scrolling
 *
 * @param currentCards - Array of currently visible cards
 * @param carouselSelectedDate - Optional date selected by carousel for highlighting
 */
export const useCalendarSync = (currentCards: CardType[], carouselSelectedDate?: Date | null) => {

  // Extract and analyze dates from currently visible cards
  const currentCardDates = useMemo(() => {
    const dateSet = new Set<string>();

    // In carousel mode, only show the carousel-selected date
    if (carouselSelectedDate) {
      const selectedDateString = formatDateToYYYYMMDD(carouselSelectedDate);
      dateSet.add(selectedDateString);
      return dateSet;
    }

    // In user interaction mode, show dates from currently visible cards
    currentCards.forEach(card => {
      if (card.dayStamp && card.dayStamp.trim()) {
        try {
          const date = parseTimestampString(card.dayStamp);
          const dateString = formatDateToYYYYMMDD(date);
          dateSet.add(dateString);
        } catch (error) {
          // Skip invalid dayStamps
        }
      }
    });

    return dateSet;
  }, [currentCards, carouselSelectedDate]);

  // Calculate median date for auto-scrolling
  const medianDate = useMemo(() => {
    if (currentCardDates.size === 0) {
      return null;
    }

    const sortedDates = Array.from(currentCardDates).sort();
    const centerIndex = Math.floor(sortedDates.length / 2);
    const medianDateString = sortedDates[centerIndex];
    
    // Parse the median date string (format: YYYY-MM-DD)
    const [year, month, day] = medianDateString.split('-').map(Number);
    return new Date(year, month - 1, day); // month is 0-indexed
  }, [currentCardDates]);

  // Get date range for the currently visible cards
  const dateRange = useMemo(() => {
    if (currentCardDates.size === 0) {
      return { start: null, end: null };
    }

    const sortedDates = Array.from(currentCardDates).sort();
    const startDateString = sortedDates[0];
    const endDateString = sortedDates[sortedDates.length - 1];
    
    // Parse the date strings
    const [startYear, startMonth, startDay] = startDateString.split('-').map(Number);
    const [endYear, endMonth, endDay] = endDateString.split('-').map(Number);
    
    return {
      start: new Date(startYear, startMonth - 1, startDay),
      end: new Date(endYear, endMonth - 1, endDay)
    };
  }, [currentCardDates]);

  // Check if a specific date has cards currently visible
  const hasCurrentCards = useCallback((date: Date): boolean => {
    const dateString = formatDateToYYYYMMDD(date);
    return currentCardDates.has(dateString);
  }, [currentCardDates]);

  // Get the count of cards for a specific date
  const getCardCountForDate = useCallback((date: Date): number => {
    const dateString = formatDateToYYYYMMDD(date);
    let count = 0;
    
    currentCards.forEach(card => {
      if (card.dayStamp && card.dayStamp.trim()) {
        try {
          const cardDate = parseTimestampString(card.dayStamp);
          const cardDateString = formatDateToYYYYMMDD(cardDate);
          if (cardDateString === dateString) {
            count++;
          }
        } catch (error) {
          // Ignore parsing errors
        }
      }
    });
    
    return count;
  }, [currentCards]);

  return {
    currentCardDates,
    medianDate,
    dateRange,
    hasCurrentCards,
    getCardCountForDate,
    totalVisibleCards: currentCards.length,
    uniqueDates: currentCardDates.size,
  };
};
