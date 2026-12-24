import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { KeyRound, Mail, Phone, ArrowLeft } from 'lucide-react';
import { apiFetch } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { loginWithToken } = useAuth();
  const navigate = useNavigate();

  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [showForgot, setShowForgot] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const redirectByRole = (role) => {
    if (role === 'admin') navigate('/admin');
    else if (role === 'manager') navigate('/manager');
    else if (role === 'delivery') navigate('/delivery');
    else navigate('/');
  };

  const handlePasswordLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiFetch('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ mobile, password }),
      });
      loginWithToken(res.token, res.user);
      redirectByRole(res.user.role);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (showForgot) {
    return (
      <div className="mx-auto max-w-md px-4 py-10">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <button
            type="button"
            onClick={() => setShowForgot(false)}
            className="mb-4 inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-brand-700"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Sign In
          </button>

          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-100 text-brand-700">
            <KeyRound className="h-5 w-5" />
          </div>
          <h1 className="mt-3 text-xl font-extrabold text-slate-900">Forgot Password?</h1>
          <p className="mt-1.5 text-xs text-slate-600">
            To recover your TownKart account password, send us your registered mobile number by email or give us a call:
          </p>

          <div className="mt-5 space-y-3">
            <a
              href="mailto:tablepilotofficial@gmail.com?subject=TownKart%20Password%20Recovery&body=Hi%20TownKart%20Team%2C%0A%0APlease%20help%20me%20recover%20my%20account%20password.%0AMy%20registered%20mobile%20number%20is%3A%20"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-700 px-4 py-3 text-sm font-bold text-white hover:bg-brand-800"
            >
              <Mail className="h-4 w-4" />
              Email tablepilotofficial@gmail.com
            </a>

            <a
              href="tel:+918105682862"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white hover:bg-emerald-700"
            >
              <Phone className="h-4 w-4" />
              Call Support: 8105682862
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md px-4 py-10">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-extrabold text-slate-900">Sign In to TownKart</h1>
        <p className="mt-1 text-xs text-slate-500">Sign in with your mobile number and password.</p>

        <form onSubmit={handlePasswordLogin} className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700">Mobile Number</label>
            <input
              type="tel"
              required
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              placeholder="10-digit mobile number"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-brand-600 focus:outline-none"
            />
          </div>
          <div>
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold text-slate-700">Password</label>
              <button
                type="button"
                onClick={() => setShowForgot(true)}
                className="text-xs font-bold text-brand-700 hover:underline"
              >
                Forgot Password?
              </button>
            </div>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-brand-600 focus:outline-none"
            />
          </div>

          {error && <p className="rounded-xl bg-rose-50 p-2.5 text-xs font-medium text-rose-700">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-brand-700 py-3 text-sm font-bold text-white hover:bg-brand-800 disabled:opacity-50"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-slate-600">
          New to TownKart?{' '}
          <Link to="/register" className="font-bold text-brand-700 hover:underline">
            Create an account
          </Link>
        </p>

        <div className="mt-4 border-t border-slate-100 pt-4 text-center">
          <a href="tel:+918105682862" className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline">
            <Phone className="h-3.5 w-3.5" /> Help Desk: 8105682862
          </a>
        </div>
      </div>
    </div>
  );
}
