/**
 * Shared date utility functions for consistent date parsing across the application
 */

/**
 * Helper function to parse dayStamp strings in format "YYYYMMDD_XXXX"
 * @param dayStampString - String in format "YYYYMMDD_XXXX" (e.g., "20240516_0123")
 * @returns JavaScript Date object
 */
export const parseTimestampString = (dayStampString: string): Date => {
  if (!dayStampString || typeof dayStampString !== 'string') {
    throw new Error('Invalid dayStamp: null or not a string');
  }

  // Handle ISO string format (from search results that might have been transformed)
  if (dayStampString.includes('T') && dayStampString.includes('Z')) {
    const date = new Date(dayStampString);
    if (isNaN(date.getTime())) {
      throw new Error(`Invalid ISO dayStamp: ${dayStampString}`);
    }
    return date;
  }

  // Parse format "YYYYMMDD_XXXX" (dayStamp format - no time info)
  if (dayStampString.length >= 13 && dayStampString.includes('_')) {
    const year = parseInt(dayStampString.substring(0, 4));
    const month = parseInt(dayStampString.substring(4, 6)) - 1; // Month is 0-indexed
    const day = parseInt(dayStampString.substring(6, 8));

    // Validate the parsed values
    if (isNaN(year) || isNaN(month) || isNaN(day)) {
      throw new Error(`Invalid dayStamp format: ${dayStampString}`);
    }

    // Additional validation for February dates to prevent leap year issues
    if (month === 1) { // February (0-indexed)
      const isLeapYear = (year % 4 === 0 && year % 100 !== 0) || (year % 400 === 0);
      const maxDays = isLeapYear ? 29 : 28;
      if (day > maxDays) {
        throw new Error(`Invalid day for February ${year}: ${day} (max: ${maxDays})`);
      }
    }

    // Create date at start of day (no time info in dayStamp)
    const date = new Date(year, month, day);
    if (isNaN(date.getTime())) {
      throw new Error(`Invalid date created from: ${dayStampString}`);
    }

    return date;
  }

  // Don't fallback to current date - throw error for unrecognized format
  throw new Error(`Unrecognized dayStamp format: ${dayStampString}`);
};

/**
 * Safe version of parseTimestampString that returns current date on error
 * Use this for display purposes where you don't want to crash the UI
 */
export const parseTimestampStringSafe = (timestampString: string): Date => {
  try {
    return parseTimestampString(timestampString);
  } catch (error) {
    return new Date();
  }
};
