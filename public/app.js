const PILLAR_META = {
  DSA: {
    subtitle: 'Data Structures & Algorithms',
    color: 'linear-gradient(90deg, #6366f1, #22d3ee)',
  },
  'Core CS': {
    subtitle: 'OS, DBMS & Computer Networks',
    color: 'linear-gradient(90deg, #38bdf8, #818cf8)',
  },
  'Full-Stack & DevOps': {
    subtitle: 'JS, REST APIs, Git & Deployment',
    color: 'linear-gradient(90deg, #10b981, #22d3ee)',
  },
  'System Design': {
    subtitle: 'OOPs, SOLID, Caching & Scaling',
    color: 'linear-gradient(90deg, #a855f7, #ec4899)',
  },
  'Workplace & Career': {
    subtitle: 'Projects, READMEs, Resume & STAR',
    color: 'linear-gradient(90deg, #f59e0b, #fb7185)',
  },
};

const DEFAULT_PILLARS = Object.keys(PILLAR_META);
const FOCUS_SECONDS = 25 * 60;
const BREAK_SECONDS = 5 * 60;

const state = {
  tasks: [],
  streak: { count: 0, lastActiveDate: null },
  pillars: [...DEFAULT_PILLARS],
  filters: {
    search: '',
    pillar: 'All',
    status: 'All',
    priority: 'All',
    revisionOnly: false,
  },
  editingId: null,
  pendingDeleteId: null,
};

const timerState = {
  mode: 'focus', // 'focus' | 'break'
  remainingSeconds: FOCUS_SECONDS,
  intervalId: null,
  isRunning: false,
};

const els = {
  streakCount: document.getElementById('streakCount'),
  lastSyncedLabel: document.getElementById('lastSyncedLabel'),

  // Analytics
  readinessPercent: document.getElementById('readinessPercent'),
  readinessBarTrack: document.getElementById('readinessBarTrack'),
  readinessBarFill: document.getElementById('readinessBarFill'),
  readinessRatio: document.getElementById('readinessRatio'),
  completedCount: document.getElementById('completedCount'),
  inProgressCount: document.getElementById('inProgressCount'),
  notStartedCount: document.getElementById('notStartedCount'),
  revisionCount: document.getElementById('revisionCount'),
  revisionSummaryCard: document.getElementById('revisionSummaryCard'),
  pillarsGrid: document.getElementById('pillarsGrid'),

  // Form
  formPanel: document.getElementById('formPanel'),
  formHeading: document.getElementById('formHeading'),
  cancelEditBtn: document.getElementById('cancelEditBtn'),
  topicForm: document.getElementById('topicForm'),
  editingTaskId: document.getElementById('editingTaskId'),
  titleInput: document.getElementById('titleInput'),
  pillarInput: document.getElementById('pillarInput'),
  priorityInput: document.getElementById('priorityInput'),
  statusInput: document.getElementById('statusInput'),
  targetDateInput: document.getElementById('targetDateInput'),
  resourceUrlInput: document.getElementById('resourceUrlInput'),
  notesInput: document.getElementById('notesInput'),
  needsRevisionInput: document.getElementById('needsRevisionInput'),
  formError: document.getElementById('formError'),
  submitTopicBtn: document.getElementById('submitTopicBtn'),

  // Filters & List
  searchInput: document.getElementById('searchInput'),
  pillarFilter: document.getElementById('pillarFilter'),
  statusFilter: document.getElementById('statusFilter'),
  priorityFilter: document.getElementById('priorityFilter'),
  revisionOnlyBtn: document.getElementById('revisionOnlyBtn'),
  clearFiltersBtn: document.getElementById('clearFiltersBtn'),
  resultsCount: document.getElementById('resultsCount'),
  topicsList: document.getElementById('topicsList'),

  // Pomodoro
  pomodoroWidget: document.querySelector('.pomodoro-widget'),
  focusModeBtn: document.getElementById('focusModeBtn'),
  breakModeBtn: document.getElementById('breakModeBtn'),
  timerDisplay: document.getElementById('timerDisplay'),
  timerStartBtn: document.getElementById('timerStartBtn'),
  timerPauseBtn: document.getElementById('timerPauseBtn'),
  timerResetBtn: document.getElementById('timerResetBtn'),

  // Backup
  exportBtn: document.getElementById('exportBtn'),
  importBtn: document.getElementById('importBtn'),
  importFileInput: document.getElementById('importFileInput'),

  // Delete Modal & Toasts
  deleteModal: document.getElementById('deleteModal'),
  deleteModalMessage: document.getElementById('deleteModalMessage'),
  cancelDeleteBtn: document.getElementById('cancelDeleteBtn'),
  confirmDeleteBtn: document.getElementById('confirmDeleteBtn'),
  toastContainer: document.getElementById('toastContainer'),
};

