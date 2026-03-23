import React from 'react';

interface SearchBarProps {
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  onAddSearchTerm: (term: string) => void;
  totalRecords?: number;
}

/**
 * SearchBar component for real-time keyword search
 * 
 * This component provides a clean, modern search input field
 * that allows users to search through the card content.
 */
const SearchBar: React.FC<SearchBarProps> = ({ searchQuery, setSearchQuery, onAddSearchTerm, totalRecords }) => {
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && searchQuery.trim()) {
      onAddSearchTerm(searchQuery.trim());
    }
  };

  return (
    <div className="relative">
      <style>
        {`
          input::placeholder {
            font-style: italic !important;
          }
          .dark .search-container,
          .dark .search-container *,
          html.dark .search-container,
          html.dark .search-container * {
            background-color: transparent !important;
            background: none !important;
            background-image: none !important;
          }
          .dark input[type="text"] {
            background-color: transparent !important;
            background: none !important;
            background-image: none !important;
          }
        `}
      </style>
      {/* Simple container with thin gray outline */}
      <div 
        className="search-container relative bg-white dark:bg-transparent border border-gray-300 dark:border-gray-600"
      >
        {/* Input field */}
        <input
          type="text"
          value={searchQuery}
          onChange={handleInputChange}
          onKeyPress={handleKeyPress}
                      placeholder={totalRecords ? `search through ${totalRecords} meetings` : "search your meetings"}
          className="block w-full pr-12 px-4 py-4 text-lg bg-transparent border-0 placeholder-blue-500 dark:placeholder-blue-400 text-blue-600 dark:text-blue-400 focus:outline-none focus:ring-1 focus:ring-gray-400 focus:border-gray-400 transition-all duration-200"
          style={{
            fontFamily: 'Courier New, monospace',
            textTransform: 'lowercase',
            fontStyle: 'normal'
          }}
          onFocus={(e) => {
            e.target.style.fontStyle = 'normal';
          }}
          onBlur={(e) => {
            e.target.style.fontStyle = 'normal';
          }}
        />

        {/* Search icon button */}
        <button
          onClick={() => {
            if (searchQuery.trim()) {
              onAddSearchTerm(searchQuery.trim());
            }
          }}
          className="absolute right-3 top-1/2 transform -translate-y-1/2 p-1 text-blue-500 hover:text-blue-600 dark:text-blue-400 dark:hover:text-blue-300 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-opacity-50 rounded"
          aria-label="Search"
          type="button"
        >
          <svg
            className="w-5 h-5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
        </button>
      </div>
    </div>
  );
};

export default SearchBar;
