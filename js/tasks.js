// Tasks page functionality

// Render active sessions
function renderSessions() {
  const container = document.getElementById('sessionsList');
  
  if (activeSessions.length === 0) {
    container.innerHTML = '<div class="empty-state">No active sessions</div>';
    return;
  }
  
  container.innerHTML = activeSessions.map(session => `
    <div class="session-item">
      <div class="session-indicator"></div>
      <div class="session-info">
        <div class="session-email">${session.email}</div>
        <div class="session-task">${session.task}</div>
      </div>
    </div>
  `).join('');
}

// Render task configuration
function renderTaskConfig(taskType) {
  const container = document.getElementById('taskConfig');
  
  const configs = {
    like: `
      <label>Post URL or ID</label>
      <input type="text" id="taskInput" placeholder="https://facebook.com/...">
      <label>Number of likes per account</label>
      <input type="number" id="taskCount" value="1" min="1" max="10">
    `,
    post: `
      <label>Post Content</label>
      <textarea id="taskInput" placeholder="Enter your post content..."></textarea>
      <label>
        <input type="checkbox" id="taskSpintax"> Use spintax for variation
      </label>
      <p class="setting-description">Example: {Hello|Hi|Hey} everyone!</p>
      
      <div class="photo-strategy-section" style="margin-top: 20px;">
        <label>Photo Strategy</label>
        <select id="photoStrategy" class="form-select">
          <option value="none">No photos</option>
          <option value="specific">Specific photos</option>
          <option value="random">Random selection</option>
          <option value="all">All photos from pool</option>
        </select>
        
        <div id="randomPhotoCountSection" style="display:none; margin-top: 10px;">
          <label>Number of photos per post</label>
          <input type="number" id="randomPhotoCount" value="1" min="1" max="10">
        </div>
      </div>
    `,
    comment: `
      <label>Post URL</label>
      <input type="text" id="taskUrl" placeholder="https://facebook.com/...">
      <label>Comment Text</label>
      <textarea id="taskInput" placeholder="Enter comment..."></textarea>
      <label>
        <input type="checkbox" id="taskSpintax"> Use spintax for variation
      </label>
    `,
    review: `
      <label>Page URL</label>
      <input type="text" id="taskUrl" placeholder="https://facebook.com/...">
      <label>Rating (1-5 stars)</label>
      <input type="number" id="taskRating" value="5" min="1" max="5">
      <label>Review Text</label>
      <textarea id="taskInput" placeholder="Enter review..."></textarea>
    `,
    profile: `
      <label>Fields to Update (comma-separated)</label>
      <input type="text" id="taskFields" placeholder="bio, location, website">
      <label>New Values (one per line)</label>
      <textarea id="taskInput" placeholder="New bio text\nNew location\nNew website"></textarea>
    `
  };
  
  container.innerHTML = configs[taskType] || '';
}

// Run task
async function runTask() {
  const taskType = document.getElementById('taskType').value;
  const selectedAccounts = accounts.filter(a => a.selected);
  
  if (selectedAccounts.length === 0) {
    alert('Please select at least one account');
    return;
  }
  
  if (!taskType) {
    alert('Please select a task type');
    return;
  }
  
  isTaskRunning = true;
  document.getElementById('runTask').disabled = true;
  document.getElementById('stopTask').disabled = false;
  
  addLog('info', `Starting task: ${taskType} for ${selectedAccounts.length} accounts`);
  
  // Process accounts in batches of maxTabs
  for (let i = 0; i < selectedAccounts.length && isTaskRunning; i += settings.maxTabs) {
    const batch = selectedAccounts.slice(i, i + settings.maxTabs);
    await processBatch(batch, taskType);
  }
  
  isTaskRunning = false;
  document.getElementById('runTask').disabled = false;
  document.getElementById('stopTask').disabled = true;
  activeSessions = [];
  renderSessions();
  updateCounts();
  
  addLog('success', 'Task completed');
}

// Process batch of accounts
async function processBatch(batch, taskType) {
  const taskData = getTaskData(taskType);
  
  // Create sessions
  activeSessions = batch.map(acc => ({
    email: acc.email,
    task: taskType
  }));
  renderSessions();
  updateCounts();
  
  // Send message to background to open tabs and execute
  const promises = batch.map(account => 
    chrome.runtime.sendMessage({
      action: 'executeTask',
      account,
      taskType,
      taskData,
      settings
    })
  );
  
  await Promise.all(promises);
  
  // Wait before next batch
  if (isTaskRunning) {
    await randomDelay(settings.actionDelay, settings.delayVariance);
  }
}

