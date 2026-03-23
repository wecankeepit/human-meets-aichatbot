import React, { useState } from 'react';
import { updateCardPrivacy, updateCardViewedStatus } from '../services/firestoreUpdates';
import type { CardType } from '../types/card';

interface BulkAdminControlsProps {
  cards: CardType[];
  onUpdate?: () => void; // Callback to refresh data after bulk operations
}

/**
 * BulkAdminControls component for managing privacy and viewed status of all cards on the page
 * Provides bulk action buttons for admin users to quickly manage multiple cards
 */
export const BulkAdminControls: React.FC<BulkAdminControlsProps> = ({
  cards,
  onUpdate
}) => {
  const [privacyLoading, setPrivacyLoading] = useState(false);
  const [viewedLoading, setViewedLoading] = useState(false);
  const [privacyError, setPrivacyError] = useState<string | null>(null);
  const [viewedError, setViewedError] = useState<string | null>(null);

  // Calculate current states
  const privateCards = cards.filter(card => card.isPrivate).length;
  const viewedCards = cards.filter(card => card.isViewed).length;
  // const unviewedCards = cards.filter(card => !card.isViewed).length;
  const totalCards = cards.length;

  const handleBulkPrivacyAction = async () => {
    if (privacyLoading || totalCards === 0) return;

    setPrivacyLoading(true);
    setPrivacyError(null);

    try {
      // If all cards are private, make them public; otherwise make them private
      const makePublic = privateCards === totalCards;
      const updatePromises = cards.map(card =>
        updateCardPrivacy(card.id, !makePublic)
      );

      await Promise.all(updatePromises);

      // Add a small delay to ensure database operations are fully committed
      // before triggering the UI refresh
      setTimeout(() => {
        // Call the update callback to refresh the data
        onUpdate?.();

        // Add another refresh after a brief moment to ensure all UI components update
        setTimeout(() => {
          onUpdate?.();
        }, 300);
      }, 200);
    } catch (error) {
      setPrivacyError(error instanceof Error ? error.message : 'Failed to update privacy status');
    } finally {
      setPrivacyLoading(false);
    }
  };

  const handleBulkViewedAction = async () => {
    if (viewedLoading || totalCards === 0) return;

    setViewedLoading(true);
    setViewedError(null);

    try {
      // If all cards are viewed, make them unviewed; otherwise make them viewed
      const makeUnviewed = viewedCards === totalCards;

      if (makeUnviewed) {
        // Make all cards unviewed
        const updatePromises = cards.map(card =>
          updateCardViewedStatus(card.id, false)
        );
        await Promise.all(updatePromises);
      } else {
        // Only update cards that are not already viewed
        const unviewedCardsList = cards.filter(card => !card.isViewed);
        const updatePromises = unviewedCardsList.map(card =>
          updateCardViewedStatus(card.id, true)
        );
        await Promise.all(updatePromises);
      }

      // Add a small delay to ensure database operations are fully committed
      // before triggering the UI refresh
      setTimeout(() => {
        // Call the update callback to refresh the data
        onUpdate?.();

        // Add another refresh after a brief moment to ensure all UI components update
        setTimeout(() => {
          onUpdate?.();
        }, 300);
      }, 200);
    } catch (error) {
      setViewedError(error instanceof Error ? error.message : 'Failed to update viewed status');
    } finally {
      setViewedLoading(false);
    }
  };

  if (totalCards === 0) {
    return null; // Don't show controls if there are no cards
  }

  return (
    <div className="flex items-center space-x-3">
      {/* Bulk Privacy Action */}
      <div className="flex items-center bg-gray-100 dark:bg-gray-700 rounded-full px-3 py-1">
        <button
          onClick={handleBulkPrivacyAction}
          disabled={privacyLoading}
          className={`
            text-xs font-medium transition-colors duration-200 focus:outline-none
            ${privacyLoading
              ? 'text-gray-400 cursor-not-allowed'
              : 'text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300 cursor-pointer'
            }
          `}
          title={privateCards === totalCards
            ? `Make all ${totalCards} cards public (all currently private)`
            : `Make all ${totalCards} cards private (${privateCards} currently private)`
          }
        >
          {privateCards === totalCards ? 'Set All to Public' : 'Set All to Private'}
        </button>
        <span className="text-xs text-gray-500 dark:text-gray-400 ml-2">
          {privateCards}/{totalCards}
        </span>
      </div>

      {/* Bulk Viewed Action */}
      <div className="flex items-center bg-gray-100 dark:bg-gray-700 rounded-full px-3 py-1">
        <button
          onClick={handleBulkViewedAction}
          disabled={viewedLoading}
          className={`
            text-xs font-medium transition-colors duration-200 focus:outline-none
            ${viewedLoading
              ? 'text-gray-400 cursor-not-allowed'
              : 'text-green-600 dark:text-green-400 hover:text-green-800 dark:hover:text-green-300 cursor-pointer'
            }
          `}
          title={viewedCards === totalCards
            ? `Make all ${totalCards} cards unviewed (all currently viewed)`
            : `Set all ${totalCards} cards to viewed (${viewedCards} already viewed)`
          }
        >
          {viewedCards === totalCards ? 'Set All to Unviewed' : 'Set All to Viewed'}
        </button>
        <span className="text-xs text-gray-500 dark:text-gray-400 ml-2">
          {viewedCards}/{totalCards}
        </span>
      </div>

      {/* Error messages */}
      {(privacyError || viewedError) && (
        <div className="text-xs text-red-600 dark:text-red-400">
          {privacyError && <div>{privacyError}</div>}
          {viewedError && <div>{viewedError}</div>}
        </div>
      )}
    </div>
  );
};
