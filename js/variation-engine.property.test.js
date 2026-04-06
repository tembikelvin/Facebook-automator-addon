// Property-Based Tests for VariationEngine
// Feature: advanced-facebook-automation-features

const fc = require('fast-check');

// Load VariationEngine class
require('./variation-engine.js');

describe('VariationEngine Property-Based Tests', () => {
  let engine;

  beforeEach(() => {
    engine = new VariationEngine();
  });

  describe('Property 7: Variation Photo Acceptance', () => {
    /**
     * **Validates: Requirements 2.3**
     * 
     * Property: For any Post_Variation definition, the system SHALL accept 
     * any combination of text content (including empty string) and photo IDs 
     * (including empty array).
     * 
     * This test verifies that:
     * 1. Variations can be created with any text content
     * 2. Variations can be created with any photo ID array
     * 3. Empty text and empty photo arrays are valid
     */
    test('variations accept any combination of text and photo IDs', () => {
      // Feature: advanced-facebook-automation-features, Property 7: Variation Photo Acceptance
      
      fc.assert(
        fc.property(
          fc.record({
            text: fc.string({ maxLength: 500 }),
            photoIds: fc.array(fc.string(), { maxLength: 10 })
          }),
          (spec) => {
            const variation = engine.createVariation(spec.text, spec.photoIds);
            
            // Property verification: All combinations should be accepted
            expect(variation).toBeDefined();
            expect(variation.id).toBeDefined();
            expect(variation.text).toBe(spec.text);
            expect(variation.photoIds).toEqual(spec.photoIds);
            expect(variation.createdAt).toBeDefined();
            expect(typeof variation.createdAt).toBe('number');
          }
        ),
        { numRuns: 100 }
      );
    });

    test('variations accept empty text and empty photo arrays', () => {
      // Feature: advanced-facebook-automation-features, Property 7: Variation Photo Acceptance
      
      fc.assert(
        fc.property(
          fc.constantFrom(
            { text: '', photoIds: [] },
            { text: '', photoIds: ['photo1'] },
            { text: 'Some text', photoIds: [] },
            { text: 'Some text', photoIds: ['photo1', 'photo2'] }
          ),
          (spec) => {
            const variation = engine.createVariation(spec.text, spec.photoIds);
            
            // All combinations including empty should be valid
            expect(variation).toBeDefined();
            expect(variation.text).toBe(spec.text);
            expect(variation.photoIds).toEqual(spec.photoIds);
          }
        ),
        { numRuns: 100 }
      );
    });

    test('variations handle undefined text and photoIds gracefully', () => {
      // Feature: advanced-facebook-automation-features, Property 7: Variation Photo Acceptance
      
      fc.assert(
        fc.property(
          fc.constantFrom(
            { text: undefined, photoIds: undefined },
            { text: undefined, photoIds: [] },
            { text: '', photoIds: undefined },
            { text: 'text', photoIds: undefined }
          ),
          (spec) => {
            const variation = engine.createVariation(spec.text, spec.photoIds);
            
            // Should handle undefined by converting to defaults
            expect(variation).toBeDefined();
            expect(variation.text).toBe(spec.text || '');
            expect(variation.photoIds).toEqual(spec.photoIds || []);
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('Property 8: Variation Count Bounds', () => {
    /**
     * **Validates: Requirements 2.4**
     * 
     * Property: For any task configuration, the number of Post_Variations 
     * SHALL be between 1 and 50 inclusive.
     * 
     * This test verifies that:
     * 1. The system can handle 1 to 50 variations
     * 2. Variation arrays within bounds are processed correctly
     */
    test('system handles variation counts from 1 to 50', () => {
      // Feature: advanced-facebook-automation-features, Property 8: Variation Count Bounds
      
      fc.assert(
        fc.property(
          fc.integer({ min: 1, max: 50 }),
          (variationCount) => {
            // Create variations
            const variations = [];
            for (let i = 0; i < variationCount; i++) {
              variations.push(engine.createVariation(`Text ${i}`, []));
            }
            
            // Property verification: All variation counts 1-50 should be valid
            expect(variations.length).toBe(variationCount);
            expect(variations.length).toBeGreaterThanOrEqual(1);
            expect(variations.length).toBeLessThanOrEqual(50);
            
            // Each variation should be valid
            variations.forEach((v, index) => {
              expect(v.id).toBeDefined();
              expect(v.text).toBe(`Text ${index}`);
              expect(v.createdAt).toBeDefined();
            });
          }
        ),
        { numRuns: 100 }
      );
    });

    test('variations within bounds can be assigned to accounts', () => {
      // Feature: advanced-facebook-automation-features, Property 8: Variation Count Bounds
      
      fc.assert(
        fc.property(
          fc.record({
            variationCount: fc.integer({ min: 1, max: 50 }),
            accountCount: fc.integer({ min: 1, max: 100 })
          }),
          (spec) => {
            // Create variations
            const variations = Array.from({ length: spec.variationCount }, (_, i) =>
              engine.createVariation(`Variation ${i}`, [])
            );
            
            // Create accounts
            const accounts = Array.from({ length: spec.accountCount }, (_, i) => ({
              id: `account_${i}`
            }));
            
            // Assign variations
            const assignments = engine.assignVariations(variations, accounts, 'cycle');
            
            // Property verification: Assignment should work for all valid counts
            expect(assignments.size).toBe(spec.accountCount);
            
            // Each account should have a variation
            accounts.forEach(account => {
              expect(assignments.has(account.id)).toBe(true);
              expect(assignments.get(account.id)).toBeDefined();
            });
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('Property 9: Variation Assignment Completeness', () => {
    /**
     * **Validates: Requirements 2.5**
     * 
     * Property: For any set of accounts and variations, each account SHALL 
     * be assigned exactly one variation.
     * 
     * This test verifies that:
     * 1. Every account receives exactly one variation
     * 2. No account is left without a variation
     * 3. Assignment is complete for all accounts
     */
    test('every account receives exactly one variation', () => {
      // Feature: advanced-facebook-automation-features, Property 9: Variation Assignment Completeness
      
      fc.assert(
        fc.property(
          fc.record({
            variationCount: fc.integer({ min: 1, max: 20 }),
            accountCount: fc.integer({ min: 1, max: 50 }),
            strategy: fc.constantFrom('cycle', 'random')
          }),
          (spec) => {
            // Create variations
            const variations = Array.from({ length: spec.variationCount }, (_, i) =>
              engine.createVariation(`Text ${i}`, [`photo_${i}`])
            );
            
            // Create accounts
            const accounts = Array.from({ length: spec.accountCount }, (_, i) => ({
              id: `acc_${i}`,
              email: `user${i}@example.com`
            }));
            
            // Assign variations
            const assignments = engine.assignVariations(variations, accounts, spec.strategy);
            
            // Property verification: Each account must have exactly one variation
            expect(assignments.size).toBe(spec.accountCount);
            
            // Check each account has an assignment
            accounts.forEach(account => {
              expect(assignments.has(account.id)).toBe(true);
              const variation = assignments.get(account.id);
              expect(variation).toBeDefined();
              expect(variation.id).toBeDefined();
              expect(variation.text).toBeDefined();
              expect(variation.photoIds).toBeDefined();
            });
            
            // Verify all assigned variations are from the original set
            const variationIds = new Set(variations.map(v => v.id));
            assignments.forEach(variation => {
              expect(variationIds.has(variation.id)).toBe(true);
            });
          }
        ),
        { numRuns: 100 }
      );
    });

    test('assignment completeness holds for edge cases', () => {
      // Feature: advanced-facebook-automation-features, Property 9: Variation Assignment Completeness
      
      fc.assert(
        fc.property(
          fc.constantFrom(
            { variations: 1, accounts: 1 },
            { variations: 1, accounts: 100 },
            { variations: 50, accounts: 1 },
            { variations: 50, accounts: 100 },
            { variations: 5, accounts: 5 }
          ),
          (spec) => {
            const variations = Array.from({ length: spec.variations }, (_, i) =>
              engine.createVariation(`V${i}`, [])
            );
            
            const accounts = Array.from({ length: spec.accounts }, (_, i) => ({
              id: `a${i}`
            }));
            
            const assignments = engine.assignVariations(variations, accounts, 'cycle');
            
            // Every account must have exactly one variation
            expect(assignments.size).toBe(spec.accounts);
            accounts.forEach(account => {
              expect(assignments.has(account.id)).toBe(true);
            });
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('Property 10: Variation Cycling Algorithm', () => {
    /**
     * **Validates: Requirements 2.6**
     * 
     * Property: For any task execution with N variations and M accounts 
     * where M > N, the account at index i SHALL receive the variation at 
     * index (i mod N).
     * 
     * This test verifies that:
     * 1. Cycling follows modulo arithmetic
     * 2. Variations are distributed evenly
     * 3. The pattern repeats correctly
     */
    test('cycling follows modulo arithmetic for all account counts', () => {
      // Feature: advanced-facebook-automation-features, Property 10: Variation Cycling Algorithm
      
      fc.assert(
        fc.property(
          fc.record({
            variationCount: fc.integer({ min: 1, max: 20 }),
            accountCount: fc.integer({ min: 1, max: 100 })
          }),
          (spec) => {
            // Create variations with predictable IDs
            const variations = Array.from({ length: spec.variationCount }, (_, i) =>
              engine.createVariation(`Variation ${i}`, [])
            );
            
            // Create accounts
            const accounts = Array.from({ length: spec.accountCount }, (_, i) => ({
              id: `account_${i}`
            }));
            
            // Assign with cycle strategy
            const assignments = engine.assignVariations(variations, accounts, 'cycle');
            
            // Property verification: Account at index i gets variation at index (i mod N)
            accounts.forEach((account, index) => {
              const expectedVariationIndex = index % spec.variationCount;
              const expectedVariation = variations[expectedVariationIndex];
              const actualVariation = assignments.get(account.id);
              
              expect(actualVariation.id).toBe(expectedVariation.id);
              expect(actualVariation.text).toBe(expectedVariation.text);
              expect(actualVariation.photoIds).toEqual(expectedVariation.photoIds);
            });
          }
        ),
        { numRuns: 100 }
      );
    });

    test('cycling distributes variations evenly when M > N', () => {
      // Feature: advanced-facebook-automation-features, Property 10: Variation Cycling Algorithm
      
      fc.assert(
        fc.property(
          fc.record({
            variationCount: fc.integer({ min: 2, max: 10 }),
            multiplier: fc.integer({ min: 2, max: 10 })
          }),
          (spec) => {
            const accountCount = spec.variationCount * spec.multiplier;
            
            const variations = Array.from({ length: spec.variationCount }, (_, i) =>
              engine.createVariation(`V${i}`, [])
            );
            
            const accounts = Array.from({ length: accountCount }, (_, i) => ({
              id: `a${i}`
            }));
            
            const assignments = engine.assignVariations(variations, accounts, 'cycle');
            
            // Count how many times each variation is assigned
            const variationCounts = new Map();
            variations.forEach(v => variationCounts.set(v.id, 0));
            
            assignments.forEach(variation => {
              variationCounts.set(variation.id, variationCounts.get(variation.id) + 1);
            });
            
            // Property verification: Each variation should be assigned exactly 'multiplier' times
            variationCounts.forEach(count => {
              expect(count).toBe(spec.multiplier);
            });
          }
        ),
        { numRuns: 100 }
      );
    });

    test('cycling pattern repeats correctly', () => {
      // Feature: advanced-facebook-automation-features, Property 10: Variation Cycling Algorithm
      
      fc.assert(
        fc.property(
          fc.record({
            variationCount: fc.integer({ min: 1, max: 15 }),
            cycles: fc.integer({ min: 1, max: 5 })
          }),
          (spec) => {
            const accountCount = spec.variationCount * spec.cycles;
            
            const variations = Array.from({ length: spec.variationCount }, (_, i) =>
              engine.createVariation(`Var${i}`, [])
            );
            
            const accounts = Array.from({ length: accountCount }, (_, i) => ({
              id: `acc${i}`
            }));
            
            const assignments = engine.assignVariations(variations, accounts, 'cycle');
            
            // Property verification: Pattern should repeat every N accounts
            for (let cycle = 0; cycle < spec.cycles; cycle++) {
              for (let i = 0; i < spec.variationCount; i++) {
                const accountIndex = cycle * spec.variationCount + i;
                const account = accounts[accountIndex];
                const variation = assignments.get(account.id);
                
                // Should match the variation at position i
                expect(variation.id).toBe(variations[i].id);
              }
            }
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('Property 11: Variation Preview Content', () => {
    /**
     * **Validates: Requirements 2.7**
     * 
     * Property: For any variation, its preview SHALL contain the variation 
     * text, photo count, and up to 3 photo thumbnails.
     * 
     * This test verifies that:
     * 1. Previews include all required fields
     * 2. Photo count matches the number of photo IDs
     * 3. Thumbnail count is limited to 3
     */
    test('previews contain all required fields', async () => {
      // Feature: advanced-facebook-automation-features, Property 11: Variation Preview Content
      
      await fc.assert(
        fc.asyncProperty(
          fc.array(
            fc.record({
              text: fc.string({ maxLength: 200 }),
              photoCount: fc.integer({ min: 0, max: 10 })
            }),
            { minLength: 1, maxLength: 10 }
          ),
          async (variationSpecs) => {
            // Create variations
            const variations = variationSpecs.map(spec => {
              const photoIds = Array.from({ length: spec.photoCount }, (_, i) => `photo_${i}`);
              return engine.createVariation(spec.text, photoIds);
            });
            
            // Generate previews
            const previews = await engine.generatePreviews(variations, variations.length);
            
            // Property verification: Each preview must have required fields
            expect(previews.length).toBe(variations.length);
            
            previews.forEach((preview, index) => {
              const variation = variations[index];
              
              expect(preview.variationId).toBe(variation.id);
              expect(preview.text).toBe(variation.text);
              expect(preview.photoCount).toBe(variation.photoIds.length);
              expect(Array.isArray(preview.thumbnails)).toBe(true);
              
              // Thumbnail count should be min(3, photoCount)
              const expectedThumbnailCount = Math.min(3, variation.photoIds.length);
              expect(preview.thumbnails.length).toBeLessThanOrEqual(expectedThumbnailCount);
            });
          }
        ),
        { numRuns: 50 }
      );
    });

    test('preview thumbnail count is limited to 3', async () => {
      // Feature: advanced-facebook-automation-features, Property 11: Variation Preview Content
      
      await fc.assert(
        fc.asyncProperty(
          fc.integer({ min: 0, max: 20 }),
          async (photoCount) => {
            const photoIds = Array.from({ length: photoCount }, (_, i) => `photo_${i}`);
            const variation = engine.createVariation('Test text', photoIds);
            
            const previews = await engine.generatePreviews([variation], 1);
            
            // Property verification: Thumbnails should never exceed 3
            expect(previews.length).toBe(1);
            expect(previews[0].thumbnails.length).toBeLessThanOrEqual(3);
            
            // Photo count should match actual count
            expect(previews[0].photoCount).toBe(photoCount);
          }
        ),
        { numRuns: 100 }
      );
    });

    test('preview limit restricts number of previews generated', async () => {
      // Feature: advanced-facebook-automation-features, Property 11: Variation Preview Content
      
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            variationCount: fc.integer({ min: 1, max: 20 }),
            limit: fc.integer({ min: 1, max: 10 })
          }),
          async (spec) => {
            const variations = Array.from({ length: spec.variationCount }, (_, i) =>
              engine.createVariation(`Text ${i}`, [`photo_${i}`])
            );
            
            const previews = await engine.generatePreviews(variations, spec.limit);
            
            // Property verification: Preview count should be min(limit, variationCount)
            const expectedCount = Math.min(spec.limit, spec.variationCount);
            expect(previews.length).toBe(expectedCount);
            
            // Each preview should have required fields
            previews.forEach(preview => {
              expect(preview.variationId).toBeDefined();
              expect(preview.text).toBeDefined();
              expect(preview.photoCount).toBeDefined();
              expect(Array.isArray(preview.thumbnails)).toBe(true);
            });
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});
