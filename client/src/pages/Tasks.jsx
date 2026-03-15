import { useState, useEffect, useCallback, useRef } from 'react';
import api from '../api/axios';
import Modal from '../components/common/Modal';
import { formatDate, formatTime, isOverdue } from '../utils/dateUtils';
import toast from 'react-hot-toast';

const priorityOptions = ['low', 'medium', 'high'];
const filterStatusOptions = ['todo', 'in_progress', 'done', 'missed', 'archived'];
const activeStatusOptions = ['todo', 'in_progress', 'done'];
const sortOptions = [
  { value: 'priority', label: 'Priority' },
  { value: 'due_date', label: 'Due Date' },
  { value: 'created_at', label: 'Created' },
  { value: 'title', label: 'Alphabetical' },
];

const priorityColor = { high: 'bg-red-500', medium: 'bg-amber-500', low: 'bg-emerald-500' };
const priorityBorder = { high: 'border-l-red-500', medium: 'border-l-amber-500', low: 'border-l-emerald-500' };

const formatDateToLocal = (date) => {
  if (!date) return date;
  // If the date is already a perfect YYYY-MM-DD string, passing it to new Date() parses it as UTC, 
  // causing getDate() to shift back one day in negative timezones.
  // To protect user intent, if it's already cleanly formatted, return it verbatim.
  if (typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)) return date;
  
  const d = new Date(date);
  // Re-assemble it locally as requested!
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
};

const isTaskOverdue = (task) => {
  if (!task.due_date || (task.status !== 'todo' && task.status !== 'in_progress')) return false;
  const dateStr = task.due_date.split('T')[0];
  const timeStr = task.due_time || '23:59:59';
  const [year, month, day] = dateStr.split('-').map(Number);
  const [hours, minutes, seconds] = timeStr.split(':').map(Number);
  const dueDateTime = new Date(year, month - 1, day, hours, minutes, seconds || 0);
  return dueDateTime < new Date();
};

const emptyForm = { title: '', description: '', due_date: '', due_time: '', priority: 'medium', status: 'todo', project_id: '' };

