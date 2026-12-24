import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { KeyRound, Smartphone, Info } from 'lucide-react';
import { apiFetch } from '../services/api';
import { useAuth } from '../context/AuthContext';

const DEMO_ACCOUNTS = [
  { label: 'Customer (Ramesh)', mobile: '9900000002', role: 'customer' },
  { label: 'Delivery (Basavaraj)', mobile: '9900000005', role: 'delivery' },
  { label: 'Super Admin (Krishna)', mobile: '9900000001', role: 'admin' },
];

export default function LoginPage() {
  const { loginWithToken } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('password');
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSentMsg, setOtpSentMsg] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const redirectByRole = (role) => {
    if (role === 'admin') navigate('/admin');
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

  const handleRequestDemoOtp = async () => {
    setError('');
    setOtpSentMsg('');
    try {
      const res = await apiFetch('/auth/demo-otp/request', {
        method: 'POST',
        body: JSON.stringify({ mobile }),
      });
      setOtpSentMsg(res.message);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleVerifyDemoOtp = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiFetch('/auth/demo-otp/verify', {
        method: 'POST',
        body: JSON.stringify({ mobile, otp }),
      });
      loginWithToken(res.token, res.user);
      redirectByRole(res.user.role);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (acc) => {
    setMode('password');
    setMobile(acc.mobile);
    setPassword('demo1234');
    setError('');
  };

  return (
    <div className="mx-auto max-w-md space-y-6 px-4 py-10">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-extrabold text-slate-900">Sign In to TownKart</h1>
        <p className="mt-1 text-xs text-slate-500">Order food & essentials, or manage orders as Super Admin.</p>

        <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1 text-xs font-bold">
          <button
            type="button"
            onClick={() => setMode('password')}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 ${
              mode === 'password' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            <KeyRound className="h-3.5 w-3.5" /> Password
          </button>
          <button
            type="button"
            onClick={() => setMode('otp')}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 ${
              mode === 'otp' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            <Smartphone className="h-3.5 w-3.5" /> Demo OTP
          </button>
        </div>

        {mode === 'password' ? (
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
              <label className="block text-xs font-semibold text-slate-700">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-brand-600 focus:outline-none"
              />
            </div>
            {error && <p className="rounded-xl bg-rose-50 p-2.5 text-xs font-medium text-rose-700">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-brand-700 py-3 text-sm font-bold text-white hover:bg-brand-800"
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyDemoOtp} className="mt-5 space-y-4">
            <div className="flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-xs text-amber-900">
              <Info className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                SMS Gateway is not connected yet. Request Demo OTP and enter <strong>123456</strong> to test mobile login.
              </span>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Mobile Number</label>
              <div className="mt-1 flex gap-2">
                <input
                  type="tel"
                  required
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder="9900000002"
                  className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleRequestDemoOtp}
                  className="rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white"
                >
                  Get Demo OTP
                </button>
              </div>
            </div>
            {otpSentMsg && <p className="text-xs font-semibold text-brand-700">{otpSentMsg}</p>}
            <div>
              <label className="block text-xs font-semibold text-slate-700">6-Digit Demo OTP</label>
              <input
                type="text"
                required
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                placeholder="123456"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:outline-none"
              />
            </div>
            {error && <p className="rounded-xl bg-rose-50 p-2.5 text-xs font-medium text-rose-700">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-brand-700 py-3 text-sm font-bold text-white hover:bg-brand-800"
            >
              Verify & Sign In
            </button>
          </form>
        )}

        <p className="mt-5 text-center text-xs text-slate-600">
          New to TownKart?{' '}
          <Link to="/register" className="font-bold text-brand-700 hover:underline">
            Create an account
          </Link>
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
        <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
          Quick Demo Accounts (Password: demo1234)
        </p>
        <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
          {DEMO_ACCOUNTS.map((acc) => (
            <button
              key={acc.mobile}
              type="button"
              onClick={() => fillDemo(acc)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-left text-xs font-semibold text-slate-700 hover:border-brand-600 hover:text-brand-700"
            >
              {acc.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
