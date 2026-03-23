import { useState, useEffect } from 'react';
import { collection, query, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase-config';
import { useAuth } from './useAuth';
import type { Comment } from '../types/comment';

export interface CardCommentStats {
  [cardId: string]: {
    commentCount: number;
    hasComments: boolean;
    threadId: string;
  };
}

export interface UseCardCommentsAdminReturn {
  cardCommentStats: CardCommentStats;
  totalCommentsCount: number;
  cardsWithCommentsCount: number;
  loading: boolean;
  error: string | null;
}

/**
 * Admin hook for getting comment statistics across all cards
 * Only works for admin users - provides real-time comment stats for the admin dashboard
 */
export const useCardCommentsAdmin = (): UseCardCommentsAdminReturn => {
  const [cardCommentStats, setCardCommentStats] = useState<CardCommentStats>({});
  const [totalCommentsCount, setTotalCommentsCount] = useState(0);
  const [cardsWithCommentsCount, setCardsWithCommentsCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { isAdmin } = useAuth();

  useEffect(() => {
    // Only fetch data for admin users
    if (!isAdmin) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    // Listen to all comments in real-time
    const commentsQuery = query(collection(db, 'comments'));

    const unsubscribe = onSnapshot(
      commentsQuery,
      (snapshot) => {
        const comments: Comment[] = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        } as Comment));

        // Process comments to build stats
        const stats: CardCommentStats = {};
        let totalComments = 0;

        comments.forEach(comment => {
          // Extract cardId from threadId (threadId format: "card-{cardId}")
          if (comment.threadId && comment.threadId.startsWith('card-')) {
            const cardId = comment.threadId.replace('card-', '');
            
            if (!stats[cardId]) {
              stats[cardId] = {
                commentCount: 0,
                hasComments: false,
                threadId: comment.threadId
              };
            }
            
            stats[cardId].commentCount++;
            stats[cardId].hasComments = true;
            totalComments++;
          }
        });

        // Count cards with comments
        const cardsWithComments = Object.values(stats).filter(stat => stat.hasComments).length;

        setCardCommentStats(stats);
        setTotalCommentsCount(totalComments);
        setCardsWithCommentsCount(cardsWithComments);
        setLoading(false);
      },
      (err) => {
        console.error('Error fetching comment stats:', err);
        setError('Failed to load comment statistics');
        setLoading(false);
      }
    );

    return unsubscribe;
  }, [isAdmin]);

  return {
    cardCommentStats,
    totalCommentsCount,
    cardsWithCommentsCount,
    loading,
    error
  };
};

/**
 * Helper hook to get comment count for a specific card
 * @param cardId - The card ID to get comment count for
 */
export const useCardCommentCount = (cardId: string): { commentCount: number; hasComments: boolean; loading: boolean } => {
  const { cardCommentStats, loading } = useCardCommentsAdmin();
  
  const stats = cardCommentStats[cardId] || { commentCount: 0, hasComments: false, threadId: '' };
  
  return {
    commentCount: stats.commentCount,
    hasComments: stats.hasComments,
    loading
  };
};
