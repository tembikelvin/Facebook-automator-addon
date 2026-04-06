// Unit tests for PhotoManager

describe('PhotoManager', () => {
  let manager;

  beforeEach(async () => {
    manager = new PhotoManager();
    await manager.initialize();
  });

  afterEach(async () => {
    // Clean up - clear the photo pool after each test
    if (manager && manager.db) {
      try {
        await manager.clearPool();
      } catch (error) {
        // Ignore cleanup errors
        console.warn('Cleanup error:', error.message);
      }
    }
  });

  describe('initialize', () => {
    test('should initialize IndexedDB successfully', async () => {
      const newManager = new PhotoManager();
      await expect(newManager.initialize()).resolves.not.toThrow();
      expect(newManager.db).toBeDefined();
    });

    test('should create photos object store', async () => {
      expect(manager.db.objectStoreNames.contains('photos')).toBe(true);
    });

    test('should create photoMetadata object store', async () => {
      expect(manager.db.objectStoreNames.contains('photoMetadata')).toBe(true);
    });
  });

  describe('validatePhoto', () => {
    test('should accept valid JPEG photo under 10MB', () => {
      const file = new File(['x'.repeat(1024)], 'test.jpg', { type: 'image/jpeg' });
      const result = manager.validatePhoto(file);
      expect(result.valid).toBe(true);
    });

    test('should accept valid PNG photo', () => {
      const file = new File(['x'.repeat(1024)], 'test.png', { type: 'image/png' });
      const result = manager.validatePhoto(file);
      expect(result.valid).toBe(true);
    });

    test('should accept valid GIF photo', () => {
      const file = new File(['x'.repeat(1024)], 'test.gif', { type: 'image/gif' });
      const result = manager.validatePhoto(file);
      expect(result.valid).toBe(true);
    });

    test('should accept valid WebP photo', () => {
      const file = new File(['x'.repeat(1024)], 'test.webp', { type: 'image/webp' });
      const result = manager.validatePhoto(file);
      expect(result.valid).toBe(true);
    });

    test('should reject photo with invalid format', () => {
      const file = new File(['content'], 'test.txt', { type: 'text/plain' });
      const result = manager.validatePhoto(file);
      expect(result.valid).toBe(false);
      expect(result.error).toContain('Invalid format');
    });

    test('should reject photo exceeding 10MB', () => {
      const largeContent = 'x'.repeat(11 * 1024 * 1024); // 11MB
      const file = new File([largeContent], 'large.jpg', { type: 'image/jpeg' });
      const result = manager.validatePhoto(file);
      expect(result.valid).toBe(false);
      expect(result.error).toContain('too large');
    });

    test('should include filename in error message for oversized photo', () => {
      const largeContent = 'x'.repeat(11 * 1024 * 1024);
      const file = new File([largeContent], 'vacation.jpg', { type: 'image/jpeg' });
      const result = manager.validatePhoto(file);
      expect(result.error).toContain('vacation.jpg');
    });
  });

  describe('getPhotos', () => {
    test('should return empty array when no photos stored', async () => {
      const photos = await manager.getPhotos();
      expect(photos).toEqual([]);
    });

    test('should throw error if database not initialized', async () => {
      const uninitializedManager = new PhotoManager();
      await expect(uninitializedManager.getPhotos()).rejects.toThrow('Database not initialized');
    });
  });

  describe('clearPool', () => {
    test('should clear all photos from pool', async () => {
      // This test verifies the clearPool method works
      await manager.clearPool();
      const photos = await manager.getPhotos();
      expect(photos).toEqual([]);
    });

    test('should throw error if database not initialized', async () => {
      const uninitializedManager = new PhotoManager();
      await expect(uninitializedManager.clearPool()).rejects.toThrow('Database not initialized');
    });
  });

  describe('getStorageSize', () => {
    test('should return 0 for empty photo pool', async () => {
      const size = await manager.getStorageSize();
      expect(size).toBe(0);
    });
  });

  describe('getPhotosByIds', () => {
    test('should return empty array for non-existent IDs', async () => {
      const photos = await manager.getPhotosByIds(['nonexistent1', 'nonexistent2']);
      expect(photos).toEqual([]);
    });

    test('should throw error if database not initialized', async () => {
      const uninitializedManager = new PhotoManager();
      await expect(uninitializedManager.getPhotosByIds(['id1'])).rejects.toThrow('Database not initialized');
    });
  });

  describe('deletePhotos', () => {
    test('should not throw error when deleting non-existent photos', async () => {
      await expect(manager.deletePhotos(['nonexistent'])).resolves.not.toThrow();
    });

    test('should throw error if database not initialized', async () => {
      const uninitializedManager = new PhotoManager();
      await expect(uninitializedManager.deletePhotos(['id1'])).rejects.toThrow('Database not initialized');
    });
  });

  describe('getMetadata', () => {
    test('should return default metadata when no photos exist', async () => {
      const metadata = await manager.getMetadata();
      expect(metadata.totalSize).toBe(0);
      expect(metadata.photoCount).toBe(0);
    });

    test('should throw error if database not initialized', async () => {
      const uninitializedManager = new PhotoManager();
      await expect(uninitializedManager.getMetadata()).rejects.toThrow('Database not initialized');
    });
  });

  describe('error handling', () => {
    test('should handle database errors gracefully', async () => {
      // Close the database to simulate error
      manager.db.close();
      
      // Attempting operations should fail gracefully
      await expect(manager.getPhotos()).rejects.toThrow();
    });
  });
});

  describe('photo delegation', () => {
    test('should initialize photos with empty delegatedAccounts array', async () => {
      const file = new File(['test'], 'test.jpg', { type: 'image/jpeg' });
      const result = await manager.uploadPhotos([file]);
      
      expect(result.successful).toBe(1);
      const photos = await manager.getPhotos();
      expect(photos[0].delegatedAccounts).toEqual([]);
    });

    test('should update photo delegation to specific accounts', async () => {
      const file = new File(['test'], 'test.jpg', { type: 'image/jpeg' });
      const result = await manager.uploadPhotos([file]);
      const photoId = result.photoIds[0];
      
      const accountIds = ['account1', 'account2', 'account3'];
      await manager.updatePhotoDelegation(photoId, accountIds);
      
      const photos = await manager.getPhotos();
      expect(photos[0].delegatedAccounts).toEqual(accountIds);
    });

    test('should update photo delegation to all accounts (empty array)', async () => {
      const file = new File(['test'], 'test.jpg', { type: 'image/jpeg' });
      const result = await manager.uploadPhotos([file]);
      const photoId = result.photoIds[0];
      
      // First delegate to specific accounts
      await manager.updatePhotoDelegation(photoId, ['account1', 'account2']);
      
      // Then change to all accounts
      await manager.updatePhotoDelegation(photoId, []);
      
      const photos = await manager.getPhotos();
      expect(photos[0].delegatedAccounts).toEqual([]);
    });

    test('should throw error when updating delegation for non-existent photo', async () => {
      await expect(
        manager.updatePhotoDelegation('non-existent-id', ['account1'])
      ).rejects.toThrow('Photo not found');
    });

    test('should get photos for specific account', async () => {
      // Upload 3 photos
      const files = [
        new File(['test1'], 'test1.jpg', { type: 'image/jpeg' }),
        new File(['test2'], 'test2.jpg', { type: 'image/jpeg' }),
        new File(['test3'], 'test3.jpg', { type: 'image/jpeg' })
      ];
      const result = await manager.uploadPhotos(files);
      
      // Delegate photo 1 to account1 and account2
      await manager.updatePhotoDelegation(result.photoIds[0], ['account1', 'account2']);
      
      // Delegate photo 2 to account2 only
      await manager.updatePhotoDelegation(result.photoIds[1], ['account2']);
      
      // Photo 3 remains delegated to all accounts (empty array)
      
      // Get photos for account1
      const account1Photos = await manager.getPhotosForAccount('account1');
      expect(account1Photos.length).toBe(2); // photo1 and photo3
      expect(account1Photos.map(p => p.id)).toContain(result.photoIds[0]);
      expect(account1Photos.map(p => p.id)).toContain(result.photoIds[2]);
      
      // Get photos for account2
      const account2Photos = await manager.getPhotosForAccount('account2');
      expect(account2Photos.length).toBe(3); // all photos
      
      // Get photos for account3 (not delegated to any specific photo)
      const account3Photos = await manager.getPhotosForAccount('account3');
      expect(account3Photos.length).toBe(1); // only photo3 (all accounts)
      expect(account3Photos[0].id).toBe(result.photoIds[2]);
    });

    test('should return all photos when account has no specific delegations', async () => {
      const files = [
        new File(['test1'], 'test1.jpg', { type: 'image/jpeg' }),
        new File(['test2'], 'test2.jpg', { type: 'image/jpeg' })
      ];
      await manager.uploadPhotos(files);
      
      // All photos delegated to all accounts by default
      const accountPhotos = await manager.getPhotosForAccount('any-account');
      expect(accountPhotos.length).toBe(2);
    });
  });
