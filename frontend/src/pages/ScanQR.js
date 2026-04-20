import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { Html5QrcodeScanner, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import api from '../utils/api';
import { isValidUUID, timeUntilEligible, formatDate } from '../utils/helpers';

const ScanQR = () => {
  const navigate = useNavigate();
  const [mode, setMode] = useState('manual'); // 'camera' | 'manual'
  const [manualId, setManualId] = useState('');
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const scannerRef = useRef(null);
  const scannerInstanceRef = useRef(null);

  // Start camera scanner
  useEffect(() => {
    if (mode !== 'camera' || scanning) return;

    const scanner = new Html5QrcodeScanner('qr-reader', {
      fps: 10,
      qrbox: { width: 280, height: 280 },
      formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
      rememberLastUsedCamera: true,
      showTorchButtonIfSupported: true,
    }, false);

    scanner.render(
      async (decodedText) => {
        scanner.clear();
        scannerInstanceRef.current = null;
        await handleScanResult(decodedText);
      },
      (error) => { /* Ignore scan errors */ }
    );

    scannerInstanceRef.current = scanner;
    return () => {
      scanner.clear().catch(() => {});
    };
  }, [mode, scanning]);

  const handleScanResult = async (rawText) => {
    let uniqueId = rawText.trim();

    // Parse JSON QR data if applicable
    try {
      const parsed = JSON.parse(rawText);
      if (parsed.id) uniqueId = parsed.id;
    } catch {}

    // Remove URL prefix if user scanned the full URL
    if (uniqueId.includes('/scan/')) {
      uniqueId = uniqueId.split('/scan/').pop();
    }

    await lookupBeneficiary(uniqueId);
  };

  const lookupBeneficiary = async (uniqueId) => {
    if (!uniqueId) { toast.error('Please enter a valid ID'); return; }

    setLoading(true);
    try {
      const { data } = await api.get(`/beneficiaries/scan/${uniqueId}`);
      setScanResult(data.data);
      setScanning(true);

      if (!data.data.canReceiveAid) {
        toast.warning('⛔ This beneficiary is not eligible for aid right now (cooldown period active)');
      } else {
        toast.success('✅ Beneficiary found! Proceed with distribution.');
      }
    } catch (err) {
      if (err.response?.status === 404) {
        toast.error('❌ Beneficiary not found. Invalid or expired QR code.');
      } else {
        toast.error('Lookup failed. Check your connection.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleManualSubmit = (e) => {
    e.preventDefault();
    lookupBeneficiary(manualId.trim());
  };

  const handleDistribute = () => {
    navigate(`/distributions/new?id=${scanResult.uniqueId}`);
  };

  const resetScan = () => {
    setScanResult(null);
    setScanning(false);
    setManualId('');
    if (scannerInstanceRef.current) {
      scannerInstanceRef.current.clear().catch(() => {});
      scannerInstanceRef.current = null;
    }
  };

  return (
    <div className="max-w-xl mx-auto space-y-5 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Scan QR Code</h1>
        <p className="text-gray-500 text-sm mt-1">
          Scan a beneficiary QR code to verify eligibility and distribute aid
        </p>
      </div>

      {/* Scan result */}
      {scanResult ? (
        <div className="space-y-4">
          <div className={`card border-2 ${scanResult.canReceiveAid ? 'border-green-300 bg-green-50' : 'border-red-300 bg-red-50'}`}>
            <div className="flex items-center gap-3 mb-4">
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl
                ${scanResult.canReceiveAid ? 'bg-green-200' : 'bg-red-200'}`}>
                {scanResult.canReceiveAid ? '✅' : '⛔'}
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-900">{scanResult.name}</h2>
                <p className="text-sm text-gray-500 font-mono">{scanResult.uniqueId?.slice(0, 20)}...</p>
              </div>
            </div>

            {/* Aid eligibility */}
            {!scanResult.canReceiveAid ? (
              <div className="alert alert-danger mb-4">
                <span>⛔</span>
                <div>
                  <strong>Duplicate Distribution Blocked</strong>
                  <p className="text-xs mt-0.5">
                    Last received: {formatDate(scanResult.lastDistribution)}
                    <br />
                    {scanResult.nextEligibleTime && (
                      <>Next eligible in: <strong>{timeUntilEligible(scanResult.nextEligibleTime)}</strong></>
                    )}
                  </p>
                </div>
              </div>
            ) : (
              <div className="alert alert-success mb-4">
                <span>✅</span>
                <strong>Eligible for Aid Distribution</strong>
              </div>
            )}

            {/* Details */}
            <div className="grid grid-cols-2 gap-2 text-sm mb-4">
              {[
                ['👨‍👩‍👧 Family Size', scanResult.familySize + ' members'],
                ['📍 Area', scanResult.location?.area],
                ['🏙️ City', scanResult.location?.city],
                ['⚠️ Disaster', scanResult.disasterType],
              ].map(([label, val]) => (
                <div key={label} className="bg-white/70 rounded-lg p-2.5">
                  <div className="text-gray-500 text-xs">{label}</div>
                  <div className="font-medium text-gray-800 mt-0.5">{val}</div>
                </div>
              ))}
            </div>

            {scanResult.specialNeeds && (
              <div className="alert alert-warning mb-4">
                <span>⚠️</span>
                <div><strong>Special Needs:</strong> {scanResult.specialNeeds}</div>
              </div>
            )}

            {/* Blockchain verification */}
            {scanResult.blockchainTxHash && (
              <div className="bg-gray-900 rounded-xl p-3 mb-4">
                <div className="text-green-400 text-xs font-semibold mb-1">⛓️ BLOCKCHAIN VERIFIED</div>
                <div className="font-mono text-xs text-green-300 break-all">
                  {scanResult.blockchainTxHash}
                </div>
              </div>
            )}

            <div className="flex gap-3">
              <button
                onClick={handleDistribute}
                disabled={!scanResult.canReceiveAid}
                className="btn-primary flex-1 justify-center py-3 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                📦 Proceed to Distribute Aid
              </button>
              <button onClick={resetScan} className="btn-secondary px-4">
                ↺ Scan Again
              </button>
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Mode toggle */}
          <div className="card p-1.5">
            <div className="flex gap-1">
              {[
                { key: 'camera', label: '📷 Camera Scan', desc: 'Scan with webcam' },
                { key: 'manual', label: '⌨️ Manual Entry', desc: 'Type the ID' },
              ].map(m => (
                <button
                  key={m.key}
                  onClick={() => { setMode(m.key); resetScan(); }}
                  className={`flex-1 py-2.5 px-4 rounded-xl text-sm font-medium transition-all ${
                    mode === m.key ? 'bg-blue-600 text-white shadow-sm' : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {/* Camera scanner */}
          {mode === 'camera' && (
            <div className="card">
              <h3 className="font-semibold text-gray-900 mb-4">📷 Point camera at QR code</h3>
              <div id="qr-reader" className="rounded-xl overflow-hidden" />
              <p className="text-xs text-gray-400 mt-3 text-center">
                Ensure good lighting and hold steady for best results
              </p>
            </div>
          )}

          {/* Manual entry */}
          {mode === 'manual' && (
            <div className="card">
              <h3 className="font-semibold text-gray-900 mb-4">⌨️ Enter Beneficiary ID</h3>
              <form onSubmit={handleManualSubmit} className="space-y-4">
                <div>
                  <label className="label">Unique Beneficiary ID</label>
                  <input
                    className="input-field font-mono text-sm"
                    placeholder="e.g., 550e8400-e29b-41d4-a716-446655440000"
                    value={manualId}
                    onChange={e => setManualId(e.target.value)}
                    autoFocus
                  />
                  <p className="text-xs text-gray-400 mt-1">
                    Found on the printed QR card or in the beneficiary registry
                  </p>
                </div>
                <button type="submit" disabled={loading || !manualId.trim()}
                  className="btn-primary w-full justify-center py-3">
                  {loading ? <><div className="spinner" />Looking up...</> : '🔍 Verify Beneficiary'}
                </button>
              </form>

              {/* Simulation demo */}
              <div className="mt-5 pt-4 border-t border-gray-100">
                <p className="text-xs text-gray-400 font-medium mb-2">💡 DEMO: Simulate a scan</p>
                <p className="text-xs text-gray-400 mb-3">
                  Copy a uniqueId from the Beneficiaries list and paste above, or use the button below.
                </p>
                <button
                  onClick={() => {
                    toast.info('Get a uniqueId from the Beneficiaries page and paste it above');
                  }}
                  className="btn-secondary w-full justify-center text-sm"
                >
                  🎭 Simulate Scan (Use ID from Beneficiaries list)
                </button>
              </div>
            </div>
          )}

          {/* Instructions */}
          <div className="card bg-blue-50 border-blue-100">
            <h4 className="font-semibold text-blue-900 mb-2">📋 How to Use</h4>
            <ol className="text-sm text-blue-700 space-y-1.5 list-decimal list-inside">
              <li>Scan the beneficiary's QR card using camera, or enter ID manually</li>
              <li>System checks eligibility and 24-hour cooldown (fraud prevention)</li>
              <li>If eligible, proceed to select and record distributed items</li>
              <li>Distribution is logged to blockchain with immutable transaction hash</li>
            </ol>
          </div>
        </>
      )}
    </div>
  );
};

export default ScanQR;
