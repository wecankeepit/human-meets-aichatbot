/**
 * Text utility functions for consistent text handling across the application
 */

/**
 * Calculate the actual line height for an element based on its computed styles
 * @param element - The HTML element to calculate line height for
 * @returns The calculated line height in pixels
 */
export const calculateLineHeight = (element: HTMLElement): number => {
  const computedStyle = window.getComputedStyle(element);
  const fontSize = parseFloat(computedStyle.fontSize) || 18; // Default 18px for text-lg
  const lineHeightValue = computedStyle.lineHeight;
  
  let calculatedLineHeight: number;
  
  if (lineHeightValue === 'normal') {
    // Use a reasonable multiplier for 'normal' line height
    calculatedLineHeight = fontSize * 1.2; // 1.2 is a common line-height multiplier
  } else {
    // Parse the line height value
    calculatedLineHeight = parseFloat(lineHeightValue) || fontSize * 1.2;
  }
  
  // For conversation-text class, we know it has line-height: 1.2
  // So we need to account for that specifically
  if (element.classList.contains('conversation-text')) {
    return fontSize * 1.2;
  }
  
  return calculatedLineHeight;
};

/**
 * Calculate the minimum height needed for a specified number of lines
 * @param element - The HTML element to base calculations on
 * @param lineCount - Number of lines to calculate height for
 * @returns The minimum height in pixels
 */
export const calculateMinHeight = (element: HTMLElement, lineCount: number = 4): number => {
  const lineHeight = calculateLineHeight(element);
  const minHeight = lineHeight * lineCount;
  
  // Ensure we have a reasonable minimum height
  const fallbackHeight = 18 * 1.2 * lineCount; // 18px font size * 1.2 line height * line count

  return Math.max(minHeight, fallbackHeight);
};

/**
 * Check if text content overflows beyond a specified height
 * @param element - The HTML element containing the text
 * @param maxHeight - Maximum height in pixels
 * @returns True if content overflows, false otherwise
 */
export const checkTextOverflow = (element: HTMLElement, maxHeight: number): boolean => {
  if (!element || !element.parentElement) {
    return false;
  }

  try {
    // Create a temporary element without line clamp to measure actual content height
    const tempElement = element.cloneNode(true) as HTMLElement;

    // Copy computed styles to ensure accurate measurement
    const computedStyle = window.getComputedStyle(element);
    // const parentStyle = window.getComputedStyle(element.parentElement);

    // Apply all relevant styles to the temp element
    tempElement.style.cssText = element.style.cssText;
    tempElement.style.fontSize = computedStyle.fontSize;
    tempElement.style.fontFamily = computedStyle.fontFamily;
    tempElement.style.lineHeight = computedStyle.lineHeight;
    tempElement.style.width = computedStyle.width;
    tempElement.style.padding = computedStyle.padding;
    tempElement.style.margin = computedStyle.margin;
    tempElement.style.border = computedStyle.border;
    tempElement.style.boxSizing = computedStyle.boxSizing;

    // Remove line clamp and height constraints
    tempElement.style.display = 'block';
    tempElement.style.webkitLineClamp = 'none';
    tempElement.style.webkitBoxOrient = 'horizontal';
    tempElement.style.overflow = 'visible';
    tempElement.style.height = 'auto';
    tempElement.style.maxHeight = 'none';
    tempElement.style.position = 'absolute';
    tempElement.style.visibility = 'hidden';
    tempElement.style.pointerEvents = 'none';
    tempElement.style.zIndex = '-1';
    tempElement.style.top = '-9999px';
    tempElement.style.left = '-9999px';

    // Add to DOM temporarily (using parent to maintain context)
    element.parentElement.appendChild(tempElement);

    // Force layout calculation
    tempElement.offsetHeight;

    // Measure the actual content height
    const actualHeight = tempElement.scrollHeight;

    // Clean up
    element.parentElement.removeChild(tempElement);

    return actualHeight > maxHeight;
  } catch (error) {
    console.error('Error in checkTextOverflow:', error);
    return false;
  }
};

/**
 * Debounced overflow detection with retry mechanism
 * @param element - The HTML element to check
 * @param maxHeight - Maximum height in pixels
 * @param callback - Callback function to call with overflow result
 * @param maxAttempts - Maximum number of retry attempts
 */
export const debouncedOverflowCheck = (
  element: HTMLElement,
  maxHeight: number,
  callback: (isOverflowing: boolean) => void,
  maxAttempts: number = 5
): (() => void) => {
  let attempt = 0;
  let timeoutId: NodeJS.Timeout;

  const performCheck = () => {
    if (!element || attempt >= maxAttempts) {
      callback(false);
      return;
    }

    const isOverflowing = checkTextOverflow(element, maxHeight);

    // If this is the first few attempts and we get no overflow,
    // it might be because content hasn't fully loaded yet
    if (!isOverflowing && attempt < 3) {
      attempt++;
      const delay = Math.min(100 * Math.pow(2, attempt - 1), 500); // Exponential backoff: 100ms, 200ms, 400ms
      timeoutId = setTimeout(performCheck, delay);
      return;
    }

    callback(isOverflowing);
  };

  performCheck();

  // Return cleanup function
  return () => {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
  };
};

/**
 * Get the number of lines that fit within a given height
 * @param element - The HTML element to base calculations on
 * @param height - Available height in pixels
 * @returns Number of lines that fit
 */
export const getLinesThatFit = (element: HTMLElement, height: number): number => {
  const lineHeight = calculateLineHeight(element);
  return Math.floor(height / lineHeight);
};

/**
 * Calculate card height based on content and state
 * @param hasImage - Whether the card has an image
 * @param minTextHeight - Minimum height needed for text content
 * @param isExpanded - Whether the card is expanded
 * @param isMobile - Whether the current view is mobile (optional)
 * @returns The calculated card height in pixels or 'auto'
 */
export const calculateCardHeight = (
  hasImage: boolean, 
  minTextHeight: number, 
  isExpanded: boolean,
  isMobile: boolean = false
): string | number => {
  if (isExpanded) {
    return 'auto';
  }
  
  // Always ensure 4 lines of text are visible, regardless of images
  const textAreaHeight = minTextHeight;
  const cardPadding = 48; // 24px top + 24px bottom padding
  
  if (hasImage) {
    // When images are enabled, add image height + text area + padding
    const imageHeight = isMobile ? 96 : 112; // Smaller image on mobile
    const imageMargin = 12; // Margin between image and text
    return imageHeight + imageMargin + textAreaHeight + cardPadding;
  }
  
  // Default: 4 lines of text + padding
  return textAreaHeight + cardPadding;
};

/**
 * Check if the current viewport is mobile
 * @returns True if the viewport width is less than 768px
 */
export const isMobileView = (): boolean => {
  return window.innerWidth < 768;
};
