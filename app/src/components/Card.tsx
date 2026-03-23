
import React, { useRef, useEffect, useState, memo } from 'react';
import type { CardType } from '../types/card';
import { highlightText } from '../utils/highlightUtils';
import { calculateLineHeight, calculateMinHeight, checkTextOverflow, debouncedOverflowCheck, calculateCardHeight, isMobileView } from '../utils/textUtils';

import { useStarredCards } from '../hooks/useStarredCards';
import { useAuth } from '../hooks/useAuth';
import { useCardCommentCount } from '../hooks/useCardCommentsAdmin';
import CardComments from './CardComments';
import { generateCardUrl, copyToClipboard, showCopyNotification } from '../utils/urlUtils';


/**
 * Card component representing a single prompt-response pair
 * Based on SRS requirements: AC-02.1.1 - Initial Content Display
 * 
 * This component displays the prompt text from the card data.
 * For now, we ignore the imageUrl as specified in the requirements.
 */
interface CardProps {
  card: CardType;
  handleSelectCard: (card: CardType) => void;
  sequenceNumber?: number;
  searchTerms?: string[];
  imagesEnabled?: 'none' | 'color' | 'b&w' | boolean;
  isCarousel?: boolean;
  expandAllCards?: boolean; // Global expand all cards toggle
  onCardUpdate?: () => void; // Callback to refresh data after card updates
  onUserInteraction?: () => void; // Callback to mark user interaction
  onOverflowChange?: (cardId: string, isOverflowing: boolean) => void; // Callback when overflow state changes
}

