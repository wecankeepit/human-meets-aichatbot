import React, { useState, useRef, useEffect } from 'react';
import { useGlobalCommentsAdmin, type CommentWithCardInfo } from '../hooks/useGlobalCommentsAdmin';
import { deleteComment } from '../services/firestoreUpdates';
import { useAuth } from '../hooks/useAuth';

interface GlobalCommentManagerProps {
  isOpen: boolean;
  onClose: () => void;
}

/**
 * GlobalCommentManager component for centralized comment moderation
 * Shows all comments across the system with individual delete functionality
 */
export const GlobalCommentManager: React.FC<GlobalCommentManagerProps> = ({
  isOpen,
  onClose
}) => {
  const { isAdmin } = useAuth();
  const { allComments, totalCommentsCount, loading, error } = useGlobalCommentsAdmin();
  
  const [deletingComments, setDeletingComments] = useState<Set<string>>(new Set());
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [searchFilter, setSearchFilter] = useState('');
  
  const modalRef = useRef<HTMLDivElement>(null);

  // Handle click outside to close modal
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (isOpen && 
          modalRef.current && 
          !modalRef.current.contains(event.target as Node)) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isOpen, onClose]);

  // Handle escape key to close modal
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isOpen) {
        onClose();
      }
    };

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isOpen, onClose]);

  const handleDeleteComment = async (commentId: string) => {
    if (deletingComments.has(commentId)) return;
    
    setDeletingComments(prev => new Set(prev.add(commentId)));
    setDeleteError(null);
    
    try {
      await deleteComment(commentId);
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Failed to delete comment');
    } finally {
      setDeletingComments(prev => {
        const newSet = new Set(prev);
        newSet.delete(commentId);
        return newSet;
      });
    }
  };

  const formatDate = (timestamp: any) => {
    if (!timestamp) return '';

    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getDisplayName = (comment: CommentWithCardInfo) => {
    return comment.userName || (comment.userId ? 'Verified User' : 'Anonymous');
  };

  // Filter comments based on search
  const filteredComments = allComments.filter(comment => 
    searchFilter === '' || 
    comment.text.toLowerCase().includes(searchFilter.toLowerCase()) ||
    comment.cardId.toLowerCase().includes(searchFilter.toLowerCase()) ||
    getDisplayName(comment).toLowerCase().includes(searchFilter.toLowerCase())
  );

  // Don't render if not admin
  if (!isAdmin) return null;

  // Don't render if not open
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <div 
        ref={modalRef}
        className="bg-white dark:bg-gray-900 rounded-lg shadow-xl w-full max-w-4xl mx-4 max-h-[90vh] overflow-hidden flex flex-col"
      >
        {/* Header */}
        <div className="flex justify-between items-center p-4 border-b border-gray-200 dark:border-gray-600">
          <div className="flex items-center space-x-3">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
              Comment Moderation
            </h2>
            <div className="bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 px-3 py-1 rounded-full text-sm font-medium">
              {totalCommentsCount} total comments
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 p-1 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Search Filter */}
        <div className="p-4 border-b border-gray-200 dark:border-gray-600">
          <div className="relative">
            <input
              type="text"
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
              placeholder="Search comments by text, card ID, or user..."
              className="w-full px-4 py-2 pl-10 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
            />
            <svg className="w-5 h-5 text-gray-400 absolute left-3 top-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          {searchFilter && (
            <div className="mt-2 text-sm text-gray-600 dark:text-gray-400">
              Showing {filteredComments.length} of {totalCommentsCount} comments
            </div>
          )}
        </div>

        {/* Comments List */}
        <div className="flex-1 overflow-y-auto">
          {loading && (
            <div className="p-8 text-center">
              <div className="flex items-center justify-center space-x-2">
                <svg className="w-6 h-6 animate-spin text-blue-600" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <span className="text-gray-600 dark:text-gray-400">Loading comments...</span>
              </div>
            </div>
          )}

          {error && (
            <div className="p-8 text-center text-red-600 dark:text-red-400">
              {error}
            </div>
          )}

          {!loading && !error && filteredComments.length === 0 && (
            <div className="p-8 text-center text-gray-500 dark:text-gray-400">
              {searchFilter ? 'No comments found matching your search.' : 'No comments found in the system.'}
            </div>
          )}

          {!loading && !error && filteredComments.length > 0 && (
            <div className="divide-y divide-gray-200 dark:divide-gray-600">
              {filteredComments.map((comment) => (
                <div
                  key={comment.id}
                  className="p-4 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                  {/* Comment Header */}
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center space-x-2">
                      <span className="font-medium text-gray-900 dark:text-gray-100 text-sm">
                        {getDisplayName(comment)}
                      </span>
                      {comment.userId && (
                        <span className="text-xs text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900 px-2 py-1 rounded">
                          Verified
                        </span>
                      )}
                      <span className="text-xs text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded">
                        Card: {comment.cardId}
                      </span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="text-xs text-gray-500 dark:text-gray-400">
                        {formatDate(comment.createdAt)}
                      </span>
                      <button
                        onClick={() => handleDeleteComment(comment.id)}
                        disabled={deletingComments.has(comment.id)}
                        className="text-red-500 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200 p-1 rounded hover:bg-red-50 dark:hover:bg-red-900/20"
                        title="Delete comment"
                      >
                        {deletingComments.has(comment.id) ? (
                          <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                          </svg>
                        ) : (
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Comment Text */}
                  <div className="text-gray-700 dark:text-gray-300 text-sm leading-relaxed whitespace-pre-wrap">
                    {comment.text}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Error Display */}
        {deleteError && (
          <div className="p-4 border-t border-gray-200 dark:border-gray-600">
            <div className="text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 p-3 rounded">
              {deleteError}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default GlobalCommentManager;
