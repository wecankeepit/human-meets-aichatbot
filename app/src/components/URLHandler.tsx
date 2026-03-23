import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import type { CardType } from '../types/card';
import { useDirectCardFetch } from '../hooks/useDirectCardFetch';

interface URLHandlerProps {
  allCards: CardType[];
  selectedCard: CardType | null;
  setSelectedCard: (card: CardType | null) => void;
  isAdmin?: boolean;
  onExternalNavigation?: () => void;
}

const URLHandler: React.FC<URLHandlerProps> = ({ allCards, selectedCard, setSelectedCard, isAdmin = false, onExternalNavigation }) => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  
  // State to track which card ID we're currently fetching to avoid duplicates
  const [fetchingCardId, setFetchingCardId] = useState<string | null>(null);
  const currentRequestId = useRef<string | null>(null);
  
  // Track when we're in modal navigation mode to skip URL->State logic
  const isInternalNavigation = useRef<boolean>(false);

  // Prevent infinite loops by tracking processing state
  const isProcessingStateChange = useRef<boolean>(false);
  
  // Direct card fetch hook for immediate loading
  const { fetchCardById, loading: directFetchLoading } = useDirectCardFetch(isAdmin);

  // Effect 1: URL -> State (handles initial load and browser back/forward ONLY)
  useEffect(() => {
    // Prevent infinite loops
    if (isProcessingStateChange.current) {
      return;
    }

    // Skip URL -> State logic during internal navigation (modal next/prev)
    if (isInternalNavigation.current) {
      isInternalNavigation.current = false;
      return;
    }

    // Skip processing if we're navigating to home and selectedCard is already null
    // This prevents conflicts during modal close operations
    if (!slug && location.pathname === '/' && !selectedCard) {
      return;
    }

    // Only skip processing if we recently had a selectedCard but it became null
    // This prevents re-processing during modal close, but allows initial URL load
    if (slug && location.pathname.startsWith('/card/') && !selectedCard && currentRequestId.current) {
      return;
    }

    if (slug) {
      // Check if this is an .html URL with permalink parameter - don't redirect
      const urlParams = new URLSearchParams(location.search);
      const hasPermalinkParam = urlParams.has('permalink') || urlParams.has('static');

      // If permalink parameter is present, let PermalinkHandler handle it
      if (hasPermalinkParam) {
        return;
      }

      if (slug.endsWith('.html') && !hasPermalinkParam) {
        const cleanSlug = slug.replace(/\.html$/, '');
        navigate(`/card/${cleanSlug}`, { replace: true });
        return;
      }

            const id = slug.split('-').pop();
      if (id) {
        // Check if we already have the correct card selected
        if (selectedCard && selectedCard.id === id) {
          return;
        }

        // Try direct fetch first - this is MUCH faster than waiting for allCards
        if (id !== fetchingCardId && id !== currentRequestId.current) {
          currentRequestId.current = id;
          setFetchingCardId(id);
          isProcessingStateChange.current = true;

          fetchCardById(id).then(card => {
            // Only update if this is still the current request
            if (currentRequestId.current === id) {
              if (card) {
                setSelectedCard(card);
                onExternalNavigation?.(); // Mark as external navigation
              } else {
                // Card not found via direct fetch, fallback to allCards if available
                if (allCards.length > 0) {
                  const cardFromUrl = allCards.find(c => c.id === id);
                  if (cardFromUrl) {
                    setSelectedCard(cardFromUrl);
                    onExternalNavigation?.(); // Mark as external navigation
                  }
                }
              }
              setFetchingCardId(null);
              currentRequestId.current = null;
              isProcessingStateChange.current = false;
            }
          });
        }

        // Fallback: if allCards is available and we haven't found the card yet
        if (allCards.length > 0 && !fetchingCardId && !directFetchLoading) {
          const cardFromUrl = allCards.find(c => c.id === id);
          if (cardFromUrl) {
            isProcessingStateChange.current = true;
            setSelectedCard(cardFromUrl);
            onExternalNavigation?.(); // Mark as external navigation
            isProcessingStateChange.current = false;
          }
        }
      }
    } else if (location.pathname === '/') {
      isProcessingStateChange.current = true;
      setSelectedCard(null);
      setFetchingCardId(null);
      currentRequestId.current = null;
      isProcessingStateChange.current = false;
    }
  }, [slug, allCards, setSelectedCard, fetchCardById, fetchingCardId, directFetchLoading, location.pathname]);

  // Effect 2: State -> URL (handles opening modal via clicks and modal navigation)
  useEffect(() => {
    // Prevent infinite loops
    if (isProcessingStateChange.current) {
      return;
    }

    if (selectedCard) {
      // Generate a fallback slug if none exists
      const cardSlug = selectedCard.slug || slugify(selectedCard.pageTitle) || 'untitled';
      const expectedSlug = `${cardSlug}-${selectedCard.id}`;

      // Check if the current slug param is different
      if (slug !== expectedSlug) {
        // Mark as internal navigation to prevent URL->State logic from running
        isInternalNavigation.current = true;
        isProcessingStateChange.current = true;
        navigate(`/card/${expectedSlug}`, { replace: true });
        // Reset processing flag after navigation
        setTimeout(() => {
          isProcessingStateChange.current = false;
        }, 0);
      }
    }
    // Note: Modal close navigation is handled in the modal's onClose handler
  }, [selectedCard, slug]); // Removed navigate from dependencies as it's stable

  // Helper function to generate slugs (same logic as the script)
  const slugify = (text: string): string => {
    if (!text) return 'untitled';
    return text
      .toString()
      .toLowerCase()
      .trim()
      .replace(/\s+/g, '-')
      .replace(/[^\w\-]+/g, '')
      .replace(/\-\-+/g, '-')
      .replace(/^-+/, '')
      .replace(/-+$/, '');
  };

  return null; // This component does not render anything
};

export default URLHandler;
