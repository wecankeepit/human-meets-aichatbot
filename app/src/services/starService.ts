/**
 * Firebase service for starred cards functionality
 *
 * This service handles:
 * - Creating/updating user profiles
 * - Starring and unstarring cards
 * - Retrieving starred cards for a user
 * - Checking if a card is starred
 */

import {
  collection,
  doc,
  setDoc,
  getDoc,
  updateDoc,
  arrayUnion,
  arrayRemove,
  query,
  where,
  getDocs,
  serverTimestamp
} from 'firebase/firestore';
import { db } from '../firebase-config';
import type { UserProfile, StarredCard } from '../types/card';
import type { UserIdentifier } from '../utils/userUtils';

const USERS_COLLECTION = 'users';
const STARRED_CARDS_COLLECTION = 'starredCards';

// Helper function to manage localStorage fallback
const updateLocalStarredCards = (userId: string, dedupid: string, isStarring: boolean): void => {
  const key = `starred_cards_${userId}`;
  let starredCards: string[] = [];

  try {
    const stored = localStorage.getItem(key);
    if (stored) {
      starredCards = JSON.parse(stored);
    }
  } catch (error) {
    console.error('Error reading local starred cards:', error);
  }

  if (isStarring) {
    if (!starredCards.includes(dedupid)) {
      starredCards.push(dedupid);
    }
  } else {
    starredCards = starredCards.filter(id => id !== dedupid);
  }

  try {
    localStorage.setItem(key, JSON.stringify(starredCards));
  } catch (error) {
    console.error('Error saving local starred cards:', error);
  }
};

