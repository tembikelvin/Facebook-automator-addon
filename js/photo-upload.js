// PhotoUploader - Content script component for uploading photos to Facebook

class PhotoUploader {
  constructor() {
    this.uploadTimeout = 30000; // 30 seconds
  }

  /**
   * Upload photos to Facebook post composer
   * @param {Photo[]} photos - Array of photo objects
   * @param {boolean} humanBehavior - Enable human-like delays
   * @returns {Promise<UploadStatus>} - Upload result
   */
  async uploadToPost(photos, humanBehavior = true) {
    const status = {
      success: false,
      uploadedCount: 0,
      failedCount: 0,
      errors: []
    };

    try {
      // Human-like delay before starting upload
      if (humanBehavior) {
        await this._randomDelay(2000, 5000);
      }

      // Locate photo upload input with fallback selectors
      const fileInput = await this._locatePhotoInput();
      
      if (!fileInput) {
        throw new Error('Photo upload input not found');
      }

      // Convert photos to File objects
      const files = photos.map(photo => 
        this.base64ToFile(photo.data, photo.filename, photo.mimeType)
      );

      // Create DataTransfer to set multiple files
      const dataTransfer = new DataTransfer();
      files.forEach(file => dataTransfer.items.add(file));

      // Set files on input
      fileInput.files = dataTransfer.files;
      fileInput.dispatchEvent(new Event('change', { bubbles: true }));

      // Delay between photos if human behavior enabled
      if (humanBehavior && photos.length > 1) {
        await this._randomDelay(500, 1500);
      }

      // Wait for upload completion
      await this.waitForUploadComplete(this.uploadTimeout);

      status.success = true;
      status.uploadedCount = photos.length;
    } catch (error) {
      status.success = false;
      status.failedCount = photos.length;
      status.errors.push(error.message);
    }

    return status;
  }

  /**
   * Upload profile picture
   * @param {Photo} photo - Photo object
   * @param {boolean} humanBehavior - Enable human-like delays
   * @returns {Promise<void>}
   */
  async uploadProfilePicture(photo, humanBehavior = true) {
    if (humanBehavior) {
      await this._randomDelay(2000, 5000);
    }

    // Navigate to profile if not already there
    if (!window.location.href.includes('/profile.php') && !window.location.href.includes('/me')) {
      window.location.href = 'https://www.facebook.com/me';
      await this._randomDelay(2000, 4000);
    }

    // Locate profile picture upload button
    const uploadButton = await this._locateWithFallback([
      '[aria-label*="Update profile picture"]',
      '[aria-label*="Edit profile picture"]',
      'a[href*="photo.php"][href*="profile"]',
      'div[role="button"][aria-label*="profile picture"]'
    ], 10000);

    if (!uploadButton) {
      throw new Error('Profile picture upload button not found');
    }

    if (humanBehavior) {
      await this._simulateMouseMove(uploadButton);
      await this._randomDelay(200, 500);
    }

    uploadButton.click();
    await this._randomDelay(1000, 2000);

    // Find file input in the modal
    const fileInput = await this._locateWithFallback([
      'input[type="file"][accept*="image"]',
      'input[type="file"]'
    ], 5000);

    if (!fileInput) {
      throw new Error('File input not found in profile picture modal');
    }

    // Convert photo to File object
    const file = this.base64ToFile(photo.data, photo.filename, photo.mimeType);
    
    const dataTransfer = new DataTransfer();
    dataTransfer.items.add(file);
    fileInput.files = dataTransfer.files;
    fileInput.dispatchEvent(new Event('change', { bubbles: true }));

    // Wait for upload and save
    await this.waitForUploadComplete(this.uploadTimeout);
  }

  /**
   * Upload cover photo
   * @param {Photo} photo - Photo object
   * @param {boolean} humanBehavior - Enable human-like delays
   * @returns {Promise<void>}
   */
  async uploadCoverPhoto(photo, humanBehavior = true) {
    if (humanBehavior) {
      await this._randomDelay(2000, 5000);
    }

    // Navigate to profile if not already there
    if (!window.location.href.includes('/profile.php') && !window.location.href.includes('/me')) {
      window.location.href = 'https://www.facebook.com/me';
      await this._randomDelay(2000, 4000);
    }

    // Locate cover photo upload button
    const uploadButton = await this._locateWithFallback([
      '[aria-label*="Update cover photo"]',
      '[aria-label*="Edit cover photo"]',
      'a[href*="photo.php"][href*="cover"]',
      'div[role="button"][aria-label*="cover photo"]'
    ], 10000);

    if (!uploadButton) {
      throw new Error('Cover photo upload button not found');
    }

    if (humanBehavior) {
      await this._simulateMouseMove(uploadButton);
      await this._randomDelay(200, 500);
    }

    uploadButton.click();
    await this._randomDelay(1000, 2000);

    // Find file input in the modal
    const fileInput = await this._locateWithFallback([
      'input[type="file"][accept*="image"]',
      'input[type="file"]'
    ], 5000);

    if (!fileInput) {
      throw new Error('File input not found in cover photo modal');
    }

    // Convert photo to File object
    const file = this.base64ToFile(photo.data, photo.filename, photo.mimeType);
    
    const dataTransfer = new DataTransfer();
    dataTransfer.items.add(file);
    fileInput.files = dataTransfer.files;
    fileInput.dispatchEvent(new Event('change', { bubbles: true }));

    // Wait for upload and save
    await this.waitForUploadComplete(this.uploadTimeout);
  }

