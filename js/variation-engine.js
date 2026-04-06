// Variation Engine - Post variation creation and assignment

class VariationEngine {
  /**
   * Create a new variation
   * @param {string} text - Post text content
   * @param {string[]} photoIds - Array of photo IDs
   * @returns {Variation} - Created variation object
   */
  createVariation(text, photoIds) {
    return {
      id: `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      text: text || '',
      photoIds: photoIds || [],
      createdAt: Date.now()
    };
  }

  /**
   * Assign variations to accounts
   * @param {Variation[]} variations - Array of variations
   * @param {Account[]} accounts - Array of accounts
   * @param {string} strategy - Assignment strategy ('cycle' | 'random')
   * @returns {Map<string, Variation>} - Map of accountId to variation
   */
  assignVariations(variations, accounts, strategy) {
    if (!variations || variations.length === 0) {
      throw new Error('No variations provided');
    }
    
    if (!accounts || accounts.length === 0) {
      throw new Error('No accounts provided');
    }

    const assignments = new Map();

    if (strategy === 'cycle') {
      // Cycle through variations in order
      accounts.forEach((account, index) => {
        const variationIndex = index % variations.length;
        assignments.set(account.id, variations[variationIndex]);
      });
    } else if (strategy === 'random') {
      // Randomly assign variations
      accounts.forEach(account => {
        const randomIndex = Math.floor(Math.random() * variations.length);
        assignments.set(account.id, variations[randomIndex]);
      });
    } else {
      throw new Error(`Unknown strategy: ${strategy}`);
    }

    return assignments;
  }

  /**
   * Get variation for specific account
   * @param {string} accountId - Account identifier
   * @param {Map<string, Variation>} assignments - Assignment map
   * @returns {Variation} - Assigned variation
   */
  getVariationForAccount(accountId, assignments) {
    return assignments.get(accountId);
  }

  /**
   * Generate preview data for variations
   * @param {Variation[]} variations - Array of variations
   * @param {number} limit - Number of previews to generate
   * @returns {Promise<VariationPreview[]>} - Array of preview objects
   */
  async generatePreviews(variations, limit) {
    const previews = [];
    const previewCount = Math.min(limit, variations.length);

    for (let i = 0; i < previewCount; i++) {
      const variation = variations[i];
      
      // Get thumbnails for first 3 photos
      const thumbnails = [];
      if (variation.photoIds && variation.photoIds.length > 0) {
        const thumbnailCount = Math.min(3, variation.photoIds.length);
        
        // If photoManager is available, get actual thumbnails
        if (typeof photoManager !== 'undefined' && photoManager.getPhotosByIds) {
          try {
            const photos = await photoManager.getPhotosByIds(
              variation.photoIds.slice(0, thumbnailCount)
            );
            thumbnails.push(...photos.map(p => p.thumbnail));
          } catch (error) {
            console.error('Failed to get photo thumbnails:', error);
          }
        }
      }

      previews.push({
        variationId: variation.id,
        text: variation.text,
        photoCount: variation.photoIds ? variation.photoIds.length : 0,
        thumbnails: thumbnails
      });
    }

    return previews;
  }
}

// Create global instance
const variationEngine = new VariationEngine();

// Export for Node.js/Jest testing
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { VariationEngine, variationEngine };
  global.VariationEngine = VariationEngine;
  global.variationEngine = variationEngine;
}
