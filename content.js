// Content script for Facebook automation with human-like behavior

// Human behavior simulation
const HumanBehavior = {
  // Random delay between min and max milliseconds
  randomDelay: (min, max) => {
    return new Promise(resolve => {
      const delay = Math.random() * (max - min) + min;
      setTimeout(resolve, delay);
    });
  },
  
  // Simulate human typing
  humanType: async (element, text, humanBehavior = true) => {
    element.focus();
    await HumanBehavior.randomDelay(100, 300);
    
    if (!humanBehavior) {
      element.value = text;
      element.dispatchEvent(new Event('input', { bubbles: true }));
      return;
    }
    
    for (let char of text) {
      element.value += char;
      element.dispatchEvent(new Event('input', { bubbles: true }));
      
      // Random typing speed (50-200ms per character)
      await HumanBehavior.randomDelay(50, 200);
      
      // Occasional longer pause (simulating thinking)
      if (Math.random() < 0.1) {
        await HumanBehavior.randomDelay(300, 800);
      }
    }
  },
  
  // Simulate mouse movement to element
  simulateMouseMove: async (element) => {
    const rect = element.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    
    // Dispatch mouse events
    element.dispatchEvent(new MouseEvent('mouseover', {
      bubbles: true,
      clientX: x,
      clientY: y
    }));
    
    await HumanBehavior.randomDelay(100, 300);
  },
  
  // Human-like click
  humanClick: async (element, humanBehavior = true) => {
    if (humanBehavior) {
      await HumanBehavior.simulateMouseMove(element);
      await HumanBehavior.randomDelay(200, 500);
    }
    
    element.click();
    await HumanBehavior.randomDelay(300, 700);
  },
  
  // Random scroll
  randomScroll: async () => {
    const scrollAmount = Math.random() * 300 + 100;
    window.scrollBy({
      top: scrollAmount,
      behavior: 'smooth'
    });
    await HumanBehavior.randomDelay(500, 1500);
  },
  
  // Wait for element with timeout
  waitForElement: (selector, timeout = 10000) => {
    return new Promise((resolve, reject) => {
      const startTime = Date.now();
      
      const checkElement = () => {
        const element = document.querySelector(selector);
        if (element) {
          resolve(element);
        } else if (Date.now() - startTime > timeout) {
          reject(new Error(`Element ${selector} not found within ${timeout}ms`));
        } else {
          setTimeout(checkElement, 100);
        }
      };
      
      checkElement();
    });
  }
};

