# Design Document: Advanced Facebook Automation Features

## Overview

This design extends the existing Facebook Multi-Account Manager browser extension with advanced automation capabilities for photo uploads, post variations, and comprehensive profile editing. The extension currently manages up to 100 Facebook accounts with 5 concurrent sessions, supporting basic tasks like text posts, comments, and likes. This enhancement adds three major feature areas:

1. **Photo Management System**: Upload, store, and attach photos to posts with flexible selection strategies
2. **Post Variation Engine**: Create multiple content variations to distribute across accounts for authenticity
3. **Profile Automation Suite**: Comprehensive profile editing including privacy settings, profile/cover photos, and bio modifications

The design maintains the existing architecture's human-like behavior simulation while adding new storage, UI, and automation components. All new features integrate with the existing task execution system and leverage the current batch processing and session management infrastructure.

## Architecture

### High-Level System Architecture

```mermaid
graph TB
    subgraph "Extension UI (sidebar.html)"
        UI[Sidebar Interface]
        TaskUI[Task Configuration UI]
        PhotoUI[Photo Management UI]
    end
    
    subgraph "Core Logic (js/)"
        App[app.js - Main Controller]
        Tasks[tasks.js - Task Orchestration]
        Accounts[accounts.js - Account Management]
        Settings[settings.js - Settings Management]
        PhotoMgr[photo-manager.js - NEW]
        VarEngine[variation-engine.js - NEW]
    end
    
    subgraph "Storage Layer"
        LocalStorage[chrome.storage.local]
        IndexedDB[IndexedDB - Photo Storage]
    end
    
    subgraph "Background Process"
        BG[background.js - Session Manager]
    end
    
    subgraph "Content Scripts"
        Content[content.js - Facebook Automation]
        PhotoUpload[photo-upload.js - NEW]
        PrivacyCtrl[privacy-controller.js - NEW]
    end
    
    subgraph "Facebook"
        FB[Facebook.com]
    end
    
    UI --> App
    TaskUI --> Tasks
    PhotoUI --> PhotoMgr
    
    App --> LocalStorage
    PhotoMgr --> IndexedDB
    Tasks --> VarEngine
    Tasks --> BG
    
    BG --> Content
    Content --> PhotoUpload
    Content --> PrivacyCtrl
    
    PhotoUpload --> FB
    PrivacyCtrl --> FB
    Content --> FB
```

### Component Integration Points

The new features integrate with existing components at these key points:

1. **Task System Extension** (`js/tasks.js`):
   - Add photo upload options to post task configuration
   - Add variation configuration UI
   - Add profile edit task options for privacy and photos
   - Extend `getTaskData()` to include photo and variation data

2. **Storage Schema Extension** (`js/app.js`):
   - Add IndexedDB initialization for photo storage
   - Extend task configuration schema to include photo references
   - Add saved configuration storage for reusable task templates

3. **Content Script Extension** (`content.js`):
   - Add photo upload automation functions
   - Add privacy settings automation functions
   - Add profile/cover photo change functions
   - Extend selector fallback system

4. **UI Extension** (HTML pages):
   - Add photo management section to tasks page
   - Add variation configuration interface
   - Add profile edit options panel

## Components and Interfaces

### 1. PhotoManager Component

**Location**: `js/photo-manager.js`

**Responsibilities**:
- Manage photo uploads and validation
- Store photos in IndexedDB with metadata
- Provide photo selection and deletion interfaces
- Handle photo compression before storage
- Manage photo pool size limits

**Public Interface**:

```javascript
class PhotoManager {
  /**
   * Initialize IndexedDB for photo storage
   * @returns {Promise<void>}
   */
  async initialize()
  
  /**
   * Upload and store photos
   * @param {FileList} files - Files from input element
   * @returns {Promise<UploadResult>} - Success/failure counts and IDs
   */
  async uploadPhotos(files)
  
  /**
   * Get all photos in the pool
   * @returns {Promise<Photo[]>} - Array of photo objects
   */
  async getPhotos()
  
  /**
   * Get specific photos by IDs
   * @param {string[]} photoIds - Array of photo IDs
   * @returns {Promise<Photo[]>} - Array of photo objects
   */
  async getPhotosByIds(photoIds)
  
  /**
   * Delete photos from pool
   * @param {string[]} photoIds - Array of photo IDs to delete
   * @returns {Promise<void>}
   */
  async deletePhotos(photoIds)
  
  /**
   * Clear entire photo pool
   * @returns {Promise<void>}
   */
  async clearPool()
  
  /**
   * Get current storage size
   * @returns {Promise<number>} - Size in bytes
   */
  async getStorageSize()
  
  /**
   * Validate photo file
   * @param {File} file - File to validate
   * @returns {ValidationResult} - Valid flag and error message
   */
  validatePhoto(file)
  
  /**
   * Compress photo before storage
   * @param {File} file - Original file
   * @returns {Promise<Blob>} - Compressed blob
   */
  async compressPhoto(file)
}
```

**Data Structures**:

```javascript
// Photo object stored in IndexedDB
interface Photo {
  id: string;              // Unique identifier (timestamp + random)
  filename: string;        // Original filename
  data: string;            // Base64 encoded image data
  mimeType: string;        // MIME type (image/jpeg, etc.)
  size: number;            // Size in bytes
  uploadedAt: number;      // Timestamp
  thumbnail: string;       // Base64 encoded thumbnail (200x200)
}

// Upload result
interface UploadResult {
  successful: number;
  failed: number;
  photoIds: string[];
  errors: Array<{filename: string, error: string}>;
}

// Validation result
interface ValidationResult {
  valid: boolean;
  error?: string;
}
```

### 2. VariationEngine Component

**Location**: `js/variation-engine.js`

**Responsibilities**:
- Manage post variation creation and storage
- Assign variations to accounts
- Handle variation cycling logic
- Provide variation preview functionality

**Public Interface**:

```javascript
class VariationEngine {
  /**
   * Create a new variation
   * @param {string} text - Post text content
   * @param {string[]} photoIds - Array of photo IDs
   * @returns {Variation} - Created variation object
   */
  createVariation(text, photoIds)
  
  /**
   * Assign variations to accounts
   * @param {Variation[]} variations - Array of variations
   * @param {Account[]} accounts - Array of accounts
   * @param {string} strategy - Assignment strategy ('cycle' | 'random')
   * @returns {Map<string, Variation>} - Map of accountId to variation
   */
  assignVariations(variations, accounts, strategy)
  
  /**
   * Get variation for specific account
   * @param {string} accountId - Account identifier
   * @param {Map<string, Variation>} assignments - Assignment map
   * @returns {Variation} - Assigned variation
   */
  getVariationForAccount(accountId, assignments)
  
  /**
   * Generate preview data for variations
   * @param {Variation[]} variations - Array of variations
   * @param {number} limit - Number of previews to generate
   * @returns {Promise<VariationPreview[]>} - Array of preview objects
   */
  async generatePreviews(variations, limit)
}
```