/* ---------- Utilities ---------- */

function safeHttpUrl(urlString) {
  if (!urlString) return null;
  try {
    const parsed = new URL(urlString);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.href;
    }
    return null;
  } catch {
    return null;
  }
}

function getLocalTodayString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatReadableDate(dateStr) {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function showToast(message, type = 'info') {
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  els.toastContainer.appendChild(toast);

  window.setTimeout(() => {
    toast.remove();
  }, 3600);
}

async function apiRequest(url, options = {}) {
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.error || `Request failed (${response.status})`);
  }
  return payload;
}

/* ---------- Rendering: Analytics & Pillars ---------- */

function renderStreak() {
  const count = Number(state.streak?.count) || 0;
  els.streakCount.textContent = String(count);
}

function renderAnalytics() {
  const total = state.tasks.length;
  const completed = state.tasks.filter((t) => t.status === 'Completed').length;
  const inProgress = state.tasks.filter((t) => t.status === 'In Progress').length;
  const notStarted = state.tasks.filter((t) => t.status === 'Not Started').length;
  const needsRevision = state.tasks.filter((t) => Boolean(t.needsRevision)).length;

  const readinessPct = total === 0 ? 0 : Math.round((completed / total) * 100);

  els.readinessPercent.textContent = `${readinessPct}%`;
  els.readinessBarFill.style.width = `${readinessPct}%`;
  els.readinessBarTrack.setAttribute('aria-valuenow', String(readinessPct));
  els.readinessRatio.textContent = `${completed} of ${total} topics completed`;

  els.completedCount.textContent = String(completed);
  els.inProgressCount.textContent = String(inProgress);
  els.notStartedCount.textContent = String(notStarted);
  els.revisionCount.textContent = String(needsRevision);

  els.revisionSummaryCard.setAttribute(
    'aria-pressed',
    String(state.filters.revisionOnly)
  );
}

function renderPillars() {
  els.pillarsGrid.replaceChildren();

  state.pillars.forEach((pillar) => {
    const pillarTasks = state.tasks.filter((t) => t.pillar === pillar);
    const total = pillarTasks.length;
    const done = pillarTasks.filter((t) => t.status === 'Completed').length;
    const pct = total === 0 ? 0 : Math.round((done / total) * 100);
    const meta = PILLAR_META[pillar] || {
      subtitle: 'Core track',
      color: 'linear-gradient(90deg, #6366f1, #22d3ee)',
    };

    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'pillar-card';
    if (state.filters.pillar === pillar) {
      card.classList.add('is-active');
    }
    card.setAttribute('aria-pressed', String(state.filters.pillar === pillar));
    card.addEventListener('click', () => {
      state.filters.pillar = state.filters.pillar === pillar ? 'All' : pillar;
      els.pillarFilter.value = state.filters.pillar;
      renderAll();
    });

    const top = document.createElement('div');
    top.className = 'pillar-card-top';

    const nameEl = document.createElement('span');
    nameEl.className = 'pillar-name';
    nameEl.textContent = pillar;

    const ratioEl = document.createElement('span');
    ratioEl.className = 'pillar-ratio';
    ratioEl.textContent = `${done}/${total}`;

    top.append(nameEl, ratioEl);

    const track = document.createElement('div');
    track.className = 'progress-track';
    const fill = document.createElement('div');
    fill.className = 'progress-fill';
    fill.style.width = `${pct}%`;
    fill.style.background = meta.color;
    track.appendChild(fill);

    const sub = document.createElement('span');
    sub.className = 'pillar-sub';
    sub.textContent = `${pct}% · ${meta.subtitle}`;

    card.append(top, track, sub);
    els.pillarsGrid.appendChild(card);
  });
}

/* ---------- Filtering & Topic Cards ---------- */

