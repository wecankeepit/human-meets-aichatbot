import React, { useMemo, useState, useEffect, useCallback } from 'react';
import { signOut } from 'firebase/auth';
import { Routes, Route, useNavigate, useLocation } from 'react-router-dom';

import { auth } from './firebase-config'; // Import auth from your config
import { useAuth } from './hooks/useAuth';
import CardGrid from './components/CardGrid';
import Modal from './components/Modal';
import SearchBar from './components/SearchBar';
import Calendar from './components/Calendar/Calendar';
import Breadcrumb from './components/Breadcrumb';
import ArrowPagination from './components/ArrowPagination';
import CommentsSection from './components/CommentsSection';
import { useStateMachine } from './hooks/useStateMachine';
import { useStateDrivenData } from './hooks/useStateDrivenData';
import { useCalendarSync } from './hooks/useCalendarSync';
import { useActivityData } from './hooks/useActivityData';
import { useAllCards } from './hooks/useAllCards';
import { useCarousel } from './hooks/useCarousel';
import { useModalCards } from './hooks/useModalCards';
import { useStarredCards } from './hooks/useStarredCards';
import { useRandomDay } from './hooks/useRandomDay';
import { useDarkMode } from './hooks/useDarkMode';
import { generateDatesForMonth, generateDatesForYear, countCardsPerMonth } from './utils/calendarUtils';
import { initializeModalNavigation, updateModalNavigation, type ModalNavigationState } from './utils/modalNavigation';
import type { FilterAction } from './types/state';
import type { CardType } from './types/card';
import { AdminGate } from './components/AdminGate';
import { AdminDashboard } from './components/AdminDashboard';
import DarkModeToggle from './components/DarkModeToggle';
import StarredFilterToggle from './components/StarredFilterToggle';
import URLHandler from './components/URLHandler';
import FilterURLHandler from './components/FilterURLHandler';
import AboutModal from './components/AboutModal';
import FAQModal from './components/FAQModal';

// Permalink Handler Component
const PermalinkHandler: React.FC = () => {
  const location = useLocation();

  useEffect(() => {
    const urlParams = new URLSearchParams(location.search);
    const hasPermalinkParam = urlParams.has('permalink') || urlParams.has('static');

    if (hasPermalinkParam && location.pathname.startsWith('/card/')) {
      const slug = location.pathname.split('/card/')[1]?.replace('.html', '');
      if (slug) {
        // Redirect directly to the static SEO file
        window.location.href = `/seo/card/${slug}.html`;
        return;
      }
    }
    // No permalink parameter, continue with normal React app
  }, [location.pathname, location.search]);

  return null; // Let normal React app continue
};

// Admin authentication is now handled by the AdminGate component