// Get task data from UI
function getTaskData(taskType) {
  const data = {
    input: document.getElementById('taskInput')?.value || '',
    url: document.getElementById('taskUrl')?.value || '',
    count: document.getElementById('taskCount')?.value || 1,
    rating: document.getElementById('taskRating')?.value || 5,
    fields: document.getElementById('taskFields')?.value || '',
    spintax: document.getElementById('taskSpintax')?.checked || false
  };
  
  // Add photo and variation data for post tasks
  if (taskType === 'post') {
    const enableVariations = document.getElementById('enableVariations')?.checked || false;
    
    if (enableVariations && variations.length > 0) {
      // Use variations with their associated photos
      data.variations = variations;
      data.variationStrategy = 'cycle'; // Default to cycle strategy
    } else {
      // Use photo pool with strategy
      const photoStrategy = document.getElementById('photoStrategy')?.value || 'none';
      data.photoStrategy = photoStrategy;
      
      if (photoStrategy === 'specific') {
        // Get selected photos from UI
        const selectedCheckboxes = document.querySelectorAll('.photo-checkbox:checked');
        data.photoIds = Array.from(selectedCheckboxes).map(cb => cb.dataset.photoId);
      } else if (photoStrategy === 'random') {
        // Get random count from UI
        data.randomPhotoCount = parseInt(document.getElementById('randomPhotoCount')?.value || '1');
      } else if (photoStrategy === 'all') {
        // Will use all photos from pool
        data.photoIds = []; // Will be populated during execution
      }
    }
  }
  
  return data;
}

// Stop task
function stopTask() {
  isTaskRunning = false;
  document.getElementById('stopTask').disabled = true;
  addLog('warning', 'Task stopped by user');
}

// Setup tasks page event listeners
function setupTasksPage() {
  const taskTypeSelect = document.getElementById('taskType');
  if (taskTypeSelect) {
    taskTypeSelect.addEventListener('change', (e) => {
      renderTaskConfig(e.target.value);
      updateVariationVisibility(e.target.value);
      setupPhotoStrategyListeners(); // Setup photo strategy listeners after rendering
      const runBtn = document.getElementById('runTask');
      if (runBtn) {
        runBtn.disabled = !e.target.value;
      }
    });
  }
  
  const runTaskBtn = document.getElementById('runTask');
  if (runTaskBtn) {
    runTaskBtn.addEventListener('click', runTask);
  }
  
  const stopTaskBtn = document.getElementById('stopTask');
  if (stopTaskBtn) {
    stopTaskBtn.addEventListener('click', stopTask);
  }
  
  // Setup photo upload functionality
  setupPhotoUpload();
  
  // Setup variation functionality
  setupVariationUI();
}

// Setup photo strategy event listeners
function setupPhotoStrategyListeners() {
  const photoStrategySelect = document.getElementById('photoStrategy');
  if (photoStrategySelect) {
    photoStrategySelect.addEventListener('change', (e) => {
      const randomCountSection = document.getElementById('randomPhotoCountSection');
      if (randomCountSection) {
        randomCountSection.style.display = e.target.value === 'random' ? 'block' : 'none';
      }
      
      // Update photo checkbox selection visibility
      updatePhotoSelectionMode(e.target.value);
    });
  }
}

// Update photo selection mode in photo grid
function updatePhotoSelectionMode(strategy) {
  const photoCheckboxes = document.querySelectorAll('.photo-checkbox');
  
  if (strategy === 'specific') {
    // Enable checkboxes for specific selection
    photoCheckboxes.forEach(cb => {
      cb.style.display = 'block';
      cb.disabled = false;
    });
  } else {
    // Hide/disable checkboxes for other strategies
    photoCheckboxes.forEach(cb => {
      cb.style.display = 'none';
      cb.checked = false;
    });
  }
}

// Photo upload functionality

