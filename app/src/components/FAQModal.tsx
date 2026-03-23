import React from 'react';

interface FAQModalProps {
  onClose: () => void;
}

const FAQModal: React.FC<FAQModalProps> = ({ onClose }) => {
  return (
    <div 
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
      onClick={onClose}
    >
      <div 
        className="bg-white dark:bg-gray-800 rounded-xl p-6 max-w-4xl w-full max-h-[90vh] overflow-y-auto mx-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with close button */}
        <div className="flex justify-between items-start mb-6">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Frequently Asked Questions
          </h1>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 text-2xl font-bold hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full w-8 h-8 flex items-center justify-center transition-colors"
            aria-label="Close FAQ dialog"
          >
            ×
          </button>
        </div>

        {/* Content */}
        <div className="space-y-8">
          <div className="border-b border-gray-200 dark:border-gray-700 pb-6">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-3">
              What exactly am I looking at here?
            </h2>
            <p className="text-gray-700 dark:text-gray-300">
              You're exploring a real archive of conversations between a human and AI, spanning from 2023 to 2025. Every "card" represents an actual exchange—a human prompt and AI response—preserved exactly as it happened. Think of it as a time-machine view into how human-AI collaboration evolved over two years.
            </p>
          </div>

          <div className="border-b border-gray-200 dark:border-gray-700 pb-6">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-3">
              How do I navigate this archive?
            </h2>
            <div className="space-y-3">
              <div className="bg-gray-50 dark:bg-gray-700 p-3 rounded">
                <p className="text-gray-700 dark:text-gray-300">
                  <strong>Calendar Navigation:</strong> Click any date in the calendar to see conversations from that day. Click month names for monthly views, or year indicators for annual perspectives.
                </p>
              </div>
              <div className="bg-gray-50 dark:bg-gray-700 p-3 rounded">
                <p className="text-gray-700 dark:text-gray-300">
                  <strong>Search:</strong> Type in the search bar for real-time filtering. Submit multiple terms and toggle between AND/OR logic to refine your exploration.
                </p>
              </div>
              <div className="bg-gray-50 dark:bg-gray-700 p-3 rounded">
                <p className="text-gray-700 dark:text-gray-300">
                  <strong>Random Discovery:</strong> When you first visit, you'll see a rotating carousel of content designed to introduce you to the archive's diversity.
                </p>
              </div>
            </div>
          </div>

          <div className="border-b border-gray-200 dark:border-gray-700 pb-6">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-3">
              What topics are covered in these conversations?
            </h2>
            <p className="text-gray-700 dark:text-gray-300 mb-3">
              The conversations span an enormous range: technical discussions about software development, philosophical explorations of consciousness and ethics, creative collaborations on writing and design, problem-solving sessions for complex challenges, and casual exchanges about everything from science to culture.
            </p>
            <p className="text-gray-700 dark:text-gray-300">
              Use the search function to explore specific topics, or browse chronologically to see how interests and collaboration patterns evolved over time.
            </p>
          </div>

          <div className="border-b border-gray-200 dark:border-gray-700 pb-6">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-3">
              How does the search system work?
            </h2>
            <p className="text-gray-700 dark:text-gray-300 mb-3">
              The search is powered by Algolia and searches across both human prompts and AI responses. As you type, you'll see real-time results with highlighted search terms. You can:
            </p>
            <ul className="list-disc list-inside space-y-1 text-gray-700 dark:text-gray-300 ml-4">
              <li>Submit multiple search terms for complex queries</li>
              <li>Toggle between AND logic (all terms must match) and OR logic (any term matches)</li>
              <li>Combine search with date filtering for precise exploration</li>
              <li>Use the breadcrumb system to track and modify your active filters</li>
            </ul>
          </div>

          <div className="border-b border-gray-200 dark:border-gray-700 pb-6">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-3">
              What are sessions and how do they work?
            </h2>
            <p className="text-gray-700 dark:text-gray-300">
              Sessions group related conversations that happened close together in time and dealt with similar topics. Each session has an AI-generated title that summarizes the theme. You can click on session titles within card modals to filter and explore all cards from that conversation thread.
            </p>
          </div>

          <div className="border-b border-gray-200 dark:border-gray-700 pb-6">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-3">
              How can I customize my viewing experience?
            </h2>
            <div className="space-y-2 text-gray-700 dark:text-gray-300">
              <p><strong>Dark/Light Mode:</strong> Toggle using the switch in the top-right corner</p>
              <p><strong>Image Display:</strong> Use the image toggle in the breadcrumb area to show/hide images</p>
              <p><strong>Search Highlighting:</strong> Toggle whether search terms are highlighted in results</p>
              <p><strong>Page Size:</strong> Adjust how many cards appear per page using the pagination controls</p>
              <p><strong>Content Expansion:</strong> Click expand controls on cards to view full text inline</p>
            </div>
          </div>

          <div className="border-b border-gray-200 dark:border-gray-700 pb-6">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-3">
              What's the technical architecture behind this?
            </h2>
            <p className="text-gray-700 dark:text-gray-300">
              This is a modern single-page application built with React 19, TypeScript, and Vite, deployed on Firebase Hosting. The data is stored in Firebase Firestore and indexed with Algolia for fast search. The architecture prioritizes performance, accessibility, and responsive design across all devices.
            </p>
          </div>

          <div className="border-b border-gray-200 dark:border-gray-700 pb-6">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-3">
              Is this content authentic or generated?
            </h2>
            <p className="text-gray-700 dark:text-gray-300">
              Every conversation in this archive is completely authentic—real exchanges between a human and AI, preserved exactly as they occurred. Nothing is edited, generated, or artificial except for the AI responses themselves (which were generated in real-time during the original conversations). The session titles are generated by AI for categorization purposes.
            </p>
          </div>

          <div className="border-b border-gray-200 dark:border-gray-700 pb-6">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-3">
              How often is new content added?
            </h2>
            <p className="text-gray-700 dark:text-gray-300">
              The archive continues to grow as new conversations happen. The system is designed to handle ongoing content additions while maintaining performance and search accuracy. Check the calendar for the most recent activity dates.
            </p>
          </div>

          <div className="border-b border-gray-200 dark:border-gray-700 pb-6">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-3">
              Can I share specific conversations or searches?
            </h2>
            <p className="text-gray-700 dark:text-gray-300">
              Yes! Each card has a unique URL that you can share. The application also preserves your search and filter state in the URL, so you can bookmark or share specific views of the archive.
            </p>
          </div>

          <div className="pb-6">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-3">
              I found something interesting—how can I comment or discuss?
            </h2>
            <p className="text-gray-700 dark:text-gray-300">
              You can leave comments on individual cards (look for the comment icon) or participate in the general discussion at the bottom of the main page. Comments require authentication but help build a community around these conversations.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FAQModal;
