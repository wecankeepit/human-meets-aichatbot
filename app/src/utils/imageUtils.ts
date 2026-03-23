/**
 * Simple image utility functions
 */

/**
 * Basic image URL validation and cleaning
 * @param url - The image URL to validate
 * @returns Cleaned URL or empty string if invalid
 */
export const cleanImageUrl = (url: string): string => {
  if (!url || typeof url !== 'string') return '';
  
  const cleanUrl = url.trim();
  
  // Basic URL validation
  try {
    new URL(cleanUrl);
    return cleanUrl;
  } catch {
    // If it's not a valid URL, it might be a relative path
    if (cleanUrl.startsWith('/') || cleanUrl.startsWith('./')) {
      return cleanUrl;
    }
    return '';
  }
};

/**
 * Simple thumbnail URL - just return the original URL
 * @param originalUrl - The original image URL
 * @returns The same URL
 */
export const getThumbnailUrl = (originalUrl: string): string => {
  return cleanImageUrl(originalUrl);
};

/**
 * Generate modal image URL based on image type and DEDUPID
 * @param dedupid - The DEDUPID of the card
 * @param imageType - The type of image format ('none' | 'color' | 'b&w' | boolean)
 * @param fallbackUrl - Optional fallback URL if image generation fails
 * @returns The generated URL or fallback
 */
export const getModalImageUrl = (dedupid: string, imageType: 'none' | 'color' | 'b&w' | boolean, fallbackUrl?: string): string => {
  if (imageType === 'color') {
    return `https://storage.googleapis.com/your-firebase-project-id.firebasestorage.app/images/DEDUPID-${dedupid}-image.png`;
  } else if (imageType === 'b&w') {
    return `https://storage.googleapis.com/your-firebase-project-id.firebasestorage.app/images/image_${dedupid}.png`;
  } else if (typeof imageType === 'string' && imageType !== 'none') {
    return `https://storage.googleapis.com/your-firebase-project-id.firebasestorage.app/images/DEDUPID-${dedupid}-image.png`;
  } else if (fallbackUrl) {
    return cleanImageUrl(fallbackUrl);
  }
  return '';
};

/**
 * Legacy function for backward compatibility - just return the original URL
 * @param originalUrl - The original image URL
 * @returns The same URL
 * @deprecated Use getModalImageUrl with DEDUPID and imageType instead
 */
export const getModalImageUrlLegacy = (originalUrl: string): string => {
  return cleanImageUrl(originalUrl);
};


