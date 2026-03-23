import React, { useState } from 'react';
import { deleteAllCommentsForThread } from '../services/firestoreUpdates';
import { useCardCommentsAdmin } from '../hooks/useCardCommentsAdmin';
import type { CardType } from '../types/card';

interface BulkCommentAdminControlsProps {
  cards: CardType[]; // Cards currently displayed on the page
  onUpdate?: () => void; // Callback to refresh data after bulk operations
}

/**
 * BulkCommentAdminControls component for managing comments across multiple cards
 * Provides bulk action buttons for admin users to quickly manage comments
 */
export const BulkCommentAdminControls: React.FC<BulkCommentAdminControlsProps> = ({
  cards,
  onUpdate
}) => {
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [lastOperation, setLastOperation] = useState<string | null>(null);
  
  // Get comment statistics
  const { cardCommentStats, loading: statsLoading } = useCardCommentsAdmin();

  // Calculate stats for the current page's cards
  const currentPageStats = cards.map(card => ({
    ...card,
    commentStats: cardCommentStats[card.id] || { commentCount: 0, hasComments: false, threadId: `card-${card.id}` }
  }));

  const cardsWithCommentsOnThisPage = currentPageStats.filter(card => card.commentStats.hasComments).length;
  const totalCommentsOnThisPage = currentPageStats.reduce((sum, card) => sum + card.commentStats.commentCount, 0);
  const totalCards = cards.length;

  const handleDeleteAllComments = async () => {
    if (deleteLoading || totalCards === 0) return;

    const confirmed = window.confirm(
      `Are you sure you want to delete ALL comments from all ${totalCards} cards on this page? This action cannot be undone.`
    );

    if (!confirmed) return;

    setDeleteLoading(true);
    setDeleteError(null);
    setLastOperation(null);

    try {
      let totalDeleted = 0;
      
      const deletePromises = cards.map(async (card) => {
        const threadId = `card-${card.id}`;
        const deleted = await deleteAllCommentsForThread(threadId);
        return deleted;
      });

      const results = await Promise.all(deletePromises);
      totalDeleted = results.reduce((sum, count) => sum + count, 0);

      setLastOperation(`Deleted ${totalDeleted} comments from ${totalCards} cards`);

      // Add a small delay to ensure database operations are fully committed
      // before triggering the UI refresh
      setTimeout(() => {
        onUpdate?.();
        
        // Add another refresh after a brief moment to ensure all UI components update
        setTimeout(() => {
          onUpdate?.();
        }, 300);
      }, 200);
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : 'Failed to delete comments');
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleDeleteCommentsFromCardsWithComments = async () => {
    if (deleteLoading || cardsWithCommentsOnThisPage === 0) return;

    const confirmed = window.confirm(
      `Are you sure you want to delete ALL comments from the ${cardsWithCommentsOnThisPage} cards on this page that have comments? This action cannot be undone.`
    );

    if (!confirmed) return;

    setDeleteLoading(true);
    setDeleteError(null);
    setLastOperation(null);

    try {
      let totalDeleted = 0;
      
      const cardsWithCommentsOnly = currentPageStats.filter(card => card.commentStats.hasComments);

      const deletePromises = cardsWithCommentsOnly.map(async (card) => {
        const threadId = `card-${card.id}`;
        const deleted = await deleteAllCommentsForThread(threadId);
        return deleted;
      });

      const results = await Promise.all(deletePromises);
      totalDeleted = results.reduce((sum, count) => sum + count, 0);

      setLastOperation(`Deleted ${totalDeleted} comments from ${cardsWithCommentsOnly.length} cards`);

      // Add a small delay to ensure database operations are fully committed
      setTimeout(() => {
        onUpdate?.();
        
        setTimeout(() => {
          onUpdate?.();
        }, 300);
      }, 200);
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : 'Failed to delete comments');
    } finally {
      setDeleteLoading(false);
    }
  };

  if (statsLoading) {
    return (
      <div className="flex items-center gap-2">
        <div className="flex items-center space-x-1">
          <svg className="w-4 h-4 animate-spin text-blue-600" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <span className="text-xs text-gray-600 dark:text-gray-400">Loading comment stats...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* Comment Statistics */}
      <div className="text-xs text-gray-600 dark:text-gray-400 bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded">
        {cardsWithCommentsOnThisPage} of {totalCards} cards have comments ({totalCommentsOnThisPage} total)
      </div>

      {/* Delete All Comments Button */}
      <button
        onClick={handleDeleteAllComments}
        disabled={deleteLoading || totalCards === 0}
        className={`text-xs font-medium px-3 py-1 rounded transition-colors duration-200 ${
          deleteLoading
            ? 'bg-red-300 text-red-800 cursor-not-allowed'
            : 'bg-red-600 text-white hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500'
        }`}
        title={`Delete all comments from ${totalCards} cards on this page`}
      >
        {deleteLoading ? 'Deleting...' : `Delete All Comments (${totalCards})`}
      </button>

      {/* Delete Comments from Cards with Comments Button */}
      {cardsWithCommentsOnThisPage > 0 && (
        <button
          onClick={handleDeleteCommentsFromCardsWithComments}
          disabled={deleteLoading}
          className={`text-xs font-medium px-3 py-1 rounded transition-colors duration-200 ${
            deleteLoading
              ? 'bg-orange-300 text-orange-800 cursor-not-allowed'
              : 'bg-orange-600 text-white hover:bg-orange-700 focus:outline-none focus:ring-2 focus:ring-orange-500'
          }`}
          title={`Delete comments from ${cardsWithCommentsOnThisPage} cards that have comments`}
        >
          {deleteLoading ? 'Deleting...' : `Delete Comments (${cardsWithCommentsOnThisPage})`}
        </button>
      )}

      {/* Loading indicator */}
      {deleteLoading && (
        <div className="flex items-center space-x-1">
          <svg className="w-4 h-4 animate-spin text-red-600" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <span className="text-xs text-gray-600 dark:text-gray-400">Processing...</span>
        </div>
      )}

      {/* Success message */}
      {lastOperation && !deleteError && !deleteLoading && (
        <div className="text-xs text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-900/20 px-2 py-1 rounded">
          ✓ {lastOperation}
        </div>
      )}

      {/* Error message */}
      {deleteError && (
        <div className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 px-2 py-1 rounded">
          ⚠ {deleteError}
        </div>
      )}
    </div>
  );
};

export default BulkCommentAdminControls;
