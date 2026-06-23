import { useEffect, useMemo, useState } from 'react';
import './App.css';
import { authAPI, todoAPI } from './api';

const SESSION_KEY = 'tasknest_session';

const categories = ['Study', 'Work', 'Personal', 'Shopping', 'Health', 'Other'];
const priorities = ['High', 'Medium', 'Low'];

const pages = [
  { id: 'dashboard', label: 'Dashboard', icon: '🏠' },
  { id: 'tasks', label: 'Tasks', icon: '✅' },
  { id: 'add', label: 'Add Task', icon: '➕' },
  { id: 'analytics', label: 'Analytics', icon: '📊' },
  { id: 'calendar', label: 'Calendar', icon: '📅' },
  { id: 'profile', label: 'Profile', icon: '👤' },
  { id: 'settings', label: 'Settings', icon: '⚙️' }
];

const emptyAuthForm = {
  name: '',
  email: '',
  password: ''
};

const emptyTaskForm = {
  title: '',
  description: '',
  category: 'Study',
  priority: 'Medium',
  dueDate: ''
};

function readSession() {
  try {
    const value = localStorage.getItem(SESSION_KEY);
    return value ? JSON.parse(value) : null;
  } catch {
    return null;
  }
}

function saveSession(user) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(user));
}

function clearSession() {
  localStorage.removeItem(SESSION_KEY);
}

function formatDate(value) {
  if (!value) return 'No due date';

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'No due date';

  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
}

function daysUntil(value) {
  if (!value) return null;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const dueDate = new Date(value);
  dueDate.setHours(0, 0, 0, 0);

  if (Number.isNaN(dueDate.getTime())) return null;

  return Math.round((dueDate - today) / (1000 * 60 * 60 * 24));
}