export default function Tasks() {
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [filters, setFilters] = useState({ status: '', priority: '', project_id: '', date_from: '', date_to: '' });
  const [sortBy, setSortBy] = useState('priority');
  const [sortOrder, setSortOrder] = useState('desc');
  const [formErrors, setFormErrors] = useState({});
  const [expandedTask, setExpandedTask] = useState(null);
  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  const [quickTitle, setQuickTitle] = useState('');
  const [quickDue, setQuickDue] = useState('');
  const [taskToDelete, setTaskToDelete] = useState(null);
  const intervalRef = useRef(null);

  const fetchTasks = async () => {
    try {
      const params = { sort_by: sortBy, sort_order: sortOrder };
      if (filters.status) params.status = filters.status;
      if (filters.priority) params.priority = filters.priority;
      if (filters.project_id) params.project_id = filters.project_id;
      if (filters.date_from) params.date_from = filters.date_from;
      if (filters.date_to) params.date_to = filters.date_to;
      const { data } = await api.get('/tasks', { params });
      setTasks(data.data.tasks);
    } catch (err) {
      console.error('Failed to fetch tasks:', err);
      toast.error('Failed to load tasks');
    } finally { setLoading(false); }
  };

  useEffect(() => {
    api.get('/projects').then((r) => setProjects(r.data.data.projects)).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    fetchTasks();
  }, [filters.status, filters.priority, filters.project_id, filters.date_from, filters.date_to, sortBy, sortOrder]);

  // Keyboard shortcut: N for quick add
  useEffect(() => {
    const handler = (e) => {
      if (e.key === 'n' && !e.ctrlKey && !e.metaKey && !e.altKey && !['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) {
        e.preventDefault();
        setShowQuickAdd(true);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  // Real-time missed task detection
  useEffect(() => {
    const checkMissedTasks = () => {
      const now = new Date();
      console.log('MISS CHECK - current time:', now.toLocaleTimeString());
      
      setTasks(prevTasks => 
        prevTasks.map(task => {
          if (task.status !== 'todo' && task.status !== 'in_progress') return task;
          if (!task.due_date) return task;
          
          const dateStr = task.due_date.split('T')[0];
          const timeStr = task.due_time || '23:59:59';
          const [year, month, day] = dateStr.split('-').map(Number);
          const [hours, minutes, seconds] = timeStr.split(':').map(Number);
          const dueDateTime = new Date(year, month - 1, day, hours, minutes, seconds || 0);

          // Only auto-mark missed if the task actually passed its deadline _after_ it was created
          const createdAt = new Date(task.created_at);
          const wasCreatedPastDue = createdAt > dueDateTime;
          
          console.log('Checking:', task.title, '| due:', dueDateTime.toLocaleTimeString(), '| now:', now.toLocaleTimeString(), '| overdue:', dueDateTime <= now);
          
          if (dueDateTime <= now && !wasCreatedPastDue) {
            api.put(`/tasks/${task.id}`, { status: 'missed' }).catch(console.error);
            return { ...task, status: 'missed' };
          }
          return task;
        })
      );
    };

    checkMissedTasks(); // run immediately on mount
    const interval = setInterval(checkMissedTasks, 30000);
    return () => clearInterval(interval);
  }, []);

  const openCreate = () => { setEditingTask(null); setForm(emptyForm); setFormErrors({}); setShowModal(true); };
  const openEdit = (t) => {
    setEditingTask(t);
    setForm({
      title: t.title, description: t.description || '', due_date: t.due_date ? t.due_date.split('T')[0] : '',
      due_time: t.due_time || '', priority: t.priority, status: t.status, project_id: t.project_id || '',
    });
    setFormErrors({});
    setShowModal(true);
  };

  const validateForm = () => {
    const errs = {};
    if (!form.title.trim()) errs.title = 'Title is required';
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const getDateWarning = () => {
    if (!form.due_date) return null;
    const now = new Date();
    const [year, month, day] = form.due_date.split('-').map(Number);
    const due = new Date(year, month - 1, day);
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    
    if (due < today) return 'Due date is in the past';
    
    if (form.due_time && due.getTime() === today.getTime()) {
      const [hours, minutes] = form.due_time.split(':').map(Number);
      const dueTime = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hours, minutes);
      if (dueTime < now) return 'Due time has already passed today';
    }
    return null;
  };
  const dateWarning = getDateWarning();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;
    setSaving(true);
    try {
      const payload = { ...form, title: form.title.trim(), description: form.description.trim(), project_id: form.project_id || null };
      
      if (payload.due_date && payload.due_time) {
        const [year, month, day] = payload.due_date.split('-').map(Number);
        const [hours, minutes] = payload.due_time.split(':').map(Number);
        const newDue = new Date(year, month - 1, day, hours, minutes);
        if (newDue > new Date() && payload.status === 'missed') {
          payload.status = 'todo';
        }
      }

      if (payload.due_date) payload.due_date = formatDateToLocal(payload.due_date);
      
      if (editingTask) {
        const res = await api.put(`/tasks/${editingTask.id}`, payload);
        toast.success('Task updated');
        setTasks(prev => prev.map(t => t.id === editingTask.id ? res.data.data.task : t));
      } else {
        await api.post('/tasks', payload);
        toast.success('Task created');
        fetchTasks();
      }
      setShowModal(false);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save task');
    } finally { setSaving(false); }
  };

  const handleQuickAdd = async (e) => {
    e.preventDefault();
    if (!quickTitle.trim()) return;
    try {
      await api.post('/tasks', { 
        title: quickTitle.trim(), 
        due_date: quickDue ? formatDateToLocal(quickDue) : null, 
        priority: 'medium', 
        status: 'todo' 
      });
      toast.success('Task created');
      setShowQuickAdd(false);
      setQuickTitle('');
      setQuickDue('');
      fetchTasks();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create task');
    }
  };

  const handleDelete = (id) => {
    setTaskToDelete(id);
  };

  const confirmDelete = async () => {
    if (!taskToDelete) return;
    try {
      await api.delete(`/tasks/${taskToDelete}`);
      toast.success('Task deleted');
      setTasks(tasks.filter((t) => t.id !== taskToDelete));
      setTaskToDelete(null);
    } catch { toast.error('Failed to delete'); }
  };

  const handleRestore = async (id) => {
    try {
      await api.patch(`/tasks/${id}/restore`);
      toast.success('Task restored');
      fetchTasks();
    } catch { toast.error('Failed to restore task'); }
  };

  const toggleStatus = async (task) => {
    const next = task.status === 'done' ? 'todo' : 'done';
    setTasks((prev) => prev.map((t) => t.id === task.id ? { ...t, status: next } : t));
    try {
      await api.put(`/tasks/${task.id}`, { status: next });
    } catch (err) {
      setTasks((prev) => prev.map((t) => t.id === task.id ? { ...t, status: task.status } : t));
      toast.error(err.response?.data?.message || 'Failed to update');
    }
  };

  // Check if task is due within 30 minutes
  const isDueSoon = (task) => {
    if (!task.due_date || !task.due_time || task.status === 'done' || task.status === 'archived' || task.status === 'missed') return false;
    const dueStr = `${task.due_date.split('T')[0]}T${task.due_time}`;
    const due = new Date(dueStr);
    const now = new Date();
    const diff = due - now;
    return diff > 0 && diff <= 30 * 60 * 1000;
  };

  const clearFilters = () => {
    setFilters({ status: '', priority: '', project_id: '', date_from: '', date_to: '' });
    setSortBy('priority');
    setSortOrder('desc');
  };

  const hasActiveFilters = filters.status || filters.priority || filters.project_id || filters.date_from || filters.date_to;
  const activeTasks = tasks.filter((t) => t.status !== 'archived');
  const archivedTasks = tasks.filter((t) => t.status === 'archived');
  const isArchivedFilter = filters.status === 'archived';

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-white">Tasks</h1>
          <p className="text-white/40 mt-1">{tasks.length} task{tasks.length !== 1 ? 's' : ''} · Press <kbd className="px-1.5 py-0.5 rounded bg-white/10 text-xs text-white/50 font-mono">N</kbd> to quick add</p>
        </div>
        <button id="create-task-btn" onClick={openCreate} className="btn-primary">+ New Task</button>
      </div>

      {/* Filters & Sort */}
      <div className="glass-card p-4 space-y-3">
        <div className="flex flex-wrap gap-3 items-center">
          <select id="filter-status" value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })} className="input-field w-auto text-sm py-2">
            <option value="">All statuses</option>
            {filterStatusOptions.map((s) => <option key={s} value={s}>{s === 'missed' ? '🔴 Missed' : s.replace('_', ' ')}</option>)}
          </select>
          <select id="filter-priority" value={filters.priority} onChange={(e) => setFilters({ ...filters, priority: e.target.value })} className="input-field w-auto text-sm py-2">
            <option value="">All priorities</option>
            {priorityOptions.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
          <select value={filters.project_id} onChange={(e) => setFilters({ ...filters, project_id: e.target.value })} className="input-field w-auto text-sm py-2">
            <option value="">All projects</option>
            {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <div className="flex items-center gap-2">
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="input-field w-auto text-sm py-2">
              {sortOptions.map((s) => <option key={s.value} value={s.value}>Sort: {s.label}</option>)}
            </select>
            <button onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')} className="btn-ghost p-2" title={sortOrder === 'asc' ? 'Ascending' : 'Descending'}>
              {sortOrder === 'asc' ? '↑' : '↓'}
            </button>
          </div>
          {hasActiveFilters && <button onClick={clearFilters} className="text-xs text-brand-400 hover:text-brand-300">Clear filters</button>}
        </div>
        {/* Date range */}
        <div className="flex flex-wrap gap-3 items-center">
          <label className="text-xs text-white/40">Date range:</label>
          <input type="date" value={filters.date_from} onChange={(e) => setFilters({ ...filters, date_from: e.target.value })} className="input-field w-auto text-sm py-1.5" />
          <span className="text-white/20">to</span>
          <input type="date" value={filters.date_to} onChange={(e) => setFilters({ ...filters, date_to: e.target.value })} className="input-field w-auto text-sm py-1.5" />
        </div>
      </div>

      {/* Task list */}
      {loading ? (
        <div className="space-y-3">
          {[1,2,3].map(i => <div key={i} className="glass-card p-5 animate-pulse"><div className="h-4 bg-white/10 rounded w-3/4 mb-2" /><div className="h-3 bg-white/5 rounded w-1/2" /></div>)}
        </div>
      ) : tasks.length === 0 ? (
        <div className="glass-card p-12 text-center">
          <p className="text-4xl mb-3">📝</p>
          <p className="text-white/40 mb-1">{hasActiveFilters ? 'No tasks match your filters' : 'No tasks yet — create your first task'}</p>
          <p className="text-white/20 text-sm">{hasActiveFilters ? 'Try changing or clearing your filters' : 'Click "+ New Task" or press N to get started'}</p>
        </div>
      ) : (
        <>
          {activeTasks.length > 0 && (
            <div className="space-y-3">
              {activeTasks.map((task) => (
            <div key={task.id} className={`glass-card-hover p-4 lg:p-5 border-l-4 ${priorityBorder[task.priority] || 'border-l-white/10'} ${task.status === 'missed' ? 'ring-1 ring-red-500/30' : ''} ${task.status === 'archived' ? 'opacity-50' : ''}`}>
              <div className="flex items-start gap-4 group">
                <button onClick={() => toggleStatus(task)} disabled={task.status === 'archived'} className={`mt-0.5 w-5 h-5 rounded-full border-2 flex-shrink-0 flex items-center justify-center transition-all ${task.status === 'done' ? 'border-emerald-400 bg-emerald-400/20' : task.status === 'missed' ? 'border-red-400 bg-red-400/20' : task.status === 'archived' ? 'border-white/10 bg-white/5' : 'border-white/20 hover:border-brand-400'}`}>
                  {task.status === 'done' && <svg className="w-3 h-3 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>}
                  {task.status === 'missed' && <svg className="w-3 h-3 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" /></svg>}
                </button>
                <div className="flex-1 min-w-0 cursor-pointer" onClick={() => setExpandedTask(expandedTask === task.id ? null : task.id)}>
                  <div className="flex items-start justify-between gap-2">
                    <p className={`font-medium ${task.status === 'done' || task.status === 'archived' ? 'text-white/30 line-through' : task.status === 'missed' ? 'text-red-300' : 'text-white/90'}`}>{task.title}</p>
                    <div className="flex items-center gap-2 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={(e) => { e.stopPropagation(); openEdit(task); }} className="p-1.5 text-white/30 hover:text-brand-400 transition-colors"><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg></button>
                      <button onClick={(e) => { e.stopPropagation(); handleDelete(task.id); }} className="p-1.5 text-white/30 hover:text-red-400 transition-colors"><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg></button>
                    </div>
                  </div>
                  {task.description && <p className="text-sm text-white/30 mt-1 line-clamp-1">{task.description}</p>}
                  <div className="flex flex-wrap items-center gap-2 mt-2">
                    <span className="flex items-center gap-1">
                      <span className={`w-2 h-2 rounded-full ${priorityColor[task.priority]}`} />
                      <span className="text-xs text-white/40">{task.priority}</span>
                    </span>
                    {task.status === 'missed' ? (
                      <span className="badge bg-red-500/20 text-red-300 border-red-500/30">Missed</span>
                    ) : (
                      <span className={`badge badge-${task.status}`}>{task.status.replace('_', ' ')}</span>
                    )}
                    {isTaskOverdue(task) && (
                      <span className="badge bg-red-500/20 text-red-300 border-red-500/30">Overdue</span>
                    )}
                    {isDueSoon(task) && <span className="badge bg-orange-500/20 text-orange-300 border-orange-500/30 animate-pulse">⏱ Due Soon</span>}
                    {task.due_date && (
                      <span className={`text-xs ${isTaskOverdue(task) ? 'text-red-400' : 'text-white/30'}`}>
                        📅 {formatDate(task.due_date)} {task.due_time ? `· ${formatTime(task.due_time)}` : ''}
                      </span>
                    )}
                    {task.project_name && (
                      <span className="text-xs px-2 py-0.5 rounded-full border" style={{ borderColor: (task.project_color || '#6366f1') + '40', color: task.project_color || '#6366f1' }}>{task.project_name}</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Expanded detail view */}
              {expandedTask === task.id && (
                <div className="mt-4 pt-4 border-t border-white/5 animate-fade-in">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs text-white/30 mb-1">Description</p>
                      <p className="text-sm text-white/60">{task.description || 'No description'}</p>
                    </div>
                    <div className="space-y-2">
                      <div><p className="text-xs text-white/30">Created</p><p className="text-sm text-white/60">{new Date(task.created_at).toLocaleString()}</p></div>
                      <div><p className="text-xs text-white/30">Updated</p><p className="text-sm text-white/60">{new Date(task.updated_at).toLocaleString()}</p></div>
                      {task.completed_at && <div><p className="text-xs text-white/30">Completed</p><p className="text-sm text-emerald-400">{new Date(task.completed_at).toLocaleString()}</p></div>}
                    </div>
                  </div>
                  <div className="flex gap-2 mt-4">
                    <button onClick={() => openEdit(task)} className="btn-secondary text-sm py-1.5 px-3">Edit</button>
                    {task.status === 'missed' && <button onClick={() => toggleStatus(task)} className="btn-primary text-sm py-1.5 px-3">Mark as Done (Late)</button>}
                  </div>
                </div>
              )}
            </div>
              ))}
            </div>
          )}

          {/* Archived Section */}
          {archivedTasks.length > 0 && (
            <div className="mt-8 pt-6 border-t border-white/10">
              <button 
                onClick={() => setShowArchived(!showArchived)}
                className="flex items-center gap-2 text-white/50 hover:text-white/80 transition-colors font-medium text-sm mb-4"
              >
                <svg className={`w-4 h-4 transition-transform ${(isArchivedFilter || showArchived) ? 'rotate-90' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
                Archived ({archivedTasks.length})
              </button>
              
              {(isArchivedFilter || showArchived) && (
                <div className="space-y-3">
                  {archivedTasks.map(task => (
                    <div key={task.id} className="glass-card p-4 flex items-center justify-between opacity-60 hover:opacity-100 transition-opacity">
                      <div>
                        <p className="text-white/50 line-through text-sm font-medium">{task.title}</p>
                        <p className="text-xs text-white/30 mt-1">
                          Completed: {task.completed_at ? new Date(task.completed_at).toLocaleDateString() : 'Unknown'}
                        </p>
                      </div>
                      <button onClick={() => handleRestore(task.id)} className="btn-secondary text-xs py-1.5 px-4 hover:text-brand-300">
                        Restore
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* Quick Add Modal */}
      <Modal isOpen={showQuickAdd} onClose={() => setShowQuickAdd(false)} title="Quick Add Task">
        <form onSubmit={handleQuickAdd} className="space-y-4">
          <div>
            <input className="input-field" placeholder="Task title..." value={quickTitle} onChange={(e) => setQuickTitle(e.target.value)} autoFocus />
          </div>
          <div>
            <input type="date" className="input-field" value={quickDue} onChange={(e) => setQuickDue(e.target.value)} />
          </div>
          <p className="text-xs text-white/30">Press Enter to create</p>
          <div className="flex gap-3">
            <button type="button" onClick={() => setShowQuickAdd(false)} className="btn-secondary flex-1">Cancel</button>
            <button type="submit" disabled={!quickTitle.trim()} className="btn-primary flex-1">Create</button>
          </div>
        </form>
      </Modal>

      {/* Create/Edit Modal */}
      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editingTask ? 'Edit Task' : 'New Task'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label-text">Title</label>
            <input className={`input-field ${formErrors.title ? 'border-red-500/40' : ''}`} value={form.title} onChange={(e) => { setForm({ ...form, title: e.target.value }); setFormErrors({ ...formErrors, title: undefined }); }} required />
            {formErrors.title && <p className="text-xs text-red-400 mt-1">{formErrors.title}</p>}
          </div>
          <div><label className="label-text">Description</label><textarea className="input-field min-h-[80px] resize-none" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label-text">Due Date</label>
              <input type="date" className="input-field" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} />
              {dateWarning === 'Due date is in the past' && <p className="text-xs text-amber-400 mt-1">⚠ {dateWarning}</p>}
            </div>
            <div>
              <label className="label-text">Due Time</label>
              <input type="time" className="input-field" value={form.due_time} onChange={(e) => setForm({ ...form, due_time: e.target.value })} />
              {dateWarning === 'Due time has already passed today' && <p className="text-xs text-amber-400 mt-1">⚠ {dateWarning}</p>}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="label-text">Priority</label><select className="input-field" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>{priorityOptions.map((p) => <option key={p} value={p}>{p}</option>)}</select></div>
            <div>
              <label className="label-text">Status</label>
              <select className={`input-field ${formErrors.status ? 'border-red-500/40 focus:ring-red-500/30' : ''}`} value={form.status} onChange={(e) => { setForm({ ...form, status: e.target.value }); setFormErrors({ ...formErrors, status: undefined }); }}>
                {activeStatusOptions.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                {/* Keep existing status if editing a missed/archived task */}
                {editingTask && !activeStatusOptions.includes(form.status) && (
                  <option value={form.status}>{form.status.replace('_', ' ')} (System)</option>
                )}
              </select>
              {formErrors.status && <p className="text-xs text-red-400 mt-1">{formErrors.status}</p>}
            </div>
          </div>
          <div><label className="label-text">Project</label><select className="input-field" value={form.project_id} onChange={(e) => setForm({ ...form, project_id: e.target.value })}><option value="">No project</option>{projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => setShowModal(false)} className="btn-secondary flex-1">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary flex-1">{saving ? 'Saving...' : editingTask ? 'Update' : 'Create'}</button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal isOpen={!!taskToDelete} onClose={() => setTaskToDelete(null)} title="Delete Task">
        <div className="space-y-6">
          <p className="text-white/80 text-sm">
            Are you sure you want to delete this task? This action cannot be undone.
          </p>
          <div className="flex gap-3">
            <button onClick={() => setTaskToDelete(null)} className="btn-secondary flex-1">Cancel</button>
            <button onClick={confirmDelete} className="bg-red-500 hover:bg-red-600 text-white font-medium py-2 px-4 rounded-lg flex-1 transition-colors">Delete</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
