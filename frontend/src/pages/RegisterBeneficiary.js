import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import api from '../utils/api';
import { downloadQRCode } from '../utils/helpers';

const AREAS = ['North Zone', 'South Zone', 'East Zone', 'West Zone', 'Central Zone',
  'Riverside Area', 'Hilltop Area', 'Coastal Belt', 'Urban Core', 'Rural Outskirts'];

const RegisterBeneficiary = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '', familySize: 1, phone: '',
    location: { address: '', area: '', city: '' },
    specialNeeds: '', disasterType: 'flood'
  });
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null); // Holds registered beneficiary with QR

  const set = (key, val) => setForm(f => ({ ...f, [key]: val }));
  const setLoc = (key, val) => setForm(f => ({ ...f, location: { ...f.location, [key]: val } }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.location.address || !form.location.area || !form.location.city) {
      toast.error('Please fill all required fields');
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.post('/beneficiaries', form);
      if (data.success) {
        setResult(data.data);
        toast.success('Beneficiary registered & QR code generated!');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterAnother = () => {
    setResult(null);
    setForm({
      name: '', familySize: 1, phone: '',
      location: { address: '', area: '', city: '' },
      specialNeeds: '', disasterType: 'flood'
    });
  };

  // ===== SUCCESS VIEW: Show QR code =====
  if (result) {
    return (
      <div className="max-w-2xl mx-auto animate-slide-up">
        <div className="card border-green-200 bg-green-50">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center text-2xl">✅</div>
            <div>
              <h2 className="text-xl font-bold text-gray-900">Beneficiary Registered!</h2>
              <p className="text-sm text-gray-500">QR code generated and blockchain record created</p>
            </div>
          </div>

          {/* QR Code Display */}
          <div className="qr-container bg-white mb-6">
            <img src={result.qrCode} alt="QR Code" className="w-52 h-52 rounded-xl" />
            <div className="text-center">
              <p className="font-bold text-gray-900 text-lg">{result.name}</p>
              <p className="text-sm text-gray-500">Family of {result.familySize} · {result.location.area}</p>
              <p className="text-xs font-mono text-gray-400 mt-1">{result.uniqueId}</p>
            </div>
            <div className="flex gap-2">
              <button onClick={() => downloadQRCode(result.qrCode, `QR_${result.name}`)}
                className="btn-primary">
                ⬇️ Download QR Code
              </button>
              <button onClick={() => window.print()} className="btn-secondary">
                🖨️ Print
              </button>
            </div>
          </div>

          {/* Blockchain Info */}
          <div className="bg-gray-900 rounded-xl p-4 mb-4">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-green-400 text-sm font-semibold">⛓️ BLOCKCHAIN RECORD</span>
              {result.blockchain?.simulated && (
                <span className="badge badge-yellow text-xs">Simulated</span>
              )}
            </div>
            <div className="space-y-1.5">
              <div>
                <span className="text-gray-400 text-xs">TX Hash:</span>
                <p className="font-mono text-xs text-green-400 break-all mt-0.5">{result.blockchainTxHash}</p>
              </div>
              <div>
                <span className="text-gray-400 text-xs">Data Hash:</span>
                <p className="font-mono text-xs text-blue-400 break-all mt-0.5">{result.dataHash}</p>
              </div>
            </div>
          </div>

          {/* Beneficiary details */}
          <div className="grid grid-cols-2 gap-3 text-sm mb-6">
            {[
              ['📍 Address', result.location.address],
              ['🏙️ City', result.location.city],
              ['🗺️ Area', result.location.area],
              ['👨‍👩‍👧‍👦 Family Size', result.familySize],
              ['📞 Phone', result.phone || '—'],
              ['⚠️ Disaster Type', result.disasterType],
            ].map(([label, val]) => (
              <div key={label} className="bg-white rounded-xl p-3 border border-gray-100">
                <p className="text-gray-400 text-xs">{label}</p>
                <p className="font-medium text-gray-800 mt-0.5">{val}</p>
              </div>
            ))}
          </div>

          <div className="flex gap-3">
            <button onClick={handleRegisterAnother} className="btn-primary flex-1 justify-center">
              ➕ Register Another
            </button>
            <button onClick={() => navigate('/beneficiaries')} className="btn-secondary flex-1 justify-center">
              👥 View All Beneficiaries
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ===== REGISTRATION FORM =====
  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Register Beneficiary</h1>
        <p className="text-gray-500 text-sm mt-1">
          Each beneficiary gets a unique QR code linked to a blockchain record
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Personal Info */}
        <div className="card">
          <h3 className="font-semibold text-gray-900 mb-4">👤 Personal Information</h3>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2 sm:col-span-1">
                <label className="label">Full Name *</label>
                <input className="input-field" placeholder="Household head name"
                  value={form.name} onChange={e => set('name', e.target.value)} />
              </div>
              <div>
                <label className="label">Family Size *</label>
                <input type="number" className="input-field" min={1} max={50}
                  value={form.familySize} onChange={e => set('familySize', parseInt(e.target.value) || 1)} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Phone Number</label>
                <input className="input-field" placeholder="+91 9876543210"
                  value={form.phone} onChange={e => set('phone', e.target.value)} />
              </div>
              <div>
                <label className="label">Disaster Type</label>
                <select className="select-field" value={form.disasterType}
                  onChange={e => set('disasterType', e.target.value)}>
                  {['flood','earthquake','cyclone','drought','fire','other'].map(t => (
                    <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="label">Special Needs</label>
              <input className="input-field" placeholder="Medical conditions, disabilities, infants, etc."
                value={form.specialNeeds} onChange={e => set('specialNeeds', e.target.value)} />
            </div>
          </div>
        </div>

        {/* Location */}
        <div className="card">
          <h3 className="font-semibold text-gray-900 mb-4">📍 Location Details</h3>
          <div className="space-y-4">
            <div>
              <label className="label">Full Address *</label>
              <input className="input-field" placeholder="Door no, Street, Locality"
                value={form.location.address} onChange={e => setLoc('address', e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Area / Zone *</label>
                <select className="select-field" value={form.location.area}
                  onChange={e => setLoc('area', e.target.value)}>
                  <option value="">Select Area</option>
                  {AREAS.map(a => <option key={a} value={a}>{a}</option>)}
                </select>
              </div>
              <div>
                <label className="label">City *</label>
                <input className="input-field" placeholder="e.g., Kochi"
                  value={form.location.city} onChange={e => setLoc('city', e.target.value)} />
              </div>
            </div>
          </div>
        </div>

        {/* Info banner */}
        <div className="alert alert-info">
          <span>⛓️</span>
          <div className="text-xs">
            <strong>Blockchain Registration:</strong> Upon submission, a cryptographic hash of this data will be stored on Ethereum. The QR code links to this immutable record, ensuring fraud prevention.
          </div>
        </div>

        <div className="flex gap-3">
          <button type="submit" disabled={loading} className="btn-primary flex-1 justify-center py-3">
            {loading ? <><div className="spinner" />Registering...</> : '🆔 Register & Generate QR Code'}
          </button>
          <button type="button" onClick={() => navigate(-1)} className="btn-secondary px-6">
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
};

export default RegisterBeneficiary;
