// Main application logic

// Global state
let accounts = [];
let activeSessions = [];
let settings = {
  actionDelay: 3,
  delayVariance: 2,
  maxTabs: 5,
  humanBehavior: true,
  randomScroll: true,
  mouseMovement: true,
  proxyEnabled: false,
  proxyFormat: 'http',
  stopOnError: true,
  skipBannedAccounts: true
};
let isTaskRunning = false;

console.log('App.js loaded');

// Load page HTML files
async function loadPages() {
  const pages = ['accounts', 'tasks', 'settings', 'logs'];
  const container = document.getElementById('pagesContainer');
  
  for (const page of pages) {
    try {
      const response = await fetch(chrome.runtime.getURL(`pages/${page}.html`));
      const html = await response.text();
      container.innerHTML += html;
    } catch (error) {
      console.error(`Error loading ${page}:`, error);
    }
  }
}

// Initialize application
document.addEventListener('DOMContentLoaded', async () => {
  console.log('DOMContentLoaded fired');
  try {
    await loadPages();
    console.log('Pages loaded');
    
    await loadData();
    console.log('Data loaded:', accounts.length, 'accounts');
    
    setupNavigation();
    console.log('Navigation setup complete');
    
    setupModal();
    console.log('Modal setup complete');
    
    setupAllPages();
    console.log('All pages setup complete');
    
    renderAccounts();
    renderSessions();
    updateCounts();
    loadSettingsUI();
    
    // Restore last active page
    restoreActivePage();
    
    console.log('Initialization complete');
  } catch (error) {
    console.error('Initialization error:', error);
  }
});

// Save active page before popup closes
window.addEventListener('beforeunload', () => {
  const activePage = document.querySelector('.nav-item.active');
  if (activePage) {
    const pageId = activePage.dataset.page;
    chrome.storage.local.set({ lastActivePage: pageId });
  }
});

// Restore last active page
function restoreActivePage() {
  chrome.storage.local.get(['lastActivePage'], (data) => {
    if (data && data.lastActivePage) {
      const navItem = document.querySelector(`.nav-item[data-page="${data.lastActivePage}"]`);
      if (navItem) {
        navItem.click();
      }
    }
  });
}

// Load data from storage
function loadData() {
  return new Promise((resolve) => {
    chrome.storage.local.get(['accounts', 'settings'], (data) => {
      if (data && data.accounts) {
        accounts = data.accounts;
      } else {
        accounts = [];
      }
      
      if (data && data.settings) {
        settings = { ...settings, ...data.settings };
      }
      
      console.log('Loaded accounts:', accounts.length);
      resolve();
    });
  });
}

// Save data to storage
function saveData() {
  return new Promise((resolve) => {
    chrome.storage.local.set({ accounts, settings }, () => {
      console.log('Data saved');
      resolve();
    });
  });
}

// Setup navigation
function setupNavigation() {
  const navItems = document.querySelectorAll('.nav-item');
  const pages = document.querySelectorAll('.page');
  
  navItems.forEach(item => {
    item.addEventListener('click', () => {
      const targetPage = item.dataset.page;
      
      // Update active nav item
      navItems.forEach(i => i.classList.remove('active'));
      item.classList.add('active');
      
      // Update active page
      pages.forEach(p => p.classList.remove('active'));
      const page = document.getElementById(`page-${targetPage}`);
      if (page) {
        page.classList.add('active');
      }
    });
  });
}

// Setup modal
function setupModal() {
  // Close modal buttons
  document.querySelectorAll('.close-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.getElementById('addAccountModal').classList.remove('active');
    });
  });
  
  // Save account button
  document.getElementById('saveAccount').addEventListener('click', saveNewAccount);
  
  // Close modal on outside click
  document.getElementById('addAccountModal').addEventListener('click', (e) => {
    if (e.target.id === 'addAccountModal') {
      document.getElementById('addAccountModal').classList.remove('active');
    }
  });
}

// Setup all page event listeners
function setupAllPages() {
  setupAccountsPage();
  setupTasksPage();
  setupSettingsPage();
  setupLogsPage();
}

// Update counts
function updateCounts() {
  document.getElementById('accountCount').textContent = `${accounts.length}/100`;
  document.getElementById('navAccountCount').textContent = accounts.length;
  document.getElementById('sessionCount').textContent = `${activeSessions.length}/${settings.maxTabs}`;
  document.getElementById('activeCount').textContent = `${activeSessions.length}/${settings.maxTabs}`;
}

// Random delay helper
function randomDelay(base, variance) {
  const delay = (base + (Math.random() * variance * 2 - variance)) * 1000;
  return new Promise(resolve => setTimeout(resolve, delay));
}

// Listen for messages from background
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'taskComplete') {
    addLog('success', `Task completed for ${message.email}`);
    const account = accounts.find(a => a.email === message.email);
    if (account) {
      account.status = 'completed';
      account.lastUsed = new Date().toISOString();
      saveData();
      renderAccounts();
    }
  } else if (message.action === 'taskError') {
    addLog('error', `Error for ${message.email}: ${message.error}`);
    const account = accounts.find(a => a.email === message.email);
    if (account) {
      account.status = 'error';
      saveData();
      renderAccounts();
    }
  }
});
