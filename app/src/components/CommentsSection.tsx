import React, { useState } from 'react';
import { useComments } from '../hooks/useComments';
import type { Comment } from '../types/comment';
import { useAuth } from '../hooks/useAuth';
import GlobalCommentManager from './GlobalCommentManager';
import type { User } from 'firebase/auth';

export interface CommentsSectionProps {
  threadId: string;
  className?: string;
  isExpanded?: boolean;
  onToggleExpanded?: (expanded: boolean) => void;
  // Modal handlers for footer links
  onAboutClick?: () => void;
  onFAQClick?: () => void;
  // Admin controls props
  isAdmin?: boolean;
  user?: User | null;
  syncStatus?: 'idle' | 'syncing' | 'success' | 'error';
  syncMessage?: string;
  showAdminDashboard?: boolean;
  onResyncAlgolia?: () => void;
  onToggleAdminDashboard?: () => void;
  onLogout?: () => void;
}

const CommentsSection: React.FC<CommentsSectionProps> = ({
  threadId,
  className = '',
  isExpanded: externalIsExpanded,
  onToggleExpanded,
  onAboutClick,
  onFAQClick,
  isAdmin: externalIsAdmin,
  user: externalUser,
  syncStatus,
  showAdminDashboard,
  onResyncAlgolia,
  onToggleAdminDashboard,
  onLogout
}) => {
  const [internalIsExpanded, setInternalIsExpanded] = useState(false);
  const [newComment, setNewComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [deletingComments, setDeletingComments] = useState<Set<string>>(new Set());
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isGlobalCommentsOpen, setIsGlobalCommentsOpen] = useState(false);

  const { comments, commentCount, loading, error, addComment, deleteComment } = useComments(threadId);
  const { user: authUser, isAdmin: authIsAdmin } = useAuth();


  // Use external props if provided, otherwise use auth context
  const user = externalUser !== undefined ? externalUser : authUser;
  const isAdmin = externalIsAdmin !== undefined ? externalIsAdmin : authIsAdmin;

  // Use external state if provided, otherwise use internal state
  const isExpanded = externalIsExpanded !== undefined ? externalIsExpanded : internalIsExpanded;

  const handleToggleExpanded = () => {
    if (onToggleExpanded) {
      onToggleExpanded(!isExpanded);
    } else {
      setInternalIsExpanded(!internalIsExpanded);
    }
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
      await addComment(newComment, threadId);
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
    <div className={`w-full ${className}`}>
      {/* Fixed Footer Comments Toggle */}
      <div className="fixed bottom-0 left-0 right-0 z-50 bg-white dark:bg-black border-t border-gray-200 dark:border-gray-700 shadow-lg">
        <div className="flex justify-center items-center py-3 space-x-4">
          {/* About Link */}
          {onAboutClick && (
            <button
              onClick={onAboutClick}
              className="text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors duration-200 text-sm lowercase"
              style={{ fontFamily: 'Courier New, monospace', background: 'transparent', border: 'none', padding: '0' }}
              title="About this project"
            >
              about
            </button>
          )}
          {/* Main Comment Toggle Button */}
          <button
            onClick={handleToggleExpanded}
            className="transition-colors duration-200 text-gray-500 dark:text-gray-400 hover:text-blue-400 relative"
            title={`Comments (${commentCount})`}
            style={{ background: 'transparent', border: 'none', padding: '0' }}
          >
            <div className="relative">
              <svg
                className="w-5 h-5"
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
                <span className="absolute -top-1 -right-1 text-xs bg-transparent text-gray-600 dark:text-gray-300 rounded-full min-w-[16px] h-4 flex items-center justify-center font-bold">
                  {commentCount > 99 ? '99+' : commentCount}
                </span>
              )}
            </div>
          </button>

          {/* FAQ Link */}
          {onFAQClick && (
            <button
              onClick={onFAQClick}
              className="text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors duration-200 text-sm lowercase"
              style={{ fontFamily: 'Courier New, monospace', background: 'transparent', border: 'none', padding: '0' }}
              title="Frequently asked questions"
            >
              faq
            </button>
          )}

          {/* Admin Global Comment Manager Button */}
          {isAdmin && (
            <button
              onClick={() => setIsGlobalCommentsOpen(true)}
              className="text-red-500 hover:text-red-600 dark:text-red-400 dark:hover:text-red-300 transition-colors duration-200"
              title="Manage all comments (Admin)"
              style={{ background: 'transparent', border: 'none', padding: '0' }}
            >
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                />
              </svg>
            </button>
          )}

          {/* Admin Controls */}
          {isAdmin && (
            <>
              <div className="flex flex-col items-center mx-2">
                <span className="text-xs text-gray-700 dark:text-gray-300 font-medium">
                  Admin
                </span>
                {user && (
                  <span className="text-xs text-gray-600 dark:text-gray-400">
                    {user.email?.split('@')[0] || user.displayName || 'Admin'}
                  </span>
                )}
              </div>

              {onResyncAlgolia && (
                <button
                  onClick={onResyncAlgolia}
                  disabled={syncStatus === 'syncing'}
                  className={`text-xs px-2 py-1 rounded transition-colors duration-200 ${
                    syncStatus === 'syncing'
                      ? 'text-gray-400 cursor-not-allowed'
                      : syncStatus === 'success'
                      ? 'text-green-600 hover:text-green-700'
                      : syncStatus === 'error'
                      ? 'text-red-600 hover:text-red-700'
                      : 'text-gray-600 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200'
                  }`}
                  title={syncStatus === 'syncing' ? 'Syncing...' : syncStatus === 'success' ? 'Synced!' : syncStatus === 'error' ? 'Error - Retry' : 'Sync Firebase to Algolia'}
                  style={{ background: 'transparent', border: 'none', padding: '2px 4px' }}
                >
                  {syncStatus === 'syncing' ? '⏳' : syncStatus === 'success' ? '✅' : syncStatus === 'error' ? '❌' : '🔄'}
                </button>
              )}

              {onToggleAdminDashboard && (
                <button
                  onClick={onToggleAdminDashboard}
                  className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 transition-colors duration-200 text-xs px-2 py-1 rounded"
                  title={showAdminDashboard ? 'Hide Admin Dashboard' : 'Show Admin Dashboard'}
                  style={{ background: 'transparent', border: 'none', padding: '2px 4px' }}
                >
                  📊
                </button>
              )}

              {onLogout && (
                <button
                  onClick={onLogout}
                  className="text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300 transition-colors duration-200 text-xs px-2 py-1 rounded"
                  title="Logout"
                  style={{ background: 'transparent', border: 'none', padding: '2px 4px' }}
                >
                  🚪
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Expanded Comments Section - Positioned above footer */}
      {isExpanded && (
        <div className="fixed bottom-12 left-0 right-0 z-40 bg-white dark:bg-black border-t border-gray-200 dark:border-gray-700 shadow-lg max-h-[60vh] overflow-y-auto">
          <div className="w-full max-w-4xl mx-auto p-6">
            {/* Comment Form */}
            <div className="mb-6">
              <form onSubmit={handleSubmitComment}>
                <div className="mb-3">
                  <div className="relative">
                    <textarea
                      value={newComment}
                      onChange={(e) => setNewComment(e.target.value)}
                      placeholder={user ? "Add a comment..." : "Add a comment (anonymous)..." }
                      className="w-full px-3 py-2 pr-12 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white resize-y min-h-[80px]"
                      rows={3}
                      maxLength={1000}
                    />
                    <div
                      onClick={!isSubmitting && newComment.trim() ? handleSubmitComment : undefined}
                      className="absolute rounded cursor-pointer"
                      style={{
                        backgroundColor: '#2563eb',
                        color: 'white',
                        width: '32px',
                        height: '32px',
                        right: '8px',
                        top: '8px',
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
                        <div style={{ color: 'white', fontSize: '18px', fontWeight: 'bold' }}>→</div>
                      )}
                    </div>
                  </div>
                  <div className="text-xs text-gray-500 dark:text-gray-400 mt-1 text-right">
                    {newComment.length}/1000
                  </div>
                </div>

                {submitError && (
                  <div className="mb-3 text-sm text-red-600 dark:text-red-400">
                    {submitError}
                  </div>
                )}

                {deleteError && (
                  <div className="mb-3 text-sm text-red-600 dark:text-red-400">
                    {deleteError}
                  </div>
                )}

              </form>
            </div>

            {/* Comments List */}
            <div className="space-y-4">
              {loading && (
                <div className="text-center text-gray-500 dark:text-gray-400 py-4">
                  Loading comments...
                </div>
              )}

              {error && (
                <div className="text-center text-red-600 dark:text-red-400 py-4">
                  {error}
                </div>
              )}

              {!loading && !error && comments.length === 0 && (
                <div className="text-center text-gray-500 dark:text-gray-400 py-8">
                  No comments yet. Be the first to comment!
                </div>
              )}

              {!loading && !error && comments.map((comment) => (
                <div
                  key={comment.id}
                  className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-600"
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center space-x-2">
                      {getDisplayName(comment) && (
                        <span className="font-medium text-gray-900 dark:text-gray-100 text-sm">
                          {getDisplayName(comment)}
                        </span>
                      )}
                      {comment.userId && (
                        <span className="text-xs text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900 px-2 py-1 rounded">
                          Verified
                        </span>
                      )}
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="text-xs text-gray-500 dark:text-gray-400">
                        {formatDate(comment.createdAt)}
                      </span>
                      {isAdmin && (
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
                      )}
                    </div>
                  </div>

                  <div className="text-gray-700 dark:text-gray-300 text-sm leading-relaxed whitespace-pre-wrap">
                    {comment.text}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Spacer to prevent content from being hidden behind fixed footer */}
      <div className="h-12"></div>

      {/* Global Comment Manager Modal */}
      <GlobalCommentManager 
        isOpen={isGlobalCommentsOpen}
        onClose={() => setIsGlobalCommentsOpen(false)}
      />
    </div>
  );
};

export default CommentsSection;
