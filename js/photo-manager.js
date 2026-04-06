// Photo Manager - IndexedDB infrastructure for photo storage

class PhotoManager {
  constructor() {
    this.dbName = 'FacebookAutomationDB';
    this.dbVersion = 1;
    this.db = null;
  }

  /**
   * Initialize IndexedDB for photo storage
   * @returns {Promise<void>}
   */
  async initialize() {
    // If already initialized, return
    if (this.db) {
      console.log('PhotoManager already initialized');
      return Promise.resolve();
    }
    
    console.log('Opening IndexedDB:', this.dbName, 'version:', this.dbVersion);
    
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.dbVersion);

      request.onerror = () => {
        console.error('IndexedDB open error:', request.error);
        reject(new Error(`Failed to open IndexedDB: ${request.error}`));
      };

      request.onsuccess = () => {
        this.db = request.result;
        console.log('IndexedDB opened successfully');
        console.log('Object stores:', Array.from(this.db.objectStoreNames));
        resolve();
      };

      request.onupgradeneeded = (event) => {
        console.log('IndexedDB upgrade needed, creating object stores...');
        const db = event.target.result;
        
        // Create photos object store if it doesn't exist
        if (!db.objectStoreNames.contains('photos')) {
          console.log('Creating photos object store');
          const photosStore = db.createObjectStore('photos', { keyPath: 'id' });
          photosStore.createIndex('uploadedAt', 'uploadedAt', { unique: false });
          photosStore.createIndex('filename', 'filename', { unique: false });
        }

        // Create photoMetadata object store if it doesn't exist
        if (!db.objectStoreNames.contains('photoMetadata')) {
          console.log('Creating photoMetadata object store');
          db.createObjectStore('photoMetadata', { keyPath: 'key' });
        }
        
        console.log('Object stores created successfully');
      };
    });
  }

  /**
   * Upload and store photos
   * @param {FileList} files - Files from input element
   * @returns {Promise<UploadResult>} - Success/failure counts and IDs
   */
  async uploadPhotos(files) {
    const result = {
      successful: 0,
      failed: 0,
      photoIds: [],
      errors: []
    };

    for (const file of files) {
      try {
        // Validate photo
        const validation = this.validatePhoto(file);
        if (!validation.valid) {
          result.failed++;
          result.errors.push({ filename: file.name, error: validation.error });
          continue;
        }

        // Compress photo
        const compressedBlob = await this.compressPhoto(file);
        
        // Convert to base64
        const base64Data = await this._blobToBase64(compressedBlob);
        
        // Generate thumbnail
        const thumbnail = await this._generateThumbnail(file);

        // Create photo object
        const photo = {
          id: `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          filename: file.name,
          data: base64Data,
          mimeType: file.type,
          size: compressedBlob.size,
          uploadedAt: Date.now(),
          thumbnail: thumbnail,
          delegatedAccounts: [] // Array of account IDs this photo is delegated to (empty = all accounts)
        };

        // Store in IndexedDB
        await this._storePhoto(photo);
        
        result.successful++;
        result.photoIds.push(photo.id);
      } catch (error) {
        result.failed++;
        result.errors.push({ filename: file.name, error: error.message });
      }
    }

    // Update metadata
    await this._updateMetadata();

    return result;
  }

  /**
   * Get all photos in the pool
   * @returns {Promise<Photo[]>} - Array of photo objects
   */
  async getPhotos() {
    if (!this.db) {
      throw new Error('Database not initialized');
    }

    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(['photos'], 'readonly');
      const store = transaction.objectStore('photos');
      const request = store.getAll();

      request.onsuccess = () => {
        resolve(request.result || []);
      };

      request.onerror = () => {
        reject(new Error(`Failed to get photos: ${request.error}`));
      };
    });
  }

  /**
   * Get specific photos by IDs
   * @param {string[]} photoIds - Array of photo IDs
   * @returns {Promise<Photo[]>} - Array of photo objects
   */
  async getPhotosByIds(photoIds) {
    if (!this.db) {
      throw new Error('Database not initialized');
    }

    const photos = [];
    
    for (const id of photoIds) {
      try {
        const photo = await this._getPhotoById(id);
        if (photo) {
          photos.push(photo);
        }
      } catch (error) {
        console.error(`Failed to get photo ${id}:`, error);
      }
    }

    return photos;
  }

  /**
   * Delete photos from pool
   * @param {string[]} photoIds - Array of photo IDs to delete
   * @returns {Promise<void>}
   */
  async deletePhotos(photoIds) {
    if (!this.db) {
      throw new Error('Database not initialized');
    }

    const transaction = this.db.transaction(['photos'], 'readwrite');
    const store = transaction.objectStore('photos');

    for (const id of photoIds) {
      store.delete(id);
    }

    return new Promise((resolve, reject) => {
      transaction.oncomplete = async () => {
        await this._updateMetadata();
        resolve();
      };

      transaction.onerror = () => {
        reject(new Error(`Failed to delete photos: ${transaction.error}`));
      };
    });
  }

  /**
   * Clear entire photo pool
   * @returns {Promise<void>}
   */
  async clearPool() {
    if (!this.db) {
      throw new Error('Database not initialized');
    }

    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(['photos'], 'readwrite');
      const store = transaction.objectStore('photos');
      const request = store.clear();

      transaction.oncomplete = async () => {
        await this._updateMetadata();
        resolve();
      };

      transaction.onerror = () => {
        reject(new Error(`Failed to clear photo pool: ${transaction.error}`));
      };
    });
  }

  /**
   * Get current storage size
   * @returns {Promise<number>} - Size in bytes
   */
  async getStorageSize() {
    const photos = await this.getPhotos();
    return photos.reduce((total, photo) => total + photo.size, 0);
  }

  /**
   * Validate photo file
   * @param {File} file - File to validate
   * @returns {ValidationResult} - Valid flag and error message
   */
  validatePhoto(file) {
    const validFormats = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    const maxSize = 10 * 1024 * 1024; // 10MB

    if (!validFormats.includes(file.type)) {
      return {
        valid: false,
        error: `Invalid format: ${file.name}. Supported: JPEG, PNG, GIF, WebP`
      };
    }

    if (file.size > maxSize) {
      return {
        valid: false,
        error: `File too large: ${file.name} (${(file.size / 1024 / 1024).toFixed(2)}MB). Max: 10MB`
      };
    }

    return { valid: true };
  }

  /**
   * Compress photo before storage
   * @param {File} file - Original file
   * @returns {Promise<Blob>} - Compressed blob
   */
  async compressPhoto(file, maxWidth = 1920, quality = 0.85) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      
      reader.onload = (e) => {
        const img = new Image();
        
        img.onload = () => {
          // Calculate new dimensions
          let width = img.width;
          let height = img.height;

          if (width > maxWidth) {
            height = (height * maxWidth) / width;
            width = maxWidth;
          }

          // Create canvas and compress
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);

          canvas.toBlob((blob) => {
            if (blob) {
              resolve(blob);
            } else {
              reject(new Error('Failed to compress image'));
            }
          }, file.type, quality);
        };

        img.onerror = () => {
          reject(new Error('Failed to load image'));
        };

        img.src = e.target.result;
      };

      reader.onerror = () => {
        reject(new Error('Failed to read file'));
      };

      reader.readAsDataURL(file);
    });
  }

  // Private helper methods

  /**
   * Store photo in IndexedDB
   * @private
   */
  async _storePhoto(photo) {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(['photos'], 'readwrite');
      const store = transaction.objectStore('photos');
      const request = store.add(photo);

      request.onsuccess = () => {
        resolve();
      };

      request.onerror = () => {
        reject(new Error(`Failed to store photo: ${request.error}`));
      };
    });
  }

  /**
   * Get photo by ID
   * @private
   */
  async _getPhotoById(id) {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(['photos'], 'readonly');
      const store = transaction.objectStore('photos');
      const request = store.get(id);

      request.onsuccess = () => {
        resolve(request.result);
      };

      request.onerror = () => {
        reject(new Error(`Failed to get photo: ${request.error}`));
      };
    });
  }

  /**
   * Convert blob to base64
   * @private
   */
  async _blobToBase64(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      
      reader.onloadend = () => {
        // Remove data URL prefix (e.g., "data:image/jpeg;base64,")
        const base64 = reader.result.split(',')[1];
        resolve(base64);
      };

      reader.onerror = () => {
        reject(new Error('Failed to convert blob to base64'));
      };

      reader.readAsDataURL(blob);
    });
  }

  /**
   * Generate thumbnail for photo
   * @private
   */
  async _generateThumbnail(file, size = 200) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      
      reader.onload = (e) => {
        const img = new Image();
        
        img.onload = () => {
          // Calculate thumbnail dimensions (square crop)
          const dimension = Math.min(img.width, img.height);
          const offsetX = (img.width - dimension) / 2;
          const offsetY = (img.height - dimension) / 2;

          // Create canvas for thumbnail
          const canvas = document.createElement('canvas');
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext('2d');
          
          // Draw cropped and scaled image
          ctx.drawImage(
            img,
            offsetX, offsetY, dimension, dimension,
            0, 0, size, size
          );

          // Convert to base64
          const thumbnail = canvas.toDataURL(file.type, 0.7).split(',')[1];
          resolve(thumbnail);
        };

        img.onerror = () => {
          reject(new Error('Failed to load image for thumbnail'));
        };

        img.src = e.target.result;
      };

      reader.onerror = () => {
        reject(new Error('Failed to read file for thumbnail'));
      };

      reader.readAsDataURL(file);
    });
  }

  /**
   * Update photo metadata
   * @private
   */
  async _updateMetadata() {
    const photos = await this.getPhotos();
    const totalSize = photos.reduce((sum, photo) => sum + photo.size, 0);

    const metadata = {
      key: 'photoPoolMetadata',
      totalSize: totalSize,
      photoCount: photos.length,
      lastUpdated: Date.now()
    };

    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(['photoMetadata'], 'readwrite');
      const store = transaction.objectStore('photoMetadata');
      const request = store.put(metadata);

      request.onsuccess = () => {
        resolve();
      };

      request.onerror = () => {
        reject(new Error(`Failed to update metadata: ${request.error}`));
      };
    });
  }

  /**
   * Get photo metadata
   * @returns {Promise<Object>} - Metadata object
   */
  async getMetadata() {
    if (!this.db) {
      throw new Error('Database not initialized');
    }

    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(['photoMetadata'], 'readonly');
      const store = transaction.objectStore('photoMetadata');
      const request = store.get('photoPoolMetadata');

      request.onsuccess = () => {
        resolve(request.result || { totalSize: 0, photoCount: 0, lastUpdated: null });
      };

      request.onerror = () => {
        reject(new Error(`Failed to get metadata: ${request.error}`));
      };
    });
  }

  /**
   * Update photo delegation to accounts
   * @param {string} photoId - Photo ID
   * @param {string[]} accountIds - Array of account IDs (empty array = all accounts)
   * @returns {Promise<void>}
   */
  async updatePhotoDelegation(photoId, accountIds) {
    if (!this.db) {
      throw new Error('Database not initialized');
    }

    const photo = await this._getPhotoById(photoId);
    if (!photo) {
      throw new Error(`Photo not found: ${photoId}`);
    }

    photo.delegatedAccounts = accountIds || [];

    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(['photos'], 'readwrite');
      const store = transaction.objectStore('photos');
      const request = store.put(photo);

      request.onsuccess = () => {
        resolve();
      };

      request.onerror = () => {
        reject(new Error(`Failed to update photo delegation: ${request.error}`));
      };
    });
  }

  /**
   * Get photos available for specific account
   * @param {string} accountId - Account ID
   * @returns {Promise<Photo[]>} - Array of photos available to this account
   */
  async getPhotosForAccount(accountId) {
    const allPhotos = await this.getPhotos();
    
    // Filter photos: include if delegatedAccounts is empty (all accounts) or contains this accountId
    return allPhotos.filter(photo => {
      if (!photo.delegatedAccounts || photo.delegatedAccounts.length === 0) {
        return true; // Available to all accounts
      }
      return photo.delegatedAccounts.includes(accountId);
    });
  }
}

// Create global instance
const photoManager = new PhotoManager();

// Export for Node.js/Jest testing
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { PhotoManager, photoManager };
  global.PhotoManager = PhotoManager;
  global.photoManager = photoManager;
}