function getFilteredTasks() {
  const query = state.filters.search.trim().toLowerCase();

  return state.tasks.filter((task) => {
    if (state.filters.pillar !== 'All' && task.pillar !== state.filters.pillar) {
      return false;
    }
    if (state.filters.status !== 'All' && task.status !== state.filters.status) {
      return false;
    }
    if (state.filters.priority !== 'All' && task.priority !== state.filters.priority) {
      return false;
    }
    if (state.filters.revisionOnly && !task.needsRevision) {
      return false;
    }
    if (query) {
      const haystack = `${task.title}\n${task.notes || ''}`.toLowerCase();
      if (!haystack.includes(query)) {
        return false;
      }
    }
    return true;
  });
}

function hasActiveFilters() {
  return (
    state.filters.search.trim() !== '' ||
    state.filters.pillar !== 'All' ||
    state.filters.status !== 'All' ||
    state.filters.priority !== 'All' ||
    state.filters.revisionOnly
  );
}

function createBadge(text, className) {
  const badge = document.createElement('span');
  badge.className = `badge ${className}`;
  badge.textContent = text;
  return badge;
}

function buildTopicCard(task) {
  const card = document.createElement('article');
  const statusSlug = task.status.toLowerCase().replace(/\s+/g, '-');
  card.className = `topic-card is-${statusSlug}`;
  card.dataset.taskId = task.id;

  // Top section: badges, title, meta, notes
  const body = document.createElement('div');

  const badges = document.createElement('div');
  badges.className = 'topic-badges';
  badges.appendChild(createBadge(task.pillar, 'badge-pillar'));
  badges.appendChild(
    createBadge(`${task.priority} Priority`, `badge-priority-${task.priority.toLowerCase()}`)
  );
  if (task.needsRevision) {
    badges.appendChild(createBadge('Needs Revision', 'badge-revision'));
  }

  const titleEl = document.createElement('h3');
  titleEl.className = 'topic-title';
  titleEl.textContent = task.title;

  const metaRow = document.createElement('div');
  metaRow.className = 'topic-meta';

  if (task.targetDate) {
    const today = getLocalTodayString();
    const isOverdue = task.targetDate < today && task.status !== 'Completed';
    const dateSpan = document.createElement('span');
    dateSpan.className = isOverdue ? 'topic-date is-overdue' : 'topic-date';
    dateSpan.textContent = `Target: ${formatReadableDate(task.targetDate)}${
      isOverdue ? ' (Overdue)' : ''
    }`;
    metaRow.appendChild(dateSpan);
  }

  const validUrl = safeHttpUrl(task.resourceUrl);
  if (validUrl) {
    const link = document.createElement('a');
    link.className = 'topic-link';
    link.href = validUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = 'Study Resource ↗';
    metaRow.appendChild(link);
  }

  body.append(badges, titleEl);
  if (metaRow.childElementCount > 0) {
    body.appendChild(metaRow);
  }

  if (task.notes) {
    const notesEl = document.createElement('p');
    notesEl.className = 'topic-notes';
    notesEl.textContent = task.notes;
    body.appendChild(notesEl);
  }

  // Footer: quick actions
  const footer = document.createElement('div');
  footer.className = 'topic-footer';

  const statusSelect = document.createElement('select');
  statusSelect.className = 'inline-status-select';
  statusSelect.setAttribute('aria-label', `Status for ${task.title}`);
  ['Not Started', 'In Progress', 'Completed'].forEach((statusOption) => {
    const opt = document.createElement('option');
    opt.value = statusOption;
    opt.textContent = statusOption;
    if (task.status === statusOption) {
      opt.selected = true;
    }
    statusSelect.appendChild(opt);
  });

  statusSelect.addEventListener('change', async (e) => {
    const nextStatus = e.target.value;
    statusSelect.disabled = true;
    try {
      await patchTask(task.id, { status: nextStatus }, `Marked "${task.title}" as ${nextStatus}.`);
    } catch {
      statusSelect.value = task.status;
    } finally {
      statusSelect.disabled = false;
    }
  });

  const actions = document.createElement('div');
  actions.className = 'card-actions';

  const revBtn = document.createElement('button');
  revBtn.type = 'button';
  revBtn.className = `btn btn-ghost btn-xs rev-toggle-btn${
    task.needsRevision ? ' is-active' : ''
  }`;
  revBtn.textContent = task.needsRevision ? 'Revision On' : 'Flag Revision';
  revBtn.setAttribute('aria-pressed', String(Boolean(task.needsRevision)));
  revBtn.addEventListener('click', async () => {
    revBtn.disabled = true;
    try {
      const nextFlag = !task.needsRevision;
      await patchTask(
        task.id,
        { needsRevision: nextFlag },
        nextFlag ? 'Added to Revision Queue.' : 'Removed from Revision Queue.'
      );
    } finally {
      revBtn.disabled = false;
    }
  });

  const editBtn = document.createElement('button');
  editBtn.type = 'button';
  editBtn.className = 'btn btn-secondary btn-xs';
  editBtn.textContent = 'Edit';
  editBtn.addEventListener('click', () => startEditingTask(task));

  const deleteBtn = document.createElement('button');
  deleteBtn.type = 'button';
  deleteBtn.className = 'btn btn-danger btn-xs';
  deleteBtn.textContent = 'Delete';
  deleteBtn.addEventListener('click', () => openDeleteModal(task));

  actions.append(revBtn, editBtn, deleteBtn);
  footer.append(statusSelect, actions);

  card.append(body, footer);
  return card;
}