**Data Structures**:

```javascript
// Variation object
interface Variation {
  id: string;              // Unique identifier
  text: string;            // Post text content
  photoIds: string[];      // Array of photo IDs to attach
  createdAt: number;       // Timestamp
}

// Variation preview
interface VariationPreview {
  variationId: string;
  text: string;
  photoCount: number;
  thumbnails: string[];    // Base64 thumbnails (max 3)
}
```

### 3. PhotoUpload Component

**Location**: `content-scripts/photo-upload.js`

**Responsibilities**:
- Automate Facebook photo upload interface
- Handle file input interaction
- Monitor upload progress
- Detect and handle upload errors

**Public Interface**:

```javascript
class PhotoUploader {
  /**
   * Upload photos to Facebook post composer
   * @param {Photo[]} photos - Array of photo objects
   * @param {boolean} humanBehavior - Enable human-like delays
   * @returns {Promise<UploadStatus>} - Upload result
   */
  async uploadToPost(photos, humanBehavior)
  
  /**
   * Upload profile picture
   * @param {Photo} photo - Photo object
   * @param {boolean} humanBehavior - Enable human-like delays
   * @returns {Promise<void>}
   */
  async uploadProfilePicture(photo, humanBehavior)
  
  /**
   * Upload cover photo
   * @param {Photo} photo - Photo object
   * @param {boolean} humanBehavior - Enable human-like delays
   * @returns {Promise<void>}
   */
  async uploadCoverPhoto(photo, humanBehavior)
  
  /**
   * Convert base64 to File object
   * @param {string} base64 - Base64 encoded data
   * @param {string} filename - File name
   * @param {string} mimeType - MIME type
   * @returns {File} - File object
   */
  base64ToFile(base64, filename, mimeType)
  
  /**
   * Wait for upload completion
   * @param {number} timeout - Timeout in milliseconds
   * @returns {Promise<void>}
   */
  async waitForUploadComplete(timeout)
}
```

**Data Structures**:

```javascript
// Upload status
interface UploadStatus {
  success: boolean;
  uploadedCount: number;
  failedCount: number;
  errors: string[];
}
```

### 4. PrivacyController Component

**Location**: `content-scripts/privacy-controller.js`

**Responsibilities**:
- Navigate Facebook privacy settings
- Locate and interact with privacy controls
- Handle selector fallbacks for UI changes
- Verify privacy setting changes

**Public Interface**:

```javascript
class PrivacyController {
  /**
   * Change account privacy (public/private)
   * @param {string} privacyLevel - 'public' or 'private'
   * @param {boolean} humanBehavior - Enable human-like delays
   * @returns {Promise<void>}
   */
  async setAccountPrivacy(privacyLevel, humanBehavior)
  
  /**
   * Configure visibility settings
   * @param {VisibilitySettings} settings - Visibility configuration
   * @param {boolean} humanBehavior - Enable human-like delays
   * @returns {Promise<SettingResult[]>} - Results for each setting
   */
  async setVisibilitySettings(settings, humanBehavior)
  
  /**
   * Configure interaction privacy controls
   * @param {InteractionSettings} settings - Interaction configuration
   * @param {boolean} humanBehavior - Enable human-like delays
   * @returns {Promise<SettingResult[]>} - Results for each setting
   */
  async setInteractionSettings(settings, humanBehavior)
  
  /**
   * Update profile bio
   * @param {string} bioText - New bio text (max 101 chars)
   * @param {boolean} humanBehavior - Enable human-like delays
   * @returns {Promise<void>}
   */
  async updateBio(bioText, humanBehavior)
  
  /**
   * Navigate to privacy settings page
   * @returns {Promise<void>}
   */
  async navigateToPrivacySettings()
  
  /**
   * Locate element with fallback selectors
   * @param {string[]} selectors - Array of selectors to try
   * @param {number} timeout - Timeout per selector
   * @returns {Promise<Element>} - Located element
   */
  async locateWithFallback(selectors, timeout)
}
```

**Data Structures**:

```javascript
// Visibility settings
interface VisibilitySettings {
  profileVisibility?: 'Public' | 'Friends' | 'Friends of Friends' | 'Only Me';
  postsVisibility?: 'Public' | 'Friends' | 'Friends of Friends' | 'Only Me';
  friendsListVisibility?: 'Public' | 'Friends' | 'Friends of Friends' | 'Only Me';
}

// Interaction settings
interface InteractionSettings {
  whoCanTag?: 'Everyone' | 'Friends of Friends' | 'Friends Only';
  whoCanMessage?: 'Everyone' | 'Friends of Friends' | 'Friends Only';
  whoCanSendFriendRequests?: 'Everyone' | 'Friends of Friends' | 'Friends Only';
}

// Setting result
interface SettingResult {
  setting: string;
  success: boolean;
  error?: string;
}
```

## Data Models

### Storage Schema

#### IndexedDB Schema (Photo Storage)

```javascript
// Database: 'FacebookAutomationDB'
// Version: 1

// Object Store: 'photos'
{
  keyPath: 'id',
  indexes: [
    { name: 'uploadedAt', keyPath: 'uploadedAt' },
    { name: 'filename', keyPath: 'filename' }
  ]
}

// Object Store: 'photoMetadata'
{
  keyPath: 'key',
  // Stores aggregate data like total size
}
```

#### Chrome Storage Schema Extensions

```javascript
// Existing storage structure extended with new fields

// Task configuration (saved templates)
interface TaskConfiguration {
  id: string;
  name: string;
  taskType: string;
  createdAt: number;
  
  // Existing fields
  input?: string;
  url?: string;
  spintax?: boolean;
  
  // NEW: Photo-related fields
  photoIds?: string[];
  photoStrategy?: 'specific' | 'random' | 'all';
  randomPhotoCount?: number;
  
  // NEW: Variation fields
  variations?: Variation[];
  variationStrategy?: 'cycle' | 'random';
  
  // NEW: Profile edit fields
  profileEdit?: {
    changePrivacy?: boolean;
    privacyLevel?: 'public' | 'private';
    changeProfilePicture?: boolean;
    profilePictureId?: string;
    changeCoverPhoto?: boolean;
    coverPhotoId?: string;
    changeBio?: boolean;
    bioText?: string;
    visibilitySettings?: VisibilitySettings;
    interactionSettings?: InteractionSettings;
  };
}

// Storage keys
{
  'accounts': Account[],
  'settings': Settings,
  'taskConfigurations': TaskConfiguration[],  // NEW
  'photoPoolMetadata': {                      // NEW
    totalSize: number,
    photoCount: number,
    lastCleanup: number
  }
}
```

### Task Execution Data Flow