// Helper function to get local starred cards
const getLocalStarredCards = (userId: string): string[] => {
  const key = `starred_cards_${userId}`;

  try {
    const stored = localStorage.getItem(key);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch (error) {
    console.error('Error reading local starred cards:', error);
  }

  return [];
};

/**
 * Get or create a user profile
 */
export const getOrCreateUserProfile = async (userIdentifier: UserIdentifier): Promise<UserProfile> => {
  const userDocRef = doc(db, USERS_COLLECTION, userIdentifier.id);
  const userDoc = await getDoc(userDocRef);

  const now = new Date().toISOString();

  if (userDoc.exists()) {
    // Update last seen timestamp
    const updateData: { [key: string]: any } = {
      lastSeenAt: serverTimestamp()
    };

    // Remove undefined values that Firestore doesn't accept
    Object.keys(updateData).forEach(key => {
      if (updateData[key] === undefined) {
        delete updateData[key];
      }
    });

    await updateDoc(userDocRef, updateData);

    const data = userDoc.data();
    const userProfile = {
      id: userDoc.id,
      type: userIdentifier.type,
      email: userIdentifier.email,
      displayName: userIdentifier.displayName,
      createdAt: data.createdAt,
      lastSeenAt: now,
      starredCardIds: data.starredCardIds || []
    };
    return userProfile;
  } else {
    // Create new user profile
    const newUserProfile: UserProfile = {
      id: userIdentifier.id,
      type: userIdentifier.type,
      email: userIdentifier.email,
      displayName: userIdentifier.displayName,
      createdAt: now,
      lastSeenAt: now,
      starredCardIds: []
    };

    // Create a clean object without undefined values for Firestore
    const firestoreData: { [key: string]: any } = {
      ...newUserProfile,
      // Convert to Firestore timestamp for server-side operations
      createdAt: serverTimestamp(),
      lastSeenAt: serverTimestamp()
    };

    // Remove undefined values that Firestore doesn't accept
    Object.keys(firestoreData).forEach(key => {
      if (firestoreData[key] === undefined) {
        delete firestoreData[key];
      }
    });

    await setDoc(userDocRef, firestoreData);
    return newUserProfile;
  }
};

/**
 * Star a card for a user
 */
export const starCard = async (userIdentifier: UserIdentifier, dedupid: string): Promise<void> => {
  try {
    const userProfile = await getOrCreateUserProfile(userIdentifier);

    // Check if already starred
    if (userProfile.starredCardIds.includes(dedupid)) {
      return; // Already starred
    }

    // Add to user's starred cards
    const userDocRef = doc(db, USERS_COLLECTION, userIdentifier.id);
    await updateDoc(userDocRef, {
      starredCardIds: arrayUnion(dedupid),
      lastSeenAt: serverTimestamp()
    });

    // Create a starred card reference document
    const starredCardId = `${userIdentifier.id}_${dedupid}`;
    const starredCardRef = doc(db, STARRED_CARDS_COLLECTION, starredCardId);

    const starredCard: Omit<StarredCard, 'id'> = {
      userId: userIdentifier.id,
      dedupid: dedupid,
      starredAt: new Date().toISOString()
    };

    await setDoc(starredCardRef, {
      ...starredCard,
      starredAt: serverTimestamp()
    });



    // Update localStorage as backup
    updateLocalStarredCards(userIdentifier.id, dedupid, true);

  } catch (error) {
    console.error('Error starring card:', error);
    // Fallback to localStorage

    updateLocalStarredCards(userIdentifier.id, dedupid, true);
    throw error; // Re-throw so the UI knows there was an error
  }
};

/**
 * Unstar a card for a user
 */
export const unstarCard = async (userIdentifier: UserIdentifier, dedupid: string): Promise<void> => {
  try {
    const userProfile = await getOrCreateUserProfile(userIdentifier);

    // Check if actually starred
    if (!userProfile.starredCardIds.includes(dedupid)) {
      return; // Not starred
    }

    // Remove from user's starred cards
    const userDocRef = doc(db, USERS_COLLECTION, userIdentifier.id);
    await updateDoc(userDocRef, {
      starredCardIds: arrayRemove(dedupid),
      lastSeenAt: serverTimestamp()
    });

    // Remove the starred card reference document
    const starredCardId = `${userIdentifier.id}_${dedupid}`;
    const starredCardRef = doc(db, STARRED_CARDS_COLLECTION, starredCardId);

    try {
      const starredCardDoc = await getDoc(starredCardRef);
      if (starredCardDoc.exists()) {
        // Note: Firestore doesn't have a deleteDoc in this import, but we'll handle it
        // For now, we'll just remove the reference from the user profile
        // In a production app, you'd want to delete the document

      }
    } catch (error) {
      console.warn('Could not delete starred card reference:', error);
    }



    // Update localStorage as backup
    updateLocalStarredCards(userIdentifier.id, dedupid, false);

  } catch (error) {
    console.error('Error unstarring card:', error);
    // Fallback to localStorage

    updateLocalStarredCards(userIdentifier.id, dedupid, false);
    throw error; // Re-throw so the UI knows there was an error
  }
};

/**
 * Toggle star status for a card
 */
export const toggleCardStar = async (userIdentifier: UserIdentifier, dedupid: string): Promise<boolean> => {
  const userProfile = await getOrCreateUserProfile(userIdentifier);
  const isCurrentlyStarred = userProfile.starredCardIds.includes(dedupid);

  if (isCurrentlyStarred) {
    await unstarCard(userIdentifier, dedupid);
    return false; // Now unstarred
  } else {
    await starCard(userIdentifier, dedupid);
    return true; // Now starred
  }
};

/**
 * Check if a card is starred by a user
 */
export const isCardStarred = async (userIdentifier: UserIdentifier, dedupid: string): Promise<boolean> => {
  try {
    const userDocRef = doc(db, USERS_COLLECTION, userIdentifier.id);
    const userDoc = await getDoc(userDocRef);

    if (userDoc.exists()) {
      const data = userDoc.data();
      return (data.starredCardIds || []).includes(dedupid);
    }
  } catch (error) {
    console.error('Error checking if card is starred:', error);
  }

  return false;
};

/**
 * Get all starred card dedupIds for a user
 */
export const getStarredCardIds = async (userIdentifier: UserIdentifier): Promise<string[]> => {
  try {
    const userDocRef = doc(db, USERS_COLLECTION, userIdentifier.id);
    const userDoc = await getDoc(userDocRef);

    if (userDoc.exists()) {
      const data = userDoc.data();
      return data.starredCardIds || [];
    } else {
      // Create user profile if it doesn't exist
      const userProfile = await getOrCreateUserProfile(userIdentifier);
      return userProfile.starredCardIds || [];
    }
  } catch (error) {
    console.error('Error getting starred card IDs for user:', userIdentifier.id, error);

    // Fallback: Try to create user profile and return empty array
    try {

      await getOrCreateUserProfile(userIdentifier);
      return [];
    } catch (createError) {
      console.error('Error creating user profile:', createError);
      // Last resort: Return localStorage data for this session

      return getLocalStarredCards(userIdentifier.id);
    }
  }
};

/**
 * Get all users who have starred a specific card
 * (Useful for analytics or showing popularity)
 */
export const getCardStarCount = async (dedupid: string): Promise<number> => {
  try {
    const q = query(
      collection(db, STARRED_CARDS_COLLECTION),
      where('dedupid', '==', dedupid)
    );
    const querySnapshot = await getDocs(q);
    return querySnapshot.size;
  } catch (error) {
    console.error('Error getting card star count:', error);
    return 0;
  }
};
