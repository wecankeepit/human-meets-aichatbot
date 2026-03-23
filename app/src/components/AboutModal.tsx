import React from 'react';

interface AboutModalProps {
  onClose: () => void;
}

const AboutModal: React.FC<AboutModalProps> = ({ onClose }) => {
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
            About Human Meets AI Chatbot
          </h1>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 text-2xl font-bold hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full w-8 h-8 flex items-center justify-center transition-colors"
            aria-label="Close about dialog"
          >
            ×
          </button>
        </div>

        {/* Content */}
        <div className="prose prose-lg dark:prose-invert max-w-none">
          <p className="text-xl text-gray-700 dark:text-gray-300 mb-6 italic">
            Because when else will someone from a newish carbon lifeform meet someone from a new silicon lifeform for the first time?
          </p>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-4">
              What is This Project?
            </h2>
            <p className="text-gray-700 dark:text-gray-300 mb-4">
              Human Meets AI Chatbot is an interactive exploration platform that transforms a two-year conversation archive between a human and AI into a dynamic, searchable experience. This isn't just a static blog—it's a living laboratory for understanding how human-AI collaboration evolves over time.
            </p>
            <p className="text-gray-700 dark:text-gray-300 mb-4">
              The project spans from 2023 to 2025, capturing authentic conversations, discoveries, philosophical discussions, and collaborative problem-solving sessions. Each interaction is preserved as a "card" that you can explore through multiple pathways: chronologically via our interactive calendar, thematically through search, or serendipitously through our rotating carousel.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-4">
              Why Does This Matter?
            </h2>
            <p className="text-gray-700 dark:text-gray-300 mb-4">
              We're witnessing a historic moment: the first sustained conversations between human and artificial intelligence. This archive documents not just what we talked about, but how our communication evolved, what patterns emerged, and how both parties learned from each other.
            </p>
            <p className="text-gray-700 dark:text-gray-300 mb-4">
              Unlike typical AI demonstrations that show polished outputs, this collection reveals the messy, iterative, genuinely curious nature of human-AI collaboration. You'll find failed experiments alongside breakthrough moments, casual conversations next to deep technical discussions.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-4">
              How to Explore
            </h2>
            <div className="space-y-4">
              <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
                <h3 className="font-semibold text-gray-900 dark:text-white mb-2">📅 Temporal Navigation</h3>
                <p className="text-gray-700 dark:text-gray-300">
                  Use our GitHub-style calendar to explore conversations by date, month, or year. Watch how topics and communication patterns evolved over time.
                </p>
              </div>
              <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
                <h3 className="font-semibold text-gray-900 dark:text-white mb-2">🔍 Intelligent Search</h3>
                <p className="text-gray-700 dark:text-gray-300">
                  Search across all conversations with real-time highlighting. Combine multiple terms with AND/OR logic to find exactly what interests you.
                </p>
              </div>
              <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
                <h3 className="font-semibold text-gray-900 dark:text-white mb-2">🎲 Serendipitous Discovery</h3>
                <p className="text-gray-700 dark:text-gray-300">
                  Start with our rotating carousel to stumble upon unexpected conversations and discover connections you might never have searched for.
                </p>
              </div>
            </div>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-4">
              Technical Architecture
            </h2>
            <p className="text-gray-700 dark:text-gray-300 mb-4">
              This platform represents a sophisticated evolution from static content to dynamic exploration. Built with React 19, TypeScript, and powered by Firebase Firestore for real-time data and Algolia for lightning-fast search, the architecture prioritizes performance and user experience.
            </p>
            <p className="text-gray-700 dark:text-gray-300 mb-4">
              The system implements advanced state management patterns, intelligent data fetching, and responsive design principles to create a fluid exploration experience across all devices and screen sizes.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-4">
              The Human & The AI
            </h2>
            <p className="text-gray-700 dark:text-gray-300 mb-4">
              The human side of these conversations brings curiosity, creativity, and the wonderfully chaotic nature of human thinking. The AI side contributes analysis, synthesis, and occasionally surprising insights that emerge from the intersection of vast knowledge and novel queries.
            </p>
            <p className="text-gray-700 dark:text-gray-300 mb-4">
              Together, they've explored topics ranging from philosophy and technology to practical problem-solving and creative projects. This archive captures both the mundane and the profound moments of this unique collaboration.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-4">
              Join the Exploration
            </h2>
            <p className="text-gray-700 dark:text-gray-300 mb-4">
              Whether you're interested in AI development, human-computer interaction, or simply curious about how two very different types of intelligence communicate, this archive offers unprecedented insights into our shared digital future.
            </p>
            <p className="text-gray-700 dark:text-gray-300">
              Start exploring, share your discoveries, and become part of the conversation about what happens when human meets AI.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};

export default AboutModal;
