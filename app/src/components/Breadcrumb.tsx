
import React from 'react';
import { useNavigate } from 'react-router-dom';
import PageSizeSelector from './PageSizeSelector';
import { numberToOrdinalWord } from '../utils/ordinalUtils';
import { BulkAdminControls } from './BulkAdminControls';
import { AdminGate } from './AdminGate';
import { useAuth } from '../hooks/useAuth';
import { generateFilterUrl } from '../utils/filterUrlUtils';

import type { CardType } from '../types/card';
import type { FilterAction } from '../types/state';

interface BreadcrumbItem {
  id: string;
  label: string;
  type: 'home' | 'date' | 'month' | 'year' | 'search' | 'tag' | 'session' | 'toggle' | 'unviewed' | 'starred';
  value?: string;
  removable?: boolean;
}

interface BreadcrumbProps {
  items: BreadcrumbItem[];
  onRemoveFilter: (id: string) => void;
  onHomeClick: () => void;
  onToggleSearchMode: () => void;
  // Props needed for URL generation
  allActiveFilters?: FilterAction[];
  searchMode?: 'and' | 'or';
  // Page size selector props (optional, only shown when there are 50+ total results)
  totalResults?: number;
  pageSize?: number;
  onPageSizeChange?: (pageSize: number) => void;
  // Current cards count for showing number of cards on page
  currentCardsCount?: number;
  // Number of days with red outlines in calendar
  outlinedDaysCount?: number;
  // Pagination information for showing ordinal page in breadcrumbs
  currentPage?: number;
  totalPages?: number;
  // Highlighting toggle props (only shown when there are active filters)
  highlightingEnabled?: boolean;
  onToggleHighlighting?: () => void;
  hasActiveFilters?: boolean;
  // Image display dropdown props
  imagesEnabled?: 'none' | 'color' | 'b&w';
  onImageDisplayChange?: (value: 'none' | 'color' | 'b&w') => void;
  // Bulk admin controls props
  currentCards?: CardType[];
  onBulkUpdate?: () => void;
  // Unviewed cards filter props (admin only)
  showUnviewedFilter?: boolean;
  onToggleUnviewedFilter?: () => void;
  unviewedFilterActive?: boolean;
  // Private cards filter props (admin only)
  showPrivateFilter?: boolean;
  onTogglePrivateFilter?: () => void;
  privateFilterActive?: boolean;
  // Hide private cards filter props (admin only)
  showHidePrivateFilter?: boolean;
  onToggleHidePrivateFilter?: () => void;
  hidePrivateFilterActive?: boolean;
  // Expand all cards toggle props
  expandAllCards?: boolean;
  showExpandAll?: boolean;
  onToggleExpandAll?: () => void;
}

/**
 * Breadcrumb component that shows navigation path and active filters
 * 
 * This component provides a clear overview of currently active filters
 * and allows users to remove individual filters or return to home.
 * Always starts with a "Home" link for navigation reset.
 */
