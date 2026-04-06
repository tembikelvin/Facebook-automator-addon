// Accounts page functionality

// Render accounts list
function renderAccounts(searchTerm = '') {
  const container = document.getElementById('accountsList');
  const filtered = accounts.filter(acc => 
    acc.email.toLowerCase().includes(searchTerm.toLowerCase())
  );
  
  if (filtered.length === 0) {
    container.innerHTML = '<div class="empty-state">No accounts found</div>';
    return;
  }
  
  container.innerHTML = filtered.map(account => `
    <div class="account-item" data-id="${account.id}">
      <input type="checkbox" class="account-checkbox" ${account.selected ? 'checked' : ''} onchange="toggleAccountSelection('${account.id}')">
      <div class="account-info">
        <div class="account-email">${account.email}</div>
        <div class="account-status ${account.status}">${account.status}</div>
      </div>
      <div class="account-actions">
        <button class="icon-btn" onclick="editAccount('${account.id}')" title="Edit">✏️</button>
        <button class="icon-btn" onclick="deleteAccount('${account.id}')" title="Delete">🗑️</button>
      </div>
    </div>
  `).join('');
  
  updateBulkActions();
}

// Toggle account selection
window.toggleAccountSelection = function(id) {
  const account = accounts.find(a => a.id === id);
  if (account) {
    account.selected = !account.selected;
    saveData();
    updateBulkActions();
  }
};

// Update bulk actions visibility
function updateBulkActions() {
  const selectedCount = accounts.filter(a => a.selected).length;
  const bulkActions = document.getElementById('bulkActions');
  const selectedCountEl = document.getElementById('selectedCount');
  
  if (selectedCount > 0) {
    bulkActions.style.display = 'flex';
    selectedCountEl.textContent = `${selectedCount} selected`;
  } else {
    bulkActions.style.display = 'none';
  }
}

// Save new account
async function saveNewAccount() {
  const email = document.getElementById('accountEmail').value.trim();
  const password = document.getElementById('accountPassword').value;
  const proxy = document.getElementById('accountProxy').value.trim();
  const notes = document.getElementById('accountNotes').value.trim();
  
  if (!email || !password) {
    alert('Email and password are required');
    return;
  }
  
  if (accounts.length >= 100) {
    alert('Maximum 100 accounts allowed');
    return;
  }
  
  const account = {
    id: Date.now().toString(),
    email,
    password,
    proxy,
    notes,
    status: 'idle',
    lastUsed: null,
    selected: false
  };
  
  accounts.push(account);
  await saveData();
  renderAccounts();
  updateCounts();
  
  // Clear form and close modal
  document.getElementById('accountEmail').value = '';
  document.getElementById('accountPassword').value = '';
  document.getElementById('accountProxy').value = '';
  document.getElementById('accountNotes').value = '';
  document.getElementById('addAccountModal').classList.remove('active');
  
  addLog('success', `Account added: ${email}`);
}

// Import accounts from CSV
function importAccounts() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.csv';
  input.onchange = async (e) => {
    const file = e.target.files[0];
    const text = await file.text();
    const lines = text.split('\n').filter(line => line.trim());
    
    let imported = 0;
    for (const line of lines) {
      if (accounts.length >= 100) break;
      
      const [email, password, proxy, notes] = line.split(',').map(s => s.trim());
      if (email && password) {
        accounts.push({
          id: Date.now().toString() + imported,
          email,
          password,
          proxy: proxy || '',
          notes: notes || '',
          status: 'idle',
          lastUsed: null,
          selected: false
        });
        imported++;
      }
    }
    
    await saveData();
    renderAccounts();
    updateCounts();
    addLog('success', `Imported ${imported} accounts`);
  };
  input.click();
}

