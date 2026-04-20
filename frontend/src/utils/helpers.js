// Format a date to human-readable string
export const formatDate = (date) => {
  if (!date) return '—';
  return new Date(date).toLocaleString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: true
  });
};

export const formatDateShort = (date) => {
  if (!date) return '—';
  return new Date(date).toLocaleDateString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric'
  });
};

// Truncate blockchain hash for display
export const truncateHash = (hash, chars = 10) => {
  if (!hash) return '—';
  return `${hash.slice(0, chars)}...${hash.slice(-6)}`;
};

// Download QR code image from data URL
export const downloadQRCode = (dataUrl, filename) => {
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = `${filename || 'qrcode'}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

// Map item names to display labels and emojis
export const ITEM_META = {
  food:        { label: 'Food Packets',  emoji: '🍱', color: 'bg-orange-100 text-orange-800' },
  water:       { label: 'Drinking Water', emoji: '💧', color: 'bg-blue-100 text-blue-800' },
  medicine:    { label: 'Medicine',       emoji: '💊', color: 'bg-red-100 text-red-800' },
  clothing:    { label: 'Clothing',       emoji: '👕', color: 'bg-purple-100 text-purple-800' },
  shelter_kit: { label: 'Shelter Kit',   emoji: '⛺', color: 'bg-yellow-100 text-yellow-800' },
  hygiene_kit: { label: 'Hygiene Kit',   emoji: '🧴', color: 'bg-green-100 text-green-800' },
  other:       { label: 'Other',          emoji: '📦', color: 'bg-gray-100 text-gray-700' }
};

export const DISASTER_TYPES = {
  flood:      { label: 'Flood',      emoji: '🌊', color: 'bg-blue-100 text-blue-800' },
  earthquake: { label: 'Earthquake', emoji: '🏚️', color: 'bg-orange-100 text-orange-800' },
  cyclone:    { label: 'Cyclone',    emoji: '🌀', color: 'bg-purple-100 text-purple-800' },
  drought:    { label: 'Drought',    emoji: '☀️',  color: 'bg-yellow-100 text-yellow-800' },
  fire:       { label: 'Fire',       emoji: '🔥', color: 'bg-red-100 text-red-800' },
  other:      { label: 'Other',      emoji: '⚠️',  color: 'bg-gray-100 text-gray-700' }
};

// Generate mock GPS coordinates near a base point
export const mockGPS = (baseLat = 11.0168, baseLng = 76.9558) => ({
  lat: baseLat + (Math.random() - 0.5) * 0.1,
  lng: baseLng + (Math.random() - 0.5) * 0.1
});

// Validate UUID format
export const isValidUUID = (str) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str);

// Calculate time until next eligible distribution
export const timeUntilEligible = (nextTime) => {
  if (!nextTime) return null;
  const diff = new Date(nextTime) - Date.now();
  if (diff <= 0) return null;
  const hours = Math.floor(diff / 3600000);
  const minutes = Math.floor((diff % 3600000) / 60000);
  return `${hours}h ${minutes}m`;
};
