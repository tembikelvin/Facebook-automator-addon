// Settings page functionality

// Load settings into UI
function loadSettingsUI() {
  document.getElementById('actionDelay').value = settings.actionDelay;
  document.getElementById('delayVariance').value = settings.delayVariance;
  document.getElementById('maxTabs').value = settings.maxTabs;
  document.getElementById('humanBehavior').checked = settings.humanBehavior;
  document.getElementById('randomScroll').checked = settings.randomScroll !== false;
  document.getElementById('mouseMovement').checked = settings.mouseMovement !== false;
  document.getElementById('proxyEnabled').checked = settings.proxyEnabled;
  document.getElementById('proxyFormat').value = settings.proxyFormat || 'http';
  document.getElementById('stopOnError').checked = settings.stopOnError !== false;
  document.getElementById('skipBannedAccounts').checked = settings.skipBannedAccounts !== false;
}

// Save settings
async function saveSettings() {
  settings.actionDelay = parseInt(document.getElementById('actionDelay').value);
  settings.delayVariance = parseInt(document.getElementById('delayVariance').value);
  settings.maxTabs = parseInt(document.getElementById('maxTabs').value);
  settings.humanBehavior = document.getElementById('humanBehavior').checked;
  settings.randomScroll = document.getElementById('randomScroll').checked;
  settings.mouseMovement = document.getElementById('mouseMovement').checked;
  settings.proxyEnabled = document.getElementById('proxyEnabled').checked;
  settings.proxyFormat = document.getElementById('proxyFormat').value;
  settings.stopOnError = document.getElementById('stopOnError').checked;
  settings.skipBannedAccounts = document.getElementById('skipBannedAccounts').checked;
  
  await saveData();
  addLog('success', 'Settings saved');
  
  // Show feedback
  const btn = document.getElementById('saveSettings');
  const originalText = btn.textContent;
  btn.textContent = '✓ Saved!';
  btn.classList.add('btn-success');
  btn.classList.remove('btn-primary');
  
  setTimeout(() => {
    btn.textContent = originalText;
    btn.classList.remove('btn-success');
    btn.classList.add('btn-primary');
  }, 2000);
}

// Setup settings page event listeners
function setupSettingsPage() {
  const saveBtn = document.getElementById('saveSettings');
  if (saveBtn) {
    saveBtn.addEventListener('click', saveSettings);
  }
}
