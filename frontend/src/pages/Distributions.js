import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../utils/api';
import { formatDate, truncateHash, ITEM_META } from '../utils/helpers';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';

const Distributions = () => {
  const { isAdmin } = useAuth();
  const [distributions, setDistributions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({});
  const [statusFilter, setStatusFilter] = useState('');
  const [expanded, setExpanded] = useState(null);

  const fetchDistributions = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: 15 });
      if (statusFilter) params.append('status', statusFilter);
      const { data } = await api.get(`/distributions?${params}`);
      setDistributions(data.data || []);
      setPagination({ total: data.total, pages: data.pages, page: data.page });
    } catch {
      setDistributions([]);
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => { fetchDistributions(); }, [fetchDistributions]);

  const flagDistribution = async (id, reason) => {
    try {
      await api.patch(`/distributions/${id}/flag`, { reason: reason || 'Manual flag by admin' });
      toast.success('Distribution flagged');
      fetchDistributions();
    } catch {
      toast.error('Flag operation failed');
    }
  };

  const statusBadge = (status) => {
    const map = {
      completed: 'badge-green',
      flagged:   'badge-red',
      pending:   'badge-yellow',
      rejected:  'badge-gray',
    };
    return <span className={`badge ${map[status] || 'badge-gray'}`}>{status}</span>;
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Distributions</h1>
          <p className="text-gray-500 text-sm mt-1">
            {pagination.total ?? '—'} total aid distribution records
          </p>
        </div>
        <Link to="/scan" className="btn-primary">
          📷 New Distribution
        </Link>
      </div>

      {/* Filters */}
      <div className="card flex flex-col sm:flex-row gap-3">
        <select className="select-field sm:w-40" value={statusFilter}
          onChange={e => { setStatusFilter(e.target.value); setPage(1); }}>
          <option value="">All Statuses</option>
          <option value="completed">Completed</option>
          <option value="flagged">Flagged</option>
          <option value="pending">Pending</option>
        </select>
        <button onClick={fetchDistributions} className="btn-secondary px-5">
          🔄 Refresh
        </button>
      </div>

      {/* Flagged Alert */}
      {distributions.some(d => d.status === 'flagged') && (
        <div className="alert alert-danger">
          <span>🚩</span>
          <div>
            <strong>Fraud Alerts Detected</strong>
            <p className="text-xs mt-0.5">Some distributions have been flagged. Review them below.</p>
          </div>
        </div>
      )}

      {/* List */}
      <div className="card p-0 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-48"><div className="spinner-lg" /></div>
        ) : distributions.length === 0 ? (
          <div className="text-center py-16">
            <div className="text-5xl mb-3">📦</div>
            <p className="text-gray-500 font-medium">No distributions found</p>
            <Link to="/scan" className="btn-primary inline-flex mt-4">📷 Start Distributing</Link>
          </div>
        ) : (
          <div>
            {distributions.map(d => (
              <div key={d._id}
                className={`border-b border-gray-100 last:border-0 ${d.status === 'flagged' ? 'bg-red-50' : ''}`}>
                <div
                  className="flex items-start gap-4 p-4 cursor-pointer hover:bg-gray-50 transition-colors"
                  onClick={() => setExpanded(expanded === d._id ? null : d._id)}
                >
                  <div className="text-2xl mt-0.5">
                    {d.status === 'flagged' ? '🚩' : '📦'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-gray-900 truncate">
                        {d.beneficiary?.name || 'Unknown'}
                      </span>
                      {statusBadge(d.status)}
                    </div>
                    <div className="text-sm text-gray-500 mt-0.5">
                      {d.location?.area} · {formatDate(d.createdAt)}
                    </div>
                    <div className="flex flex-wrap gap-1 mt-2">
                      {d.items?.slice(0, 3).map((item, i) => {
                        const meta = ITEM_META[item.name] || ITEM_META.other;
                        return (
                          <span key={i} className={`badge text-xs ${meta.color}`}>
                            {meta.emoji} {item.quantity} {item.unit}
                          </span>
                        );
                      })}
                      {d.items?.length > 3 && (
                        <span className="badge badge-gray text-xs">+{d.items.length - 3} more</span>
                      )}
                    </div>
                  </div>
                  <div className="text-gray-400 text-sm flex-shrink-0">
                    {expanded === d._id ? '▲' : '▼'}
                  </div>
                </div>

                {/* Expanded detail */}
                {expanded === d._id && (
                  <div className="px-4 pb-4 pt-0 space-y-3 border-t border-gray-100 bg-gray-50">
                    {/* Blockchain info */}
                    <div className="bg-gray-900 rounded-xl p-3">
                      <div className="text-green-400 text-xs font-semibold mb-2">⛓️ BLOCKCHAIN RECORD</div>
                      <div className="space-y-1.5">
                        <div>
                          <span className="text-gray-500 text-xs">Transaction ID:</span>
                          <p className="font-mono text-xs text-yellow-400 mt-0.5">{d.transactionId}</p>
                        </div>
                        <div>
                          <span className="text-gray-500 text-xs">TX Hash:</span>
                          <p className="font-mono text-xs text-green-400 break-all mt-0.5">
                            {d.blockchainTxHash || 'Not yet recorded'}
                          </p>
                        </div>
                        {d.blockchainBlockNumber && (
                          <div>
                            <span className="text-gray-500 text-xs">Block:</span>
                            <span className="font-mono text-xs text-blue-400 ml-2">#{d.blockchainBlockNumber}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* All items */}
                    <div className="grid grid-cols-2 gap-2">
                      {d.items?.map((item, i) => {
                        const meta = ITEM_META[item.name] || ITEM_META.other;
                        return (
                          <div key={i} className="bg-white rounded-xl p-2.5 border border-gray-100">
                            <div className="text-lg">{meta.emoji}</div>
                            <div className="font-medium text-sm text-gray-800">{meta.label}</div>
                            <div className="text-xs text-gray-500">{item.quantity} {item.unit}</div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Volunteer & flagging */}
                    <div className="flex items-center justify-between">
                      <div className="text-sm text-gray-500">
                        By: <strong>{d.distributedBy?.name || 'Unknown'}</strong>
                        {d.notes && <p className="text-xs text-gray-400 mt-0.5">"{d.notes}"</p>}
                      </div>
                      {isAdmin && d.status !== 'flagged' && (
                        <button
                          onClick={() => flagDistribution(d._id, 'Suspicious activity')}
                          className="btn-danger text-sm px-3 py-1.5"
                        >
                          🚩 Flag
                        </button>
                      )}
                    </div>

                    {d.flagReason && (
                      <div className="alert alert-danger text-xs">
                        <span>🚩</span> <strong>Flag reason:</strong> {d.flagReason}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Pagination */}
        {pagination.pages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100">
            <p className="text-sm text-gray-500">
              Page {pagination.page} of {pagination.pages}
            </p>
            <div className="flex gap-2">
              <button onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1} className="btn-secondary px-3 py-1.5 text-sm">← Prev</button>
              <button onClick={() => setPage(p => Math.min(pagination.pages, p + 1))}
                disabled={page >= pagination.pages} className="btn-secondary px-3 py-1.5 text-sm">Next →</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Distributions;
