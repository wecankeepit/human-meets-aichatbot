







import { useMemo } from 'react';
import type { CardType } from '../types/card';

/**
 * Custom hook for timeline navigation logic
 * Compares card navigation (within current page) vs timeline navigation (across all cards)
 */
export const useTimelineNavigation = (
  currentCard: CardType | null,
  currentPageCards: CardType[],
  allCards: CardType[],
  isAdmin: boolean = false
) => {
  // Filter timeline cards based on admin status (admin sees all cards, public sees non-private)
  const timelineCards = useMemo(() => {
    if (!allCards.length) return [];

    // Sort by dedupid numerically to ensure chronological order
    const sortedCards = [...allCards].sort((a, b) => parseInt(a.dedupid) - parseInt(b.dedupid));

    // Filter out private cards for non-admin users
    const filteredCards = !isAdmin ? sortedCards.filter(card => !card.isPrivate) : sortedCards;

    // If we have current page cards (search results) AND a modal is open (currentCard exists),
    // create a timeline that starts from the lowest dedupID on the page and continues forward
    if (currentPageCards.length > 0 && currentCard) {
      // Phase 1: Ensure both arrays are sorted by dedupID numerically (lowest first)
      const sortedTimeline = [...filteredCards].sort((a, b) => parseInt(a.dedupid) - parseInt(b.dedupid));
      const sortedPageCards = [...currentPageCards].sort((a, b) => parseInt(a.dedupid) - parseInt(b.dedupid));

      // Phase 2: Get starting point from first page card (now guaranteed to be the smallest)
      const firstPageDedupID = sortedPageCards[0].dedupid;

      // Phase 3: Binary search for truncation point - find leftmost index where dedupID >= firstPageDedupID
      let left = 0;
      let right = sortedTimeline.length - 1;
      let startIndex = sortedTimeline.length; // Default to end if not found

      while (left <= right) {
        const mid = Math.floor((left + right) / 2);
        const midDedupID = parseInt(sortedTimeline[mid].dedupid);
        const firstPageDedupIDNum = parseInt(firstPageDedupID);

        if (midDedupID < firstPageDedupIDNum) {
          left = mid + 1;
        } else {
          startIndex = mid;
          right = mid - 1;
        }
      }

      // Phase 4: Create truncated timeline starting from the found index
      const truncatedTimeline = startIndex < sortedTimeline.length
        ? sortedTimeline.slice(startIndex)
        : [];

      return truncatedTimeline;
    }

    return filteredCards;
  }, [allCards, isAdmin, currentPageCards.length, currentPageCards[0]?.id, currentCard?.id]);

      // Find current card position in timeline
  const timelineInfo = useMemo(() => {
    if (!currentCard || !timelineCards.length) {
      return {
        currentIndex: -1,
        hasPrev: false,
        hasNext: false,
        prevCard: null as CardType | null,
        nextCard: null as CardType | null
      };
    }

    const currentIndex = timelineCards.findIndex(card => card.dedupid === currentCard.dedupid);

    if (currentIndex === -1) {
      return {
        currentIndex: -1,
        hasPrev: false,
        hasNext: false,
        prevCard: null,
        nextCard: null
      };
    }

    return {
      currentIndex,
      hasPrev: currentIndex > 0,
      hasNext: currentIndex < timelineCards.length - 1,
      prevCard: currentIndex > 0 ? timelineCards[currentIndex - 1] : null,
      nextCard: currentIndex < timelineCards.length - 1 ? timelineCards[currentIndex + 1] : null
    };
  }, [currentCard, timelineCards.length, timelineCards[0]?.id]);

  // Find current card position in current page
  const pageInfo = useMemo(() => {
    if (!currentPageCards.length) {
      return {
        currentIndex: -1,
        hasPrev: false,
        hasNext: false,
        prevCard: null as CardType | null,
        nextCard: null as CardType | null
      };
    }

    const currentIndex = currentCard ? currentPageCards.findIndex(card => card.dedupid === currentCard.dedupid) : -1;

    // If current card is not in current page, card navigation should still work within the page
    // User can navigate from the beginning/end of the current page results
    if (currentIndex === -1) {
      // Card navigation is available if there are multiple cards on the page
      const hasMultipleCards = currentPageCards.length > 1;
      return {
        currentIndex: -1,
        hasPrev: hasMultipleCards, // Can navigate to first card
        hasNext: hasMultipleCards, // Can navigate to last card
        prevCard: hasMultipleCards ? currentPageCards[0] : null, // First card in page
        nextCard: hasMultipleCards ? currentPageCards[currentPageCards.length - 1] : null // Last card in page
      };
    }

    return {
      currentIndex,
      hasPrev: currentIndex > 0,
      hasNext: currentIndex < currentPageCards.length - 1,
      prevCard: currentIndex > 0 ? currentPageCards[currentIndex - 1] : null,
      nextCard: currentIndex < currentPageCards.length - 1 ? currentPageCards[currentIndex + 1] : null
    };
  }, [currentCard, currentPageCards.length, currentPageCards[0]?.id]);

  // Determine navigation differences
  const navigationComparison = useMemo(() => {
    if (!currentCard) {
      return {
        timelineDiffersFromPage: false,
        showTimelineNavigation: false,
        showCardNavigation: false,
        showTimelinePrev: false,
        showTimelineNext: false,
        // Timeline navigation data
        timelineCards,
        timelineInfo: {
          currentIndex: -1,
          hasPrev: false,
          hasNext: false,
          prevCard: null,
          nextCard: null
        },
        pageInfo: {
          currentIndex: -1,
          hasPrev: false,
          hasNext: false,
          prevCard: null,
          nextCard: null
        },
        navigationComparison: {
          timelineDiffersFromPage: false,
          showTimelineNavigation: false,
          showCardNavigation: false,
          showTimelinePrev: false,
          showTimelineNext: false
        }
      };
    }

    // Compare what cards would be shown by each navigation type
    const cardNavPrevCard = pageInfo.prevCard;
    const cardNavNextCard = pageInfo.nextCard;
    const timelineNavPrevCard = timelineInfo.prevCard;
    const timelineNavNextCard = timelineInfo.nextCard;



    // Check if navigation in each direction would show different cards
    // AND that the timeline navigation would actually provide meaningful different navigation
    // (not just going to a card that's already accessible via card navigation)
    const prevDifferent = cardNavPrevCard?.dedupid !== timelineNavPrevCard?.dedupid &&
                          // Don't show timeline prev if timeline prev card is already in current page
                          // (since card navigation can already reach it)
                          !currentPageCards.some(card => card.dedupid === timelineNavPrevCard?.dedupid);

    const nextDifferent = cardNavNextCard?.dedupid !== timelineNavNextCard?.dedupid &&
                          // Don't show timeline next if timeline next card is already in current page
                          // (since card navigation can already reach it)
                          !currentPageCards.some(card => card.dedupid === timelineNavNextCard?.dedupid);

    // Show timeline navigation arrows when they provide additional navigation beyond the current page

    // Show timeline navigation arrows ONLY if they differ from card navigation
    // The key insight: if card navigation and timeline navigation point to the same card,
    // then timeline navigation is not needed (the card is already accessible)
    const showTimelinePrev = prevDifferent && timelineInfo.hasPrev;
    const showTimelineNext = nextDifferent && timelineInfo.hasNext;

    // Show timeline navigation section if at least one direction differs from card navigation
    // Timeline navigation is only needed when it provides different cards than card navigation
    const timelineDiffersFromPage = prevDifferent || nextDifferent;
    const showTimelineNavigation = timelineDiffersFromPage;

    // Create navigation comparison object
    const navigationComparison = {
      timelineDiffersFromPage,
      showTimelineNavigation,
      showCardNavigation: currentPageCards.length > 1, // Card navigation available if multiple cards on page
      showTimelinePrev,
      showTimelineNext
    };

    return {
      // Timeline navigation data
      timelineCards,
      timelineInfo,
      pageInfo,
      navigationComparison,

      // Convenience getters - access directly to avoid any reference issues
      showTimelineNavigation,
      showCardNavigation: currentPageCards.length > 1,
      showTimelinePrev,
      showTimelineNext,
      timelineDiffersFromPage
    };
  }, [currentCard, timelineCards.length, timelineCards[0]?.id, currentPageCards.length, currentPageCards[0]?.id, allCards.length]);

  // Navigation functions
  const getTimelinePrevCard = () => {
    const info = currentCard ? timelineInfo : navigationComparison.timelineInfo;
    return info.prevCard;
  };
  const getTimelineNextCard = () => {
    const info = currentCard ? timelineInfo : navigationComparison.timelineInfo;
    return info.nextCard;
  };

  return {
    // Timeline navigation data
    timelineCards,
    timelineInfo: currentCard ? timelineInfo : navigationComparison.timelineInfo,
    pageInfo: currentCard ? pageInfo : navigationComparison.pageInfo,
    navigationComparison,

    // Navigation functions
    getTimelinePrevCard,
    getTimelineNextCard,

    // Convenience getters
    showTimelineNavigation: navigationComparison.showTimelineNavigation,
    showCardNavigation: navigationComparison.showCardNavigation,
    showTimelinePrev: navigationComparison.showTimelinePrev,
    showTimelineNext: navigationComparison.showTimelineNext,
    timelineDiffersFromPage: navigationComparison.timelineDiffersFromPage
  };
};
