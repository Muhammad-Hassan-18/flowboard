import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../api/axios';
import { formatDate, formatTime } from '../utils/dateUtils';
import toast from 'react-hot-toast';

export default function ProjectDetail() {
  const { id } = useParams();
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`/projects/${id}`).then((res) => setProject(res.data.data.project)).catch((err) => {
      console.error('Failed to load project:', err);
      toast.error('Failed to load project');
    }).finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="flex justify-center py-12"><div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" /></div>;
  if (!project) return (
    <div className="glass-card p-12 text-center animate-fade-in">
      <p className="text-4xl mb-3">📁</p>
      <p className="text-white/60 mb-2 font-medium">Project not found</p>
      <Link to="/projects" className="text-brand-400 text-sm hover:text-brand-300">← Back to projects</Link>
    </div>
  );

  const pct = project.total_tasks > 0 ? Math.round((project.completed_tasks / project.total_tasks) * 100) : 0;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center gap-3">
        <Link to="/projects" className="btn-ghost text-sm">← Back</Link>
      </div>

      <div className="glass-card p-6">
        <div className="flex items-center gap-4 mb-4">
          <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ backgroundColor: project.color + '20' }}>
            <div className="w-4 h-4 rounded-full" style={{ backgroundColor: project.color }} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">{project.name}</h1>
            {project.description && <p className="text-white/40 text-sm mt-1">{project.description}</p>}
          </div>
        </div>
        <div>
          <div className="flex items-center justify-between text-sm text-white/40 mb-2">
            <span>{project.completed_tasks} of {project.total_tasks} tasks completed</span>
            <span className="font-semibold" style={{ color: project.color }}>{pct}%</span>
          </div>
          <div className="w-full bg-white/5 rounded-full h-2.5">
            <div className="h-2.5 rounded-full transition-all duration-700" style={{ width: `${pct}%`, backgroundColor: project.color }} />
          </div>
        </div>
      </div>

      <h2 className="text-lg font-semibold text-white">Tasks</h2>
      {project.tasks.length === 0 ? (
        <div className="glass-card p-8 text-center">
          <p className="text-white/30">No tasks in this project yet</p>
          <Link to="/tasks" className="text-brand-400 text-sm hover:text-brand-300 mt-2 inline-block">Create a task →</Link>
        </div>
      ) : (
        <div className="space-y-3">
          {project.tasks.map((task) => (
            <div key={task.id} className="glass-card p-4 flex items-center gap-3">
              <div className={`w-2 h-2 rounded-full flex-shrink-0 ${task.priority === 'high' ? 'bg-red-400' : task.priority === 'medium' ? 'bg-amber-400' : 'bg-emerald-400'}`} />
              <div className="flex-1 min-w-0">
                <p className={`font-medium ${task.status === 'done' ? 'text-white/30 line-through' : 'text-white/90'}`}>{task.title}</p>
                <div className="flex items-center gap-2 mt-1">
                  <span className={`badge badge-${task.status}`}>{task.status.replace('_', ' ')}</span>
                  {task.due_date && <span className="text-xs text-white/30">{formatDate(task.due_date)}</span>}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
