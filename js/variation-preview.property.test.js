// Property-based tests for variation preview display
// Feature: advanced-facebook-automation-features

const fc = require('fast-check');
const { VariationEngine } = require('./variation-engine');

// Mock photoManager for testing
const mockPhotoManager = {
  getPhotosByIds: async (photoIds) => {
    return photoIds.map(id => ({
      id,
      thumbnail: 'mock_thumbnail_base64_data',
      filename: `photo_${id}.jpg`,
      mimeType: 'image/jpeg'
    }));
  }
};

// Make photoManager available globally for VariationEngine
global.photoManager = mockPhotoManager;

describe('Variation Preview Display Property Tests', () => {
  let variationEngine;

  beforeEach(() => {
    variationEngine = new VariationEngine();
  });

  /**
   * Property 51: Post Variation Preview Limit
   * 
   * **Validates: Requirements 17.3**
   * 
   * For any post task with V variations where V >= 3, 
   * the preview SHALL display exactly the first 3 variations with their photos.
   */
  test('Property 51: Post Variation Preview Limit', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          variationCount: fc.integer({ min: 3, max: 50 }),
          textGenerator: fc.array(fc.string({ maxLength: 500 }), { minLength: 50, maxLength: 50 }),
          photoIdsGenerator: fc.array(
            fc.array(fc.uuid(), { maxLength: 10 }),
            { minLength: 50, maxLength: 50 }
          )
        }),
        async ({ variationCount, textGenerator, photoIdsGenerator }) => {
          // Create variations
          const variations = [];
          for (let i = 0; i < variationCount; i++) {
            const variation = variationEngine.createVariation(
              textGenerator[i % textGenerator.length],
              photoIdsGenerator[i % photoIdsGenerator.length]
            );
            variations.push(variation);
          }

          // Generate previews with limit of 3
          const previews = await variationEngine.generatePreviews(variations, 3);

          // Verify exactly 3 previews are returned when V >= 3
          expect(previews).toHaveLength(3);

          // Verify previews correspond to first 3 variations
          for (let i = 0; i < 3; i++) {
            expect(previews[i].variationId).toBe(variations[i].id);
            expect(previews[i].text).toBe(variations[i].text);
            expect(previews[i].photoCount).toBe(variations[i].photoIds.length);
            
            // Verify thumbnails are limited to first 3 photos
            const expectedThumbnailCount = Math.min(3, variations[i].photoIds.length);
            expect(previews[i].thumbnails).toHaveLength(expectedThumbnailCount);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  test('Property 51: Post Variation Preview Limit - Edge case with fewer than 3 variations', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          variationCount: fc.integer({ min: 1, max: 2 }),
          textGenerator: fc.array(fc.string({ maxLength: 500 }), { minLength: 10, maxLength: 10 }),
          photoIdsGenerator: fc.array(
            fc.array(fc.uuid(), { maxLength: 10 }),
            { minLength: 10, maxLength: 10 }
          )
        }),
        async ({ variationCount, textGenerator, photoIdsGenerator }) => {
          // Create variations
          const variations = [];
          for (let i = 0; i < variationCount; i++) {
            const variation = variationEngine.createVariation(
              textGenerator[i],
              photoIdsGenerator[i]
            );
            variations.push(variation);
          }

          // Generate previews with limit of 3
          const previews = await variationEngine.generatePreviews(variations, 3);

          // When V < 3, should return V previews (not 3)
          expect(previews).toHaveLength(variationCount);

          // Verify all variations are previewed
          for (let i = 0; i < variationCount; i++) {
            expect(previews[i].variationId).toBe(variations[i].id);
            expect(previews[i].text).toBe(variations[i].text);
            expect(previews[i].photoCount).toBe(variations[i].photoIds.length);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  test('Property 51: Variation preview includes photo thumbnails (max 3 per variation)', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          variationCount: fc.integer({ min: 3, max: 10 }),
          photoCountPerVariation: fc.array(
            fc.integer({ min: 0, max: 10 }),
            { minLength: 10, maxLength: 10 }
          )
        }),
        async ({ variationCount, photoCountPerVariation }) => {
          // Create variations with different photo counts
          const variations = [];
          for (let i = 0; i < variationCount; i++) {
            const photoCount = photoCountPerVariation[i % photoCountPerVariation.length];
            const photoIds = Array.from({ length: photoCount }, (_, j) => `photo_${i}_${j}`);
            const variation = variationEngine.createVariation(`Text ${i}`, photoIds);
            variations.push(variation);
          }

          // Generate previews
          const previews = await variationEngine.generatePreviews(variations, 3);

          // Verify first 3 variations are previewed
          expect(previews).toHaveLength(3);

          // Verify each preview has correct photo count and thumbnail limit
          for (let i = 0; i < 3; i++) {
            const variation = variations[i];
            const preview = previews[i];

            expect(preview.photoCount).toBe(variation.photoIds.length);

            // Thumbnails should be limited to first 3 photos
            const expectedThumbnailCount = Math.min(3, variation.photoIds.length);
            expect(preview.thumbnails).toHaveLength(expectedThumbnailCount);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  test('Property 51: Variation preview handles empty text and no photos', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 3, max: 20 }),
        async (variationCount) => {
          // Create variations with empty text and no photos
          const variations = [];
          for (let i = 0; i < variationCount; i++) {
            const variation = variationEngine.createVariation('', []);
            variations.push(variation);
          }

          // Generate previews
          const previews = await variationEngine.generatePreviews(variations, 3);

          // Should still return 3 previews
          expect(previews).toHaveLength(3);

          // Each preview should have empty text and no photos
          previews.forEach(preview => {
            expect(preview.text).toBe('');
            expect(preview.photoCount).toBe(0);
            expect(preview.thumbnails).toHaveLength(0);
          });
        }
      ),
      { numRuns: 100 }
    );
  });

  test('Property 51: Variation preview preserves variation order', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(
          fc.record({
            text: fc.string({ maxLength: 200 }),
            photoIds: fc.array(fc.uuid(), { maxLength: 5 })
          }),
          { minLength: 3, maxLength: 30 }
        ),
        async (variationSpecs) => {
          // Create variations in specific order
          const variations = variationSpecs.map(spec =>
            variationEngine.createVariation(spec.text, spec.photoIds)
          );

          // Generate previews
          const previews = await variationEngine.generatePreviews(variations, 3);

          // Verify previews are in same order as first 3 variations
          expect(previews).toHaveLength(3);
          
          for (let i = 0; i < 3; i++) {
            expect(previews[i].variationId).toBe(variations[i].id);
            expect(previews[i].text).toBe(variations[i].text);
            expect(previews[i].photoCount).toBe(variations[i].photoIds.length);
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});
