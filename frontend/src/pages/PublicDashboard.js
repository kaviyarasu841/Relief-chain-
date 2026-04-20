import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement,
  ArcElement, Title, Tooltip, Legend
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';
import api from '../utils/api';
import { formatDate, ITEM_META, truncateHash } from '../utils/helpers';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Title, Tooltip, Legend);

// Simple map visualization using HTML/CSS (simulated GPS)
const MapView = ({ locations }) => {
  if (!locations.length) return (
    <div className="h-48 flex items-center justify-center text-gray-400 bg-gray-50 rounded-xl">
      No location data
    </div>
  );

  // Normalize coordinates to fit in the container
  const lats = locations.map(l => l.location?.coordinates?.lat || 0).filter(Boolean);
  const lngs = locations.map(l => l.location?.coordinates?.lng || 0).filter(Boolean);
  const minLat = Math.min(...lats), maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs), maxLng = Math.max(...lngs);

  const toPercent = (val, min, max) => {
    if (max === min) return 50;
    return ((val - min) / (max - min)) * 80 + 10;
  };

  const disasterColors = {
    flood: '#3b82f6', earthquake: '#f97316', cyclone: '#8b5cf6',
    drought: '#eab308', fire: '#ef4444', other: '#6b7280'
  };

  return (
    <div className="relative h-64 bg-gradient-to-br from-blue-50 to-green-50 rounded-xl border border-gray-200 overflow-hidden">
      {/* Grid lines */}
      {[...Array(5)].map((_, i) => (
        <div key={i} className="absolute border-gray-200"
          style={{ left: `${i * 25}%`, top: 0, bottom: 0, borderLeft: '1px dashed #e5e7eb', opacity: 0.5 }} />
      ))}

      {/* Location dots */}
      {locations.slice(0, 100).map((loc, i) => {
        const lat = loc.location?.coordinates?.lat;
        const lng = loc.location?.coordinates?.lng;
        if (!lat || !lng) return null;
        const x = toPercent(lng, minLng, maxLng);
        const y = 100 - toPercent(lat, minLat, maxLat);
        const color = disasterColors[loc.disasterType] || '#6b7280';
        return (
          <div key={i}
            className="absolute transform -translate-x-1/2 -translate-y-1/2 group cursor-pointer"
            style={{ left: `${x}%`, top: `${y}%` }}>
            <div className="w-3 h-3 rounded-full border border-white shadow-sm transition-transform group-hover:scale-150"
              style={{ backgroundColor: color }} />
            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 hidden group-hover:block
              bg-gray-900 text-white text-xs px-2 py-1 rounded whitespace-nowrap z-10">
              {loc.location?.area} · Family of {loc.familySize}
            </div>
          </div>
        );
      })}

      {/* Legend */}
      <div className="absolute bottom-2 right-2 bg-white/90 rounded-lg p-2 text-xs space-y-1">
        {Object.entries(disasterColors).map(([type, color]) => (
          <div key={type} className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: color }} />
            <span className="text-gray-600 capitalize">{type}</span>
          </div>
        ))}
      </div>

      <div className="absolute top-2 left-2 bg-white/90 rounded-lg px-2 py-1 text-xs text-gray-600 font-medium">
        📍 {locations.length} Beneficiary Locations (Simulated GPS)
      </div>
    </div>
  );
};

