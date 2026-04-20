/**
 * Database Seed Script
 * Populates the database with realistic sample data for testing
 * Run: node seed.js
 */

const mongoose = require('mongoose');
const bcrypt   = require('bcryptjs');
const QRCode   = require('qrcode');
const { v4: uuidv4 } = require('uuid');
require('dotenv').config();

const User         = require('./models/User');
const Beneficiary  = require('./models/Beneficiary');
const Distribution = require('./models/Distribution');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/disaster_relief';

// ─── Sample Data ──────────────────────────────────────────────────────────────

const AREAS = [
  'North Zone', 'South Zone', 'East Zone', 'West Zone', 'Central Zone',
  'Riverside Area', 'Coastal Belt', 'Urban Core', 'Rural Outskirts', 'Hilltop Area'
];

const CITIES = ['Kochi', 'Thiruvananthapuram', 'Kozhikode', 'Thrissur', 'Kannur'];

const NAMES = [
  'Rajan Pillai', 'Meera Nair', 'Suresh Kumar', 'Lakshmi Devi', 'Arun Menon',
  'Priya Krishnan', 'Biju Thomas', 'Asha Varma', 'Rajesh Mohan', 'Sunitha Gopalan',
  'Vineeth Chandran', 'Rekha Suresh', 'Manoj Nambiar', 'Geetha Rajan', 'Santhosh Patel',
  'Deepa Anand', 'Krishnan Achari', 'Usha Kumari', 'Jayaraj Pillai', 'Anitha Sukumar',
  'Prakashan Nair', 'Sindhu Menon', 'Ravi Varma', 'Bindu Krishnamurthy', 'Shaji Philip',
  'Sona Thomas', 'Unnikrishnan PK', 'Divya Mohan', 'Sreejith Nair', 'Radha Panicker'
];

const ITEMS_CATALOG = [
  { name: 'food',        quantity: 5,  unit: 'packets' },
  { name: 'water',       quantity: 20, unit: 'liters'  },
  { name: 'medicine',    quantity: 30, unit: 'tablets' },
  { name: 'clothing',    quantity: 4,  unit: 'pieces'  },
  { name: 'shelter_kit', quantity: 1,  unit: 'kits'    },
  { name: 'hygiene_kit', quantity: 2,  unit: 'kits'    },
];

const DISASTER_TYPES = ['flood', 'cyclone', 'flood', 'flood', 'earthquake', 'other'];

const GPS_BASE = { lat: 10.8505, lng: 76.2711 }; // Kerala centroid

// ─── Helpers ──────────────────────────────────────────────────────────────────

const randomFrom  = (arr) => arr[Math.floor(Math.random() * arr.length)];
const randomInt   = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const simulateHash = (seed) => {
  const chars = '0123456789abcdef';
  let hash = '0x';
  for (let i = 0; i < 64; i++) {
    hash += chars[(seed.charCodeAt(i % seed.length) * (i + 7) * 31337) % 16];
  }
  return hash;
};

// ─── Main Seed ────────────────────────────────────────────────────────────────