// Initialize photo manager and render photo pool
async function initializePhotoPool() {
  try {
    // Always reinitialize the database connection when popup opens
    if (!photoManager.db) {
      console.log('Initializing PhotoManager database...');
      await photoManager.initialize();
      console.log('PhotoManager initialized successfully');
    }
    
    await renderPhotoPool();
    console.log('Photo pool rendered');
  } catch (error) {
    console.error('Failed to initialize photo pool:', error);
    addLog('error', `Photo pool initialization failed: ${error.message}`);
    
    // Try to recover by reinitializing
    try {
      console.log('Attempting to recover by reinitializing...');
      photoManager.db = null;
      await photoManager.initialize();
      await renderPhotoPool();
      console.log('Recovery successful');
    } catch (recoveryError) {
      console.error('Recovery failed:', recoveryError);
    }
  }
}

// Render photo pool
async function renderPhotoPool() {
  try {
    const photos = await photoManager.getPhotos();
    const metadata = await photoManager.getMetadata();
    
    // Update count badge
    const photoCountEl = document.getElementById('photoCount');
    if (photoCountEl) {
      photoCountEl.textContent = `${photos.length} photo${photos.length !== 1 ? 's' : ''}`;
    }
    
    // Update storage size
    const storageSizeEl = document.getElementById('storageSize');
    if (storageSizeEl) {
      const sizeMB = (metadata.totalSize / (1024 * 1024)).toFixed(2);
      const maxSizeMB = 50; // 50MB threshold
      const usagePercent = ((metadata.totalSize / (maxSizeMB * 1024 * 1024)) * 100).toFixed(1);
      
      storageSizeEl.textContent = `${sizeMB} MB (${usagePercent}%)`;
      
      // Warn if approaching or exceeding limit
      if (metadata.totalSize > maxSizeMB * 1024 * 1024) {
        storageSizeEl.style.color = '#ef4444';
        storageSizeEl.style.fontWeight = 'bold';
        storageSizeEl.title = 'Storage limit exceeded! Consider clearing old photos to free up space.';
        
        // Show warning message
        showStorageWarning(sizeMB, maxSizeMB);
      } else if (metadata.totalSize > (maxSizeMB * 0.8) * 1024 * 1024) {
        // Warning at 80% capacity
        storageSizeEl.style.color = '#f59e0b';
        storageSizeEl.style.fontWeight = 'bold';
        storageSizeEl.title = 'Storage usage is high. Consider clearing old photos soon.';
      } else {
        storageSizeEl.style.color = '#64748b';
        storageSizeEl.style.fontWeight = 'normal';
        storageSizeEl.title = '';
        hideStorageWarning();
      }
    }
    
    // Render photo grid
    const photoGrid = document.getElementById('photoGrid');
    if (photoGrid) {
      if (photos.length === 0) {
        photoGrid.innerHTML = '<div class="empty-state-small">No photos uploaded yet</div>';
      } else {
        photoGrid.innerHTML = photos.map(photo => {
          const sizeKB = (photo.size / 1024).toFixed(1);
          const delegatedCount = photo.delegatedAccounts && photo.delegatedAccounts.length > 0 
            ? photo.delegatedAccounts.length 
            : accounts.length;
          const delegationText = photo.delegatedAccounts && photo.delegatedAccounts.length > 0
            ? `${delegatedCount} account${delegatedCount !== 1 ? 's' : ''}`
            : 'All accounts';
          
          return `
          <div class="photo-item" data-photo-id="${photo.id}">
            <input type="checkbox" class="photo-checkbox" data-photo-id="${photo.id}">
            <img src="data:${photo.mimeType};base64,${photo.thumbnail}" alt="${photo.filename}">
            <div class="photo-info">
              <div class="photo-filename" title="${photo.filename}">${photo.filename}</div>
              <div class="photo-size">${sizeKB} KB</div>
              <div class="photo-delegation" title="Delegated to ${delegationText}">📋 ${delegationText}</div>
            </div>
            <div class="photo-item-overlay">
              <button class="photo-delegate-btn" onclick="openPhotoDelegationModal('${photo.id}')">Delegate</button>
              <button class="photo-delete-btn" onclick="deletePhoto('${photo.id}')">Delete</button>
            </div>
          </div>
        `;
        }).join('');
      }
    }
    
    // Show/hide photo actions
    const photoActions = document.getElementById('photoActions');
    if (photoActions) {
      photoActions.style.display = photos.length > 0 ? 'flex' : 'none';
    }
  } catch (error) {
    console.error('Failed to render photo pool:', error);
    addLog('error', `Failed to render photo pool: ${error.message}`);
  }
}

