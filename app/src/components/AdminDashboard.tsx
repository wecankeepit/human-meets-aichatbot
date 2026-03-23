import React, { useState } from 'react';
import { useAdminCards } from '../hooks/useAdminCards';

export const AdminDashboard: React.FC = () => {
  const { allCards, loading, error } = useAdminCards(); // Fetch all cards including private ones
  const [seoStatus, setSeoStatus] = useState<'idle' | 'generating' | 'success' | 'error'>('idle');
  const [seoMessage, setSeoMessage] = useState('');

  if (loading) {
    return (
      <div className="p-6">
        <div className="text-sm text-gray-600">Loading admin data...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <div className="text-sm text-red-600">Error loading admin data: {error}</div>
      </div>
    );
  }

  const totalCards = allCards.length;
  const privateCards = allCards.filter(card => card.isPrivate).length;
  const publicCards = totalCards - privateCards;
  const unviewedCards = allCards.filter(card => !card.isViewed).length;
  const viewedCards = totalCards - unviewedCards;

  const handleRefreshSeo = async () => {
    setSeoStatus('generating');
    setSeoMessage('Generating SEO pages...');

    try {
      setSeoMessage('Fetching public cards and generating static HTML pages...');

      const response = await fetch('/api/generate-seo', {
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
        setSeoStatus('success');
        setSeoMessage(`✅ Generated ${result.pageCount || 'N/A'} SEO pages successfully!`);
      } else {
        throw new Error(result.message || 'SEO generation failed');
      }

    } catch (error) {
      console.error('SEO generation error:', error);
      setSeoStatus('error');
      setSeoMessage('❌ SEO generation failed. Check console for details.');
    }

    // Reset after 6 seconds
    setTimeout(() => {
      setSeoStatus('idle');
      setSeoMessage('');
    }, 6000);
  };

  return (
          <div className="bg-white dark:bg-gray-900 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
        Admin Dashboard
      </h3>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
          <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
            {totalCards}
          </div>
          <div className="text-sm text-blue-600 dark:text-blue-400">
            Total Cards
          </div>
        </div>
        
        <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg">
          <div className="text-2xl font-bold text-green-600 dark:text-green-400">
            {publicCards}
          </div>
          <div className="text-sm text-green-600 dark:text-green-400">
            Public Cards
          </div>
        </div>
        
        <div className="bg-orange-50 dark:bg-orange-900/20 p-4 rounded-lg">
          <div className="text-2xl font-bold text-orange-600 dark:text-orange-400">
            {privateCards}
          </div>
          <div className="text-sm text-orange-600 dark:text-orange-400">
            Private Cards
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div className="bg-purple-50 dark:bg-purple-900/20 p-4 rounded-lg">
          <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">
            {unviewedCards}
          </div>
          <div className="text-sm text-purple-600 dark:text-purple-400">
            Unviewed Cards
          </div>
        </div>
        
        <div className="bg-teal-50 dark:bg-teal-900/20 p-4 rounded-lg">
          <div className="text-2xl font-bold text-teal-600 dark:text-teal-400">
            {viewedCards}
          </div>
          <div className="text-sm text-teal-600 dark:text-teal-400">
            Viewed Cards
          </div>
        </div>
      </div>

      {/* Sync Control Notice */}
      <div className="mb-6 p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-700 rounded-lg">
        <h4 className="text-md font-semibold text-blue-800 dark:text-blue-200 mb-3">
          🔄 Firebase → Algolia Sync + Calendar Activity
        </h4>

        <p className="text-sm text-blue-700 dark:text-blue-300 mb-4">
          The sync control is now available in the main header for quick access. Use it after making changes to card privacy settings to update both the search index and calendar activity data.
        </p>

        {/* Manual Instructions */}
        <div className="mt-4 p-3 bg-gray-100 dark:bg-gray-700 rounded border-l-4 border-blue-500">
          <p className="text-xs text-gray-700 dark:text-gray-300 mb-2">
            <strong>Alternative methods:</strong>
          </p>
          <div className="space-y-2">
            <div>
              <p className="text-xs font-medium text-gray-800 dark:text-gray-200">Terminal command:</p>
              <code className="text-xs bg-gray-200 dark:bg-gray-600 px-2 py-1 rounded block">
                npm run sync-algolia
              </code>
            </div>
            <div>
              <p className="text-xs font-medium text-gray-800 dark:text-gray-200">Start sync server:</p>
              <code className="text-xs bg-gray-200 dark:bg-gray-600 px-2 py-1 rounded block">
                npm run sync-server
              </code>
            </div>
          </div>
        </div>
      </div>

      {/* SEO Management Control */}
      <div className="mb-6 p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-700 rounded-lg">
        <h4 className="text-md font-semibold text-green-800 dark:text-green-200 mb-3">
          🔍 SEO Static Pages
        </h4>

        <p className="text-sm text-green-700 dark:text-green-300 mb-4">
          Generate static HTML pages for all public cards to improve search engine visibility. Search engines will see the static pages, while human users get the full SPA experience.
        </p>

        <div className="flex items-center gap-4">
          <button
            onClick={handleRefreshSeo}
            disabled={seoStatus === 'generating'}
            className={`
              px-4 py-2 rounded-lg font-semibold text-white transition-all duration-200 text-sm
              ${seoStatus === 'generating'
                ? 'bg-gray-400 cursor-not-allowed'
                : 'bg-green-600 hover:bg-green-700 active:bg-green-800'
              }
              ${seoStatus === 'success' ? 'bg-green-600' : ''}
              ${seoStatus === 'error' ? 'bg-red-600' : ''}
            `}
          >
            {seoStatus === 'generating' && '⏳ Generating...'}
            {seoStatus === 'success' && '✅ Generated!'}
            {seoStatus === 'error' && '❌ Error - Retry'}
            {seoStatus === 'idle' && '🔄 Refresh SEO Pages'}
          </button>

          {seoMessage && (
            <span className={`text-sm font-medium ${
              seoStatus === 'success' ? 'text-green-600 dark:text-green-400' :
              seoStatus === 'error' ? 'text-red-600 dark:text-red-400' :
              'text-gray-600 dark:text-gray-400'
            }`}>
              {seoMessage}
            </span>
          )}
        </div>

        <div className="mt-3 text-xs text-green-700 dark:text-green-300">
          • {publicCards} public cards will get SEO pages
          • {privateCards} private cards will be skipped
          • Pages stored in /app/dist/seo/card/
        </div>
      </div>

      <div className="text-sm text-gray-600 dark:text-gray-400">
        <p>• You can view and edit private cards in the main interface</p>
        <p>• Use the admin controls directly on cards for fast markup</p>
        <p>• Use bulk controls in the header to manage all cards on the page</p>
        <p>• Use the "Unviewed" filter to see only cards that haven't been reviewed</p>
        <p>• All changes are saved automatically to the database</p>
        <p className="mt-2 text-blue-600 dark:text-blue-400 font-medium">• Use the Firebase → Algolia + Calendar sync button in the header after privacy changes!</p>
      </div>
    </div>
  );
};
