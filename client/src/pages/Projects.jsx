import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import Modal from '../components/common/Modal';
import { formatDate } from '../utils/dateUtils';
import toast from 'react-hot-toast';

const colorPalette = ['#6366f1', '#f43f5e', '#10b981', '#f59e0b', '#3b82f6', '#8b5cf6', '#ec4899', '#14b8a6'];
const statusOptions = ['active', 'completed', 'on_hold', 'archived'];
const statusColors = { active: 'bg-emerald-500/20 text-emerald-300', completed: 'bg-blue-500/20 text-blue-300', on_hold: 'bg-amber-500/20 text-amber-300', archived: 'bg-white/10 text-white/40' };
const emptyForm = { name: '', description: '', color: '#6366f1', due_date: '', status: 'active' };

export default function Projects() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [deletingId, setDeletingId] = useState(null);
  const [statusFilter, setStatusFilter] = useState('');

  const fetchProjects = async () => {
    try {
      const params = {};
      if (statusFilter) params.status = statusFilter;
      const { data } = await api.get('/projects', { params });
      setProjects(data.data.projects);
    } catch (err) {
      console.error('Failed to load projects:', err);
      toast.error('Failed to load projects');
    } finally { setLoading(false); }
  };

  useEffect(() => { setLoading(true); fetchProjects(); }, [statusFilter]);

  const openCreate = () => { setEditingProject(null); setForm(emptyForm); setFormError(''); setShowModal(true); };
  const openEdit = (p) => {
    setEditingProject(p);
    setForm({ name: p.name, description: p.description || '', color: p.color, due_date: p.due_date ? p.due_date.split('T')[0] : '', status: p.status || 'active' });
    setFormError('');
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) { setFormError('Project name is required'); return; }
    setSaving(true);
    try {
      const payload = { ...form, name: form.name.trim(), description: form.description.trim(), due_date: form.due_date || null };
      if (editingProject) {
        const { data } = await api.put(`/projects/${editingProject.id}`, payload);
        toast.success(data.message || 'Project updated');
      } else {
        await api.post('/projects', payload);
        toast.success('Project created');
      }
      setShowModal(false);
      fetchProjects();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save');
    } finally { setSaving(false); }
  };

  const handleArchive = async (id) => {
    if (!confirm('Archive this project? It can be restored later.')) return;
    try {
      await api.post(`/projects/${id}/archive`);
      toast.success('Project archived');
      fetchProjects();
    } catch { toast.error('Failed to archive'); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this project and unlink all its tasks? This cannot be undone.')) return;
    setDeletingId(id);
    try {
      await api.delete(`/projects/${id}`);
      toast.success('Project deleted');
      setProjects(projects.filter((p) => p.id !== id));
    } catch {
      toast.error('Failed to delete project');
    } finally { setDeletingId(null); }
  };

  const isDeadlineSoon = (due_date) => {
    if (!due_date) return false;
    const d = new Date(due_date);
    const now = new Date();
    const diff = (d - now) / (1000 * 60 * 60 * 24);
    return diff >= 0 && diff <= 3;
  };

  const isOverdue = (due_date) => {
    if (!due_date) return false;
    return new Date(due_date) < new Date(new Date().toDateString());
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-white">Projects</h1>
          <p className="text-white/40 mt-1">{projects.length} project{projects.length !== 1 ? 's' : ''}</p>
        </div>
        <div className="flex gap-3">
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input-field w-auto text-sm py-2">
            <option value="">All active</option>
            {statusOptions.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
          <button id="create-project-btn" onClick={openCreate} className="btn-primary">+ New Project</button>
        </div>
      </div>

      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1,2,3].map(i => <div key={i} className="glass-card p-6 animate-pulse"><div className="w-10 h-10 rounded-xl bg-white/10 mb-4" /><div className="h-4 bg-white/10 rounded w-3/4 mb-2" /><div className="h-3 bg-white/5 rounded w-1/2" /></div>)}
        </div>
      ) : projects.length === 0 ? (
        <div className="glass-card p-12 text-center">
          <p className="text-4xl mb-3">📁</p>
          <p className="text-white/40 mb-1">No projects yet — start your first project</p>
          <p className="text-white/20 text-sm">Organize your tasks into projects to stay focused</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {projects.map((p) => {
            const pct = p.total_tasks > 0 ? Math.round((p.completed_tasks / p.total_tasks) * 100) : 0;
            return (
              <div key={p.id} className={`glass-card-hover p-6 group relative ${p.status === 'archived' ? 'opacity-60' : ''}`}>
                {/* Actions */}
                <div className="absolute top-4 right-4 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => openEdit(p)} className="p-1.5 text-white/30 hover:text-brand-400 transition-colors"><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg></button>
                  {p.status !== 'archived' && <button onClick={() => handleArchive(p.id)} className="p-1.5 text-white/30 hover:text-amber-400 transition-colors" title="Archive"><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" /></svg></button>}
                  <button onClick={() => handleDelete(p.id)} disabled={deletingId === p.id} className="p-1.5 text-white/30 hover:text-red-400 transition-colors">
                    {deletingId === p.id ? <div className="w-4 h-4 border-2 border-red-400 border-t-transparent rounded-full animate-spin" /> : <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>}
                  </button>
                </div>

                <Link to={`/projects/${p.id}`}>
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: p.color + '20' }}>
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: p.color }} />
                    </div>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${statusColors[p.status] || statusColors.active}`}>{(p.status || 'active').replace('_', ' ')}</span>
                  </div>
                  <h3 className="font-semibold text-white/90 group-hover:text-white transition-colors">{p.name}</h3>
                  {p.description && <p className="text-sm text-white/30 mt-1 line-clamp-2">{p.description}</p>}

                  {/* Deadline */}
                  {p.due_date && (
                    <p className={`text-xs mt-2 ${isOverdue(p.due_date) ? 'text-red-400' : isDeadlineSoon(p.due_date) ? 'text-amber-400' : 'text-white/30'}`}>
                      {isOverdue(p.due_date) ? '⚠ Overdue' : isDeadlineSoon(p.due_date) ? '⏱ Due soon' : '📅'} — {formatDate(p.due_date)}
                    </p>
                  )}

                  {/* Mini stats */}
                  <div className="grid grid-cols-4 gap-2 mt-4 text-center">
                    <div className="bg-white/5 rounded-lg p-2"><p className="text-xs text-white/30">Total</p><p className="text-sm font-bold text-white/70">{p.total_tasks}</p></div>
                    <div className="bg-emerald-500/10 rounded-lg p-2"><p className="text-xs text-emerald-400/50">Done</p><p className="text-sm font-bold text-emerald-400">{p.completed_tasks}</p></div>
                    <div className="bg-blue-500/10 rounded-lg p-2"><p className="text-xs text-blue-400/50">Active</p><p className="text-sm font-bold text-blue-400">{p.in_progress_tasks || 0}</p></div>
                    <div className="bg-red-500/10 rounded-lg p-2"><p className="text-xs text-red-400/50">Missed</p><p className="text-sm font-bold text-red-400">{p.missed_tasks || 0}</p></div>
                  </div>

                  {/* Progress bar */}
                  <div className="mt-3">
                    <div className="flex items-center justify-between text-xs text-white/40 mb-1.5">
                      <span>{p.completed_tasks} of {p.total_tasks} tasks</span>
                      <span>{pct}%</span>
                    </div>
                    <div className="w-full bg-white/5 rounded-full h-2">
                      <div className="h-2 rounded-full transition-all duration-700" style={{ width: `${pct}%`, backgroundColor: p.color }} />
                    </div>
                  </div>
                </Link>
              </div>
            );
          })}
        </div>
      )}

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editingProject ? 'Edit Project' : 'New Project'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label-text">Name</label>
            <input className={`input-field ${formError ? 'border-red-500/40' : ''}`} value={form.name} onChange={(e) => { setForm({ ...form, name: e.target.value }); setFormError(''); }} required />
            {formError && <p className="text-xs text-red-400 mt-1">{formError}</p>}
          </div>
          <div><label className="label-text">Description</label><textarea className="input-field min-h-[80px] resize-none" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label-text">Deadline (optional)</label>
              <input type="date" className="input-field" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} />
            </div>
            <div>
              <label className="label-text">Status</label>
              <select className="input-field" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                {statusOptions.filter(s => s !== 'archived').map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="label-text">Color</label>
            <div className="flex gap-2 flex-wrap">
              {colorPalette.map((c) => (
                <button key={c} type="button" onClick={() => setForm({ ...form, color: c })} className={`w-8 h-8 rounded-lg transition-all ${form.color === c ? 'ring-2 ring-white ring-offset-2 ring-offset-surface-800 scale-110' : 'hover:scale-105'}`} style={{ backgroundColor: c }} />
              ))}
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => setShowModal(false)} className="btn-secondary flex-1">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary flex-1">{saving ? 'Saving...' : editingProject ? 'Update' : 'Create'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
