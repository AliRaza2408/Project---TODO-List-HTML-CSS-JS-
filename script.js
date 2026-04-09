// Taskflow — Todo List Application


// Initialize Lucide icons
lucide.createIcons();

// State 
const STORAGE_KEY = 'taskflow_tasks';
let tasks = loadTasks();
let currentFilter = 'all';
let editingId = null;

// DOM References 
const taskForm = document.getElementById('taskForm');
const taskInput = document.getElementById('taskInput');
const taskList = document.getElementById('taskList');
const progressRing = document.getElementById('progressRing');
const progressText = document.getElementById('progressText');
const progressTitle = document.getElementById('progressTitle');
const progressMotivation = document.getElementById('progressMotivation');
const statActive = document.getElementById('statActive');
const statDone = document.getElementById('statDone');
const countAll = document.getElementById('countAll');
const countActive = document.getElementById('countActive');
const countDone = document.getElementById('countDone');
const listFooter = document.getElementById('listFooter');
const footerInfo = document.getElementById('footerInfo');
const clearCompleted = document.getElementById('clearCompleted');
const editModal = document.getElementById('editModal');
const editInput = document.getElementById('editInput');
const editCancel = document.getElementById('editCancel');
const editSave = document.getElementById('editSave');
const toastContainer = document.getElementById('toastContainer');
const filterTabs = document.querySelectorAll('.filter-tab');

// Local Storage 
function loadTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

// Task CRUD 
function createTask(text) {
  return {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    text: text.trim(),
    completed: false,
    createdAt: Date.now()
  };
}

function addTask(text) {
  const task = createTask(text);
  tasks.unshift(task);
  saveTasks();
  renderTasks();
  updateProgress();
  showToast('Task added successfully', 'success');
}

function toggleTask(id) {
  const task = tasks.find(t => t.id === id);
  if (!task) return;
  task.completed = !task.completed;
  saveTasks();

  // Animate checkbox
  const checkboxEl = document.querySelector(`[data-task-id="${id}"] .check-visual`);
  if (task.completed && checkboxEl) {
    checkboxEl.classList.add('check-pop');
    setTimeout(() => checkboxEl.classList.remove('check-pop'), 400);
  }

  renderTasks();
  updateProgress();

  if (task.completed) {
    showToast('Nice work! Task completed', 'success');
  }
}

function deleteTask(id) {
  const el = document.querySelector(`[data-task-id="${id}"]`);
  if (el) {
    el.classList.add('removing');
    setTimeout(() => {
      tasks = tasks.filter(t => t.id !== id);
      saveTasks();
      renderTasks();
      updateProgress();
    }, 350);
  } else {
    tasks = tasks.filter(t => t.id !== id);
    saveTasks();
    renderTasks();
    updateProgress();
  }
  showToast('Task deleted', 'danger');
}

function openEditModal(id) {
  const task = tasks.find(t => t.id === id);
  if (!task) return;
  editingId = id;
  editInput.value = task.text;
  editModal.classList.add('active');
  setTimeout(() => editInput.focus(), 100);
}

function closeEditModal() {
  editModal.classList.remove('active');
  editingId = null;
}

function saveEdit() {
  if (!editingId) return;
  const text = editInput.value.trim();
  if (!text) return;
  const task = tasks.find(t => t.id === editingId);
  if (task) {
    task.text = text;
    saveTasks();
    renderTasks();
    showToast('Task updated', 'info');
  }
  closeEditModal();
}

function clearDoneTasks() {
  const doneCount = tasks.filter(t => t.completed).length;
  if (doneCount === 0) {
    showToast('No completed tasks to clear', 'info');
    return;
  }

  // Animate removal
  document.querySelectorAll('.task-item.completed').forEach(el => {
    el.classList.add('removing');
  });

  setTimeout(() => {
    tasks = tasks.filter(t => !t.completed);
    saveTasks();
    renderTasks();
    updateProgress();
    showToast(`Cleared ${doneCount} completed task${doneCount > 1 ? 's' : ''}`, 'danger');
  }, 350);
}

//  Filtering 
function getFilteredTasks() {
  switch (currentFilter) {
    case 'active': return tasks.filter(t => !t.completed);
    case 'completed': return tasks.filter(t => t.completed);
    default: return [...tasks];
  }
}

// Rendering 
function renderTasks() {
  const filtered = getFilteredTasks();
  taskList.innerHTML = '';

  if (filtered.length === 0) {
    taskList.innerHTML = renderEmptyState();
    listFooter.style.display = 'none';
    return;
  }

  filtered.forEach((task, index) => {
    const el = buildTaskElement(task, index);
    taskList.appendChild(el);
  });

  // Show footer if there are completed tasks
  const doneCount = tasks.filter(t => t.completed).length;
  if (doneCount > 0) {
    listFooter.style.display = 'flex';
    footerInfo.textContent = `${doneCount} completed task${doneCount > 1 ? 's' : ''}`;
  } else {
    listFooter.style.display = 'none';
  }

  // Scroll-reveal animation for items
  requestAnimationFrame(() => {
    const items = taskList.querySelectorAll('.task-item');
    items.forEach((item, i) => {
      if (i > 4) {
        item.classList.add('scroll-reveal');
        observeScrollReveal(item);
      }
    });
  });
}

