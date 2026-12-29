'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Cookies from 'js-cookie';
import axios from 'axios';
import { Building2, MapPin, Server, Activity, AlertTriangle, Users, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function FacilityDetailsPage() {
  const router = useRouter();
  const params = useParams();
  const id = params?.id as string;
  const [facility, setFacility] = useState<any>(null);
  const [assets, setAssets] = useState<any[]>([]);
  const [servers, setServers] = useState<any[]>([]);
  const [incidents, setIncidents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = Cookies.get('token');
    if (!token) {
      router.push('/login');
      return;
    }
    const fetchAll = async () => {
      try {
        const headers = { Authorization: 'Bearer ' + token };
        const [fRes, aRes, sRes, iRes] = await Promise.all([
          axios.get(`/facilities/${id}`, { headers }),
          axios.get('/assets', { headers }),
          axios.get('/infrastructure/servers', { headers }),
          axios.get('/incidents', { headers }),
        ]);
        setFacility(fRes.data);
        setAssets((aRes.data || []).filter((a: any) => a.facilityId === id));
        setServers((sRes.data || []).filter((s: any) => s.facilityId === id));
        setIncidents((iRes.data || []).filter((i: any) => i.facilityId === id));
      } catch (err) {
        console.error('Failed to fetch facility details', err);
      } finally {
        setLoading(false);
      }
    };
    if (id) fetchAll();
  }, [id, router]);

  if (loading) return <div className="p-6">Loading...</div>;
  if (!facility) return <div className="p-6">Facility not found.</div>;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/admin/facilities" className="text-gray-400 hover:text-white">
          <ArrowLeft size={20} />
        </Link>
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Building2 size={24} /> {facility.name}
          </h1>
          <p className="text-sm text-gray-400 flex items-center gap-1">
            <MapPin size={14} /> {facility.location}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-slate-800 rounded-lg p-4">
          <div className="flex items-center gap-2 text-gray-400 text-sm"><Activity size={16} /> Assets</div>
          <div className="text-2xl font-bold mt-1">{assets.length}</div>
        </div>
        <div className="bg-slate-800 rounded-lg p-4">
          <div className="flex items-center gap-2 text-gray-400 text-sm"><Server size={16} /> Servers</div>
          <div className="text-2xl font-bold mt-1">{servers.length}</div>
        </div>
        <div className="bg-slate-800 rounded-lg p-4">
          <div className="flex items-center gap-2 text-gray-400 text-sm"><AlertTriangle size={16} /> Incidents</div>
          <div className="text-2xl font-bold mt-1">{incidents.length}</div>
        </div>
        <div className="bg-slate-800 rounded-lg p-4">
          <div className="flex items-center gap-2 text-gray-400 text-sm"><Users size={16} /> Status</div>
          <div className="text-lg font-bold mt-1">{facility.status}</div>
        </div>
      </div>

      <section>
        <h2 className="text-lg font-semibold mb-2">Assets</h2>
        {assets.length === 0 ? (
          <p className="text-gray-400 text-sm">No assets in this facility.</p>
        ) : (
          <div className="bg-slate-800 rounded-lg overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-slate-700">
                <tr>
                  <th className="text-left p-3">Name</th>
                  <th className="text-left p-3">Type</th>
                  <th className="text-left p-3">Criticality</th>
                  <th className="text-left p-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {assets.map((a: any) => (
                  <tr key={a.id} className="border-t border-slate-700">
                    <td className="p-3">{a.name}</td>
                    <td className="p-3">{a.type}</td>
                    <td className="p-3">{a.criticality}</td>
                    <td className="p-3">{a.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section>
        <h2 className="text-lg font-semibold mb-2">Servers</h2>
        {servers.length === 0 ? (
          <p className="text-gray-400 text-sm">No servers in this facility.</p>
        ) : (
          <div className="bg-slate-800 rounded-lg overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-slate-700">
                <tr>
                  <th className="text-left p-3">Hostname</th>
                  <th className="text-left p-3">IP</th>
                  <th className="text-left p-3">OS</th>
                  <th className="text-left p-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {servers.map((s: any) => (
                  <tr key={s.id} className="border-t border-slate-700">
                    <td className="p-3">{s.hostname}</td>
                    <td className="p-3">{s.ipAddress}</td>
                    <td className="p-3">{s.os}</td>
                    <td className="p-3">{s.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section>
        <h2 className="text-lg font-semibold mb-2">Incidents</h2>
        {incidents.length === 0 ? (
          <p className="text-gray-400 text-sm">No incidents in this facility.</p>
        ) : (
          <div className="bg-slate-800 rounded-lg overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-slate-700">
                <tr>
                  <th className="text-left p-3">Title</th>
                  <th className="text-left p-3">Severity</th>
                  <th className="text-left p-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {incidents.map((i: any) => (
                  <tr key={i.id} className="border-t border-slate-700">
                    <td className="p-3">{i.title}</td>
                    <td className="p-3">{i.severity}</td>
                    <td className="p-3">{i.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}