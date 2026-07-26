/**
 * Conscious Action & Choice Tracker
 * Pure Vanilla JavaScript implementation with LocalStorage persistence.
 */

// Global State
const state = {
  currentDate: getFormattedDate(new Date()),
  entries: [],
  searchQuery: '',
  selectedChoiceId: null,
  onboardingDismissed: false
};

// Storage Keys
const STORAGE_KEYS = {
  ENTRIES: 'mindful_choices_entries_v1',
  BANNER: 'mindful_choices_banner_dismissed'
};

// Seed Data for First-Time Users
const SAMPLE_ENTRIES = [
  {
    id: 'sample-1',
    date: getFormattedDate(new Date()),
    time: '08:15',
    action: 'Chose a 15-minute morning meditation instead of opening work emails in bed',
    reflection: 'Started the day feeling grounded and clear-headed rather than anxious about tasks.',
    impact: '🧘 Grounding',
    createdAt: Date.now() - 3600000 * 3
  },
  {
    id: 'sample-2',
    date: getFormattedDate(new Date()),
    time: '12:45',
    action: 'Stepped outside for a mindful lunch break away from my screen',
    reflection: 'Noticed the cool fresh breeze and gave my eyes a much-needed rest.',
    impact: '⚡ Energizing',
    createdAt: Date.now() - 3600000 * 2
  },
  {
    id: 'sample-3',
    date: getFormattedDate(new Date()),
    time: '16:00',
    action: 'Paused for 3 deep breaths before responding to an urgent message',
    reflection: 'Allowed me to respond thoughtfully instead of reacting impulsively.',
    impact: '💡 Insightful',
    createdAt: Date.now() - 3600000 * 1
  }
];

// DOM Elements Initialization
document.addEventListener('DOMContentLoaded', () => {
  initStorage();
  bindEvents();
  render();
});

// Initialize LocalStorage Data
function initStorage() {
  const rawEntries = localStorage.getItem(STORAGE_KEYS.ENTRIES);
  if (!rawEntries) {
    state.entries = SAMPLE_ENTRIES;
    saveEntries();
  } else {
    try {
      state.entries = JSON.parse(rawEntries);
    } catch (e) {
      console.error('Error parsing stored entries', e);
      state.entries = SAMPLE_ENTRIES;
    }
  }

  state.onboardingDismissed = localStorage.getItem(STORAGE_KEYS.BANNER) === 'true';
}

function saveEntries() {
  localStorage.setItem(STORAGE_KEYS.ENTRIES, JSON.stringify(state.entries));
}

