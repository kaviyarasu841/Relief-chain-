import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement, LineElement,
  PointElement, ArcElement, Title, Tooltip, Legend, Filler
} from 'chart.js';
import { Bar, Line, Doughnut } from 'react-chartjs-2';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { formatDateShort } from '../utils/helpers';

ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement,
  PointElement, ArcElement, Title, Tooltip, Legend, Filler);

const StatCard = ({ emoji, label, value, sub, color = 'blue' }) => {
  const colors = {
    blue:   'from-blue-500 to-blue-600',
    green:  'from-green-500 to-green-600',
    orange: 'from-orange-500 to-orange-600',
    red:    'from-red-500 to-red-600',
    purple: 'from-purple-500 to-purple-600',
  };
  return (
    <div className="card overflow-hidden relative">
      <div className={`absolute top-0 right-0 w-24 h-24 bg-gradient-to-br ${colors[color]} opacity-10 rounded-full translate-x-6 -translate-y-6`} />
      <div className="text-3xl mb-2">{emoji}</div>
      <div className="text-2xl font-bold text-gray-900">{value ?? <span className="text-gray-300">—</span>}</div>
      <div className="text-sm text-gray-500 font-medium mt-0.5">{label}</div>
      {sub && <div className="text-xs text-gray-400 mt-1">{sub}</div>}
    </div>
  );
};

