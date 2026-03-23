import React, { useMemo, useState, useCallback, useEffect, memo } from 'react';
import Card from './Card';
import { AdminCardControls } from './AdminCardControls';
import type { CardType } from '../types/card';

/**
 * CardGrid component for displaying a list of cards
 * 
 * This component renders a grid layout containing multiple Card components,
 * grouped by sessionTitle with session titles displayed as delimiters.
 */
interface CardGridProps {
  cards: CardType[];
  handleSelectCard: (card: CardType) => void;
  showSessionTitles?: boolean;
  searchTerms?: string[];
  currentGroupIndex?: number;
  pageSize?: number; // Number of cards per page for sequence number calculation
  imagesEnabled?: 'none' | 'color' | 'b&w' | boolean;
  isCarousel?: boolean;
  isAnimating?: boolean;
  onCardUpdate?: () => void; // Callback to refresh data after card updates
  onSpecificCardUpdate?: (cardId: string, updates: { isPrivate?: boolean; isViewed?: boolean }) => void; // Callback to update specific card data
  expandAllCards?: boolean; // Global expand all cards toggle
  onUserInteraction?: () => void; // Callback to mark user interaction
  onOverflowChange?: (hasOverflowingCards: boolean) => void; // Callback when any card's overflow state changes
  isAdmin?: boolean; // Whether to show admin controls below each card
}