// Handle photo upload
async function handlePhotoUpload(files) {
  if (!files || files.length === 0) return;
  
  // Validate batch size
  if (files.length > 100) {
    alert('Maximum 100 photos can be uploaded at once');
    return;
  }
  
  // Show progress
  const progressContainer = document.getElementById('uploadProgress');
  const progressFill = document.getElementById('progressFill');
  const progressText = document.getElementById('progressText');
  
  if (progressContainer) {
    progressContainer.style.display = 'block';
    progressFill.style.width = '0%';
    progressText.textContent = `Uploading 0/${files.length} photos...`;
  }
  
  try {
    // Upload photos with progress tracking
    let processed = 0;
    const result = await photoManager.uploadPhotos(files);
    
    // Update progress to 100%
    if (progressFill) progressFill.style.width = '100%';
    if (progressText) {
      progressText.textContent = `Upload complete: ${result.successful} successful, ${result.failed} failed`;
    }
    
    // Log results
    if (result.successful > 0) {
      addLog('success', `Uploaded ${result.successful} photo${result.successful !== 1 ? 's' : ''} successfully`);
    }
    
    if (result.failed > 0) {
      result.errors.forEach(err => {
        addLog('error', `Failed to upload ${err.filename}: ${err.error}`);
      });
    }
    
    // Refresh photo pool display
    await renderPhotoPool();
    
    // Hide progress after delay
    setTimeout(() => {
      if (progressContainer) progressContainer.style.display = 'none';
    }, 3000);
    
  } catch (error) {
    console.error('Photo upload failed:', error);
    addLog('error', `Photo upload failed: ${error.message}`);
    if (progressContainer) progressContainer.style.display = 'none';
  }
}

// Delete single photo
async function deletePhoto(photoId) {
  if (!confirm('Delete this photo?')) return;
  
  try {
    await photoManager.deletePhotos([photoId]);
    addLog('info', 'Photo deleted');
    await renderPhotoPool();
  } catch (error) {
    console.error('Failed to delete photo:', error);
    addLog('error', `Failed to delete photo: ${error.message}`);
  }
}

// Delete selected photos
async function deleteSelectedPhotos() {
  const checkboxes = document.querySelectorAll('.photo-checkbox:checked');
  if (checkboxes.length === 0) {
    alert('No photos selected');
    return;
  }
  
  if (!confirm(`Delete ${checkboxes.length} selected photo${checkboxes.length !== 1 ? 's' : ''}?`)) return;
  
  try {
    const photoIds = Array.from(checkboxes).map(cb => cb.dataset.photoId);
    await photoManager.deletePhotos(photoIds);
    addLog('info', `Deleted ${photoIds.length} photo${photoIds.length !== 1 ? 's' : ''}`);
    await renderPhotoPool();
  } catch (error) {
    console.error('Failed to delete selected photos:', error);
    addLog('error', `Failed to delete selected photos: ${error.message}`);
  }
}

// Clear all photos
async function clearPhotoPool() {
  if (!confirm('Delete all photos from the pool? This cannot be undone.')) return;
  
  try {
    await photoManager.clearPool();
    addLog('info', 'Photo pool cleared');
    await renderPhotoPool();
  } catch (error) {
    console.error('Failed to clear photo pool:', error);
    addLog('error', `Failed to clear photo pool: ${error.message}`);
  }
}

