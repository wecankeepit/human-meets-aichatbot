import { useState, useEffect } from 'react';
import { collection, query, orderBy, onSnapshot, addDoc, Timestamp, where } from 'firebase/firestore';
import { db } from '../firebase-config';
import { useAuth } from './useAuth';
import { deleteComment as deleteCommentService } from '../services/firestoreUpdates';
import type { Comment, UseCommentsReturn } from '../types/comment';

export const useComments = (threadId: string): UseCommentsReturn => {
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { user, firebaseUser } = useAuth();

  // Listen for comments in real-time
  useEffect(() => {
    setLoading(true);
    setError(null);

    const commentsQuery = query(
      collection(db, 'comments'),
      where('threadId', '==', threadId),
      orderBy('createdAt', 'desc') // Most recent first
    );

    const unsubscribe = onSnapshot(
      commentsQuery,
      (snapshot) => {
        const commentsData = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        } as Comment));

        setComments(commentsData);
        setLoading(false);
      },
      (err) => {
        console.error('Error fetching comments:', err);
        setError('Failed to load comments');
        setLoading(false);
      }
    );

    return unsubscribe;
  }, [threadId]);

  const addComment = async (text: string, threadId: string): Promise<void> => {
    if (!text.trim()) {
      throw new Error('Comment text cannot be empty');
    }

    try {
      const commentData = {
        text: text.trim(),
        threadId,
        createdAt: Timestamp.now(),
        userId: user?.uid || null,
        userName: firebaseUser?.displayName || user?.displayName || null,
        userEmail: user?.email || null,
      };

      await addDoc(collection(db, 'comments'), commentData);
    } catch (err) {
      console.error('Error adding comment:', err);
      throw new Error('Failed to add comment');
    }
  };

  const deleteComment = async (commentId: string): Promise<void> => {
    try {
      await deleteCommentService(commentId);
    } catch (err) {
      console.error('Error deleting comment:', err);
      throw new Error('Failed to delete comment');
    }
  };

  return {
    comments,
    commentCount: comments.length,
    loading,
    error,
    addComment,
    deleteComment,
  };
};