const Dashboard = () => {
  const { user, isAdmin } = useAuth();
  const [stats, setStats]     = useState(null);
  const [timeline, setTimeline] = useState(null);
  const [areaData, setAreaData] = useState([]);
  const [loading, setLoading]   = useState(true);

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [statsRes, timelineRes, areaRes] = await Promise.all([
          api.get('/dashboard/stats'),
          api.get('/dashboard/timeline?days=7'),
          api.get('/dashboard/area-wise')
        ]);
        setStats(statsRes.data.data);
        setTimeline(timelineRes.data.data);
        setAreaData(areaRes.data.data || []);
      } catch (err) {
        console.error('Dashboard fetch error:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, []);

  // Build chart data from timeline
  const buildTimelineChart = () => {
    if (!timeline) return null;
    const allDates = [...new Set([
      ...timeline.distributions.map(d => d._id),
      ...timeline.registrations.map(r => r._id)
    ])].sort();
    const distMap = Object.fromEntries(timeline.distributions.map(d => [d._id, d.count]));
    const regMap  = Object.fromEntries(timeline.registrations.map(r => [r._id, r.count]));
    return {
      labels: allDates.map(d => formatDateShort(d)),
      datasets: [
        {
          label: 'Distributions',
          data: allDates.map(d => distMap[d] || 0),
          borderColor: '#2563eb',
          backgroundColor: 'rgba(37, 99, 235, 0.1)',
          fill: true,
          tension: 0.4,
          pointRadius: 4,
          pointBackgroundColor: '#2563eb',
        },
        {
          label: 'Registrations',
          data: allDates.map(d => regMap[d] || 0),
          borderColor: '#16a34a',
          backgroundColor: 'rgba(22, 163, 74, 0.1)',
          fill: true,
          tension: 0.4,
          pointRadius: 4,
          pointBackgroundColor: '#16a34a',
        },
      ],
    };
  };

  const buildAreaChart = () => {
    if (!areaData.length) return null;
    const top8 = areaData.slice(0, 8);
    const colors = ['#2563eb','#16a34a','#ea580c','#7c3aed','#0891b2','#dc2626','#ca8a04','#059669'];
    return {
      labels: top8.map(a => a.area),
      datasets: [{
        label: 'Distributions',
        data: top8.map(a => a.distributions),
        backgroundColor: colors,
        borderRadius: 8,
        borderSkipped: false,
      }]
    };
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { position: 'top', labels: { font: { size: 12 }, usePointStyle: true } } },
    scales: { y: { beginAtZero: true, grid: { color: '#f3f4f6' } }, x: { grid: { display: false } } }
  };

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="flex flex-col items-center gap-3">
        <div className="spinner-lg" />
        <p className="text-gray-500 text-sm">Loading dashboard...</p>
      </div>
    </div>
  );

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Welcome, {user?.name?.split(' ')[0]} 👋
          </h1>
          <p className="text-gray-500 text-sm mt-1">
            ReliefChain Operations Dashboard — Real-time Aid Monitoring
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Link to="/scan" className="btn-primary">
            📷 Scan QR
          </Link>
          {isAdmin && (
            <Link to="/beneficiaries/new" className="btn-secondary">
              ➕ Register Beneficiary
            </Link>
          )}
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard emoji="👥" label="Total Beneficiaries" value={stats?.totalBeneficiaries?.toLocaleString()} color="blue" />
        <StatCard emoji="📦" label="Total Distributions" value={stats?.totalDistributions?.toLocaleString()} color="green" />
        <StatCard emoji="🏠" label="People Reached" value={stats?.totalPeopleReached?.toLocaleString()} color="purple" />
        <StatCard emoji="🚩" label="Fraud Alerts" value={stats?.flaggedCount ?? 0}
          sub="Flagged distributions" color={stats?.flaggedCount > 0 ? 'red' : 'green'} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <StatCard emoji="📅" label="Today's Distributions" value={stats?.todayDistributions ?? 0} color="orange" />
        <StatCard emoji="📈" label="This Week" value={stats?.weekDistributions ?? 0} color="blue" />
        <StatCard emoji="🙋" label="Active Volunteers" value={stats?.activeVolunteers ?? 0}
          sub="Last 7 days" color="green" />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Timeline Chart */}
        <div className="card lg:col-span-2">
          <h3 className="font-semibold text-gray-900 mb-1">Activity — Last 7 Days</h3>
          <p className="text-xs text-gray-400 mb-4">Distributions and registrations over time</p>
          <div className="h-56">
            {buildTimelineChart() ? (
              <Line data={buildTimelineChart()} options={chartOptions} />
            ) : (
              <div className="h-full flex items-center justify-center text-gray-400 text-sm">
                No timeline data yet
              </div>
            )}
          </div>
        </div>

        {/* Area Chart */}
        <div className="card">
          <h3 className="font-semibold text-gray-900 mb-1">Distributions by Area</h3>
          <p className="text-xs text-gray-400 mb-4">Top 8 areas</p>
          <div className="h-56">
            {buildAreaChart() ? (
              <Bar data={buildAreaChart()} options={{ ...chartOptions, indexAxis: 'y',
                plugins: { legend: { display: false } } }} />
            ) : (
              <div className="h-full flex items-center justify-center text-gray-400 text-sm">
                No area data yet
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="card">
        <h3 className="font-semibold text-gray-900 mb-4">Quick Actions</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { to: '/scan',               emoji: '📷', label: 'Scan & Distribute', color: 'bg-blue-50 hover:bg-blue-100 text-blue-700' },
            { to: '/beneficiaries/new',  emoji: '➕', label: 'Register Beneficiary', color: 'bg-green-50 hover:bg-green-100 text-green-700' },
            { to: '/distributions',      emoji: '📋', label: 'View All Aid', color: 'bg-purple-50 hover:bg-purple-100 text-purple-700' },
            { to: '/public',             emoji: '🌐', label: 'Public Report', color: 'bg-orange-50 hover:bg-orange-100 text-orange-700' },
          ].map(a => (
            <Link key={a.to} to={a.to}
              className={`flex flex-col items-center gap-2 p-4 rounded-xl transition-colors text-center ${a.color}`}>
              <span className="text-2xl">{a.emoji}</span>
              <span className="text-xs font-semibold">{a.label}</span>
            </Link>
          ))}
        </div>
      </div>

      {/* Blockchain status banner */}
      <div className="alert alert-info">
        <span className="text-xl">⛓️</span>
        <div>
          <div className="font-semibold">Blockchain Transparency Active</div>
          <div className="text-xs mt-0.5 text-blue-600">
            All distributions are cryptographically logged to Ethereum. Each transaction ID is immutable and publicly verifiable.
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
