'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Cookies from 'js-cookie';
import axios from 'axios';
import { Settings, Save, Shield, Bell, Database, Gauge, LayoutDashboard, AlertTriangle, Activity, Server, LogOut, Users, KeyRound, Building2 } from 'lucide-react';
import Link from 'next/link';

export default function SystemSettingsPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [config, setConfig] = useState({
    mfaRequired: false,
    sessionTimeoutMinutes: 60,
    loginRateLimitPerMinute: 10,
    emailNotifications: true,
    incidentNotifications: true,
    threatNotifications: true,
    dataRetentionDays: 90,
    logRetentionDays: 180,
    temperatureThreshold: 85,
    vibrationThreshold: 12,
    pressureThreshold: 150,
    cpuThreshold: 85,
    memoryThreshold: 90,
    diskThreshold: 85,
  });

  useEffect(() => {
    const token = Cookies.get('token');
    if (!token) {
      router.push('/login');
      return;
    }

    const load = async () => {
      try {
        const res = await axios.get('http://localhost:3000/settings/system', {
          headers: { Authorization: 'Bearer ' + token },
        });
        if (res.data) setConfig((prev) => ({ ...prev, ...res.data }));
      } catch (err) {
        console.error('Failed to load system settings', err);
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
      await axios.patch('http://localhost:3000/settings/system', config, {
        headers: { Authorization: 'Bearer ' + token },
      });
      setSaved(true);
    } catch (err) {
      console.error('Failed to save system settings', err);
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
          <Link href="/admin/settings/organization" className="flex items-center px-4 py-2.5 hover:bg-slate-800 rounded-lg transition-colors">
            <Settings className="w-5 h-5 mr-3" /> Organization Settings
          </Link>
          <Link href="/admin/settings/system" className="flex items-center px-4 py-2.5 bg-blue-600 text-white rounded-lg transition-colors">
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
              <Settings size={24} /> System Settings
            </h1>
            <p className="text-sm text-gray-400">
              Security configuration, notifications, retention, and thresholds.
            </p>
          </div>

          <form onSubmit={handleSave} className="space-y-6">
            <section className="bg-slate-900 border border-slate-800 rounded-lg p-6 space-y-4">
              <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                <Shield size={18} /> Security Configuration
              </h2>
              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={config.mfaRequired}
                  onChange={(e) => setConfig({ ...config, mfaRequired: e.target.checked })}
                />
                <span className="text-sm">Require MFA for all users</span>
              </label>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-gray-400 mb-1">Session timeout (minutes)</label>
                  <input
                    type="number"
                    value={config.sessionTimeoutMinutes}
                    onChange={(e) => setConfig({ ...config, sessionTimeoutMinutes: Number(e.target.value) })}
                    className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-white"
                    min={5}
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-1">Login rate limit (/min)</label>
                  <input
                    type="number"
                    value={config.loginRateLimitPerMinute}
                    onChange={(e) => setConfig({ ...config, loginRateLimitPerMinute: Number(e.target.value) })}
                    className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-white"
                    min={1}
                  />
                </div>
              </div>
            </section>

            <section className="bg-slate-900 border border-slate-800 rounded-lg p-6 space-y-3">
              <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                <Bell size={18} /> Notification Settings
              </h2>
              {[
                { key: 'emailNotifications', label: 'Email notifications' },
                { key: 'incidentNotifications', label: 'Incident notifications' },
                { key: 'threatNotifications', label: 'Threat notifications' },
              ].map((item) => (
                <label key={item.key} className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={(config as any)[item.key]}
                    onChange={(e) => setConfig({ ...config, [item.key]: e.target.checked })}
                  />
                  <span className="text-sm">{item.label}</span>
                </label>
              ))}
            </section>

            <section className="bg-slate-900 border border-slate-800 rounded-lg p-6 space-y-4">
              <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                <Database size={18} /> Retention
              </h2>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-gray-400 mb-1">Data retention (days)</label>
                  <input
                    type="number"
                    value={config.dataRetentionDays}
                    onChange={(e) => setConfig({ ...config, dataRetentionDays: Number(e.target.value) })}
                    className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-white"
                    min={1}
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-1">Log retention (days)</label>
                  <input
                    type="number"
                    value={config.logRetentionDays}
                    onChange={(e) => setConfig({ ...config, logRetentionDays: Number(e.target.value) })}
                    className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-white"
                    min={1}
                  />
                </div>
              </div>
            </section>

            <section className="bg-slate-900 border border-slate-800 rounded-lg p-6 space-y-4">
              <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                <Gauge size={18} /> Thresholds
              </h2>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {[
                  { key: 'temperatureThreshold', label: 'Temperature (Â°C)' },
                  { key: 'vibrationThreshold', label: 'Vibration (mm/s)' },
                  { key: 'pressureThreshold', label: 'Pressure (PSI)' },
                  { key: 'cpuThreshold', label: 'CPU (%)' },
                  { key: 'memoryThreshold', label: 'Memory (%)' },
                  { key: 'diskThreshold', label: 'Disk (%)' },
                ].map((item) => (
                  <div key={item.key}>
                    <label className="block text-sm text-gray-400 mb-1">{item.label}</label>
                    <input
                      type="number"
                      value={(config as any)[item.key]}
                      onChange={(e) => setConfig({ ...config, [item.key]: Number(e.target.value) })}
                      className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-white"
                    />
                  </div>
                ))}
              </div>
            </section>

            <div className="flex items-center gap-3">
              <button
                type="submit"
                disabled={saving}
                className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 rounded px-4 py-2 text-sm font-medium flex items-center gap-2 text-white"
              >
                <Save size={16} /> {saving ? 'Saving...' : 'Save Settings'}
              </button>
              {saved && <span className="text-green-400 text-sm">Saved.</span>}
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}