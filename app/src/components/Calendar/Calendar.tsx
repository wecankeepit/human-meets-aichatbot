import React, { useMemo, useState, useRef } from 'react';
import { 
  generateMonths, 
  generateDaysForMonth, 
  formatDateToYYYYMMDD
} from '../../utils/calendarUtils';
import Day from './Day';

interface CalendarProps {
  onDateSelect: (date: Date | null, ctrlKey?: boolean, hasCurrentCards?: boolean) => void;
  onMonthSelect?: (year: number, month: number) => void;
  onYearSelect?: (year: number) => void;
  selectedDates: Date[];
  currentCardDates: Set<string>;
  activeDates: Set<string>;
  homeClickCount?: number;
  monthCounts?: Map<string, number>; // New prop for month card counts
}

const Calendar: React.FC<CalendarProps> = ({
  onDateSelect,
  onMonthSelect,
  onYearSelect,
  selectedDates,
  currentCardDates,
  activeDates,
  homeClickCount = 0,
  monthCounts
}) => {
  const [activityCounts, setActivityCounts] = useState<Map<string, number>>(new Map());
  const [isExpanded, setIsExpanded] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  

  
  // Create a string representation of currentCardDates for reliable dependency tracking
  const currentCardDatesString = useMemo(() => {
    return Array.from(currentCardDates).sort().join(',');
  }, [currentCardDates]);
  

  
  // Generate months from September 2023 to July 2025
  const months = useMemo(() => {
    const startDate = new Date(2023, 8, 1); // September 2023
    const endDate = new Date(2025, 6, 31); // July 2025
    return generateMonths(startDate, endDate);
  }, []);

  // Calculate activity counts for each date
  useMemo(() => {
    const counts = new Map<string, number>();
    
    // For now, we'll use a simple count of 1 for each active date
    // In a more sophisticated implementation, you could fetch actual counts
    activeDates.forEach(dateString => {
      counts.set(dateString, 1);
    });
    
    setActivityCounts(counts);
  }, [activeDates]);

  const handleDayClick = (date: Date, ctrlKey: boolean = false) => {
    const dateString = formatDateToYYYYMMDD(date);
    const isActive = activeDates.has(dateString);
    const hasCurrentCards = currentCardDates.has(dateString);

    if (isActive) {
      onDateSelect(date, ctrlKey, hasCurrentCards);
    }
  };

  const handleMonthClick = (year: number, month: number) => {
    if (onMonthSelect) {
      onMonthSelect(year, month);
    }
  };

  const handleYearClick = (year: number) => {
    if (onYearSelect) {
      onYearSelect(year);
    }
  };

  const isDateActive = (date: Date): boolean => {
    const dateString = formatDateToYYYYMMDD(date);
    return activeDates.has(dateString);
  };

  const hasCurrentCards = (date: Date): boolean => {
    const dateString = formatDateToYYYYMMDD(date);
    const hasCards = currentCardDates.has(dateString);
    // Show red outlines for dates that have cards currently being displayed
    return hasCards;
  };

  const getActivityCount = (date: Date): number => {
    const dateString = formatDateToYYYYMMDD(date);
    return activityCounts.get(dateString) || 0;
  };

  const scrollLeft = () => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollBy({ left: -200, behavior: 'smooth' });
    }
  };

  const scrollRight = () => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollBy({ left: 200, behavior: 'smooth' });
    }
  };

  const toggleExpanded = () => {
    setIsExpanded(!isExpanded);
  };

  // Reset expanded state only when home is clicked
  React.useEffect(() => {
    setIsExpanded(false);
  }, [homeClickCount]);

    // Auto-scroll to ensure red outlines (current card dates) are always visible
  React.useEffect(() => {
    if (scrollContainerRef.current && currentCardDates.size > 0) {
      let targetDate: Date | null = null;
      
      // Priority: first selectedDate, then median date from currentCardDates
      if (selectedDates.length > 0) {
        targetDate = selectedDates[0]; // Use first selected date for scrolling
      } else {
        // Find the median date with current cards to ensure optimal visibility
        const dateArray = Array.from(currentCardDates).sort();
        const centerIndex = Math.floor(dateArray.length / 2);
        const centerDateString = dateArray[centerIndex];
        
        // Parse the date string (format: YYYY-MM-DD)
        const [year, month, day] = centerDateString.split('-').map(Number);
        targetDate = new Date(year, month - 1, day); // month is 0-indexed
      }

      if (targetDate) {
        // Find the month that contains this date
        const targetMonth = months.find(month => {
          const monthStart = new Date(month.year, month.month, 1);
          const monthEnd = new Date(month.year, month.month + 1, 0);
          return targetDate >= monthStart && targetDate <= monthEnd;
        });

        if (targetMonth) {
          // Use a delay to ensure all DOM elements are rendered
          setTimeout(() => {
            // Find the month element and scroll to it
            const monthElements = scrollContainerRef.current?.querySelectorAll('[data-month]');
            if (!monthElements) {
              return;
            }
            
            const targetElement = Array.from(monthElements).find(el => {
              const year = parseInt(el.getAttribute('data-year') || '0');
              const month = parseInt(el.getAttribute('data-month') || '0');
              return year === targetMonth.year && month === targetMonth.month;
            });

            if (targetElement) {
              // Scroll to center the target month in view to ensure red outlines are visible
              targetElement.scrollIntoView({ 
                behavior: 'smooth', 
                block: 'nearest',
                inline: 'center'
              });
            }
          }, 300);
        }
      }
    }
  }, [selectedDates, currentCardDates, months, currentCardDatesString]);
  
  return (
          <div className="bg-white dark:bg-black border border-gray-300 dark:border-gray-600 pt-4 md:pt-8 px-4 pb-4 mb-12">
      <div className="relative">
        {/* Left Arrow */}
        <button
          onClick={scrollLeft}
          className={`absolute -left-4 -bottom-4 md:-left-12 md:top-1/2 md:transform md:-translate-y-1/2 z-10 transition-colors group ${isExpanded ? 'hidden' : ''}`}
          style={{ background: 'transparent', border: 'none', padding: '0' }}
        >
          <svg className="w-4 h-4 text-gray-600 dark:text-gray-400 group-hover:text-blue-600 group-active:text-blue-700 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>

        {/* Right Arrow */}
        <button
          onClick={scrollRight}
          className={`absolute -right-4 -bottom-4 md:-right-12 md:top-1/2 md:transform md:-translate-y-1/2 z-10 transition-colors group ${isExpanded ? 'hidden' : ''}`}
          style={{ background: 'transparent', border: 'none', padding: '0' }}
        >
          <svg className="w-4 h-4 text-gray-600 dark:text-gray-400 group-hover:text-blue-600 group-active:text-blue-700 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </button>



        {/* Down Arrow - Bottom Middle */}
        <button
          onClick={toggleExpanded}
                      className="absolute left-1/2 -bottom-12 transform -translate-x-1/2 z-10 bg-white dark:bg-black rounded-full p-1 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors group"
        >
          <svg 
            className={`w-4 h-4 text-gray-600 dark:text-gray-400 group-hover:text-blue-600 group-active:text-blue-700 transition-colors transition-transform ${isExpanded ? 'rotate-180' : ''}`} 
            fill="none" 
            stroke="currentColor" 
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>

        {/* Calendar Content */}
        <div 
          ref={scrollContainerRef}
          className={`${isExpanded ? 'overflow-visible' : 'overflow-x-auto scrollbar-hide'} px-8`}
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          <div className={`flex ${isExpanded ? 'flex-wrap gap-4 justify-center' : 'space-x-4'} ${isExpanded ? 'w-full' : 'min-w-max'}`}>
            {months.map((month) => (
              <div 
                key={`${month.year}-${month.month}`} 
                className={`${isExpanded ? 'flex-shrink-0' : 'flex-shrink-0'}`}
                data-year={month.year}
                data-month={month.month}
              >
                <div className="text-xs text-gray-600 dark:text-gray-400 mb-2 text-center">
                  <button
                    onClick={() => handleMonthClick(month.year, month.month)}
                    className="hover:text-blue-600 dark:hover:text-blue-400 hover:underline transition-colors cursor-pointer font-medium bg-transparent"
                    style={{ fontFamily: 'Courier New, monospace' }}
                    title={`Filter by ${month.monthName} ${month.year}`}
                  >
                    {month.monthName}
                  </button>
                  {' '}
                  <button
                    onClick={() => handleYearClick(month.year)}
                    className="hover:text-blue-600 dark:hover:text-blue-400 hover:underline transition-colors cursor-pointer font-medium bg-transparent"
                    style={{ fontFamily: 'Courier New, monospace' }}
                    title={`Filter by ${month.year}`}
                  >
                    {month.year}
                  </button>
                  {monthCounts && (() => {
                    const monthKey = `${month.year}-${String(month.month + 1).padStart(2, '0')}`;
                    const count = monthCounts.get(monthKey);
                    return count ? ` (${count})` : '';
                  })()}
                </div>
                <div className="grid grid-cols-7 gap-1">
                  {generateDaysForMonth(month.year, month.month).map((dayData) => {
                    const dateString = formatDateToYYYYMMDD(dayData.date);
                    return (
                      <Day
                        key={dateString}
                        date={dayData.date}
                        isPlaceholder={dayData.isPlaceholder}
                        isActive={isDateActive(dayData.date)}
                        hasCurrentCards={hasCurrentCards(dayData.date)}
                        activityCount={getActivityCount(dayData.date)}
                        onClick={handleDayClick}
                      />
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Calendar;