function renderTopics() {
  const filtered = getFilteredTasks();
  els.resultsCount.textContent = `Showing ${filtered.length} of ${state.tasks.length} topics`;
  els.clearFiltersBtn.classList.toggle('hidden', !hasActiveFilters());
  els.revisionOnlyBtn.setAttribute('aria-pressed', String(state.filters.revisionOnly));

  els.topicsList.replaceChildren();

  if (filtered.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    const heading = document.createElement('h3');
    heading.textContent =
      state.tasks.length === 0 ? 'No topics yet' : 'No topics match your filters';
    const desc = document.createElement('p');
    desc.textContent =
      state.tasks.length === 0
        ? 'Add your first study topic using the form or import a JSON backup.'
        : 'Try adjusting your search query, dropdown filters, or revision toggle.';
    empty.append(heading, desc);
    els.topicsList.appendChild(empty);
    return;
  }

  const fragment = document.createDocumentFragment();
  filtered.forEach((task) => {
    fragment.appendChild(buildTopicCard(task));
  });
  els.topicsList.appendChild(fragment);
}

function renderAll() {
  renderStreak();
  renderAnalytics();
  renderPillars();
  renderTopics();
}

/* ---------- CRUD Operations ---------- */

function showFormError(message) {
  els.formError.textContent = message;
  els.formError.classList.remove('hidden');
}

function clearFormError() {
  els.formError.textContent = '';
  els.formError.classList.add('hidden');
}

function resetFormMode() {
  state.editingId = null;
  els.editingTaskId.value = '';
  els.topicForm.reset();
  els.priorityInput.value = 'Medium';
  els.statusInput.value = 'Not Started';
  els.formHeading.textContent = 'Add New Topic';
  els.submitTopicBtn.textContent = 'Add Topic';
  els.cancelEditBtn.classList.add('hidden');
  els.formPanel.classList.remove('is-editing');
  clearFormError();
}

function startEditingTask(task) {
  state.editingId = task.id;
  els.editingTaskId.value = task.id;
  els.titleInput.value = task.title;
  els.pillarInput.value = task.pillar;
  els.priorityInput.value = task.priority;
  els.statusInput.value = task.status;
  els.targetDateInput.value = task.targetDate || '';
  els.resourceUrlInput.value = task.resourceUrl || '';
  els.notesInput.value = task.notes || '';
  els.needsRevisionInput.checked = Boolean(task.needsRevision);

  els.formHeading.textContent = 'Edit Topic';
  els.submitTopicBtn.textContent = 'Save Changes';
  els.cancelEditBtn.classList.remove('hidden');
  els.formPanel.classList.add('is-editing');
  clearFormError();

  els.formPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  els.titleInput.focus({ preventScroll: true });
}

