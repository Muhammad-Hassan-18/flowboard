import { useState, useEffect } from 'react';
import api from '../api/axios';
import Modal from '../components/common/Modal';
import toast from 'react-hot-toast';

export default function Profile() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editMode, setEditMode] = useState(false);
  const [form, setForm] = useState({ name: '', username: '' });
  const [saving, setSaving] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [passwordError, setPasswordError] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);
  const [sessions, setSessions] = useState([]);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [deleting, setDeleting] = useState(false);

  const fetchProfile = async () => {
    try {
      const { data } = await api.get('/profile');
      setUser(data.data.user);
      setForm({ name: data.data.user.name || '', username: data.data.user.username || '' });
    } catch (err) {
      toast.error('Failed to load profile');
    } finally { setLoading(false); }
  };

  const fetchSessions = async () => {
    try {
      const { data } = await api.get('/profile/sessions');
      setSessions(data.data.sessions);
    } catch { /* non-fatal */ }
  };

  useEffect(() => { fetchProfile(); fetchSessions(); }, []);

  const handleSave = async () => {
    if (!form.name.trim() || form.name.trim().length < 2) { toast.error('Name must be at least 2 characters'); return; }
    if (!form.username.trim() || !/^[a-zA-Z0-9_]{3,30}$/.test(form.username.trim())) { toast.error('Username must be 3-30 chars: letters, numbers, underscores'); return; }
    setSaving(true);
    try {
      const { data } = await api.put('/profile', { name: form.name.trim(), username: form.username.trim() });
      setUser(data.data.user);
      setEditMode(false);
      toast.success('Profile updated');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update profile');
    } finally { setSaving(false); }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPasswordError('');
    if (passwordForm.newPassword.length < 8) { setPasswordError('New password must be at least 8 characters'); return; }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) { setPasswordError('Passwords do not match'); return; }
    setChangingPassword(true);
    try {
      await api.put('/profile/password', { currentPassword: passwordForm.currentPassword, newPassword: passwordForm.newPassword });
      toast.success('Password changed successfully');
      setShowPasswordModal(false);
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      setPasswordError(err.response?.data?.message || 'Failed to change password');
    } finally { setChangingPassword(false); }
  };

  const handleRevokeSession = async (session) => {
    try {
      await api.delete(`/profile/sessions/${session.id}`);
      if (session.isCurrent) {
        window.location.href = '/login';
      } else {
        toast.success('Session revoked');
        fetchSessions();
      }
    } catch { toast.error('Failed to revoke session'); }
  };

  const handleRevokeAll = async () => {
    if (!confirm('Revoke all sessions? You will be logged out everywhere.')) return;
    try {
      await api.delete('/profile/sessions');
      toast.success('All sessions revoked');
      fetchSessions();
    } catch { toast.error('Failed to revoke sessions'); }
  };

  const handleDeleteAccount = async () => {
    setDeleting(true);
    setDeleteError('');
    try {
      await api.delete('/profile/account', { data: { password: deletePassword } });
      toast.success('Account deleted');
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      window.location.href = '/login';
    } catch (err) {
      setDeleteError(err.response?.data?.message || 'Failed to delete account');
    } finally { setDeleting(false); }
  };

  if (loading) return (
    <div className="space-y-6 animate-fade-in">
      <div className="h-8 bg-white/10 rounded w-48 animate-pulse" />
      <div className="glass-card p-8 animate-pulse"><div className="h-20 bg-white/5 rounded" /></div>
    </div>
  );

  if (!user) return (
    <div className="glass-card p-12 text-center"><p className="text-white/40">Failed to load profile</p></div>
  );

  return (
    <div className="space-y-6 animate-fade-in max-w-2xl mx-auto">
      <h1 className="text-2xl lg:text-3xl font-bold text-white">Profile</h1>

      {/* User Info Card */}
      <div className="glass-card p-6">
        <div className="flex items-center gap-4 mb-6">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-brand-500 to-purple-600 flex items-center justify-center text-2xl font-bold text-white">
            {(user.name || user.email).charAt(0).toUpperCase()}
          </div>
          <div className="flex-1">
            <h2 className="text-xl font-bold text-white">{user.name || 'No name set'}</h2>
            <p className="text-sm text-white/40">@{user.username || 'no-username'}</p>
            <p className="text-xs text-white/20 mt-0.5">{user.email}</p>
          </div>
          {!editMode && <button onClick={() => setEditMode(true)} className="btn-secondary text-sm">Edit</button>}
        </div>

        {editMode && (
          <div className="space-y-4 animate-fade-in">
            <div>
              <label className="label-text">Name</label>
              <input className="input-field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <label className="label-text">Username</label>
              <input className="input-field" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} placeholder="3-30 chars, letters/numbers/underscores" />
            </div>
            <div className="flex gap-3">
              <button onClick={() => setEditMode(false)} className="btn-secondary flex-1">Cancel</button>
              <button onClick={handleSave} disabled={saving} className="btn-primary flex-1">{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        )}
      </div>
      {/* Security */}
      <div className="glass-card p-6">
        <h3 className="text-lg font-semibold text-white mb-4">Security</h3>
        <div className="space-y-3">
          <button onClick={() => setShowPasswordModal(true)} className="w-full text-left p-3 rounded-xl bg-white/[0.02] hover:bg-white/[0.04] transition-colors">
            <p className="text-sm font-medium text-white/90">Change Password</p>
            <p className="text-xs text-white/30">Update your account password</p>
          </button>

          <div className="p-3 rounded-xl bg-white/[0.02]">
            <div className="flex items-center justify-between mb-3">
              <div>
                <p className="text-sm font-medium text-white/90">Active Sessions</p>
                <p className="text-xs text-white/30">{sessions.length} session{sessions.length !== 1 ? 's' : ''} active</p>
              </div>
              {sessions.length > 1 && <button onClick={handleRevokeAll} className="text-xs text-red-400 hover:text-red-300">Revoke all</button>}
            </div>
            {sessions.length > 0 && (
              <div className="space-y-2">
                {sessions.map((s, i) => (
                  <div key={s.id || i} className="flex items-center justify-between p-2 rounded-lg bg-white/[0.02]">
                    <div>
                      <p className="text-xs text-white/60">
                        Session {i + 1}
                        {s.isCurrent && <span className="bg-brand-500/20 text-brand-400 text-[10px] px-1.5 py-0.5 rounded ml-2">Current</span>}
                      </p>
                      <p className="text-xs text-white/40">{new Date(s.created_at).toLocaleDateString()}</p>
                    </div>
                    {!s.isCurrent && (
                      <button onClick={() => handleRevokeSession(s)} className="text-xs text-red-400 hover:text-red-300 px-2 py-1">Revoke</button>
                    )}
                    {s.isCurrent && (
                      <button onClick={() => handleRevokeSession(s)} className="text-xs text-red-400 hover:text-red-300 px-2 py-1">Log out</button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <button onClick={() => setShowDeleteModal(true)} className="w-full text-left p-3 rounded-xl bg-red-500/5 hover:bg-red-500/10 transition-colors border border-red-500/10">
            <p className="text-sm font-medium text-red-400">Delete Account</p>
            <p className="text-xs text-red-400/50">Permanently delete your account and all data</p>
          </button>
        </div>
      </div>

      {/* Change Password Modal */}
      <Modal isOpen={showPasswordModal} onClose={() => setShowPasswordModal(false)} title="Change Password">
        <form onSubmit={handleChangePassword} className="space-y-4">
          <div>
            <label className="label-text">Current Password</label>
            <input type="password" className="input-field" value={passwordForm.currentPassword} onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })} required />
          </div>
          <div>
            <label className="label-text">New Password</label>
            <input type="password" className="input-field" value={passwordForm.newPassword} onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })} required />
          </div>
          <div>
            <label className="label-text">Confirm New Password</label>
            <input type="password" className="input-field" value={passwordForm.confirmPassword} onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })} required />
          </div>
          {passwordError && <p className="text-sm text-red-400">{passwordError}</p>}
          <div className="flex gap-3">
            <button type="button" onClick={() => setShowPasswordModal(false)} className="btn-secondary flex-1">Cancel</button>
            <button type="submit" disabled={changingPassword} className="btn-primary flex-1">{changingPassword ? 'Changing...' : 'Change Password'}</button>
          </div>
        </form>
      </Modal>

      {/* Delete Account Modal */}
      <Modal isOpen={showDeleteModal} onClose={() => setShowDeleteModal(false)} title="Delete Account">
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20">
            <p className="text-sm text-red-300 font-medium">⚠ This action is permanent and cannot be undone.</p>
            <p className="text-xs text-red-400/60 mt-1">All your tasks, projects, habits, and data will be permanently deleted.</p>
          </div>
          <div>
            <label className="label-text">Enter your password to confirm</label>
            <input type="password" className={`input-field ${deleteError ? 'border-red-500/40 focus:ring-red-500/30' : ''}`} value={deletePassword} onChange={(e) => { setDeletePassword(e.target.value); setDeleteError(''); }} placeholder="••••••••" />
            {deleteError && <p className="text-xs text-red-400 mt-1">{deleteError}</p>}
          </div>
          <div className="flex gap-3">
            <button onClick={() => { setShowDeleteModal(false); setDeletePassword(''); setDeleteError(''); }} className="btn-secondary flex-1">Cancel</button>
            <button onClick={handleDeleteAccount} disabled={deleting || !deletePassword} className="bg-red-500 hover:bg-red-600 disabled:opacity-50 text-white font-medium py-2.5 px-4 rounded-xl transition-all flex-1">{deleting ? 'Deleting...' : 'Delete My Account'}</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
