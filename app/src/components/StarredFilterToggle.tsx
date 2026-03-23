import React from 'react';

interface StarredFilterToggleProps {
  showStarredFilter: boolean;
  starredFilterActive: boolean;
  onToggleStarredFilter: () => void;
}

const StarredFilterToggle: React.FC<StarredFilterToggleProps> = ({
  showStarredFilter,
  starredFilterActive,
  onToggleStarredFilter
}) => {
  if (!showStarredFilter) {
    return null;
  }

  return (
    <div className={`fixed top-4 right-16 z-[60] rounded-full dark:shadow-lg border transition-colors duration-200 ${
      starredFilterActive
        ? 'bg-yellow-50 dark:bg-yellow-900/20 border-yellow-300 dark:border-yellow-600'
        : 'bg-white dark:bg-black border-gray-300 dark:border-gray-600'
    }`}>
      <button
        onClick={onToggleStarredFilter}
        className={`flex items-center px-3 py-2 rounded-full transition-colors duration-200 focus:outline-none ${
          starredFilterActive
            ? 'hover:bg-yellow-100 dark:hover:bg-yellow-900/30'
            : 'hover:bg-gray-50 dark:hover:bg-gray-800'
        }`}
        aria-label={starredFilterActive ? 'Show all cards' : 'Show only my starred cards'}
        title={starredFilterActive ? 'Show all cards' : 'Show only my starred cards'}
      >
        <span className={`text-sm font-medium mr-2 ${
          starredFilterActive
            ? 'text-yellow-800 dark:text-yellow-200'
            : 'text-gray-700 dark:text-gray-300'
        }`}>
          my
        </span>
        <svg
          className={`w-4 h-4 fill-none ${
            starredFilterActive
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
  );
};

export default StarredFilterToggle;