async function patchTask(id, partialPayload, successMessage) {
  try {
    const res = await apiRequest(`/api/tasks/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(partialPayload),
    });
    const idx = state.tasks.findIndex((t) => t.id === id);
    if (idx !== -1) {
      state.tasks[idx] = res.task;
    }
    state.streak = res.streak;
    renderAll();
    if (successMessage) {
      showToast(successMessage, 'success');
    }
  } catch (err) {
    showToast(err.message, 'error');
    throw err;
  }
}

async function handleFormSubmit(event) {
  event.preventDefault();
  clearFormError();

  const title = els.titleInput.value.trim();
  const resourceUrl = els.resourceUrlInput.value.trim();

  if (!title) {
    showFormError('Please enter a topic title.');
    els.titleInput.focus();
    return;
  }

  if (resourceUrl && !safeHttpUrl(resourceUrl)) {
    showFormError('Resource URL must start with http:// or https://.');
    els.resourceUrlInput.focus();
    return;
  }

  const payload = {
    title,
    pillar: els.pillarInput.value,
    priority: els.priorityInput.value,
    status: els.statusInput.value,
    targetDate: els.targetDateInput.value,
    resourceUrl,
    notes: els.notesInput.value.trim(),
    needsRevision: els.needsRevisionInput.checked,
  };

  els.submitTopicBtn.disabled = true;

  try {
    if (state.editingId) {
      const res = await apiRequest(
        `/api/tasks/${encodeURIComponent(state.editingId)}`,
        {
          method: 'PUT',
          body: JSON.stringify(payload),
        }
      );
      const idx = state.tasks.findIndex((t) => t.id === state.editingId);
      if (idx !== -1) {
        state.tasks[idx] = res.task;
      }
      state.streak = res.streak;
      resetFormMode();
      renderAll();
      showToast('Topic updated successfully.', 'success');
    } else {
      const res = await apiRequest('/api/tasks', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      state.tasks.unshift(res.task);
      state.streak = res.streak;
      resetFormMode();
      renderAll();
      showToast('New topic added to your prep tracker.', 'success');
    }
  } catch (err) {
    showFormError(err.message);
  } finally {
    els.submitTopicBtn.disabled = false;
  }
}

/* ---------- Delete Modal ---------- */

function openDeleteModal(task) {
  state.pendingDeleteId = task.id;
  els.deleteModalMessage.textContent = `Delete "${task.title}"? This action cannot be undone.`;
  els.deleteModal.classList.remove('hidden');
  els.cancelDeleteBtn.focus();
}

function closeDeleteModal() {
  state.pendingDeleteId = null;
  els.deleteModal.classList.add('hidden');
}

async function confirmDeleteTask() {
  const id = state.pendingDeleteId;
  if (!id) return;

  els.confirmDeleteBtn.disabled = true;
  try {
    const res = await apiRequest(`/api/tasks/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    state.tasks = state.tasks.filter((t) => t.id !== id);
    if (res.streak) {
      state.streak = res.streak;
    }
    if (state.editingId === id) {
      resetFormMode();
    }
    closeDeleteModal();
    renderAll();
    showToast('Topic deleted.', 'info');
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    els.confirmDeleteBtn.disabled = false;
  }
}

/* ---------- Backup Export & Import ---------- */

function exportBackup() {
  const payload = {
    app: 'CorpPrep OS',
    exportedAt: new Date().toISOString(),
    streak: state.streak,
    tasks: state.tasks,
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  });
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = `corpprep-os-backup-${getLocalTodayString()}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(objectUrl);

  showToast('Backup JSON exported.', 'success');
}

async function handleImportFile(event) {
  const file = event.target.files?.[0];
  event.target.value = '';
  if (!file) return;

  try {
    const text = await file.text();
    const parsed = JSON.parse(text);
    const res = await apiRequest('/api/import', {
      method: 'POST',
      body: JSON.stringify(parsed),
    });

    state.tasks = res.tasks || [];
    state.streak = res.streak || { count: 0, lastActiveDate: null };
    resetFormMode();
    renderAll();
    showToast(`Imported ${res.importedCount} topics from backup.`, 'success');
  } catch (err) {
    showToast(`Import failed: ${err.message}`, 'error');
  }
}

/* ---------- Pomodoro Focus Timer ---------- */

function formatClock(totalSeconds) {
  const mins = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
  const secs = String(totalSeconds % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

function playTimerChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.18);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.45);
  } catch {
    // Ignore audio errors if browser blocks autoplay audio
  }
}

function renderTimer() {
  els.timerDisplay.textContent = formatClock(timerState.remainingSeconds);
  els.focusModeBtn.classList.toggle('active', timerState.mode === 'focus');
  els.breakModeBtn.classList.toggle('active', timerState.mode === 'break');
  els.pomodoroWidget.classList.toggle('is-running', timerState.isRunning);
  els.timerStartBtn.disabled = timerState.isRunning;
  els.timerPauseBtn.disabled = !timerState.isRunning;
}

function pauseTimer() {
  if (timerState.intervalId !== null) {
    window.clearInterval(timerState.intervalId);
    timerState.intervalId = null;
  }
  timerState.isRunning = false;
  renderTimer();
}

function setTimerMode(mode) {
  pauseTimer();
  timerState.mode = mode;
  timerState.remainingSeconds = mode === 'focus' ? FOCUS_SECONDS : BREAK_SECONDS;
  renderTimer();
}

function startTimer() {
  if (timerState.isRunning) return;
  timerState.isRunning = true;
  renderTimer();

  timerState.intervalId = window.setInterval(() => {
    timerState.remainingSeconds -= 1;
    if (timerState.remainingSeconds <= 0) {
      pauseTimer();
      playTimerChime();
      const finishedMode = timerState.mode;
      const nextMode = finishedMode === 'focus' ? 'break' : 'focus';
      setTimerMode(nextMode);
      showToast(
        finishedMode === 'focus'
          ? 'Focus sprint complete! Switched to 5-minute break.'
          : 'Break complete! Ready for a 25-minute focus sprint.',
        'success'
      );
      return;
    }
    renderTimer();
  }, 1000);
}

/* ---------- Initialization & Event Wiring ---------- */

function bindEvents() {
  els.topicForm.addEventListener('submit', handleFormSubmit);
  els.cancelEditBtn.addEventListener('click', resetFormMode);

  // Filters
  els.searchInput.addEventListener('input', (e) => {
    state.filters.search = e.target.value;
    renderTopics();
  });

  els.pillarFilter.addEventListener('change', (e) => {
    state.filters.pillar = e.target.value;
    renderPillars();
    renderTopics();
  });

  els.statusFilter.addEventListener('change', (e) => {
    state.filters.status = e.target.value;
    renderTopics();
  });

  els.priorityFilter.addEventListener('change', (e) => {
    state.filters.priority = e.target.value;
    renderTopics();
  });

  const toggleRevisionFilter = () => {
    state.filters.revisionOnly = !state.filters.revisionOnly;
    renderAnalytics();
    renderTopics();
  };

  els.revisionOnlyBtn.addEventListener('click', toggleRevisionFilter);
  els.revisionSummaryCard.addEventListener('click', toggleRevisionFilter);
  els.revisionSummaryCard.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      toggleRevisionFilter();
    }
  });

  els.clearFiltersBtn.addEventListener('click', () => {
    state.filters = {
      search: '',
      pillar: 'All',
      status: 'All',
      priority: 'All',
      revisionOnly: false,
    };
    els.searchInput.value = '';
    els.pillarFilter.value = 'All';
    els.statusFilter.value = 'All';
    els.priorityFilter.value = 'All';
    renderAll();
  });

  // Pomodoro
  els.focusModeBtn.addEventListener('click', () => setTimerMode('focus'));
  els.breakModeBtn.addEventListener('click', () => setTimerMode('break'));
  els.timerStartBtn.addEventListener('click', startTimer);
  els.timerPauseBtn.addEventListener('click', pauseTimer);
  els.timerResetBtn.addEventListener('click', () => setTimerMode(timerState.mode));

  // Backup
  els.exportBtn.addEventListener('click', exportBackup);
  els.importBtn.addEventListener('click', () => els.importFileInput.click());
  els.importFileInput.addEventListener('change', handleImportFile);

  // Delete Modal
  els.cancelDeleteBtn.addEventListener('click', closeDeleteModal);
  els.confirmDeleteBtn.addEventListener('click', confirmDeleteTask);
  els.deleteModal.addEventListener('click', (e) => {
    if (e.target === els.deleteModal) {
      closeDeleteModal();
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !els.deleteModal.classList.contains('hidden')) {
      closeDeleteModal();
    }
  });
}

async function init() {
  bindEvents();
  renderTimer();

  try {
    const data = await apiRequest('/api/data');
    state.tasks = Array.isArray(data.tasks) ? data.tasks : [];
    state.streak = data.streak || { count: 0, lastActiveDate: null };
    if (Array.isArray(data.pillars) && data.pillars.length > 0) {
      state.pillars = data.pillars;
    }
    els.lastSyncedLabel.textContent = `Loaded ${state.tasks.length} topics from database.json`;
    renderAll();
  } catch (err) {
    els.lastSyncedLabel.textContent = 'Failed to load data';
    showToast(`Could not connect to server: ${err.message}`, 'error');
  }
}

init();
