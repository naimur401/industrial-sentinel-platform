'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Cookies from 'js-cookie';
import axios from 'axios';
import { Building2, Save, Clock, LayoutDashboard, Shield, AlertTriangle, Activity, Server, Bell, LogOut, Settings, Users, KeyRound } from 'lucide-react';
import Link from 'next/link';

export default function OrganizationSettingsPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [form, setForm] = useState({
    name: '',
    timezone: 'UTC',
    language: 'en',
    dateFormat: 'YYYY-MM-DD',
  });

  useEffect(() => {
    const token = Cookies.get('token');
    const userData = Cookies.get('user');
    if (!token) {
      router.push('/login');
      return;
    }
    if (userData) setUser(JSON.parse(userData));

    const load = async () => {
      try {
        const res = await axios.get('http://localhost:3000/organizations/current', {
          headers: { Authorization: 'Bearer ' + token },
        });
        setForm({
          name: res.data?.name || '',
          timezone: res.data?.timezone || 'UTC',
          language: res.data?.language || 'en',
          dateFormat: res.data?.dateFormat || 'YYYY-MM-DD',
        });
      } catch (err) {
        console.error('Failed to load organization', err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [router]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    try {
      const token = Cookies.get('token');
      await axios.patch('http://localhost:3000/organizations/current', form, {
        headers: { Authorization: 'Bearer ' + token },
      });
      setSaved(true);
    } catch (err) {
      console.error('Failed to save organization', err);
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    Cookies.remove('token');
    Cookies.remove('user');
    router.push('/login');
  };

  if (loading) return <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center">Loading...</div>;

  return (
    <div className="flex h-screen bg-slate-950 text-slate-300">
      <aside className="w-64 bg-slate-900 border-r border-slate-800 flex flex-col">
        <div className="h-16 flex items-center px-6 border-b border-slate-800">
          <Shield className="w-8 h-8 text-blue-500 mr-3" />
          <span className="text-white font-bold text-lg tracking-tight">Sentinel</span>
        </div>
        <nav className="flex-1 p-4 space-y-2">
          <Link href="/dashboard" className="flex items-center px-4 py-2.5 hover:bg-slate-800 rounded-lg transition-colors">
            <LayoutDashboard className="w-5 h-5 mr-3" /> Overview
          </Link>
          <Link href="/assets" className="flex items-center px-4 py-2.5 hover:bg-slate-800 rounded-lg transition-colors">
            <Server className="w-5 h-5 mr-3" /> Assets
          </Link>
          <Link href="/ai" className="flex items-center px-4 py-2.5 hover:bg-slate-800 rounded-lg transition-colors">
            <Activity className="w-5 h-5 mr-3" /> AI Intelligence
          </Link>
          <Link href="/security" className="flex items-center px-4 py-2.5 hover:bg-slate-800 rounded-lg transition-colors">
            <Shield className="w-5 h-5 mr-3" /> Security
          </Link>
          <Link href="/incidents" className="flex items-center px-4 py-2.5 hover:bg-slate-800 rounded-lg transition-colors">
            <AlertTriangle className="w-5 h-5 mr-3" /> Incidents
          </Link>
          <div className="pt-4 pb-2">
            <p className="px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Administration</p>
          </div>
          <Link href="/admin/users" className="flex items-center px-4 py-2.5 hover:bg-slate-800 rounded-lg transition-colors">
            <Users className="w-5 h-5 mr-3" /> User Management
          </Link>
          <Link href="/admin/roles" className="flex items-center px-4 py-2.5 hover:bg-slate-800 rounded-lg transition-colors">
            <KeyRound className="w-5 h-5 mr-3" /> Role Management
          </Link>
          <Link href="/admin/facilities" className="flex items-center px-4 py-2.5 hover:bg-slate-800 rounded-lg transition-colors">
            <Building2 className="w-5 h-5 mr-3" /> Facilities
          </Link>
          <Link href="/admin/settings/organization" className="flex items-center px-4 py-2.5 bg-blue-600 text-white rounded-lg transition-colors">
            <Settings className="w-5 h-5 mr-3" /> Organization Settings
          </Link>
          <Link href="/admin/settings/system" className="flex items-center px-4 py-2.5 hover:bg-slate-800 rounded-lg transition-colors">
            <Settings className="w-5 h-5 mr-3" /> System Settings
          </Link>
        </nav>
        <div className="p-4 border-t border-slate-800">
          <button onClick={handleLogout} className="flex items-center px-4 py-2.5 w-full hover:bg-slate-800 rounded-lg transition-colors text-red-400">
            <LogOut className="w-5 h-5 mr-3" /> Logout
          </button>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto p-6">
        <div className="max-w-3xl mx-auto space-y-6">
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-2">
              <Building2 size={24} /> Organization Settings
            </h1>
            <p className="text-sm text-gray-400">Organization profile, timezone, and preferences.</p>
          </div>

          <form onSubmit={handleSave} className="bg-slate-900 border border-slate-800 rounded-lg p-6 space-y-4">
            <div>
              <label className="block text-sm text-gray-400 mb-1">Organization Name</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-white"
                required
              />
            </div>

            <div>
              <label className="block text-sm text-gray-400 mb-1 flex items-center gap-1">
                <Clock size={14} /> Timezone
              </label>
              <select
                value={form.timezone}
                onChange={(e) => setForm({ ...form, timezone: e.target.value })}
                className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-white"
              >
                <option value="UTC">UTC</option>
                <option value="Asia/Dhaka">Asia/Dhaka</option>
                <option value="Asia/Riyadh">Asia/Riyadh</option>
                <option value="America/New_York">America/New_York</option>
                <option value="Europe/London">Europe/London</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-gray-400 mb-1">Language</label>
                <select
                  value={form.language}
                  onChange={(e) => setForm({ ...form, language: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-white"
                >
                  <option value="en">English</option>
                  <option value="bn">Bangla</option>
                  <option value="ar">Arabic</option>
                </select>
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-1">Date Format</label>
                <select
                  value={form.dateFormat}
                  onChange={(e) => setForm({ ...form, dateFormat: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-white"
                >
                  <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                  <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                  <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                </select>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="submit"
                disabled={saving}
                className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 rounded px-4 py-2 text-sm font-medium flex items-center gap-2 text-white"
              >
                <Save size={16} /> {saving ? 'Saving...' : 'Save Changes'}
              </button>
              {saved && <span className="text-green-400 text-sm">Saved.</span>}
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}