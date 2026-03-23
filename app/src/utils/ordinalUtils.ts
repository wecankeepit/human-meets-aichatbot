/**
 * Utility functions for converting numbers to ordinal words
 */

/**
 * Converts a number to its ordinal word representation
 * @param num - The number to convert (1-based)
 * @returns The ordinal word (first, second, third, etc.)
 */
export const numberToOrdinal = (num: number): string => {
  if (num < 1) return 'invalid';
  
  // Handle special cases for numbers ending in 11, 12, 13 (they use "th")
  const lastTwoDigits = num % 100;
  if (lastTwoDigits >= 11 && lastTwoDigits <= 13) {
    return `${num}th`;
  }
  
  // Handle regular cases based on last digit
  const lastDigit = num % 10;
  switch (lastDigit) {
    case 1:
      return num === 1 ? 'first' : `${num}st`;
    case 2:
      return num === 2 ? 'second' : `${num}nd`;
    case 3:
      return num === 3 ? 'third' : `${num}rd`;
    default:
      return `${num}th`;
  }
};

/**
 * Converts a number to its full ordinal word representation (for numbers 1-20)
 * For numbers greater than 20, falls back to numerical ordinal (21st, 22nd, etc.)
 * @param num - The number to convert (1-based)
 * @returns The ordinal word or numerical ordinal
 */
export const numberToOrdinalWord = (num: number): string => {
  if (num < 1) return 'invalid';
  
  const ordinalWords: { [key: number]: string } = {
    1: 'first',
    2: 'second',
    3: 'third',
    4: 'fourth',
    5: 'fifth',
    6: 'sixth',
    7: 'seventh',
    8: 'eighth',
    9: 'ninth',
    10: 'tenth',
    11: 'eleventh',
    12: 'twelfth',
    13: 'thirteenth',
    14: 'fourteenth',
    15: 'fifteenth',
    16: 'sixteenth',
    17: 'seventeenth',
    18: 'eighteenth',
    19: 'nineteenth',
    20: 'twentieth'
  };
  
  if (ordinalWords[num]) {
    return ordinalWords[num];
  }
  
  // For numbers greater than 20, use numerical ordinal
  return numberToOrdinal(num);
};
