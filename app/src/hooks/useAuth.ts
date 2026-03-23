import { useState, useEffect, useMemo } from 'react';
import type { User } from 'firebase/auth';
import type { FirebaseUser } from '../utils/userUtils';
import { getIdTokenResult } from 'firebase/auth';
import { auth } from '../firebase-config';

interface AuthState {
  user: User | null;
  isAdmin: boolean;
  loading: boolean;
}

// Helper function to convert Firebase User to our custom FirebaseUser interface
const convertToFirebaseUser = (user: User): FirebaseUser => ({
  uid: user.uid,
  email: user.email,
  displayName: user.displayName
});

/**
 * Custom hook for Firebase Authentication with admin functionality
 * Returns user object, admin status, and loading state
 * Admin status is determined by checking for { admin: true } custom claim
 */
export const useAuth = (): AuthState & { firebaseUser: FirebaseUser | null } => {
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(async (user) => {
      setUser(user);
      
      if (user) {
        try {
          // Get the user's ID token result to check custom claims
          const tokenResult = await getIdTokenResult(user);
          const adminClaim = tokenResult.claims?.admin;
          const isAdminUser = adminClaim === true;
          setIsAdmin(isAdminUser);
        } catch (error) {
          console.error('Error checking admin status:', error);
          setIsAdmin(false);
        }
      } else {
        setIsAdmin(false);
      }
      
      setLoading(false);
    });

    // Cleanup subscription on unmount
    return () => unsubscribe();
  }, []);

  const firebaseUser = useMemo(() => {
    return user ? convertToFirebaseUser(user) : null;
  }, [user?.uid, user?.email, user?.displayName]);

  return {
    user,
    isAdmin,
    loading,
    firebaseUser
  };
};
