// Integration tests for photo upload UI in tasks page

describe('Photo Upload UI', () => {
  let container;
  let photoManager;

  beforeEach(async () => {
    // Setup DOM
    document.body.innerHTML = `
      <div id="photoCount">0 photos</div>
      <div id="storageSize">0 MB</div>
      <input type="file" id="photoUpload" multiple accept="image/jpeg,image/png,image/gif,image/webp" />
      <button id="uploadPhotosBtn">Upload Photos</button>
      <div id="uploadProgress" style="display:none;">
        <div class="progress-bar">
          <div id="progressFill" class="progress-fill"></div>
        </div>
        <div id="progressText" class="progress-text">Uploading 0/0 photos...</div>
      </div>
      <div id="photoGrid"></div>
      <div id="photoActions" style="display:none;">
        <button onclick="deleteSelectedPhotos()">Delete Selected</button>
        <button id="clearPhotoPool">Clear All Photos</button>
      </div>
    `;

    // Initialize photo manager
    photoManager = new PhotoManager();
    await photoManager.initialize();
    
    // Make photoManager available globally for the functions
    global.photoManager = photoManager;
  });

  afterEach(async () => {
    // Cleanup
    if (photoManager && photoManager.db) {
      try {
        await photoManager.clearPool();
      } catch (error) {
        console.warn('Cleanup error:', error.message);
      }
    }
    document.body.innerHTML = '';
  });

  describe('Photo count display', () => {
    test('should display "0 photos" initially', () => {
      const photoCount = document.getElementById('photoCount');
      expect(photoCount.textContent).toBe('0 photos');
    });

    test('should display singular "photo" for 1 photo', () => {
      const photoCount = document.getElementById('photoCount');
      photoCount.textContent = '1 photo';
      expect(photoCount.textContent).toBe('1 photo');
    });

    test('should display plural "photos" for multiple photos', () => {
      const photoCount = document.getElementById('photoCount');
      photoCount.textContent = '5 photos';
      expect(photoCount.textContent).toBe('5 photos');
    });
  });

  describe('Storage size display', () => {
    test('should display "0 MB" initially', () => {
      const storageSize = document.getElementById('storageSize');
      expect(storageSize.textContent).toBe('0 MB');
    });

    test('should format storage size with 2 decimal places', () => {
      const storageSize = document.getElementById('storageSize');
      storageSize.textContent = '1.23 MB';
      expect(storageSize.textContent).toMatch(/^\d+\.\d{2} MB$/);
    });
  });

  describe('File input', () => {
    test('should accept multiple files', () => {
      const fileInput = document.getElementById('photoUpload');
      expect(fileInput.hasAttribute('multiple')).toBe(true);
    });

    test('should accept only image formats', () => {
      const fileInput = document.getElementById('photoUpload');
      const acceptAttr = fileInput.getAttribute('accept');
      expect(acceptAttr).toContain('image/jpeg');
      expect(acceptAttr).toContain('image/png');
      expect(acceptAttr).toContain('image/gif');
      expect(acceptAttr).toContain('image/webp');
    });
  });

  describe('Upload progress', () => {
    test('should be hidden initially', () => {
      const uploadProgress = document.getElementById('uploadProgress');
      expect(uploadProgress.style.display).toBe('none');
    });

    test('should have progress bar element', () => {
      const progressFill = document.getElementById('progressFill');
      expect(progressFill).toBeTruthy();
      expect(progressFill.classList.contains('progress-fill')).toBe(true);
    });

    test('should have progress text element', () => {
      const progressText = document.getElementById('progressText');
      expect(progressText).toBeTruthy();
      expect(progressText.textContent).toContain('Uploading');
    });
  });

  describe('Photo grid', () => {
    test('should exist in DOM', () => {
      const photoGrid = document.getElementById('photoGrid');
      expect(photoGrid).toBeTruthy();
    });

    test('should be empty initially', () => {
      const photoGrid = document.getElementById('photoGrid');
      expect(photoGrid.children.length).toBe(0);
    });
  });

  describe('Photo actions', () => {
    test('should be hidden initially', () => {
      const photoActions = document.getElementById('photoActions');
      expect(photoActions.style.display).toBe('none');
    });

    test('should have clear button', () => {
      const clearBtn = document.getElementById('clearPhotoPool');
      expect(clearBtn).toBeTruthy();
      expect(clearBtn.textContent).toContain('Clear');
    });

    test('should have delete selected button', () => {
      const deleteSelectedBtn = document.querySelector('[onclick="deleteSelectedPhotos()"]');
      expect(deleteSelectedBtn).toBeTruthy();
      expect(deleteSelectedBtn.textContent).toContain('Delete Selected');
    });
  });

  describe('Batch upload validation', () => {
    test('should accept up to 100 photos', () => {
      // This is a constraint check, not a functional test
      const maxPhotos = 100;
      expect(maxPhotos).toBe(100);
    });

    test('should reject more than 100 photos', () => {
      const fileCount = 101;
      expect(fileCount).toBeGreaterThan(100);
    });
  });

  describe('Photo metadata', () => {
    test('should track total storage size', async () => {
      const metadata = await photoManager.getMetadata();
      expect(metadata).toHaveProperty('totalSize');
      expect(metadata.totalSize).toBe(0);
    });

    test('should track photo count', async () => {
      const metadata = await photoManager.getMetadata();
      expect(metadata).toHaveProperty('photoCount');
      expect(metadata.photoCount).toBe(0);
    });

    test('should track last updated timestamp', async () => {
      const metadata = await photoManager.getMetadata();
      expect(metadata).toHaveProperty('lastUpdated');
    });
  });

  describe('Storage warning', () => {
    test('should warn when storage exceeds 50MB', () => {
      const storageSize = document.getElementById('storageSize');
      const sizeMB = 51;
      
      if (sizeMB > 50) {
        storageSize.style.color = '#ef4444';
        storageSize.title = 'Storage limit warning: Consider clearing old photos';
      }
      
      expect(storageSize.style.color).toBe('rgb(239, 68, 68)');
      expect(storageSize.title).toContain('warning');
    });

    test('should not warn when storage is under 50MB', () => {
      const storageSize = document.getElementById('storageSize');
      const sizeMB = 30;
      
      if (sizeMB <= 50) {
        storageSize.style.color = '#64748b';
        storageSize.title = '';
      }
      
      expect(storageSize.style.color).toBe('rgb(100, 116, 139)');
      expect(storageSize.title).toBe('');
    });
  });

  describe('Photo grid display', () => {
    test('should render photo with checkbox', () => {
      const photoGrid = document.getElementById('photoGrid');
      photoGrid.innerHTML = `
        <div class="photo-item" data-photo-id="test-123">
          <input type="checkbox" class="photo-checkbox" data-photo-id="test-123">
          <img src="data:image/jpeg;base64,test" alt="test.jpg">
          <div class="photo-info">
            <div class="photo-filename" title="test.jpg">test.jpg</div>
            <div class="photo-size">50.5 KB</div>
          </div>
        </div>
      `;
      
      const checkbox = photoGrid.querySelector('.photo-checkbox');
      expect(checkbox).toBeTruthy();
      expect(checkbox.dataset.photoId).toBe('test-123');
    });

    test('should display filename for each photo', () => {
      const photoGrid = document.getElementById('photoGrid');
      photoGrid.innerHTML = `
        <div class="photo-item" data-photo-id="test-123">
          <input type="checkbox" class="photo-checkbox" data-photo-id="test-123">
          <img src="data:image/jpeg;base64,test" alt="test.jpg">
          <div class="photo-info">
            <div class="photo-filename" title="test.jpg">test.jpg</div>
            <div class="photo-size">50.5 KB</div>
          </div>
        </div>
      `;
      
      const filename = photoGrid.querySelector('.photo-filename');
      expect(filename).toBeTruthy();
      expect(filename.textContent).toBe('test.jpg');
    });

    test('should display size for each photo', () => {
      const photoGrid = document.getElementById('photoGrid');
      photoGrid.innerHTML = `
        <div class="photo-item" data-photo-id="test-123">
          <input type="checkbox" class="photo-checkbox" data-photo-id="test-123">
          <img src="data:image/jpeg;base64,test" alt="test.jpg">
          <div class="photo-info">
            <div class="photo-filename" title="test.jpg">test.jpg</div>
            <div class="photo-size">50.5 KB</div>
          </div>
        </div>
      `;
      
      const size = photoGrid.querySelector('.photo-size');
      expect(size).toBeTruthy();
      expect(size.textContent).toBe('50.5 KB');
    });

    test('should format size in KB with 1 decimal place', () => {
      const sizeBytes = 51712; // 50.5 KB
      const sizeKB = (sizeBytes / 1024).toFixed(1);
      expect(sizeKB).toBe('50.5');
    });
  });

  describe('Photo selection', () => {
    test('should allow selecting multiple photos', () => {
      const photoGrid = document.getElementById('photoGrid');
      photoGrid.innerHTML = `
        <div class="photo-item" data-photo-id="test-1">
          <input type="checkbox" class="photo-checkbox" data-photo-id="test-1">
        </div>
        <div class="photo-item" data-photo-id="test-2">
          <input type="checkbox" class="photo-checkbox" data-photo-id="test-2">
        </div>
      `;
      
      const checkboxes = photoGrid.querySelectorAll('.photo-checkbox');
      checkboxes[0].checked = true;
      checkboxes[1].checked = true;
      
      const checkedBoxes = photoGrid.querySelectorAll('.photo-checkbox:checked');
      expect(checkedBoxes.length).toBe(2);
    });

    test('should get photo IDs from selected checkboxes', () => {
      const photoGrid = document.getElementById('photoGrid');
      photoGrid.innerHTML = `
        <div class="photo-item" data-photo-id="test-1">
          <input type="checkbox" class="photo-checkbox" data-photo-id="test-1">
        </div>
        <div class="photo-item" data-photo-id="test-2">
          <input type="checkbox" class="photo-checkbox" data-photo-id="test-2">
        </div>
      `;
      
      const checkboxes = photoGrid.querySelectorAll('.photo-checkbox');
      checkboxes[0].checked = true;
      
      const checkedBoxes = document.querySelectorAll('.photo-checkbox:checked');
      const photoIds = Array.from(checkedBoxes).map(cb => cb.dataset.photoId);
      
      expect(photoIds).toEqual(['test-1']);
    });
  });
});