async function seed() {
  console.log('🌱 Connecting to MongoDB...');
  await mongoose.connect(MONGODB_URI);
  console.log('✅ Connected\n');

  // Clear existing data
  console.log('🗑️  Clearing existing data...');
  await Promise.all([
    User.deleteMany({}),
    Beneficiary.deleteMany({}),
    Distribution.deleteMany({})
  ]);

  // ── 1. Create Users ──────────────────────────────────────────────────────────
  console.log('👤 Creating users...');

  const users = await User.create([
    {
      name: 'Admin Officer',
      email: 'admin@relief.org',
      password: await bcrypt.hash('admin123', 12),
      role: 'admin',
      phone: '+91 9876543210',
      assignedArea: 'All Zones'
    },
    {
      name: 'Ravi Volunteer',
      email: 'volunteer@relief.org',
      password: await bcrypt.hash('vol123', 12),
      role: 'volunteer',
      phone: '+91 9876543211',
      assignedArea: 'North Zone'
    },
    {
      name: 'Kavitha Field Officer',
      email: 'kavitha@relief.org',
      password: await bcrypt.hash('kav123', 12),
      role: 'volunteer',
      phone: '+91 9876543212',
      assignedArea: 'South Zone'
    },
    {
      name: 'Anand Coordinator',
      email: 'anand@relief.org',
      password: await bcrypt.hash('anand123', 12),
      role: 'volunteer',
      phone: '+91 9876543213',
      assignedArea: 'East Zone'
    }
  ]);

  console.log(`   ✅ Created ${users.length} users`);

  // ── 2. Create Beneficiaries ───────────────────────────────────────────────────
  console.log('\n👥 Creating beneficiaries...');

  const beneficiaryDocs = [];
  for (let i = 0; i < 30; i++) {
    const uniqueId  = uuidv4();
    const name      = NAMES[i] || `Beneficiary ${i + 1}`;
    const area      = randomFrom(AREAS);
    const city      = randomFrom(CITIES);
    const disaster  = DISASTER_TYPES[i % DISASTER_TYPES.length];
    const familySize = randomInt(1, 8);

    const qrData = JSON.stringify({
      id: uniqueId,
      name,
      verifyUrl: `http://localhost:3000/scan/${uniqueId}`
    });

    const qrCode = await QRCode.toDataURL(qrData, {
      errorCorrectionLevel: 'H',
      type: 'image/png',
      quality: 0.9,
      margin: 1,
      color: { dark: '#1a1a2e', light: '#FFFFFF' },
      width: 250
    });

    beneficiaryDocs.push({
      uniqueId,
      name,
      familySize,
      location: {
        address:     `${randomInt(1, 999)} ${randomFrom(['Main St', 'Gandhi Road', 'Temple Lane', 'Market Rd'])}`,
        area,
        city,
        coordinates: {
          lat: GPS_BASE.lat + (Math.random() - 0.5) * 2,
          lng: GPS_BASE.lng + (Math.random() - 0.5) * 2
        }
      },
      phone:         `+91 ${randomInt(7000000000, 9999999999)}`,
      disasterType:  disaster,
      specialNeeds:  i % 7 === 0 ? 'Insulin-dependent diabetic patient' :
                     i % 9 === 0 ? 'Elderly couple, mobility impaired' :
                     i % 11 === 0 ? 'Infant under 6 months' : '',
      qrCode,
      blockchainTxHash: simulateHash(`reg_${uniqueId}`),
      dataHash:         simulateHash(`data_${uniqueId}`),
      registeredBy:     users[randomInt(0, users.length - 1)]._id,
      isActive:         true
    });
  }

  const beneficiaries = await Beneficiary.insertMany(beneficiaryDocs);
  console.log(`   ✅ Created ${beneficiaries.length} beneficiaries`);

  // ── 3. Create Distributions ────────────────────────────────────────────────────
  console.log('\n📦 Creating distributions...');

  const distributions = [];
  const daysAgo = (n) => new Date(Date.now() - n * 24 * 60 * 60 * 1000);

  // Create distributions for first 20 beneficiaries
  for (let i = 0; i < 20; i++) {
    const ben        = beneficiaries[i];
    const volunteer  = users[randomInt(1, users.length - 1)];
    const numItems   = randomInt(1, 3);
    const items      = [];

    // Pick random items
    const shuffled = [...ITEMS_CATALOG].sort(() => Math.random() - 0.5);
    for (let j = 0; j < numItems; j++) {
      const template = shuffled[j];
      items.push({
        name:     template.name,
        quantity: randomInt(1, template.quantity),
        unit:     template.unit
      });
    }

    const txnId = `TXN-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
    const createdAt = daysAgo(randomInt(0, 14));

    const dist = {
      beneficiary:         ben._id,
      beneficiaryUniqueId: ben.uniqueId,
      distributedBy:       volunteer._id,
      items,
      location: {
        area: ben.location.area,
        coordinates: ben.location.coordinates
      },
      transactionId:        txnId,
      blockchainTxHash:     simulateHash(`dist_${txnId}`),
      blockchainBlockNumber: randomInt(5000000, 6000000),
      status:              i === 18 ? 'flagged' : 'completed',
      flagReason:          i === 18 ? 'Volunteer reported possible identity mismatch' : undefined,
      isDuplicate:         i === 18,
      createdAt,
      updatedAt: createdAt
    };

    distributions.push(dist);
  }

  // Create some duplicate attempts (blocked by system - only recorded as flagged)
  for (let i = 0; i < 3; i++) {
    const ben = beneficiaries[i];
    const txnId = `TXN-DUP-${Date.now()}-${i}`;
    distributions.push({
      beneficiary:         ben._id,
      beneficiaryUniqueId: ben.uniqueId,
      distributedBy:       users[1]._id,
      items: [{ name: 'food', quantity: 3, unit: 'packets' }],
      location: { area: ben.location.area },
      transactionId:   txnId,
      blockchainTxHash: simulateHash(`dup_${txnId}`),
      status:          'flagged',
      isDuplicate:     true,
      flagReason:      'Duplicate distribution attempt within 24-hour cooldown window',
      createdAt:       daysAgo(randomInt(0, 3)),
      updatedAt:       daysAgo(0)
    });
  }

  const createdDists = await Distribution.insertMany(distributions);
  console.log(`   ✅ Created ${createdDists.length} distributions`);

  // Update beneficiary distribution history references
  for (const dist of createdDists) {
    await Beneficiary.findByIdAndUpdate(dist.beneficiary, {
      $push: { distributionHistory: dist._id }
    });
  }

  // ── Summary ────────────────────────────────────────────────────────────────────
  console.log('\n═══════════════════════════════════════════════════════════');
  console.log('✅ DATABASE SEEDED SUCCESSFULLY\n');
  console.log('👤 LOGIN CREDENTIALS:');
  console.log('   Admin:     admin@relief.org     / admin123');
  console.log('   Volunteer: volunteer@relief.org / vol123');
  console.log('   Volunteer: kavitha@relief.org   / kav123');
  console.log('\n📊 SAMPLE DATA CREATED:');
  console.log(`   Users:           ${users.length}`);
  console.log(`   Beneficiaries:   ${beneficiaries.length}`);
  console.log(`   Distributions:   ${createdDists.length} (including ${3} flagged duplicates)`);
  console.log('\n🔗 All blockchain hashes are simulated (connect Ganache for real hashes)');
  console.log('═══════════════════════════════════════════════════════════\n');

  await mongoose.disconnect();
  process.exit(0);
}

seed().catch(err => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});
