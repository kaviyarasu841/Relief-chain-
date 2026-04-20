import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import api from '../utils/api';
import { ITEM_META, truncateHash, formatDate } from '../utils/helpers';

const RELIEF_ITEMS = [
  { id: 'food',        label: 'Food Packets',  emoji: '🍱', unit: 'packets' },
  { id: 'water',       label: 'Drinking Water', emoji: '💧', unit: 'liters' },
  { id: 'medicine',    label: 'Medicine',       emoji: '💊', unit: 'tablets' },
  { id: 'clothing',    label: 'Clothing',       emoji: '👕', unit: 'pieces' },
  { id: 'shelter_kit', label: 'Shelter Kit',    emoji: '⛺', unit: 'kits' },
  { id: 'hygiene_kit', label: 'Hygiene Kit',    emoji: '🧴', unit: 'kits' },
  { id: 'other',       label: 'Other',          emoji: '📦', unit: 'pieces' },
];

const UNITS = ['packets', 'kg', 'liters', 'pieces', 'kits', 'tablets', 'boxes'];

const AREAS = ['North Zone', 'South Zone', 'East Zone', 'West Zone', 'Central Zone',
  'Riverside Area', 'Hilltop Area', 'Coastal Belt', 'Urban Core', 'Rural Outskirts'];