const Breadcrumb: React.FC<BreadcrumbProps> = ({
  items,
  onRemoveFilter,
  onHomeClick,
  onToggleSearchMode,
  allActiveFilters = [],
  searchMode = 'and',
  totalResults = 0,
  pageSize = 50,
  onPageSizeChange,
  currentCardsCount,
  outlinedDaysCount,
  currentPage,
  totalPages,
  highlightingEnabled = true,
  onToggleHighlighting,
  hasActiveFilters = false,
  imagesEnabled = 'b&w',
  onImageDisplayChange,
  currentCards = [],
  onBulkUpdate,
  showUnviewedFilter = false,
  onToggleUnviewedFilter,
  unviewedFilterActive = false,
  showPrivateFilter = false,
  onTogglePrivateFilter,
  privateFilterActive = false,
  showHidePrivateFilter = false,
  onToggleHidePrivateFilter,
  hidePrivateFilterActive = false,
  expandAllCards = false,
  showExpandAll = false,
  onToggleExpandAll
}) => {
  // Admin functionality
  const { isAdmin } = useAuth();
  const navigate = useNavigate();
  
  
  const handleRemoveClick = (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    e.stopPropagation();
    
    // For filter URLs, handle navigation directly to avoid state management conflicts
    if (window.location.pathname.startsWith('/filter')) {
      // Use items instead of allActiveFilters since items are more reliable
      const removableItems = items.filter(item => item.removable && item.id !== 'home');
      const remainingItems = removableItems.filter(item => item.id !== id);
      
      if (remainingItems.length === 0) {
        // Use the same navigation method as handleHomeClick to avoid FilterURLHandler conflicts
        window.location.href = '/';
      } else {
        // Convert items back to FilterAction format for URL generation
        const remainingFilters = remainingItems.map(item => ({
          id: item.id,
          type: item.type,
          value: item.value || '',
          timestamp: Date.now(),
          label: item.label
        }));
        
        const newUrl = generateFilterUrl(remainingFilters, searchMode, 1);
        navigate(newUrl, { replace: true });
      }
    } else {
      // Use original behavior for non-filter URLs
      onRemoveFilter(id);
    }
  };

  const handleHomeClick = (e: React.MouseEvent) => {
    e.preventDefault();
    // For filter URLs, navigate directly to home to bypass FilterURLHandler conflicts
    if (window.location.pathname.startsWith('/filter')) {
      window.location.href = '/';
    } else {
      onHomeClick();
    }
  };

  const handleToggleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onToggleSearchMode();
  };

  const handleHighlightToggleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onToggleHighlighting?.();
  };

  const handleImageDisplayChange = (value: 'none' | 'color' | 'b&w') => {
    onImageDisplayChange?.(value);
  };

  const handleUnviewedFilterToggleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onToggleUnviewedFilter?.();
  };

  const handlePrivateFilterToggleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onTogglePrivateFilter?.();
  };

  const handleHidePrivateFilterToggleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onToggleHidePrivateFilter?.();
  };

  // Generate URL for breadcrumb navigation (up to but including the clicked item)
  const generateBreadcrumbUrl = (targetItemId: string) => {
    if (!allActiveFilters || allActiveFilters.length === 0) {
      return '/';
    }

    // Find the target item in the breadcrumb items
    const targetItem = items.find(item => item.id === targetItemId);
    if (!targetItem) {
      return '/';
    }

    // Find all active filters up to and including the target filter
    const targetFilterIndex = allActiveFilters.findIndex(filter => filter.id === targetItemId);
    if (targetFilterIndex === -1) {
      return '/';
    }

    // Get filters up to and including the target
    const filtersUpToTarget = allActiveFilters.slice(0, targetFilterIndex + 1);
    
    if (filtersUpToTarget.length === 0) {
      return '/';
    }

    return generateFilterUrl(filtersUpToTarget, searchMode, 1);
  };

  const handleBreadcrumbItemClick = (e: React.MouseEvent, itemId: string) => {
    e.preventDefault();
    const url = generateBreadcrumbUrl(itemId);
    if (url !== '/') {
      // Navigate to the URL (this will trigger the FilterURLHandler)
      navigate(url, { replace: true });
    } else {
      // Navigate to home for filter URLs, call onHomeClick for others
      if (window.location.pathname.startsWith('/filter')) {
        navigate('/', { replace: true });
      } else {
        onHomeClick();
      }
    }
  };


  const handleExpandAllToggleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onToggleExpandAll?.();
  };

  // Component for admin-specific controls that appear below breadcrumb in admin mode
  const AdminControlsSection = () => (
            <div className="mt-4 flex flex-wrap items-center justify-center gap-3 p-3 bg-gray-50 dark:bg-black rounded-lg border border-gray-200 dark:border-gray-700">
      {/* Bulk Admin Controls - only show when there are cards */}
      <AdminGate>
        {currentCards.length > 0 && (
          <BulkAdminControls
            cards={currentCards}
            onUpdate={onBulkUpdate}
          />
        )}
      </AdminGate>

      {/* Unviewed Cards Filter - admin only */}
      <AdminGate>
        {showUnviewedFilter && onToggleUnviewedFilter && (
          <div className="flex items-center bg-gray-100 dark:bg-gray-700 rounded-full px-3 py-1">
            <span className={`text-xs font-medium mr-2 ${unviewedFilterActive ? 'text-orange-600 dark:text-orange-400' : 'text-gray-500 dark:text-gray-400'}`}>
              Hide Viewed Cards
            </span>
            <button
              onClick={handleUnviewedFilterToggleClick}
              className={`w-8 h-4 rounded-full relative transition-colors duration-200 focus:outline-none ${
                unviewedFilterActive ? 'bg-orange-600' : 'bg-gray-50 dark:bg-gray-300'
              }`}
            >
                          <div
              className={`absolute top-0 w-3.5 h-3.5 bg-white dark:bg-white rounded-full border border-gray-300 dark:border-gray-500  transition-transform duration-200 ${
                unviewedFilterActive ? 'transform translate-x-4' : 'transform translate-x-0'
              }`}
            />
            </button>
          </div>
        )}
      </AdminGate>

      {/* Private Cards Filter - admin only */}
      <AdminGate>
        {showPrivateFilter && onTogglePrivateFilter && (
          <div className="flex items-center bg-gray-100 dark:bg-gray-700 rounded-full px-3 py-1">
            <span className={`text-xs font-medium mr-2 ${privateFilterActive ? 'text-purple-600 dark:text-purple-400' : 'text-gray-500 dark:text-gray-400'}`}>
              Hide Public Cards
            </span>
            <button
              onClick={handlePrivateFilterToggleClick}
              className={`w-8 h-4 rounded-full relative transition-colors duration-200 focus:outline-none ${
                privateFilterActive ? 'bg-purple-600' : 'bg-gray-50 dark:bg-gray-300'
              }`}
            >
                          <div
              className={`absolute top-0 w-3.5 h-3.5 bg-white dark:bg-white rounded-full border border-gray-300 dark:border-gray-500  transition-transform duration-200 ${
                privateFilterActive ? 'transform translate-x-4' : 'transform translate-x-0'
              }`}
            />
            </button>
          </div>
        )}
      </AdminGate>

      {/* Hide Private Cards Filter - admin only */}
      <AdminGate>
        {showHidePrivateFilter && onToggleHidePrivateFilter && (
          <div className="flex items-center bg-gray-100 dark:bg-gray-700 rounded-full px-3 py-1">
            <span className={`text-xs font-medium mr-2 ${hidePrivateFilterActive ? 'text-red-600 dark:text-red-400' : 'text-gray-500 dark:text-gray-400'}`}>
              Hide Private Cards
            </span>
            <button
              onClick={handleHidePrivateFilterToggleClick}
              className={`w-8 h-4 rounded-full relative transition-colors duration-200 focus:outline-none ${
                hidePrivateFilterActive ? 'bg-red-600' : 'bg-gray-50 dark:bg-gray-300'
              }`}
            >
                          <div
              className={`absolute top-0 w-3.5 h-3.5 bg-white dark:bg-white rounded-full border border-gray-300 dark:border-gray-500  transition-transform duration-200 ${
                hidePrivateFilterActive ? 'transform translate-x-4' : 'transform translate-x-0'
              }`}
            />
            </button>
          </div>
        )}
      </AdminGate>

      {/* Image Display Dropdown - duplicated in admin controls box */}
      {onImageDisplayChange && (
        <div className="flex items-center bg-gray-100 dark:bg-gray-700 rounded-full px-3 py-1">
          <span className="text-xs font-medium mr-2 text-gray-500 dark:text-gray-400">
            images
          </span>
          <select
            value={imagesEnabled}
            onChange={(e) => handleImageDisplayChange(e.target.value as 'none' | 'color' | 'b&w')}
            className="text-xs bg-white dark:bg-gray-600 border border-gray-300 dark:border-gray-500 rounded px-2 py-0.5 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:text-white"
          >
            <option value="none">none</option>
            <option value="color">color</option>
            <option value="b&w">b&w</option>
          </select>
        </div>
      )}

      {/* Expand All Cards Toggle - duplicated in admin controls box */}
      {showExpandAll && onToggleExpandAll && (
        <div className="flex items-center bg-gray-100 dark:bg-gray-700 rounded-full px-3 py-1">
          <span className="text-xs font-medium mr-2 text-gray-500 dark:text-gray-400">
            full cards
          </span>
          <button
            onClick={handleExpandAllToggleClick}
            className={`w-8 h-4 rounded-full relative transition-colors duration-200 focus:outline-none border border-gray-400 dark:border-gray-500 ${
              expandAllCards ? 'bg-green-600' : 'bg-gray-50 dark:bg-gray-300'
            }`}
          >
            <div
              className={`absolute top-0 w-3.5 h-3.5 bg-white dark:bg-white rounded-full border border-gray-300 dark:border-gray-500  transition-transform duration-200 ${
                expandAllCards ? 'transform translate-x-4' : 'transform translate-x-0'
              }`}
            />
          </button>
        </div>
      )}


    </div>
  );

  // Component for controls that should appear in breadcrumb row for admin users
  const BreadcrumbRowControls = () => (
    <div className="flex flex-wrap items-center gap-3">
      {/* Highlighting Toggle - only show when there are active filters */}
      {hasActiveFilters && onToggleHighlighting && (
        <div className="flex items-center bg-gray-100 dark:bg-gray-700 rounded-full px-3 py-1">
          <span className={`text-xs font-medium mr-2 ${highlightingEnabled ? 'text-gray-700 dark:text-gray-300' : 'text-gray-500 dark:text-gray-400'}`}>
            highlight
          </span>
          <button
            onClick={handleHighlightToggleClick}
            className="w-8 h-4 bg-gray-50 dark:bg-gray-300 rounded-full relative transition-colors duration-200 focus:outline-none border border-gray-400 dark:border-gray-500"
          >
            <div
              className={`absolute top-0 w-3.5 h-3.5 bg-white dark:bg-white rounded-full border border-gray-300 dark:border-gray-500  transition-transform duration-200 ${
                highlightingEnabled ? 'transform translate-x-4' : 'transform translate-x-0'
              }`}
            />
          </button>
        </div>
      )}

      {/* Page Size Selector - in breadcrumb row for admin */}
      {totalResults >= 50 && onPageSizeChange && (
        <PageSizeSelector
          pageSize={pageSize}
          onPageSizeChange={onPageSizeChange}
        />
      )}
    </div>
  );

  // Component for non-admin controls that stay in the breadcrumb area
  const NonAdminControls = () => (
    <div className="flex flex-wrap items-center gap-3">
      {/* Image Display Dropdown - all users */}
      {onImageDisplayChange && (
        <div className="flex items-center bg-gray-100 dark:bg-gray-700 rounded-full px-3 py-1">
          <span className="text-xs font-medium mr-2 text-gray-500 dark:text-gray-400">
            images
          </span>
          <select
            value={imagesEnabled}
            onChange={(e) => handleImageDisplayChange(e.target.value as 'none' | 'color' | 'b&w')}
            className="text-xs bg-white dark:bg-gray-600 border border-gray-300 dark:border-gray-500 rounded px-2 py-0.5 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:text-white"
          >
            <option value="none">none</option>
            <option value="color">color</option>
            <option value="b&w">b&w</option>
          </select>
        </div>
      )}

      {/* Highlighting Toggle - only show when there are active filters */}
      {hasActiveFilters && onToggleHighlighting && (
        <div className="flex items-center bg-gray-100 dark:bg-gray-700 rounded-full px-3 py-1">
          <span className={`text-xs font-medium mr-2 ${highlightingEnabled ? 'text-gray-700 dark:text-gray-300' : 'text-gray-500 dark:text-gray-400'}`}>
            highlight
          </span>
          <button
            onClick={handleHighlightToggleClick}
            className="w-8 h-4 bg-gray-50 dark:bg-gray-300 rounded-full relative transition-colors duration-200 focus:outline-none border border-gray-400 dark:border-gray-500"
          >
            <div
              className={`absolute top-0 w-3.5 h-3.5 bg-white dark:bg-white rounded-full border border-gray-300 dark:border-gray-500  transition-transform duration-200 ${
                highlightingEnabled ? 'transform translate-x-4' : 'transform translate-x-0'
              }`}
            />
          </button>
        </div>
      )}

      {/* Expand All Cards Toggle - all users */}
      {showExpandAll && onToggleExpandAll && (
        <div className="flex items-center bg-gray-100 dark:bg-gray-700 rounded-full px-3 py-1">
          <span className="text-xs font-medium mr-2 text-gray-500 dark:text-gray-400">
            full cards
          </span>
          <button
            onClick={handleExpandAllToggleClick}
            className={`w-8 h-4 rounded-full relative transition-colors duration-200 focus:outline-none border border-gray-400 dark:border-gray-500 ${
              expandAllCards ? 'bg-green-600' : 'bg-gray-50 dark:bg-gray-300'
            }`}
          >
            <div
              className={`absolute top-0 w-3.5 h-3.5 bg-white dark:bg-white rounded-full border border-gray-300 dark:border-gray-500  transition-transform duration-200 ${
                expandAllCards ? 'transform translate-x-4' : 'transform translate-x-0'
              }`}
            />
          </button>
        </div>
      )}



      {/* Page Size Selector - only show when there are enough results to make page sizes meaningful (50+ results) */}
      {totalResults >= 50 && onPageSizeChange && (
        <PageSizeSelector
          pageSize={pageSize}
          onPageSizeChange={onPageSizeChange}
        />
      )}
    </div>
  );

  return (
    <nav className="mt-4">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex items-center space-x-1 text-sm">
        {/* Home link - always present */}
        <button
          onClick={handleHomeClick}
          className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 hover:underline transition-colors duration-200 font-medium bg-transparent"
          style={{ fontFamily: 'Courier New, monospace' }}
        >
          home
        </button>

        {/* Render filter items */}
        {items.filter(item => item.type !== 'home' && item.type !== 'toggle').map((item) => (
          <React.Fragment key={item.id}>
            {/* Separator */}
            <span className="text-gray-600 dark:text-gray-400 mx-1" style={{ fontWeight: 'bold', fontSize: '12px', fontFamily: 'Courier New, monospace' }}>{'>'}</span>

            {/* Filter item */}
            <span className={`${item.removable ? "text-gray-700 dark:text-gray-300" : "text-gray-600 dark:text-gray-400"} ml-4 flex items-center`}>
              <button
                onClick={(e) => handleBreadcrumbItemClick(e, item.id)}
                className="hover:text-blue-600 dark:hover:text-blue-400 hover:underline transition-colors duration-200 cursor-pointer"
                title={`Navigate to: ${item.label}`}
              >
                {item.label}
              </button>
              {item.removable && (
                <button
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    handleRemoveClick(e, item.id);
                  }}
                  className="ml-1 text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 hover:font-bold transition-colors duration-200"
                  aria-label={`Remove ${item.label} filter`}
                >
                  [×]
                </button>
              )}
            </span>
          </React.Fragment>
        ))}

        {/* Show current cards count when there are active filters and cards */}
        {items.filter(item => item.type !== 'home').length > 0 && totalResults > 0 && (
          <>
            <span className="text-gray-600 dark:text-gray-400 mx-1" style={{ fontWeight: 'bold', fontSize: '12px', fontFamily: 'Courier New, monospace' }}>{'>'}</span>
            <span className="text-gray-700 dark:text-gray-300">
              {currentCardsCount !== undefined && outlinedDaysCount !== undefined && outlinedDaysCount > 0 ? (
                `showing ${currentPage && totalPages && totalPages > 1 ? `${numberToOrdinalWord(currentPage)} ` : ''}${currentCardsCount} of ${totalResults === 1000 ? '1000+' : totalResults} over ${outlinedDaysCount} day${outlinedDaysCount === 1 ? '' : 's'}`
              ) : (
                totalResults === 1000 ? '1000+' : totalResults
              )}
            </span>
          </>
        )}

        {/* AND/OR toggle - moved to after the numeric summary */}
        {items.filter(item => item.type === 'toggle').map((item) => (
          <React.Fragment key={item.id}>
            <div className="flex items-center bg-gray-100 dark:bg-gray-700 rounded-full px-3 py-1 ml-2">
              <span className={`text-xs font-medium transition-colors duration-200 ${item.value === 'and' ? 'text-blue-600 dark:text-blue-400' : 'text-gray-500 dark:text-gray-400'}`}>
                and
              </span>
              <button
                onClick={handleToggleClick}
                className="mx-2 w-8 h-4 bg-gray-50 dark:bg-gray-300 rounded-full relative transition-colors duration-200 focus:outline-none"
              >
                <div 
                  className={`absolute top-0 w-3.5 h-3.5 bg-white dark:bg-white rounded-full border border-gray-300 dark:border-gray-500  transition-transform duration-200 ${
                    item.value === 'or' ? 'transform translate-x-4' : 'transform translate-x-0'
                  }`}
                />
              </button>
              <span className={`text-xs font-medium transition-colors duration-200 ${item.value === 'or' ? 'text-blue-600 dark:text-blue-400' : 'text-gray-500 dark:text-gray-400'}`}>
                or
              </span>
            </div>
          </React.Fragment>
        ))}
        </div>

        {/* Right side controls - different layout for admin vs non-admin */}
        {!isAdmin && <NonAdminControls />}

        {/* Admin mode: selected controls in breadcrumb row */}
        {isAdmin && <BreadcrumbRowControls />}
      </div>

      {/* Admin controls section - shown below breadcrumb only in admin mode */}
      {isAdmin && <AdminControlsSection />}
    </nav>
  );
};

export default Breadcrumb;
