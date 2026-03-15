import { useState, useEffect } from 'react';
import api from '../api/axios';
import { getDaysInMonth, getMonthStartDay, formatTime } from '../utils/dateUtils';

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function Calendar() {
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('month'); // 'month' or 'week'
  const [weekStart, setWeekStart] = useState(null);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      api.get('/tasks', { params: { limit: 100 } }),
      api.get('/projects'),
    ]).then(([tasksRes, projRes]) => {
      setTasks(tasksRes.data.data.tasks);
      setProjects(projRes.data.data.projects.filter(p => p.due_date));
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  // Initialize week start to current week's Sunday
  useEffect(() => {
    const d = new Date();
    d.setDate(d.getDate() - d.getDay());
    setWeekStart(new Date(d));
  }, []);

  const prevMonth = () => { if (month === 0) { setMonth(11); setYear(year - 1); } else setMonth(month - 1); };
  const nextMonth = () => { if (month === 11) { setMonth(0); setYear(year + 1); } else setMonth(month + 1); };
  const goToday = () => { setYear(today.getFullYear()); setMonth(today.getMonth()); const d = new Date(); d.setDate(d.getDate() - d.getDay()); setWeekStart(new Date(d)); };
  const prevWeek = () => { const d = new Date(weekStart); d.setDate(d.getDate() - 7); setWeekStart(d); };
  const nextWeek = () => { const d = new Date(weekStart); d.setDate(d.getDate() + 7); setWeekStart(d); };

  const daysInMonth = getDaysInMonth(year, month);
  const startDay = getMonthStartDay(year, month);

  // Group tasks + project deadlines by date
  const itemsByDate = {};
  tasks.forEach((t) => {
    if (t.due_date) {
      const key = t.due_date.split('T')[0];
      if (!itemsByDate[key]) itemsByDate[key] = [];
      itemsByDate[key].push({ type: 'task', ...t });
    }
  });
  projects.forEach((p) => {
    if (p.due_date) {
      const key = p.due_date.split('T')[0];
      if (!itemsByDate[key]) itemsByDate[key] = [];
      itemsByDate[key].push({ type: 'project', ...p });
    }
  });

  const [selectedDate, setSelectedDate] = useState(null);
  const selectedItems = selectedDate ? (itemsByDate[selectedDate] || []) : [];

  const getDateKey = (day) => {
    const m = String(month + 1).padStart(2, '0');
    const d = String(day).padStart(2, '0');
    return `${year}-${m}-${d}`;
  };

  const isCurrentDay = (dateKey) => dateKey === today.toISOString().split('T')[0];

  // Color coded dot for a task
  const getDotColor = (item) => {
    if (item.type === 'project') return 'bg-purple-400';
    if (item.status === 'missed') return 'bg-red-500';
    if (item.status === 'done') return 'bg-emerald-500';
    // Due soon check
    if (item.due_date && item.due_time) {
      const dueStr = `${item.due_date.split('T')[0]}T${item.due_time}`;
      const due = new Date(dueStr);
      const now = new Date();
      const diff = due - now;
      if (diff > 0 && diff <= 30 * 60 * 1000) return 'bg-orange-500';
    }
    return 'bg-blue-400';
  };

  // Week dates
  const getWeekDates = () => {
    if (!weekStart) return [];
    const dates = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(weekStart);
      d.setDate(d.getDate() + i);
      dates.push(d);
    }
    return dates;
  };

  const renderDayCell = (dateKey, isCurrent) => {
    const dayItems = itemsByDate[dateKey] || [];
    const isSelected = selectedDate === dateKey;
    return (
      <button
        key={dateKey}
        onClick={() => setSelectedDate(isSelected ? null : dateKey)}
        className={`aspect-square rounded-xl flex flex-col items-center justify-center p-1 transition-all duration-200 relative ${
          isSelected ? 'bg-brand-500/20 border border-brand-500/40' :
          isCurrent ? 'bg-brand-500/10 border border-brand-500/20' :
          'hover:bg-white/5 border border-transparent'
        }`}
      >
        <span className={`text-sm font-medium ${isCurrent ? 'text-brand-400' : 'text-white/70'}`}>{parseInt(dateKey.split('-')[2])}</span>
        {dayItems.length > 0 && (
          <div className="flex gap-0.5 mt-1">
            {dayItems.slice(0, 3).map((item, idx) => (
              <div key={idx} className={`w-1.5 h-1.5 rounded-full ${getDotColor(item)}`} />
            ))}
            {dayItems.length > 3 && <span className="text-[8px] text-white/30">+{dayItems.length - 3}</span>}
          </div>
        )}
      </button>
    );
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-white">Calendar</h1>
          <p className="text-white/40 mt-1">View tasks and project deadlines by date</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setViewMode('month')} className={`px-3 py-1.5 rounded-lg text-sm transition-all ${viewMode === 'month' ? 'bg-brand-500 text-white' : 'bg-white/5 text-white/40 hover:bg-white/10'}`}>Month</button>
          <button onClick={() => setViewMode('week')} className={`px-3 py-1.5 rounded-lg text-sm transition-all ${viewMode === 'week' ? 'bg-brand-500 text-white' : 'bg-white/5 text-white/40 hover:bg-white/10'}`}>Week</button>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-4 text-xs text-white/40">
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-500" /> Missed</span>
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-orange-500" /> Due Soon</span>
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500" /> Completed</span>
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-blue-400" /> Upcoming</span>
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-purple-400" /> Project Deadline</span>
      </div>

      <div className="glass-card p-6">
        {/* Navigation */}
        <div className="flex items-center justify-between mb-6">
          <button onClick={viewMode === 'month' ? prevMonth : prevWeek} className="btn-ghost">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
          </button>
          <div className="text-center">
            {viewMode === 'month' ? (
              <h2 className="text-lg font-bold text-white">{MONTH_NAMES[month]} {year}</h2>
            ) : weekStart ? (
              <h2 className="text-lg font-bold text-white">Week of {weekStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</h2>
            ) : null}
            <button onClick={goToday} className="text-xs text-brand-400 hover:text-brand-300 transition-colors mt-1">Today</button>
          </div>
          <button onClick={viewMode === 'month' ? nextMonth : nextWeek} className="btn-ghost">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
          </button>
        </div>

        {/* Day headers */}
        <div className="grid grid-cols-7 gap-1 mb-2">
          {DAY_NAMES.map((d) => (
            <div key={d} className="text-center text-xs font-medium text-white/30 py-2">{d}</div>
          ))}
        </div>

        {/* Calendar grid */}
        {loading ? (
          <div className="flex justify-center py-12"><div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" /></div>
        ) : viewMode === 'month' ? (
          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: startDay }, (_, i) => <div key={`empty-${i}`} className="aspect-square" />)}
            {Array.from({ length: daysInMonth }, (_, i) => {
              const dateKey = getDateKey(i + 1);
              return renderDayCell(dateKey, isCurrentDay(dateKey));
            })}
          </div>
        ) : weekStart ? (
          <div className="grid grid-cols-7 gap-1">
            {getWeekDates().map(date => {
              const dateKey = date.toISOString().split('T')[0];
              return renderDayCell(dateKey, isCurrentDay(dateKey));
            })}
          </div>
        ) : null}
      </div>

      {/* Selected date side panel */}
      {selectedDate && (
        <div className="glass-card p-6 animate-slide-up">
          <h3 className="text-lg font-semibold text-white mb-4">
            {new Date(selectedDate + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
          </h3>
          {selectedItems.length === 0 ? (
            <p className="text-white/30 text-sm">No tasks on this day — enjoy your free time! 🎉</p>
          ) : (
            <div className="space-y-3">
              {selectedItems.map((item, idx) => (
                <div key={idx} className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.02]">
                  <div className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${getDotColor(item)}`} />
                  <div className="flex-1 min-w-0">
                    <p className={`font-medium ${item.status === 'done' ? 'text-white/30 line-through' : item.status === 'missed' ? 'text-red-300' : 'text-white/90'}`}>
                      {item.type === 'project' ? `📁 ${item.name}` : item.title}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      {item.type === 'task' && <span className={`badge ${item.status === 'missed' ? 'bg-red-500/20 text-red-300 border-red-500/30' : `badge-${item.status}`}`}>{item.status === 'missed' ? 'Missed' : item.status.replace('_', ' ')}</span>}
                      {item.type === 'task' && <span className={`badge badge-${item.priority}`}>{item.priority}</span>}
                      {item.type === 'project' && <span className="badge bg-purple-500/20 text-purple-300 border-purple-500/30">Project deadline</span>}
                      {item.due_time && <span className="text-xs text-white/30">{formatTime(item.due_time)}</span>}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