// Export accounts to CSV
function exportAccounts() {
  const csv = accounts.map(acc => 
    `${acc.email},${acc.password},${acc.proxy || ''},${acc.notes || ''}`
  ).join('\n');
  
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `fb-accounts-${Date.now()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  
  addLog('info', `Exported ${accounts.length} accounts`);
}

// Delete account
window.deleteAccount = async function(id) {
  if (confirm('Delete this account?')) {
    accounts = accounts.filter(a => a.id !== id);
    await saveData();
    renderAccounts();
    updateCounts();
    addLog('info', 'Account deleted');
  }
};

// Edit account
window.editAccount = function(id) {
  const account = accounts.find(a => a.id === id);
  if (account) {
    // Populate modal with existing data
    document.getElementById('accountEmail').value = account.email;
    document.getElementById('accountPassword').value = account.password;
    document.getElementById('accountProxy').value = account.proxy || '';
    document.getElementById('accountNotes').value = account.notes || '';
    
    // Change save button to update
    const saveBtn = document.getElementById('saveAccount');
    saveBtn.textContent = 'Update';
    saveBtn.onclick = async () => {
      account.email = document.getElementById('accountEmail').value.trim();
      account.password = document.getElementById('accountPassword').value;
      account.proxy = document.getElementById('accountProxy').value.trim();
      account.notes = document.getElementById('accountNotes').value.trim();
      
      await saveData();
      renderAccounts();
      document.getElementById('addAccountModal').classList.remove('active');
      
      // Reset button
      saveBtn.textContent = 'Save';
      saveBtn.onclick = saveNewAccount;
      
      addLog('success', `Account updated: ${account.email}`);
    };
    
    document.getElementById('addAccountModal').classList.add('active');
  }
};

// Select all accounts
function selectAllAccounts() {
  accounts.forEach(acc => acc.selected = true);
  saveData();
  renderAccounts();
}

// Deselect all accounts
function deselectAllAccounts() {
  accounts.forEach(acc => acc.selected = false);
  saveData();
  renderAccounts();
}

// Delete selected accounts
async function deleteSelectedAccounts() {
  const selectedCount = accounts.filter(a => a.selected).length;
  if (confirm(`Delete ${selectedCount} selected accounts?`)) {
    accounts = accounts.filter(a => !a.selected);
    await saveData();
    renderAccounts();
    updateCounts();
    addLog('warning', `Deleted ${selectedCount} accounts`);
  }
}

// Setup accounts page event listeners
function setupAccountsPage() {
  console.log('Setting up accounts page');
  
  const addAccountBtn = document.getElementById('addAccount');
  console.log('Add account button:', addAccountBtn);
  
  if (addAccountBtn) {
    addAccountBtn.addEventListener('click', () => {
      console.log('Add account clicked');
      // Reset form
      document.getElementById('accountEmail').value = '';
      document.getElementById('accountPassword').value = '';
      document.getElementById('accountProxy').value = '';
      document.getElementById('accountNotes').value = '';
      
      // Reset save button
      const saveBtn = document.getElementById('saveAccount');
      saveBtn.textContent = 'Save';
      saveBtn.onclick = saveNewAccount;
      
      document.getElementById('addAccountModal').classList.add('active');
    });
  } else {
    console.error('Add account button not found!');
  }
  
  const importBtn = document.getElementById('importAccounts');
  if (importBtn) {
    importBtn.addEventListener('click', importAccounts);
  }
  
  const exportBtn = document.getElementById('exportAccounts');
  if (exportBtn) {
    exportBtn.addEventListener('click', exportAccounts);
  }
  
  const searchInput = document.getElementById('searchAccounts');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      renderAccounts(e.target.value);
    });
  }
  
  const selectAllBtn = document.getElementById('selectAll');
  if (selectAllBtn) {
    selectAllBtn.addEventListener('click', selectAllAccounts);
  }
  
  const deselectAllBtn = document.getElementById('deselectAll');
  if (deselectAllBtn) {
    deselectAllBtn.addEventListener('click', deselectAllAccounts);
  }
  
  const deleteSelectedBtn = document.getElementById('deleteSelected');
  if (deleteSelectedBtn) {
    deleteSelectedBtn.addEventListener('click', deleteSelectedAccounts);
  }
  
  console.log('Accounts page setup complete');
}