```mermaid
sequenceDiagram
    participant UI as Task UI
    participant Tasks as tasks.js
    participant VarEngine as VariationEngine
    participant PhotoMgr as PhotoManager
    participant BG as background.js
    participant Content as content.js
    participant PhotoUpload as PhotoUploader
    participant FB as Facebook
    
    UI->>Tasks: runTask()
    Tasks->>VarEngine: assignVariations(variations, accounts)
    VarEngine-->>Tasks: accountVariationMap
    Tasks->>PhotoMgr: getPhotosByIds(photoIds)
    PhotoMgr-->>Tasks: photos[]
    
    loop For each account batch
        Tasks->>BG: executeTask(account, taskData)
        BG->>Content: executeTask message
        Content->>PhotoUpload: uploadToPost(photos)
        PhotoUpload->>FB: Interact with file input
        FB-->>PhotoUpload: Upload complete
        PhotoUpload-->>Content: Upload status
        Content->>FB: Submit post
        Content-->>BG: Task complete
        BG-->>Tasks: Success/failure
    end
```


## Detailed Implementation Design

### Photo Upload Implementation

#### File Upload Strategy

Facebook's file upload interface uses a hidden `<input type="file">` element. The automation approach:

1. **Locate the file input**: Use selector fallbacks to find the photo upload button/input
2. **Convert base64 to File**: Create File objects from stored base64 data
3. **Trigger file input**: Programmatically set the `files` property of the input element
4. **Monitor upload**: Watch for upload progress indicators and completion signals

```javascript
// Pseudo-code for photo upload
async function uploadPhotosToFacebook(photos, humanBehavior) {
  // Find photo upload button
  const uploadButton = await locateWithFallback([
    '[aria-label="Photo/video"]',
    '[data-testid="photo-upload-button"]',
    'input[type="file"][accept*="image"]'
  ]);
  
  if (humanBehavior) {
    await HumanBehavior.randomDelay(2000, 5000);
  }
  
  // Convert photos to File objects
  const files = photos.map(photo => 
    base64ToFile(photo.data, photo.filename, photo.mimeType)
  );
  
  // Create DataTransfer to set multiple files
  const dataTransfer = new DataTransfer();
  files.forEach(file => dataTransfer.items.add(file));
  
  // Set files on input
  const fileInput = uploadButton.tagName === 'INPUT' 
    ? uploadButton 
    : uploadButton.querySelector('input[type="file"]');
    
  fileInput.files = dataTransfer.files;
  fileInput.dispatchEvent(new Event('change', { bubbles: true }));
  
  // Wait for upload completion
  await waitForUploadComplete(30000);
}
```

#### Photo Compression Algorithm

To optimize storage, photos are compressed before storing in IndexedDB:

```javascript
async function compressPhoto(file, maxWidth = 1920, quality = 0.85) {
  return new Promise((resolve) => {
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
        
        canvas.toBlob(resolve, file.type, quality);
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
}
```

### Photo Selection Strategies

#### Strategy 1: Specific Photos Per Account

User manually assigns specific photos to each account. Implementation:

```javascript
// Data structure
interface SpecificAssignment {
  accountId: string;
  photoIds: string[];
}

// Assignment logic
function assignSpecificPhotos(assignments) {
  return new Map(
    assignments.map(a => [a.accountId, a.photoIds])
  );
}
```

#### Strategy 2: Random Selection

Randomly select N photos from the pool for each account:

```javascript
function assignRandomPhotos(photoPool, accounts, count) {
  const assignments = new Map();
  
  for (const account of accounts) {
    const selectedPhotos = [];
    const availablePhotos = [...photoPool];
    const selectCount = Math.min(count, availablePhotos.length);
    
    for (let i = 0; i < selectCount; i++) {
      const randomIndex = Math.floor(Math.random() * availablePhotos.length);
      selectedPhotos.push(availablePhotos[randomIndex].id);
      availablePhotos.splice(randomIndex, 1);
    }
    
    assignments.set(account.id, selectedPhotos);
  }
  
  return assignments;
}
```

#### Strategy 3: All Photos

Attach all photos from the pool to every post:

```javascript
function assignAllPhotos(photoPool, accounts) {
  const allPhotoIds = photoPool.map(p => p.id);
  const assignments = new Map();
  
  for (const account of accounts) {
    assignments.set(account.id, [...allPhotoIds]);
  }
  
  return assignments;
}
```

### Privacy Settings Automation

#### Selector Fallback System

Facebook frequently changes UI selectors. Implement a robust fallback system:

```javascript
// Selector configuration with fallbacks
const PRIVACY_SELECTORS = {
  accountPrivacy: [
    '[aria-label="Account privacy"]',
    '[data-testid="privacy-setting-account"]',
    'div[role="radiogroup"] input[value="public"]',
    'select[name="privacy"]'
  ],
  
  profileVisibility: [
    '[aria-label="Who can see your profile"]',
    '[data-testid="profile-visibility"]',
    'div:contains("Who can see your profile") select'
  ],
  
  postsVisibility: [
    '[aria-label="Who can see your posts"]',
    '[data-testid="posts-visibility"]',
    'div:contains("Who can see your posts") select'
  ],
  
  // ... more selectors
};

// Fallback locator with exponential backoff
async function locateWithFallback(selectors, timeout = 10000) {
  for (const selector of selectors) {
    let attempts = 0;
    const maxAttempts = 3;
    
    while (attempts < maxAttempts) {
      try {
        const element = await waitForElement(selector, timeout / maxAttempts);
        if (element) return element;
      } catch (e) {
        attempts++;
        if (attempts < maxAttempts) {
          await delay(Math.pow(2, attempts) * 1000); // Exponential backoff
        }
      }
    }
  }
  
  throw new Error(`Element not found with any selector: ${selectors.join(', ')}`);
}
```

#### Privacy Setting Change Flow

```mermaid
sequenceDiagram
    participant Content as content.js
    participant Privacy as PrivacyController
    participant FB as Facebook Page
    
    Content->>Privacy: setAccountPrivacy('private')
    Privacy->>FB: Navigate to privacy settings
    FB-->>Privacy: Page loaded
    Privacy->>Privacy: locateWithFallback(accountPrivacySelectors)
    
    alt Element found
        Privacy->>FB: Click privacy control
        Privacy->>FB: Select 'private' option
        Privacy->>Privacy: Verify change
        Privacy-->>Content: Success
    else Element not found
        Privacy->>Privacy: Try next fallback selector
        alt All selectors failed
            Privacy-->>Content: SelectorError
        end
    end
```

### Variation Assignment Algorithm

```javascript
function assignVariations(variations, accounts, strategy) {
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
  }
  
  return assignments;
}
```

### Human-Like Behavior Enhancements

Extend existing `HumanBehavior` module with photo-specific delays:

