import { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import type { FilterAction, AppState } from '../types/state';
import { extractFiltersFromLocation, isFilterUrl, generateFilterUrl } from '../utils/filterUrlUtils';

interface FilterURLHandlerProps {
  state: AppState;
  onApplyFilters: (filters: FilterAction[], searchMode: 'and' | 'or', page: number) => void;
  onNavigateToHome: () => void;
  disabled?: boolean; // Allow disabling the URL sync
}

/**
 * Component that handles URL <-> Filter State synchronization
 * - Parses filter URLs and applies them to the state machine
 * - Updates URLs when filter state changes
 */
const FilterURLHandler: React.FC<FilterURLHandlerProps> = ({ 
  state, 
  onApplyFilters, 
  onNavigateToHome,
  disabled = false
}) => {
  const location = useLocation();
  const navigate = useNavigate();
  
  // Track when we're updating the URL to prevent infinite loops
  const isUpdatingUrl = useRef(false);
  const isProcessingStateChange = useRef(false);

  // Track the last processed URL to prevent loops
  const lastProcessedUrl = useRef<string>('');

  // Effect 1: URL -> State (handles initial load and filter URL changes)
  useEffect(() => {
    if (isProcessingStateChange.current || disabled) {
      return;
    }

    const currentUrl = location.pathname + location.search;
    
    // Skip if we just processed this exact URL
    if (lastProcessedUrl.current === currentUrl) {
      return;
    }

    // Handle filter URLs on initial load OR when navigating between filter URLs
    const shouldProcessUrl = (
      (state.isInitialLoad && !state.hasUserInteracted) || // Initial load
      (isFilterUrl(location.pathname) && state.hasUserInteracted && !isProcessingStateChange.current) // Filter URL navigation
    );

    if (shouldProcessUrl && isFilterUrl(location.pathname)) {
      
      lastProcessedUrl.current = currentUrl;
      isProcessingStateChange.current = true;
      
      try {
        const { filters, searchMode, page } = extractFiltersFromLocation(location.search);
        
        // If no filters found in URL, navigate to home
        if (filters.length === 0) {
          onNavigateToHome();
        } else {
          // Apply the filters from the URL
          onApplyFilters(filters, searchMode, page);
        }
      } catch (error) {
        console.error('Error parsing filter URL:', error);
        // Fallback to home on parsing error
        onNavigateToHome();
      }
      
      setTimeout(() => {
        isProcessingStateChange.current = false;
      }, 100);
    }
  }, [location.pathname, location.search, onApplyFilters, onNavigateToHome, disabled, state.isInitialLoad, state.hasUserInteracted]);

  // Effect 2: State -> URL (updates URL when filter state changes from user actions)
  useEffect(() => {
    // Skip if disabled or processing state change
    if (disabled || isProcessingStateChange.current || isUpdatingUrl.current) {
      return;
    }

    // Skip if we're on a card page or during initial load or during URL processing
    if (location.pathname.startsWith('/card/') || state.isInitialLoad || isProcessingStateChange.current) {
      return;
    }

    // Update URL when user has interacted and we're on home or filter pages
    // This covers search box entries, filter toggles, etc. but not breadcrumb clicks
    const isOnFilterablePages = location.pathname === '/' || location.pathname === '/filter';
    
    if (isOnFilterablePages && state.hasUserInteracted) {
      // Generate the correct URL for current state
      const correctUrl = state.activeFilters.length > 0 
        ? generateFilterUrl(state.activeFilters, state.searchMode, state.currentGroupIndex)
        : '/';

      const targetUrl = correctUrl.replace(/\?$/, '');

      // Only navigate if the URL is different from current
      if (location.pathname + location.search !== targetUrl) {
        isUpdatingUrl.current = true;
        
        // Use replace to avoid creating history entries for every filter change
        navigate(targetUrl, { replace: true });
        
        setTimeout(() => {
          isUpdatingUrl.current = false;
        }, 100);
      }
    }
  }, [
    state.activeFilters,
    state.searchMode,
    state.currentGroupIndex,
    state.hasUserInteracted,
    state.isInitialLoad,
    location.pathname,
    location.search,
    navigate,
    disabled
  ]);

  // This component doesn't render anything
  return null;
};

export default FilterURLHandler;
