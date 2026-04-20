import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import api from '../utils/api';
import { formatDate, truncateHash, downloadQRCode, ITEM_META, DISASTER_TYPES } from '../utils/helpers';

const BeneficiaryDetail = ({ public: isPublic }) => {
  const { id, uniqueId } = useParams();
  const navigate = useNavigate();
  const [beneficiary, setBeneficiary] = useState(null);
  const [distributions, setDistributions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [canReceiveAid, setCanReceiveAid] = useState(true);
  const [nextEligible, setNextEligible] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        let bRes;
        if (uniqueId) {
          // Public scan route
          bRes = await api.get(`/beneficiaries/scan/${uniqueId}`);
          setCanReceiveAid(bRes.data.data.canReceiveAid);
          setNextEligible(bRes.data.data.nextEligibleTime);
        } else {
          bRes = await api.get(`/beneficiaries/${id}`);
        }
        setBeneficiary(bRes.data.data);

        // Get distribution history
        const dRes = await api.get(`/distributions/beneficiary/${bRes.data.data.uniqueId}`);
        setDistributions(dRes.data.data || []);
      } catch (err) {
        toast.error('Failed to load beneficiary data');
        navigate(-1);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [id, uniqueId, navigate]);

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="spinner-lg" />
    </div>
  );

  if (!beneficiary) return null;

  const disaster = DISASTER_TYPES[beneficiary.disasterType] || DISASTER_TYPES.other;

  return (
    <div className="max-w-3xl mx-auto space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex items-center gap-4">
        {!isPublic && (
          <button onClick={() => navigate(-1)}
            className="w-9 h-9 rounded-xl border border-gray-200 flex items-center justify-center hover:bg-gray-100">
            ←
          </button>
        )}
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-gray-900">{beneficiary.name}</h1>
          <p className="text-gray-500 text-sm font-mono">{beneficiary.uniqueId}</p>
        </div>
        {!isPublic && (
          <Link to={`/distributions/new?id=${beneficiary.uniqueId}`} className="btn-primary">
            📦 Distribute Aid
          </Link>
        )}
      </div>

      {/* Aid eligibility alert */}
      {isPublic && (
        <div className={canReceiveAid ? 'alert alert-success' : 'alert alert-danger'}>
          <span className="text-xl">{canReceiveAid ? '✅' : '⛔'}</span>
          <div>
            <div className="font-semibold">
              {canReceiveAid ? 'Eligible for Aid Distribution' : 'Not Eligible — Already Received Aid'}
            </div>
            {!canReceiveAid && nextEligible && (
              <div className="text-xs mt-0.5">
                Next eligible: {formatDate(nextEligible)}
              </div>
            )}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Profile card */}
        <div className="card">
          <h3 className="font-semibold text-gray-900 mb-4">👤 Profile</h3>
          <div className="space-y-3">
            {[
              ['Family Size', `${beneficiary.familySize} members`],
              ['Phone', beneficiary.phone || '—'],
              ['Address', beneficiary.location.address],
              ['Area', beneficiary.location.area],
              ['City', beneficiary.location.city],
              ['Special Needs', beneficiary.specialNeeds || 'None'],
            ].map(([label, val]) => (
              <div key={label} className="flex justify-between text-sm border-b border-gray-50 pb-2">
                <span className="text-gray-500">{label}</span>
                <span className="font-medium text-gray-800 text-right max-w-48">{val}</span>
              </div>
            ))}
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Disaster Type</span>
              <span className={`badge ${disaster.color}`}>{disaster.emoji} {beneficiary.disasterType}</span>
            </div>
          </div>
        </div>

        {/* QR Code */}
        <div className="card">
          <h3 className="font-semibold text-gray-900 mb-4">🆔 QR Code</h3>
          {beneficiary.qrCode ? (
            <div className="qr-container">
              <img src={beneficiary.qrCode} alt="QR Code" className="w-44 h-44 rounded-lg" />
              <p className="text-xs text-gray-400 font-mono text-center px-2 break-all">
                {beneficiary.uniqueId}
              </p>
              <button onClick={() => downloadQRCode(beneficiary.qrCode, `QR_${beneficiary.name}`)}
                className="btn-secondary text-sm">
                ⬇️ Download QR Code
              </button>
            </div>
          ) : (
            <div className="text-center py-8 text-gray-400">QR code not available</div>
          )}
        </div>
      </div>

      {/* Blockchain record */}
      <div className="card bg-gray-950 border-gray-800">
        <div className="flex items-center gap-2 mb-3">
          <span className="text-green-400 font-semibold text-sm">⛓️ BLOCKCHAIN RECORD</span>
          <span className={`badge ${beneficiary.blockchainTxHash ? 'badge-green' : 'badge-yellow'}`}>
            {beneficiary.blockchainTxHash ? 'Confirmed' : 'Pending'}
          </span>
        </div>
        <div className="space-y-2">
          <div>
            <p className="text-gray-500 text-xs mb-0.5">Registration TX Hash</p>
            <p className="font-mono text-xs text-green-400 break-all">
              {beneficiary.blockchainTxHash || '—'}
            </p>
          </div>
          <div>
            <p className="text-gray-500 text-xs mb-0.5">Data Integrity Hash (keccak256)</p>
            <p className="font-mono text-xs text-blue-400 break-all">
              {beneficiary.dataHash || '—'}
            </p>
          </div>
          <div>
            <p className="text-gray-500 text-xs mb-0.5">Total Distributions on-chain</p>
            <p className="font-mono text-xs text-yellow-400">
              {distributions.length} distribution{distributions.length !== 1 ? 's' : ''} recorded
            </p>
          </div>
        </div>
      </div>

      {/* Distribution History */}
      <div className="card">
        <h3 className="font-semibold text-gray-900 mb-4">
          📋 Distribution History
          <span className="ml-2 badge badge-blue">{distributions.length}</span>
        </h3>

        {distributions.length === 0 ? (
          <div className="text-center py-8 text-gray-400">
            <div className="text-3xl mb-2">📦</div>
            <p>No distributions yet</p>
          </div>
        ) : (
          <div className="space-y-3">
            {distributions.map(d => (
              <div key={d._id} className="border border-gray-100 rounded-xl p-4">
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div>
                    <div className="font-mono text-xs text-gray-400">{d.transactionId}</div>
                    <div className="text-sm text-gray-500 mt-0.5">{formatDate(d.createdAt)}</div>
                  </div>
                  <span className={`badge ${d.status === 'completed' ? 'badge-green' :
                    d.status === 'flagged' ? 'badge-red' : 'badge-yellow'}`}>
                    {d.status}
                  </span>
                </div>

                <div className="flex flex-wrap gap-2 mb-3">
                  {d.items.map((item, i) => {
                    const meta = ITEM_META[item.name] || ITEM_META.other;
                    return (
                      <span key={i} className={`badge ${meta.color}`}>
                        {meta.emoji} {item.quantity} {item.unit} {item.name}
                      </span>
                    );
                  })}
                </div>

                {d.blockchainTxHash && (
                  <div className="bg-gray-900 rounded-lg px-3 py-2">
                    <span className="text-green-400 text-xs font-mono">
                      ⛓️ {truncateHash(d.blockchainTxHash)}
                    </span>
                  </div>
                )}

                {d.distributedBy && (
                  <div className="text-xs text-gray-400 mt-2">
                    By: {d.distributedBy.name}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default BeneficiaryDetail;