// The main App component - now accessible to all users
const PublicApp: React.FC<{ isAdmin: boolean }> = ({ isAdmin }) => {
  // Add static flag to prevent React internal errors
  (PublicApp as any).displayName = 'PublicApp';
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { theme, toggleTheme } = useDarkMode();
  
  // All of the original App component's logic is now here
  const [homeClickCount, setHomeClickCount] = useState(0);
  const [highlightingEnabled, setHighlightingEnabled] = useState(true);
  const [imagesEnabled, setImagesEnabled] = useState<'none' | 'color' | 'b&w'>('b&w');
  const [isWindowshadeCollapsed, setIsWindowshadeCollapsed] = useState(false);
  const [showAdminDashboard, setShowAdminDashboard] = useState(false);
  const [expandAllCards, setExpandAllCards] = useState(isAdmin);
  const [expandInteraction, setExpandInteraction] = useState(false);
  const [areCommentsExpanded, setAreCommentsExpanded] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [showStarredOnly, setShowStarredOnly] = useState(false);
  const [modalOpenedFromCarousel, setModalOpenedFromCarousel] = useState(false);
  const [modalNavigationState, setModalNavigationState] = useState<ModalNavigationState | null>(null);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  const [modalOpenedFromExternal, setModalOpenedFromExternal] = useState(false);
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'success' | 'error'>('idle');
  const [syncMessage, setSyncMessage] = useState('');
  const [hasOverflowingCards, setHasOverflowingCards] = useState(false);
  const [carouselSelectedDate, setCarouselSelectedDate] = useState<Date | null>(null);
  const [showAboutModal, setShowAboutModal] = useState(false);
  const [showFAQModal, setShowFAQModal] = useState(false);
  const [hasScrolled, setHasScrolled] = useState(false);

  // Watch carousel selected date changes
  useEffect(() => {
    // Track carousel date changes for calendar sync
  }, [carouselSelectedDate]);

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 0) {
        setHasScrolled(true);
      }
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Mobile auto-collapse on scroll down
  useEffect(() => {
    let lastScrollY = window.scrollY;
    let ticking = false;

    const handleScroll = () => {
      if (!ticking) {
        requestAnimationFrame(() => {
          const currentScrollY = window.scrollY;
          const isScrollingDown = currentScrollY > lastScrollY;
          const isMobile = window.innerWidth < 768;

          // Auto-collapse on mobile when scrolling down
          if (isScrollingDown && isMobile && !isWindowshadeCollapsed && currentScrollY > 100) {
            setIsWindowshadeCollapsed(true);
          }

          lastScrollY = currentScrollY;
          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [isWindowshadeCollapsed]);

  // Handle window resize for mobile detection
  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Handle URL-based modal opening
  useEffect(() => {
    const path = location.pathname;
    if (path === '/about') {
      setShowAboutModal(true);
    } else if (path === '/faq') {
      setShowFAQModal(true);
    }
  }, [location.pathname]);

  // Handle modal close with navigation
  const handleAboutModalClose = () => {
    setShowAboutModal(false);
    if (location.pathname === '/about') {
      navigate('/', { replace: true });
    }
  };

  const handleFAQModalClose = () => {
    setShowFAQModal(false);
    if (location.pathname === '/faq') {
      navigate('/', { replace: true });
    }
  };

  // Handle modal open with navigation
  const handleAboutModalOpen = () => {
    setShowAboutModal(true);
    navigate('/about');
  };

  const handleFAQModalOpen = () => {
    setShowFAQModal(true);
    navigate('/faq');
  };
  
  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  const handleResyncAlgolia = async () => {
    // Check if we're in production (Firebase hosting)
    const isProduction = window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1';

    setSyncStatus('syncing');
    setSyncMessage('Starting Algolia sync...');

    try {
      if (isProduction) {
        // In production, show a message that this feature is not available
        setSyncStatus('error');
        setSyncMessage('⚠️ This feature is not available in production.\nPlease use the development environment or run the sync manually.');
        return;
      }

      setSyncMessage('Connecting to sync service...');

      const response = await fetch('/api/sync-algolia', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();

      if (result.success) {
        setSyncStatus('success');
        setSyncMessage(`✅ ${result.message || 'Algolia sync completed successfully!'}`);
      } else {
        throw new Error(result.message || 'Sync failed');
      }

    } catch (error) {
      console.error('Sync error:', error);
      setSyncStatus('error');
      setSyncMessage('❌ Sync failed. Please run the sync manually:\n• Terminal: npm run sync-algolia\n• Or start sync server: npm run sync-server');
    }

    // Reset after 8 seconds (longer for error messages with instructions)
    setTimeout(() => {
      setSyncStatus('idle');
      setSyncMessage('');
    }, 8000);
  };

  // Synchronize expandAllCards with isAdmin prop changes
  useEffect(() => {
    setExpandAllCards(isAdmin);
  }, [isAdmin]);
  const {
    state,
    paginationControls,
    handleFilterAction,
    removeFilterAction,
    toggleUnviewedFilter,
    togglePrivateFilter,
    toggleHidePrivateFilter,
    goToNextGroup,
    goToPreviousGroup,
    handleHomeAction,
    updateCurrentCards,
    updateSpecificCard,
    setLoading,
    setError,
    setSelectedCard,
    setPageSize,
    transitionState,
  } = useStateMachine();



  // Starred cards functionality
  const { starredCardIds, getStarredCards } = useStarredCards();

  // Auto-deactivate starred filter if no starred cards remain
  useEffect(() => {
    if (showStarredOnly && (starredCardIds || []).length === 0) {
      setShowStarredOnly(false);
      // Remove starred filter from active filters
      const starredFilter = state.activeFilters.find(f => f.type === 'starred');
      if (starredFilter) {
        removeFilterAction(starredFilter.id);
      }
    }
  }, [starredCardIds, showStarredOnly, state.activeFilters, removeFilterAction]);




  const { activeDates } = useActivityData(isAdmin); // REMOVED totalDocuments
  // Check if we're loading from a filter URL to prioritize big Firebase download
  const isLoadingFromFilterUrl = useMemo(() => {
    return state.isInitialLoad && location.pathname === '/filter';
  }, [state.isInitialLoad, location.pathname]);

  // Use random day cards for carousel instead of all cards
  const shouldFetchRandomDay = !state.hasUserInteracted && activeDates.size > 0 && !isLoadingFromFilterUrl;
  const activeDatesArray = useMemo(() => Array.from(activeDates), [activeDates]);
  const { cards: randomDayCards } = useRandomDay(activeDatesArray, shouldFetchRandomDay, refreshTrigger, isAdmin);
  
  // Fetch accessible cards for accurate public count display
  // When loading from filter URL, start the big download immediately
  const shouldFetchAccessibleCards = state.hasUserInteracted || randomDayCards.length > 0 || isLoadingFromFilterUrl;
  const { allCards: accessibleCards, loading: accessibleCardsLoading } = useAllCards(isAdmin, shouldFetchAccessibleCards);

  // Fetch all cards for timeline navigation - prefetch after carousel loads for better performance
  const isModalOpen = state.selectedCard !== null;
  const shouldFetchModalCards = isModalOpen && !modalOpenedFromCarousel;

  // Prefetch modal cards in background when random day cards are loaded and user hasn't interacted
  // This eliminates delay when opening first non-carousel modal
  // Use randomDayCards instead of currentCarouselCards to avoid circular dependency
  const shouldPrefetchModalCards = randomDayCards.length > 0 && !state.hasUserInteracted;
  const shouldFetchAllCards = shouldFetchModalCards || shouldPrefetchModalCards || showStarredOnly;

  // Get allCards from useModalCards hook first
  const { allCards, loading: modalCardsLoading } = useModalCards(shouldFetchAllCards, isAdmin, refreshTrigger);

  const carouselInteractionState = state.hasUserInteracted || state.selectedCard !== null || expandInteraction || areCommentsExpanded || hasScrolled || location.pathname.startsWith('/filter');

  // Callback to trigger new random day fetch for carousel
  const triggerCarouselRefresh = useCallback(() => {
    // Deactivate starred filter when user refreshes carousel
    if (showStarredOnly) {
      setShowStarredOnly(false);
      // Remove starred filter from active filters
      const starredFilter = state.activeFilters.find(f => f.type === 'starred');
      if (starredFilter) {
        removeFilterAction(starredFilter.id);
      }
    }

    setRefreshTrigger(prev => prev + 1);
  }, [setRefreshTrigger, showStarredOnly, state.activeFilters]);

  // Callback to handle carousel selected date changes
  const handleCarouselDateChange = useCallback((date: Date | null) => {
    setCarouselSelectedDate(date);
  }, []);

  const { currentCarouselCards, isAnimating } = useCarousel({
    allCards: randomDayCards, // Use random day cards for carousel
    fullCardArray: allCards, // Full card array for internal data selection
    activeDates: activeDates, // Active dates for random day selection
    isUserInteracting: carouselInteractionState,
    carouselInterval: 12000, // 12 seconds
    onRefreshTrigger: triggerCarouselRefresh, // Trigger new random day fetch (fallback)
    onSelectedDateChange: handleCarouselDateChange // Handle carousel date changes
  });



  useStateDrivenData(state, updateCurrentCards, setLoading, setError, isAdmin, refreshTrigger, allCards);

  // Determine carousel selected date for calendar sync
  const calendarCarouselDate = !state.hasUserInteracted ? carouselSelectedDate : null;

  const calendarSync = useCalendarSync(state.currentCards, calendarCarouselDate);

  // Calculate month counts from downloaded cards when the big Firebase request is completed
  const monthCounts = useMemo(() => {
    // Only calculate when allCards is loaded and not loading (big Firebase request completed)
    if (allCards.length > 0 && !modalCardsLoading) {
      return countCardsPerMonth(allCards);
    }
    return undefined;
  }, [allCards, modalCardsLoading]);



  // Emergency debugging: Check if cards are being passed correctly
  const cardsToRender = useMemo(() => {
    // Check if there are any active filters
    const hasActiveFilters = state.searchTerms.length > 0 ||
                            (state.searchQuery && state.searchQuery.trim()) ||
                            state.selectedDates.length > 0 ||
                            state.activeFilters.some(f => f.type === 'tag') ||
                            state.activeFilters.some(f => f.type === 'starred') ||
                            showStarredOnly;

    // Debug logging removed - issue is in data fetching layer

    let baseCards: CardType[] = [];

    // Show carousel cards when there are no active filters and user hasn't interacted
    // This includes both initial load state and when returning from carousel modal
    // BUT NOT when we're on a filter URL (even if hasUserInteracted is still false)
    if (!state.hasUserInteracted && !hasActiveFilters && !location.pathname.startsWith('/filter')) {
      // Filter out any null/undefined cards from carousel
      baseCards = (currentCarouselCards || []).filter(card => card && card.id);
    }
    // If user has interacted and there are active filters, show filtered results (even if empty)
    // OR if we're on a filter URL (even during initial load)
    else if ((state.hasUserInteracted && hasActiveFilters) || location.pathname.startsWith('/filter')) {
      baseCards = (state.currentCards || []).filter(card => card && card.id);

      // Apply starred filter if active - show ALL starred cards from all downloaded cards
      if (showStarredOnly) {
        if (allCards.length > 0) {
          baseCards = getStarredCards(allCards);
        } else if (!modalCardsLoading) {
          // Fallback to current cards if allCards is not available and not loading
          baseCards = getStarredCards(state.currentCards || []);
        }
        // If modalCardsLoading is true, keep the current baseCards (don't change anything)
      }
    }
    // If filters were cleared (no active filters, user has interacted), show empty
    else if (!hasActiveFilters && state.hasUserInteracted) {
      baseCards = [];
    }
    // Fallback to carousel cards when no filters are active and user hasn't interacted
    else {
      baseCards = (currentCarouselCards || []).filter(card => card && card.id);
    }

    // Apply admin filters to the base cards
    if (isAdmin) {
      if (state.showUnviewedOnly) {
        baseCards = baseCards.filter(card => !card.isViewed);
      }
      if (state.showPrivateOnly) {
        baseCards = baseCards.filter(card => card.isPrivate);
      }
      if (state.showPublicOnly && state.hidePrivateFilterActivatedAt && state.privateCardIdsAtActivation.size > 0) {
        // Sticky behavior: only hide cards that were private when the filter was activated
        baseCards = baseCards.filter(card => !state.privateCardIdsAtActivation.has(card.id));
      } else if (state.showPublicOnly) {
        // Standard filtering when no stored private card IDs are available
        baseCards = baseCards.filter(card => !card.isPrivate);
      }
    }


    return baseCards;
  }, [
    state.searchTerms, 
    state.searchQuery, 
    state.selectedDates, 
    state.activeFilters, 
    state.hasUserInteracted, 
    // Always include currentCards in dependencies - sticky behavior is handled by using stickyCardsRef
    state.currentCards,
    currentCarouselCards, 
    showStarredOnly, 
    getStarredCards, 
    isAdmin, 
    state.showUnviewedOnly, 
    state.showPrivateOnly, 
    state.showPublicOnly, 
    state.hidePrivateFilterActivatedAt, 
    state.privateCardIdsAtActivation.size
  ]);



  // Timeline navigation functionality - only when modal is open and NOT from carousel
  // Timeline navigation is now handled by the modal navigation system

  // Handle date selection (Filter Action)
  const handleDateSelect = (date: Date | null, ctrlKey: boolean = false, hasCurrentCards: boolean = false) => {
    if (date) {
      const dateString = date.toISOString().split('T')[0]; // YYYY-MM-DD format
      const isAlreadySelected = state.selectedDates.some(d => d.toISOString().split('T')[0] === dateString);

      // Deactivate starred filter when user clicks on a date
      if (showStarredOnly) {
        setShowStarredOnly(false);
        // Remove starred filter from active filters
        const starredFilter = state.activeFilters.find(f => f.type === 'starred');
        if (starredFilter) {
          removeFilterAction(starredFilter.id);
        }
      }

      // If Ctrl+click: Add to selection (OR logic) - current behavior
      if (ctrlKey) {
        if (!isAlreadySelected) {
          const filterAction: FilterAction = {
            id: `date-${Date.now()}`,
            type: 'date',
            value: dateString,
            timestamp: Date.now(),
            label: date.toLocaleDateString('en-US', {
              year: 'numeric',
              month: 'short',
              day: 'numeric'
            })
          };

          handleFilterAction(filterAction);

          transitionState({
            selectedDates: [...state.selectedDates, date],
            hasUserInteracted: true,
            isInitialLoad: false
          });
        }
      }
      // If clicking on a day that already has a red box (is already selected): Remove it
      else if (hasCurrentCards && isAlreadySelected) {
        const filterToRemove = state.activeFilters.find(f =>
          f.type === 'date' && f.value === dateString
        );
        if (filterToRemove) {
          removeFilterAction(filterToRemove.id);
        }

        transitionState({
          selectedDates: state.selectedDates.filter(d =>
            d.toISOString().split('T')[0] !== dateString
          ),
          hasUserInteracted: true,
          isInitialLoad: false
        });
      }
      // If normal click on a day without red box: Replace the last selected date with the new date
      else if (!hasCurrentCards && state.selectedDates.length > 0) {
        const lastDate = state.selectedDates[state.selectedDates.length - 1];
        const lastDateString = lastDate.toISOString().split('T')[0];

        // Remove the last date's filter
        const filterToRemove = state.activeFilters.find(f =>
          f.type === 'date' && f.value === lastDateString
        );
        if (filterToRemove) {
          removeFilterAction(filterToRemove.id);
        }

        // Add the new date's filter
        const filterAction: FilterAction = {
          id: `date-${Date.now()}`,
          type: 'date',
          value: dateString,
          timestamp: Date.now(),
          label: date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
          })
        };

        handleFilterAction(filterAction);

        // Replace the last date with the new date
        const newSelectedDates = [...state.selectedDates.slice(0, -1), date];

        transitionState({
          selectedDates: newSelectedDates,
          hasUserInteracted: true,
          isInitialLoad: false
        });
      }
      // If no dates selected and clicking on a day without red box: Add it (first selection)
      else if (!hasCurrentCards && state.selectedDates.length === 0) {
        const filterAction: FilterAction = {
          id: `date-${Date.now()}`,
          type: 'date',
          value: dateString,
          timestamp: Date.now(),
          label: date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
          })
        };

        handleFilterAction(filterAction);

        transitionState({
          selectedDates: [date],
          hasUserInteracted: true,
          isInitialLoad: false
        });
      }
    }
  };

  // Handle month selection (Filter Action)
  const handleMonthSelect = (year: number, month: number) => {
    const monthString = `${year}-${String(month + 1).padStart(2, '0')}`; // YYYY-MM format
    const monthDate = new Date(year, month, 1);

    // Deactivate starred filter when user selects a month
    if (showStarredOnly) {
      setShowStarredOnly(false);
      // Remove starred filter from active filters
      const starredFilter = state.activeFilters.find(f => f.type === 'starred');
      if (starredFilter) {
        removeFilterAction(starredFilter.id);
      }
    }

    const filterAction: FilterAction = {
      id: `month-${Date.now()}`,
      type: 'month',
      value: monthString,
      timestamp: Date.now(),
      label: monthDate.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long'
      })
    };

    handleFilterAction(filterAction);

    const monthDates = generateDatesForMonth(year, month);

    transitionState({
      selectedDates: [...state.selectedDates, ...monthDates],
      hasUserInteracted: true,
      isInitialLoad: false
    });
  };

  // Handle year selection (Filter Action)
  const handleYearSelect = (year: number) => {
    const yearString = String(year); // YYYY format
    const yearDate = new Date(year, 0, 1);

    // Deactivate starred filter when user selects a year
    if (showStarredOnly) {
      setShowStarredOnly(false);
      // Remove starred filter from active filters
      const starredFilter = state.activeFilters.find(f => f.type === 'starred');
      if (starredFilter) {
        removeFilterAction(starredFilter.id);
      }
    }

    const filterAction: FilterAction = {
      id: `year-${Date.now()}`,
      type: 'year',
      value: yearString,
      timestamp: Date.now(),
      label: yearDate.toLocaleDateString('en-US', {
        year: 'numeric'
      })
    };

    handleFilterAction(filterAction);

    const yearDates = generateDatesForYear(year);

    transitionState({
      selectedDates: [...state.selectedDates, ...yearDates],
      hasUserInteracted: true,
      isInitialLoad: false
    });
  };

  // Handle search submission (Filter Action)
  const handleAddSearchTerm = (term: string) => {
    if (term.trim()) {
      const trimmedTerm = term.trim();

      // Deactivate starred filter when user performs a search
      if (showStarredOnly) {
        setShowStarredOnly(false);
        // Remove starred filter from active filters
        const starredFilter = state.activeFilters.find(f => f.type === 'starred');
        if (starredFilter) {
          removeFilterAction(starredFilter.id);
        }
      }

      const filterAction: FilterAction = {
        id: `search-${Date.now()}`,
        type: 'search',
        value: trimmedTerm,
        timestamp: Date.now(),
        label: `"${trimmedTerm}"`
      };

      handleFilterAction(filterAction);

      transitionState({
        searchTerms: [...state.searchTerms, trimmedTerm],
        searchQuery: '',
        hasUserInteracted: true,
        isInitialLoad: false
      });
      // Reset expand interaction when user performs real interaction
      setExpandInteraction(false);
    }
  };

  // Handle search query changes (real-time filtering)
  const handleSearchQueryChange = (query: string) => {
    // Deactivate starred filter when user types in search box
    if (showStarredOnly) {
      setShowStarredOnly(false);
      // Remove starred filter from active filters
      const starredFilter = state.activeFilters.find(f => f.type === 'starred');
      if (starredFilter) {
        removeFilterAction(starredFilter.id);
      }
    }

    transitionState({
      searchQuery: query,
      hasUserInteracted: true,
      isInitialLoad: false
    });
    // Reset expand interaction when user performs real interaction
    setExpandInteraction(false);
  };

  // Handle breadcrumb filter removal
  const handleRemoveFilter = (filterId: string) => {
    const filterToRemove = state.activeFilters.find(f => f.id === filterId);
    if (!filterToRemove) return;

    removeFilterAction(filterId);

    if (filterToRemove.type === 'search') {
      transitionState({
        searchTerms: state.searchTerms.filter(term => term !== filterToRemove.value),
        hasUserInteracted: true,
        isInitialLoad: false
      });
    } else if (filterToRemove.type === 'date') {
      transitionState({
        selectedDates: state.selectedDates.filter(date =>
          date.toISOString().split('T')[0] !== filterToRemove.value
        ),
        hasUserInteracted: true,
        isInitialLoad: false
      });
    } else if (filterToRemove.type === 'month') {
      const [yearStr, monthStr] = filterToRemove.value.split('-');
      const year = parseInt(yearStr);
      const month = parseInt(monthStr) - 1;

      transitionState({
        selectedDates: state.selectedDates.filter(date =>
          !(date.getFullYear() === year && date.getMonth() === month)
        ),
        hasUserInteracted: true,
        isInitialLoad: false
      });
    } else if (filterToRemove.type === 'year') {
      const year = parseInt(filterToRemove.value);

      transitionState({
        selectedDates: state.selectedDates.filter(date =>
          date.getFullYear() !== year
        ),
        hasUserInteracted: true,
        isInitialLoad: false
      });
    } else if (filterToRemove.type === 'starred') {
      setShowStarredOnly(false);
      transitionState({
        hasUserInteracted: true,
        isInitialLoad: false
      });
    }
  };

  // Handle home click
  const handleHomeClick = () => {
    // Deactivate starred filter when user clicks home
    if (showStarredOnly) {
      setShowStarredOnly(false);
      // Remove starred filter from active filters
      const starredFilter = state.activeFilters.find(f => f.type === 'starred');
      if (starredFilter) {
        removeFilterAction(starredFilter.id);
      }
    }

    handleHomeAction();
    setHomeClickCount(prev => prev + 1);

    // Mark user interaction when clicking home
    if (!state.hasUserInteracted) {
      transitionState({ hasUserInteracted: true, isInitialLoad: false });
    }
    // Reset expand interaction when user performs real interaction
    setExpandInteraction(false);
  };

  // Handle search mode toggle
  const handleToggleSearchMode = () => {
    const newMode = state.searchMode === 'and' ? 'or' : 'and';
    transitionState({
      searchMode: newMode,
      hasUserInteracted: true,
      isInitialLoad: false
    });
    // Reset expand interaction when user performs real interaction
    setExpandInteraction(false);
  };

  // Handle applying multiple filters from URL (for FilterURLHandler)
  const handleApplyFiltersFromUrl = (filters: FilterAction[], searchMode: 'and' | 'or', page: number) => {
    // Clear existing filters first
    state.activeFilters.forEach(filter => {
      removeFilterAction(filter.id);
    });

    // Reset starred filter if it was active
    if (showStarredOnly) {
      setShowStarredOnly(false);
    }

    // Prepare arrays for state updates
    const newSearchTerms: string[] = [];
    const newSelectedDates: Date[] = [];

    // Apply all filters from URL
    
    filters.forEach(filter => {
      handleFilterAction(filter);
      
      // Build state arrays based on filter types
      if (filter.type === 'search') {
        newSearchTerms.push(filter.value);
      } else if (filter.type === 'date') {
        try {
          // Parse date correctly without timezone conversion
          // Expected format: YYYY-MM-DD
          const [year, month, day] = filter.value.split('-').map(Number);
          const date = new Date(year, month - 1, day); // month is 0-indexed
          newSelectedDates.push(date);
        } catch (error) {
          console.error('Invalid date in URL filter:', filter.value);
        }
      } else if (filter.type === 'month') {
        try {
          // Convert month filter (YYYY-MM) to dates
          const [year, month] = filter.value.split('-');
          const monthDates = generateDatesForMonth(parseInt(year), parseInt(month) - 1);
          newSelectedDates.push(...monthDates);
        } catch (error) {
          console.error('Invalid month in URL filter:', filter.value);
        }
      } else if (filter.type === 'year') {
        try {
          // Convert year filter to dates
          const year = parseInt(filter.value);
          const yearDates = generateDatesForYear(year);
          newSelectedDates.push(...yearDates);
        } catch (error) {
          console.error('Invalid year in URL filter:', filter.value);
        }
      }
    });

    // Update state with all changes at once
    transitionState({
      searchTerms: newSearchTerms,
      searchQuery: '',
      selectedDates: newSelectedDates,
      searchMode: searchMode,
      currentGroupIndex: page,
      hasUserInteracted: true,
      isInitialLoad: false
    });

    // Reset expand interaction
    setExpandInteraction(false);
  };

  // Handle highlighting toggle
  const handleToggleHighlighting = () => {
    setHighlightingEnabled(prev => !prev);
    // Reset expand interaction when user performs real interaction
    setExpandInteraction(false);
  };

  // Handle image display selection
  const handleImageDisplayChange = (value: 'none' | 'color' | 'b&w') => {
    setImagesEnabled(value);
    // Reset expand interaction when user performs real interaction
    setExpandInteraction(false);
  };

  // Handle expand all cards toggle
  const handleToggleExpandAll = () => {
    setExpandAllCards(prev => !prev);
    // Reset expand interaction when user performs real interaction
    setExpandInteraction(false);
  };

  // Handle starred filter toggle
  const handleToggleStarredFilter = () => {
    const newState = !showStarredOnly;
    setShowStarredOnly(newState);

    if (newState) {
      // Only activate if there are starred cards
      if ((starredCardIds || []).length > 0) {
        // Clear all existing filters when activating starred view
        state.activeFilters.forEach(filter => {
          removeFilterAction(filter.id);
        });

        // Clear selected dates
        if (state.selectedDates.length > 0) {
          transitionState({
            selectedDates: [],
            hasUserInteracted: true,
            isInitialLoad: false
          });
        }

        // Clear search terms and query
        if (state.searchTerms.length > 0 || state.searchQuery) {
          transitionState({
            searchTerms: [],
            searchQuery: '',
            hasUserInteracted: true,
            isInitialLoad: false
          });
        }

        // Add starred filter
        const filterAction: FilterAction = {
          id: `starred-${Date.now()}`,
          type: 'starred',
          value: 'starred',
          timestamp: Date.now(),
          label: '⭐ My Starred Cards'
        };
        handleFilterAction(filterAction);
      } else {
        // No starred cards, don't activate
        setShowStarredOnly(false);
        return;
      }
    } else {
      // Remove starred filter - find and remove it
      const starredFilter = state.activeFilters.find(f => f.type === 'starred');
      if (starredFilter) {
        removeFilterAction(starredFilter.id);
      }
    }

    // Mark user interaction when toggling starred filter
    if (!state.hasUserInteracted) {
      transitionState({ hasUserInteracted: true, isInitialLoad: false });
    }
    // Reset expand interaction when user performs real interaction
    setExpandInteraction(false);
  };

  // Handle windowshade toggle
  const handleToggleWindowshade = () => {
    setIsWindowshadeCollapsed(prev => !prev);
    // Reset expand interaction when user performs real interaction
    setExpandInteraction(false);
  };

  // Handle user interaction (for stopping carousel)
  // const handleUserInteraction = () => {
  //   if (!state.hasUserInteracted) {
  //     transitionState({ hasUserInteracted: true, isInitialLoad: false });
  //   }
  // };

  // Handle expand interaction (stops carousel but doesn't change layout)
  const handleExpandInteraction = () => {
    // Set expand interaction flag to stop carousel without changing layout
    // This allows expand to work in carousel view without switching to grid layout
    setExpandInteraction(true);
  };

  // Handle overflow changes from CardGrid
  const handleOverflowChange = useCallback((hasOverflowingCards: boolean) => {
    setHasOverflowingCards(hasOverflowingCards);
  }, []);

  // Determine if current page has expandable cards
  // In admin mode: always show expand control
  // In public mode: only show if there are overflowing cards
  const hasExpandableCards = useMemo(() => {
    if (isAdmin) {
      // Admin mode: always show expand control
      return true;
    }

    // Public mode: only show if there are overflowing cards
    return hasOverflowingCards;
  }, [isAdmin, hasOverflowingCards]);

  // Handle card selection with user interaction tracking
  const handleCardSelect = (card: CardType) => {
    setSelectedCard(card);
    // Detect if opened from carousel
    const isFromCarousel = !state.hasUserInteracted && currentCarouselCards.some(c => c.id === card.id);
    setModalOpenedFromCarousel(isFromCarousel);
    setModalOpenedFromExternal(false); // Reset external flag for internal navigation
    // Don't mark as user interacted when clicking carousel cards
    // This preserves the carousel view when modal is opened from carousel
    // User interaction will be marked when they perform other actions like search/filter
  };

  // Handle card updates that sync between modal and card view
  const handleCardUpdate = () => {
    // Trigger a refresh of the current data
    setRefreshTrigger(prev => prev + 1);
  };

  // Handle specific card updates to sync between modal and card view
  const handleSpecificCardUpdate = (cardId: string, updates: { isPrivate?: boolean; isViewed?: boolean }) => {
    // Update the selected card if it matches the updated card
    if (state.selectedCard && state.selectedCard.id === cardId) {
      setSelectedCard({
        ...state.selectedCard,
        ...updates
      });
    }
    
    // Update the card in the current cards array
    updateSpecificCard(cardId, updates);
    
    // Don't trigger a full refresh for card updates - the local state update is sufficient
    // The sticky behavior should prevent navigation from changing anyway
    // setRefreshTrigger(prev => prev + 1); // Removed to prevent infinite Firebase requests
  };

  // Wrapper for toggle hide private filter that passes current cards
  const handleToggleHidePrivateFilter = () => {
    toggleHidePrivateFilter(cardsToRender);
  };

  // Update selected card when current cards are refreshed
  useEffect(() => {
    if (state.selectedCard && state.currentCards.length > 0) {
      const updatedCard = state.currentCards.find(card => card.id === state.selectedCard!.id);
      if (updatedCard && (
        updatedCard.isPrivate !== state.selectedCard.isPrivate ||
        updatedCard.isViewed !== state.selectedCard.isViewed
      )) {
        setSelectedCard(updatedCard);
      }
    }
  }, [state.currentCards, state.selectedCard]);

  const handleModalNavigate = (direction: 'prev' | 'next') => {
    if (!state.selectedCard || !modalNavigationState) return;

    // Determine target card based on direction
    let targetCard: CardType | undefined;
    if (direction === 'prev') {
      targetCard = modalNavigationState.pagePrevCard;
    } else {
      targetCard = modalNavigationState.pageNextCard;
    }

    // Navigate to target card if available
    if (targetCard) {
      // Update the navigation state efficiently (lightweight operation)
      const updatedNavigationState = updateModalNavigation(
        modalNavigationState,
        targetCard.id,
        {
          adminMode: isAdmin,
          allowFallbackNavigation: true
        }
      );

      // Store the updated navigation state
      setModalNavigationState(updatedNavigationState);

      // Navigate to the target card
      setSelectedCard(targetCard);
    }
  };

  // Handle timeline navigation
  const handleTimelineNavigate = (direction: 'prev' | 'next') => {
    if (!state.selectedCard || !modalNavigationState) return;

    // Determine target card based on direction
    let targetCard: CardType | undefined;
    if (direction === 'prev') {
      targetCard = modalNavigationState.timelinePrevCard;
    } else {
      targetCard = modalNavigationState.timelineNextCard;
    }

    // Navigate to target card if available
    if (targetCard) {
      // Update the navigation state efficiently (lightweight operation)
      const updatedNavigationState = updateModalNavigation(
        modalNavigationState,
        targetCard.id,
        {
          adminMode: isAdmin,
          allowFallbackNavigation: true
        }
      );

      // Store the updated navigation state
      setModalNavigationState(updatedNavigationState);

      // Navigate to the target card
      setSelectedCard(targetCard);
    }
  };

  // Handle category click from modal - treat as category filter
  const handleCategoryClick = (category: string) => {
    if (category.trim()) {
      // Deactivate starred filter when user clicks category tags
      if (showStarredOnly) {
        setShowStarredOnly(false);
        // Remove starred filter from active filters
        const starredFilter = state.activeFilters.find(f => f.type === 'starred');
        if (starredFilter) {
          removeFilterAction(starredFilter.id);
        }
      }

      const filterAction: FilterAction = {
        id: `tag-${Date.now()}`,
        type: 'tag',
        value: category.trim(),
        timestamp: Date.now(),
        label: `"${category.trim()}"`
      };

      handleFilterAction(filterAction);

      // Mark user interaction when clicking category tags
      if (!state.hasUserInteracted) {
        transitionState({ hasUserInteracted: true, isInitialLoad: false });
      }
    }
  };

  // Handle session title click from modal - treat as session title filter
  const handleSessionTitleClick = (sessionTitle: string) => {
    if (sessionTitle.trim()) {
      // Deactivate starred filter when user clicks session title
      if (showStarredOnly) {
        setShowStarredOnly(false);
        // Remove starred filter from active filters
        const starredFilter = state.activeFilters.find(f => f.type === 'starred');
        if (starredFilter) {
          removeFilterAction(starredFilter.id);
        }
      }

      const filterAction: FilterAction = {
        id: `session-${Date.now()}`,
        type: 'tag',
        value: sessionTitle.trim(),
        timestamp: Date.now(),
        label: `"${sessionTitle.trim()}"`
      };

      handleFilterAction(filterAction);

      // Mark user interaction when clicking session title
      if (!state.hasUserInteracted) {
        transitionState({ hasUserInteracted: true, isInitialLoad: false });
      }
    }
  };

  // Breadcrumb items generation
  const breadcrumbItems = useMemo(() => {
    const items = state.activeFilters.map(filter => ({
      id: filter.id,
      label: filter.label || filter.value,
      type: filter.type,
      value: filter.value,
      removable: true
    }));

    // Add AND/OR toggle if there are multiple filters that can be combined
    // Get all text-based filters (search terms and tag filters)
    const tagFilters = state.activeFilters.filter(f => f.type === 'tag');
    const allTextFilters = [...state.searchTerms, ...tagFilters.map(f => f.value)];

    // Show toggle when:
    // 1. There are selected dates and any text-based filters (after user interaction)
    // 2. There are multiple text-based filters (search terms or tags)
    const shouldShowToggle = (state.selectedDates.length > 0 && state.hasUserInteracted && allTextFilters.length > 0) ||
                             (allTextFilters.length > 1);
    
    if (shouldShowToggle) {
      items.push({
        id: 'search-mode-toggle',
        label: (state.searchMode || 'and').toUpperCase(),
        type: 'toggle',
        value: state.searchMode || 'and',
        removable: false
      });
    }

    return items;
  }, [state.activeFilters, state.selectedDates, state.hasUserInteracted, state.searchTerms, state.searchMode]);

  // Combine committed search terms with current query for real-time highlighting
  const allSearchTermsForHighlighting = useMemo(() => {
    if (!highlightingEnabled) {
      return [];
    }
    
    const terms = [...state.searchTerms];
    
    // Add current query if user is typing
    if (state.searchQuery && state.searchQuery.trim()) {
      terms.push(state.searchQuery.trim());
    }
    
    // Add tag/category filter values (like "Business & Finance")
    const tagFilters = state.activeFilters.filter(f => f.type === 'tag');
    tagFilters.forEach(filter => {
      if (filter.value && filter.value.trim()) {
        terms.push(filter.value.trim());
      }
    });
    
    return terms;
  }, [state.searchTerms, state.searchQuery, state.activeFilters, highlightingEnabled]);

  // Determine if we should show session titles
  const showSessionTitles = state.hasUserInteracted || state.searchTerms.length > 0;

    // Use efficient modal navigation with state management
    const modalNavigationProps = useMemo(() => {
      if (!state.selectedCard) {
        // No card selected, return empty navigation
        return {
          canNavigatePrev: false,
          canNavigateNext: false,
          sequenceNumber: undefined,
          canNavigateTimelinePrev: false,
          canNavigateTimelineNext: false,
          navigationContext: null
        };
      }

      const currentCardId = state.selectedCard.id;

      // Check if we need to initialize a new navigation state
      const needsNewState = !modalNavigationState ||
                           modalNavigationState.currentCardId !== currentCardId;

      if (needsNewState) {
        // Determine context-specific arrays and options
        let pageArray: CardType[] = [];
        let timelineArray: CardType[] = [];
        let enableTimelineNav = true;

        // Calculate active filters for context detection
        const hasActiveFilters = state.searchTerms.length > 0 ||
                                (state.searchQuery && state.searchQuery.trim()) ||
                                state.selectedDates.length > 0 ||
                                state.activeFilters.some(f => f.type === 'tag') ||
                                state.activeFilters.some(f => f.type === 'starred') ||
                                showStarredOnly;

        // Context 1: Carousel modal (limited timeline available)
        if (modalOpenedFromCarousel) {
          pageArray = currentCarouselCards;
          timelineArray = currentCarouselCards; // Same as page when full timeline unavailable
          enableTimelineNav = false; // Disable timeline nav in carousel context
        }
        // Context 2: Direct URL access (no current cards but allCards available)
        // Only use this for actual direct URL access, not when in filtered/starred views
        else if (state.currentCards.length === 0 && allCards.length > 0 && !showStarredOnly && !hasActiveFilters) {
          pageArray = allCards;
          timelineArray = allCards;
        }
        // Context 3: Regular navigation (starred view, filtered views, etc.)
        else {
          // For starred view, ensure we use only starred cards for navigation
          if (showStarredOnly && allCards.length > 0) {
            // Use starred cards from allCards for consistent navigation
            pageArray = getStarredCards(allCards);
          } else {
            // Use cardsToRender as page array (current visible cards)
            pageArray = cardsToRender;
          }

          // Use allCards as timeline when available, otherwise fall back to currentCards
          timelineArray = allCards.length > 0 ? allCards : state.currentCards;
        }

        // Initialize navigation state (expensive operation - only done once)
        const newNavigationState = initializeModalNavigation(
          pageArray,
          timelineArray,
          currentCardId,
          {
            enableTimelineNavigation: enableTimelineNav,
            adminMode: isAdmin,
            allowFallbackNavigation: true
          }
        );

        // Store the navigation state for future updates
        setModalNavigationState(newNavigationState);

        // Return the navigation results
        return {
          canNavigatePrev: newNavigationState.canNavigatePagePrev,
          canNavigateNext: newNavigationState.canNavigatePageNext,
          sequenceNumber: newNavigationState.pageSequenceNumber,
          canNavigateTimelinePrev: newNavigationState.canNavigateTimelinePrev,
          canNavigateTimelineNext: newNavigationState.canNavigateTimelineNext,
          navigationContext: newNavigationState
        };
      } else {
        // Use existing navigation state (efficient update)
        return {
          canNavigatePrev: modalNavigationState.canNavigatePagePrev,
          canNavigateNext: modalNavigationState.canNavigatePageNext,
          sequenceNumber: modalNavigationState.pageSequenceNumber,
          canNavigateTimelinePrev: modalNavigationState.canNavigateTimelinePrev,
          canNavigateTimelineNext: modalNavigationState.canNavigateTimelineNext,
          navigationContext: modalNavigationState
        };
      }
    }, [modalOpenedFromCarousel, currentCarouselCards, state.selectedCard, cardsToRender, state.currentCards, allCards, isAdmin, showStarredOnly, state.hasUserInteracted, starredCardIds, getStarredCards, state.searchTerms, state.searchQuery, state.selectedDates, state.activeFilters, modalNavigationState]);

  return (
    // The entire JSX from the original App function goes here
    <div className="min-h-screen bg-white dark:bg-black transition-colors duration-200">
      {/* Handle permalink requests for SEO */}
      <PermalinkHandler />

      <URLHandler
        allCards={allCards}
        selectedCard={state.selectedCard}
        setSelectedCard={setSelectedCard}
        isAdmin={isAdmin}
        onExternalNavigation={() => {
          setModalOpenedFromExternal(true);
          setModalOpenedFromCarousel(false);
        }}
      />

      <FilterURLHandler
        state={state}
        onApplyFilters={handleApplyFiltersFromUrl}
        onNavigateToHome={handleHomeAction}
        disabled={isLoadingFromFilterUrl && accessibleCardsLoading}
      />

      {/* Dark Mode Toggle - Hidden when collapse shade is showing on mobile */}
      <div className={`${isWindowshadeCollapsed ? 'md:block hidden' : 'block'}`}>
        <DarkModeToggle />
      </div>

      {/* Starred Filter Toggle - Hidden when collapse shade is showing on mobile */}
      <div className={`${isWindowshadeCollapsed ? 'md:block hidden' : 'block'}`}>
        <StarredFilterToggle
          showStarredFilter={(starredCardIds || []).length > 0}
          starredFilterActive={showStarredOnly}
          onToggleStarredFilter={handleToggleStarredFilter}
        />
      </div>

      {/* Collapse Shade - Shows when windowshade is collapsed (desktop & mobile) */}
      <div className={`fixed top-0 left-0 right-0 z-50 bg-white dark:bg-black shadow-sm transition-all duration-300 ease-in-out ${
        isWindowshadeCollapsed
          ? 'opacity-100 translate-y-0'
          : 'opacity-0 -translate-y-full pointer-events-none'
      }`}>

        <div className="container mx-auto px-4 py-3">
          {/* Mobile: Two rows - Desktop: Single row */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-center gap-2 md:gap-0">
            {/* Row 1: Expand button and centered title */}
            <div className="flex items-center justify-center relative w-full">
              {/* Expand button - positioned on the left */}
              <button
                onClick={handleToggleWindowshade}
                className="absolute left-0 md:left-0 p-2 rounded-lg bg-white dark:bg-black border border-gray-200 dark:border-gray-600 shadow-sm hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:focus:ring-offset-gray-900"
                aria-label={isWindowshadeCollapsed ? "Expand header and calendar" : "Collapse header and calendar"}
              >
                <svg
                  className={`w-4 h-4 text-gray-600 dark:text-gray-400 transition-transform duration-200 ${isWindowshadeCollapsed ? '' : 'rotate-180'}`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {/* Centered title */}
              <div className="text-sm text-gray-600 dark:text-gray-400 font-medium tracking-wide lowercase" style={{ fontFamily: 'Courier New, monospace' }}>
                human meets aichatbot
              </div>
            </div>

            {/* Row 2: Toggles (mobile only) */}
            <div className="flex md:hidden items-center justify-end space-x-4">
              {/* Starred Filter Toggle */}
              {starredCardIds && starredCardIds.length > 0 && (
                <div className={`rounded-full shadow-lg border transition-colors duration-200 ${
                  showStarredOnly
                    ? 'bg-yellow-50 dark:bg-yellow-900/20 border-yellow-300 dark:border-yellow-600'
                    : 'bg-white dark:bg-black border-gray-300 dark:border-gray-600'
                }`}>
                  <button
                    onClick={handleToggleStarredFilter}
                    className={`flex items-center px-3 py-2 rounded-full transition-colors duration-200 focus:outline-none ${
                      showStarredOnly
                        ? 'hover:bg-yellow-100 dark:hover:bg-yellow-900/30'
                        : 'hover:bg-gray-50 dark:hover:bg-gray-800'
                    }`}
                    aria-label={showStarredOnly ? 'Show all cards' : 'Show only my starred cards'}
                    title={showStarredOnly ? 'Show all cards' : 'Show only my starred cards'}
                  >
                    <span className={`text-sm font-medium mr-2 ${
                      showStarredOnly
                        ? 'text-yellow-800 dark:text-yellow-200'
                        : 'text-gray-700 dark:text-gray-300'
                    }`}>
                      my
                    </span>
                    <svg
                      className={`w-4 h-4 fill-none ${
                        showStarredOnly
                          ? 'text-yellow-600 dark:text-yellow-400'
                          : 'text-gray-600 dark:text-gray-400'
                      }`}
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"
                      />
                    </svg>
                  </button>
                </div>
              )}

              {/* Dark Mode Toggle */}
              <button
                onClick={toggleTheme}
                className="p-3 rounded-full bg-white dark:bg-black transition-all duration-200 focus:outline-none hover:[&>svg]:text-blue-500 shadow-lg border border-gray-300 dark:border-gray-600"
                aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
                title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
              >
                {theme === 'light' ? (
                  // Moon icon for dark mode
                  <svg
                    className="w-5 h-5 text-gray-500 dark:text-gray-300 transition-colors duration-200"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"
                    />
                  </svg>
                ) : (
                  // Sun icon for light mode
                  <svg
                    className="w-5 h-5 text-gray-700 dark:text-gray-300 transition-colors duration-200"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"
                    />
                  </svg>
                )}
              </button>
            </div>

          </div>
        </div>
      </div>


             
      
      {/* Header - Hidden when windowshade is collapsed */}
      <header className={`bg-white dark:bg-black transition-all duration-300 ease-in-out ${isWindowshadeCollapsed ? 'hidden' : 'mb-0'}`}>
        <div className="container mx-auto px-4 py-3">
          <div className="flex flex-col md:flex-row md:justify-between md:items-center">
            <div className="flex-1 pr-8 md:pr-0">
              <div className="flex flex-col">
                <div className="flex items-baseline">
                  <h1 className="text-2xl font-normal text-gray-900 dark:text-gray-100 tracking-wide lowercase" style={{ fontFamily: 'Courier New, monospace' }}>
                    human meets aichatbot
                  </h1>
                  <span className="text-gray-600 dark:text-gray-400 tracking-wide lowercase hidden md:block" style={{ fontFamily: 'Courier New, monospace' }}>
                    &nbsp;a blog (2023 to 2025)
                  </span>
                </div>
                <p className="mt-1 pb-0" style={{ fontWeight: '500', fontFamily: 'Courier New, monospace', lineHeight: '1.125', color: 'inherit' }}>
                  <span className="text-gray-600 dark:text-gray-400">
                    because when else will someone from a newish carbon lifeform meet someone from a new silicon lifeform for the first time? and because how should the record of these meetings be organized, universally accessible, and useful?
                  </span>
                </p>
              </div>
            </div>

          </div>
        </div>
      </header>
      
      <main>
        {/* Mobile Breadcrumb - Hidden when calendar is collapsed (collapse shade handles it) */}
        <div className={`md:hidden sticky top-16 z-50 bg-white dark:bg-black transition-all duration-300 ease-in-out ${isWindowshadeCollapsed ? 'hidden' : 'block'}`}>
          <div className="container mx-auto px-4 py-2">
            <Breadcrumb
              items={breadcrumbItems}
              onRemoveFilter={handleRemoveFilter}
              onHomeClick={handleHomeClick}
              onToggleSearchMode={handleToggleSearchMode}
              allActiveFilters={state.activeFilters}
              searchMode={state.searchMode}
              totalResults={state.totalResults}
              pageSize={state.pageSize}
              onPageSizeChange={setPageSize}
              currentCardsCount={state.currentCards?.length}
              outlinedDaysCount={calendarSync.currentCardDates.size}
              currentPage={paginationControls.currentPage}
              totalPages={paginationControls.totalPages}
              highlightingEnabled={highlightingEnabled}
              onToggleHighlighting={handleToggleHighlighting}
              hasActiveFilters={state.searchTerms.length > 0 || Boolean(state.searchQuery && state.searchQuery.trim())}
              imagesEnabled={imagesEnabled}
              onImageDisplayChange={handleImageDisplayChange}
              expandAllCards={expandAllCards}
              showExpandAll={hasExpandableCards}
              onToggleExpandAll={handleToggleExpandAll}
              currentCards={state.currentCards || []}
              onBulkUpdate={() => {
                // Trigger a refresh of the current data
                setRefreshTrigger(prev => prev + 1);
              }}
              showUnviewedFilter={isAdmin}
              onToggleUnviewedFilter={toggleUnviewedFilter}
              unviewedFilterActive={state.showUnviewedOnly}
              showPrivateFilter={isAdmin}
              onTogglePrivateFilter={togglePrivateFilter}
              privateFilterActive={state.showPrivateOnly}
              showHidePrivateFilter={isAdmin}
              onToggleHidePrivateFilter={handleToggleHidePrivateFilter}
              hidePrivateFilterActive={state.showPublicOnly}
            />
          </div>
        </div>

        <div className={`sticky top-0 z-50 bg-white dark:bg-black transition-all duration-300 ease-in-out`}>
          <div className="container mx-auto px-4 py-1 md:py-2">
            {/* Collapse Arrow - Above Calendar (only when calendar is expanded) */}
            {!isWindowshadeCollapsed && (
              <div className="flex justify-center mt-1 mb-1">
                <button
                  onClick={handleToggleWindowshade}
                  className="bg-white dark:bg-black rounded-full p-1 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors group shadow-sm border-0"
                  aria-label="Collapse header and calendar"
                  title="Collapse header and calendar"
                >
                  <svg
                    className="w-4 h-4 text-gray-600 dark:text-gray-400 group-hover:text-blue-600 group-active:text-blue-700 transition-colors"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M5 15l7-7 7 7"
                    />
                  </svg>
                </button>
              </div>
            )}

            {/* Calendar - Hidden when windowshade is collapsed */}
            <div className={`transition-all duration-300 ease-in-out ${isWindowshadeCollapsed ? 'hidden' : 'block'}`}>
              <Calendar 
                onDateSelect={handleDateSelect} 
                onMonthSelect={handleMonthSelect}
                onYearSelect={handleYearSelect}
                selectedDates={state.selectedDates}
                currentCardDates={calendarSync.currentCardDates}
                activeDates={activeDates}
                homeClickCount={homeClickCount}
                monthCounts={monthCounts}
              />
            </div>
            
            {/* Desktop Breadcrumb - Always shown on desktop, hidden on mobile when calendar is collapsed */}
            <div className={`transition-all duration-300 ease-in-out mt-12 hidden md:block ${isWindowshadeCollapsed ? 'md:hidden' : ''}`}>
              <Breadcrumb
                items={breadcrumbItems}
                onRemoveFilter={handleRemoveFilter}
                onHomeClick={handleHomeClick}
                onToggleSearchMode={handleToggleSearchMode}
                totalResults={state.totalResults}
                pageSize={state.pageSize}
                onPageSizeChange={setPageSize}
                currentCardsCount={state.currentCards?.length}
                outlinedDaysCount={calendarSync.currentCardDates.size}
                currentPage={paginationControls.currentPage}
                totalPages={paginationControls.totalPages}
                highlightingEnabled={highlightingEnabled}
                onToggleHighlighting={handleToggleHighlighting}
                hasActiveFilters={state.searchTerms.length > 0 || Boolean(state.searchQuery && state.searchQuery.trim())}
                imagesEnabled={imagesEnabled}
                onImageDisplayChange={handleImageDisplayChange}
                expandAllCards={expandAllCards}
                showExpandAll={hasExpandableCards}
                onToggleExpandAll={handleToggleExpandAll}
                currentCards={state.currentCards || []}
                onBulkUpdate={() => {
                  // Trigger a refresh of the current data
                  setRefreshTrigger(prev => prev + 1);
                }}
                showUnviewedFilter={isAdmin}
                onToggleUnviewedFilter={toggleUnviewedFilter}
                unviewedFilterActive={state.showUnviewedOnly}
                showPrivateFilter={isAdmin}
                onTogglePrivateFilter={togglePrivateFilter}
                privateFilterActive={state.showPrivateOnly}
                showHidePrivateFilter={isAdmin}
                onToggleHidePrivateFilter={handleToggleHidePrivateFilter}
                hidePrivateFilterActive={state.showPublicOnly}
              />
            </div>

            {/* Mobile Breadcrumb - Only shown when calendar is expanded on mobile */}
            <div className={`transition-all duration-300 ease-in-out mt-12 md:hidden ${isWindowshadeCollapsed ? 'hidden' : 'block'}`}>
              <Breadcrumb
                items={breadcrumbItems}
                onRemoveFilter={handleRemoveFilter}
                onHomeClick={handleHomeClick}
                onToggleSearchMode={handleToggleSearchMode}
                totalResults={state.totalResults}
                pageSize={state.pageSize}
                onPageSizeChange={setPageSize}
                currentCardsCount={state.currentCards?.length}
                outlinedDaysCount={calendarSync.currentCardDates.size}
                currentPage={paginationControls.currentPage}
                totalPages={paginationControls.totalPages}
                highlightingEnabled={highlightingEnabled}
                onToggleHighlighting={handleToggleHighlighting}
                hasActiveFilters={state.searchTerms.length > 0 || Boolean(state.searchQuery && state.searchQuery.trim())}
                imagesEnabled={imagesEnabled}
                onImageDisplayChange={handleImageDisplayChange}
                expandAllCards={expandAllCards}
                showExpandAll={hasExpandableCards}
                onToggleExpandAll={handleToggleExpandAll}
                currentCards={state.currentCards || []}
                onBulkUpdate={() => {
                  // Trigger a refresh of the current data
                  setRefreshTrigger(prev => prev + 1);
                }}
                showUnviewedFilter={isAdmin}
                onToggleUnviewedFilter={toggleUnviewedFilter}
                unviewedFilterActive={state.showUnviewedOnly}
                showPrivateFilter={isAdmin}
                onTogglePrivateFilter={togglePrivateFilter}
                privateFilterActive={state.showPrivateOnly}
                showHidePrivateFilter={isAdmin}
                onToggleHidePrivateFilter={handleToggleHidePrivateFilter}
                hidePrivateFilterActive={state.showPublicOnly}
              />
            </div>
          </div>
        </div>
        
        {/* Search Bar - Sticky at top of scrollable content (not sticky when collapsed) */}
        <div className={`${isWindowshadeCollapsed ? 'relative' : 'sticky'} z-40 bg-white dark:bg-black transition-all duration-300 ease-in-out ${isWindowshadeCollapsed ? '' : 'top-0'}`}>
          <div className="container mx-auto px-4 py-4">
            <div className="flex justify-center">
              <div className="max-w-2xl w-full">
                <SearchBar
                  searchQuery={state.searchQuery}
                  setSearchQuery={handleSearchQueryChange}
                  onAddSearchTerm={handleAddSearchTerm}
                  totalRecords={accessibleCards.length}
                />
              </div>
            </div>
          </div>
        </div>

        <div className={`container mx-auto px-4 transition-all duration-300 ease-in-out`} style={{ paddingBottom: '6px' }}>
          {/* Admin Dashboard */}
          <AdminGate>
            {showAdminDashboard && (
              <div className="mb-8">
                <AdminDashboard />
              </div>
            )}
          </AdminGate>
        </div>

        {state.loading && (
          <div className={`container mx-auto px-4 py-8 transition-all duration-300 ease-in-out`}>
            <div className="flex justify-center items-center min-h-64">
              <div className="text-lg text-gray-600 dark:text-gray-300">
                {state.isInitialLoad ? 'Loading initial content...' : 'Loading...'}
                <div className="text-xs mt-2 text-gray-400 dark:text-gray-500">

                </div>
              </div>
            </div>
          </div>
        )}

        {state.error && (
          <div className={`container mx-auto px-4 py-8 transition-all duration-300 ease-in-out`}>
            <div className="flex justify-center items-center min-h-64">
              <div className="text-lg text-red-600 dark:text-red-400">
                {state.error}
              </div>
            </div>
          </div>
        )}
        
        {(modalCardsLoading && showStarredOnly) && (
          <div className={`container mx-auto px-4 py-8 transition-all duration-300 ease-in-out`}>
            <div className="flex justify-center items-center min-h-64">
              <div className="text-lg text-gray-600 dark:text-gray-300">
                Loading all cards to show your starred cards...
                <div className="text-xs mt-2 text-gray-400 dark:text-gray-500">
                  This may take a moment for the first time
                </div>
              </div>
            </div>
          </div>
        )}

        {(!state.loading && !state.error && !(modalCardsLoading && showStarredOnly)) || (cardsToRender && cardsToRender.length > 0) ? (
          <div className={`transition-all duration-300 ease-in-out pt-0`}>


            <CardGrid
              cards={cardsToRender}
              handleSelectCard={handleCardSelect}
              showSessionTitles={state.hasUserInteracted ? showSessionTitles : false}
              searchTerms={allSearchTermsForHighlighting}
              currentGroupIndex={state.currentGroupIndex}
              pageSize={state.pageSize}
              imagesEnabled={imagesEnabled}
              isCarousel={!state.hasUserInteracted}
              isAnimating={isAnimating}

              expandAllCards={expandAllCards}
              onCardUpdate={handleCardUpdate}
              onSpecificCardUpdate={handleSpecificCardUpdate}
              onUserInteraction={handleExpandInteraction}
              onOverflowChange={handleOverflowChange}
              isAdmin={isAdmin}
            />
            
            <ArrowPagination
              pagination={paginationControls}
              onNext={goToNextGroup}
              onPrevious={goToPreviousGroup}
              position={isMobile ? 'footer' : 'center'}
            />
          </div>
        ) : null}


      </main>

              {state.selectedCard && (
        <Modal
          key={state.selectedCard!.id}
          card={state.selectedCard!}
          onClose={() => {
            setSelectedCard(null);
            setModalOpenedFromCarousel(false);
            setModalOpenedFromExternal(false);
            setExpandInteraction(false);
            // Reset modal navigation state when closing
            setModalNavigationState(null);
            // Small delay to ensure state updates before navigation
            setTimeout(() => {
              navigate('/', { replace: true });
            }, 0);
          }}
          searchTerms={allSearchTermsForHighlighting}
          onNavigate={handleModalNavigate}
          canNavigatePrev={modalNavigationProps.canNavigatePrev}
          canNavigateNext={modalNavigationProps.canNavigateNext}
          sequenceNumber={modalNavigationProps.sequenceNumber}
          onCategoryClick={handleCategoryClick}
          onSessionTitleClick={handleSessionTitleClick}
          imagesEnabled={imagesEnabled}
          // Timeline navigation props - now from new modal navigation system
          onTimelineNavigate={handleTimelineNavigate}
          showTimelineNavigation={modalNavigationProps.canNavigateTimelinePrev || modalNavigationProps.canNavigateTimelineNext}
          showTimelinePrev={modalNavigationProps.canNavigateTimelinePrev}
          showTimelineNext={modalNavigationProps.canNavigateTimelineNext}
          isLoadingTimelineCards={modalOpenedFromCarousel ? false : modalCardsLoading}
          // Admin controls props
          isAdmin={isAdmin}
          onCardUpdate={handleCardUpdate}
          onSpecificCardUpdate={handleSpecificCardUpdate}
          // External navigation flag
          isExternalNavigation={modalOpenedFromExternal}
        />
      )}

      {/* Footer with Admin Controls */}
      <div className="relative">
        {/* Comments Section - Moved to bottom of page */}
        <div className="container mx-auto px-4 py-8">
          <CommentsSection
            threadId="main-page"
            isExpanded={areCommentsExpanded}
            onToggleExpanded={setAreCommentsExpanded}
            onAboutClick={handleAboutModalOpen}
            onFAQClick={handleFAQModalOpen}
            isAdmin={isAdmin}
            user={user}
            syncStatus={syncStatus}
            syncMessage={syncMessage}
            showAdminDashboard={showAdminDashboard}
            onResyncAlgolia={handleResyncAlgolia}
            onToggleAdminDashboard={() => setShowAdminDashboard(!showAdminDashboard)}
            onLogout={handleLogout}
          />
        </div>

      </div>
      
      {/* About Modal */}
      {showAboutModal && (
        <AboutModal onClose={handleAboutModalClose} />
      )}
      
      {/* FAQ Modal */}
      {showFAQModal && (
        <FAQModal onClose={handleFAQModalClose} />
      )}
    </div>
  );
}

const App: React.FC = () => {
  // Add static flag to prevent React internal errors
  (App as any).displayName = 'App';
  const { loading, isAdmin } = useAuth();

  if (loading) {
    return (
              <div className="min-h-screen bg-white dark:bg-black flex items-center justify-center">
                      <div className="text-lg text-gray-900 dark:text-gray-100">Loading...</div>
      </div>
    );
  }

  // Allow public access - no login required for regular users
  // Only show admin login when admin features are accessed
  return (
  <Routes>
    <Route path="/" element={<PublicApp isAdmin={isAdmin} />} />
    <Route path="/filter" element={<PublicApp isAdmin={isAdmin} />} />
    <Route path="/card/:slug" element={<PublicApp isAdmin={isAdmin} />} />
    <Route path="/card/:slug.html" element={<PublicApp isAdmin={isAdmin} />} />
    <Route path="/about" element={<PublicApp isAdmin={isAdmin} />} />
    <Route path="/faq" element={<PublicApp isAdmin={isAdmin} />} />
  </Routes>
  );
}

export default App;