const PublicDashboard = () => {
  const [data, setData] = useState(null);
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [dashRes, locRes] = await Promise.all([
          api.get('/dashboard/public'),
          api.get('/dashboard/locations')
        ]);
        setData(dashRes.data.data);
        setLocations(locRes.data.data || []);
      } catch (err) {
        console.error('Public dashboard error:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, []);

  const buildAreaChart = () => {
    if (!data?.areaStats?.length) return null;
    return {
      labels: data.areaStats.map(a => a.area),
      datasets: [{
        data: data.areaStats.map(a => a.distributions),
        backgroundColor: ['#2563eb','#16a34a','#ea580c','#7c3aed','#0891b2','#dc2626','#ca8a04','#059669','#db2777','#0d9488'],
        borderWidth: 0,
        borderRadius: 6,
      }]
    };
  };

  const buildItemChart = () => {
    if (!data?.itemBreakdown?.length) return null;
    return {
      labels: data.itemBreakdown.map(i => ITEM_META[i._id]?.label || i._id),
      datasets: [{
        data: data.itemBreakdown.map(i => i.count),
        backgroundColor: ['#3b82f6','#22c55e','#ef4444','#f59e0b','#8b5cf6','#06b6d4','#64748b'],
        borderWidth: 3,
        borderColor: '#ffffff',
      }]
    };
  };

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <div className="spinner-lg" />
        <p className="text-gray-500 text-sm">Loading transparency report...</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-gradient-to-r from-blue-900 via-blue-800 to-indigo-800 text-white py-10 px-4">
        <div className="max-w-5xl mx-auto">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <span className="text-4xl">⛑️</span>
                <h1 className="text-3xl font-bold">ReliefChain</h1>
              </div>
              <p className="text-blue-200">Public Transparency Dashboard — Blockchain-Verified Aid Distribution</p>
              <div className="flex items-center gap-2 mt-3">
                <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse-slow" />
                <span className="text-green-300 text-sm font-medium">Live Data</span>
              </div>
            </div>
            <Link to="/login" className="bg-white/10 hover:bg-white/20 text-white border border-white/20
              px-4 py-2 rounded-xl text-sm font-medium transition-colors">
              🔐 Staff Login →
            </Link>
          </div>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-4 py-8 space-y-8">
        {/* Key Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { emoji: '👥', label: 'Families Registered', value: data?.totalBeneficiaries?.toLocaleString() || '0', color: 'text-blue-600' },
            { emoji: '📦', label: 'Aid Distributions', value: data?.totalDistributions?.toLocaleString() || '0', color: 'text-green-600' },
            { emoji: '🏠', label: 'People Reached', value: data?.totalPeopleReached?.toLocaleString() || '0', color: 'text-purple-600' },
            { emoji: '🚩', label: 'Fraud Alerts', value: data?.flaggedAlerts || '0', color: data?.flaggedAlerts > 0 ? 'text-red-600' : 'text-green-600' },
          ].map(s => (
            <div key={s.label} className="card text-center">
              <div className="text-3xl mb-2">{s.emoji}</div>
              <div className={`text-2xl font-bold ${s.color}`}>{s.value}</div>
              <div className="text-xs text-gray-500 mt-1 font-medium">{s.label}</div>
            </div>
          ))}
        </div>

        {/* Map */}
        <div className="card">
          <h2 className="text-lg font-bold text-gray-900 mb-4">🗺️ Aid Distribution Map</h2>
          <MapView locations={locations} />
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Area chart */}
          <div className="card">
            <h2 className="text-lg font-bold text-gray-900 mb-1">📊 Distribution by Area</h2>
            <p className="text-xs text-gray-400 mb-4">Number of aid events per zone</p>
            <div className="h-56">
              {buildAreaChart() ? (
                <Bar data={buildAreaChart()} options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: { legend: { display: false } },
                  scales: { y: { beginAtZero: true }, x: { grid: { display: false } } }
                }} />
              ) : (
                <div className="h-full flex items-center justify-center text-gray-400 text-sm">No data yet</div>
              )}
            </div>
          </div>

          {/* Item breakdown */}
          <div className="card">
            <h2 className="text-lg font-bold text-gray-900 mb-1">🍱 Aid Items Breakdown</h2>
            <p className="text-xs text-gray-400 mb-4">Types of relief materials distributed</p>
            <div className="h-56 flex items-center justify-center">
              {buildItemChart() ? (
                <Doughnut data={buildItemChart()} options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: {
                    legend: { position: 'right', labels: { font: { size: 11 }, usePointStyle: true } }
                  },
                  cutout: '60%',
                }} />
              ) : (
                <div className="text-gray-400 text-sm">No data yet</div>
              )}
            </div>
          </div>
        </div>

        {/* Recent Distributions */}
        <div className="card">
          <h2 className="text-lg font-bold text-gray-900 mb-4">
            📋 Recent Distributions
            <span className="ml-2 text-xs text-gray-400 font-normal">(Public record)</span>
          </h2>
          {data?.recentDistributions?.length ? (
            <div className="space-y-3">
              {data.recentDistributions.map(d => (
                <div key={d._id} className="border border-gray-100 rounded-xl p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-sm text-gray-600">
                        📍 {d.location?.area} · {formatDate(d.createdAt)}
                      </div>
                      <div className="flex flex-wrap gap-1 mt-2">
                        {d.items?.map((item, i) => {
                          const meta = ITEM_META[item.name] || ITEM_META.other;
                          return (
                            <span key={i} className={`badge text-xs ${meta.color}`}>
                              {meta.emoji} {item.quantity} {item.unit}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                  {d.blockchainTxHash && (
                    <div className="mt-2 bg-gray-900 rounded-lg px-3 py-1.5 inline-block">
                      <span className="text-green-400 font-mono text-xs">
                        ⛓️ {truncateHash(d.blockchainTxHash, 14)}
                      </span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-400">No distributions recorded yet</div>
          )}
        </div>

        {/* Blockchain transparency note */}
        <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl p-6 text-white">
          <div className="flex items-start gap-4">
            <span className="text-4xl">⛓️</span>
            <div>
              <h3 className="font-bold text-lg mb-2">Why Blockchain?</h3>
              <p className="text-gray-300 text-sm leading-relaxed">
                Every distribution in this system is cryptographically recorded on Ethereum.
                This creates an <strong className="text-white">immutable, tamper-proof audit trail</strong> that
                prevents fraud, ensures no beneficiary receives double aid, and allows any member of the public
                to verify that resources are being distributed fairly. Transaction hashes can be independently
                verified on any Ethereum block explorer.
              </p>
              <div className="mt-4 grid grid-cols-3 gap-4 text-center">
                {[
                  ['🔒', 'Immutable', 'Data cannot be altered'],
                  ['🌐', 'Transparent', 'Publicly verifiable'],
                  ['⚡', 'Real-time', 'Instant recording'],
                ].map(([e, t, s]) => (
                  <div key={t} className="bg-white/10 rounded-xl p-3">
                    <div className="text-2xl mb-1">{e}</div>
                    <div className="font-semibold text-sm">{t}</div>
                    <div className="text-gray-400 text-xs mt-0.5">{s}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <footer className="text-center text-sm text-gray-400 py-4 border-t border-gray-200">
          ReliefChain — Blockchain-Enabled Disaster Relief Transparency System
          · Built with Ethereum, React, Node.js &amp; MongoDB
        </footer>
      </div>
    </div>
  );
};

export default PublicDashboard;
