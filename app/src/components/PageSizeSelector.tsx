import React from 'react';

interface PageSizeSelectorProps {
  pageSize: number;
  onPageSizeChange: (pageSize: number) => void;
  className?: string;
}

/**
 * Page Size Selector Component
 * 
 * Allows users to select the number of cards per page (50, 100, 500)
 * Only shown in the breadcrumb when there are more than 50 pages
 */
const PageSizeSelector: React.FC<PageSizeSelectorProps> = ({
  pageSize,
  onPageSizeChange,
  className = ''
}) => {
  const handlePageSizeClick = (size: number) => {
    if (size !== pageSize) {
      onPageSizeChange(size);
    }
  };

  return (
    <div className={`flex items-center space-x-1 ${className}`}>
      <span className="text-sm text-gray-600 dark:text-gray-400">page size:</span>
      {[50, 100, 500].map((size) => (
        <button
          key={size}
          onClick={() => handlePageSizeClick(size)}
          className={`px-2 py-1 text-sm transition-colors ${
            size === pageSize
              ? 'text-blue-600 dark:text-blue-400 font-medium underline'
              : 'text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 hover:underline'
          }`}
        >
          {size}
        </button>
      ))}
    </div>
  );
};

export default PageSizeSelector;
