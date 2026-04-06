// Logs page functionality

let currentLogFilter = 'all';

// Add log entry
function addLog(type, message) {
  const container = document.getElementById('logsList');
  
  // Remove empty state if exists
  const emptyState = container.querySelector('.empty-state');
  if (emptyState) {
    emptyState.remove();
  }
  
  const time = new Date().toLocaleTimeString();
  const entry = document.createElement('div');
  entry.className = `log-entry ${type}`;
  entry.dataset.type = type;
  entry.innerHTML = `
    <span class="log-time">${time}</span>
    <span class="log-message">${message}</span>
  `;
  container.insertBefore(entry, container.firstChild);
  
  // Keep only last 100 logs
  while (container.children.length > 100) {
    container.removeChild(container.lastChild);
  }
  
  // Apply current filter
  applyLogFilter();
}

// Clear logs
function clearLogs() {
  const container = document.getElementById('logsList');
  container.innerHTML = '<div class="empty-state">No logs yet</div>';
  addLog('info', 'Logs cleared');
}

// Filter logs
function applyLogFilter() {
  const filter = currentLogFilter;
  const entries = document.querySelectorAll('.log-entry');
  
  entries.forEach(entry => {
    if (filter === 'all' || entry.dataset.type === filter) {
      entry.style.display = 'flex';
    } else {
      entry.style.display = 'none';
    }
  });
}

// Setup logs page event listeners
function setupLogsPage() {
  const clearBtn = document.getElementById('clearLogs');
  if (clearBtn) {
    clearBtn.addEventListener('click', clearLogs);
  }
  
  const filterSelect = document.getElementById('logFilter');
  if (filterSelect) {
    filterSelect.addEventListener('change', (e) => {
      currentLogFilter = e.target.value;
      applyLogFilter();
    });
  }
}
