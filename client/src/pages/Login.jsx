import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import toast from 'react-hot-toast';
import axios from 'axios';

export default function Login() {
  const { guestLogin, setUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [guestLoading, setGuestLoading] = useState(false);
  const [sessionExpired, setSessionExpired] = useState(false);

  useEffect(() => {
    // Check URL parameters for expiration flag
    const params = new URLSearchParams(location.search);
    if (params.get('expired') || location.state?.session_expired) {
      setSessionExpired(true);
      
      // Clean up URL so it doesn't show again on refresh
      if (params.get('expired')) {
        params.delete('expired');
        const newUrl = window.location.pathname + (params.toString() ? '?' + params.toString() : '');
        window.history.replaceState({}, document.title, newUrl);
      } else {
        window.history.replaceState({}, document.title);
      }
    }
  }, [location]);

  const validate = () => {
    const errs = {};
    const email = form.email.trim();
    const password = form.password;
    if (!email) errs.email = 'Email or username is required';
    if (!password) errs.password = 'Password is required';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    setSessionExpired(false); // Clear the generic expired message if trying to login
    try {
      let API_URL = import.meta.env.VITE_API_URL || '/api';
      if (API_URL && !API_URL.endsWith('/api')) {
        API_URL = API_URL.endsWith('/') ? `${API_URL}api` : `${API_URL}/api`;
      }
      const { data } = await axios.post(`${API_URL}/auth/login`, {
        email: form.email.trim(),
        password: form.password
      });
      const { user: u, accessToken, refreshToken } = data.data;

      localStorage.setItem('accessToken', accessToken);
      localStorage.setItem('refreshToken', refreshToken);
      localStorage.setItem('user', JSON.stringify(u));
      setUser(u);

      toast.success('Welcome back!');
      navigate('/dashboard');
    } catch (err) {
      setErrors({ password: 'Invalid email or password' });
    } finally {
      setLoading(false);
    }
  };

  const handleGuest = async () => {
    setGuestLoading(true);
    try {
      await guestLogin();
      toast.success('Guest session started — explore freely!');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to start guest session');
    } finally {
      setGuestLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface-900 flex items-center justify-center p-4">
      {/* Ambient glow */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-brand-500/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-purple-500/10 rounded-full blur-[100px] pointer-events-none" />

      <div className="w-full max-w-md animate-slide-up relative">
        {/* Logo */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold bg-gradient-to-r from-brand-400 to-purple-400 bg-clip-text text-transparent">
            ⚡ FlowBoard
          </h1>
          <p className="text-white/40 mt-2 text-sm">Your productivity command center</p>
        </div>

        {/* Form card */}
        <div className="glass-card p-8">
          <h2 className="text-xl font-bold text-white mb-6">Sign in</h2>

          {sessionExpired && (
            <div className="mb-4 p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-sm text-amber-400">
              Your session expired. Please sign in again.
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label-text">Email or Username</label>
              <input
                id="login-email"
                type="text"
                className={`input-field ${errors.email ? 'border-red-500/40 focus:ring-red-500/30' : ''}`}
                placeholder="your@email.com or username"
                value={form.email}
                onChange={(e) => { setForm({ ...form, email: e.target.value }); setErrors({ ...errors, email: undefined, form: undefined }); }}
                required
              />
              {errors.email && <p className="text-xs text-red-400 mt-1">{errors.email}</p>}
            </div>
            <div>
              <label className="label-text">Password</label>
              <input
                id="login-password"
                type="password"
                className={`input-field ${errors.password ? 'border-red-500/40 focus:ring-red-500/30 text-red-100' : ''}`}
                placeholder="••••••••"
                value={form.password}
                onChange={(e) => { setForm({ ...form, password: e.target.value }); setErrors({ ...errors, password: undefined }); }}
                required
              />
              {errors.password && <p className="text-xs text-red-400 mt-1">{errors.password}</p>}
            </div>
            <button
              id="login-submit"
              type="submit"
              disabled={loading}
              className="btn-primary w-full flex items-center justify-center gap-2"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : 'Sign In'}
            </button>
          </form>

          {/* Divider */}
          <div className="flex items-center gap-4 my-6">
            <div className="flex-1 h-px bg-white/10" />
            <span className="text-xs text-white/30 uppercase tracking-wider">or</span>
            <div className="flex-1 h-px bg-white/10" />
          </div>

          {/* Guest button */}
          <button
            id="guest-login"
            onClick={handleGuest}
            disabled={guestLoading}
            className="btn-secondary w-full flex items-center justify-center gap-2"
          >
            {guestLoading ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <>
                <span>👤</span>
                Continue as Guest
              </>
            )}
          </button>
          <p className="text-xs text-white/30 text-center mt-2">No account needed — try all features for 24 hours</p>

          {/* Register link */}
          <p className="text-center text-sm text-white/40 mt-6">
            Don&apos;t have an account?{' '}
            <Link to="/register" className="text-brand-400 hover:text-brand-300 font-medium transition-colors">
              Create one
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
