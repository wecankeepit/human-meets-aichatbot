import React, { useState, memo } from 'react';
import type { CardType } from '../types/card';

/**
 * Formats a dayStamp (YYYYMMDD_XXXX) into a readable date format
 * @param dayStamp - Format: "YYYYMMDD_XXXX"
 * @returns Formatted date string like "Sun Sep 7, 2025 (0001)"
 */
const formatDayStamp = (dayStamp: string): string => {
  if (!dayStamp || !dayStamp.includes('_')) return dayStamp;

  const [datePart, sequencePart] = dayStamp.split('_');

  if (datePart.length !== 8) return dayStamp;

  try {
    const year = parseInt(datePart.substring(0, 4));
    const month = parseInt(datePart.substring(4, 6)) - 1; // 0-based
    const day = parseInt(datePart.substring(6, 8));

    const date = new Date(year, month, day);
    const formattedDate = date.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });

    return `${formattedDate} (${sequencePart})`;
  } catch (error) {
    return dayStamp;
  }
};

import { highlightText } from '../utils/highlightUtils';
import { getModalImageUrl } from '../utils/imageUtils';
import { useStarredCards } from '../hooks/useStarredCards';
import CardComments from './CardComments';
import { AdminCardControls } from './AdminCardControls';
import { generateCardUrl, generatePermalinkUrl, copyToClipboard, showCopyNotification } from '../utils/urlUtils';

/**
 * Modal component for displaying expanded card details
 * Based on SRS requirements: US-02.2 - Expanded Card Modal
 * 
 * This component renders an overlay with the full details of a selected card,
 * including the prompt text and image URL.
 */
interface ModalProps {
  card: CardType;
  onClose: () => void;
  searchTerms?: string[];
  onNavigate?: (direction: 'prev' | 'next') => void;
  canNavigatePrev?: boolean;
  canNavigateNext?: boolean;
  sequenceNumber?: number;
  onCategoryClick?: (category: string) => void;
  onSessionTitleClick?: (sessionTitle: string) => void;
  imagesEnabled?: 'none' | 'color' | 'b&w' | boolean;
  // Timeline navigation props
  onTimelineNavigate?: (direction: 'prev' | 'next') => void;
  showTimelineNavigation?: boolean;
  showTimelinePrev?: boolean;
  showTimelineNext?: boolean;
  // Loading state for timeline navigation
  isLoadingTimelineCards?: boolean;
  // Admin controls props
  isAdmin?: boolean;
  onCardUpdate?: () => void;
  onSpecificCardUpdate?: (cardId: string, updates: { isPrivate?: boolean; isViewed?: boolean }) => void;
  // External navigation flag
  isExternalNavigation?: boolean;
}