function buildTaskElement(task, index) {
  const div = document.createElement('div');
  div.className = `task-item${task.completed ? ' completed' : ''}`;
  div.setAttribute('data-task-id', task.id);
  div.setAttribute('role', 'listitem');
  div.style.animationDelay = `${index * 0.04}s`;

  const statusClass = task.completed ? 'done' : 'in-progress';
  const statusLabel = task.completed ? 'Done' : 'In progress';

  div.innerHTML = `
        <label class="task-checkbox" aria-label="Mark task as ${task.completed ? 'incomplete' : 'complete'}">
          <input type="checkbox" ${task.completed ? 'checked' : ''}>
          <span class="check-visual">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><polyline points="20 6 9 17 4 12"></polyline></svg>
          </span>
        </label>
        <span class="task-text">${escapeHtml(task.text)}</span>
        <div class="task-status">
          <span class="status-dot ${statusClass}"></span>
          <span class="status-label ${statusClass}">${statusLabel}</span>
        </div>
        <div class="task-actions">
          <button class="btn-action btn-edit" data-tooltip="Edit" aria-label="Edit task">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
          </button>
          <button class="btn-action btn-finish" data-tooltip="${task.completed ? 'Undo' : 'Finish'}" aria-label="${task.completed ? 'Mark as incomplete' : 'Mark as complete'}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"></polyline></svg>
          </button>
          <button class="btn-action btn-delete" data-tooltip="Delete" aria-label="Delete task">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
          </button>
        </div>
      `;

  // Event: toggle via checkbox
  div.querySelector('input[type="checkbox"]').addEventListener('change', () => toggleTask(task.id));

  // Event: finish button
  div.querySelector('.btn-finish').addEventListener('click', () => toggleTask(task.id));

  // Event: edit button
  div.querySelector('.btn-edit').addEventListener('click', () => openEditModal(task.id));

  // Event: delete button
  div.querySelector('.btn-delete').addEventListener('click', () => deleteTask(task.id));

  return div;
}

function renderEmptyState() {
  let message = 'No tasks yet';
  let hint = 'Add your first task above to get started';

  if (currentFilter === 'active') {
    message = 'All caught up';
    hint = 'No active tasks — great job!';
  } else if (currentFilter === 'completed') {
    message = 'Nothing completed yet';
    hint = 'Finish some tasks and they will appear here';
  }

  return `
        <div class="empty-state">
          <div class="empty-icon">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <rect x="3" y="3" width="18" height="18" rx="2"></rect>
              <path d="M9 12l2 2 4-4"></path>
            </svg>
          </div>
          <h3>${message}</h3>
          <p>${hint}</p>
        </div>
      `;
}

// Progress Update 
function updateProgress() {
  const total = tasks.length;
  const done = tasks.filter(t => t.completed).length;
  const active = total - done;
  const pct = total === 0 ? 0 : done / total;

  // Ring
  const circumference = 2 * Math.PI * 30; // r=30
  const offset = circumference - (pct * circumference);
  progressRing.style.strokeDashoffset = offset;

  // Text
  progressText.textContent = `${done}/${total}`;

  // Stats
  statActive.textContent = active;
  statDone.textContent = done;

  // Filter counts
  countAll.textContent = total;
  countActive.textContent = active;
  countDone.textContent = done;

  // Title + motivation
  if (total === 0) {
    progressTitle.textContent = 'No tasks yet';
    progressMotivation.textContent = 'Add your first task to get started';
  } else if (pct === 1) {
    progressTitle.textContent = 'All done!';
    progressTitle.style.color = 'var(--success)';
    progressMotivation.textContent = 'Outstanding — you completed everything';
  } else if (pct >= 0.75) {
    progressTitle.textContent = 'Almost there';
    progressTitle.style.color = 'var(--accent)';
    progressMotivation.textContent = 'Just a few more to go, keep pushing';
  } else if (pct >= 0.5) {
    progressTitle.textContent = 'Halfway through';
    progressTitle.style.color = 'var(--accent)';
    progressMotivation.textContent = 'Great momentum, keep it up!';
  } else if (pct > 0) {
    progressTitle.textContent = 'Good start';
    progressTitle.style.color = 'var(--fg)';
    progressMotivation.textContent = 'One task at a time — you got this';
  } else {
    progressTitle.textContent = 'Let\'s begin';
    progressTitle.style.color = 'var(--fg)';
    progressMotivation.textContent = `${total} task${total > 1 ? 's' : ''} waiting for you`;
  }
}

// Toast Notifications 
function showToast(message, type = 'info') {
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;

  let iconSvg = '';
  switch (type) {
    case 'success':
      iconSvg = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>';
      break;
    case 'danger':
      iconSvg = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>';
      break;
    default:
      iconSvg = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>';
  }

  toast.innerHTML = `<span class="toast-icon">${iconSvg}</span><span>${message}</span>`;
  toastContainer.appendChild(toast);

  // Auto-remove after 2.8s
  setTimeout(() => {
    toast.classList.add('removing');
    setTimeout(() => toast.remove(), 300);
  }, 2800);
}

//  Scroll Reveal (IntersectionObserver) 
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.1, rootMargin: '0px 0px -20px 0px' });

function observeScrollReveal(el) {
  revealObserver.observe(el);
}

// Utility 
function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// ---- Event Listeners ----

// Form submit
taskForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const text = taskInput.value.trim();
  if (!text) return;
  addTask(text);
  taskInput.value = '';
  taskInput.focus();
});

// Filter tabs
filterTabs.forEach(tab => {
  tab.addEventListener('click', () => {
    filterTabs.forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    currentFilter = tab.dataset.filter;
    renderTasks();
  });
});

// Clear completed
clearCompleted.addEventListener('click', clearDoneTasks);

// Edit modal
editCancel.addEventListener('click', closeEditModal);
editSave.addEventListener('click', saveEdit);
editInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') saveEdit();
  if (e.key === 'Escape') closeEditModal();
});

// Close modal on overlay click
editModal.addEventListener('click', (e) => {
  if (e.target === editModal) closeEditModal();
});

// Close modal on Escape
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && editModal.classList.contains('active')) {
    closeEditModal();
  }
});


// ---- Initial Render ----
renderTasks();
updateProgress();