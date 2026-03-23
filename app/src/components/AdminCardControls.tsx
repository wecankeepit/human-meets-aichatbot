import React, { useState, useEffect } from 'react';
import { updateCardPrivacy, updateCardViewedStatus } from '../services/firestoreUpdates';
import { useAuth } from '../hooks/useAuth';
import { useStarredCards } from '../hooks/useStarredCards';

interface AdminCardControlsProps {
  cardId: string;
  dedupId: string;
  isPrivate: boolean;
  isViewed: boolean;
  sequenceNumber?: number; // Card-on-page number to display in admin mode
  onUpdate?: () => void; // Callback to refresh data after updates
  onSpecificCardUpdate?: (cardId: string, updates: { isPrivate?: boolean; isViewed?: boolean }) => void; // Callback to update specific card data
  hideStarButton?: boolean; // Option to hide the star button (e.g., when used in modal)
}

/**
 * AdminCardControls component for managing card privacy and viewed status
 * Provides checkbox controls for admin users to control card visibility and review tracking
 */
export const AdminCardControls: React.FC<AdminCardControlsProps> = ({
  cardId,
  dedupId,
  isPrivate,
  isViewed,
  sequenceNumber,
  onUpdate,
  onSpecificCardUpdate,
  hideStarButton = false
}) => {
  // @ts-ignore - isAdmin used conditionally in admin components
  const { isAdmin } = useAuth();
  
  // @ts-ignore - handleUpdate used for callback functionality  
  const handleUpdate = onUpdate || (() => {});
  const { toggleStar, isLoading: isStarLoading, isCardStarred } = useStarredCards();
  const [privacyLoading, setPrivacyLoading] = useState(false);
  const [viewedLoading, setViewedLoading] = useState(false);
  const [privacyError, setPrivacyError] = useState<string | null>(null);
  const [viewedError, setViewedError] = useState<string | null>(null);
  
  // Local state for immediate UI updates
  const [localIsPrivate, setLocalIsPrivate] = useState(isPrivate);
  const [localIsViewed, setLocalIsViewed] = useState(isViewed);

  // Check if card is starred
  const cardIsStarred = isCardStarred(dedupId);

  // Variables isAdmin and handleUpdate are referenced above with eslint-disable comments

  // Update local state when props change (after refresh)
  useEffect(() => {
    setLocalIsPrivate(isPrivate);
  }, [isPrivate, cardId]);

  useEffect(() => {
    setLocalIsViewed(isViewed);
  }, [isViewed, cardId]);



  const handlePrivacyCheckbox = async (checked: boolean) => {
    if (privacyLoading) return;
    
    // Update local state immediately for instant UI feedback
    setLocalIsPrivate(checked);
    setPrivacyLoading(true);
    setPrivacyError(null);
    
    try {
      await updateCardPrivacy(cardId, checked);
      // Call the card update callback to sync data immediately
      onSpecificCardUpdate?.(cardId, { isPrivate: checked });
      // Don't trigger full refresh - onSpecificCardUpdate handles the UI update
      // onUpdate?.(); // Removed to prevent infinite Firebase requests
    } catch (error) {
      // Revert local state on error
      setLocalIsPrivate(isPrivate);
      setPrivacyError(error instanceof Error ? error.message : 'Failed to update privacy status');
    } finally {
      setPrivacyLoading(false);
    }
  };

  const handleViewedCheckbox = async (checked: boolean) => {
    if (viewedLoading) return;
    
    // Update local state immediately for instant UI feedback
    setLocalIsViewed(checked);
    setViewedLoading(true);
    setViewedError(null);
    
    try {
      await updateCardViewedStatus(cardId, checked);
      // Call the card update callback to sync data immediately
      onSpecificCardUpdate?.(cardId, { isViewed: checked });
      // Don't trigger full refresh - onSpecificCardUpdate handles the UI update
      // onUpdate?.(); // Removed to prevent infinite Firebase requests
    } catch (error) {
      // Revert local state on error
      setLocalIsViewed(isViewed);
      setViewedError(error instanceof Error ? error.message : 'Failed to update viewed status');
    } finally {
      setViewedLoading(false);
    }
  };

  const handleCheckboxClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
  };

  const handleLabelClick = (e: React.MouseEvent) => {
    e.stopPropagation();
  };

  const handleStarToggle = async (e: React.MouseEvent) => {
    e.stopPropagation();
    await toggleStar(dedupId);
  };

  return (
    <div className="admin-controls" onClick={(e) => e.stopPropagation()}>
      <div className="flex items-center justify-between space-x-4">
        {/* Privacy Checkbox */}
        <div className="flex items-center space-x-2">
          <label className="flex items-center cursor-pointer" onClick={handleLabelClick}>
            <input
              type="checkbox"
              checked={localIsPrivate}
              onChange={(e) => handlePrivacyCheckbox(e.target.checked)}
              onClick={handleCheckboxClick}
              disabled={privacyLoading}
              className={`
                w-4 h-4 text-red-600 bg-gray-100 border-gray-300 rounded focus:ring-red-500 dark:focus:ring-red-600 dark:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600
                ${privacyLoading ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
              `}
              aria-label={`Mark card as ${localIsPrivate ? 'public' : 'private'}`}
            />
            <span className="text-xs text-gray-600 dark:text-gray-400 font-medium ml-2">
              Private
            </span>
          </label>
        </div>

        {/* Star Control - hidden when hideStarButton is true */}
        {!hideStarButton && (
          <div className="flex items-center space-x-2">
            <button
              onClick={handleStarToggle}
              disabled={isStarLoading}
              className={`p-1 rounded-full transition-colors duration-200 ${
                cardIsStarred
                  ? 'text-yellow-500 hover:text-yellow-600'
                  : 'text-gray-400 hover:text-yellow-400'
              } ${isStarLoading ? 'opacity-50 cursor-not-allowed' : 'hover:bg-gray-100 dark:hover:bg-gray-700'}`}
              title={cardIsStarred ? 'Remove from starred cards' : 'Add to starred cards'}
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
                  d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"
                />
              </svg>
            </button>
          </div>
        )}

        {/* Viewed Checkbox */}
        <div className="flex items-center space-x-2">
          <label className="flex items-center cursor-pointer" onClick={handleLabelClick}>
            <input
              type="checkbox"
              checked={localIsViewed}
              onChange={(e) => handleViewedCheckbox(e.target.checked)}
              onClick={handleCheckboxClick}
              disabled={viewedLoading}
              className={`
                w-4 h-4 text-green-600 bg-gray-100 border-gray-300 rounded focus:ring-green-500 dark:focus:ring-green-600 dark:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600
                ${viewedLoading ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
              `}
              aria-label={`Mark card as ${localIsViewed ? 'unviewed' : 'viewed'}`}
            />
            <span className="text-xs text-gray-600 dark:text-gray-400 font-medium ml-2">
              Viewed{sequenceNumber !== undefined ? ` ${sequenceNumber}` : ''}
            </span>
          </label>
        </div>
      </div>
      

      
      {/* Error messages - shown below checkboxes */}
      {(privacyError || viewedError) && (
        <div className="mt-2 space-y-1">
          {privacyError && (
            <div className="text-xs text-red-600 dark:text-red-400">
              {privacyError}
            </div>
          )}
          {viewedError && (
            <div className="text-xs text-red-600 dark:text-red-400">
              {viewedError}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

