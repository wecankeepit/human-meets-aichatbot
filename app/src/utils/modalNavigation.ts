/**
 * Stand-alone modal navigation function that handles page and timeline navigation logic
 * independently of the main application state.
 */

import type { CardType } from '../types/card';

export interface ModalNavigationState {
  // Pre-calculated arrays (expensive, calculated once)
  sortedPageArray: CardType[];
  sortedTimelineArray: CardType[];
  truncatedTimeline: CardType[];

  // Navigation state (updated on navigation)
  currentCardId: string;
  currentCard: CardType;

  // Page navigation state
  pageIndex: number;
  canNavigatePagePrev: boolean;
  canNavigatePageNext: boolean;
  pagePrevCard?: CardType;
  pageNextCard?: CardType;

  // Timeline navigation state
  timelineIndex: number;
  canNavigateTimelinePrev: boolean;
  canNavigateTimelineNext: boolean;
  timelinePrevCard?: CardType;
  timelineNextCard?: CardType;

  // Sequence information
  pageSequenceNumber?: number;
  timelineSequenceNumber?: number;

  // Boundary status
  isAtPageStart: boolean;
  isAtPageEnd: boolean;
  isAtTimelineStart: boolean;
  isAtTimelineEnd: boolean;
}

export interface ModalNavigationResult {
  // Page navigation (within current page)
  canNavigatePagePrev: boolean;
  canNavigatePageNext: boolean;
  pagePrevCard?: CardType;
  pageNextCard?: CardType;

  // Timeline navigation (across all cards)
  canNavigateTimelinePrev: boolean;
  canNavigateTimelineNext: boolean;
  timelinePrevCard?: CardType;
  timelineNextCard?: CardType;

  // Sequence information
  pageSequenceNumber?: number;
  timelineSequenceNumber?: number;

  // Boundary status
  isAtPageStart: boolean;
  isAtPageEnd: boolean;
  isAtTimelineStart: boolean;
  isAtTimelineEnd: boolean;

  // Full state for efficient updates
  navigationState?: ModalNavigationState;
}

export interface ModalNavigationOptions {
  enableTimelineNavigation?: boolean; // Default: true
  adminMode?: boolean; // Default: false - affects timeline boundary restrictions
  allowFallbackNavigation?: boolean; // Default: true - allows navigation when card not found
}

/**
 * Initializes modal navigation state with expensive calculations done once.
 * Call this when modal opens to set up the navigation arrays and initial state.
 *
 * @param pageArray - Current page cards in chronological order (by dedupid)
 * @param timelineArray - All available cards in chronological order (by dedupid)
 * @param currentCardId - ID of the currently selected card
 * @param options - Navigation options
 * @returns Complete navigation state for efficient updates
 */
