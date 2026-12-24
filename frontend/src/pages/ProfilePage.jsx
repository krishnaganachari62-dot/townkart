import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogOut, Save, ShieldCheck, Store, Truck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../i18n/LanguageContext';
import { AVAILABLE_TOWNS } from '../context/LocationContext';
import { apiFetch } from '../services/api';

export default function ProfilePage() {
  const { user, logout, refreshUser } = useAuth();
  const { setLang } = useLanguage();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState(user?.full_name || '');
  const [town, setTown] = useState(user?.town || 'Guledgudda');
  const [address, setAddress] = useState(user?.address || '');
  const [prefLang, setPrefLang] = useState(user?.preferred_language || 'en');
  const [msg, setMsg] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMsg('');
    try {
      await apiFetch('/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify({ full_name: fullName, town, address, preferred_language: prefLang }),
      });
      setLang(prefLang);
      await refreshUser();
      setMsg('Profile updated successfully.');
    } catch (err) {
      setMsg(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-6">
      <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">{user?.full_name}</h1>
          <p className="text-xs text-slate-500">
            Mobile: {user?.mobile} • Role: <span className="font-bold uppercase text-brand-700">{user?.role}</span>
          </p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 px-3.5 py-2 text-xs font-bold text-rose-700 hover:bg-rose-50"
        >
          <LogOut className="h-4 w-4" /> Logout
        </button>
      </div>

      {/* Quick Panel Links */}
      {user?.role === 'admin' && (
        <Link
          to="/admin"
          className="flex items-center justify-between rounded-2xl bg-slate-900 p-4 text-white hover:bg-slate-800"
        >
          <span className="flex items-center gap-2 font-bold">
            <ShieldCheck className="h-5 w-5 text-amber-400" /> Open Super Admin Panel
          </span>
          <span className="text-xs text-amber-300">Manage Platform →</span>
        </Link>
      )}
      {user?.role === 'merchant' && (
        <Link
          to="/merchant"
          className="flex items-center justify-between rounded-2xl bg-brand-700 p-4 text-white hover:bg-brand-800"
        >
          <span className="flex items-center gap-2 font-bold">
            <Store className="h-5 w-5 text-amber-300" /> Open Merchant Panel
          </span>
          <span className="text-xs text-teal-100">Manage Shop & Orders →</span>
        </Link>
      )}
      {user?.role === 'delivery' && (
        <Link
          to="/delivery"
          className="flex items-center justify-between rounded-2xl bg-brand-700 p-4 text-white hover:bg-brand-800"
        >
          <span className="flex items-center gap-2 font-bold">
            <Truck className="h-5 w-5 text-amber-300" /> Open Delivery Partner Panel
          </span>
          <span className="text-xs text-teal-100">View Assignments →</span>
        </Link>
      )}

      {/* Edit Profile Form */}
      <form onSubmit={handleSave} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-extrabold text-slate-900">Account Settings</h2>
        <div>
          <label className="block text-xs font-semibold text-slate-700">Full Name</label>
          <input
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none"
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700">Town / City</label>
            <select
              value={town}
              onChange={(e) => setTown(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:outline-none"
            >
              {AVAILABLE_TOWNS.filter((t) => t !== 'All').map((tw) => (
                <option key={tw} value={tw}>{tw}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Preferred Language</label>
            <select
              value={prefLang}
              onChange={(e) => setPrefLang(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:outline-none"
            >
              <option value="en">English</option>
              <option value="kn">ಕನ್ನಡ (Kannada)</option>
            </select>
          </div>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700">Default Address</label>
          <textarea
            rows={2}
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-200 p-2.5 text-sm focus:border-brand-600 focus:outline-none"
          />
        </div>

        {msg && <p className="text-xs font-semibold text-brand-700">{msg}</p>}

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 rounded-xl bg-brand-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-brand-800"
        >
          <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </form>
    </div>
  );
}
