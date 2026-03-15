import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { formatDate, formatTime } from '../utils/dateUtils';
import toast from 'react-hot-toast';

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [quickTitle, setQuickTitle] = useState('');
  const [addingTask, setAddingTask] = useState(false);

  const fetchDashboard = () => {
    setLoading(true);
    api.get('/dashboard').then((res) => {
      setData(res.data.data.dashboard);
      setError(null);
    }).catch((err) => {
      console.error('Dashboard load error:', err);
      setError('Failed to load dashboard data.');
      toast.error('Failed to load dashboard');
    }).finally(() => setLoading(false));
  };

  useEffect(() => { fetchDashboard(); }, []);

  const handleQuickAdd = async (e) => {
    e.preventDefault();
    if (!quickTitle.trim()) return;
    setAddingTask(true);
    try {
      await api.post('/tasks', { title: quickTitle.trim(), priority: 'medium', status: 'todo' });
      toast.success('Task created');
      setQuickTitle('');
      fetchDashboard();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create task');
    } finally { setAddingTask(false); }
  };

  if (loading) return (
    <div className="space-y-8 animate-fade-in">
      <div><div className="h-8 bg-white/10 rounded w-48 mb-2 animate-pulse" /><div className="h-4 bg-white/5 rounded w-64 animate-pulse" /></div>
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[1,2,3,4,5].map(i => <div key={i} className="glass-card p-5 animate-pulse"><div className="h-6 bg-white/10 rounded w-1/2 mb-3" /><div className="h-8 bg-white/5 rounded w-1/3" /></div>)}
      </div>
      <div className="grid lg:grid-cols-2 gap-6">
        {[1,2].map(i => <div key={i} className="glass-card p-6 animate-pulse"><div className="h-5 bg-white/10 rounded w-1/3 mb-4" /><div className="space-y-3">{[1,2,3].map(j => <div key={j} className="h-12 bg-white/5 rounded" />)}</div></div>)}
      </div>
    </div>
  );

  if (error || !data) return (
    <div className="glass-card p-12 text-center animate-fade-in">
      <p className="text-4xl mb-3">⚠️</p>
      <p className="text-white/60 mb-2 font-medium">{error || 'Failed to load dashboard'}</p>
      <button onClick={fetchDashboard} className="btn-primary mt-4">Retry</button>
    </div>
  );

  const { today, upcoming, stats, projects, habits, productivity } = data;
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  return (
    <div className="space-y-8 animate-fade-in">
      <div>
        <h1 className="text-2xl lg:text-3xl font-bold text-white">Dashboard</h1>
        <p className="text-white/40 mt-1">Here&apos;s what&apos;s happening today</p>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: 'To Do', value: stats.todo, color: 'from-slate-500 to-slate-600', icon: '📋' },
          { label: 'In Progress', value: stats.in_progress, color: 'from-blue-500 to-blue-600', icon: '⚙️' },
          { label: 'Done', value: stats.done, color: 'from-emerald-500 to-emerald-600', icon: '✅' },
          { label: 'Missed', value: stats.missed || 0, color: 'from-red-500 to-red-600', icon: '❌' },
          { label: 'Habits Today', value: `${habits.completedToday}/${habits.total}`, color: 'from-orange-500 to-orange-600', icon: '🔥' },
        ].map((s) => (
          <div key={s.label} className="glass-card p-5 group hover:border-white/10 transition-all">
            <div className="flex items-center justify-between mb-3">
              <span className="text-2xl">{s.icon}</span>
              <span className={`text-xs font-medium px-2 py-1 rounded-full bg-gradient-to-r ${s.color} text-white/90`}>{s.label}</span>
            </div>
            <p className="text-3xl font-bold text-white">{s.value}</p>
          </div>
        ))}
      </div>

      {/* Productivity + Quick Add */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Productivity Score */}
        <div className="glass-card p-5">
          <p className="text-sm text-white/40 mb-2">Productivity Score</p>
          <div className="flex items-end gap-3">
            <span className={`text-4xl font-bold ${productivity.score >= 80 ? 'text-emerald-400' : productivity.score >= 50 ? 'text-amber-400' : 'text-red-400'}`}>{productivity.score}%</span>
            <span className="text-xs text-white/30 mb-1">{productivity.completed_today}/{productivity.total_due_today} done today</span>
          </div>
        </div>

        {/* Most Productive Day */}
        <div className="glass-card p-5">
          <p className="text-sm text-white/40 mb-2">Most Productive Day</p>
          {productivity.most_productive_day ? (
            <div>
              <p className="text-xl font-bold text-white">{dayNames[new Date(productivity.most_productive_day.day).getDay()]}</p>
              <p className="text-xs text-white/30 mt-1">{productivity.most_productive_day.count} tasks completed</p>
            </div>
          ) : <p className="text-white/20 text-sm">No data yet this week</p>}
        </div>

        {/* Quick Add Task */}
        <div className="glass-card p-5">
          <p className="text-sm text-white/40 mb-2">Quick Add Task</p>
          <form onSubmit={handleQuickAdd} className="flex gap-2">
            <input className="input-field flex-1 text-sm py-2" placeholder="Task title..." value={quickTitle} onChange={(e) => setQuickTitle(e.target.value)} />
            <button type="submit" disabled={addingTask || !quickTitle.trim()} className="btn-primary text-sm py-2 px-3">{addingTask ? '...' : '+'}</button>
          </form>
        </div>
      </div>

      {/* Two columns */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Today's tasks */}
        <div className="glass-card p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-lg font-semibold text-white">Today&apos;s Tasks</h2>
            <Link to="/tasks" className="text-sm text-brand-400 hover:text-brand-300 transition-colors">View all →</Link>
          </div>
          {today.tasks.length === 0 ? (
            <div className="text-center py-6">
              <p className="text-3xl mb-2">🎉</p>
              <p className="text-white/30 text-sm">No tasks due today — enjoy your free time!</p>
            </div>
          ) : (
            <div className="space-y-3">
              {today.tasks.slice(0, 5).map((task) => (
                <div key={task.id} className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.02] hover:bg-white/[0.04] transition-colors">
                  <div className={`w-2 h-2 rounded-full flex-shrink-0 ${task.priority === 'high' ? 'bg-red-400' : task.priority === 'medium' ? 'bg-amber-400' : 'bg-emerald-400'}`} />
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-medium truncate ${task.status === 'done' ? 'text-white/30 line-through' : task.status === 'missed' ? 'text-red-300' : 'text-white/90'}`}>{task.title}</p>
                    {task.due_time && <p className="text-xs text-white/30 mt-0.5">{formatTime(task.due_time)}</p>}
                  </div>
                  <span className={`badge ${task.status === 'missed' ? 'bg-red-500/20 text-red-300 border-red-500/30' : `badge-${task.status}`}`}>{task.status === 'missed' ? 'Missed' : task.status.replace('_', ' ')}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Upcoming */}
        <div className="glass-card p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-lg font-semibold text-white">Upcoming</h2>
            <Link to="/calendar" className="text-sm text-brand-400 hover:text-brand-300 transition-colors">Calendar →</Link>
          </div>
          {upcoming.tasks.length === 0 ? (
            <div className="text-center py-6">
              <p className="text-3xl mb-2">🌟</p>
              <p className="text-white/30 text-sm">No upcoming deadlines this week</p>
            </div>
          ) : (
            <div className="space-y-3">
              {upcoming.tasks.slice(0, 5).map((task) => (
                <div key={task.id} className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.02] hover:bg-white/[0.04] transition-colors">
                  <div className={`w-2 h-2 rounded-full flex-shrink-0 ${task.priority === 'high' ? 'bg-red-400' : task.priority === 'medium' ? 'bg-amber-400' : 'bg-emerald-400'}`} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-white/90 truncate">{task.title}</p>
                    <p className="text-xs text-white/30 mt-0.5">{formatDate(task.due_date)}</p>
                  </div>
                  {task.project_name && (
                    <span className="text-xs px-2 py-0.5 rounded-full border" style={{ borderColor: task.project_color + '40', color: task.project_color }}>{task.project_name}</span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Projects + Habits row */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Projects overview */}
        <div className="glass-card p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-lg font-semibold text-white">Projects</h2>
            <Link to="/projects" className="text-sm text-brand-400 hover:text-brand-300 transition-colors">View all →</Link>
          </div>
          {projects.length === 0 ? (
            <div className="text-center py-6">
              <p className="text-3xl mb-2">📁</p>
              <p className="text-white/30 text-sm">No projects yet — create one to get organized!</p>
            </div>
          ) : (
            <div className="space-y-3">
              {projects.map((p) => {
                const pct = p.total_tasks > 0 ? Math.round((p.completed_tasks / p.total_tasks) * 100) : 0;
                return (
                  <Link key={p.id} to={`/projects/${p.id}`} className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.02] hover:bg-white/[0.04] transition-colors group">
                    <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: p.color }} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-white/90 truncate group-hover:text-white transition-colors">{p.name}</p>
                      <div className="mt-1.5 w-full bg-white/5 rounded-full h-1.5">
                        <div className="h-1.5 rounded-full transition-all duration-500" style={{ width: `${pct}%`, backgroundColor: p.color }} />
                      </div>
                    </div>
                    <span className="text-xs text-white/30">{p.completed_tasks}/{p.total_tasks}</span>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Habits + Top Streaks */}
        <div className="glass-card p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-lg font-semibold text-white">Daily Habits</h2>
            <Link to="/habits" className="text-sm text-brand-400 hover:text-brand-300 transition-colors">View all →</Link>
          </div>
          {habits.list.length === 0 ? (
            <div className="text-center py-6">
              <p className="text-3xl mb-2">🔥</p>
              <p className="text-white/30 text-sm">No habits tracked yet — build your routine!</p>
            </div>
          ) : (
            <>
              <div className="space-y-3 mb-4">
                {habits.list.slice(0, 4).map((h) => (
                  <div key={h.id} className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.02]">
                    <div className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center flex-shrink-0 transition-all ${h.completed_today ? 'border-emerald-400 bg-emerald-400/20' : 'border-white/20'}`}>
                      {h.completed_today && <svg className="w-3.5 h-3.5 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>}
                    </div>
                    <div className="flex-1"><p className="text-sm font-medium text-white/90">{h.name}</p></div>
                    <div className="text-right">
                      <p className="text-sm font-bold" style={{ color: h.color }}>🔥 {h.current_streak}</p>
                    </div>
                  </div>
                ))}
              </div>
              {/* Top Streaks */}
              {habits.topStreaks && habits.topStreaks.length > 0 && (
                <div className="pt-3 border-t border-white/5">
                  <p className="text-xs text-white/30 mb-2">🏆 Top Streaks</p>
                  <div className="flex gap-3">
                    {habits.topStreaks.map(s => (
                      <div key={s.id} className="flex items-center gap-1.5 text-xs">
                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: s.color }} />
                        <span className="text-white/50">{s.name}</span>
                        <span className="font-bold" style={{ color: s.color }}>{s.current_streak}d</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