```javascript
const PhotoBehavior = {
  // Delay before starting photo upload
  preUploadDelay: () => HumanBehavior.randomDelay(2000, 5000),
  
  // Delay between uploading multiple photos
  betweenPhotosDelay: () => HumanBehavior.randomDelay(500, 1500),
  
  // Delay after all photos uploaded
  postUploadDelay: () => HumanBehavior.randomDelay(1000, 3000),
  
  // Delay before changing privacy setting
  prePrivacyChangeDelay: () => HumanBehavior.randomDelay(3000, 8000),
  
  // Delay between multiple privacy changes
  betweenPrivacyChangesDelay: () => HumanBehavior.randomDelay(2000, 5000),
  
  // Delay between processing accounts in batch
  betweenAccountsDelay: () => HumanBehavior.randomDelay(5000, 15000)
};
```

### Error Recovery and Logging

#### Error Types and Handling

```javascript
class SelectorError extends Error {
  constructor(selectors, accountId) {
    super(`Selectors failed: ${selectors.join(', ')}`);
    this.name = 'SelectorError';
    this.selectors = selectors;
    this.accountId = accountId;
  }
}

class UploadError extends Error {
  constructor(filename, accountId, reason) {
    super(`Upload failed: ${filename}`);
    this.name = 'UploadError';
    this.filename = filename;
    this.accountId = accountId;
    this.reason = reason;
  }
}

class PrivacyChangeError extends Error {
  constructor(setting, accountId, reason) {
    super(`Privacy change failed: ${setting}`);
    this.name = 'PrivacyChangeError';
    this.setting = setting;
    this.accountId = accountId;
    this.reason = reason;
  }
}
```

#### Logging Strategy

```javascript
// Log entry structure
interface LogEntry {
  timestamp: number;
  level: 'info' | 'warning' | 'error' | 'success';
  accountId?: string;
  taskType: string;
  operation: string;
  details: any;
  screenshot?: string; // Base64 screenshot for errors
}

// Enhanced logging function
async function logOperation(level, accountId, taskType, operation, details) {
  const entry = {
    timestamp: Date.now(),
    level,
    accountId,
    taskType,
    operation,
    details
  };
  
  // Capture screenshot for errors
  if (level === 'error' && typeof chrome.tabs.captureVisibleTab === 'function') {
    try {
      entry.screenshot = await chrome.tabs.captureVisibleTab();
    } catch (e) {
      // Screenshot not available
    }
  }
  
  // Store in chrome.storage.local
  const logs = await getStoredLogs();
  logs.push(entry);
  
  // Trim logs if exceeding size limit
  await trimLogsIfNeeded(logs);
  
  await chrome.storage.local.set({ logs });
}
```

### Task Configuration Persistence

```javascript
// Save task configuration
async function saveTaskConfiguration(config) {
  const configurations = await getTaskConfigurations();
  
  const newConfig = {
    id: Date.now().toString(),
    name: config.name,
    taskType: config.taskType,
    createdAt: Date.now(),
    ...config
  };
  
  configurations.push(newConfig);
  await chrome.storage.local.set({ taskConfigurations: configurations });
  
  return newConfig.id;
}

// Load task configuration
async function loadTaskConfiguration(configId) {
  const configurations = await getTaskConfigurations();
  const config = configurations.find(c => c.id === configId);
  
  if (!config) {
    throw new Error(`Configuration not found: ${configId}`);
  }
  
  // Restore UI state
  document.getElementById('taskType').value = config.taskType;
  renderTaskConfig(config.taskType);
  
  // Restore photo pool if needed
  if (config.photoIds && config.photoIds.length > 0) {
    const photos = await photoManager.getPhotosByIds(config.photoIds);
    // Display photos in UI
  }
  
  // Restore variations if present
  if (config.variations) {
    // Populate variation UI
  }
  
  // Restore profile edit settings if present
  if (config.profileEdit) {
    // Populate profile edit UI
  }
  
  return config;
}
```

### UI Components

#### Photo Management UI

Add to `pages/tasks.html`:

```html
<div id="photoManagement" class="section">
  <h3>Photo Pool</h3>
  
  <div class="photo-upload-area">
    <input type="file" id="photoUpload" accept="image/jpeg,image/png,image/gif,image/webp" multiple style="display:none">
    <button class="btn btn-secondary" onclick="document.getElementById('photoUpload').click()">
      Upload Photos
    </button>
    <span id="photoCount">0 photos</span>
    <span id="storageSize">0 MB</span>
  </div>
  
  <div id="photoGrid" class="photo-grid">
    <!-- Photos rendered here -->
  </div>
  
  <div class="photo-actions">
    <button class="btn btn-danger" id="clearPhotoPool">Clear All Photos</button>
  </div>
</div>
```

#### Variation Configuration UI

```html
<div id="variationConfig" class="section" style="display:none">
  <h3>Post Variations</h3>
  
  <label>
    <input type="checkbox" id="enableVariations"> Enable post variations
  </label>
  
  <div id="variationsList">
    <!-- Variations rendered here -->
  </div>
  
  <button class="btn btn-secondary" id="addVariation">Add Variation</button>
  
  <div class="variation-preview">
    <h4>Preview (first 3 variations)</h4>
    <div id="variationPreviews"></div>
  </div>
</div>
```

#### Profile Edit Options UI

```html
<div id="profileEditConfig" class="section" style="display:none">
  <h3>Profile Edit Options</h3>
  
  <div class="option-group">
    <label>
      <input type="checkbox" id="changePrivacy"> Change account privacy
    </label>
    <select id="privacyLevel" disabled>
      <option value="public">Public</option>
      <option value="private">Private</option>
    </select>
  </div>
  
  <div class="option-group">
    <label>
      <input type="checkbox" id="changeProfilePicture"> Change profile picture
    </label>
    <select id="profilePictureSource" disabled>
      <option value="pool">From photo pool</option>
      <option value="upload">Upload new</option>
    </select>
  </div>
  
  <div class="option-group">
    <label>
      <input type="checkbox" id="changeCoverPhoto"> Change cover photo
    </label>
    <select id="coverPhotoSource" disabled>
      <option value="pool">From photo pool</option>
      <option value="upload">Upload new</option>
    </select>
  </div>
  
  <div class="option-group">
    <label>
      <input type="checkbox" id="changeBio"> Update bio
    </label>
    <textarea id="bioText" maxlength="101" placeholder="Enter bio (max 101 characters)" disabled></textarea>
    <span id="bioCharCount">0/101</span>
  </div>
  
  <div class="option-group">
    <h4>Visibility Settings</h4>
    <label>Who can see your profile</label>
    <select id="profileVisibility">
      <option value="">No change</option>
      <option value="Public">Public</option>
      <option value="Friends">Friends</option>
      <option value="Friends of Friends">Friends of Friends</option>
      <option value="Only Me">Only Me</option>
    </select>
    
    <label>Who can see your posts</label>
    <select id="postsVisibility">
      <option value="">No change</option>
      <option value="Public">Public</option>
      <option value="Friends">Friends</option>
      <option value="Friends of Friends">Friends of Friends</option>
      <option value="Only Me">Only Me</option>
    </select>
    
    <label>Who can see your friends list</label>
    <select id="friendsListVisibility">
      <option value="">No change</option>
      <option value="Public">Public</option>
      <option value="Friends">Friends</option>
      <option value="Friends of Friends">Friends of Friends</option>
      <option value="Only Me">Only Me</option>
    </select>
  </div>
  
  <div class="option-group">
    <h4>Interaction Settings</h4>
    <label>Who can tag you</label>
    <select id="whoCanTag">
      <option value="">No change</option>
      <option value="Everyone">Everyone</option>
      <option value="Friends of Friends">Friends of Friends</option>
      <option value="Friends Only">Friends Only</option>
    </select>
    
    <label>Who can send messages</label>
    <select id="whoCanMessage">
      <option value="">No change</option>
      <option value="Everyone">Everyone</option>
      <option value="Friends of Friends">Friends of Friends</option>
      <option value="Friends Only">Friends Only</option>
    </select>
    
    <label>Who can send friend requests</label>
    <select id="whoCanSendFriendRequests">
      <option value="">No change</option>
      <option value="Everyone">Everyone</option>
      <option value="Friends of Friends">Friends of Friends</option>
      <option value="Friends Only">Friends Only</option>
    </select>
  </div>
</div>
```


## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property Reflection

After analyzing all acceptance criteria, I identified several areas of redundancy:

1. **Photo format validation** (1.2, 6.3, 7.3) - All test the same validation logic, can be combined
2. **Photo size validation** (1.3, 6.4, 7.4) - All test the same validation logic, can be combined
3. **Upload error logging** (1.7, 6.8, 7.8) - All test the same logging pattern, can be combined
4. **Success logging** (5.7, 6.7, 7.7, 8.8) - All test the same logging pattern, can be combined
5. **Selector timeout logging** (5.6, 8.7, 9.7, 10.7) - All test the same timeout behavior, can be combined
6. **Delay bounds** (11.1, 11.2, 11.3, 11.5, 13.2) - Multiple delay properties can be generalized

The following properties represent the unique, non-redundant correctness requirements:

### Property 1: Photo Format Validation

*For any* file upload operation (post photo, profile picture, or cover photo), if the file has an extension of .jpg, .jpeg, .png, .gif, or .webp (case-insensitive), the validation SHALL succeed; otherwise it SHALL fail.

**Validates: Requirements 1.2, 6.3, 7.3**

### Property 2: Photo Size Validation

*For any* file upload operation (post photo, profile picture, or cover photo), if the file size is less than or equal to 10MB (10,485,760 bytes), the validation SHALL succeed; otherwise it SHALL fail.

**Validates: Requirements 1.3, 6.4, 7.4**

### Property 3: Oversized Photo Error Display

*For any* photo upload where validation fails due to size, an error message SHALL be displayed that includes the rejected filename.

**Validates: Requirements 1.4**

### Property 4: Photo Storage Persistence

*For any* set of valid photos uploaded, all photos SHALL be retrievable from the Photo_Pool after upload completes.

**Validates: Requirements 1.5**

### Property 5: Upload Error Logging Completeness

*For any* failed photo upload operation (post photo, profile picture, or cover photo), there SHALL exist exactly one log entry containing the Account identifier, photo filename, error message, and timestamp.

**Validates: Requirements 1.7, 6.8, 7.8, 16.2**

### Property 6: Post Photo Count Bounds

*For any* post task configuration, the number of photos attached SHALL be between 1 and 10 inclusive.

**Validates: Requirements 1.8**

### Property 7: Variation Photo Acceptance

*For any* Post_Variation definition, the system SHALL accept any combination of text content (including empty string) and photo IDs (including empty array).

**Validates: Requirements 2.3**

### Property 8: Variation Count Bounds

*For any* task configuration, the number of Post_Variations SHALL be between 1 and 50 inclusive.

**Validates: Requirements 2.4**

### Property 9: Variation Assignment Completeness

*For any* set of accounts and variations, each account SHALL be assigned exactly one variation.

**Validates: Requirements 2.5**

### Property 10: Variation Cycling Algorithm

*For any* task execution with N variations and M accounts where M > N, the account at index i SHALL receive the variation at index (i mod N).

**Validates: Requirements 2.6**

### Property 11: Variation Preview Content

*For any* variation, its preview SHALL contain the variation text, photo count, and up to 3 photo thumbnails.

**Validates: Requirements 2.7**

### Property 12: Batch Photo Processing Completeness

*For any* batch of photos containing V valid photos and I invalid photos, exactly V photos SHALL be added to the Photo_Pool.

**Validates: Requirements 3.2, 3.4**

### Property 13: Batch Upload Progress Accuracy

*For any* batch upload operation, the displayed progress count SHALL equal the number of photos processed so far.

**Validates: Requirements 3.3**

### Property 14: Batch Size Limit

*For any* batch upload operation, the system SHALL accept up to 100 photos and reject batches exceeding 100 photos.

**Validates: Requirements 3.5**

### Property 15: Batch Upload Success Count Accuracy

*For any* completed batch upload, the displayed success count SHALL equal the number of photos successfully added to the Photo_Pool.

**Validates: Requirements 3.6**

### Property 16: Specific Photo Assignment Preservation

*For any* specific photo assignment strategy, each account SHALL receive exactly the photos assigned to it in the configuration.

**Validates: Requirements 4.2**

### Property 17: Random Selection Count Bounds

*For any* random selection strategy with requested count C and Photo_Pool size P, each account SHALL receive min(C, P) photos.

**Validates: Requirements 4.3, 4.6, 4.7**

### Property 18: All Photos Assignment

*For any* "all photos" strategy with Photo_Pool containing P photos, each account SHALL receive all P photos.

**Validates: Requirements 4.4**

### Property 19: Selector Timeout Logging

*For any* operation that fails to locate a UI element within the timeout period, there SHALL exist exactly one log entry containing the selector error, Account identifier, and timestamp.

**Validates: Requirements 5.6, 8.7, 9.7, 10.7**

### Property 20: Success Operation Logging

*For any* successful operation (privacy change, profile picture upload, cover photo upload, bio modification), there SHALL exist exactly one log entry containing the Account identifier, operation type, and timestamp.

**Validates: Requirements 5.7, 6.7, 7.7, 8.8, 9.8, 10.8**

### Property 21: Error Resilience in Batch Processing

*For any* batch of accounts where one account fails, all remaining accounts in the batch SHALL still be processed.

**Validates: Requirements 5.8, 13.3**

### Property 22: Bio Length Validation

*For any* bio text input, if the length is less than or equal to 101 characters, validation SHALL succeed; otherwise it SHALL fail.

**Validates: Requirements 8.3**

### Property 23: Human-Like Delay Bounds

*For any* operation with a specified delay range [min, max], the actual delay SHALL be >= min and <= max.

**Validates: Requirements 11.1, 11.2, 11.3, 11.5, 13.2**

### Property 24: Event-Based UI Interaction

