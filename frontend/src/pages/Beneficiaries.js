import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../utils/api';
import { formatDateShort, DISASTER_TYPES } from '../utils/helpers';
import { useAuth } from '../context/AuthContext';

const Beneficiaries = () => {
  const { isAdmin } = useAuth();
  const [beneficiaries, setBeneficiaries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [area, setArea] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({});
  const [areas, setAreas] = useState([]);

  const fetchBeneficiaries = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: 15 });
      if (search) params.append('search', search);
      if (area) params.append('area', area);
      const { data } = await api.get(`/beneficiaries?${params}`);
      setBeneficiaries(data.data || []);
      setPagination({ total: data.total, pages: data.pages, page: data.page });
    } catch {
      setBeneficiaries([]);
    } finally {
      setLoading(false);
    }
  }, [search, area, page]);

  useEffect(() => { fetchBeneficiaries(); }, [fetchBeneficiaries]);

  // Get unique areas for filter
  useEffect(() => {
    api.get('/dashboard/area-wise').then(({ data }) => {
      setAreas((data.data || []).map(a => a.area));
    }).catch(() => {});
  }, []);

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Beneficiaries</h1>
          <p className="text-gray-500 text-sm mt-1">
            {pagination.total ?? '—'} registered families
          </p>
        </div>
        {isAdmin && (
          <Link to="/beneficiaries/new" className="btn-primary">
            ➕ Register New
          </Link>
        )}
      </div>

      {/* Filters */}
      <div className="card flex flex-col sm:flex-row gap-3">
        <input
          className="input-field flex-1"
          placeholder="🔍 Search by name or ID..."
          value={search}
          onChange={e => { setSearch(e.target.value); setPage(1); }}
        />
        <select className="select-field sm:w-48" value={area}
          onChange={e => { setArea(e.target.value); setPage(1); }}>
          <option value="">All Areas</option>
          {areas.map(a => <option key={a} value={a}>{a}</option>)}
        </select>
        <button onClick={fetchBeneficiaries} className="btn-secondary px-5">
          🔄 Refresh
        </button>
      </div>

      {/* Table */}
      <div className="card p-0 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-48">
            <div className="spinner-lg" />
          </div>
        ) : beneficiaries.length === 0 ? (
          <div className="text-center py-16">
            <div className="text-5xl mb-3">👥</div>
            <p className="text-gray-500 font-medium">No beneficiaries found</p>
            <p className="text-gray-400 text-sm mt-1">
              {search || area ? 'Try clearing filters' : 'Register the first one'}
            </p>
            <Link to="/beneficiaries/new" className="btn-primary inline-flex mt-4">
              ➕ Register First Beneficiary
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Unique ID</th>
                  <th>Family</th>
                  <th>Area</th>
                  <th>Disaster</th>
                  <th>Blockchain</th>
                  <th>Registered</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {beneficiaries.map(b => (
                  <tr key={b._id}>
                    <td>
                      <div className="font-medium text-gray-900">{b.name}</div>
                      <div className="text-xs text-gray-400">{b.location.city}</div>
                    </td>
                    <td>
                      <span className="font-mono text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded">
                        {b.uniqueId?.slice(0, 12)}…
                      </span>
                    </td>
                    <td>
                      <span className="badge badge-blue">👨‍👩‍👧 {b.familySize}</span>
                    </td>
                    <td className="text-gray-600">{b.location.area}</td>
                    <td>
                      <span className={`badge ${DISASTER_TYPES[b.disasterType]?.color || 'badge-gray'}`}>
                        {DISASTER_TYPES[b.disasterType]?.emoji} {b.disasterType}
                      </span>
                    </td>
                    <td>
                      {b.blockchainTxHash ? (
                        <span className="badge badge-green" title={b.blockchainTxHash}>
                          ⛓️ Recorded
                        </span>
                      ) : (
                        <span className="badge badge-yellow">⏳ Pending</span>
                      )}
                    </td>
                    <td className="text-gray-500 text-xs">{formatDateShort(b.createdAt)}</td>
                    <td>
                      <Link to={`/beneficiaries/${b._id}`}
                        className="text-blue-600 hover:text-blue-800 text-sm font-medium">
                        View →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {pagination.pages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100">
            <p className="text-sm text-gray-500">
              Page {pagination.page} of {pagination.pages} · {pagination.total} total
            </p>
            <div className="flex gap-2">
              <button onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1} className="btn-secondary px-3 py-1.5 text-sm">
                ← Prev
              </button>
              <button onClick={() => setPage(p => Math.min(pagination.pages, p + 1))}
                disabled={page >= pagination.pages} className="btn-secondary px-3 py-1.5 text-sm">
                Next →
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Beneficiaries;
