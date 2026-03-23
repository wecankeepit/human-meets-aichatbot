import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Modal from './Modal';
import type { CardType } from '../types/card';

// This interface will be expanded to include all props needed by the Modal
interface ModalWrapperProps {
  allCards: CardType[];
  isAdmin: boolean;
  searchTerms: string[];
  imagesEnabled: 'none' | 'color' | 'b&w' | boolean;
  onCardUpdate: () => void;
  onSpecificCardUpdate: (cardId: string, updates: { isPrivate?: boolean; isViewed?: boolean }) => void;
  // ... other props will be added here
}

const ModalWrapper: React.FC<ModalWrapperProps> = (props) => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const [selectedCard, setSelectedCard] = useState<CardType | null>(null);

  useEffect(() => {
    if (slug) {
      const id = slug.split('-').pop();
      if (id) {
        const card = props.allCards.find(c => c.id === id);
        if (card) {
          setSelectedCard(card);
        } else {
          // If the card isn't found (e.g., still loading), wait. If allCards is populated and no card, then navigate.
          if (props.allCards.length > 0) {
            navigate('/');
          }
        }
      }
    } else {
      setSelectedCard(null);
    }
  }, [slug, props.allCards, navigate]);

  const handleClose = () => {
    navigate('/');
  };

  if (!selectedCard) {
    return null; // Render nothing if no card is selected or found
  }

  // The Modal component will need many more props passed down from App.tsx
  return (
    <Modal
      card={selectedCard}
      onClose={handleClose}
      isAdmin={props.isAdmin}
      searchTerms={props.searchTerms}
      imagesEnabled={props.imagesEnabled}
      onCardUpdate={props.onCardUpdate}
      onSpecificCardUpdate={props.onSpecificCardUpdate}
      // The rest of the props will be connected in the next step
      onNavigate={() => {}}
      canNavigatePrev={false}
      canNavigateNext={false}
      onTimelineNavigate={() => {}}
      showTimelineNavigation={false}
      showTimelinePrev={false}
      showTimelineNext={false}
      isLoadingTimelineCards={false}
      onCategoryClick={() => {}}
    />
  );
};

export default ModalWrapper;
