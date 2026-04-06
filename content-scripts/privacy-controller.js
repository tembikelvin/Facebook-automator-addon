// PrivacyController - Content script component for managing Facebook privacy settings

class PrivacyController {
  constructor() {
    this.retryAttempts = 3;
    this.baseBackoffDelay = 1000; // 1 second
  }

  /**
   * Change account privacy (public/private)
   * @param {string} privacyLevel - 'public' or 'private'
   * @param {boolean} humanBehavior - Enable human-like delays
   * @returns {Promise<void>}
   */
  async setAccountPrivacy(privacyLevel, humanBehavior = true) {
    if (humanBehavior) {
      await this._randomDelay(3000, 8000);
    }

    // Navigate to privacy settings
    await this.navigateToPrivacySettings();

    if (humanBehavior) {
      await this._randomDelay(2000, 4000);
    }

    // Locate account privacy control with fallback selectors
    const privacyControl = await this.locateWithFallback([
      '[aria-label="Account privacy"]',
      '[data-testid="privacy-setting-account"]',
      'div[role="radiogroup"] input[value="' + privacyLevel + '"]',
      'select[name="privacy"]'
    ], 10000);

    if (!privacyControl) {
      throw new Error('Account privacy control not found');
    }

    if (humanBehavior) {
      await this._simulateMouseMove(privacyControl);
      await this._randomDelay(200, 500);
    }

    // Set privacy level
    if (privacyControl.tagName === 'SELECT') {
      privacyControl.value = privacyLevel;
      privacyControl.dispatchEvent(new Event('change', { bubbles: true }));
    } else if (privacyControl.tagName === 'INPUT') {
      privacyControl.click();
    } else {
      // For button/div elements
      privacyControl.click();
    }

    if (humanBehavior) {
      await this._randomDelay(1000, 2000);
    }

    // Save changes if there's a save button
    await this._saveChanges(humanBehavior);
  }

  /**
   * Configure visibility settings
   * @param {VisibilitySettings} settings - Visibility configuration
   * @param {boolean} humanBehavior - Enable human-like delays
   * @returns {Promise<SettingResult[]>} - Results for each setting
   */
  async setVisibilitySettings(settings, humanBehavior = true) {
    const results = [];

    if (humanBehavior) {
      await this._randomDelay(3000, 8000);
    }

    // Navigate to privacy settings
    await this.navigateToPrivacySettings();

    if (humanBehavior) {
      await this._randomDelay(2000, 4000);
    }

    // Process profile visibility
    if (settings.profileVisibility) {
      const result = await this._setVisibilitySetting(
        'profileVisibility',
        settings.profileVisibility,
        [
          '[aria-label="Who can see your profile"]',
          '[data-testid="profile-visibility"]',
          'div:has-text("Who can see your profile") select',
          'select[name="profile_visibility"]'
        ],
        humanBehavior
      );
      results.push(result);
    }

    // Process posts visibility
    if (settings.postsVisibility) {
      const result = await this._setVisibilitySetting(
        'postsVisibility',
        settings.postsVisibility,
        [
          '[aria-label="Who can see your posts"]',
          '[data-testid="posts-visibility"]',
          'div:has-text("Who can see your posts") select',
          'select[name="posts_visibility"]'
        ],
        humanBehavior
      );
      results.push(result);
    }

    // Process friends list visibility
    if (settings.friendsListVisibility) {
      const result = await this._setVisibilitySetting(
        'friendsListVisibility',
        settings.friendsListVisibility,
        [
          '[aria-label="Who can see your friends list"]',
          '[data-testid="friends-list-visibility"]',
          'div:has-text("Who can see your friends list") select',
          'select[name="friends_list_visibility"]'
        ],
        humanBehavior
      );
      results.push(result);
    }

    // Save all changes
    await this._saveChanges(humanBehavior);

    return results;
  }