// Utility: Format Date string YYYY-MM-DD
function getFormattedDate(dateObj) {
  const year = dateObj.getFullYear();
  const month = String(dateObj.getMonth() + 1).padStart(2, '0');
  const day = String(dateObj.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Utility: Friendly Date Label
function getFriendlyDateLabel(dateStr) {
  const today = getFormattedDate(new Date());
  const dateObj = new Date(dateStr + 'T00:00:00');
  
  const yesterdayObj = new Date();
  yesterdayObj.setDate(yesterdayObj.getDate() - 1);
  const yesterday = getFormattedDate(yesterdayObj);

  const tomorrowObj = new Date();
  tomorrowObj.setDate(tomorrowObj.getDate() + 1);
  const tomorrow = getFormattedDate(tomorrowObj);

  if (dateStr === today) return 'Today';
  if (dateStr === yesterday) return 'Yesterday';
  if (dateStr === tomorrow) return 'Tomorrow';

  return dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

// Format 24h time to 12h AM/PM format
function format12HourTime(timeStr) {
  if (!timeStr) return '';
  const [hours, minutes] = timeStr.split(':');
  let h = parseInt(hours, 10);
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${minutes} ${ampm}`;
}

// Event Bindings
function bindEvents() {
  // Banner Dismiss
  const closeBannerBtn = document.getElementById('closeBannerBtn');
  closeBannerBtn.addEventListener('click', () => {
    state.onboardingDismissed = true;
    localStorage.setItem(STORAGE_KEYS.BANNER, 'true');
    renderOnboardingBanner();
  });

  // Date Navigation
  document.getElementById('prevDayBtn').addEventListener('click', () => changeDate(-1));
  document.getElementById('nextDayBtn').addEventListener('click', () => changeDate(1));
  
  const currentDateDisplay = document.getElementById('currentDateDisplay');
  const hiddenDatePicker = document.getElementById('hiddenDatePicker');
  currentDateDisplay.addEventListener('click', () => {
    hiddenDatePicker.value = state.currentDate;
    hiddenDatePicker.showPicker ? hiddenDatePicker.showPicker() : hiddenDatePicker.click();
  });
  hiddenDatePicker.addEventListener('change', (e) => {
    if (e.target.value) {
      state.currentDate = e.target.value;
      render();
    }
  });

  // Search Input
  document.getElementById('searchInput').addEventListener('input', (e) => {
    state.searchQuery = e.target.value.toLowerCase().trim();
    renderCards();
  });

  // Add Choice Buttons
  document.getElementById('addChoiceBtn').addEventListener('click', () => openChoiceModal());
  document.getElementById('emptyStateAddBtn').addEventListener('click', () => openChoiceModal());

  // Form & Modals Close/Submit
  document.getElementById('closeModalBtn').addEventListener('click', closeChoiceModal);
  document.getElementById('cancelModalBtn').addEventListener('click', closeChoiceModal);
  document.getElementById('choiceForm').addEventListener('submit', handleFormSubmit);

  document.getElementById('closeDetailModalBtn').addEventListener('click', closeDetailModal);
  document.getElementById('detailEditBtn').addEventListener('click', () => {
    closeDetailModal();
    openChoiceModal(state.selectedChoiceId);
  });
  document.getElementById('detailDeleteBtn').addEventListener('click', () => {
    if (confirm('Are you sure you want to delete this choice entry?')) {
      deleteChoice(state.selectedChoiceId);
      closeDetailModal();
    }
  });
}

function changeDate(days) {
  const current = new Date(state.currentDate + 'T00:00:00');
  current.setDate(current.getDate() + days);
  state.currentDate = getFormattedDate(current);
  render();
}

// Render Core Application
function render() {
  renderHeaderDate();
  renderOnboardingBanner();
  renderMetrics();
  renderCards();
}

function renderHeaderDate() {
  document.getElementById('currentDateDisplay').textContent = getFriendlyDateLabel(state.currentDate);
}

function renderOnboardingBanner() {
  const banner = document.getElementById('onboardingBanner');
  if (state.onboardingDismissed) {
    banner.classList.add('hidden');
  } else {
    banner.classList.remove('hidden');
  }
}

function renderMetrics() {
  const dayEntries = state.entries.filter(e => e.date === state.currentDate);
  document.getElementById('metricTotalCount').textContent = dayEntries.length;

  const energizingCount = dayEntries.filter(e => e.impact.includes('Energizing') || e.impact.includes('Productive')).length;
  document.getElementById('metricPositiveCount').textContent = energizingCount;

  // Active streak calculation (unique consecutive days with entries)
  const uniqueDates = [...new Set(state.entries.map(e => e.date))].sort().reverse();
  let streak = 0;
  const todayStr = getFormattedDate(new Date());

  if (uniqueDates.includes(todayStr) || uniqueDates.includes(getFormattedDate(new Date(Date.now() - 86400000)))) {
    let checkDate = new Date();
    if (!uniqueDates.includes(getFormattedDate(checkDate))) {
      checkDate.setDate(checkDate.getDate() - 1);
    }
    while (uniqueDates.includes(getFormattedDate(checkDate))) {
      streak++;
      checkDate.setDate(checkDate.getDate() - 1);
    }
  }

  document.getElementById('metricStreak').textContent = streak === 1 ? '1 Day' : `${streak} Days`;
}

function renderCards() {
  const grid = document.getElementById('cardsGrid');
  const emptyState = document.getElementById('emptyState');

  let filtered = state.entries.filter(e => e.date === state.currentDate);

  if (state.searchQuery) {
    filtered = filtered.filter(e => 
      e.action.toLowerCase().includes(state.searchQuery) || 
      (e.reflection && e.reflection.toLowerCase().includes(state.searchQuery)) ||
      e.impact.toLowerCase().includes(state.searchQuery)
    );
  }

  // Sort by time or createdAt descending
  filtered.sort((a, b) => (b.time || '').localeCompare(a.time || '') || b.createdAt - a.createdAt);

  if (filtered.length === 0) {
    grid.innerHTML = '';
    emptyState.classList.remove('hidden');
    return;
  }

  emptyState.classList.add('hidden');
  grid.innerHTML = filtered.map(item => `
    <article class="choice-card" onclick="openDetailModal('${item.id}')" tabindex="0" role="button">
      <div class="card-top">
        <span class="card-tag">${escapeHtml(item.impact)}</span>
        <span class="card-time">${format12HourTime(item.time)}</span>
      </div>
      <h3 class="card-title">${escapeHtml(item.action)}</h3>
      <p class="card-reflection">${escapeHtml(item.reflection || 'No reflection added.')}</p>
      <div class="card-footer" onclick="event.stopPropagation()">
        <button class="card-action-btn" onclick="openChoiceModal('${item.id}')" aria-label="Edit item">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
        </button>
        <button class="card-action-btn delete" onclick="confirmDeleteChoice('${item.id}')" aria-label="Delete item">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
        </button>
      </div>
    </article>
  `).join('');
}

// Escaping Utility for XSS Prevention
function escapeHtml(str) {
  if (!str) return '';
  return str.replace(/[&<>"']/g, match => {
    const escapeMap = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    };
    return escapeMap[match];
  });
}

// Modal Handlers
function openChoiceModal(id = null) {
  const backdrop = document.getElementById('choiceModalBackdrop');
  const title = document.getElementById('modalTitle');
  const form = document.getElementById('choiceForm');

  form.reset();

  if (id) {
    const entry = state.entries.find(e => e.id === id);
    if (entry) {
      title.textContent = 'Edit Conscious Choice';
      document.getElementById('choiceId').value = entry.id;
      document.getElementById('choiceAction').value = entry.action;
      document.getElementById('choiceReflection').value = entry.reflection || '';
      document.getElementById('choiceImpact').value = entry.impact;
      document.getElementById('choiceTime').value = entry.time || '';
    }
  } else {
    title.textContent = 'Log Conscious Action';
    document.getElementById('choiceId').value = '';
    // Default current time
    const now = new Date();
    document.getElementById('choiceTime').value = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  }

  backdrop.classList.remove('hidden');
  document.getElementById('choiceAction').focus();
}

function closeChoiceModal() {
  document.getElementById('choiceModalBackdrop').classList.add('hidden');
}

function handleFormSubmit(e) {
  e.preventDefault();
  const id = document.getElementById('choiceId').value;
  const action = document.getElementById('choiceAction').value.trim();
  const reflection = document.getElementById('choiceReflection').value.trim();
  const impact = document.getElementById('choiceImpact').value;
  const time = document.getElementById('choiceTime').value;

  if (!action) return;

  if (id) {
    // Edit existing
    const index = state.entries.findIndex(item => item.id === id);
    if (index !== -1) {
      state.entries[index] = {
        ...state.entries[index],
        action,
        reflection,
        impact,
        time
      };
    }
  } else {
    // Create new
    const newEntry = {
      id: 'choice_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
      date: state.currentDate,
      time,
      action,
      reflection,
      impact,
      createdAt: Date.now()
    };
    state.entries.push(newEntry);
  }

  saveEntries();
  closeChoiceModal();
  render();
}

// Detail View Reader Handlers
function openDetailModal(id) {
  const entry = state.entries.find(e => e.id === id);
  if (!entry) return;

  state.selectedChoiceId = id;
  document.getElementById('detailImpactTag').textContent = entry.impact;
  document.getElementById('detailTime').textContent = format12HourTime(entry.time) || 'No time set';
  document.getElementById('detailTitle').textContent = entry.action;
  document.getElementById('detailReflection').textContent = entry.reflection || 'No reflection notes provided for this action.';

  document.getElementById('detailModalBackdrop').classList.remove('hidden');
}

function closeDetailModal() {
  document.getElementById('detailModalBackdrop').classList.add('hidden');
}

function confirmDeleteChoice(id) {
  if (confirm('Delete this choice log?')) {
    deleteChoice(id);
  }
}

function deleteChoice(id) {
  state.entries = state.entries.filter(e => e.id !== id);
  saveEntries();
  render();
}