  /**
   * Convert base64 to File object
   * @param {string} base64 - Base64 encoded data
   * @param {string} filename - File name
   * @param {string} mimeType - MIME type
   * @returns {File} - File object
   */
  base64ToFile(base64, filename, mimeType) {
    // Convert base64 to binary
    const binaryString = atob(base64);
    const bytes = new Uint8Array(binaryString.length);
    
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }

    // Create blob and then File
    const blob = new Blob([bytes], { type: mimeType });
    return new File([blob], filename, { type: mimeType });
  }

  /**
   * Wait for upload completion
   * @param {number} timeout - Timeout in milliseconds
   * @returns {Promise<void>}
   */
  async waitForUploadComplete(timeout = 30000) {
    const startTime = Date.now();
    
    return new Promise((resolve, reject) => {
      const checkUpload = () => {
        // Check for upload progress indicators
        const progressIndicators = document.querySelectorAll(
          '[role="progressbar"], .uploading, [aria-label*="Uploading"]'
        );

        // If no progress indicators found, upload is complete
        if (progressIndicators.length === 0) {
          resolve();
          return;
        }

        // Check for completion
        const allComplete = Array.from(progressIndicators).every(indicator => {
          const ariaValueNow = indicator.getAttribute('aria-valuenow');
          const ariaValueMax = indicator.getAttribute('aria-valuemax');
          return ariaValueNow === ariaValueMax || ariaValueNow === '100';
        });

        if (allComplete) {
          resolve();
          return;
        }

        // Check timeout
        if (Date.now() - startTime > timeout) {
          reject(new Error('Upload timeout'));
          return;
        }

        // Continue checking
        setTimeout(checkUpload, 500);
      };

      // Start checking after a short delay
      setTimeout(checkUpload, 1000);
    });
  }

  // Private helper methods

  /**
   * Locate photo upload input with fallback selectors
   * @private
   */
  async _locatePhotoInput() {
    const selectors = [
      'input[type="file"][accept*="image"]',
      '[aria-label="Photo/video"] input[type="file"]',
      '[data-testid="photo-upload-button"] input[type="file"]',
      'input[type="file"][multiple]'
    ];

    return await this._locateWithFallback(selectors, 10000);
  }

  /**
   * Locate element with fallback selectors
   * @private
   */
  async _locateWithFallback(selectors, timeout = 10000) {
    for (const selector of selectors) {
      try {
        const element = await this._waitForElement(selector, timeout / selectors.length);
        if (element) {
          return element;
        }
      } catch (e) {
        // Try next selector
        continue;
      }
    }
    return null;
  }

  /**
   * Wait for element to appear
   * @private
   */
  async _waitForElement(selector, timeout = 10000) {
    return new Promise((resolve, reject) => {
      const startTime = Date.now();

      const checkElement = () => {
        const element = document.querySelector(selector);
        if (element) {
          resolve(element);
        } else if (Date.now() - startTime > timeout) {
          reject(new Error(`Element ${selector} not found within ${timeout}ms`));
        } else {
          setTimeout(checkElement, 100);
        }
      };

      checkElement();
    });
  }

  /**
   * Random delay between min and max milliseconds
   * @private
   */
  async _randomDelay(min, max) {
    return new Promise(resolve => {
      const delay = Math.random() * (max - min) + min;
      setTimeout(resolve, delay);
    });
  }

  /**
   * Simulate mouse movement to element
   * @private
   */
  async _simulateMouseMove(element) {
    const rect = element.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;

    element.dispatchEvent(new MouseEvent('mouseover', {
      bubbles: true,
      clientX: x,
      clientY: y
    }));

    await this._randomDelay(100, 300);
  }
}

// Export for use in content scripts and tests
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { PhotoUploader };
}