  /**
   * Configure interaction privacy controls
   * @param {InteractionSettings} settings - Interaction configuration
   * @param {boolean} humanBehavior - Enable human-like delays
   * @returns {Promise<SettingResult[]>} - Results for each setting
   */
  async setInteractionSettings(settings, humanBehavior = true) {
    const results = [];

    if (humanBehavior) {
      await this._randomDelay(3000, 8000);
    }

    // Navigate to privacy settings
    await this.navigateToPrivacySettings();

    if (humanBehavior) {
      await this._randomDelay(2000, 4000);
    }

    // Process who can tag
    if (settings.whoCanTag) {
      const result = await this._setInteractionSetting(
        'whoCanTag',
        settings.whoCanTag,
        [
          '[aria-label="Who can tag you"]',
          '[data-testid="who-can-tag"]',
          'div:has-text("Who can tag you") select',
          'select[name="who_can_tag"]'
        ],
        humanBehavior
      );
      results.push(result);
    }

    // Process who can message
    if (settings.whoCanMessage) {
      const result = await this._setInteractionSetting(
        'whoCanMessage',
        settings.whoCanMessage,
        [
          '[aria-label="Who can send you messages"]',
          '[data-testid="who-can-message"]',
          'div:has-text("Who can send you messages") select',
          'select[name="who_can_message"]'
        ],
        humanBehavior
      );
      results.push(result);
    }

    // Process who can send friend requests
    if (settings.whoCanSendFriendRequests) {
      const result = await this._setInteractionSetting(
        'whoCanSendFriendRequests',
        settings.whoCanSendFriendRequests,
        [
          '[aria-label="Who can send you friend requests"]',
          '[data-testid="who-can-send-friend-requests"]',
          'div:has-text("Who can send you friend requests") select',
          'select[name="who_can_send_friend_requests"]'
        ],
        humanBehavior
      );
      results.push(result);
    }

    // Save all changes
    await this._saveChanges(humanBehavior);

    return results;
  }

  /**
   * Update profile bio
   * @param {string} bioText - New bio text (max 101 chars)
   * @param {boolean} humanBehavior - Enable human-like delays
   * @returns {Promise<void>}
   */
  async updateBio(bioText, humanBehavior = true) {
    if (bioText.length > 101) {
      throw new Error('Bio text exceeds 101 character limit');
    }

    if (humanBehavior) {
      await this._randomDelay(3000, 8000);
    }

    // Navigate to profile edit page
    if (!window.location.href.includes('/profile.php') && !window.location.href.includes('/me')) {
      window.location.href = 'https://www.facebook.com/me';
      await this._randomDelay(2000, 4000);
    }

    // Locate edit profile button
    const editButton = await this.locateWithFallback([
      '[aria-label="Edit profile"]',
      '[data-testid="edit-profile-button"]',
      'a[href*="edit"]',
      'div[role="button"]:has-text("Edit profile")'
    ], 10000);

    if (!editButton) {
      throw new Error('Edit profile button not found');
    }

    if (humanBehavior) {
      await this._simulateMouseMove(editButton);
      await this._randomDelay(200, 500);
    }

    editButton.click();
    await this._randomDelay(2000, 4000);

    // Locate bio input field
    const bioInput = await this.locateWithFallback([
      '[aria-label="Bio"]',
      '[data-testid="bio-input"]',
      'textarea[name="bio"]',
      'textarea[placeholder*="bio" i]'
    ], 10000);

    if (!bioInput) {
      throw new Error('Bio input field not found');
    }

    if (humanBehavior) {
      await this._simulateMouseMove(bioInput);
      await this._randomDelay(200, 500);
    }

    // Clear existing bio
    bioInput.focus();
    bioInput.select();
    bioInput.value = '';
    bioInput.dispatchEvent(new Event('input', { bubbles: true }));

    if (humanBehavior) {
      await this._randomDelay(500, 1000);
    }

    // Type new bio with human-like delays
    if (humanBehavior) {
      await this._typeText(bioInput, bioText);
    } else {
      bioInput.value = bioText;
      bioInput.dispatchEvent(new Event('input', { bubbles: true }));
    }

    // Save changes
    await this._saveChanges(humanBehavior);
  }

  /**
   * Navigate to privacy settings page
   * @returns {Promise<void>}
   */
  async navigateToPrivacySettings() {
    const privacyUrl = 'https://www.facebook.com/settings?tab=privacy';
    
    if (!window.location.href.includes('/settings')) {
      window.location.href = privacyUrl;
      await this._randomDelay(2000, 4000);
    }
  }