export function initializeModalNavigation(
  pageArray: CardType[],
  timelineArray: CardType[],
  currentCardId: string,
  options: ModalNavigationOptions = {}
): ModalNavigationState {

  const {
    enableTimelineNavigation = true,
    adminMode = false,
    allowFallbackNavigation = true
  } = options;

  // ==========================================
  // SORT ARRAYS BY DEDUPID (CHRONOLOGICAL ORDER)
  // ==========================================

  // Sort page array by dedupid numerically for consistent navigation
  const sortedPageArray = [...pageArray].sort((a, b) => parseInt(a.dedupid) - parseInt(b.dedupid));

  // Sort timeline array by dedupid numerically for consistent navigation
  const sortedTimelineArray = [...timelineArray].sort((a, b) => parseInt(a.dedupid) - parseInt(b.dedupid));

  // ==========================================
  // TIMELINE TRUNCATION (EXPENSIVE OPERATION)
  // ==========================================

  // Create truncated timeline that matches page boundaries
  let truncatedTimeline = sortedTimelineArray;

  if (sortedPageArray.length > 0 && sortedTimelineArray.length > 0) {
    // Find the earliest and latest dedupIds in the page array
    const pageDedupIds = sortedPageArray.map(card => parseInt(card.dedupid));
    const minPageDedupId = Math.min(...pageDedupIds);
    const maxPageDedupId = Math.max(...pageDedupIds);

    // Find indices in timeline that match page boundaries
    let startIndex = 0;
    let endIndex = sortedTimelineArray.length - 1;

    // Binary search for start index (first card >= minPageDedupId)
    let left = 0;
    let right = sortedTimelineArray.length - 1;
    while (left <= right) {
      const mid = Math.floor((left + right) / 2);
      const midDedupId = parseInt(sortedTimelineArray[mid].dedupid);
      if (midDedupId < minPageDedupId) {
        left = mid + 1;
      } else {
        startIndex = mid;
        right = mid - 1;
      }
    }

    // Binary search for end index (last card <= maxPageDedupId)
    left = startIndex;
    right = sortedTimelineArray.length - 1;
    while (left <= right) {
      const mid = Math.floor((left + right) / 2);
      const midDedupId = parseInt(sortedTimelineArray[mid].dedupid);
      if (midDedupId <= maxPageDedupId) {
        endIndex = mid;
        left = mid + 1;
      } else {
        right = mid - 1;
      }
    }

    // Create truncated timeline
    truncatedTimeline = sortedTimelineArray.slice(startIndex, endIndex + 1);
  }

  // ==========================================
  // FIND CURRENT CARD
  // ==========================================

  const pageIndex = sortedPageArray.findIndex(card => card.id === currentCardId);
  let currentCard = truncatedTimeline.find(card => card.id === currentCardId);
  const timelineIndex = truncatedTimeline.findIndex(card => card.id === currentCardId);

  // Ensure we have the current card
  if (!currentCard && timelineIndex >= 0) {
    currentCard = truncatedTimeline[timelineIndex];
  }

  // ==========================================
  // CALCULATE NAVIGATION STATE
  // ==========================================

  // Page navigation boundary detection
  const isAtPageStart = pageIndex === 0;
  const isAtPageEnd = pageIndex === sortedPageArray.length - 1;
  const cardNotInPage = pageIndex === -1;

  // Page navigation capabilities
  let canNavigatePagePrev = false;
  let canNavigatePageNext = false;
  let pagePrevCard: CardType | undefined;
  let pageNextCard: CardType | undefined;

  if (sortedPageArray.length > 1) {
    if (cardNotInPage && allowFallbackNavigation) {
      // Fallback: find closest cards by dedupid when current card not in page
      const currentDedupId = parseInt(currentCard?.dedupid || '0');

      // Find the largest dedupId that is less than currentDedupId (for prev navigation)
      let bestPrevIndex = -1;
      let bestPrevDiff = Infinity;

      sortedPageArray.forEach((card, index) => {
        const cardDedupId = parseInt(card.dedupid);
        if (cardDedupId < currentDedupId) {
          const diff = currentDedupId - cardDedupId;
          if (diff < bestPrevDiff) {
            bestPrevDiff = diff;
            bestPrevIndex = index;
          }
        }
      });

      if (bestPrevIndex !== -1) {
        pagePrevCard = sortedPageArray[bestPrevIndex];
        canNavigatePagePrev = true;
      } else {
        // No previous cards, allow navigation to first card
        pagePrevCard = sortedPageArray[0];
        canNavigatePagePrev = true;
      }

      // Find the smallest dedupId that is greater than currentDedupId (for next navigation)
      let bestNextIndex = -1;
      let bestNextDiff = Infinity;

      sortedPageArray.forEach((card, index) => {
        const cardDedupId = parseInt(card.dedupid);
        if (cardDedupId > currentDedupId) {
          const diff = cardDedupId - currentDedupId;
          if (diff < bestNextDiff) {
            bestNextDiff = diff;
            bestNextIndex = index;
          }
        }
      });

      if (bestNextIndex !== -1) {
        pageNextCard = sortedPageArray[bestNextIndex];
        canNavigatePageNext = true;
      } else {
        // No next cards, allow navigation to last card
        pageNextCard = sortedPageArray[sortedPageArray.length - 1];
        canNavigatePageNext = true;
      }
    } else if (!cardNotInPage) {
      // Normal navigation within page
      canNavigatePagePrev = !isAtPageStart;
      canNavigatePageNext = !isAtPageEnd;

      if (canNavigatePagePrev) {
        pagePrevCard = sortedPageArray[pageIndex - 1];
      }
      if (canNavigatePageNext) {
        pageNextCard = sortedPageArray[pageIndex + 1];
      }
    }
  }

  // Timeline navigation
  const isAtTimelineStart = timelineIndex === 0;
  const isAtTimelineEnd = timelineIndex === truncatedTimeline.length - 1;

  let canNavigateTimelinePrev = false;
  let canNavigateTimelineNext = false;
  let timelinePrevCard: CardType | undefined;
  let timelineNextCard: CardType | undefined;

  if (enableTimelineNavigation && truncatedTimeline.length > 1) {
    if (adminMode) {
      // Admin mode: always allow timeline navigation when available
      canNavigateTimelinePrev = timelineIndex > 0;
      canNavigateTimelineNext = timelineIndex < truncatedTimeline.length - 1 && timelineIndex >= 0;
    } else {
      // Public mode: restrict at page boundaries
      canNavigateTimelinePrev = !isAtPageStart && timelineIndex > 0;
      canNavigateTimelineNext = !isAtPageEnd && timelineIndex < truncatedTimeline.length - 1 && timelineIndex >= 0;
    }

    if (canNavigateTimelinePrev && timelineIndex > 0) {
      timelinePrevCard = truncatedTimeline[timelineIndex - 1];
    }
    if (canNavigateTimelineNext && timelineIndex < truncatedTimeline.length - 1 && timelineIndex >= 0) {
      timelineNextCard = truncatedTimeline[timelineIndex + 1];
    }
  }

  // ==========================================
  // DEDUPLICATION LOGIC - Hide redundant arrows
  // ==========================================

  // Hide timeline arrows if they point to the same card as page arrows
  if (pagePrevCard?.id === timelinePrevCard?.id) {
    canNavigateTimelinePrev = false;
    timelinePrevCard = undefined;
  }

  if (pageNextCard?.id === timelineNextCard?.id) {
    canNavigateTimelineNext = false;
    timelineNextCard = undefined;
  }

  // ==========================================
  // SEQUENCE NUMBERS
  // ==========================================

  const pageSequenceNumber = (!cardNotInPage && sortedPageArray.length > 0)
    ? pageIndex + 1
    : undefined;

  const timelineSequenceNumber = (timelineIndex >= 0 && truncatedTimeline.length > 0)
    ? timelineIndex + 1
    : undefined;

  return {
    // Pre-calculated arrays
    sortedPageArray,
    sortedTimelineArray,
    truncatedTimeline,

    // Current state
    currentCardId,
    currentCard: currentCard!,

    // Page navigation state
    pageIndex,
    canNavigatePagePrev,
    canNavigatePageNext,
    pagePrevCard,
    pageNextCard,

    // Timeline navigation state
    timelineIndex,
    canNavigateTimelinePrev,
    canNavigateTimelineNext,
    timelinePrevCard,
    timelineNextCard,

    // Sequence information
    pageSequenceNumber,
    timelineSequenceNumber,

    // Boundary status
    isAtPageStart,
    isAtPageEnd,
    isAtTimelineStart,
    isAtTimelineEnd
  };
}