// Setup photo upload event listeners
function setupPhotoUpload() {
  const uploadBtn = document.getElementById('uploadPhotosBtn');
  const fileInput = document.getElementById('photoUpload');
  const clearBtn = document.getElementById('clearPhotoPool');
  const openInWindowBtn = document.getElementById('openInWindowBtn');
  
  if (uploadBtn && fileInput) {
    uploadBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      
      // For browser extensions, we need to handle file input carefully
      // to prevent popup from closing
      fileInput.click();
    });
    
    fileInput.addEventListener('change', async (e) => {
      e.preventDefault();
      e.stopPropagation();
      
      if (e.target.files && e.target.files.length > 0) {
        await handlePhotoUpload(e.target.files);
      }
      
      // Reset input so same files can be selected again
      e.target.value = '';
    });
    
    // Prevent file input from closing popup
    fileInput.addEventListener('click', (e) => {
      e.stopPropagation();
    });
  }
  
  // Open in new window button
  if (openInWindowBtn) {
    openInWindowBtn.addEventListener('click', () => {
      // Save current page state
      chrome.storage.local.set({ lastActivePage: 'tasks' }, () => {
        // Open extension in a new window
        chrome.windows.create({
          url: chrome.runtime.getURL('sidebar.html'),
          type: 'popup',
          width: 850,
          height: 650
        });
      });
    });
  }
  
  if (clearBtn) {
    clearBtn.addEventListener('click', clearPhotoPool);
  }
  
  // Initialize photo pool on page load
  initializePhotoPool();
}

// Photo delegation functionality

/**
 * Open photo delegation modal
 * @param {string} photoId - Photo ID to delegate
 */
async function openPhotoDelegationModal(photoId) {
  const photo = await photoManager._getPhotoById(photoId);
  if (!photo) {
    alert('Photo not found');
    return;
  }

  // Create modal if it doesn't exist
  let modal = document.getElementById('photoDelegationModal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'photoDelegationModal';
    modal.className = 'modal';
    document.body.appendChild(modal);
  }

  // Get current delegated accounts
  const delegatedAccounts = photo.delegatedAccounts || [];
  const isDelegatedToAll = delegatedAccounts.length === 0;

  // Render modal content
  modal.innerHTML = `
    <div class="modal-content">
      <div class="modal-header">
        <h3>Delegate Photo to Accounts</h3>
        <button class="modal-close" onclick="closePhotoDelegationModal()">&times;</button>
      </div>
      <div class="modal-body">
        <div class="photo-delegation-preview">
          <img src="data:${photo.mimeType};base64,${photo.thumbnail}" alt="${photo.filename}">
          <div class="photo-delegation-info">
            <div class="photo-filename">${photo.filename}</div>
            <div class="photo-size">${(photo.size / 1024).toFixed(1)} KB</div>
          </div>
        </div>
        
        <div class="delegation-options">
          <label class="delegation-option">
            <input type="radio" name="delegationType" value="all" ${isDelegatedToAll ? 'checked' : ''} onchange="toggleAccountSelection(false)">
            <span>All accounts (default)</span>
          </label>
          <label class="delegation-option">
            <input type="radio" name="delegationType" value="specific" ${!isDelegatedToAll ? 'checked' : ''} onchange="toggleAccountSelection(true)">
            <span>Specific accounts</span>
          </label>
        </div>
        
        <div id="accountSelectionSection" class="account-selection-section" style="display: ${isDelegatedToAll ? 'none' : 'block'}">
          <div class="account-selection-header">
            <span>Select accounts (${accounts.length} total)</span>
            <div class="account-selection-actions">
              <button class="btn-link" onclick="selectAllDelegationAccounts()">Select All</button>
              <button class="btn-link" onclick="deselectAllDelegationAccounts()">Deselect All</button>
            </div>
          </div>
          <div class="account-selection-list">
            ${accounts.length === 0 
              ? '<div class="empty-state-small">No accounts available. Add accounts first.</div>'
              : accounts.map(account => `
                <label class="account-selection-item">
                  <input type="checkbox" 
                         class="delegation-account-checkbox" 
                         value="${account.id}" 
                         ${delegatedAccounts.includes(account.id) ? 'checked' : ''}>
                  <span class="account-email">${account.email}</span>
                  <span class="account-status ${account.status}">${account.status}</span>
                </label>
              `).join('')}
          </div>
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-secondary" onclick="closePhotoDelegationModal()">Cancel</button>
        <button class="btn btn-primary" onclick="savePhotoDelegation('${photoId}')">Save</button>
      </div>
    </div>
  `;

  modal.classList.add('active');
}

/**
 * Close photo delegation modal
 */
function closePhotoDelegationModal() {
  const modal = document.getElementById('photoDelegationModal');
  if (modal) {
    modal.classList.remove('active');
  }
}

/**
 * Toggle account selection visibility
 */
function toggleAccountSelection(show) {
  const section = document.getElementById('accountSelectionSection');
  if (section) {
    section.style.display = show ? 'block' : 'none';
  }
}

