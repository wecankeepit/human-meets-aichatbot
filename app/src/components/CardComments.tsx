import React, { useState, useRef, useEffect } from 'react';
import { useComments } from '../hooks/useComments';
import type { Comment } from '../types/comment';
import { useAuth } from '../hooks/useAuth';

interface CardCommentsProps {
  cardId: string;
  className?: string;
  isCompact?: boolean; // For card view vs modal view
}

const CardComments: React.FC<CardCommentsProps> = ({
  cardId,
  className = '',
  isCompact = true
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [newComment, setNewComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [modalPosition, setModalPosition] = useState({ top: 0, left: 0 });
  const [deletingComments, setDeletingComments] = useState<Set<string>>(new Set());
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);
  
  const buttonRef = useRef<HTMLButtonElement>(null);
  const modalRef = useRef<HTMLDivElement>(null);

  const { comments, commentCount, loading, error, addComment, deleteComment } = useComments(`card-${cardId}`);
  const { user, isAdmin } = useAuth();

  // Handle mobile detection
  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth <= 768);
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Calculate modal position when expanded
  useEffect(() => {
    if (isExpanded && buttonRef.current) {
      const calculatePosition = () => {
        const buttonRect = buttonRef.current!.getBoundingClientRect();
        const modalWidth = isCompact ? 320 : 384; // w-80 = 320px, w-96 = 384px
        const modalHeight = isCompact ? 384 : 320; // max-h-96 = 384px, max-h-80 = 320px
        
        let left = buttonRect.right + 8; // 8px gap
        let top = buttonRect.top;
        
        // Check if modal would go off the right edge
        if (left + modalWidth > window.innerWidth) {
          left = buttonRect.left - modalWidth - 8; // Position to the left
        }
        
        // Check if modal would go off the bottom edge
        if (top + modalHeight > window.innerHeight) {
          top = window.innerHeight - modalHeight - 8;
        }
        
        // Ensure modal doesn't go off the top edge
        if (top < 8) {
          top = 8;
        }
        
        // Ensure modal doesn't go off the left edge
        if (left < 8) {
          left = 8;
        }
        
        setModalPosition({ top, left });
      };

      // Only calculate position for compact view or desktop modal view
      if (isCompact || !isMobile) {
        calculatePosition();
        
        // Recalculate on window resize
        const handleResize = () => calculatePosition();
        window.addEventListener('resize', handleResize);
        
        return () => window.removeEventListener('resize', handleResize);
      }
    }
  }, [isExpanded, isCompact, isMobile]);

  // Handle click outside to close modal
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (isExpanded && 
          modalRef.current && 
          !modalRef.current.contains(event.target as Node) &&
          buttonRef.current && 
          !buttonRef.current.contains(event.target as Node)) {
        setIsExpanded(false);
      }
    };

    if (isExpanded) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isExpanded]);

  const handleToggleExpanded = (e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent card selection when clicking comment button
    setIsExpanded(!isExpanded);
  };

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!newComment.trim()) {
      setSubmitError('Comment cannot be empty');
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      await addComment(newComment, `card-${cardId}`);
      setNewComment('');
      // Keep expanded after submitting
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Failed to add comment');
    } finally {
      setIsSubmitting(false);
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

  const getDisplayName = (_comment: Comment) => {
    return '';
  };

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

  return (
    <div className={`relative flex items-center ${className}`}>
      {/* Comment Button */}
      <button
        onClick={handleToggleExpanded}
        className="transition-colors duration-200 flex items-center text-gray-500 dark:text-gray-400 hover:text-blue-400 relative"
        title={`Comments (${commentCount})`}
        style={{ background: 'transparent', border: 'none', padding: '0' }}
        ref={buttonRef}
      >
        <div className="relative">
          <svg
            className={isCompact ? "w-4 h-4" : "w-6 h-6"}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
            />
          </svg>
          {commentCount > 0 && (
            <span className={`absolute -top-1 -right-1 ${
              isCompact
                ? 'text-xs bg-transparent text-gray-600 dark:text-gray-300 rounded-full w-3 h-3 flex items-center justify-center font-bold'
                : 'text-sm bg-transparent text-gray-600 dark:text-gray-300 rounded-full min-w-[18px] h-[18px] flex items-center justify-center font-bold'
            }`}>
              {isCompact ? (commentCount > 99 ? '99+' : commentCount) : commentCount}
            </span>
          )}
        </div>
      </button>

      {/* Expanded Comments Section */}
      {isExpanded && (
        <div className={`${
          isCompact 
            ? 'fixed z-50 w-80 max-h-96' 
            : isMobile
              ? 'fixed z-50 inset-x-4 bottom-4 max-h-96'
              : 'fixed z-50 w-96 max-h-80'
        } bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded-lg shadow-lg overflow-hidden`}
        style={isCompact ? {
          top: modalPosition.top,
          left: modalPosition.left
        } : !isMobile ? {
          top: modalPosition.top,
          left: modalPosition.left
        } : {}}
        onClick={(e) => e.stopPropagation()}
        ref={modalRef}
        >
          {/* Header */}
          <div className="flex justify-between items-center p-3 border-b border-gray-200 dark:border-gray-600">
            <h3 className="text-sm font-medium text-gray-900 dark:text-gray-100">
              Comments ({commentCount})
            </h3>
            <button
              onClick={handleToggleExpanded}
              className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Comment Form */}
          <div className="p-3 border-b border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-800">
            <h4 className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">Add a Comment</h4>
            <form onSubmit={handleSubmitComment}>
              <div className="relative">
                <textarea
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  placeholder={user ? "Add a comment..." : "Add a comment (anonymous)..." }
                  className="w-full px-2 py-1 pr-8 text-xs border border-gray-300 dark:border-gray-600 rounded shadow-sm placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white resize-none"
                  rows={2}
                  maxLength={500}
                />
                <div
                  onClick={!isSubmitting && newComment.trim() ? handleSubmitComment : undefined}
                  className="absolute rounded cursor-pointer"
                  style={{
                    backgroundColor: '#2563eb',
                    color: 'white',
                    width: '28px',
                    height: '28px',
                    right: '4px',
                    top: '4px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    border: 'none',
                    boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)',
                    opacity: (isSubmitting || !newComment.trim()) ? 0.5 : 1,
                    cursor: (isSubmitting || !newComment.trim()) ? 'not-allowed' : 'pointer'
                  }}
                  title={isSubmitting ? 'Posting...' : 'Post'}
                >
                  {isSubmitting ? (
                    <div style={{ color: 'white', fontSize: '12px' }}>...</div>
                  ) : (
                    <div style={{ color: 'white', fontSize: '16px', fontWeight: 'bold' }}>→</div>
                  )}
                </div>
              </div>
              <div className="text-xs text-gray-500 dark:text-gray-400 mt-1 text-right">
                {newComment.length}/500
              </div>
            </form>

            {submitError && (
              <div className="mt-2 text-xs text-red-600 dark:text-red-400">
                {submitError}
              </div>
            )}

            {deleteError && (
              <div className="mt-2 text-xs text-red-600 dark:text-red-400">
                {deleteError}
              </div>
            )}
          </div>

          {/* Comments List */}
          <div className="max-h-48 overflow-y-auto">
            {loading && (
              <div className="p-3 text-center text-xs text-gray-500 dark:text-gray-400">
                Loading comments...
              </div>
            )}

            {error && (
              <div className="p-3 text-center text-xs text-red-600 dark:text-red-400">
                {error}
              </div>
            )}

            {!loading && !error && comments.length === 0 && (
              <div className="p-3 text-center text-xs text-gray-500 dark:text-gray-400">
                No comments yet. Be the first to comment!
              </div>
            )}

            {!loading && !error && comments.map((comment) => (
              <div
                key={comment.id}
                className="p-3 border-b border-gray-100 dark:border-gray-700 last:border-b-0"
              >
                <div className="flex items-start justify-between mb-1">
                  <div className="flex items-center space-x-1">
                    {getDisplayName(comment) && (
                      <span className="font-medium text-gray-900 dark:text-gray-100 text-xs">
                        {getDisplayName(comment)}
                      </span>
                    )}
                    {comment.userId && (
                      <span className="text-xs text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900 px-1 py-0.5 rounded text-xs">
                        ✓
                      </span>
                    )}
                  </div>
                  <div className="flex items-center space-x-1">
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {formatDate(comment.createdAt)}
                    </span>
                    {isAdmin && (
                      <button
                        onClick={() => handleDeleteComment(comment.id)}
                        disabled={deletingComments.has(comment.id)}
                        className="text-red-500 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200 p-0.5 rounded hover:bg-red-50 dark:hover:bg-red-900/20"
                        title="Delete comment"
                      >
                        {deletingComments.has(comment.id) ? (
                          <svg className="w-3 h-3 animate-spin" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                          </svg>
                        ) : (
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        )}
                      </button>
                    )}
                  </div>
                </div>

                <div className="text-gray-700 dark:text-gray-300 text-xs leading-relaxed whitespace-pre-wrap">
                  {comment.text}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default CardComments;
