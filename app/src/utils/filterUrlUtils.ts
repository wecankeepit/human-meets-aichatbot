import type { FilterAction } from '../types/state';

/**
 * Filter URL utilities for serializing application state to URLs
 * Supports breadcrumb-based navigation like /filter/search=baltimore&date=2024-11
 */

export interface FilterUrlState {
  search?: string[];
  date?: string[];
  month?: string[];
  year?: string[];
  tag?: string[];
  session?: string[];
  searchMode?: 'and' | 'or';
  page?: number;
}

/**
 * Serialize filter state to URL parameters
 */
export const serializeFiltersToUrl = (
  activeFilters: FilterAction[],
  searchMode: 'and' | 'or' = 'and',
  currentPage: number = 1
): string => {
  const params = new URLSearchParams();
  
  // Group filters by type
  const filtersByType: Record<string, string[]> = {};
  
  activeFilters.forEach(filter => {
    if (!filtersByType[filter.type]) {
      filtersByType[filter.type] = [];
    }
    filtersByType[filter.type].push(filter.value);
  });
  
  // Add each filter type to params
  Object.entries(filtersByType).forEach(([type, values]) => {
    if (values.length > 0) {
      // For multiple values of the same type, join with commas
      params.append(type, values.join(','));
    }
  });
  
  // Add search mode if not default
  if (searchMode !== 'and') {
    params.append('mode', searchMode);
  }
  
  // Add page if not first page
  if (currentPage > 1) {
    params.append('page', currentPage.toString());
  }
  
  return params.toString();
};

/**
 * Generate filter URL from current state
 */
export const generateFilterUrl = (
  activeFilters: FilterAction[],
  searchMode: 'and' | 'or' = 'and',
  currentPage: number = 1
): string => {
  const urlParams = serializeFiltersToUrl(activeFilters, searchMode, currentPage);
  if (!urlParams) {
    return '/';
  }
  return `/filter?${urlParams}`;
};

/**
 * Parse URL parameters into filter state
 */
export const parseUrlToFilters = (urlParams: URLSearchParams): {
  filters: FilterAction[];
  searchMode: 'and' | 'or';
  page: number;
} => {
  const filters: FilterAction[] = [];
  let searchMode: 'and' | 'or' = 'and';
  let page = 1;
  
  // Parse search mode
  const modeParam = urlParams.get('mode');
  if (modeParam === 'or') {
    searchMode = 'or';
  }
  
  // Parse page
  const pageParam = urlParams.get('page');
  if (pageParam) {
    const parsedPage = parseInt(pageParam, 10);
    if (!isNaN(parsedPage) && parsedPage > 0) {
      page = parsedPage;
    }
  }
  
  // Parse filters in the order they appear in the URL
  const filterTypes = ['search', 'date', 'month', 'year', 'tag', 'session'];
  const urlParamsEntries = Array.from(urlParams.entries());
  
  // Process URL parameters in the order they appear
  urlParamsEntries.forEach(([paramName, paramValue]) => {
    if (filterTypes.includes(paramName) && paramValue) {
      // Split by comma for multiple values
      const values = paramValue.split(',').map(v => decodeURIComponent(v.trim()));
      
      values.forEach((value, index) => {
        if (value) {
          filters.push({
            id: `${paramName}-${Date.now()}-${index}`,
            type: paramName as FilterAction['type'],
            value: value,
            timestamp: Date.now() + index,
            label: formatFilterLabel(paramName as FilterAction['type'], value)
          });
        }
      });
    }
  });
  
  return { filters, searchMode, page };
};

/**
 * Format filter label for display
 */
const formatFilterLabel = (type: FilterAction['type'], value: string): string => {
  switch (type) {
    case 'date':
      try {
        // Parse date correctly without timezone conversion
        // Expected format: YYYY-MM-DD
        const [year, month, day] = value.split('-').map(Number);
        const date = new Date(year, month - 1, day); // month is 0-indexed
        return date.toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'short',
          day: 'numeric'
        });
      } catch {
        return value;
      }
    
    case 'month':
      try {
        const [year, month] = value.split('-');
        const date = new Date(parseInt(year), parseInt(month) - 1);
        return date.toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'long'
        });
      } catch {
        return value;
      }
    
    case 'year':
      return value;
    
    case 'search':
      return `"${value}"`;
    
    case 'tag':
      return `"${value}"`;
    
    case 'session':
      return value;
    
    default:
      return value;
  }
};

/**
 * Generate shareable filter URL with current state
 */
export const generateShareableFilterUrl = (
  activeFilters: FilterAction[],
  searchMode: 'and' | 'or' = 'and',
  currentPage: number = 1
): string => {
  const urlParams = serializeFiltersToUrl(activeFilters, searchMode, currentPage);
  if (!urlParams) {
    return `${window.location.origin}/`;
  }
  return `${window.location.origin}/filter?${urlParams}`;
};

/**
 * Check if current URL represents a filter state
 */
export const isFilterUrl = (pathname: string): boolean => {
  return pathname.startsWith('/filter');
};

/**
 * Extract filters from current location
 */
export const extractFiltersFromLocation = (search: string): {
  filters: FilterAction[];
  searchMode: 'and' | 'or';
  page: number;
} => {
  const urlParams = new URLSearchParams(search);
  return parseUrlToFilters(urlParams);
};

/**
 * Copy filter URL to clipboard
 */
export const copyFilterUrlToClipboard = async (
  activeFilters: FilterAction[],
  searchMode: 'and' | 'or' = 'and',
  currentPage: number = 1
): Promise<boolean> => {
  try {
    const url = generateShareableFilterUrl(activeFilters, searchMode, currentPage);
    
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(url);
      return true;
    } else {
      // Fallback for older browsers or non-HTTPS
      const textArea = document.createElement('textarea');
      textArea.value = url;
      textArea.style.position = 'absolute';
      textArea.style.left = '-999999px';
      document.body.prepend(textArea);
      textArea.select();
      
      try {
        document.execCommand('copy');
        return true;
      } catch (error) {
        console.error('Failed to copy URL:', error);
        return false;
      } finally {
        textArea.remove();
      }
    }
  } catch (error) {
    console.error('Failed to copy filter URL:', error);
    return false;
  }
};