/**
 * Select all accounts in delegation modal
 */
function selectAllDelegationAccounts() {
  const checkboxes = document.querySelectorAll('.delegation-account-checkbox');
  checkboxes.forEach(cb => cb.checked = true);
}

/**
 * Deselect all accounts in delegation modal
 */
function deselectAllDelegationAccounts() {
  const checkboxes = document.querySelectorAll('.delegation-account-checkbox');
  checkboxes.forEach(cb => cb.checked = false);
}

/**
 * Save photo delegation
 * @param {string} photoId - Photo ID
 */
async function savePhotoDelegation(photoId) {
  try {
    const delegationType = document.querySelector('input[name="delegationType"]:checked').value;
    
    let accountIds = [];
    if (delegationType === 'specific') {
      const checkboxes = document.querySelectorAll('.delegation-account-checkbox:checked');
      accountIds = Array.from(checkboxes).map(cb => cb.value);
      
      if (accountIds.length === 0) {
        alert('Please select at least one account or choose "All accounts"');
        return;
      }
    }
    // If delegationType is 'all', accountIds remains empty array (meaning all accounts)
    
    await photoManager.updatePhotoDelegation(photoId, accountIds);
    
    addLog('success', `Photo delegation updated: ${accountIds.length === 0 ? 'All accounts' : accountIds.length + ' account(s)'}`);
    
    closePhotoDelegationModal();
    await renderPhotoPool();
  } catch (error) {
    console.error('Failed to save photo delegation:', error);
    addLog('error', `Failed to save photo delegation: ${error.message}`);
  }
}

// Make delegation functions globally available
window.openPhotoDelegationModal = openPhotoDelegationModal;
window.closePhotoDelegationModal = closePhotoDelegationModal;
window.toggleAccountSelection = toggleAccountSelection;
window.selectAllDelegationAccounts = selectAllDelegationAccounts;
window.deselectAllDelegationAccounts = deselectAllDelegationAccounts;
window.savePhotoDelegation = savePhotoDelegation;

// Make deletePhoto and deleteSelectedPhotos available globally
window.deletePhoto = deletePhoto;
window.deleteSelectedPhotos = deleteSelectedPhotos;

// Storage warning functions
function showStorageWarning(currentMB, maxMB) {
  let warningEl = document.getElementById('storageWarning');
  
  if (!warningEl) {
    // Create warning element if it doesn't exist
    warningEl = document.createElement('div');
    warningEl.id = 'storageWarning';
    warningEl.className = 'storage-warning';
    warningEl.innerHTML = `
      <div class="warning-content">
        <span class="warning-icon">⚠️</span>
        <span class="warning-text">
          Storage limit exceeded (${currentMB} MB / ${maxMB} MB). 
          Please clear old photos to free up space.
        </span>
        <button class="warning-close" onclick="hideStorageWarning()">×</button>
      </div>
    `;
    
    // Insert warning at the top of photo pool section
    const photoPoolSection = document.querySelector('.photo-pool-section');
    if (photoPoolSection) {
      photoPoolSection.insertBefore(warningEl, photoPoolSection.firstChild);
    }
  } else {
    // Update existing warning
    const warningText = warningEl.querySelector('.warning-text');
    if (warningText) {
      warningText.textContent = `Storage limit exceeded (${currentMB} MB / ${maxMB} MB). Please clear old photos to free up space.`;
    }
    warningEl.style.display = 'flex';
  }
}

function hideStorageWarning() {
  const warningEl = document.getElementById('storageWarning');
  if (warningEl) {
    warningEl.style.display = 'none';
  }
}

// Make warning functions available globally
window.hideStorageWarning = hideStorageWarning;


// Variation management
let variations = [];

// Setup variation functionality
function setupVariationUI() {
  const enableVariationsCheckbox = document.getElementById('enableVariations');
  const addVariationBtn = document.getElementById('addVariation');
  
  if (enableVariationsCheckbox) {
    enableVariationsCheckbox.addEventListener('change', (e) => {
      const variationContent = document.getElementById('variationContent');
      if (variationContent) {
        variationContent.style.display = e.target.checked ? 'block' : 'none';
      }
      
      // Initialize with one variation if enabling
      if (e.target.checked && variations.length === 0) {
        addVariation();
      }
    });
  }
  
  if (addVariationBtn) {
    addVariationBtn.addEventListener('click', addVariation);
  }
}

