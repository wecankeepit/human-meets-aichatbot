import { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../firebase-config';

interface AdminGateProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
  isWindowshadeCollapsed?: boolean;
}

export function AdminGate({ children, fallback, isWindowshadeCollapsed = false }: AdminGateProps) {
  const { user, isAdmin, loading } = useAuth();
  const [showLogin, setShowLogin] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [zPressCount, setZPressCount] = useState(0);
  const [lastZPressTime, setLastZPressTime] = useState(0);

  // Easter egg: Show admin login button after pressing 'z' 5 times
  useEffect(() => {
    // Only enable easter egg for non-logged-in users (public mode)
    if (user || isAdmin) return;

    const handleKeyPress = (event: KeyboardEvent) => {
      if (event.key === 'z' || event.key === 'Z') {
        const currentTime = Date.now();
        const timeDiff = currentTime - lastZPressTime;

        // Reset counter if more than 2 seconds have passed since last 'z' press
        if (timeDiff > 2000) {
          setZPressCount(1);
        } else {
          setZPressCount(prev => prev + 1);
        }
        setLastZPressTime(currentTime);
      } else {
        // Reset counter if any other key is pressed
        setZPressCount(0);
      }
    };

    document.addEventListener('keydown', handleKeyPress);
    return () => document.removeEventListener('keydown', handleKeyPress);
  }, [user, isAdmin, lastZPressTime]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await signInWithEmailAndPassword(auth, email, password);
      setShowLogin(false);
    } catch (err) {
      setError('Failed to log in. Please check your email and password.');
      console.error(err);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-4">
        <div className="text-sm text-gray-600">Loading...</div>
      </div>
    );
  }

  // If user is admin, show the protected content
  if (isAdmin) {
    return <>{children}</>;
  }

  // If user is logged in but not admin, show fallback or message
  if (user && !isAdmin) {
    return fallback || (
      <div className="text-center p-4">
        <p className="text-red-600">Access denied. Admin privileges required.</p>
      </div>
    );
  }

  // If not logged in and login form is shown
  if (showLogin) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white dark:bg-gray-900 p-6 rounded-lg shadow-lg max-w-sm w-full mx-4">
          <h3 className="text-lg font-semibold mb-4">Admin Login Required</h3>
          <form onSubmit={handleLogin}>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 mb-3 border rounded focus:outline-none focus:border-blue-500"
              placeholder="Admin Email"
              required
            />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2 mb-3 border rounded focus:outline-none focus:border-blue-500"
              placeholder="Password"
              required
            />
            {error && <p className="text-red-500 text-sm mb-3">{error}</p>}
            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 bg-blue-500 hover:bg-blue-600 text-white py-2 px-4 rounded lowercase"
                style={{ fontFamily: 'Courier New, monospace' }}
              >
                login
              </button>
              <button
                type="button"
                onClick={() => setShowLogin(false)}
                className="flex-1 bg-gray-300 hover:bg-gray-400 text-gray-700 py-2 px-4 rounded"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  // If not logged in, show login button only if easter egg is triggered (5 'z' presses)
  if (zPressCount >= 5) {
    return (
      <div className={`${isWindowshadeCollapsed ? 'md:block hidden' : 'block'}`}>
        <div className="fixed top-16 right-4 z-[60]">
          <button
            onClick={() => setShowLogin(true)}
            className="bg-white dark:bg-black border border-gray-300 dark:border-gray-600 rounded-full px-3 py-2 shadow-lg text-blue-600 hover:text-blue-800 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors duration-200 lowercase text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:focus:ring-offset-gray-900"
            style={{ fontFamily: 'Courier New, monospace' }}
            title="Admin Login"
            aria-label="Show admin login form"
          >
            admin login
          </button>
        </div>
      </div>
    );
  }

  // Show progress hint for easter egg (only in public mode, after 3rd press)
  if (!user && !isAdmin && zPressCount >= 3 && zPressCount < 5) {
    return (
      <div className="text-gray-400 text-xs lowercase mt-1" style={{ fontFamily: 'Courier New, monospace' }}>
        {Array(zPressCount).fill('z').join('')} ({5 - zPressCount} more)
      </div>
    );
  }
  
  // Otherwise, don't show anything
  return null;
}
