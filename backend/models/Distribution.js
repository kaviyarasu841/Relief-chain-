/**
 * Distribution Model
 * Records each relief distribution event
 */

const mongoose = require('mongoose');

const distributionItemSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    enum: ['food', 'water', 'medicine', 'clothing', 'shelter_kit', 'hygiene_kit', 'other']
  },
  quantity: {
    type: Number,
    required: true,
    min: [1, 'Quantity must be at least 1']
  },
  unit: {
    type: String,
    required: true,
    enum: ['kg', 'liters', 'packets', 'pieces', 'kits', 'tablets', 'boxes']
  }
}, { _id: false });

const distributionSchema = new mongoose.Schema({
  // Reference to the beneficiary
  beneficiary: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Beneficiary',
    required: true,
    index: true
  },
  // Copy of beneficiary's uniqueId for faster lookups
  beneficiaryUniqueId: {
    type: String,
    required: true,
    index: true
  },
  // Volunteer who performed the distribution
  distributedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  // Items distributed
  items: {
    type: [distributionItemSchema],
    required: true,
    validate: [(v) => v.length > 0, 'At least one item must be distributed']
  },
  // Distribution location (can differ from registration)
  location: {
    area: { type: String, required: true },
    coordinates: {
      lat: { type: Number },
      lng: { type: Number }
    }
  },
  // Blockchain data
  blockchainTxHash: {
    type: String,
    default: null
  },
  blockchainBlockNumber: {
    type: Number,
    default: null
  },
  // Transaction hash stored on-chain
  transactionId: {
    type: String,
    unique: true,
    default: () => `TXN-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`
  },
  // Status
  status: {
    type: String,
    enum: ['pending', 'completed', 'flagged', 'rejected'],
    default: 'completed'
  },
  // Fraud detection
  isDuplicate: {
    type: Boolean,
    default: false
  },
  flagReason: {
    type: String
  },
  // Notes from volunteer
  notes: {
    type: String,
    trim: true,
    maxlength: 500
  }
}, {
  timestamps: true
});

// Compound index for duplicate detection
distributionSchema.index({ beneficiary: 1, createdAt: -1 });

module.exports = mongoose.model('Distribution', distributionSchema);