// Add a new variation
function addVariation() {
  // Check limit (max 50 variations)
  if (variations.length >= 50) {
    alert('Maximum 50 variations allowed');
    return;
  }
  
  const variation = variationEngine.createVariation('', []);
  variations.push(variation);
  renderVariations();
  updateVariationPreview();
}

// Remove a variation
function removeVariation(variationId) {
  if (variations.length <= 1) {
    alert('At least one variation is required');
    return;
  }
  
  variations = variations.filter(v => v.id !== variationId);
  renderVariations();
  updateVariationPreview();
}

// Update variation text
function updateVariationText(variationId, text) {
  const variation = variations.find(v => v.id === variationId);
  if (variation) {
    variation.text = text;
    updateVariationPreview();
  }
}

// Toggle photo selection for variation
function toggleVariationPhoto(variationId, photoId) {
  const variation = variations.find(v => v.id === variationId);
  if (!variation) return;
  
  const photoIndex = variation.photoIds.indexOf(photoId);
  if (photoIndex === -1) {
    // Check limit (max 10 photos per variation)
    if (variation.photoIds.length >= 10) {
      alert('Maximum 10 photos per variation');
      return;
    }
    variation.photoIds.push(photoId);
  } else {
    variation.photoIds.splice(photoIndex, 1);
  }
  
  renderVariations();
  updateVariationPreview();
}

