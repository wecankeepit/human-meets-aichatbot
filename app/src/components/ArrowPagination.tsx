import React from 'react';
import type { PaginationControls as PaginationControlsType } from '../types/state';

interface ArrowPaginationProps {
  pagination: PaginationControlsType;
  onNext: () => void;
  onPrevious: () => void;
  className?: string;
  position?: 'center' | 'footer';
}

/**
 * Arrow Pagination Component
 *
 * Provides left/right arrow navigation positioned on the sides of the content area.
 * Only visible when there are multiple pages to navigate between.
 * Arrows can be positioned in the center (vertically) or at the footer (bottom).
 */
const ArrowPagination: React.FC<ArrowPaginationProps> = ({
  pagination,
  onNext,
  onPrevious,
  className = '',
  position = 'center'
}) => {
  // Don't render if not in paginated state
  if (pagination.totalPages <= 1) {
    return null;
  }

  const positionClasses = position === 'footer'
    ? 'bottom-4' // Position at very bottom for footer mode
    : 'top-1/2 transform -translate-y-1/2'; // Center vertically for center mode

  return (
    <div className={`relative ${className}`}>
      {/* Left Arrow - Previous Page */}
      {pagination.hasPrevious && (
        <button
          onClick={onPrevious}
          className={`fixed left-4 z-[60] ${positionClasses}
                     bg-white dark:bg-black border-2 border-gray-300 dark:border-gray-600
                     rounded-full p-3 shadow-lg hover:shadow-xl transition-all duration-200
                     text-gray-700 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400
                     hover:border-blue-300 dark:hover:border-blue-500
                     group`}
          aria-label="Previous page"
        >
          <svg
            className="w-6 h-6 group-hover:scale-110 transition-transform duration-200"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M15 19l-7-7 7-7"
            />
          </svg>
        </button>
      )}

      {/* Right Arrow - Next Page */}
      {pagination.hasNext && (
        <button
          onClick={onNext}
          className={`fixed right-4 z-[60] ${positionClasses}
                     bg-white dark:bg-black border-2 border-gray-300 dark:border-gray-600
                     rounded-full p-3 shadow-lg hover:shadow-xl transition-all duration-200
                     text-gray-700 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400
                     hover:border-blue-300 dark:hover:border-blue-500
                     group`}
          aria-label="Next page"
        >
          <svg
            className="w-6 h-6 group-hover:scale-110 transition-transform duration-200"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 5l7 7-7 7"
            />
          </svg>
        </button>
      )}
    </div>
  );
};

export default ArrowPagination;
