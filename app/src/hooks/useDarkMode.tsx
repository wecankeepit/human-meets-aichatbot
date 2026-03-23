import React, { createContext, useContext, useEffect, useState } from 'react';

type Theme = 'light' | 'dark';

interface DarkModeContextType {
  theme: Theme;
  toggleTheme: () => void;
  setTheme: (theme: Theme) => void;
}

const DarkModeContext = createContext<DarkModeContextType | undefined>(undefined);

export const useDarkMode = () => {
  const context = useContext(DarkModeContext);
  if (!context) {
    throw new Error('useDarkMode must be used within a DarkModeProvider');
  }
  return context;
};

export const DarkModeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Initialize theme randomly if user hasn't set a preference
  const [theme, setThemeState] = useState<Theme>(() => {
    if (typeof window !== 'undefined') {
      const userHasSetPreference = localStorage.getItem('userHasSetThemePreference') === 'true';
      const savedTheme = localStorage.getItem('theme') as Theme;

      if (userHasSetPreference && savedTheme) {
        // User has set a preference before, use their saved theme
        return savedTheme;
      } else {
        // User hasn't set a preference, choose randomly
        return Math.random() < 0.5 ? 'light' : 'dark';
      }
    }
    return 'dark';
  });

  const setTheme = (newTheme: Theme, markAsUserPreference = false) => {
    setThemeState(newTheme);
    localStorage.setItem('theme', newTheme);

    // Mark that user has set a preference if this is from a toggle action
    if (markAsUserPreference) {
      localStorage.setItem('userHasSetThemePreference', 'true');
    }

    // Update document class and meta theme-color
    if (newTheme === 'dark') {
      document.documentElement.classList.add('dark');
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '#1f2937');
    } else {
      document.documentElement.classList.remove('dark');
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '#ffffff');
    }
  };

  const toggleTheme = () => {
    setTheme(theme === 'light' ? 'dark' : 'light', true);
  };

  // Apply theme on mount and when theme changes (without marking as user preference)
  useEffect(() => {
    setTheme(theme, false);
  }, [theme]);

  // Listen for system theme changes - only apply if user hasn't set a preference
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (_e: MediaQueryListEvent) => {
      // Only auto-switch if user hasn't set a preference
      const userHasSetPreference = localStorage.getItem('userHasSetThemePreference') === 'true';
      if (!userHasSetPreference) {
        // For new users without preferences, randomly choose theme
        const randomTheme = Math.random() < 0.5 ? 'light' : 'dark';
        setTheme(randomTheme, false);
      }
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  return (
    <DarkModeContext.Provider value={{ theme, toggleTheme, setTheme }}>
      {children}
    </DarkModeContext.Provider>
  );
};
