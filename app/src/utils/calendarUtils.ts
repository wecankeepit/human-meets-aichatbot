/**
 * Calendar utility functions for generating GitHub-style activity calendar data
 */

export interface MonthData {
  year: number;
  month: number;
  monthName: string;
}

export interface DayData {
  date: Date;
  isPlaceholder: boolean;
  dayOfWeek: number;
}

/**
 * Generates an array of all months between start and end dates
 * @param startDate - Start date (inclusive)
 * @param endDate - End date (inclusive)
 * @returns Array of MonthData objects
 */
export const generateMonths = (startDate: Date, endDate: Date): MonthData[] => {
  const months: MonthData[] = [];
  const currentDate = new Date(startDate);
  
  // Set to first day of month to avoid issues with different month lengths
  currentDate.setDate(1);
  
  while (currentDate <= endDate) {
    months.push({
      year: currentDate.getFullYear(),
      month: currentDate.getMonth(),
      monthName: currentDate.toLocaleDateString('en-US', { month: 'short' })
    });
    
    // Move to next month
    currentDate.setMonth(currentDate.getMonth() + 1);
  }
  
  return months;
};

/**
 * Generates an array of all days in a given month, including placeholder days
 * @param year - Year
 * @param month - Month (0-indexed)
 * @returns Array of DayData objects
 */
export const generateDaysForMonth = (year: number, month: number): DayData[] => {
  const days: DayData[] = [];
  
  // Get the first day of the month
  const firstDay = new Date(year, month, 1);
  const firstDayOfWeek = firstDay.getDay(); // 0 = Sunday, 1 = Monday, etc.
  
  // Add placeholder days for the beginning of the week
  for (let i = 0; i < firstDayOfWeek; i++) {
    days.push({
      date: new Date(year, month, -firstDayOfWeek + i + 1),
      isPlaceholder: true,
      dayOfWeek: i
    });
  }
  
  // Get the number of days in the month
  const lastDay = new Date(year, month + 1, 0);
  const daysInMonth = lastDay.getDate();
  
  // Add all days in the month
  for (let day = 1; day <= daysInMonth; day++) {
    const date = new Date(year, month, day);
    days.push({
      date,
      isPlaceholder: false,
      dayOfWeek: date.getDay()
    });
  }
  
  return days;
};

/**
 * Formats a date to YYYY-MM-DD string format
 * @param date - Date object
 * @returns Formatted date string
 */
export const formatDateToYYYYMMDD = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/**
 * Checks if a date is today
 * @param date - Date to check
 * @returns True if the date is today
 */
export const isToday = (date: Date): boolean => {
  const today = new Date();
  return date.getDate() === today.getDate() &&
         date.getMonth() === today.getMonth() &&
         date.getFullYear() === today.getFullYear();
};

/**
 * Gets the activity level color class based on activity count
 * @param activityCount - Number of activities on this day
 * @returns Tailwind CSS class for the activity level
 */
export const getActivityLevelClass = (activityCount: number): string => {
  if (activityCount === 0) return 'bg-gray-700 dark:bg-gray-900';
  return 'bg-blue-500 dark:bg-blue-700';
};

/**
 * Formats a date to YYYY-MM string format for month filtering
 * @param date - Date object
 * @returns Formatted month string (YYYY-MM)
 */
export const formatDateToYYYYMM = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
};

/**
 * Formats a date to YYYY string format for year filtering
 * @param date - Date object
 * @returns Formatted year string (YYYY)
 */
export const formatDateToYYYY = (date: Date): string => {
  return String(date.getFullYear());
};

/**
 * Generates all dates for a given month
 * @param year - Year
 * @param month - Month (0-indexed)
 * @returns Array of Date objects for all days in the month
 */
export const generateDatesForMonth = (year: number, month: number): Date[] => {
  const dates: Date[] = [];
  const lastDay = new Date(year, month + 1, 0);
  const daysInMonth = lastDay.getDate();
  
  for (let day = 1; day <= daysInMonth; day++) {
    dates.push(new Date(year, month, day));
  }
  
  return dates;
};

/**
 * Generates all dates for a given year
 * @param year - Year
 * @returns Array of Date objects for all days in the year
 */
export const generateDatesForYear = (year: number): Date[] => {
  const dates: Date[] = [];
  
  for (let month = 0; month < 12; month++) {
    const monthDates = generateDatesForMonth(year, month);
    dates.push(...monthDates);
  }
  
  return dates;
};

/**
 * Checks if a date string matches a month filter (YYYY-MM)
 * @param dateString - Date string in YYYY-MM-DD format
 * @param monthFilter - Month filter in YYYY-MM format
 * @returns True if the date matches the month filter
 */
export const isDateInMonth = (dateString: string, monthFilter: string): boolean => {
  return dateString.startsWith(monthFilter);
};

/**
 * Checks if a date string matches a year filter (YYYY)
 * @param dateString - Date string in YYYY-MM-DD format
 * @param yearFilter - Year filter in YYYY format
 * @returns True if the date matches the year filter
 */
export const isDateInYear = (dateString: string, yearFilter: string): boolean => {
  return dateString.startsWith(yearFilter);
};

/**
 * Counts the number of cards per month from downloaded card data
 * @param cards - Array of card data
 * @returns Map with month keys (YYYY-MM format) and card counts
 */
export const countCardsPerMonth = (cards: any[]): Map<string, number> => {
  const monthCounts = new Map<string, number>();
  
  cards.forEach((card) => {
    // Use dayStamp field only
    const dateString = card.dayStamp;
    if (dateString && dateString.trim()) {
      try {
        // Parse the dayStamp - extract date part (first 8 characters)
        const datePart = dateString.trim().substring(0, 8);

        // Check if it matches the expected format (YYYYMMDD)
        if (/^\d{8}$/.test(datePart)) {
          const year = parseInt(datePart.substring(0, 4));
          const month = parseInt(datePart.substring(4, 6));
          const day = parseInt(datePart.substring(6, 8));

          // Validate the date components
          if (year >= 1900 && year <= 2100 && month >= 1 && month <= 12 && day >= 1 && day <= 31) {
            // Create month key in YYYY-MM format
            const monthKey = `${year}-${String(month).padStart(2, '0')}`;

            // Increment count for this month
            monthCounts.set(monthKey, (monthCounts.get(monthKey) || 0) + 1);
          }
        }
      } catch (error) {
        // Skip invalid timestamps
      }
    }
  });
  
  return monthCounts;
};