const Card: React.FC<CardProps> = ({ card, handleSelectCard, sequenceNumber, searchTerms = [], imagesEnabled = 'b&w', isCarousel = false, expandAllCards = false, onCardUpdate: _onCardUpdate, onUserInteraction, onOverflowChange }) => {
  const contentRef = useRef<HTMLDivElement>(null);
  const overflowCheckCleanupRef = useRef<(() => void) | null>(null);
  const [isOverflowing, setIsOverflowing] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [, setLineHeight] = useState(24); // Default line height in pixels

  // Convert imagesEnabled to boolean for internal use
  const shouldShowImages = imagesEnabled === 'color' || imagesEnabled === 'b&w' || imagesEnabled === true;

  // Generate image URL based on the selected format
  const generateImageUrl = (dedupid: string, imageType: 'none' | 'color' | 'b&w' | boolean) => {
    if (imageType === 'color') {
      return `https://storage.googleapis.com/your-firebase-project-id.firebasestorage.app/images/DEDUPID-${dedupid}-image.png`;
    } else if (imageType === 'b&w') {
      return `https://storage.googleapis.com/your-firebase-project-id.firebasestorage.app/images/image_${dedupid}.png`;
    } else if (typeof imageType === 'string' && imageType !== 'none') {
      return `https://storage.googleapis.com/your-firebase-project-id.firebasestorage.app/images/DEDUPID-${dedupid}-image.png`;
    }
    return '';
  };
  const [minHeight, setMinHeight] = useState(96); // Default 4 lines * 24px
  const [isMobile, setIsMobile] = useState(false);

  // Star functionality
  const { toggleStar, isLoading: isStarLoading, isCardStarred } = useStarredCards();
  
  // Admin functionality
  const { isAdmin } = useAuth();
  const { commentCount, hasComments } = useCardCommentCount(card.id);



  // Check if card is starred using hook
  const cardIsStarred = isCardStarred(card.dedupid);

  // Use global expand all state if enabled, otherwise use local state
  const effectiveIsExpanded = expandAllCards || isExpanded;

  // For individual card expand arrows, we should consider both local and global expand state
  // This prevents arrows from showing when expandAllCards is true
  const shouldShowExpandArrow = isOverflowing && !effectiveIsExpanded;

  useEffect(() => {
    // Card data effect for potential future use
  }, [card.id, card.isViewed, card.isPrivate]);

  // Handle star toggle
  const handleStarToggle = async (e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent card selection when clicking star
    await toggleStar(card.dedupid);
  };

  // Handle share button click
  const handleShare = async (e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent card selection when clicking share
    const url = generateCardUrl(card);
    const success = await copyToClipboard(url);
    if (success) {
      showCopyNotification('Link copied to clipboard!');
    }
  };

  // Calculate line height and minimum height for 4 lines
  useEffect(() => {
    const updateLineHeight = () => {
      if (contentRef.current) {
        const calculatedLineHeight = calculateLineHeight(contentRef.current);
        const calculatedMinHeight = calculateMinHeight(contentRef.current, 4);
        
        setLineHeight(calculatedLineHeight);
        setMinHeight(calculatedMinHeight);
      }
    };

    const updateMobileState = () => {
      setIsMobile(isMobileView());
    };

    updateLineHeight();
    updateMobileState();
    
    // Recalculate on window resize
    const handleResize = () => {
      updateLineHeight();
      updateMobileState();
    };
    
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [card.id, imagesEnabled, card.imageUrl, isMobile]);

  useEffect(() => {
    // Cleanup previous overflow check
    if (overflowCheckCleanupRef.current) {
      overflowCheckCleanupRef.current();
      overflowCheckCleanupRef.current = null;
    }

    if (contentRef.current && minHeight > 0) {
      // Use debounced overflow detection with retry mechanism
      overflowCheckCleanupRef.current = debouncedOverflowCheck(
        contentRef.current,
        minHeight,
        (isContentOverflowing) => {
          setIsOverflowing(isContentOverflowing);
          onOverflowChange?.(card.id, isContentOverflowing);
        },
        5 // maxAttempts
      );

      // Set up MutationObserver to watch for content changes
      const observer = new MutationObserver((mutations) => {
        // If content changes (like images loading), recheck overflow
        mutations.forEach((mutation) => {
          if (mutation.type === 'childList' || mutation.type === 'characterData' ||
              (mutation.type === 'attributes' && mutation.attributeName === 'src')) {
            // Small delay to let the DOM update
            setTimeout(() => {
              if (contentRef.current && minHeight > 0) {
                const isContentOverflowing = checkTextOverflow(contentRef.current, minHeight);
                setIsOverflowing(isContentOverflowing);
                onOverflowChange?.(card.id, isContentOverflowing);
              }
            }, 50);
          }
        });
      });

      // Observe the content element and its subtree
      observer.observe(contentRef.current, {
        childList: true,
        characterData: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['src', 'style']
      });

      // Add ResizeObserver as a final fallback for content size changes
      let resizeObserver: ResizeObserver | null = null;
      if (window.ResizeObserver && contentRef.current) {
        resizeObserver = new ResizeObserver(() => {
          // If the content element itself resizes, recheck overflow
          setTimeout(() => {
            if (contentRef.current && minHeight > 0) {
              const isContentOverflowing = checkTextOverflow(contentRef.current, minHeight);
              setIsOverflowing(isContentOverflowing);
              onOverflowChange?.(card.id, isContentOverflowing);
            }
          }, 50);
        });
        resizeObserver.observe(contentRef.current);
      }

      // Store cleanup for observer
      const originalCleanup = overflowCheckCleanupRef.current;
      overflowCheckCleanupRef.current = () => {
        if (originalCleanup) originalCleanup();
        observer.disconnect();
        if (resizeObserver) resizeObserver.disconnect();
      };
    }

    return () => {
      if (overflowCheckCleanupRef.current) {
        overflowCheckCleanupRef.current();
        overflowCheckCleanupRef.current = null;
      }
    };
  }, [card.prompt, searchTerms, isExpanded, shouldShowImages, card.imageUrl, minHeight]);

  // Calculate card height based on current state
  const getCardHeight = () => {
    return calculateCardHeight(
      shouldShowImages && !!card.imageUrl,
      minHeight,
      effectiveIsExpanded,
      isMobile
    );
  };



  return (
    <div className="flex flex-col">
      <div
        className={`border border-gray-300 dark:border-gray-600 pt-3 pl-8 pr-8 pb-6 bg-white dark:bg-black cursor-pointer relative flex flex-col card-hover ${
          isCarousel ? 'animate-fade-in-up' : ''
        }`}
        onClick={() => handleSelectCard(card)}
        style={{
          height: getCardHeight(),
          animationDelay: isCarousel ? `${(sequenceNumber || 0) * 0.2}s` : undefined,
          animationFillMode: isCarousel ? 'both' : undefined,
          minHeight: getCardHeight(),
          position: 'relative' // Ensure relative positioning for gradient overlay
        }}
      >
        {/* Admin Comment Indicator - positioned in top-right corner */}
        {isAdmin && hasComments && (
          <div className="absolute top-2 right-2 z-30">
            <div className="bg-blue-500 text-white text-xs font-medium px-2 py-1 rounded-full shadow-sm flex items-center space-x-1 admin-comment-indicator">
              <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24">
                <path d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
              <span>{commentCount}</span>
            </div>
          </div>
        )}

      
      {/* Optimized image display with minimal logging */}
      {shouldShowImages && card.dedupid && (() => {
        // Generate the appropriate image URL based on the selected image type
        let finalUrl: string;

        if (imagesEnabled === 'color' || imagesEnabled === 'b&w') {
          finalUrl = generateImageUrl(card.dedupid, imagesEnabled);
        } else if (card.imageUrl && typeof card.imageUrl === 'string' && card.imageUrl.trim()) {
          // Fallback to the original card imageUrl for backward compatibility
          const trimmedUrl = card.imageUrl.trim();

          // Simple URL validation without console spam
          try {
            new URL(trimmedUrl);
            finalUrl = trimmedUrl;
          } catch {
            if (trimmedUrl.startsWith('/') || trimmedUrl.startsWith('./')) {
              finalUrl = trimmedUrl;
            } else {
              return null; // Invalid URL, skip silently
            }
          }
        } else {
          return null; // No valid image URL available
        }

        return (
          <div className="mb-3 card-image">
            <img
              src={finalUrl}
              alt={`Image for: ${card.prompt.substring(0, 50)}...`}
              className={`w-full object-cover opacity-90 ${isMobile ? 'h-24' : 'h-28'} ${
                imagesEnabled === 'b&w' ? 'dark:invert' : ''
              }`}
              loading={isCarousel ? "eager" : "lazy"}
              onError={(e) => {
                // Silently hide broken images without console spam
                e.currentTarget.style.display = 'none';
              }}
            />
          </div>
        );
      })()}
      
      {/* Display the prompt text as specified in AC-02.1.1 */}
      <div
        ref={contentRef}
        className={`text-lg font-medium text-gray-800 dark:text-gray-200 relative conversation-text card-content ${
          effectiveIsExpanded ? 'overflow-visible' : 'overflow-hidden'
        }`}
        style={!effectiveIsExpanded ? {
          display: '-webkit-box',
          WebkitLineClamp: 4,
          WebkitBoxOrient: 'vertical',
          overflow: 'hidden',
          height: `${minHeight}px`,
          minHeight: `${minHeight}px`,
          maxHeight: `${minHeight}px`,
          flexShrink: 0
        } : {}}
        dangerouslySetInnerHTML={{
          __html: highlightText(card.prompt, searchTerms)
        }}
      />

      {/* Sequence number - positioned at upper left of card */}
      {sequenceNumber !== undefined && (
        <div
          className="absolute top-2 z-20"
          style={{
            left: sequenceNumber < 10 ? '0.75rem' : sequenceNumber < 100 ? '0.5rem' : '0.25rem'
          }}
        >
          <div className="text-gray-600 dark:text-gray-400 text-sm font-medium sequence-number">
            {sequenceNumber}
          </div>
        </div>
      )}

      {/* Star button, share button, and comments button - positioned at bottom right of card */}
      <div className="absolute right-2 bottom-2 flex items-center gap-2 z-20 card-actions">
        {/* Star button */}
        <button
          onClick={handleStarToggle}
          disabled={isStarLoading}
          className={`transition-colors duration-200 mr-0 ${
            cardIsStarred
              ? 'text-yellow-500 hover:text-yellow-600'
              : 'text-gray-500 dark:text-gray-400 hover:text-yellow-400'
          } ${isStarLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
          title={cardIsStarred ? 'Remove from starred cards' : 'Add to starred cards'}
          style={{ background: 'transparent', border: 'none', padding: '0' }}
        >
          <svg
            className={`w-4 h-4 ${cardIsStarred ? 'fill-current' : 'fill-none'}`}
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"
            />
          </svg>
        </button>

        {/* Share button */}
        <button
          onClick={handleShare}
          className="text-gray-500 dark:text-gray-400 hover:text-blue-500 dark:hover:text-blue-400 transition-colors duration-200"
          title="Copy link to card"
          style={{ background: 'transparent', border: 'none', padding: '0' }}
        >
          <svg
            className="w-4 h-4"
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

        {/* Comments button */}
        <CardComments cardId={card.dedupid} isCompact={false} />
      </div>

      {/* Enhanced gradient fade indicator when content is clipped and not expanded */}
      {shouldShowExpandArrow && (
        <>
          {/* Gradient overlay for fade effect */}
          <div className="card-gradient-overlay absolute inset-x-0 bottom-0"></div>

          {/* Centered clickable expand arrow - positioned to straddle card outline */}
          <button
            className="card-expand-arrow absolute left-1/2 transform -translate-x-1/2 bottom-1 z-20 transition-colors cursor-pointer"
            onClick={(e) => {
              e.stopPropagation();
              setIsExpanded(true);
              onUserInteraction?.();
            }}
            title="Expand to show full content"
          >
            <svg
              className="w-4 h-4 text-gray-600 dark:text-gray-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 9l-7 7-7-7"
              />
            </svg>
          </button>
        </>
      )}

      {/* Collapse button when expanded */}
      {effectiveIsExpanded && !expandAllCards && (
        <div className="flex justify-center mt-2">
          <button 
            className="card-expand-arrow transition-colors cursor-pointer"
            onClick={(e) => {
              e.stopPropagation();
              setIsExpanded(false);
            }}
            title="Collapse content"
          >
            <svg 
              className="w-4 h-4 text-gray-600 dark:text-gray-400" 
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24"
            >
              <path 
                strokeLinecap="round" 
                strokeLinejoin="round" 
                strokeWidth={2} 
                d="M5 15l7-7 7 7" 
              />
            </svg>
          </button>
        </div>
      )}

    </div>


    </div>
  );
};

export default memo(Card);
