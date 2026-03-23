import { useState, useEffect } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase-config';

/**
 * Custom hook for fetching pre-computed activity data from Firestore
 *
 * This hook fetches the pre-computed activeDates array from either the metadata/calendarActivity
 * (for admin) or metadata/publicCalendarActivity (for public) document, which dramatically
 * improves performance compared to querying all cards.
 *
 * @param isAdmin - Whether the user is an admin (determines which document to fetch)
 * @returns {Object} Object containing activeDates Set, totalDocuments count, loading state, and error state
 */
export const useActivityData = (isAdmin: boolean = false) => {
  const [activeDates, setActiveDates] = useState<Set<string>>(new Set());
  const [totalDocuments, setTotalDocuments] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchActivityData = async () => {
      try {
        setLoading(true);
        setError(null);

        // Choose the correct document based on admin status
        const documentId = isAdmin ? 'calendarActivity' : 'publicCalendarActivity';
        const activityDocRef = doc(db, 'metadata', documentId);
        const activityDoc = await getDoc(activityDocRef);

        if (!activityDoc.exists()) {
          // Fallback to the old document if the new one doesn't exist
          const fallbackDocRef = doc(db, 'metadata', 'calendarActivity');
          const fallbackDoc = await getDoc(fallbackDocRef);

          if (fallbackDoc.exists()) {
            const data = fallbackDoc.data();
            const activeDatesArray = data.activeDates || [];
            const totalDocs = data.totalDocuments || 0;

            // Convert array to Set for efficient lookups
            const datesSet = new Set<string>(activeDatesArray);

            setActiveDates(datesSet);
            setTotalDocuments(totalDocs);
            setLoading(false);
            return;
          }

          setActiveDates(new Set());
          setTotalDocuments(0);
          setLoading(false);
          return;
        }

        const data = activityDoc.data();
        const activeDatesArray = data.activeDates || [];
        const totalDocs = data.totalDocuments || 0;

        // Convert array to Set for efficient lookups
        const datesSet = new Set<string>(activeDatesArray);

        setActiveDates(datesSet);
        setTotalDocuments(totalDocs);
        setLoading(false);
      } catch (err) {
        setError('Failed to fetch activity data. Please try again later.');
        setLoading(false);
      }
    };

    fetchActivityData();
  }, [isAdmin]);

  return { activeDates, totalDocuments, loading, error };
};