/**
 * Updates modal navigation state for a new card position.
 * This is the lightweight update function called during navigation.
 *
 * @param navigationState - The current navigation state
 * @param newCardId - ID of the new current card
 * @param options - Navigation options
 * @returns Updated navigation state
 */
export function updateModalNavigation(
  navigationState: ModalNavigationState,
  newCardId: string,
  options: ModalNavigationOptions = {}
): ModalNavigationState {

  const {
    adminMode = false,
    allowFallbackNavigation = true
  } = options;

  const {
    sortedPageArray,
    truncatedTimeline
  } = navigationState;

  // ==========================================
  // FIND NEW CURRENT CARD POSITION
  // ==========================================

  const newPageIndex = sortedPageArray.findIndex(card => card.id === newCardId);
  let newCard = truncatedTimeline.find(card => card.id === newCardId);
  const newTimelineIndex = truncatedTimeline.findIndex(card => card.id === newCardId);

  // Ensure we have the current card
  if (!newCard && newTimelineIndex >= 0) {
    newCard = truncatedTimeline[newTimelineIndex];
  }

  // ==========================================
  // UPDATE NAVIGATION STATE (LIGHTWEIGHT)
  // ==========================================

  // Page navigation boundary detection
  const isAtPageStart = newPageIndex === 0;
  const isAtPageEnd = newPageIndex === sortedPageArray.length - 1;
  const cardNotInPage = newPageIndex === -1;

  // Page navigation capabilities
  let canNavigatePagePrev = false;
  let canNavigatePageNext = false;
  let pagePrevCard: CardType | undefined;
  let pageNextCard: CardType | undefined;

  if (sortedPageArray.length > 1) {
    if (cardNotInPage && allowFallbackNavigation) {
      // Fallback: find closest cards by dedupid when current card not in page
      const currentDedupId = parseInt(newCard?.dedupid || '0');

      // Find the largest dedupId that is less than currentDedupId (for prev navigation)
      let bestPrevIndex = -1;
      let bestPrevDiff = Infinity;

      sortedPageArray.forEach((card, index) => {
        const cardDedupId = parseInt(card.dedupid);
        if (cardDedupId < currentDedupId) {
          const diff = currentDedupId - cardDedupId;
          if (diff < bestPrevDiff) {
            bestPrevDiff = diff;
            bestPrevIndex = index;
          }
        }
      });

      if (bestPrevIndex !== -1) {
        pagePrevCard = sortedPageArray[bestPrevIndex];
        canNavigatePagePrev = true;
      } else {
        // No previous cards, allow navigation to first card
        pagePrevCard = sortedPageArray[0];
        canNavigatePagePrev = true;
      }

      // Find the smallest dedupId that is greater than currentDedupId (for next navigation)
      let bestNextIndex = -1;
      let bestNextDiff = Infinity;

      sortedPageArray.forEach((card, index) => {
        const cardDedupId = parseInt(card.dedupid);
        if (cardDedupId > currentDedupId) {
          const diff = cardDedupId - currentDedupId;
          if (diff < bestNextDiff) {
            bestNextDiff = diff;
            bestNextIndex = index;
          }
        }
      });

      if (bestNextIndex !== -1) {
        pageNextCard = sortedPageArray[bestNextIndex];
        canNavigatePageNext = true;
      } else {
        // No next cards, allow navigation to last card
        pageNextCard = sortedPageArray[sortedPageArray.length - 1];
        canNavigatePageNext = true;
      }
    } else if (!cardNotInPage) {
      // Normal navigation within page
      canNavigatePagePrev = !isAtPageStart;
      canNavigatePageNext = !isAtPageEnd;

      if (canNavigatePagePrev) {
        pagePrevCard = sortedPageArray[newPageIndex - 1];
      }
      if (canNavigatePageNext) {
        pageNextCard = sortedPageArray[newPageIndex + 1];
      }
    }
  }

  // Timeline navigation
  const isAtTimelineStart = newTimelineIndex === 0;
  const isAtTimelineEnd = newTimelineIndex === truncatedTimeline.length - 1;

  let canNavigateTimelinePrev = false;
  let canNavigateTimelineNext = false;
  let timelinePrevCard: CardType | undefined;
  let timelineNextCard: CardType | undefined;

  if (truncatedTimeline.length > 1) {
    if (adminMode) {
      // Admin mode: always allow timeline navigation when available
      canNavigateTimelinePrev = newTimelineIndex > 0;
      canNavigateTimelineNext = newTimelineIndex < truncatedTimeline.length - 1 && newTimelineIndex >= 0;
    } else {
      // Public mode: restrict at page boundaries
      canNavigateTimelinePrev = !isAtPageStart && newTimelineIndex > 0;
      canNavigateTimelineNext = !isAtPageEnd && newTimelineIndex < truncatedTimeline.length - 1 && newTimelineIndex >= 0;
    }

    if (canNavigateTimelinePrev && newTimelineIndex > 0) {
      timelinePrevCard = truncatedTimeline[newTimelineIndex - 1];
    }
    if (canNavigateTimelineNext && newTimelineIndex < truncatedTimeline.length - 1 && newTimelineIndex >= 0) {
      timelineNextCard = truncatedTimeline[newTimelineIndex + 1];
    }
  }

  // ==========================================
  // DEDUPLICATION LOGIC - Hide redundant arrows
  // ==========================================

  // Hide timeline arrows if they point to the same card as page arrows
  if (pagePrevCard?.id === timelinePrevCard?.id) {
    canNavigateTimelinePrev = false;
    timelinePrevCard = undefined;
  }

  if (pageNextCard?.id === timelineNextCard?.id) {
    canNavigateTimelineNext = false;
    timelineNextCard = undefined;
  }

  // ==========================================
  // SEQUENCE NUMBERS
  // ==========================================

  const pageSequenceNumber = (!cardNotInPage && sortedPageArray.length > 0)
    ? newPageIndex + 1
    : undefined;

  const timelineSequenceNumber = (newTimelineIndex >= 0 && truncatedTimeline.length > 0)
    ? newTimelineIndex + 1
    : undefined;

  return {
    ...navigationState,

    // Update current state
    currentCardId: newCardId,
    currentCard: newCard!,

    // Update page navigation state
    pageIndex: newPageIndex,
    canNavigatePagePrev,
    canNavigatePageNext,
    pagePrevCard,
    pageNextCard,

    // Update timeline navigation state
    timelineIndex: newTimelineIndex,
    canNavigateTimelinePrev,
    canNavigateTimelineNext,
    timelinePrevCard,
    timelineNextCard,

    // Update sequence information
    pageSequenceNumber,
    timelineSequenceNumber,

    // Update boundary status
    isAtPageStart,
    isAtPageEnd,
    isAtTimelineStart,
    isAtTimelineEnd
  };
}