const DistributeAid = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const beneficiaryId = searchParams.get('id');

  const [beneficiary, setBeneficiary] = useState(null);
  const [selectedItems, setSelectedItems] = useState([]);
  const [area, setArea] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (!beneficiaryId) {
      toast.error('No beneficiary ID. Please scan first.');
      navigate('/scan');
      return;
    }
    const fetch = async () => {
      try {
        const { data } = await api.get(`/beneficiaries/scan/${beneficiaryId}`);
        setBeneficiary(data.data);
        setArea(data.data.location?.area || '');

        if (!data.data.canReceiveAid) {
          toast.warning('This beneficiary is in cooldown. You cannot distribute aid now.');
        }
      } catch {
        toast.error('Failed to load beneficiary data');
        navigate('/scan');
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, [beneficiaryId, navigate]);

  const toggleItem = (itemId) => {
    const exists = selectedItems.find(i => i.name === itemId);
    if (exists) {
      setSelectedItems(selectedItems.filter(i => i.name !== itemId));
    } else {
      const item = RELIEF_ITEMS.find(i => i.id === itemId);
      setSelectedItems([...selectedItems, { name: itemId, quantity: 1, unit: item.unit }]);
    }
  };

  const updateItem = (itemId, field, value) => {
    setSelectedItems(selectedItems.map(i =>
      i.name === itemId ? { ...i, [field]: field === 'quantity' ? parseInt(value) || 1 : value } : i
    ));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (selectedItems.length === 0) {
      toast.error('Please select at least one item to distribute');
      return;
    }
    if (!area) {
      toast.error('Please select the distribution area');
      return;
    }
    setSubmitting(true);
    try {
      const { data } = await api.post('/distributions', {
        beneficiaryUniqueId: beneficiaryId,
        items: selectedItems,
        location: { area },
        notes
      });

      if (data.success) {
        setResult(data);
        toast.success('Distribution recorded on blockchain!');
      }
    } catch (err) {
      if (err.response?.data?.isDuplicate) {
        toast.error('⛔ Duplicate distribution blocked! This beneficiary already received aid recently.');
      } else {
        toast.error(err.response?.data?.message || 'Distribution failed');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return (
    <div className="flex items-center justify-center h-64"><div className="spinner-lg" /></div>
  );

  // ===== SUCCESS VIEW =====
  if (result) {
    return (
      <div className="max-w-xl mx-auto animate-slide-up">
        <div className="card border-green-200">
          <div className="text-center mb-6">
            <div className="w-16 h-16 bg-green-100 rounded-2xl flex items-center justify-center text-4xl mx-auto mb-3 blockchain-confirmed">
              ✅
            </div>
            <h2 className="text-xl font-bold text-gray-900">Distribution Complete!</h2>
            <p className="text-gray-500 text-sm mt-1">
              Recorded and verified on blockchain
            </p>
          </div>

          {/* Transaction ID */}
          <div className="bg-gray-950 rounded-xl p-4 mb-4">
            <div className="text-green-400 text-xs font-semibold mb-2">⛓️ BLOCKCHAIN RECORD</div>
            <div className="space-y-2">
              <div>
                <p className="text-gray-500 text-xs">Transaction ID</p>
                <p className="font-mono text-xs text-yellow-400 mt-0.5">{result.data?.transactionId}</p>
              </div>
              <div>
                <p className="text-gray-500 text-xs">Blockchain TX Hash</p>
                <p className="font-mono text-xs text-green-400 break-all mt-0.5">
                  {result.blockchain?.txHash}
                </p>
              </div>
              {result.blockchain?.simulated && (
                <div className="badge badge-yellow text-xs">⚠️ Simulated (Connect Ganache for real hash)</div>
              )}
              {result.blockchain?.blockNumber && (
                <div>
                  <p className="text-gray-500 text-xs">Block Number</p>
                  <p className="font-mono text-xs text-blue-400 mt-0.5">#{result.blockchain.blockNumber}</p>
                </div>
              )}
            </div>
          </div>

          {/* Summary */}
          <div className="border border-gray-100 rounded-xl p-4 mb-4">
            <div className="font-medium text-gray-900 mb-2">📦 Items Distributed to {beneficiary?.name}</div>
            <div className="space-y-1.5">
              {result.data?.items.map((item, i) => {
                const meta = ITEM_META[item.name] || ITEM_META.other;
                return (
                  <div key={i} className="flex items-center justify-between text-sm">
                    <span>{meta.emoji} {meta.label}</span>
                    <span className="font-medium">{item.quantity} {item.unit}</span>
                  </div>
                );
              })}
            </div>
            <div className="text-xs text-gray-400 mt-3 pt-3 border-t border-gray-100">
              📍 {result.data?.location?.area} · {formatDate(result.data?.createdAt)}
            </div>
          </div>

          <div className="flex gap-3">
            <button onClick={() => navigate('/scan')} className="btn-primary flex-1 justify-center">
              📷 Scan Next
            </button>
            <button onClick={() => navigate('/distributions')} className="btn-secondary flex-1 justify-center">
              📋 View All
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ===== DISTRIBUTION FORM =====
  return (
    <div className="max-w-xl mx-auto space-y-5 animate-fade-in">
      <div className="flex items-center gap-4">
        <button onClick={() => navigate(-1)}
          className="w-9 h-9 rounded-xl border border-gray-200 flex items-center justify-center hover:bg-gray-100">
          ←
        </button>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Distribute Aid</h1>
          <p className="text-gray-500 text-sm">Select items to distribute</p>
        </div>
      </div>

      {/* Beneficiary info */}
      {beneficiary && (
        <div className="card bg-blue-50 border-blue-100">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center text-2xl">👤</div>
            <div>
              <div className="font-bold text-gray-900">{beneficiary.name}</div>
              <div className="text-sm text-gray-500">
                {beneficiary.familySize} members · {beneficiary.location?.area}
              </div>
              {beneficiary.specialNeeds && (
                <div className="text-xs text-orange-600 mt-0.5">⚠️ {beneficiary.specialNeeds}</div>
              )}
            </div>
          </div>
        </div>
      )}

      {!beneficiary?.canReceiveAid && (
        <div className="alert alert-danger">
          <span>⛔</span>
          <strong>Cooldown Active — Aid distribution blocked for 24 hours</strong>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Item selector */}
        <div className="card">
          <h3 className="font-semibold text-gray-900 mb-4">📦 Select Items to Distribute</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-4">
            {RELIEF_ITEMS.map(item => {
              const selected = selectedItems.find(i => i.name === item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleItem(item.id)}
                  className={`p-3 rounded-xl border-2 text-center transition-all ${
                    selected
                      ? 'border-blue-500 bg-blue-50 text-blue-700'
                      : 'border-gray-100 hover:border-gray-200 bg-gray-50 text-gray-600'
                  }`}
                >
                  <div className="text-2xl mb-1">{item.emoji}</div>
                  <div className="text-xs font-medium">{item.label}</div>
                </button>
              );
            })}
          </div>

          {/* Quantity inputs for selected items */}
          {selectedItems.length > 0 && (
            <div className="space-y-3 pt-4 border-t border-gray-100">
              <p className="text-sm font-medium text-gray-600">Set Quantities:</p>
              {selectedItems.map(item => {
                const meta = RELIEF_ITEMS.find(i => i.id === item.name);
                return (
                  <div key={item.name} className="flex items-center gap-3 p-3 bg-blue-50 rounded-xl">
                    <span className="text-xl">{meta?.emoji}</span>
                    <span className="text-sm font-medium flex-1 text-gray-800">{meta?.label}</span>
                    <input
                      type="number"
                      min={1}
                      value={item.quantity}
                      onChange={e => updateItem(item.name, 'quantity', e.target.value)}
                      className="w-20 input-field text-center py-1.5 text-sm"
                    />
                    <select
                      value={item.unit}
                      onChange={e => updateItem(item.name, 'unit', e.target.value)}
                      className="select-field w-28 py-1.5 text-sm"
                    >
                      {UNITS.map(u => <option key={u} value={u}>{u}</option>)}
                    </select>
                    <button type="button" onClick={() => toggleItem(item.name)}
                      className="text-gray-400 hover:text-red-500 text-lg leading-none">✕</button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Location & Notes */}
        <div className="card">
          <h3 className="font-semibold text-gray-900 mb-4">📍 Distribution Details</h3>
          <div className="space-y-4">
            <div>
              <label className="label">Distribution Area *</label>
              <select className="select-field" value={area}
                onChange={e => setArea(e.target.value)}>
                <option value="">Select Area</option>
                {AREAS.map(a => <option key={a} value={a}>{a}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Volunteer Notes</label>
              <textarea className="input-field" rows={2}
                placeholder="Any observations or special notes..."
                value={notes} onChange={e => setNotes(e.target.value)} />
            </div>
          </div>
        </div>

        <div className="alert alert-info">
          <span>⛓️</span>
          <div className="text-xs">
            Submitting will create an <strong>immutable blockchain record</strong> of this distribution.
            The 24-hour fraud prevention cooldown will activate immediately.
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting || selectedItems.length === 0 || !beneficiary?.canReceiveAid}
          className="btn-primary w-full justify-center py-3 text-base"
        >
          {submitting ? (
            <><div className="spinner" />Recording on Blockchain...</>
          ) : (
            '⛓️ Confirm Distribution & Record on Blockchain'
          )}
        </button>
      </form>
    </div>
  );
};

export default DistributeAid;
