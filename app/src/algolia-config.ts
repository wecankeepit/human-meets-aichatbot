import { algoliasearch } from 'algoliasearch';

// Algolia Configuration
// You can find these keys in your Algolia dashboard:
// 1. Go to https://www.algolia.com/dashboard
// 2. Select your application
// 3. Go to "API Keys" in the left sidebar
// 4. Copy the "Application ID" and "Search-Only API Key"

const ALGOLIA_APP_ID = import.meta.env.VITE_ALGOLIA_APP_ID;
const ALGOLIA_SEARCH_API_KEY = import.meta.env.VITE_ALGOLIA_SEARCH_API_KEY;
const ALGOLIA_INDEX_NAME = 'prod_cards'; // Your Algolia index name

// Initialize Algolia search client
export const searchClient = algoliasearch(ALGOLIA_APP_ID, ALGOLIA_SEARCH_API_KEY);

// Export the client and index name for easy access
export const searchIndex = searchClient;
export const ALGOLIA_INDEX_NAME_EXPORT = ALGOLIA_INDEX_NAME;

// Export configuration constants
export const ALGOLIA_CONFIG = {
  appId: ALGOLIA_APP_ID,
  searchApiKey: ALGOLIA_SEARCH_API_KEY,
  indexName: ALGOLIA_INDEX_NAME,
};
