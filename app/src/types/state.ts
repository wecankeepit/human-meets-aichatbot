/**
 * State machine types for the 50-Card Group Index system
 * Based on Section F-01 of the SRS v4.0
 */

// Import CardType from the existing card.ts file to avoid circular dependencies
import type { CardType } from './card';

export type FilterActionType = 'date' | 'month' | 'year' | 'search' | 'tag' | 'session' | 'home' | 'toggle' | 'starred' | 'unviewed';

export interface FilterAction {
  id: string;
  type: FilterActionType;
  value: string;
  timestamp: number;
  label?: string; // Human-readable label for breadcrumbs
}

export interface AppState {
  // Core state machine properties
  currentGroupIndex: number; // 1-based index for card groups
  totalResults: number; // Total number of results for current filter
  currentCards: CardType[]; // Currently displayed cards (up to pageSize)
  pageSize: number; // Number of cards per page (50, 100, or 500)
  
  // Filter state
  activeFilters: FilterAction[];
  searchQuery: string;
  searchTerms: string[];
  selectedDates: Date[];
  searchMode: 'or' | 'and'; // OR/AND logic for combining filters
  
  // UI state
  loading: boolean;
  error: string | null;
  selectedCard: CardType | null;
  showUnviewedOnly: boolean; // Client-side filter for unviewed cards
  showPrivateOnly: boolean; // Client-side filter for private cards
  showPublicOnly: boolean; // Client-side filter for public cards only
  hidePrivateFilterActivatedAt: number | null; // Timestamp when hide private filter was activated
  privateCardIdsAtActivation: Set<string>; // IDs of cards that were private when hide filter was activated
  
  // Initial state tracking
  hasUserInteracted: boolean;
  isInitialLoad: boolean;
}

export interface StateTransition {
  fromState: AppState;
  toState: AppState;
  trigger: FilterAction;
}

// State machine states as defined in SRS F-01
export const AppStateType = {
  STATE_1_INITIAL: 'STATE_1_INITIAL', // Initial state with 3 curated cards or <50 results
  STATE_2_PAGINATED: 'STATE_2_PAGINATED', // Paginated state with >49 results
} as const;

export type AppStateType = typeof AppStateType[keyof typeof AppStateType];

// Navigation controls for paginated states
export interface PaginationControls {
  hasPrevious: boolean;
  hasNext: boolean;
  currentPage: number;
  totalPages: number;
  startIndex: number;
  endIndex: number;
  totalResults: number;
  pageSize: number;
}
