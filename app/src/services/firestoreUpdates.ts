import { doc, updateDoc, deleteDoc, collection, query, where, getDocs, writeBatch } from 'firebase/firestore';
import { db } from '../firebase-config';

/**
 * Updates the isPrivate field of a card document in Firestore
 * @param cardId - The document ID of the card to update
 * @param isPrivate - The new privacy status (true for private, false for public)
 * @returns Promise<void> - Resolves when update is complete
 * @throws Error - If the update operation fails
 */
export const updateCardPrivacy = async (cardId: string, isPrivate: boolean): Promise<void> => {
  try {
    const cardRef = doc(db, 'cards', cardId);
    await updateDoc(cardRef, {
      isPrivate: isPrivate
    });
  } catch (error) {
    console.error('Error updating card privacy status:', error);
    throw new Error(`Failed to update privacy status for card ${cardId}: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
};

/**
 * Updates the isViewed field of a card document in Firestore
 * @param cardId - The document ID of the card to update
 * @param isViewed - The new viewed status (true for viewed, false for unviewed)
 * @returns Promise<void> - Resolves when update is complete
 * @throws Error - If the update operation fails
 */
export const updateCardViewedStatus = async (cardId: string, isViewed: boolean): Promise<void> => {
  try {
    const cardRef = doc(db, 'cards', cardId);
    await updateDoc(cardRef, {
      isViewed: isViewed
    });
  } catch (error) {
    console.error('Error updating card viewed status:', error);
    throw new Error(`Failed to update viewed status for card ${cardId}: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
};

/**
 * Deletes a comment document from Firestore
 * @param commentId - The document ID of the comment to delete
 * @returns Promise<void> - Resolves when deletion is complete
 * @throws Error - If the deletion operation fails
 */
export const deleteComment = async (commentId: string): Promise<void> => {
  try {
    const commentRef = doc(db, 'comments', commentId);
    await deleteDoc(commentRef);
  } catch (error) {
    console.error('Error deleting comment:', error);
    throw new Error(`Failed to delete comment ${commentId}: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
};

/**
 * Deletes all comments for a specific thread (card)
 * @param threadId - The thread ID (e.g., "card-{cardId}") to delete comments for
 * @returns Promise<number> - Resolves with the number of comments deleted
 * @throws Error - If the bulk deletion operation fails
 */
export const deleteAllCommentsForThread = async (threadId: string): Promise<number> => {
  try {
    const commentsQuery = query(
      collection(db, 'comments'),
      where('threadId', '==', threadId)
    );
    
    const snapshot = await getDocs(commentsQuery);
    
    if (snapshot.empty) {
      return 0;
    }

    const batch = writeBatch(db);
    let deletedCount = 0;

    snapshot.docs.forEach((doc) => {
      batch.delete(doc.ref);
      deletedCount++;
    });

    await batch.commit();
    return deletedCount;
  } catch (error) {
    console.error('Error deleting comments for thread:', error);
    throw new Error(`Failed to delete comments for thread ${threadId}: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
};

/**
 * Deletes multiple comments by their IDs
 * @param commentIds - Array of comment IDs to delete
 * @returns Promise<number> - Resolves with the number of comments deleted
 * @throws Error - If the bulk deletion operation fails
 */
export const deleteMultipleComments = async (commentIds: string[]): Promise<number> => {
  try {
    if (commentIds.length === 0) {
      return 0;
    }

    const batch = writeBatch(db);
    
    commentIds.forEach((commentId) => {
      const commentRef = doc(db, 'comments', commentId);
      batch.delete(commentRef);
    });

    await batch.commit();
    return commentIds.length;
  } catch (error) {
    console.error('Error deleting multiple comments:', error);
    throw new Error(`Failed to delete comments: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
};