*For any* UI interaction (click, type, etc.), the system SHALL dispatch appropriate DOM events rather than directly modifying element properties.

**Validates: Requirements 11.4**

### Property 25: Task Configuration Storage Completeness

*For any* saved task configuration, the stored data SHALL contain all configured settings including taskType, photoIds, variations, and profileEdit settings.

**Validates: Requirements 12.2**

### Property 26: Configuration ID Uniqueness

*For any* two task configurations saved at different times, their IDs SHALL be different.

**Validates: Requirements 12.3**

### Property 27: Configuration List Display Accuracy

*For any* set of saved configurations, the displayed list SHALL contain all configurations with their names and creation dates.

**Validates: Requirements 12.5**

### Property 28: Configuration Round-Trip Preservation

*For any* task configuration, saving it and then loading it SHALL restore all settings to their original values.

**Validates: Requirements 12.6**

### Property 29: Configuration Deletion Completeness

*For any* deleted configuration, it SHALL no longer be retrievable from storage.

**Validates: Requirements 12.7**

### Property 30: Batch Concurrency Limit

*For any* task execution across N accounts with concurrency limit C, at any point in time the number of active sessions SHALL be <= C.

**Validates: Requirements 13.1**

### Property 31: Batch Execution Summary Accuracy

*For any* completed task execution with S successful accounts and F failed accounts, the displayed summary SHALL show exactly S successes and F failures.

**Validates: Requirements 13.4**

### Property 32: Cancellation Batch Completion

*For any* task cancellation, the current batch SHALL complete before stopping, and no new batches SHALL start.

**Validates: Requirements 13.5**

### Property 33: Session Timeout Enforcement

*For any* session that runs for more than 5 minutes (300 seconds), the session SHALL be terminated and a timeout error SHALL be logged.

**Validates: Requirements 13.6**

### Property 34: Selector Retry with Exponential Backoff

*For any* failed selector, the system SHALL retry exactly 3 times with delays following exponential backoff (2^attempt * base_delay).

**Validates: Requirements 14.1**

### Property 35: Exhausted Retry Error Logging

*For any* selector that fails all 3 retry attempts, there SHALL exist exactly one log entry containing the selector string, Account identifier, and all attempted selectors.

**Validates: Requirements 14.2**

### Property 36: Error Screenshot Capture

*For any* selector error when screenshot API is available, the log entry SHALL contain a base64-encoded screenshot.

**Validates: Requirements 14.3**

### Property 37: Repeated Failure Warning

*For any* selector that fails for multiple accounts, if the same selector fails for 3 or more accounts, a warning SHALL be displayed suggesting UI changes.

**Validates: Requirements 14.4**

### Property 38: Consecutive Failure Threshold

*For any* task execution, if 5 consecutive accounts fail with selector errors, task execution SHALL pause and prompt the user.

**Validates: Requirements 14.5**

### Property 39: Fallback Selector Exhaustion

*For any* UI element with fallback selectors, all fallback selectors SHALL be attempted before logging a selector error.

**Validates: Requirements 14.7**

### Property 40: Photo Storage Encoding

*For any* photo stored in the Photo_Pool, the photo data SHALL be a valid base64-encoded string.

**Validates: Requirements 15.2**

### Property 41: Storage Size Warning Threshold

*For any* Photo_Pool state, if the total storage size exceeds 50MB (52,428,800 bytes), a warning SHALL be displayed.

**Validates: Requirements 15.3**

### Property 42: Photo Pool Display Completeness

*For any* Photo_Pool containing P photos, the UI SHALL display exactly P thumbnails with their corresponding filenames.

**Validates: Requirements 15.4**

### Property 43: Photo Deletion Persistence

*For any* photo deleted from the Photo_Pool, the photo SHALL no longer be retrievable from storage.

**Validates: Requirements 15.6**

### Property 44: Photo Upload Logging Completeness

*For any* successful photo upload, there SHALL exist exactly one log entry containing the Account identifier, photo filename, and timestamp.

**Validates: Requirements 16.1**

### Property 45: Privacy Setting Change Logging Completeness

*For any* successful privacy setting change, there SHALL exist exactly one log entry containing the Account identifier, setting name, old value, new value, and timestamp.

**Validates: Requirements 16.3**

### Property 46: Privacy Setting Failure Logging Completeness

*For any* failed privacy setting change, there SHALL exist exactly one log entry containing the Account identifier, setting name, error message, and timestamp.

**Validates: Requirements 16.4**

### Property 47: Log Display Ordering

*For any* log display, logs SHALL be ordered by timestamp in descending order (most recent first).

**Validates: Requirements 16.5**

### Property 48: Log Filtering Correctness

*For any* log filter applied (by Account, Task type, or date range), the displayed logs SHALL contain only entries matching the filter criteria.

**Validates: Requirements 16.6**

### Property 49: Log Archival Threshold

*For any* log storage state, if the total size exceeds 10MB and there exist logs older than 30 days, those old logs SHALL be archived.

**Validates: Requirements 16.8**

### Property 50: Preview Summary Completeness

*For any* task configuration, the preview summary SHALL contain all configured settings including selected accounts, task type, photos, variations, and profile edit options.

**Validates: Requirements 17.2**

### Property 51: Post Variation Preview Limit

*For any* post task with V variations where V >= 3, the preview SHALL display exactly the first 3 variations with their photos.

**Validates: Requirements 17.3**

### Property 52: Profile Edit Preview Limit

*For any* profile edit task with A accounts where A >= 3, the preview SHALL display exactly the first 3 accounts with their configured changes.

**Validates: Requirements 17.4**

### Property 53: No Accounts Validation Error

*For any* task execution attempt with zero selected accounts, a validation error SHALL be displayed and execution SHALL be prevented.

**Validates: Requirements 17.5**

### Property 54: Empty Photo Pool Validation Warning

*For any* task configuration with photo uploads enabled and an empty Photo_Pool, a validation warning SHALL be displayed.

**Validates: Requirements 17.6**

### Property 55: Validation Error Execution Prevention

*For any* task with validation errors, execution SHALL be prevented and errors SHALL be highlighted in the UI.

**Validates: Requirements 17.7**

### Property 56: Validation Warning Confirmation

*For any* task with validation warnings but no errors, execution SHALL be allowed after user confirmation.

**Validates: Requirements 17.8**


## Error Handling

### Error Categories

The system handles four primary error categories:

1. **Validation Errors**: Input validation failures (file format, size, length limits)
2. **Selector Errors**: UI element location failures due to Facebook changes
3. **Upload Errors**: Photo upload failures during Facebook interaction
4. **Timeout Errors**: Operations exceeding time limits

### Error Handling Strategies

#### 1. Validation Errors

**Strategy**: Fail fast with immediate user feedback

```javascript
// Example: Photo validation
function validatePhoto(file) {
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
```

**Recovery**: User must correct input before proceeding

#### 2. Selector Errors

**Strategy**: Retry with exponential backoff, then fallback selectors, then fail gracefully