// Render variations list
async function renderVariations() {
  const container = document.getElementById('variationsList');
  if (!container) return;
  
  if (variations.length === 0) {
    container.innerHTML = '<div class="empty-state-small">No variations added yet</div>';
    return;
  }
  
  // Get photos for photo selector
  let photos = [];
  try {
    photos = await photoManager.getPhotos();
  } catch (error) {
    console.error('Failed to get photos:', error);
  }
  
  container.innerHTML = variations.map((variation, index) => {
    const photoSelectorHTML = photos.length > 0 ? `
      <div class="variation-photos-section">
        <label class="variation-photos-label">Select Photos (max 10)</label>
        <div class="variation-photo-selector">
          ${photos.map(photo => {
            const isSelected = variation.photoIds.includes(photo.id);
            const delegatedCount = photo.delegatedAccounts && photo.delegatedAccounts.length > 0 
              ? photo.delegatedAccounts.length 
              : accounts.length;
            const delegationText = photo.delegatedAccounts && photo.delegatedAccounts.length > 0
              ? `${delegatedCount} account${delegatedCount !== 1 ? 's' : ''}`
              : 'All accounts';
            
            return `
              <div class="variation-photo-option ${isSelected ? 'selected' : ''}" 
                   onclick="toggleVariationPhoto('${variation.id}', '${photo.id}')"
                   title="${photo.filename} - Delegated to: ${delegationText}">
                <img src="data:${photo.mimeType};base64,${photo.thumbnail}" alt="${photo.filename}">
                <input type="checkbox" 
                       class="variation-photo-checkbox" 
                       ${isSelected ? 'checked' : ''}
                       onclick="event.stopPropagation(); toggleVariationPhoto('${variation.id}', '${photo.id}')">
                <div class="variation-photo-delegation">📋 ${delegationText}</div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    ` : '<div class="empty-state-small">No photos in pool. Upload photos above to attach them to variations.</div>';
    
    return `
      <div class="variation-item" data-variation-id="${variation.id}">
        <div class="variation-item-header">
          <span class="variation-number">Variation ${index + 1}</span>
          <button class="variation-remove-btn" onclick="removeVariation('${variation.id}')">Remove</button>
        </div>
        <textarea 
          class="variation-text-input" 
          placeholder="Enter post text for this variation..."
          onchange="updateVariationText('${variation.id}', this.value)"
        >${variation.text}</textarea>
        ${photoSelectorHTML}
      </div>
    `;
  }).join('');
}

// Update variation preview
async function updateVariationPreview() {
  const previewSection = document.getElementById('variationPreviewSection');
  const previewContainer = document.getElementById('variationPreviews');
  
  if (!previewSection || !previewContainer) return;
  
  // Show preview section if we have variations
  if (variations.length === 0) {
    previewSection.style.display = 'none';
    return;
  }
  
  previewSection.style.display = 'block';
  
  try {
    // Generate previews for first 3 variations
    const previews = await variationEngine.generatePreviews(variations, 3);
    
    previewContainer.innerHTML = previews.map((preview, index) => {
      const textDisplay = preview.text 
        ? `<div class="preview-text">${preview.text}</div>`
        : '<div class="preview-text empty">No text</div>';
      
      const photosDisplay = preview.photoCount > 0 
        ? `
          <div class="preview-photo-count">${preview.photoCount} photo${preview.photoCount !== 1 ? 's' : ''}</div>
          <div class="preview-photos">
            ${preview.thumbnails.map(thumb => 
              `<img src="data:image/jpeg;base64,${thumb}" class="preview-thumbnail" alt="Photo">`
            ).join('')}
            ${preview.photoCount > 3 ? `<div class="preview-photo-count">+${preview.photoCount - 3} more</div>` : ''}
          </div>
        `
        : '<div class="preview-no-photos">No photos</div>';
      
      return `
        <div class="variation-preview-card">
          <div class="preview-card-header">Variation ${index + 1}</div>
          ${textDisplay}
          ${photosDisplay}
        </div>
      `;
    }).join('');
    
  } catch (error) {
    console.error('Failed to generate variation previews:', error);
    previewContainer.innerHTML = '<div class="empty-state-small">Failed to generate previews</div>';
  }
}

// Show/hide variation config based on task type
function updateVariationVisibility(taskType) {
  const variationConfig = document.getElementById('variationConfig');
  if (variationConfig) {
    // Only show for post task type
    variationConfig.style.display = taskType === 'post' ? 'block' : 'none';
  }
}

// Photo selection strategies

/**
 * Assign photos to accounts based on strategy
 * @param {string} strategy - 'specific', 'random', or 'all'
 * @param {Array} accounts - Array of accounts
 * @param {Object} photoData - Photo configuration data
 * @returns {Promise<Map>} - Map of accountId to photoIds array
 */
async function assignPhotosToAccounts(strategy, accounts, photoData) {
  const assignments = new Map();
  
  if (strategy === 'specific') {
    // Assign specific photos to accounts (respecting delegation)
    const photoIds = photoData.photoIds || [];
    
    for (const account of accounts) {
      // Filter photos based on delegation
      const availablePhotoIds = [];
      for (const photoId of photoIds) {
        const photos = await photoManager.getPhotosForAccount(account.id);
        if (photos.some(p => p.id === photoId)) {
          availablePhotoIds.push(photoId);
        }
      }
      assignments.set(account.id, availablePhotoIds);
    }
  } else if (strategy === 'random') {
    // Randomly select photos for each account (respecting delegation)
    const count = photoData.randomPhotoCount || 1;
    
    for (const account of accounts) {
      const availablePhotos = await photoManager.getPhotosForAccount(account.id);
      const selectedPhotos = selectRandomPhotos(availablePhotos, count);
      assignments.set(account.id, selectedPhotos.map(p => p.id));
    }
  } else if (strategy === 'all') {
    // Assign all available photos to each account (respecting delegation)
    for (const account of accounts) {
      const availablePhotos = await photoManager.getPhotosForAccount(account.id);
      assignments.set(account.id, availablePhotos.map(p => p.id));
    }
  }
  
  return assignments;
}

/**
 * Select random photos from pool
 * @param {Array} photos - Array of photo objects
 * @param {number} count - Number of photos to select
 * @returns {Array} - Array of selected photo objects
 */
function selectRandomPhotos(photos, count) {
  const selected = [];
  const available = [...photos];
  const selectCount = Math.min(count, available.length);
  
  for (let i = 0; i < selectCount; i++) {
    const randomIndex = Math.floor(Math.random() * available.length);
    selected.push(available[randomIndex]);
    available.splice(randomIndex, 1);
  }
  
  return selected;
}

// Export for Node.js/Jest testing
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { 
    assignPhotosToAccounts, 
    selectRandomPhotos 
  };
}

// Make functions globally available
window.addVariation = addVariation;
window.removeVariation = removeVariation;
window.updateVariationText = updateVariationText;
window.toggleVariationPhoto = toggleVariationPhoto;
