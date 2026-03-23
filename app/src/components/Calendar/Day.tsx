import React from 'react';
import { formatDateToYYYYMMDD, isToday, getActivityLevelClass } from '../../utils/calendarUtils';

interface DayProps {
  date: Date;
  isPlaceholder: boolean;
  isActive: boolean;
  hasCurrentCards: boolean;
  activityCount: number;
  onClick: (date: Date, ctrlKey?: boolean) => void;
}

const Day: React.FC<DayProps> = ({
  date,
  isPlaceholder,
  isActive,
  hasCurrentCards,
  activityCount,
  onClick
}) => {
  const handleClick = (e: React.MouseEvent) => {
    if (!isPlaceholder) {
      onClick(date, e.ctrlKey);
    }
  };

  const dateString = formatDateToYYYYMMDD(date);
  const isTodayDate = isToday(date);
  

  
  // Base classes for the day square
  const baseClasses = [
    'w-3 h-3 rounded-sm',
    'transition-all duration-200 ease-in-out',
    'cursor-pointer'
  ];

  // Activity level styling (green for active, gray for inactive)
  // Placeholder days should always be gray regardless of their date's activity status
  const activityClass = (isActive && !isPlaceholder) ? getActivityLevelClass(activityCount) : 'bg-gray-100 dark:bg-gray-700';
  
  // Border styling - separate from rings to avoid conflicts
  let borderClass = '';
  if (isTodayDate) {
    borderClass = 'border-2 border-blue-400';
  }
  
  // Cards currently shown styling - red ring on top of blue background
  // Placeholder days should never have red outlines regardless of their date's card status
  const currentCardsClass = (hasCurrentCards && !isPlaceholder)
    ? 'ring-2 ring-red-500 ring-offset-0' 
    : '';
  
  // Hover effects - only for non-placeholder days
  const hoverClass = !isPlaceholder ? 'hover:scale-110 hover:border-gray-400 dark:hover:border-gray-500' : '';
  
  // Placeholder styling
  const placeholderClass = isPlaceholder ? 'opacity-30 cursor-default' : '';

  const allClasses = [
    ...baseClasses,
    activityClass,
    borderClass,
    currentCardsClass,
    hoverClass,
    placeholderClass
  ].filter(Boolean).join(' ');



  return (
    <div
      className={allClasses}
      onClick={handleClick}
      title={isPlaceholder ? '' : `${dateString}${isActive ? ` - ${activityCount} activity${activityCount !== 1 ? 'ies' : 'y'}` : ''}${hasCurrentCards ? ' - Cards shown' : ''}`}
      role={isPlaceholder ? undefined : 'button'}
      tabIndex={isPlaceholder ? undefined : 0}
      onKeyDown={(e) => {
        if (!isPlaceholder && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onClick(date);
        }
      }}
    />
  );
};

export default Day;
