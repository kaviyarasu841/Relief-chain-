/**
 * Beneficiary Model
 * Represents a family/individual registered for disaster relief
 */

const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');

const beneficiarySchema = new mongoose.Schema({
  // Unique identifier used in QR codes
  uniqueId: {
    type: String,
    default: () => uuidv4(),
    unique: true,
    index: true
  },
  name: {
    type: String,
    required: [true, 'Beneficiary name is required'],
    trim: true
  },
  familySize: {
    type: Number,
    required: [true, 'Family size is required'],
    min: [1, 'Family size must be at least 1'],
    max: [50, 'Family size cannot exceed 50']
  },
  // Location details
  location: {
    address: { type: String, required: true, trim: true },
    area: { type: String, required: true, trim: true }, // district/zone
    city: { type: String, required: true, trim: true },
    // Simulated GPS coordinates
    coordinates: {
      lat: { type: Number, default: () => 11.0168 + (Math.random() - 0.5) * 0.2 },
      lng: { type: Number, default: () => 76.9558 + (Math.random() - 0.5) * 0.2 }
    }
  },
  phone: {
    type: String,
    trim: true
  },
  // QR code as base64 data URL
  qrCode: {
    type: String
  },
  // Blockchain record of registration
  blockchainTxHash: {
    type: String,
    default: null
  },
  // Data hash stored on blockchain
  dataHash: {
    type: String,
    default: null
  },
  // Track received distributions for fraud prevention
  distributionHistory: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Distribution'
  }],
  // Status
  isActive: {
    type: Boolean,
    default: true
  },
  // Who registered this beneficiary
  registeredBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  // Special needs
  specialNeeds: {
    type: String,
    trim: true
  },
  // Category (flood, earthquake, cyclone, etc.)
  disasterType: {
    type: String,
    enum: ['flood', 'earthquake', 'cyclone', 'drought', 'fire', 'other'],
    default: 'other'
  }
}, {
  timestamps: true
});

// Index for faster queries
beneficiarySchema.index({ 'location.area': 1 });
beneficiarySchema.index({ createdAt: -1 });

module.exports = mongoose.model('Beneficiary', beneficiarySchema);
