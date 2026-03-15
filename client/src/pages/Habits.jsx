import { useState, useEffect } from 'react';
import api from '../api/axios';
import Modal from '../components/common/Modal';
import toast from 'react-hot-toast';

const colorPalette = ['#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6', '#ec4899', '#14b8a6', '#6366f1'];
const frequencyOptions = [
  { value: 'daily', label: 'Every day' },
  { value: 'weekly', label: 'Once a week' },
  { value: 'specific_days', label: 'Specific days' },
];
const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const emptyForm = { name: '', color: '#10b981', frequency: 'daily', frequency_days: '' };

export default function Habits() {
  const [habits, setHabits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingHabit, setEditingHabit] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [togglingId, setTogglingId] = useState(null);
  const [weeklyReport, setWeeklyReport] = useState(null);
  const [habitHistory, setHabitHistory] = useState({});
  const [toggleNote, setToggleNote] = useState('');
  const [showNoteFor, setShowNoteFor] = useState(null);
  const [selectedDays, setSelectedDays] = useState([]);

  const fetchHabits = async () => {
    try {
      const { data } = await api.get('/habits');
      setHabits(data.data.habits);
    } catch (err) {
      console.error('Failed to load habits:', err);
      toast.error('Failed to load habits');
    } finally { setLoading(false); }
  };

  const fetchWeeklyReport = async () => {
    try {
      const { data } = await api.get('/habits/weekly-report');
      setWeeklyReport(data.data.report);
    } catch { /* non-fatal */ }
  };

  const fetchHistory = async (habitId) => {
    try {
      const { data } = await api.get(`/habits/${habitId}/history`);
      setHabitHistory(prev => ({ ...prev, [habitId]: data.data.history }));
    } catch { /* non-fatal */ }
  };

  useEffect(() => { fetchHabits(); fetchWeeklyReport(); }, []);

  const openCreate = () => { setEditingHabit(null); setForm(emptyForm); setSelectedDays([]); setFormError(''); setShowModal(true); };
  const openEdit = (h) => {
    setEditingHabit(h);
    const days = h.frequency_days ? h.frequency_days.split(',').map(Number) : [];
    setSelectedDays(days);
    setForm({ name: h.name, color: h.color, frequency: h.frequency || 'daily', frequency_days: h.frequency_days || '' });
    setFormError('');
    setShowModal(true);
  };

  const toggleDay = (dayNum) => {
    setSelectedDays(prev => {
      const next = prev.includes(dayNum) ? prev.filter(d => d !== dayNum) : [...prev, dayNum].sort();
      setForm(f => ({ ...f, frequency_days: next.join(',') }));
      return next;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) { setFormError('Habit name is required'); return; }
    setSaving(true);
    try {
      const payload = { ...form, name: form.name.trim(), frequency_days: form.frequency === 'specific_days' ? form.frequency_days : null };
      if (editingHabit) {
        await api.put(`/habits/${editingHabit.id}`, payload);
        toast.success('Habit updated');
      } else {
        await api.post('/habits', payload);
        toast.success('Habit created');
      }
      setShowModal(false);
      fetchHabits();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save');
    } finally { setSaving(false); }
  };

  const handleToggle = async (id, withNote = false) => {
    if (withNote && !toggleNote.trim() && showNoteFor === id) {
      // User wants to add note
    }
    setTogglingId(id);
    setHabits(prev => prev.map(h => h.id === id ? { ...h, completed_today: !h.completed_today, current_streak: h.completed_today ? Math.max(0, h.current_streak - 1) : h.current_streak + 1 } : h));
    try {
      const body = showNoteFor === id && toggleNote.trim() ? { note: toggleNote.trim() } : {};
      const { data } = await api.post(`/habits/${id}/toggle`, body);
      toast.success(data.data.completed ? '🔥 Habit completed!' : 'Unchecked');
      setToggleNote('');
      setShowNoteFor(null);
      fetchHabits();
      fetchWeeklyReport();
    } catch {
      fetchHabits();
      toast.error('Failed to toggle');
    } finally { setTogglingId(null); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this habit? Your streak history will be permanently lost.')) return;
    try {
      await api.delete(`/habits/${id}`);
      toast.success('Habit deleted');
      setHabits(habits.filter(h => h.id !== id));
    } catch { toast.error('Failed to delete'); }
  };

  const completedCount = habits.filter(h => h.completed_today).length;

  // Generate last 30 days for calendar dots
  const getLast30Days = () => {
    const days = [];
    for (let i = 29; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      days.push(d.toISOString().split('T')[0]);
    }
    return days;
  };
  const last30 = getLast30Days();

  const weeklyPct = weeklyReport && weeklyReport.length > 0
    ? Math.round(weeklyReport.reduce((a, r) => a + r.completed_days, 0) / weeklyReport.reduce((a, r) => a + r.expected_days, 0) * 100) || 0
    : 0;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-white">Habits</h1>
          <p className="text-white/40 mt-1">{completedCount} of {habits.length} completed today</p>
        </div>
        <button id="create-habit-btn" onClick={openCreate} className="btn-primary">+ New Habit</button>
      </div>

      {/* Weekly Report + Progress */}
      {habits.length > 0 && (
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="glass-card p-5">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-white/50">Today's Progress</span>
              <span className="text-sm font-bold text-brand-400">{Math.round((completedCount / habits.length) * 100)}%</span>
            </div>
            <div className="w-full bg-white/5 rounded-full h-3">
              <div className="h-3 rounded-full bg-gradient-to-r from-brand-600 to-brand-400 transition-all duration-700" style={{ width: `${(completedCount / habits.length) * 100}%` }} />
            </div>
          </div>
          <div className="glass-card p-5">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-white/50">This Week</span>
              <span className="text-sm font-bold text-brand-400">{weeklyPct}%</span>
            </div>
            <div className="w-full bg-white/5 rounded-full h-3">
              <div className="h-3 rounded-full bg-gradient-to-r from-purple-600 to-purple-400 transition-all duration-700" style={{ width: `${weeklyPct}%` }} />
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <div className="grid sm:grid-cols-2 gap-4">
          {[1,2].map(i => <div key={i} className="glass-card p-5 animate-pulse"><div className="flex items-start gap-3"><div className="w-7 h-7 rounded-lg bg-white/10" /><div className="flex-1"><div className="h-4 bg-white/10 rounded w-1/2 mb-2" /><div className="h-3 bg-white/5 rounded w-1/3" /></div></div></div>)}
        </div>
      ) : habits.length === 0 ? (
        <div className="glass-card p-12 text-center">
          <p className="text-4xl mb-3">🔥</p>
          <p className="text-white/40 mb-1">No habits yet — build your first habit</p>
          <p className="text-white/20 text-sm">Consistency is key — start small and build up!</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          {habits.map(habit => (
            <div key={habit.id} className="glass-card-hover p-5 group">
              <div className="flex items-start justify-between mb-3">
                <button onClick={() => {
                  if (!habit.completed_today) { setShowNoteFor(habit.id); }
                  else { handleToggle(habit.id); }
                }} disabled={togglingId === habit.id} className={`w-7 h-7 rounded-lg border-2 flex items-center justify-center flex-shrink-0 transition-all duration-300 ${habit.completed_today ? 'bg-emerald-400/20 border-emerald-400 scale-105' : 'border-white/20 hover:border-brand-400'}`}>
                  {togglingId === habit.id ? (
                    <div className="w-3 h-3 border-2 border-brand-400 border-t-transparent rounded-full animate-spin" />
                  ) : habit.completed_today ? (
                    <svg className="w-4 h-4 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
                  ) : null}
                </button>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => openEdit(habit)} className="p-1.5 text-white/30 hover:text-brand-400"><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg></button>
                  <button onClick={() => handleDelete(habit.id)} className="p-1.5 text-white/30 hover:text-red-400"><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg></button>
                </div>
              </div>
              <h3 className="font-semibold text-white/90 mb-1">{habit.name}</h3>
              <div className="flex items-center gap-2 text-xs text-white/30 mb-3">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: habit.color }} />
                <span>{(habit.frequency || 'daily') === 'specific_days' && habit.frequency_days
                  ? habit.frequency_days.split(',').map(d => dayNames[d - 1]).join(', ')
                  : (habit.frequency || 'daily').replace('_', ' ')}</span>
              </div>

              {/* Note input when completing */}
              {showNoteFor === habit.id && !habit.completed_today && (
                <div className="mb-3 animate-fade-in">
                  <input className="input-field text-sm py-1.5" placeholder="Add a note (optional)..." value={toggleNote} onChange={(e) => setToggleNote(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') handleToggle(habit.id); }} autoFocus />
                  <div className="flex gap-2 mt-2">
                    <button onClick={() => handleToggle(habit.id)} className="btn-primary text-xs py-1 px-3">Complete</button>
                    <button onClick={() => { setShowNoteFor(null); setToggleNote(''); }} className="btn-secondary text-xs py-1 px-3">Cancel</button>
                  </div>
                </div>
              )}

              {/* 30-day completion calendar */}
              <div className="flex gap-0.5 flex-wrap mb-3" onClick={() => fetchHistory(habit.id)}>
                {last30.map(date => {
                  const historyEntry = (habitHistory[habit.id] || []).find(h => h.log_date?.split('T')[0] === date);
                  const isToday = date === new Date().toISOString().split('T')[0];
                  const isFuture = new Date(date) > new Date();
                  let dotColor = 'bg-white/10'; // default
                  if (historyEntry?.completed) dotColor = 'bg-emerald-500';
                  else if (isToday && habit.completed_today) dotColor = 'bg-emerald-500';
                  else if (!isFuture && !isToday) dotColor = 'bg-red-500/40';
                  else if (isFuture) dotColor = 'bg-white/5';

                  return <div key={date} className={`w-2.5 h-2.5 rounded-sm ${dotColor}`} title={date} />;
                })}
              </div>

              {/* Streak */}
              <div className="flex items-center justify-between">
                <span className="text-xs text-white/30">Current streak</span>
                <div className="text-right">
                  <span className="text-xl font-bold" style={{ color: habit.color }}>🔥 {habit.current_streak}</span>
                  <p className="text-xs text-white/20">Best: {habit.longest_streak}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editingHabit ? 'Edit Habit' : 'New Habit'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label-text">Habit Name</label>
            <input className={`input-field ${formError ? 'border-red-500/40' : ''}`} placeholder="e.g. Morning Exercise" value={form.name} onChange={(e) => { setForm({ ...form, name: e.target.value }); setFormError(''); }} required />
            {formError && <p className="text-xs text-red-400 mt-1">{formError}</p>}
          </div>
          <div>
            <label className="label-text">Frequency</label>
            <select className="input-field" value={form.frequency} onChange={(e) => setForm({ ...form, frequency: e.target.value })}>
              {frequencyOptions.map(f => <option key={f.value} value={f.value}>{f.label}</option>)}
            </select>
          </div>
          {form.frequency === 'specific_days' && (
            <div>
              <label className="label-text">Days</label>
              <div className="flex gap-2 flex-wrap">
                {dayNames.map((name, idx) => (
                  <button key={idx} type="button" onClick={() => toggleDay(idx + 1)} className={`px-3 py-1.5 rounded-lg text-sm transition-all ${selectedDays.includes(idx + 1) ? 'bg-brand-500 text-white' : 'bg-white/5 text-white/40 hover:bg-white/10'}`}>{name}</button>
                ))}
              </div>
            </div>
          )}
          <div>
            <label className="label-text">Color</label>
            <div className="flex gap-2 flex-wrap">
              {colorPalette.map(c => (
                <button key={c} type="button" onClick={() => setForm({ ...form, color: c })} className={`w-8 h-8 rounded-lg transition-all ${form.color === c ? 'ring-2 ring-white ring-offset-2 ring-offset-surface-800 scale-110' : 'hover:scale-105'}`} style={{ backgroundColor: c }} />
              ))}
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => setShowModal(false)} className="btn-secondary flex-1">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary flex-1">{saving ? 'Saving...' : editingHabit ? 'Update' : 'Create'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