function App() {
  const [user, setUser] = useState(() => readSession());
  const [authMode, setAuthMode] = useState('login');
  const [authForm, setAuthForm] = useState(emptyAuthForm);
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [activePage, setActivePage] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [todos, setTodos] = useState([]);
  const [taskForm, setTaskForm] = useState(emptyTaskForm);
  const [editingId, setEditingId] = useState(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [sortBy, setSortBy] = useState('Newest');

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (user) loadTodos();
  }, [user]);

  async function loadTodos() {
    try {
      setLoading(true);
      setError('');
      const data = await todoAPI.getTodos();
      setTodos(data);
    } catch (err) {
      setError(err.message || 'Unable to load tasks.');
    } finally {
      setLoading(false);
    }
  }

  function notify(text) {
    setMessage(text);
    window.setTimeout(() => setMessage(''), 2000);
  }

  function openPage(pageId) {
    setActivePage(pageId);
    setSidebarOpen(false);
  }

  function handleAuthInput(event) {
    const { name, value } = event.target;
    setAuthForm((previous) => ({ ...previous, [name]: value }));
  }

  async function handleAuthSubmit(event) {
    event.preventDefault();

    setAuthError('');
    setAuthLoading(true);

    const name = authForm.name.trim();
    const email = authForm.email.trim().toLowerCase();
    const password = authForm.password.trim();

    if (!email || !password || (authMode === 'register' && !name)) {
      setAuthError('Please fill all fields.');
      setAuthLoading(false);
      return;
    }

    if (password.length < 4) {
      setAuthError('Password must be at least 4 characters.');
      setAuthLoading(false);
      return;
    }

    try {
      let loggedInUser;

      if (authMode === 'register') {
        loggedInUser = await authAPI.register({ name, email, password });
      } else {
        loggedInUser = await authAPI.login({ email, password });
      }

      saveSession(loggedInUser);
      setUser(loggedInUser);
      setAuthForm(emptyAuthForm);
      setActivePage('dashboard');
    } catch (err) {
      setAuthError(err.message || 'Authentication failed.');
    } finally {
      setAuthLoading(false);
    }
  }

  function logout() {
    clearSession();
    setUser(null);
    setTodos([]);
    setActivePage('dashboard');
    setSidebarOpen(false);
  }

  function handleTaskInput(event) {
    const { name, value } = event.target;
    setTaskForm((previous) => ({ ...previous, [name]: value }));
  }

  function resetTaskForm() {
    setTaskForm(emptyTaskForm);
    setEditingId(null);
    setError('');
  }

  async function handleTaskSubmit(event) {
    event.preventDefault();

    if (!taskForm.title.trim()) {
      setError('Task title is required.');
      return;
    }

    const payload = {
      title: taskForm.title.trim(),
      description: taskForm.description.trim(),
      category: taskForm.category,
      priority: taskForm.priority,
      dueDate: taskForm.dueDate || null
    };

    try {
      setSaving(true);
      setError('');

      if (editingId) {
        const updatedTodo = await todoAPI.updateTodo(editingId, payload);
        setTodos((previous) =>
          previous.map((todo) => (todo._id === editingId ? updatedTodo : todo))
        );
        notify('Task updated.');
      } else {
        const createdTodo = await todoAPI.createTodo(payload);
        setTodos((previous) => [createdTodo, ...previous]);
        notify('Task added.');
      }

      resetTaskForm();
      setActivePage('tasks');
    } catch (err) {
      setError(err.message || 'Unable to save task.');
    } finally {
      setSaving(false);
    }
  }

  function startEdit(todo) {
    setEditingId(todo._id);
    setTaskForm({
      title: todo.title || '',
      description: todo.description || '',
      category: todo.category || 'Study',
      priority: todo.priority || 'Medium',
      dueDate: todo.dueDate ? String(todo.dueDate).slice(0, 10) : ''
    });
    openPage('add');
  }

  async function toggleComplete(todo) {
    const updatedStatus = !todo.completed;

    setTodos((previous) =>
      previous.map((item) =>
        item._id === todo._id ? { ...item, completed: updatedStatus } : item
      )
    );

    try {
      setError('');
      const updatedTodo = await todoAPI.updateTodo(todo._id, {
        completed: updatedStatus
      });
      setTodos((previous) =>
        previous.map((item) => (item._id === todo._id ? updatedTodo : item))
      );
    } catch (err) {
      setError(err.message || 'Unable to update task.');
      await loadTodos();
    }
  }

  async function deleteTask(id) {
    const confirmed = window.confirm('Delete this task?');
    if (!confirmed) return;

    try {
      setError('');
      await todoAPI.deleteTodo(id);
      setTodos((previous) => previous.filter((todo) => todo._id !== id));
      notify('Task deleted.');
    } catch (err) {
      setError(err.message || 'Unable to delete task.');
    }
  }

  async function markAllComplete() {
    try {
      setError('');
      await todoAPI.markAllComplete();
      setTodos((previous) => previous.map((todo) => ({ ...todo, completed: true })));
      notify('All tasks completed.');
    } catch (err) {
      setError(err.message || 'Unable to mark all complete.');
    }
  }

  async function clearCompleted() {
    const confirmed = window.confirm('Clear completed tasks?');
    if (!confirmed) return;

    try {
      setError('');
      await todoAPI.clearCompleted();
      setTodos((previous) => previous.filter((todo) => !todo.completed));
      notify('Completed tasks cleared.');
    } catch (err) {
      setError(err.message || 'Unable to clear completed tasks.');
    }
  }

  const stats = useMemo(() => {
    const total = todos.length;
    const completed = todos.filter((todo) => todo.completed).length;
    const active = total - completed;
    const high = todos.filter((todo) => todo.priority === 'High').length;
    const overdue = todos.filter((todo) => {
      const days = daysUntil(todo.dueDate);
      return days !== null && days < 0 && !todo.completed;
    }).length;
    const completion = total ? Math.round((completed / total) * 100) : 0;

    return { total, completed, active, high, overdue, completion };
  }, [todos]);

  const filteredTodos = useMemo(() => {
    const searchText = search.toLowerCase().trim();

    return [...todos]
      .filter((todo) => {
        const text = `${todo.title || ''} ${todo.description || ''} ${
          todo.category || ''
        }`.toLowerCase();

        const matchesSearch = text.includes(searchText);
        const matchesStatus =
          statusFilter === 'All' ||
          (statusFilter === 'Active' && !todo.completed) ||
          (statusFilter === 'Completed' && todo.completed);
        const matchesCategory =
          categoryFilter === 'All' || todo.category === categoryFilter;
        const matchesPriority =
          priorityFilter === 'All' || todo.priority === priorityFilter;

        return matchesSearch && matchesStatus && matchesCategory && matchesPriority;
      })
      .sort((a, b) => {
        if (sortBy === 'Oldest') {
          return new Date(a.createdAt || 0) - new Date(b.createdAt || 0);
        }

        if (sortBy === 'Priority') {
          const order = { High: 1, Medium: 2, Low: 3 };
          return (order[a.priority] || 4) - (order[b.priority] || 4);
        }

        if (sortBy === 'Due Date') {
          const dateA = a.dueDate ? new Date(a.dueDate) : new Date('2999-12-31');
          const dateB = b.dueDate ? new Date(b.dueDate) : new Date('2999-12-31');
          return dateA - dateB;
        }

        return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
      });
  }, [todos, search, statusFilter, categoryFilter, priorityFilter, sortBy]);

  const recentTodos = useMemo(() => filteredTodos.slice(0, 4), [filteredTodos]);

  const overdueTodos = useMemo(() => {
    return todos.filter((todo) => {
      const days = daysUntil(todo.dueDate);
      return days !== null && days < 0 && !todo.completed;
    });
  }, [todos]);

  const upcomingTodos = useMemo(() => {
    return todos
      .filter((todo) => {
        const days = daysUntil(todo.dueDate);
        return days !== null && days >= 0 && !todo.completed;
      })
      .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));
  }, [todos]);

  const categoryStats = useMemo(() => {
    return categories.map((category) => ({
      name: category,
      count: todos.filter((todo) => todo.category === category).length
    }));
  }, [todos]);

  const priorityStats = useMemo(() => {
    return priorities.map((priority) => ({
      name: priority,
      count: todos.filter((todo) => todo.priority === priority).length
    }));
  }, [todos]);

  function StatsCards() {
    return (
      <section className="stats-row">
        <div className="stat-card lavender"><span>Total</span><strong>{stats.total}</strong></div>
        <div className="stat-card mint"><span>Active</span><strong>{stats.active}</strong></div>
        <div className="stat-card peach"><span>Completed</span><strong>{stats.completed}</strong></div>
        <div className="stat-card rose"><span>Overdue</span><strong>{stats.overdue}</strong></div>
      </section>
    );
  }

  function renderAuthPage() {
    return (
      <main className="auth-page">
        <section className="auth-left">
          <div className="logo-box">TN</div>
          <h1>TaskNest</h1>
          <p>
            A beautiful pastel workspace to manage tasks, priorities, deadlines,
            analytics and productivity.
          </p>
          <div className="floating-card card-one">Study Plan</div>
          <div className="floating-card card-two">Due Today</div>
          <div className="floating-card card-three">High Priority</div>
        </section>

        <section className="auth-card">
          <div className="auth-tabs">
            <button
              type="button"
              className={authMode === 'login' ? 'active' : ''}
              onClick={() => {
                setAuthMode('login');
                setAuthError('');
              }}
            >
              Login
            </button>
            <button
              type="button"
              className={authMode === 'register' ? 'active' : ''}
              onClick={() => {
                setAuthMode('register');
                setAuthError('');
              }}
            >
              Register
            </button>
          </div>

          <h2>{authMode === 'login' ? 'Welcome back' : 'Create account'}</h2>
          <p className="muted-text">
            {authMode === 'login'
              ? 'Login to open your dashboard.'
              : 'Register to start using your workspace.'}
          </p>

          {authError && <div className="error-box">{authError}</div>}

          <form onSubmit={handleAuthSubmit}>
            {authMode === 'register' && (
              <label>
                Name
                <input
                  type="text"
                  name="name"
                  placeholder="Enter your name"
                  value={authForm.name}
                  onChange={handleAuthInput}
                />
              </label>
            )}

            <label>
              Email
              <input
                type="email"
                name="email"
                placeholder="example@email.com"
                value={authForm.email}
                onChange={handleAuthInput}
              />
            </label>

            <label>
              Password
              <input
                type="password"
                name="password"
                placeholder="Minimum 4 characters"
                value={authForm.password}
                onChange={handleAuthInput}
              />
            </label>

            <button className="primary-btn full-width" type="submit" disabled={authLoading}>
              {authLoading ? 'Please wait...' : authMode === 'login' ? 'Login' : 'Register'}
            </button>
          </form>
        </section>
      </main>
    );
  }

  function renderTaskForm() {
    return (
      <form className="task-form" onSubmit={handleTaskSubmit}>
        <div className="section-title">
          <span>{editingId ? 'Edit mode' : 'Create'}</span>
          <h2>{editingId ? 'Edit Task' : 'Add New Task'}</h2>
          <p>Enter task details and save it to MongoDB through backend.</p>
        </div>

        <label>
          Title
          <input
            type="text"
            name="title"
            placeholder="Example: Complete assignment"
            value={taskForm.title}
            onChange={handleTaskInput}
          />
        </label>

        <label>
          Description
          <textarea
            name="description"
            placeholder="Add task details..."
            value={taskForm.description}
            onChange={handleTaskInput}
          />
        </label>

        <div className="form-row">
          <label>
            Category
            <select name="category" value={taskForm.category} onChange={handleTaskInput}>
              {categories.map((category) => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>
          </label>

          <label>
            Priority
            <select name="priority" value={taskForm.priority} onChange={handleTaskInput}>
              {priorities.map((priority) => (
                <option key={priority} value={priority}>{priority}</option>
              ))}
            </select>
          </label>
        </div>

        <label>
          Due Date
          <input
            type="date"
            name="dueDate"
            value={taskForm.dueDate}
            onChange={handleTaskInput}
          />
        </label>

        <div className="button-row">
          <button className="primary-btn" type="submit" disabled={saving}>
            {saving ? 'Saving...' : editingId ? 'Update Task' : 'Add Task'}
          </button>

          {editingId && (
            <button className="light-btn" type="button" onClick={resetTaskForm}>
              Cancel
            </button>
          )}
        </div>
      </form>
    );
  }

  function renderTaskCard(todo) {
    const left = daysUntil(todo.dueDate);

    return (
      <article className={`task-card ${todo.completed ? 'completed' : ''}`} key={todo._id}>
        <div className="task-main">
          <input
            type="checkbox"
            checked={Boolean(todo.completed)}
            onChange={() => toggleComplete(todo)}
          />

          <div className="task-info">
            <div className="task-title-line">
              <h3>{todo.title}</h3>
              <span className={`priority ${String(todo.priority || 'Medium').toLowerCase()}`}>
                {todo.priority || 'Medium'}
              </span>
            </div>

            {todo.description && <p>{todo.description}</p>}

            <div className="task-meta">
              <span>{todo.category || 'General'}</span>
              <span>{formatDate(todo.dueDate)}</span>
              {left !== null && !todo.completed && (
                <span className={left < 0 ? 'overdue-chip' : ''}>
                  {left < 0
                    ? `${Math.abs(left)} day(s) overdue`
                    : left === 0
                    ? 'Due today'
                    : `${left} day(s) left`}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="task-actions">
          <button type="button" onClick={() => startEdit(todo)}>
            Edit
          </button>
          <button className="danger-btn" type="button" onClick={() => deleteTask(todo._id)}>
            Delete
          </button>
        </div>
      </article>
    );
  }

  function renderTaskList(list) {
    if (loading) return <div className="empty-state">Loading tasks...</div>;

    if (list.length === 0) {
      return (
        <div className="empty-state">
          <h3>No tasks found</h3>
          <p>Create a task or change your filters.</p>
        </div>
      );
    }

    return <div className="task-list">{list.map((todo) => renderTaskCard(todo))}</div>;
  }

  function DashboardPage() {
    return (
      <>
        {StatsCards()}

        <div className="dashboard-grid">
          <section className="hero-card">
            <span>Welcome back</span>
            <h1>{user?.name}</h1>
            <p>
              You have {stats.active} active task(s), {stats.high} high priority task(s),
              and {stats.overdue} overdue task(s).
            </p>
            <button className="primary-btn" type="button" onClick={() => openPage('add')}>
              Create Task
            </button>
          </section>

          <section className="progress-card">
            <div
              className="donut"
              style={{
                background: `conic-gradient(#9b87f5 ${stats.completion * 3.6}deg, #e8eaf6 0deg)`
              }}
            >
              <span>{stats.completion}%</span>
            </div>
            <h2>Progress</h2>
            <p>{stats.completed} of {stats.total} tasks completed</p>
          </section>

          <section className="panel-card wide-card">
            <div className="panel-heading">
              <div>
                <span>Recent</span>
                <h2>Latest Tasks</h2>
              </div>
              <button className="light-btn" type="button" onClick={() => openPage('tasks')}>
                View All
              </button>
            </div>
            {renderTaskList(recentTodos)}
          </section>
        </div>
      </>
    );
  }

  function TasksPage() {
    return (
      <section className="panel-card">
        <div className="panel-heading">
          <div>
            <span>Manage</span>
            <h2>All Tasks</h2>
            <p>Search, filter, sort, edit, complete and delete tasks.</p>
          </div>
          <button className="light-btn" type="button" onClick={loadTodos}>
            Refresh
          </button>
        </div>

        <div className="filters-grid">
          <input
            type="text"
            placeholder="Search tasks..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
            <option value="All">All Status</option>
            <option value="Active">Active</option>
            <option value="Completed">Completed</option>
          </select>

          <select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}>
            <option value="All">All Categories</option>
            {categories.map((category) => (
              <option key={category} value={category}>{category}</option>
            ))}
          </select>

          <select value={priorityFilter} onChange={(event) => setPriorityFilter(event.target.value)}>
            <option value="All">All Priority</option>
            {priorities.map((priority) => (
              <option key={priority} value={priority}>{priority}</option>
            ))}
          </select>

          <select value={sortBy} onChange={(event) => setSortBy(event.target.value)}>
            <option value="Newest">Newest</option>
            <option value="Oldest">Oldest</option>
            <option value="Priority">Priority</option>
            <option value="Due Date">Due Date</option>
          </select>
        </div>

        <div className="button-row actions-row">
          <button className="success-btn" type="button" onClick={markAllComplete} disabled={stats.active === 0}>
            Mark All Complete
          </button>
          <button className="danger-soft-btn" type="button" onClick={clearCompleted} disabled={stats.completed === 0}>
            Clear Completed
          </button>
        </div>

        {renderTaskList(filteredTodos)}
      </section>
    );
  }

  function AddTaskPage() {
    return (
      <div className="two-column-grid">
        <section className="panel-card">{renderTaskForm()}</section>
        <section className="panel-card tips-card">
          <span>Tips</span>
          <h2>Better task planning</h2>
          <ul>
            <li>Use a clear and short title.</li>
            <li>Add due dates for important work.</li>
            <li>Use categories to organize tasks.</li>
            <li>Use High priority only for urgent tasks.</li>
          </ul>
        </section>
      </div>
    );
  }

  function AnalyticsPage() {
    return (
      <>
        {StatsCards()}

        <section className="panel-card">
          <div className="panel-heading">
            <div>
              <span>Insights</span>
              <h2>Analytics</h2>
              <p>Simple visual summary of your tasks.</p>
            </div>
          </div>

          <div className="analytics-grid">
            <div className="analytics-card center-card">
              <div
                className="donut large"
                style={{
                  background: `conic-gradient(#9b87f5 ${stats.completion * 3.6}deg, #e8eaf6 0deg)`
                }}
              >
                <span>{stats.completion}%</span>
              </div>
              <h3>Completion Rate</h3>
              <p>{stats.completed} completed out of {stats.total}</p>
            </div>

            <div className="analytics-card">
              <h3>Priority Split</h3>
              {priorityStats.map((item) => (
                <div className="bar-row" key={item.name}>
                  <span>{item.name}</span>
                  <div className="bar-track">
                    <div
                      className={`bar-fill ${item.name.toLowerCase()}`}
                      style={{ width: `${stats.total ? (item.count / stats.total) * 100 : 0}%` }}
                    />
                  </div>
                  <strong>{item.count}</strong>
                </div>
              ))}
            </div>

            <div className="analytics-card full-row">
              <h3>Categories</h3>
              <div className="category-cloud">
                {categoryStats.map((item) => (
                  <span key={item.name}>
                    {item.name} <strong>{item.count}</strong>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>
      </>
    );
  }

  function CalendarPage() {
    return (
      <div className="two-column-grid">
        <section className="panel-card">
          <div className="panel-heading">
            <div>
              <span>Urgent</span>
              <h2>Overdue</h2>
            </div>
          </div>
          {renderTaskList(overdueTodos)}
        </section>

        <section className="panel-card">
          <div className="panel-heading">
            <div>
              <span>Upcoming</span>
              <h2>Due Soon</h2>
            </div>
          </div>
          {renderTaskList(upcomingTodos)}
        </section>
      </div>
    );
  }

  function ProfilePage() {
    return (
      <div className="two-column-grid">
        <section className="panel-card profile-card">
          <div className="avatar">{(user?.name || 'U').charAt(0).toUpperCase()}</div>
          <h2>{user?.name}</h2>
          <p>{user?.email}</p>
          <button className="danger-soft-btn" type="button" onClick={logout}>
            Logout
          </button>
        </section>

        <section className="panel-card">
          <div className="panel-heading">
            <div>
              <span>Summary</span>
              <h2>Your Productivity</h2>
            </div>
          </div>
          <div className="summary-list">
            <p><strong>{stats.total}</strong> total tasks</p>
            <p><strong>{stats.completed}</strong> completed tasks</p>
            <p><strong>{stats.active}</strong> active tasks</p>
            <p><strong>{stats.completion}%</strong> completion rate</p>
          </div>
        </section>
      </div>
    );
  }

  function SettingsPage() {
    return (
      <section className="panel-card">
        <div className="panel-heading">
          <div>
            <span>Settings</span>
            <h2>App Controls</h2>
            <p>Manage quick actions from one place.</p>
          </div>
        </div>

        <div className="settings-list">
          <div>
            <h3>Refresh tasks</h3>
            <p>Load latest data from MongoDB.</p>
            <button className="light-btn" type="button" onClick={loadTodos}>Refresh</button>
          </div>

          <div>
            <h3>Mark all complete</h3>
            <p>Complete all active tasks.</p>
            <button className="success-btn" type="button" onClick={markAllComplete} disabled={stats.active === 0}>
              Mark All Complete
            </button>
          </div>

          <div>
            <h3>Clear completed</h3>
            <p>Delete completed tasks.</p>
            <button className="danger-soft-btn" type="button" onClick={clearCompleted} disabled={stats.completed === 0}>
              Clear Completed
            </button>
          </div>

          <div>
            <h3>Logout</h3>
            <p>Close your current session.</p>
            <button className="danger-soft-btn" type="button" onClick={logout}>Logout</button>
          </div>
        </div>
      </section>
    );
  }

  function renderActivePage() {
    if (activePage === 'tasks') return TasksPage();
    if (activePage === 'add') return AddTaskPage();
    if (activePage === 'analytics') return AnalyticsPage();
    if (activePage === 'calendar') return CalendarPage();
    if (activePage === 'profile') return ProfilePage();
    if (activePage === 'settings') return SettingsPage();

    return DashboardPage();
  }

  if (!user) return renderAuthPage();

  return (
    <main className="app-layout">
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="brand">
          <div className="brand-icon">TN</div>
          <div>
            <h2>TaskNest</h2>
            <p>Todo Workspace</p>
          </div>
        </div>

        <nav className="sidebar-nav">
          {pages.map((page) => (
            <button
              key={page.id}
              type="button"
              className={activePage === page.id ? 'active' : ''}
              onClick={() => openPage(page.id)}
            >
              <span>{page.icon}</span>
              {page.label}
            </button>
          ))}
        </nav>

        <div className="sidebar-user">
          <div className="small-avatar">{(user.name || 'U').charAt(0).toUpperCase()}</div>
          <div>
            <strong>{user.name}</strong>
            <p>{user.email}</p>
          </div>
        </div>
      </aside>

      <section className="main-area">
        <header className="topbar">
          <button className="menu-btn" type="button" onClick={() => setSidebarOpen(!sidebarOpen)}>
            ☰
          </button>
          <div>
            <span>Current Page</span>
            <h1>{pages.find((page) => page.id === activePage)?.label}</h1>
          </div>
          <button className="light-btn desktop-only" type="button" onClick={logout}>
            Logout
          </button>
        </header>

        {message && <div className="message success-message">{message}</div>}
        {error && <div className="message error-message">{error}</div>}

        {renderActivePage()}
      </section>
    </main>
  );
}

export default App;