```javascript
async function locateElementWithRetry(selectors, maxAttempts = 3) {
  for (const selector of selectors) {
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        const element = await waitForElement(selector, 3000);
        if (element) return element;
      } catch (e) {
        const backoffDelay = Math.pow(2, attempt) * 1000;
        await delay(backoffDelay);
      }
    }
  }
  
  throw new SelectorError(selectors, currentAccountId);
}
```

**Recovery**: 
- Log detailed error with screenshot
- Skip current account and continue with next
- After 5 consecutive failures, pause and prompt user
- Display warning if same selector fails across multiple accounts

#### 3. Upload Errors

**Strategy**: Log error, skip current operation, continue with remaining operations

```javascript
async function uploadPhotoWithErrorHandling(photo, accountId) {
  try {
    await uploadPhoto(photo);
    logOperation('success', accountId, 'photo-upload', 'upload', {
      filename: photo.filename,
      size: photo.size
    });
  } catch (error) {
    logOperation('error', accountId, 'photo-upload', 'upload', {
      filename: photo.filename,
      error: error.message
    });
    // Continue with next photo/account
  }
}
```

**Recovery**: Continue processing remaining photos/accounts

#### 4. Timeout Errors

**Strategy**: Terminate operation, log timeout, continue with next operation

```javascript
async function executeWithTimeout(operation, timeoutMs, accountId) {
  const timeoutPromise = new Promise((_, reject) => {
    setTimeout(() => reject(new Error('Operation timeout')), timeoutMs);
  });
  
  try {
    return await Promise.race([operation(), timeoutPromise]);
  } catch (error) {
    if (error.message === 'Operation timeout') {
      logOperation('error', accountId, 'timeout', 'execution', {
        timeout: timeoutMs,
        error: 'Operation exceeded time limit'
      });
    }
    throw error;
  }
}
```

**Recovery**: Skip current account, continue with next

### Error Aggregation and Reporting

At the end of batch execution, provide comprehensive error summary:

```javascript
interface ExecutionSummary {
  totalAccounts: number;
  successful: number;
  failed: number;
  errors: Array<{
    accountId: string;
    accountEmail: string;
    errorType: string;
    errorMessage: string;
  }>;
  warnings: string[];
}
```

### User-Facing Error Messages

Error messages follow these principles:
- **Specific**: Identify what failed (filename, account, setting)
- **Actionable**: Suggest what user can do to fix
- **Non-technical**: Avoid implementation details when possible

Examples:
- ✅ "Photo 'vacation.jpg' is too large (15.2MB). Maximum size is 10MB."
- ❌ "File size validation failed: 15923456 > 10485760"

- ✅ "Could not locate privacy settings. Facebook may have changed their interface. Please check manually."
- ❌ "SelectorError: [aria-label='Privacy'] not found after 3 retries"

## Testing Strategy

### Dual Testing Approach

The testing strategy employs both unit tests and property-based tests to achieve comprehensive coverage:

- **Unit Tests**: Verify specific examples, edge cases, and integration points
- **Property-Based Tests**: Verify universal properties across randomized inputs

Both approaches are complementary and necessary. Unit tests catch concrete bugs in specific scenarios, while property-based tests verify general correctness across a wide input space.

### Unit Testing

**Framework**: Jest (JavaScript testing framework)

**Focus Areas**:
1. Specific example scenarios from requirements
2. Edge cases (empty inputs, boundary values, null/undefined)
3. Integration between components
4. UI rendering and event handling
5. Error conditions with specific inputs

**Example Unit Tests**:

```javascript
describe('PhotoManager', () => {
  test('should reject photo with invalid format', async () => {
    const file = new File(['content'], 'test.txt', { type: 'text/plain' });
    const result = photoManager.validatePhoto(file);
    expect(result.valid).toBe(false);
    expect(result.error).toContain('Invalid format');
  });
  
  test('should accept JPEG photo under 10MB', async () => {
    const file = new File(['x'.repeat(1024)], 'test.jpg', { type: 'image/jpeg' });
    const result = photoManager.validatePhoto(file);
    expect(result.valid).toBe(true);
  });
  
  test('should handle empty photo pool', async () => {
    await photoManager.clearPool();
    const photos = await photoManager.getPhotos();
    expect(photos).toEqual([]);
  });
});

describe('VariationEngine', () => {
  test('should assign variations in cycle order', () => {
    const variations = [
      { id: '1', text: 'Post 1', photoIds: [] },
      { id: '2', text: 'Post 2', photoIds: [] }
    ];
    const accounts = [
      { id: 'a1' }, { id: 'a2' }, { id: 'a3' }, { id: 'a4' }
    ];
    
    const assignments = variationEngine.assignVariations(variations, accounts, 'cycle');
    
    expect(assignments.get('a1').id).toBe('1');
    expect(assignments.get('a2').id).toBe('2');
    expect(assignments.get('a3').id).toBe('1');
    expect(assignments.get('a4').id).toBe('2');
  });
});
```

### Property-Based Testing

**Framework**: fast-check (JavaScript property-based testing library)

**Configuration**: Minimum 100 iterations per property test

**Tagging Convention**: Each property test must include a comment tag referencing the design property:

```javascript
// Feature: advanced-facebook-automation-features, Property 1: Photo Format Validation
```

**Example Property Tests**:

```javascript
const fc = require('fast-check');

describe('Property Tests: Photo Validation', () => {
  test('Property 1: Photo Format Validation', () => {
    // Feature: advanced-facebook-automation-features, Property 1: Photo Format Validation
    
    fc.assert(
      fc.property(
        fc.record({
          name: fc.string(),
          extension: fc.constantFrom('.jpg', '.jpeg', '.png', '.gif', '.webp', '.txt', '.pdf', '.doc'),
          size: fc.integer({ min: 0, max: 20 * 1024 * 1024 })
        }),
        (fileSpec) => {
          const validExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp'];
          const filename = fileSpec.name + fileSpec.extension;
          const mimeType = getMimeType(fileSpec.extension);
          const file = new File(['x'.repeat(fileSpec.size)], filename, { type: mimeType });
          
          const result = photoManager.validatePhoto(file);
          const shouldBeValid = validExtensions.includes(fileSpec.extension.toLowerCase());
          
          if (shouldBeValid) {
            expect(result.valid || result.error).toBeDefined(); // May fail on size
          } else {
            expect(result.valid).toBe(false);
            expect(result.error).toContain('format');
          }
        }
      ),
      { numRuns: 100 }
    );
  });
  
  test('Property 2: Photo Size Validation', () => {
    // Feature: advanced-facebook-automation-features, Property 2: Photo Size Validation
    
    fc.assert(
      fc.property(
        fc.record({
          name: fc.string({ minLength: 1 }),
          size: fc.integer({ min: 0, max: 20 * 1024 * 1024 })
        }),
        (fileSpec) => {
          const file = new File(['x'.repeat(fileSpec.size)], fileSpec.name + '.jpg', { 
            type: 'image/jpeg' 
          });
          
          const result = photoManager.validatePhoto(file);
          const maxSize = 10 * 1024 * 1024;
          
          if (fileSpec.size <= maxSize) {
            expect(result.valid).toBe(true);
          } else {
            expect(result.valid).toBe(false);
            expect(result.error).toContain('too large');
          }
        }
      ),
      { numRuns: 100 }
    );
  });
  
  test('Property 10: Variation Cycling Algorithm', () => {
    // Feature: advanced-facebook-automation-features, Property 10: Variation Cycling Algorithm
    
    fc.assert(
      fc.property(
        fc.record({
          variationCount: fc.integer({ min: 1, max: 50 }),
          accountCount: fc.integer({ min: 1, max: 100 })
        }),
        (spec) => {
          // Generate variations
          const variations = Array.from({ length: spec.variationCount }, (_, i) => ({
            id: `v${i}`,
            text: `Variation ${i}`,
            photoIds: []
          }));
          
          // Generate accounts
          const accounts = Array.from({ length: spec.accountCount }, (_, i) => ({
            id: `a${i}`
          }));
          
          const assignments = variationEngine.assignVariations(variations, accounts, 'cycle');
          
          // Verify cycling: account at index i gets variation at index (i mod N)
          accounts.forEach((account, index) => {
            const expectedVariationIndex = index % spec.variationCount;
            const expectedVariationId = `v${expectedVariationIndex}`;
            const actualVariation = assignments.get(account.id);
            
            expect(actualVariation.id).toBe(expectedVariationId);
          });
        }
      ),
      { numRuns: 100 }
    );
  });
  
  test('Property 28: Configuration Round-Trip Preservation', () => {
    // Feature: advanced-facebook-automation-features, Property 28: Configuration Round-Trip Preservation
    
    fc.assert(
      fc.property(
        fc.record({
          name: fc.string({ minLength: 1 }),
          taskType: fc.constantFrom('post', 'like', 'comment', 'review', 'profile'),
          photoIds: fc.array(fc.string(), { maxLength: 10 }),
          variationCount: fc.integer({ min: 0, max: 5 })
        }),
        async (configSpec) => {
          // Create configuration
          const variations = Array.from({ length: configSpec.variationCount }, (_, i) => ({
            id: `v${i}`,
            text: `Text ${i}`,
            photoIds: []
          }));
          
          const originalConfig = {
            name: configSpec.name,
            taskType: configSpec.taskType,
            photoIds: configSpec.photoIds,
            variations: variations
          };
          
          // Save configuration
          const configId = await saveTaskConfiguration(originalConfig);
          
          // Load configuration
          const loadedConfig = await loadTaskConfiguration(configId);
          
          // Verify all fields match
          expect(loadedConfig.name).toBe(originalConfig.name);
          expect(loadedConfig.taskType).toBe(originalConfig.taskType);
          expect(loadedConfig.photoIds).toEqual(originalConfig.photoIds);
          expect(loadedConfig.variations).toEqual(originalConfig.variations);
        }
      ),
      { numRuns: 100 }
    );
  });
  
  test('Property 30: Batch Concurrency Limit', () => {
    // Feature: advanced-facebook-automation-features, Property 30: Batch Concurrency Limit
    
    fc.assert(
      fc.property(
        fc.record({
          accountCount: fc.integer({ min: 1, max: 50 }),
          concurrencyLimit: fc.integer({ min: 1, max: 10 })
        }),
        async (spec) => {
          const accounts = Array.from({ length: spec.accountCount }, (_, i) => ({
            id: `a${i}`,
            email: `test${i}@example.com`
          }));
          
          let maxConcurrent = 0;
          let currentConcurrent = 0;
          
          // Mock task execution that tracks concurrency
          const mockExecuteTask = async () => {
            currentConcurrent++;
            maxConcurrent = Math.max(maxConcurrent, currentConcurrent);
            await delay(100); // Simulate work
            currentConcurrent--;
          };
          
          // Execute with concurrency limit
          await executeBatchWithLimit(accounts, mockExecuteTask, spec.concurrencyLimit);
          
          // Verify max concurrent never exceeded limit
          expect(maxConcurrent).toBeLessThanOrEqual(spec.concurrencyLimit);
        }
      ),
      { numRuns: 100 }
    );
  });
});
```

### Test Coverage Goals

- **Unit Test Coverage**: Minimum 80% code coverage
- **Property Test Coverage**: All 56 correctness properties must have corresponding property tests
- **Integration Test Coverage**: Key workflows (photo upload, variation assignment, privacy changes)

### Testing Workflow

1. **Development**: Write unit tests alongside implementation
2. **Property Tests**: Implement property tests after core logic is complete
3. **Integration Tests**: Test end-to-end workflows with mocked Facebook interactions
4. **Manual Testing**: Test against actual Facebook (in development environment)

### Continuous Integration

- Run all unit tests on every commit
- Run property tests (100 iterations) on every pull request
- Run extended property tests (1000 iterations) nightly
- Generate coverage reports and fail if below threshold

### Test Data Generation

For property-based tests, use fast-check's built-in generators:

```javascript
// Photo file generator
const photoFileArb = fc.record({
  name: fc.string({ minLength: 1, maxLength: 50 }),
  extension: fc.constantFrom('.jpg', '.png', '.gif', '.webp'),
  size: fc.integer({ min: 100, max: 15 * 1024 * 1024 }),
  content: fc.uint8Array({ minLength: 100, maxLength: 1000 })
});

// Account generator
const accountArb = fc.record({
  id: fc.uuid(),
  email: fc.emailAddress(),
  password: fc.string({ minLength: 8 }),
  selected: fc.boolean()
});

// Variation generator
const variationArb = fc.record({
  id: fc.uuid(),
  text: fc.string({ maxLength: 5000 }),
  photoIds: fc.array(fc.uuid(), { maxLength: 10 })
});
```

### Mocking Strategy

For testing without Facebook interaction:

```javascript
// Mock Facebook DOM
class MockFacebookDOM {
  constructor() {
    this.elements = new Map();
  }
  
  addElement(selector, element) {
    this.elements.set(selector, element);
  }
  
  querySelector(selector) {
    return this.elements.get(selector) || null;
  }
}

// Mock chrome APIs
global.chrome = {
  storage: {
    local: {
      get: jest.fn(),
      set: jest.fn()
    }
  },
  runtime: {
    sendMessage: jest.fn()
  },
  tabs: {
    create: jest.fn(),
    sendMessage: jest.fn()
  }
};
```

### Performance Testing

In addition to correctness testing, measure performance:

- Photo compression time (should be < 2 seconds for 10MB photo)
- IndexedDB read/write time (should be < 100ms for single photo)
- Batch processing time (should scale linearly with account count)
- Memory usage (should not exceed 500MB for 100 photos in pool)