/**
 * Creates modal navigation capabilities for a given card within page and timeline contexts.
 * This is the original function - kept for backward compatibility.
 *
 * @param pageArray - Current page cards in chronological order (by dedupid)
 * @param timelineArray - All available cards in chronological order (by dedupid)
 * @param currentCardId - ID of the currently selected card
 * @param options - Navigation options
 * @returns Navigation result with capabilities and target cards
 */
export function createModalNavigation(
  pageArray: CardType[],
  timelineArray: CardType[],
  currentCardId: string,
  options: ModalNavigationOptions = {}
): ModalNavigationResult {

  // Initialize the navigation state (expensive operation)
  const navigationState = initializeModalNavigation(pageArray, timelineArray, currentCardId, options);

  // Extract the navigation results from the state
  const {
    canNavigatePagePrev,
    canNavigatePageNext,
    pagePrevCard,
    pageNextCard,
    canNavigateTimelinePrev,
    canNavigateTimelineNext,
    timelinePrevCard,
    timelineNextCard,
    pageSequenceNumber,
    timelineSequenceNumber,
    isAtPageStart,
    isAtPageEnd,
    isAtTimelineStart,
    isAtTimelineEnd
  } = navigationState;

  return {
    canNavigatePagePrev,
    canNavigatePageNext,
    pagePrevCard,
    pageNextCard,
    canNavigateTimelinePrev,
    canNavigateTimelineNext,
    timelinePrevCard,
    timelineNextCard,
    pageSequenceNumber,
    timelineSequenceNumber,
    isAtPageStart,
    isAtPageEnd,
    isAtTimelineStart,
    isAtTimelineEnd,
    navigationState
  };
}