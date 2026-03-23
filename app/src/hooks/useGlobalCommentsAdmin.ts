import { useState, useEffect } from 'react';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase-config';
import { useAuth } from './useAuth';
import type { Comment } from '../types/comment';

export interface CommentWithCardInfo extends Comment {
  cardId: string; // Extracted from threadId
  cardTitle?: string; // We'll need to get this from cards if needed
}

export interface UseGlobalCommentsAdminReturn {
  allComments: CommentWithCardInfo[];
  totalCommentsCount: number;
  loading: boolean;
  error: string | null;
}

/**
 * Admin hook for getting ALL comments across the entire system
 * Only works for admin users - provides real-time access to all comments for moderation
 */
export const useGlobalCommentsAdmin = (): UseGlobalCommentsAdminReturn => {
  const [allComments, setAllComments] = useState<CommentWithCardInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { isAdmin } = useAuth();

  useEffect(() => {
    // Only fetch data for admin users
    if (!isAdmin) {
      setLoading(false);
      setAllComments([]);
      return;
    }

    setLoading(true);
    setError(null);

    // Listen to all comments in real-time, ordered by creation time (newest first)
    const commentsQuery = query(
      collection(db, 'comments'),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(
      commentsQuery,
      (snapshot) => {
        const comments: CommentWithCardInfo[] = snapshot.docs.map(doc => {
          const commentData = doc.data() as Comment;
          
          // Extract cardId from threadId (threadId format: "card-{cardId}")
          let cardId = 'unknown';
          if (commentData.threadId && commentData.threadId.startsWith('card-')) {
            cardId = commentData.threadId.replace('card-', '');
          }

          return {
            ...commentData,
            id: doc.id,
            cardId
          };
        });

        setAllComments(comments);
        setLoading(false);
      },
      (err) => {
        console.error('Error fetching global comments:', err);
        setError('Failed to load comments');
        setLoading(false);
      }
    );

    return unsubscribe;
  }, [isAdmin]);

  return {
    allComments,
    totalCommentsCount: allComments.length,
    loading,
    error
  };
};