const Modal: React.FC<ModalProps> = ({
  card,
  onClose,
  searchTerms = [],
  onNavigate,
  canNavigatePrev = false,
  canNavigateNext = false,
  sequenceNumber,
  onCategoryClick,
  onSessionTitleClick,
  imagesEnabled = 'b&w',
  // Timeline navigation props
  onTimelineNavigate,
  showTimelineNavigation = false,
  showTimelinePrev = false,
  showTimelineNext = false,
  isLoadingTimelineCards = false,
  // Admin controls props
  isAdmin = false,
  onCardUpdate,
  onSpecificCardUpdate,
  // External navigation flag
  isExternalNavigation = false
}) => {
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageError, setImageError] = useState(false);

  // Convert imagesEnabled to boolean for internal use
  const shouldShowImages = imagesEnabled === 'color' || imagesEnabled === 'b&w' || imagesEnabled === true;


  // Star functionality
  const { toggleStar, isLoading: isStarLoading, isCardStarred } = useStarredCards();
  const cardIsStarred = isCardStarred(card.dedupid);

  // Track when navigation should be fully configured
  // Only show timeline navigation labels after Firebase data has loaded
  const shouldShowTimelineNavigation = showTimelineNavigation && !isLoadingTimelineCards;
  const shouldShowTimelinePrev = showTimelinePrev && !isLoadingTimelineCards;
  const shouldShowTimelineNext = showTimelineNext && !isLoadingTimelineCards;

  // Direction-specific navigation checks for proper positioning
  const hasLeftCardArrow = onNavigate && canNavigatePrev;
  const hasRightCardArrow = onNavigate && canNavigateNext;
  const hasLeftTimelineArrow = shouldShowTimelineNavigation && shouldShowTimelinePrev;
  const hasRightTimelineArrow = shouldShowTimelineNavigation && shouldShowTimelineNext;

  // Determine when to separate arrows (when both exist in same direction)
  const shouldSeparateLeftArrows = hasLeftCardArrow && hasLeftTimelineArrow;
  const shouldSeparateRightArrows = hasRightCardArrow && hasRightTimelineArrow;

  // Handle star toggle
  const handleStarToggle = async (e: React.MouseEvent) => {
    e.stopPropagation();
    await toggleStar(card.dedupid);
  };

  // Handle share button click
  const handleShare = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const url = generateCardUrl(card);
    const success = await copyToClipboard(url);
    if (success) {
      showCopyNotification('Link copied to clipboard!');
    }
  };

  // Handle permalink button click
  const handlePermalink = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const url = generatePermalinkUrl(card);
    const success = await copyToClipboard(url);
    if (success) {
      showCopyNotification('Permalink copied to clipboard!');
    }
  };


  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-2 sm:p-4 md:p-8"
      onClick={onClose}
    >
      {/* Outer container for straddling elements */}
      <div className="relative">
        {/* Sequence number indicator - positioned outside modal container at top center */}
        {sequenceNumber !== undefined && (
          <div className="absolute -top-10 left-1/2 transform -translate-x-1/2 bg-white dark:bg-gray-900 text-black dark:text-white text-sm font-medium rounded-full w-8 h-8 flex items-center justify-center shadow-sm opacity-75 z-20">
            {sequenceNumber}
          </div>
        )}

                {/* Card Navigation arrows - positioned outside modal container */}
        {onNavigate && !isExternalNavigation && (
          <>
            {/* Left Arrow */}
            {canNavigatePrev && (
              <div className={`absolute -left-[30px] sm:-left-16 z-30 flex flex-col items-center ${
                shouldSeparateLeftArrows ? 'top-1/3 transform -translate-y-1/2' : 'top-1/2 transform -translate-y-1/2'
              }`}>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onNavigate('prev');
                  }}
                  className="modal-nav-button bg-gray-100 dark:bg-gray-900 rounded-full p-2 hover:bg-gray-200 dark:hover:bg-gray-800 transition-colors shadow-sm"
                  title="Previous card"
                >
                  <svg className="w-5 h-5 text-black dark:text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                </button>
                {shouldSeparateLeftArrows && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onNavigate('prev');
                    }}
                    className="modal-nav-button text-sm text-black dark:text-white font-semibold mt-2 bg-gray-100 dark:bg-gray-900 px-1 py-2 rounded-md shadow-sm flex flex-col leading-none hover:bg-gray-200 dark:hover:bg-gray-800 transition-colors cursor-pointer"
                    title="Previous card"
                  >
                    <span>c</span>
                    <span>a</span>
                    <span>r</span>
                    <span>d</span>
                  </button>
                )}
              </div>
            )}

            {/* Right Arrow */}
            {canNavigateNext && (
              <div className={`absolute -right-[30px] sm:-right-16 z-30 flex flex-col items-center ${
                shouldSeparateRightArrows ? 'top-1/3 transform -translate-y-1/2' : 'top-1/2 transform -translate-y-1/2'
              }`}>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onNavigate('next');
                  }}
                  className="modal-nav-button bg-gray-100 dark:bg-gray-900 rounded-full p-2 hover:bg-gray-200 dark:hover:bg-gray-800 transition-colors shadow-sm"
                  title="Next card"
                >
                  <svg className="w-5 h-5 text-black dark:text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>
                {shouldSeparateRightArrows && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onNavigate('next');
                    }}
                    className="modal-nav-button text-sm text-black dark:text-white font-semibold mt-2 bg-gray-100 dark:bg-gray-900 px-1 py-2 rounded-md shadow-sm flex flex-col leading-none hover:bg-gray-200 dark:hover:bg-gray-800 transition-colors cursor-pointer"
                    title="Next card"
                  >
                    <span>c</span>
                    <span>a</span>
                    <span>r</span>
                    <span>d</span>
                  </button>
                )}
              </div>
            )}
          </>
        )}

        {/* Modal content container */}
        <div 
          className="bg-white dark:bg-gray-900 rounded-xl p-4 sm:p-6 max-w-xs sm:max-w-lg md:max-w-2xl w-full max-h-[90vh] overflow-y-auto"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header with close button */}
          <div className="flex justify-between items-start mb-4">
            <h2 className="text-lg sm:text-xl md:text-2xl text-gray-900 dark:text-white">
              {card.pageTitle}
            </h2>
            <button
              onClick={onClose}
              className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 text-xl sm:text-2xl font-bold hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full w-6 h-6 sm:w-8 sm:h-8 flex items-center justify-center transition-colors"
            >
              ×
            </button>
          </div>

          {/* Image Display - Immediately under title when images are enabled */}
          {shouldShowImages && card.dedupid && (
            <div className="mb-6">
              <div className="relative">
                {!imageLoaded && !imageError && (
                  <div className="w-full h-64 bg-gray-200 dark:bg-gray-700 rounded-lg animate-pulse flex items-center justify-center">
                    <div className="text-gray-400 dark:text-gray-500">Loading image...</div>
                  </div>
                )}
                {imageError && (
                  <div className="w-full h-64 bg-gray-100 dark:bg-gray-700 rounded-lg flex items-center justify-center border-2 border-dashed border-gray-300 dark:border-gray-600">
                    <div className="text-gray-400 dark:text-gray-500">Image unavailable</div>
                  </div>
                )}
                {!imageError && (
                  <img
                    src={getModalImageUrl(card.dedupid, imagesEnabled, card.imageUrl)}
                    alt={`Image for: ${card.prompt.substring(0, 100)}...`}
                    className={`w-full max-h-96 object-contain rounded-lg transition-opacity duration-300 ${
                      imageLoaded ? 'opacity-100' : 'opacity-0'
                    } ${imagesEnabled === 'b&w' ? 'dark:invert' : ''}`}
                    onLoad={() => setImageLoaded(true)}
                    onError={() => setImageError(true)}
                  />
                )}
              </div>
            </div>
          )}

          {/* Card content */}
          <div className="space-y-4">
            {/* Prompt text */}
            <div>
              <div 
                className="text-gray-700 dark:text-gray-300 text-base leading-relaxed conversation-text"
                dangerouslySetInnerHTML={{ 
                  __html: (() => {
                    const highlighted = highlightText(card.prompt, searchTerms);
                    if (highlighted.startsWith('<p>')) {
                      return highlighted.replace(/^<p>/, '<p><strong class="text-gray-800 dark:text-gray-200">Human-to-AIChatBot.</strong> ');
                    } else {
                      return `<strong class="text-gray-800 dark:text-gray-200">Human-to-AIChatBot.</strong> ${highlighted}`;
                    }
                  })()
                }}
              />
            </div>

            {/* Response text */}
            <div>
              <div 
                className="text-gray-700 dark:text-gray-300 text-base leading-relaxed conversation-text"
                dangerouslySetInnerHTML={{ 
                  __html: (() => {
                    const highlighted = highlightText(card.response, searchTerms);
                    if (highlighted.startsWith('<p>')) {
                      return highlighted.replace(/^<p>/, '<p><strong class="text-gray-800 dark:text-gray-200">AIChatBot-to-Human.</strong> ');
                    } else {
                      return `<strong class="text-gray-800 dark:text-gray-200">AIChatBot-to-Human.</strong> ${highlighted}`;
                    }
                  })()
                }}
              />
            </div>

            {/* Metadata paragraph */}
            <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-600">
              <p className="text-xs text-gray-500 dark:text-gray-400">
                <span className="font-medium text-gray-600 dark:text-gray-300">Context window category {'>'} title:</span> {onCategoryClick ? (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onCategoryClick(card.category);
                      onClose();
                    }}
                    className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 transition-colors duration-200 underline cursor-pointer"
                    dangerouslySetInnerHTML={{ __html: highlightText(card.category, searchTerms) }}
                  />
                ) : (
                  <span dangerouslySetInnerHTML={{ __html: highlightText(card.category, searchTerms) }} />
                )} {'>'} {onSessionTitleClick ? (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onSessionTitleClick(card.sessionTitle);
                      onClose();
                    }}
                    className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 transition-colors duration-200 underline cursor-pointer"
                    dangerouslySetInnerHTML={{ __html: highlightText(card.sessionTitle, searchTerms) }}
                  />
                ) : (
                  <span dangerouslySetInnerHTML={{ __html: highlightText(card.sessionTitle, searchTerms) }} />
                )} | <span className="font-medium text-gray-600 dark:text-gray-300">Daystamp:</span> {formatDayStamp(card.dayStamp)} | <span className="font-medium text-gray-600 dark:text-gray-300">DedupID:</span> {card.dedupid}
              </p>
            </div>


          </div>

          {/* Admin Controls - only show in admin mode */}
          {isAdmin && (
            <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-600">
              <AdminCardControls
                cardId={card.id}
                dedupId={card.dedupid}
                isPrivate={card.isPrivate || false}
                isViewed={card.isViewed || false}
                sequenceNumber={sequenceNumber}
                onUpdate={onCardUpdate}
                onSpecificCardUpdate={onSpecificCardUpdate}
                hideStarButton={true}
              />
            </div>
          )}

          {/* Bottom controls - star button, share button, permalink button, comments button, and close button */}
          <div className="mt-4 sm:mt-6 flex flex-col sm:flex-row justify-between items-center gap-3 sm:gap-0">
            {/* Left side - Star, Share, Permalink, and Comments buttons */}
            <div className="flex items-center gap-2">
              {/* Star button */}
              <button
                onClick={handleStarToggle}
                disabled={isStarLoading}
                className={`p-2 rounded-full transition-colors duration-200 ${
                  cardIsStarred
                    ? 'text-yellow-500 hover:text-yellow-600 bg-yellow-50 dark:bg-yellow-900/20 hover:bg-yellow-100 dark:hover:bg-yellow-900/30'
                    : 'text-gray-400 hover:text-yellow-400 bg-gray-50 dark:bg-gray-700 hover:bg-gray-100 dark:hover:bg-gray-600'
                } ${isStarLoading ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                title={cardIsStarred ? 'Remove from starred cards' : 'Add to starred cards'}
              >
                <svg
                  className={`w-6 h-6 ${cardIsStarred ? 'fill-current' : 'fill-none'}`}
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"
                  />
                </svg>
              </button>

              {/* Share button */}
              <button
                onClick={handleShare}
                className="p-2 rounded-full transition-colors duration-200 text-gray-400 hover:text-blue-500 bg-gray-50 dark:bg-gray-700 hover:bg-blue-50 dark:hover:bg-blue-900/30 cursor-pointer"
                title="Copy link to card"
              >
                <svg
                  className="w-6 h-6"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.367 2.684 3 3 0 00-5.367-2.684z"
                  />
                </svg>
              </button>

              {/* Permalink button (JavaScript-only, invisible to search engines) */}
              <button
                onClick={handlePermalink}
                className="p-2 rounded-full transition-colors duration-200 text-gray-400 hover:text-green-500 bg-gray-50 dark:bg-gray-700 hover:bg-green-50 dark:hover:bg-green-900/30 cursor-pointer"
                title="Copy permalink to card"
              >
                <svg
                  className="w-6 h-6"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"
                  />
                </svg>
              </button>

              {/* Comments button */}
              <CardComments cardId={card.dedupid} isCompact={false} />
            </div>

            {/* Close button - right justified */}
            <button
              onClick={onClose}
              className="px-3 py-2 sm:px-4 sm:py-2 bg-gray-600 hover:bg-gray-700 text-white text-sm sm:text-base rounded-lg transition-colors duration-200 w-full sm:w-auto"
            >
              Close
            </button>
          </div>
        </div>

        {/* Timeline Navigation arrows - positioned outside modal container */}
        {shouldShowTimelineNavigation && onTimelineNavigate && !isExternalNavigation && (
          <>
            {/* Left Arrow - only show if timeline prev differs from card prev */}
            {shouldShowTimelinePrev && (
              <div className={`absolute -left-[30px] sm:-left-16 z-30 flex flex-col items-center ${
                shouldSeparateLeftArrows ? 'top-2/3 transform -translate-y-1/2' : 'top-1/2 transform -translate-y-1/2'
              }`}>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!isLoadingTimelineCards) {
                      onTimelineNavigate('prev');
                    }
                  }}
                  disabled={isLoadingTimelineCards}
                  className={`modal-nav-button bg-gray-100 dark:bg-gray-800 rounded-full p-2 transition-colors shadow-sm ${
                    isLoadingTimelineCards
                      ? 'opacity-50 cursor-not-allowed'
                      : 'hover:bg-gray-200 dark:hover:bg-gray-700'
                  }`}
                  title="Previous card (timeline navigation)"
                >
                  {isLoadingTimelineCards ? (
                    <svg className="w-5 h-5 text-gray-400 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                  ) : (
                    <svg className="w-5 h-5 text-black dark:text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                  )}
                </button>
                {shouldSeparateLeftArrows && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!isLoadingTimelineCards && onTimelineNavigate) {
                        onTimelineNavigate('prev');
                      }
                    }}
                    disabled={isLoadingTimelineCards}
                    className={`modal-nav-button text-sm text-black dark:text-white font-semibold mt-2 bg-gray-100 dark:bg-gray-900 px-1 py-2 rounded-md shadow-sm flex flex-col leading-none transition-colors ${
                      isLoadingTimelineCards
                        ? 'opacity-50 cursor-not-allowed'
                        : 'hover:bg-gray-200 dark:hover:bg-gray-800 cursor-pointer'
                    }`}
                    title={isLoadingTimelineCards ? "Loading..." : "Previous card (timeline navigation)"}
                  >
                    {isLoadingTimelineCards ? (
                      <>
                        <span>l</span>
                        <span>o</span>
                        <span>a</span>
                        <span>d</span>
                        <span>i</span>
                        <span>n</span>
                        <span>g</span>
                        <span>.</span>
                        <span>.</span>
                        <span>.</span>
                      </>
                    ) : (
                      <>
                        <span>t</span>
                        <span>i</span>
                        <span>m</span>
                        <span>e</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            )}

            {/* Right Arrow - only show if timeline next differs from card next */}
            {shouldShowTimelineNext && (
              <div className={`absolute -right-[30px] sm:-right-16 z-30 flex flex-col items-center ${
                shouldSeparateRightArrows ? 'top-2/3 transform -translate-y-1/2' : 'top-1/2 transform -translate-y-1/2'
              }`}>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!isLoadingTimelineCards) {
                      onTimelineNavigate('next');
                    }
                  }}
                  disabled={isLoadingTimelineCards}
                  className={`modal-nav-button bg-gray-100 dark:bg-gray-800 rounded-full p-2 transition-colors shadow-sm ${
                    isLoadingTimelineCards
                      ? 'opacity-50 cursor-not-allowed'
                      : 'hover:bg-gray-200 dark:hover:bg-gray-700'
                  }`}
                  title="Next card (timeline navigation)"
                >
                  {isLoadingTimelineCards ? (
                    <svg className="w-5 h-5 text-gray-400 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                  ) : (
                    <svg className="w-5 h-5 text-black dark:text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  )}
                </button>
                {shouldSeparateRightArrows && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!isLoadingTimelineCards && onTimelineNavigate) {
                        onTimelineNavigate('next');
                      }
                    }}
                    disabled={isLoadingTimelineCards}
                    className={`modal-nav-button text-sm text-black dark:text-white font-semibold mt-2 bg-gray-100 dark:bg-gray-900 px-1 py-2 rounded-md shadow-sm flex flex-col leading-none transition-colors ${
                      isLoadingTimelineCards
                        ? 'opacity-50 cursor-not-allowed'
                        : 'hover:bg-gray-200 dark:hover:bg-gray-800 cursor-pointer'
                    }`}
                    title={isLoadingTimelineCards ? "Loading..." : "Next card (timeline navigation)"}
                  >
                    {isLoadingTimelineCards ? (
                      <>
                        <span>l</span>
                        <span>o</span>
                        <span>a</span>
                        <span>d</span>
                        <span>i</span>
                        <span>n</span>
                        <span>g</span>
                        <span>.</span>
                        <span>.</span>
                        <span>.</span>
                      </>
                    ) : (
                      <>
                        <span>t</span>
                        <span>i</span>
                        <span>m</span>
                        <span>e</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default memo(Modal);
