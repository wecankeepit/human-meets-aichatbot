import { useState, useCallback, useMemo } from 'react';
import type { AppState, FilterAction, PaginationControls } from '../types/state';
import { AppStateType } from '../types/state';
import type { CardType } from '../types/card';

/**
 * Custom hook implementing the 50-Card Group Index State Machine
 * Based on Section F-01 of the SRS v4.0
 */
export const useStateMachine = () => {
  const [state, setState] = useState<AppState>({
    currentGroupIndex: 1,
    totalResults: 0,
    currentCards: [],
    pageSize: 50, // Default page size
    activeFilters: [],
    searchQuery: '',
    searchTerms: [],
    selectedDates: [],
    searchMode: 'and', // Default to AND logic
    loading: false,
    error: null,
    selectedCard: null,
    showUnviewedOnly: false, // Client-side filter for unviewed cards
    showPrivateOnly: false, // Client-side filter for private cards
    showPublicOnly: false, // Client-side filter for public cards only
    hidePrivateFilterActivatedAt: null, // Timestamp when hide private filter was activated
    privateCardIdsAtActivation: new Set<string>(), // IDs of cards that were private when hide filter was activated
    hasUserInteracted: false,
    isInitialLoad: true,
  });

  // Determine current state type based on total results
  const currentStateType = useMemo((): AppStateType => {
    if (state.totalResults <= state.pageSize - 1) {
      return AppStateType.STATE_1_INITIAL;
    } else {
      return AppStateType.STATE_2_PAGINATED;
    }
  }, [state.totalResults, state.pageSize]);

  // Calculate pagination controls
  const paginationControls = useMemo((): PaginationControls => {
    const totalPages = Math.ceil(state.totalResults / state.pageSize);
    const startIndex = (state.currentGroupIndex - 1) * state.pageSize + 1;
    const endIndex = Math.min(state.currentGroupIndex * state.pageSize, state.totalResults);

    return {
      hasPrevious: state.currentGroupIndex > 1,
      hasNext: state.currentGroupIndex < totalPages,
      currentPage: state.currentGroupIndex,
      totalPages,
      startIndex,
      endIndex,
      totalResults: state.totalResults,
      pageSize: state.pageSize,
    };
  }, [state.currentGroupIndex, state.totalResults, state.pageSize]);

  // State transition function
  const transitionState = useCallback((newState: Partial<AppState>) => {
    setState(prevState => {
      const updatedState = { ...prevState, ...newState };
      
      // Ensure state consistency
      if (updatedState.totalResults <= updatedState.pageSize - 1) {
        // STATE 1: Force group index to 1 for small result sets
        updatedState.currentGroupIndex = 1;
      } else if (updatedState.currentGroupIndex < 1) {
        // Ensure group index is at least 1
        updatedState.currentGroupIndex = 1;
      }
      
      return updatedState;
    });
  }, []);

  // Filter action handler
  const handleFilterAction = useCallback((filterAction: FilterAction) => {
    setState(prevState => {
      // Reset to group index 1 for any new filter action
      return {
        ...prevState,
        currentGroupIndex: 1,
        activeFilters: [...prevState.activeFilters, filterAction],
        hasUserInteracted: true,
        isInitialLoad: false,
      };
    });
  }, []);

  // Remove filter action
  const removeFilterAction = useCallback((filterId: string) => {
    setState(prevState => {
      const updatedFilters = prevState.activeFilters.filter(f => f.id !== filterId);
      
      // If no filters remain, return to initial state
      if (updatedFilters.length === 0) {
        return {
          ...prevState,
          currentGroupIndex: 1,
          totalResults: 0,
          currentCards: [],
          activeFilters: [],
          searchQuery: '',
          searchTerms: [],
          selectedDates: [],
          searchMode: 'and', // Reset to AND logic
          showUnviewedOnly: false, // Reset unviewed filter
          showPrivateOnly: false, // Reset private filter
          hasUserInteracted: false,
          isInitialLoad: false, // Prevent auto-loading when filters are cleared
          // Keep pageSize unchanged when removing filters
        };
      }
      
      return {
        ...prevState,
        currentGroupIndex: 1,
        activeFilters: updatedFilters,
      };
    });
  }, []);

  // Toggle unviewed filter action (client-side only)
  const toggleUnviewedFilter = useCallback(() => {
    setState(prevState => ({
      ...prevState,
      showUnviewedOnly: !prevState.showUnviewedOnly,
      hasUserInteracted: true,
      isInitialLoad: false,
    }));
  }, []);

  // Toggle private filter action (client-side only)
  const togglePrivateFilter = useCallback(() => {
    setState(prevState => ({
      ...prevState,
      showPrivateOnly: !prevState.showPrivateOnly,
      hasUserInteracted: true,
      isInitialLoad: false,
    }));
  }, []);

  // Toggle hide private filter action (client-side only)
  const toggleHidePrivateFilter = useCallback((currentCards?: CardType[]) => {
    setState(prevState => {
      const newShowPublicOnly = !prevState.showPublicOnly;
      
      if (newShowPublicOnly) {
        // Activating the filter - capture current private card IDs
        const privateCardIds = new Set<string>();
        if (currentCards) {
          currentCards.forEach(card => {
            if (card.isPrivate) {
              privateCardIds.add(card.id);
            }
          });
        }
        
        return {
          ...prevState,
          showPublicOnly: true,
          hidePrivateFilterActivatedAt: Date.now(),
          privateCardIdsAtActivation: privateCardIds,
          hasUserInteracted: true,
          isInitialLoad: false,
        };
      } else {
        // Deactivating the filter - clear the stored data
        return {
          ...prevState,
          showPublicOnly: false,
          hidePrivateFilterActivatedAt: null,
          privateCardIdsAtActivation: new Set<string>(),
          hasUserInteracted: true,
          isInitialLoad: false,
        };
      }
    });
  }, []);

  // Navigation handlers for paginated states
  const goToNextGroup = useCallback(() => {
    if (currentStateType === AppStateType.STATE_2_PAGINATED && paginationControls.hasNext) {
      setState(prevState => ({
        ...prevState,
        currentGroupIndex: prevState.currentGroupIndex + 1,
        hasUserInteracted: true,
        isInitialLoad: false,
      }));
      // Scroll to top when navigating to next page
      window.scrollTo(0, 0);
    }
  }, [currentStateType, paginationControls.hasNext]);

  const goToPreviousGroup = useCallback(() => {
    if (currentStateType === AppStateType.STATE_2_PAGINATED && paginationControls.hasPrevious) {
      setState(prevState => ({
        ...prevState,
        currentGroupIndex: prevState.currentGroupIndex - 1,
        hasUserInteracted: true,
        isInitialLoad: false,
      }));
      // Scroll to top when navigating to previous page
      window.scrollTo(0, 0);
    }
  }, [currentStateType, paginationControls.hasPrevious]);

  const goToGroup = useCallback((groupIndex: number) => {
    if (currentStateType === AppStateType.STATE_2_PAGINATED &&
        groupIndex >= 1 &&
        groupIndex <= paginationControls.totalPages) {
      setState(prevState => ({
        ...prevState,
        currentGroupIndex: groupIndex,
        hasUserInteracted: true,
        isInitialLoad: false,
      }));
      // Scroll to top when navigating to a specific page
      window.scrollTo(0, 0);
    }
  }, [currentStateType, paginationControls.totalPages, state.totalResults, state.currentGroupIndex]);

  // Home action handler
  const handleHomeAction = useCallback(() => {
    setState({
      currentGroupIndex: 1,
      totalResults: 0,
      currentCards: [],
      pageSize: 50, // Reset to default page size
      activeFilters: [],
      searchQuery: '',
      searchTerms: [],
      selectedDates: [],
      searchMode: 'and', // Reset to AND logic
      loading: false,
      error: null,
      selectedCard: null,
      showUnviewedOnly: false, // Reset unviewed filter
      showPrivateOnly: false, // Reset private filter
      showPublicOnly: false, // Reset public-only filter
      hidePrivateFilterActivatedAt: null, // Reset hide private filter timestamp
      privateCardIdsAtActivation: new Set<string>(), // Reset private card IDs at activation
      hasUserInteracted: false,
      isInitialLoad: true,
    });
  }, []);

  // Update current cards (called by data fetching hooks)
  const updateCurrentCards = useCallback((cards: CardType[], totalResults: number, groupIndex?: number) => {
    setState(prevState => ({
      ...prevState,
      currentCards: cards,
      totalResults,
      loading: false,
      error: null,
      // Only update currentGroupIndex if explicitly passed (e.g., from initial load)
      // Otherwise preserve the current state to avoid overriding pagination navigation
      ...(groupIndex !== undefined && { currentGroupIndex: groupIndex }),
    }));
  }, []);

  // Update a specific card in the current cards array
  const updateSpecificCard = useCallback((cardId: string, updates: { isPrivate?: boolean; isViewed?: boolean }) => {
    setState(prevState => ({
      ...prevState,
      currentCards: prevState.currentCards.map(card => 
        card.id === cardId ? { ...card, ...updates } : card
      ),
    }));
  }, []);

  // Set loading state
  const setLoading = useCallback((loading: boolean) => {
    setState(prevState => ({ ...prevState, loading }));
  }, []);

  // Set error state
  const setError = useCallback((error: string | null) => {
    setState(prevState => ({ ...prevState, error, loading: false }));
  }, []);

  // Set selected card
  const setSelectedCard = useCallback((card: CardType | null) => {
    setState(prevState => ({
      ...prevState,
      selectedCard: card,
      // Only set isInitialLoad to false when opening a card, not when closing
      // This preserves carousel state when modal is closed
      ...(card !== null && { isInitialLoad: false })
    }));
  }, []);

  // Set page size
  const setPageSize = useCallback((pageSize: number) => {
    setState(prevState => ({ 
      ...prevState, 
      pageSize,
      // Reset to first page when changing page size
      currentGroupIndex: 1,
      hasUserInteracted: true,
      isInitialLoad: false
    }));
  }, []);

  return {
    state,
    currentStateType,
    paginationControls,
    transitionState,
    handleFilterAction,
    removeFilterAction,
    toggleUnviewedFilter,
    togglePrivateFilter,
    toggleHidePrivateFilter,
    goToNextGroup,
    goToPreviousGroup,
    goToGroup,
    handleHomeAction,
    updateCurrentCards,
    updateSpecificCard,
    setLoading,
    setError,
    setSelectedCard,
    setPageSize,
  };
};
