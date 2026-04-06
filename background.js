// Background service worker
let activeTabs = new Map();

// Listen for extension installation
chrome.runtime.onInstalled.addListener(() => {
  console.log('FB Account Manager installed');
});

// Listen for messages from sidebar
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'executeTask') {
    executeTask(message.account, message.taskType, message.taskData, message.settings)
      .then(result => sendResponse({ success: true, result }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true; // Keep channel open for async response
  }
});

// Execute task for an account
async function executeTask(account, taskType, taskData, settings) {
  try {
    // Create new tab for this account
    const tab = await chrome.tabs.create({
      url: 'https://www.facebook.com',
      active: false
    });
    
    activeTabs.set(tab.id, { account, taskType, taskData, settings });
    
    // Wait for tab to load
    await waitForTabLoad(tab.id);
    
    // Check if already logged in
    const isLoggedIn = await checkLoginStatus(tab.id);
    
    if (!isLoggedIn) {
      // Perform login
      await performLogin(tab.id, account, settings);
    }
    
    // Execute the specific task
    await executeSpecificTask(tab.id, taskType, taskData, settings);
    
    // Notify sidebar of completion
    chrome.runtime.sendMessage({
      action: 'taskComplete',
      email: account.email
    });
    
    // Close tab after delay
    await delay(2000);
    chrome.tabs.remove(tab.id);
    activeTabs.delete(tab.id);
    
    return { success: true };
  } catch (error) {
    console.error('Task execution error:', error);
    
    // Notify sidebar of error
    chrome.runtime.sendMessage({
      action: 'taskError',
      email: account.email,
      error: error.message
    });
    
    throw error;
  }
}

// Wait for tab to load
function waitForTabLoad(tabId) {
  return new Promise((resolve) => {
    chrome.tabs.onUpdated.addListener(function listener(updatedTabId, info) {
      if (updatedTabId === tabId && info.status === 'complete') {
        chrome.tabs.onUpdated.removeListener(listener);
        resolve();
      }
    });
  });
}

// Check if user is logged in
async function checkLoginStatus(tabId) {
  try {
    const result = await chrome.tabs.sendMessage(tabId, {
      action: 'checkLogin'
    });
    return result.isLoggedIn;
  } catch (error) {
    return false;
  }
}

// Perform login
async function performLogin(tabId, account, settings) {
  // Navigate to login page if needed
  await chrome.tabs.update(tabId, { url: 'https://www.facebook.com/login' });
  await delay(2000);
  
  // Send login credentials to content script
  await chrome.tabs.sendMessage(tabId, {
    action: 'login',
    email: account.email,
    password: account.password,
    humanBehavior: settings.humanBehavior
  });
  
  // Wait for login to complete
  await delay(5000);
}

// Execute specific task
async function executeSpecificTask(tabId, taskType, taskData, settings) {
  await chrome.tabs.sendMessage(tabId, {
    action: 'executeTask',
    taskType,
    taskData,
    settings
  });
  
  // Wait for task completion
  await delay(3000);
}

// Helper delay function
function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Clean up on tab close
chrome.tabs.onRemoved.addListener((tabId) => {
  activeTabs.delete(tabId);
});
