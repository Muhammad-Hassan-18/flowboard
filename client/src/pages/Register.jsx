import { useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import api from '../api/axios';
import toast from 'react-hot-toast';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function debounce(fn, ms) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
}

export default function Register() {
  const { register, isGuest } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', username: '', email: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [usernameStatus, setUsernameStatus] = useState(null);

  const checkUsername = useCallback(
    debounce(async (username) => {
      if (!username || username.length < 3) {
        setUsernameStatus(username.length > 0 ? 'invalid' : null);
        return;
      }
      if (!/^[a-zA-Z0-9_-]+$/.test(username)) {
        setUsernameStatus('invalid');
        return;
      }
      setUsernameStatus('checking');
      try {
        const { data } = await api.get(`/users/check-username/${username}`);
        setUsernameStatus(data.data.available ? 'available' : 'taken');
      } catch {
        setUsernameStatus(null);
      }
    }, 400),
    []
  );

  const handleUsernameChange = (e) => {
    const value = e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, '');
    setForm({ ...form, username: value });
    setErrors({ ...errors, username: undefined });
    checkUsername(value);
  };

  const setField = (field, value) => {
    setForm({ ...form, [field]: value });
    setErrors({ ...errors, [field]: undefined, form: undefined });
  };

  const validate = () => {
    const errs = {};
    if (!form.name.trim()) errs.name = 'Name is required';
    else if (form.name.trim().length < 2) errs.name = 'Name must be at least 2 characters';

    if (!form.username) errs.username = 'Username is required';
    else if (form.username.length < 3) errs.username = 'Username must be at least 3 characters';
    else if (!/^[a-zA-Z0-9_-]{3,30}$/.test(form.username)) errs.username = 'Username can only contain letters, numbers, underscores and hyphens';
    else if (usernameStatus === 'taken') errs.username = 'Username is already taken';

    if (!form.email.trim()) errs.email = 'Email is required';
    else if (!EMAIL_REGEX.test(form.email.trim())) errs.email = 'Please enter a valid email address';

    if (!form.password) errs.password = 'Password is required';
    else if (form.password.length < 8) errs.password = 'Password must be at least 8 characters';

    if (!form.confirmPassword) errs.confirmPassword = 'Please confirm your password';
    else if (form.password !== form.confirmPassword) errs.confirmPassword = 'Passwords do not match';

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      await register(form.name.trim(), form.username, form.email.trim(), form.password);
      toast.success(isGuest ? 'Account created! Your data has been saved.' : 'Account created successfully!');
      navigate('/dashboard');
    } catch (err) {
      const msg = err.response?.data?.message || 'Registration failed';
      if (msg.toLowerCase().includes('email')) {
        setErrors({ ...errors, email: msg });
      } else if (msg.toLowerCase().includes('username')) {
        setErrors({ ...errors, username: msg });
      } else {
        setErrors({ ...errors, form: msg });
      }
    } finally {
      setLoading(false);
    }
  };

  const fieldClass = (field) => `input-field ${errors[field] ? 'border-red-500/40 focus:ring-red-500/30' : ''}`;

  return (
    <div className="min-h-screen bg-surface-900 flex items-center justify-center p-4">
      <div className="absolute top-1/3 right-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-1/3 left-1/4 w-80 h-80 bg-brand-500/10 rounded-full blur-[100px] pointer-events-none" />

      <div className="w-full max-w-md animate-slide-up relative">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold bg-gradient-to-r from-brand-400 to-purple-400 bg-clip-text text-transparent">
            ⚡ FlowBoard
          </h1>
          <p className="text-white/40 mt-2 text-sm">
            {isGuest ? 'Save your data — create an account' : 'Start your productivity journey'}
          </p>
        </div>

        {isGuest && (
          <div className="glass-card p-4 mb-4 border-amber-500/20 bg-amber-500/5">
            <p className="text-sm text-amber-300">
              ✨ <span className="font-semibold">Your guest data will be preserved!</span> Register to make it permanent.
            </p>
          </div>
        )}

        <div className="glass-card p-8">
          <h2 className="text-xl font-bold text-white mb-6">{isGuest ? 'Create Your Account' : 'Create account'}</h2>

          {errors.form && (
            <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-sm text-red-400">
              {errors.form}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label-text">Full Name</label>
              <input id="register-name" type="text" className={fieldClass('name')} placeholder="Your full name"
                value={form.name} onChange={(e) => setField('name', e.target.value)} required />
              {errors.name && <p className="text-xs text-red-400 mt-1">{errors.name}</p>}
            </div>
            <div>
              <label className="label-text">Username</label>
              <div className="relative">
                <input id="register-username" type="text" className={`${fieldClass('username')} pr-10`} placeholder="your_username"
                  value={form.username} onChange={handleUsernameChange} required minLength={3} maxLength={30} />
                <div className="absolute right-3 top-1/2 -translate-y-1/2">
                  {usernameStatus === 'checking' && (
                    <div className="w-4 h-4 border-2 border-brand-400 border-t-transparent rounded-full animate-spin" />
                  )}
                  {usernameStatus === 'available' && (
                    <svg className="w-5 h-5 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" /></svg>
                  )}
                  {(usernameStatus === 'taken' || usernameStatus === 'invalid') && (
                    <svg className="w-5 h-5 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" /></svg>
                  )}
                </div>
              </div>
              {errors.username && <p className="text-xs text-red-400 mt-1">{errors.username}</p>}
              {!errors.username && usernameStatus === 'taken' && <p className="text-xs text-red-400 mt-1">Username is already taken</p>}
              {!errors.username && usernameStatus === 'invalid' && <p className="text-xs text-red-400 mt-1">3-30 chars: letters, numbers, underscores, hyphens</p>}
              {!errors.username && usernameStatus === 'available' && <p className="text-xs text-emerald-400 mt-1">Username is available!</p>}
            </div>
            <div>
              <label className="label-text">Email</label>
              <input id="register-email" type="email" className={fieldClass('email')} placeholder="your@email.com"
                value={form.email} onChange={(e) => setField('email', e.target.value)} required />
              {errors.email && <p className="text-xs text-red-400 mt-1">{errors.email}</p>}
            </div>
            <div>
              <label className="label-text">Password</label>
              <input id="register-password" type="password" className={fieldClass('password')} placeholder="Min 8 characters"
                value={form.password} onChange={(e) => setField('password', e.target.value)} required minLength={8} />
              {errors.password && <p className="text-xs text-red-400 mt-1">{errors.password}</p>}
            </div>
            <div>
              <label className="label-text">Confirm Password</label>
              <input id="register-confirm" type="password" className={fieldClass('confirmPassword')} placeholder="Repeat your password"
                value={form.confirmPassword} onChange={(e) => setField('confirmPassword', e.target.value)} required />
              {errors.confirmPassword && <p className="text-xs text-red-400 mt-1">{errors.confirmPassword}</p>}
            </div>
            <button id="register-submit" type="submit" disabled={loading || usernameStatus === 'taken' || usernameStatus === 'checking'} className="btn-primary w-full flex items-center justify-center gap-2">
              {loading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : (isGuest ? 'Save My Account' : 'Create Account')}
            </button>
          </form>

          {!isGuest && (
            <p className="text-center text-sm text-white/40 mt-6">
              Already have an account?{' '}
              <Link to="/login" className="text-brand-400 hover:text-brand-300 font-medium transition-colors">Sign in</Link>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
