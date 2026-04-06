// Property-based tests for photo selection strategies
const fc = require('fast-check');

// Mock photoManager for testing
const mockPhotoManager = {
  photos: [],
  async getPhotos() {
    return this.photos;
  },
  setPhotos(photos) {
    this.photos = photos;
  }
};

// Mock global photoManager
global.photoManager = mockPhotoManager;

// Import functions to test
const { assignPhotosToAccounts, selectRandomPhotos } = require('./tasks.js');

describe('Photo Selection Strategy Property Tests', () => {
  
  /**
   * Property 16: Specific Photo Assignment Preservation
   * Validates: Requirements 4.2
   * 
   * For any specific photo assignment strategy, each account SHALL receive 
   * exactly the photos assigned to it in the configuration.
   */
  test('Property 16: Specific photo assignment preserves exact photo IDs', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          accountCount: fc.integer({ min: 1, max: 20 }),
          photoCount: fc.integer({ min: 1, max: 10 })
        }),
        async (spec) => {
          // Generate accounts
          const accounts = Array.from({ length: spec.accountCount }, (_, i) => ({
            id: `account_${i}`,
            email: `test${i}@example.com`
          }));
          
          // Generate photo IDs
          const photoIds = Array.from({ length: spec.photoCount }, (_, i) => `photo_${i}`);
          
          // Create photo data
          const photoData = { photoIds };
          
          // Assign photos using specific strategy
          const assignments = await assignPhotosToAccounts('specific', accounts, photoData);
          
          // Verify each account receives exactly the specified photos
          accounts.forEach(account => {
            const assignedPhotos = assignments.get(account.id);
            expect(assignedPhotos).toEqual(photoIds);
          });
        }
      ),
      { numRuns: 100 }
    );
  });
  
  /**
   * Property 17: Random Selection Count Bounds
   * Validates: Requirements 4.3, 4.6, 4.7
   * 
   * For any random selection strategy with requested count C and Photo_Pool size P, 
   * each account SHALL receive min(C, P) photos.
   */
  test('Property 17: Random selection respects count bounds', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          accountCount: fc.integer({ min: 1, max: 20 }),
          poolSize: fc.integer({ min: 1, max: 15 }),
          requestedCount: fc.integer({ min: 1, max: 10 })
        }),
        async (spec) => {
          // Generate accounts
          const accounts = Array.from({ length: spec.accountCount }, (_, i) => ({
            id: `account_${i}`,
            email: `test${i}@example.com`
          }));
          
          // Generate photo pool
          const photos = Array.from({ length: spec.poolSize }, (_, i) => ({
            id: `photo_${i}`,
            filename: `photo${i}.jpg`,
            size: 1024
          }));
          
          // Set mock photo pool
          mockPhotoManager.setPhotos(photos);
          
          // Create photo data
          const photoData = { randomPhotoCount: spec.requestedCount };
          
          // Assign photos using random strategy
          const assignments = await assignPhotosToAccounts('random', accounts, photoData);
          
          // Calculate expected count
          const expectedCount = Math.min(spec.requestedCount, spec.poolSize);
          
          // Verify each account receives exactly min(C, P) photos
          accounts.forEach(account => {
            const assignedPhotos = assignments.get(account.id);
            expect(assignedPhotos.length).toBe(expectedCount);
            
            // Verify all assigned photos are from the pool
            assignedPhotos.forEach(photoId => {
              expect(photos.some(p => p.id === photoId)).toBe(true);
            });
            
            // Verify no duplicate photos
            const uniquePhotos = new Set(assignedPhotos);
            expect(uniquePhotos.size).toBe(assignedPhotos.length);
          });
        }
      ),
      { numRuns: 100 }
    );
  });
  
  /**
   * Property 18: All Photos Assignment
   * Validates: Requirements 4.4
   * 
   * For any "all photos" strategy with Photo_Pool containing P photos, 
   * each account SHALL receive all P photos.
   */
  test('Property 18: All photos strategy assigns all photos to each account', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          accountCount: fc.integer({ min: 1, max: 20 }),
          poolSize: fc.integer({ min: 1, max: 10 })
        }),
        async (spec) => {
          // Generate accounts
          const accounts = Array.from({ length: spec.accountCount }, (_, i) => ({
            id: `account_${i}`,
            email: `test${i}@example.com`
          }));
          
          // Generate photo pool
          const photos = Array.from({ length: spec.poolSize }, (_, i) => ({
            id: `photo_${i}`,
            filename: `photo${i}.jpg`,
            size: 1024
          }));
          
          // Set mock photo pool
          mockPhotoManager.setPhotos(photos);
          
          // Create photo data
          const photoData = {};
          
          // Assign photos using all strategy
          const assignments = await assignPhotosToAccounts('all', accounts, photoData);
          
          // Get all photo IDs
          const allPhotoIds = photos.map(p => p.id);
          
          // Verify each account receives all photos
          accounts.forEach(account => {
            const assignedPhotos = assignments.get(account.id);
            expect(assignedPhotos.length).toBe(spec.poolSize);
            expect(assignedPhotos).toEqual(allPhotoIds);
          });
        }
      ),
      { numRuns: 100 }
    );
  });
  
  /**
   * Additional property: Random selection produces unique photos per account
   * Validates that random selection doesn't assign duplicate photos to the same account
   */
  test('Random selection produces unique photos per account', () => {
    fc.assert(
      fc.property(
        fc.record({
          poolSize: fc.integer({ min: 5, max: 20 }),
          selectCount: fc.integer({ min: 1, max: 10 })
        }),
        (spec) => {
          // Generate photo pool
          const photos = Array.from({ length: spec.poolSize }, (_, i) => ({
            id: `photo_${i}`,
            filename: `photo${i}.jpg`
          }));
          
          // Select random photos
          const selected = selectRandomPhotos(photos, spec.selectCount);
          
          // Verify count
          const expectedCount = Math.min(spec.selectCount, spec.poolSize);
          expect(selected.length).toBe(expectedCount);
          
          // Verify uniqueness
          const uniqueIds = new Set(selected.map(p => p.id));
          expect(uniqueIds.size).toBe(selected.length);
          
          // Verify all selected photos are from the pool
          selected.forEach(photo => {
            expect(photos.some(p => p.id === photo.id)).toBe(true);
          });
        }
      ),
      { numRuns: 100 }
    );
  });
  
  /**
   * Additional property: Random selection handles edge cases
   * Validates behavior when requesting more photos than available
   */
  test('Random selection handles requesting more photos than available', () => {
    fc.assert(
      fc.property(
        fc.record({
          poolSize: fc.integer({ min: 1, max: 5 }),
          selectCount: fc.integer({ min: 6, max: 20 })
        }),
        (spec) => {
          // Generate photo pool
          const photos = Array.from({ length: spec.poolSize }, (_, i) => ({
            id: `photo_${i}`,
            filename: `photo${i}.jpg`
          }));
          
          // Select random photos (requesting more than available)
          const selected = selectRandomPhotos(photos, spec.selectCount);
          
          // Should return all available photos
          expect(selected.length).toBe(spec.poolSize);
          
          // Verify all photos from pool are selected
          const selectedIds = new Set(selected.map(p => p.id));
          photos.forEach(photo => {
            expect(selectedIds.has(photo.id)).toBe(true);
          });
        }
      ),
      { numRuns: 100 }
    );
  });
  
  /**
   * Additional property: Empty pool handling
   * Validates behavior when photo pool is empty
   */
  test('Photo selection handles empty pool gracefully', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          accountCount: fc.integer({ min: 1, max: 10 }),
          strategy: fc.constantFrom('random', 'all'),
          requestedCount: fc.integer({ min: 1, max: 10 })
        }),
        async (spec) => {
          // Generate accounts
          const accounts = Array.from({ length: spec.accountCount }, (_, i) => ({
            id: `account_${i}`,
            email: `test${i}@example.com`
          }));
          
          // Set empty photo pool
          mockPhotoManager.setPhotos([]);
          
          // Create photo data
          const photoData = spec.strategy === 'random' 
            ? { randomPhotoCount: spec.requestedCount }
            : {};
          
          // Assign photos
          const assignments = await assignPhotosToAccounts(spec.strategy, accounts, photoData);
          
          // Verify each account receives empty array
          accounts.forEach(account => {
            const assignedPhotos = assignments.get(account.id);
            expect(assignedPhotos).toEqual([]);
          });
        }
      ),
      { numRuns: 100 }
    );
  });
});