const CardGrid: React.FC<CardGridProps> = ({
  cards,
  handleSelectCard,
  showSessionTitles = true,
  searchTerms = [],
  currentGroupIndex = 1,
  pageSize = 50,
  imagesEnabled = 'b&w',
  isCarousel = false,
  isAnimating = false,
  onCardUpdate,
  onSpecificCardUpdate,
  expandAllCards = false,
  onUserInteraction,
  onOverflowChange,
  isAdmin = false
}) => {
  // Track which cards are overflowing - MUST come before any early returns
  const [overflowingCards, setOverflowingCards] = useState<Set<string>>(new Set());

  // Handle overflow change from individual cards
  const handleCardOverflowChange = useCallback((cardId: string, isOverflowing: boolean) => {
    setOverflowingCards(prev => {
      const newSet = new Set(prev);
      if (isOverflowing) {
        newSet.add(cardId);
      } else {
        newSet.delete(cardId);
      }
      return newSet;
    });
  }, []);

  // Notify parent when overflow state changes
  useEffect(() => {
    const hasAnyOverflowing = overflowingCards.size > 0;
    onOverflowChange?.(hasAnyOverflowing);
  }, [overflowingCards, onOverflowChange]);

  // Sort all cards by dayStamp first, then group by sessionTitle
  const cardGroups = useMemo(() => {
    // Cards are already filtered at the cardsToRender level, so no additional filtering needed here

    // First, sort all cards by dayStamp (earliest first)
    const sortedCards = [...cards].sort((a, b) => {
      // Handle cases where dayStamps might be missing or malformed
      if (!a.dayStamp || !a.dayStamp.trim()) return 1; // Put cards without dayStamps at the end
      if (!b.dayStamp || !b.dayStamp.trim()) return -1;
      return a.dayStamp.localeCompare(b.dayStamp);
    });
    
    // Then group by sessionTitle while maintaining chronological order
    const groups: { [key: string]: CardType[] } = {};
    
    sortedCards.forEach(card => {
      // Use semanticSid as fallback if sessionTitle is empty or indicates "no title"
      let sessionTitle = card.sessionTitle;
      
      // Check if sessionTitle is empty, null, or indicates "no title found"
      const isNoTitle = !sessionTitle || 
                       sessionTitle.trim() === '' || 
                       sessionTitle.toLowerCase().includes('no title') ||
                       sessionTitle.toLowerCase().includes('untitled');
      
      if (isNoTitle) {
        // Use semanticSid as the session identifier
        sessionTitle = card.semanticSid || 'Untitled Session';
      }
      
      // Final fallback if semanticSid is also empty
      if (!sessionTitle || sessionTitle.trim() === '') {
        sessionTitle = 'Untitled Session';
      }
      
      if (!groups[sessionTitle]) {
        groups[sessionTitle] = [];
      }
      groups[sessionTitle].push(card);
    });
    
    // Convert to array - sessions will already be in chronological order
    // since we sorted all cards first, the first card in each session determines session order
    return Object.entries(groups)
      .map(([sessionTitle, cards]) => ({ sessionTitle, cards }))
      .sort((a, b) => {
        // Get the earliest dayStamp from each session (first card since we sorted all cards)
        const aEarliest = a.cards.length > 0 && a.cards[0].dayStamp && a.cards[0].dayStamp.trim()
          ? a.cards[0].dayStamp
          : '';
        const bEarliest = b.cards.length > 0 && b.cards[0].dayStamp && b.cards[0].dayStamp.trim()
          ? b.cards[0].dayStamp
          : '';

        // Sort by earliest dayStamp (ascending), fallback to session title if no dayStamps
        if (aEarliest && bEarliest) {
          return aEarliest.localeCompare(bEarliest);
        } else if (aEarliest) {
          return -1; // a comes first
        } else if (bEarliest) {
          return 1; // b comes first
        } else {
          return a.sessionTitle.localeCompare(b.sessionTitle);
        }
      });
  }, [cards]);

  // Handle empty cards array - MUST come after all hooks
  if (!cards || cards.length === 0) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center text-gray-500 dark:text-gray-400">
          No cards available to display
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className={`max-w-7xl mx-auto space-y-8 transition-opacity duration-500 ${
        isAnimating ? 'opacity-30' : 'opacity-100'
      }`}>
        {showSessionTitles ? (
          // Show cards grouped by session titles
          (() => {
            let globalIndex = 0;
            return cardGroups.map((group) => (
              <div key={group.sessionTitle} className="space-y-[10px]">
                {/* Session title delimiter */}
                <div className="text-xs text-gray-700 dark:text-gray-300 font-medium uppercase tracking-wide pb-2">
                  {group.sessionTitle}
                </div>
                
                {/* Cards in this session */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {group.cards.map((card) => {
                    // Calculate global sequence number: (page-1) * pageSize + position + 1
                    const globalSequenceNumber = (currentGroupIndex - 1) * pageSize + globalIndex + 1;
                    globalIndex++;
                    return (
                      <div key={card.id} className="space-y-2">
                        <Card
                          card={card}
                          handleSelectCard={handleSelectCard}
                          sequenceNumber={globalSequenceNumber}
                          searchTerms={searchTerms}
                          imagesEnabled={imagesEnabled}
                          isCarousel={isCarousel}
                          expandAllCards={expandAllCards}
                          onCardUpdate={onCardUpdate}
                          onUserInteraction={onUserInteraction}
                          onOverflowChange={handleCardOverflowChange}
                        />
                        {isAdmin && (
                          <div className="mt-2">
                            <AdminCardControls
                              cardId={card.id}
                              dedupId={card.dedupid}
                              isPrivate={card.isPrivate || false}
                              isViewed={card.isViewed || false}
                              sequenceNumber={globalSequenceNumber}
                              onUpdate={onCardUpdate}
                              onSpecificCardUpdate={onSpecificCardUpdate}
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ));
          })()
        ) : (
          // Show cards in a simple grid without session titles
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {cards.map((card, index) => {
              // Calculate global sequence number: (page-1) * pageSize + position + 1
              const globalSequenceNumber = (currentGroupIndex - 1) * pageSize + index + 1;
              return (
                <div key={card.id} className="space-y-2">
                  <Card
                    card={card}
                    handleSelectCard={handleSelectCard}
                    sequenceNumber={globalSequenceNumber}
                    searchTerms={searchTerms}
                    imagesEnabled={imagesEnabled}
                    isCarousel={isCarousel}
                    expandAllCards={expandAllCards}
                    onCardUpdate={onCardUpdate}
                    onUserInteraction={onUserInteraction}
                    onOverflowChange={handleCardOverflowChange}
                  />
                  {isAdmin && (
                    <div className="mt-2">
                      <AdminCardControls
                        cardId={card.id}
                        dedupId={card.dedupid}
                        isPrivate={card.isPrivate || false}
                        isViewed={card.isViewed || false}
                        sequenceNumber={globalSequenceNumber}
                        onUpdate={onCardUpdate}
                        onSpecificCardUpdate={onSpecificCardUpdate}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default memo(CardGrid);