  /**
   * Locate element with fallback selectors and exponential backoff
   * @param {string[]} selectors - Array of selectors to try
   * @param {number} timeout - Total timeout for all attempts
   * @returns {Promise<Element>} - Located element
   */
  async locateWithFallback(selectors, timeout = 10000) {
    const timeoutPerSelector = timeout / selectors.length;

    for (const selector of selectors) {
      let attempt = 0;

      while (attempt < this.retryAttempts) {
        try {
          const element = await this._waitForElement(
            selector,
            timeoutPerSelector / this.retryAttempts
          );
          
          if (element) {
            return element;
          }
        } catch (e) {
          attempt++;
          
          if (attempt < this.retryAttempts) {
            // Exponential backoff: 2^attempt * baseDelay
            const backoffDelay = Math.pow(2, attempt) * this.baseBackoffDelay;
            await this._delay(backoffDelay);
          }
        }
      }
    }

    return null;
  }

  // Private helper methods

  /**
   * Set a visibility setting
   * @private
   */
  async _setVisibilitySetting(settingName, value, selectors, humanBehavior) {
    try {
      const control = await this.locateWithFallback(selectors, 10000);

      if (!control) {
        return {
          setting: settingName,
          success: false,
          error: 'Control not found'
        };
      }

      if (humanBehavior) {
        await this._simulateMouseMove(control);
        await this._randomDelay(200, 500);
      }

      // Set value
      if (control.tagName === 'SELECT') {
        control.value = value;
        control.dispatchEvent(new Event('change', { bubbles: true }));
      } else {
        control.click();
        await this._randomDelay(500, 1000);
        
        // Find and click the option
        const option = await this._waitForElement(
          `[role="option"][data-value="${value}"], [role="menuitem"]:has-text("${value}")`,
          3000
        );
        
        if (option) {
          option.click();
        }
      }

      if (humanBehavior) {
        await this._randomDelay(1000, 2000);
      }

      return {
        setting: settingName,
        success: true
      };
    } catch (error) {
      return {
        setting: settingName,
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Set an interaction setting
   * @private
   */
  async _setInteractionSetting(settingName, value, selectors, humanBehavior) {
    try {
      const control = await this.locateWithFallback(selectors, 10000);

      if (!control) {
        return {
          setting: settingName,
          success: false,
          error: 'Control not found'
        };
      }

      if (humanBehavior) {
        await this._simulateMouseMove(control);
        await this._randomDelay(200, 500);
      }

      // Set value
      if (control.tagName === 'SELECT') {
        control.value = value;
        control.dispatchEvent(new Event('change', { bubbles: true }));
      } else {
        control.click();
        await this._randomDelay(500, 1000);
        
        // Find and click the option
        const option = await this._waitForElement(
          `[role="option"][data-value="${value}"], [role="menuitem"]:has-text("${value}")`,
          3000
        );
        
        if (option) {
          option.click();
        }
      }

      if (humanBehavior) {
        await this._randomDelay(1000, 2000);
      }

      return {
        setting: settingName,
        success: true
      };
    } catch (error) {
      return {
        setting: settingName,
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Save changes
   * @private
   */
  async _saveChanges(humanBehavior) {
    try {
      const saveButton = await this.locateWithFallback([
        '[aria-label="Save"]',
        '[data-testid="save-button"]',
        'button:has-text("Save")',
        'button[type="submit"]'
      ], 5000);

      if (saveButton) {
        if (humanBehavior) {
          await this._simulateMouseMove(saveButton);
          await this._randomDelay(200, 500);
        }

        saveButton.click();

        if (humanBehavior) {
          await this._randomDelay(1000, 2000);
        }
      }
    } catch (e) {
      // Save button might not be present (auto-save)
    }
  }

  /**
   * Wait for element to appear
   * @private
   */
  async _waitForElement(selector, timeout = 10000) {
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

  /**
   * Random delay between min and max milliseconds
   * @private
   */
  async _randomDelay(min, max) {
    const delay = Math.random() * (max - min) + min;
    return this._delay(delay);
  }

  /**
   * Fixed delay
   * @private
   */
  async _delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Simulate mouse movement to element
   * @private
   */
  async _simulateMouseMove(element) {
    const rect = element.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;

    element.dispatchEvent(new MouseEvent('mouseover', {
      bubbles: true,
      clientX: x,
      clientY: y
    }));

    await this._randomDelay(100, 300);
  }

  /**
   * Type text with human-like delays
   * @private
   */
  async _typeText(element, text) {
    for (const char of text) {
      element.value += char;
      element.dispatchEvent(new Event('input', { bubbles: true }));
      await this._randomDelay(50, 150);
    }
  }
}

// Export for use in content scripts and tests
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { PrivacyController };
}
