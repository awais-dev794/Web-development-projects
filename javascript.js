const STORAGE_KEY = 'taskflow_tasks_v1';
const defaultTasks = [
  { id: 'seed-1', title: 'Design a modern login page', description: 'Create a clean and user-friendly login interface.', priority: 'high', status: 'todo', date: '' },
  { id: 'seed-2', title: 'Create navigation bar', description: 'Build the website navigation bar and make it responsive.', priority: 'medium', status: 'todo', date: '' },
  { id: 'seed-3', title: 'Build dashboard', description: 'Develop the main dashboard layout and components.', priority: 'high', status: 'progress', date: '' },
  { id: 'seed-4', title: 'Set up project files', description: 'Create the HTML, CSS, and JavaScript files.', priority: 'low', status: 'completed', date: '' }
];

const columns = { todo: document.getElementById('todo'), progress: document.getElementById('progress'), completed: document.getElementById('completed') };
const modal = document.getElementById('taskModal');
const form = document.getElementById('taskForm');
const searchInput = document.getElementById('searchInput');
const priorityFilter = document.getElementById('priorityFilter');
let tasks = loadTasks();
let toastTimer;

function loadTasks() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : [...defaultTasks];
  } catch (error) {
    console.warn('Could not load saved tasks:', error);
    return [...defaultTasks];
  }
}
function saveTasks() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks)); }
  catch (error) { showToast('Unable to save tasks in this browser.'); }
}
function escapeHTML(value = '') {
  return String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
}
function formatDate(date) {
  if (!date) return 'No due date';
  const parsed = new Date(`${date}T00:00:00`);
  return Number.isNaN(parsed.getTime()) ? 'No due date' : `Due ${parsed.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}`;
}
function isOverdue(date, status) {
  if (!date || status === 'completed') return false;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  return new Date(`${date}T00:00:00`) < today;
}
function renderTasks() {
  Object.values(columns).forEach(column => column.innerHTML = '');
  const query = searchInput.value.trim().toLowerCase();
  const selectedPriority = priorityFilter.value;
  const visibleTasks = tasks.filter(task => {
    const matchesText = `${task.title} ${task.description || ''}`.toLowerCase().includes(query);
    return matchesText && (selectedPriority === 'all' || task.priority === selectedPriority);
  });

  visibleTasks.forEach(task => {
    const card = document.createElement('article');
    card.className = 'task-card';
    card.innerHTML = `
      <div class="task-card-top"><span class="priority ${escapeHTML(task.priority)}">${escapeHTML(task.priority)}</span></div>
      <h4>${escapeHTML(task.title)}</h4>
      <p>${escapeHTML(task.description || 'No description added.')}</p>
      <div class="task-meta"><span class="due-date ${isOverdue(task.date, task.status) ? 'overdue' : ''}">${escapeHTML(formatDate(task.date))}${isOverdue(task.date, task.status) ? ' · Overdue' : ''}</span>
        <div class="task-actions"><button type="button" data-action="edit" data-id="${escapeHTML(task.id)}" aria-label="Edit ${escapeHTML(task.title)}">Edit</button><button type="button" class="delete-btn" data-action="delete" data-id="${escapeHTML(task.id)}" aria-label="Delete ${escapeHTML(task.title)}">×</button></div></div>
      <div class="task-meta"><span class="due-date">Move task</span><select data-action="move" data-id="${escapeHTML(task.id)}" aria-label="Change task status"><option value="todo" ${task.status === 'todo' ? 'selected' : ''}>To do</option><option value="progress" ${task.status === 'progress' ? 'selected' : ''}>In progress</option><option value="completed" ${task.status === 'completed' ? 'selected' : ''}>Completed</option></select></div>`;
    columns[task.status]?.appendChild(card);
  });

  Object.entries(columns).forEach(([status, column]) => {
    if (!column.children.length) column.innerHTML = '<div class="empty-state"><span>✧</span>No tasks here yet</div>';
    const count = tasks.filter(task => task.status === status).length;
    document.getElementById(`${status}Pill`).textContent = count;
    document.getElementById(`${status}Count`).textContent = count;
  });
  document.getElementById('totalCount').textContent = tasks.length;
}
function showToast(message) {
  const toast = document.getElementById('toast');
  toast.textContent = message; toast.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove('show'), 2400);
}
function openModal(task = null) {
  form.reset();
  document.getElementById('taskId').value = task?.id || '';
  document.getElementById('taskTitle').value = task?.title || '';
  document.getElementById('taskDescription').value = task?.description || '';
  document.getElementById('taskPriority').value = task?.priority || 'medium';
  document.getElementById('taskStatus').value = task?.status || 'todo';
  document.getElementById('taskDate').value = task?.date || '';
  document.getElementById('modalTitle').textContent = task ? 'Edit your task' : 'Create a new task';
  document.getElementById('saveTaskBtn').textContent = task ? 'Update task' : 'Save task';
  modal.classList.add('open'); modal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden'; document.getElementById('taskTitle').focus();
}
function closeModal() { modal.classList.remove('open'); modal.setAttribute('aria-hidden', 'true'); document.body.style.overflow = ''; }