// Listen for messages from background script
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'checkLogin') {
    checkLoginStatus().then(isLoggedIn => {
      sendResponse({ isLoggedIn });
    });
    return true;
  }
  
  if (message.action === 'login') {
    performLogin(message.email, message.password, message.humanBehavior)
      .then(() => sendResponse({ success: true }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }
  
  if (message.action === 'executeTask') {
    executeTask(message.taskType, message.taskData, message.settings)
      .then(() => sendResponse({ success: true }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }
});

// Check if user is logged in
async function checkLoginStatus() {
  // Check for common logged-in indicators
  const indicators = [
    '[aria-label="Your profile"]',
    '[data-testid="blue_bar_profile_link"]',
    'div[role="banner"] svg[aria-label="Your profile"]'
  ];
  
  for (const selector of indicators) {
    if (document.querySelector(selector)) {
      return true;
    }
  }
  
  return false;
}

// Perform login
async function performLogin(email, password, humanBehavior = true) {
  try {
    // Wait for login form
    const emailInput = await HumanBehavior.waitForElement('#email');
    const passwordInput = await HumanBehavior.waitForElement('#pass');
    const loginButton = await HumanBehavior.waitForElement('button[name="login"]');
    
    // Type email
    await HumanBehavior.humanType(emailInput, email, humanBehavior);
    await HumanBehavior.randomDelay(500, 1000);
    
    // Type password
    await HumanBehavior.humanType(passwordInput, password, humanBehavior);
    await HumanBehavior.randomDelay(500, 1000);
    
    // Click login
    await HumanBehavior.humanClick(loginButton, humanBehavior);
    
    // Wait for navigation
    await HumanBehavior.randomDelay(3000, 5000);
    
    return true;
  } catch (error) {
    console.error('Login error:', error);
    throw error;
  }
}

// Execute specific task
async function executeTask(taskType, taskData, settings) {
  const humanBehavior = settings.humanBehavior;
  
  try {
    switch (taskType) {
      case 'like':
        await executeLikeTask(taskData, humanBehavior);
        break;
      case 'post':
        await executePostTask(taskData, humanBehavior);
        break;
      case 'comment':
        await executeCommentTask(taskData, humanBehavior);
        break;
      case 'review':
        await executeReviewTask(taskData, humanBehavior);
        break;
      case 'profile':
        await executeProfileTask(taskData, humanBehavior);
        break;
      default:
        throw new Error(`Unknown task type: ${taskType}`);
    }
  } catch (error) {
    console.error('Task execution error:', error);
    throw error;
  }
}

// Execute like task
async function executeLikeTask(taskData, humanBehavior) {
  // Navigate to post if URL provided
  if (taskData.url || taskData.input) {
    const url = taskData.url || taskData.input;
    if (url.startsWith('http')) {
      window.location.href = url;
      await HumanBehavior.randomDelay(2000, 4000);
    }
  }
  
  // Find like button (multiple possible selectors)
  const likeSelectors = [
    '[aria-label="Like"]',
    '[aria-label="Like this"]',
    'div[role="button"][aria-label*="Like"]'
  ];
  
  for (const selector of likeSelectors) {
    const likeButton = document.querySelector(selector);
    if (likeButton && !likeButton.getAttribute('aria-pressed')) {
      if (humanBehavior) {
        await HumanBehavior.randomScroll();
      }
      await HumanBehavior.humanClick(likeButton, humanBehavior);
      break;
    }
  }
}

// Execute post task
async function executePostTask(taskData, humanBehavior) {
  // Find "What's on your mind" or post creation button
  const postSelectors = [
    '[aria-label="Create a post"]',
    '[placeholder*="What\'s on your mind"]',
    'div[role="button"][aria-label*="Create"]'
  ];
  
  let postButton;
  for (const selector of postSelectors) {
    postButton = document.querySelector(selector);
    if (postButton) break;
  }
  
  if (!postButton) {
    throw new Error('Post creation button not found');
  }
  
  await HumanBehavior.humanClick(postButton, humanBehavior);
  await HumanBehavior.randomDelay(1000, 2000);
  
  // Find text input in modal
  const textInput = await HumanBehavior.waitForElement('[aria-label="What\'s on your mind?"], [contenteditable="true"]');
  
  // Process spintax if enabled
  let postText = taskData.input;
  if (taskData.spintax) {
    postText = processSpintax(postText);
  }
  
  // Type post content
  await HumanBehavior.humanType(textInput, postText, humanBehavior);
  await HumanBehavior.randomDelay(1000, 2000);
  
  // Find and click Post button
  const submitButton = await HumanBehavior.waitForElement('[aria-label="Post"]');
  await HumanBehavior.humanClick(submitButton, humanBehavior);
}

// Execute comment task
async function executeCommentTask(taskData, humanBehavior) {
  // Navigate to post
  if (taskData.url) {
    window.location.href = taskData.url;
    await HumanBehavior.randomDelay(2000, 4000);
  }
  
  if (humanBehavior) {
    await HumanBehavior.randomScroll();
  }
  
  // Find comment input
  const commentInput = await HumanBehavior.waitForElement('[aria-label="Write a comment"], [placeholder*="Write a comment"]');
  
  // Process spintax if enabled
  let commentText = taskData.input;
  if (taskData.spintax) {
    commentText = processSpintax(commentText);
  }
  
  await HumanBehavior.humanClick(commentInput, humanBehavior);
  await HumanBehavior.humanType(commentInput, commentText, humanBehavior);
  await HumanBehavior.randomDelay(500, 1000);
  
  // Press Enter to submit
  commentInput.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
}

// Execute review task
async function executeReviewTask(taskData, humanBehavior) {
  // Navigate to page
  if (taskData.url) {
    window.location.href = taskData.url;
    await HumanBehavior.randomDelay(2000, 4000);
  }
  
  // Find review/rating section
  const reviewButton = await HumanBehavior.waitForElement('[aria-label*="Review"], [aria-label*="Rate"]');
  await HumanBehavior.humanClick(reviewButton, humanBehavior);
  await HumanBehavior.randomDelay(1000, 2000);
  
  // Select star rating
  const stars = document.querySelectorAll('[aria-label*="star"]');
  if (stars.length > 0 && taskData.rating) {
    const starIndex = parseInt(taskData.rating) - 1;
    if (stars[starIndex]) {
      await HumanBehavior.humanClick(stars[starIndex], humanBehavior);
    }
  }
  
  // Write review text
  const reviewInput = await HumanBehavior.waitForElement('textarea, [contenteditable="true"]');
  await HumanBehavior.humanType(reviewInput, taskData.input, humanBehavior);
  await HumanBehavior.randomDelay(1000, 2000);
  
  // Submit review
  const submitButton = document.querySelector('[aria-label="Post"], button[type="submit"]');
  if (submitButton) {
    await HumanBehavior.humanClick(submitButton, humanBehavior);
  }
}

// Execute profile edit task
async function executeProfileTask(taskData, humanBehavior) {
  // Navigate to profile edit page
  window.location.href = 'https://www.facebook.com/profile.php?sk=about';
  await HumanBehavior.randomDelay(2000, 4000);
  
  // This is a simplified version - actual implementation would need
  // to handle specific profile fields based on taskData.fields
  console.log('Profile edit task - fields:', taskData.fields);
  console.log('Profile edit task - values:', taskData.input);
  
  // Find edit buttons and update fields
  const editButtons = document.querySelectorAll('[aria-label="Edit"]');
  for (const button of editButtons) {
    // Implementation would go here based on specific fields
    break; // Placeholder
  }
}

// Process spintax: {option1|option2|option3}
function processSpintax(text) {
  return text.replace(/\{([^}]+)\}/g, (match, options) => {
    const choices = options.split('|');
    return choices[Math.floor(Math.random() * choices.length)];
  });
}

// Add some random mouse movements periodically for extra stealth
setInterval(() => {
  if (Math.random() < 0.3) {
    const x = Math.random() * window.innerWidth;
    const y = Math.random() * window.innerHeight;
    document.dispatchEvent(new MouseEvent('mousemove', {
      clientX: x,
      clientY: y,
      bubbles: true
    }));
  }
}, 5000);