document.getElementById('addTaskBtn').addEventListener('click', () => openModal());
document.getElementById('closeModal').addEventListener('click', closeModal);
document.getElementById('cancelModal').addEventListener('click', closeModal);
modal.addEventListener('click', event => { if (event.target.hasAttribute('data-close-modal')) closeModal(); });
document.addEventListener('keydown', event => { if (event.key === 'Escape' && modal.classList.contains('open')) closeModal(); });
form.addEventListener('submit', event => {
  event.preventDefault();
  const id = document.getElementById('taskId').value;
  const task = {
    id: id || (window.crypto?.randomUUID ? crypto.randomUUID() : `task-${Date.now()}`),
    title: document.getElementById('taskTitle').value.trim(),
    description: document.getElementById('taskDescription').value.trim(),
    priority: document.getElementById('taskPriority').value,
    status: document.getElementById('taskStatus').value,
    date: document.getElementById('taskDate').value
  };
  if (!task.title) return;
  if (id) { tasks = tasks.map(existing => existing.id === id ? task : existing); showToast('Task updated successfully.'); }
  else { tasks.unshift(task); showToast('New task added.'); }
  saveTasks(); renderTasks(); closeModal();
});

Object.values(columns).forEach(column => column.addEventListener('click', event => {
  const button = event.target.closest('button[data-action]'); if (!button) return;
  const task = tasks.find(item => item.id === button.dataset.id); if (!task) return;
  if (button.dataset.action === 'edit') openModal(task);
  if (button.dataset.action === 'delete') {
    if (!window.confirm(`Delete "${task.title}"?`)) return;
    tasks = tasks.filter(item => item.id !== task.id); saveTasks(); renderTasks(); showToast('Task deleted.');
  }
}));
Object.values(columns).forEach(column => column.addEventListener('change', event => {
  const select = event.target.closest('select[data-action="move"]'); if (!select) return;
  const task = tasks.find(item => item.id === select.dataset.id); if (!task) return;
  task.status = select.value; saveTasks(); renderTasks(); showToast('Task moved to a new column.');
}));
searchInput.addEventListener('input', renderTasks);
priorityFilter.addEventListener('change', renderTasks);
document.querySelectorAll('.nav-link').forEach(link => link.addEventListener('click', event => {
  event.preventDefault();
  document.querySelectorAll('.nav-link').forEach(item => item.classList.remove('active'));
  link.classList.add('active');
  const view = link.dataset.view;
  if (view === 'all') { searchInput.value = ''; priorityFilter.value = 'all'; }
  else { searchInput.value = ''; priorityFilter.value = 'all'; }
  // The board remains visible; the selected item is reflected in the active navigation state.
  if (view !== 'all') {
    const target = document.querySelector(`[data-status="${view}"]`);
    target?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  } else document.querySelector('.board-section').scrollIntoView({ behavior: 'smooth' });
}));

renderTasks();
