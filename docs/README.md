# ⛑️ ReliefChain — Blockchain-Enabled QR Disaster Relief System

A **production-ready** full-stack web application that ensures **transparent, fraud-proof distribution** of
relief materials during disasters using QR codes and Ethereum blockchain logging.

---

## 🚀 Quick Start (5 minutes)

### Prerequisites
| Tool | Version | Download |
|------|---------|---------|
| Node.js | ≥ 18.x | https://nodejs.org |
| MongoDB | ≥ 6.x | https://www.mongodb.com/try/download/community |
| Ganache | Latest | https://trufflesuite.com/ganache/ (optional) |

---

## 📁 Project Structure

```
disaster-relief/
├── backend/                  ← Node.js + Express API
│   ├── models/
│   │   ├── User.js           ← User schema (admin/volunteer/beneficiary)
│   │   ├── Beneficiary.js    ← Beneficiary + QR schema
│   │   └── Distribution.js   ← Aid distribution record schema
│   ├── routes/
│   │   ├── auth.js           ← Login, register, JWT
│   │   ├── beneficiaries.js  ← CRUD + QR generation
│   │   ├── distributions.js  ← Distribution + fraud check
│   │   ├── dashboard.js      ← Analytics & stats
│   │   └── reliefItems.js    ← Item catalog
│   ├── middleware/
│   │   └── auth.js           ← JWT protect + RBAC authorize
│   ├── blockchain/
│   │   └── service.js        ← Ethers.js smart contract bridge
│   ├── server.js             ← Express app entry point
│   ├── seed.js               ← Database seeder
│   └── .env.example          ← Environment variables template
│
├── frontend/                 ← React.js + Tailwind CSS
│   └── src/
│       ├── pages/
│       │   ├── Login.js
│       │   ├── Register.js
│       │   ├── Dashboard.js         ← Charts, stats, quick actions
│       │   ├── Beneficiaries.js     ← List with search/filter
│       │   ├── RegisterBeneficiary.js ← Registration + QR generation
│       │   ├── BeneficiaryDetail.js ← Profile, QR, distribution history
│       │   ├── ScanQR.js            ← Camera + manual scan
│       │   ├── DistributeAid.js     ← Item selection + blockchain submit
│       │   ├── Distributions.js     ← All distributions, fraud flags
│       │   └── PublicDashboard.js   ← Public transparency view (no auth)
│       ├── components/
│       │   └── Layout.js            ← Sidebar navigation
│       ├── context/
│       │   └── AuthContext.js       ← Global auth state
│       └── utils/
│           ├── api.js               ← Axios instance + interceptors
│           └── helpers.js           ← Formatters, constants
│
├── blockchain/               ← Solidity + Hardhat
│   ├── contracts/
│   │   └── DisasterRelief.sol  ← Main smart contract
│   ├── scripts/
│   │   └── deploy.js           ← Deployment script
│   └── hardhat.config.js
│
└── docs/
    ├── README.md
    └── ReliefChain_API.postman_collection.json
```

---

## 🛠️ Setup Instructions

### Step 1 — Clone & Install

```bash
# Clone the project
git clone <your-repo> disaster-relief
cd disaster-relief

# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install

# Install blockchain dependencies
cd ../blockchain
npm install
```

---

### Step 2 — Configure Environment

```bash
cd backend
cp .env.example .env
```

Edit `backend/.env`:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/disaster_relief
JWT_SECRET=your_super_secret_key_change_in_production
JWT_EXPIRES_IN=7d

# Leave these as-is until you deploy the contract (Step 4)
BLOCKCHAIN_RPC_URL=http://127.0.0.1:7545
CONTRACT_ADDRESS=YOUR_DEPLOYED_CONTRACT_ADDRESS_HERE
PRIVATE_KEY=YOUR_GANACHE_PRIVATE_KEY_HERE

QR_CODE_BASE_URL=http://localhost:3000/scan
FRONTEND_URL=http://localhost:3000
```

---

### Step 3 — Start MongoDB & Seed Database

```bash
# Start MongoDB (if not running as a service)
mongod --dbpath /data/db

# In backend directory: seed sample data
cd backend
node seed.js
```

Expected output:
```
✅ DATABASE SEEDED SUCCESSFULLY

👤 LOGIN CREDENTIALS:
   Admin:     admin@relief.org     / admin123
   Volunteer: volunteer@relief.org / vol123
   Volunteer: kavitha@relief.org   / kav123

📊 SAMPLE DATA CREATED:
   Users:          4
   Beneficiaries:  30
   Distributions:  23 (including 3 flagged duplicates)
```

---

### Step 4 — Blockchain Setup (Optional but Recommended)

#### Option A: Ganache (GUI — Easiest)
1. Download and install [Ganache](https://trufflesuite.com/ganache/)
2. Create a new workspace → Quickstart Ethereum
3. Note the RPC Server URL (default: `http://127.0.0.1:7545`)
4. Copy the first account's **private key** (click the key icon)

#### Option B: Hardhat Local Network
```bash
cd blockchain
npx hardhat node
# This starts a local blockchain at http://127.0.0.1:8545
```

#### Deploy the Smart Contract
```bash
cd blockchain

# For Ganache:
npx hardhat run scripts/deploy.js --network ganache

# For Hardhat node:
npx hardhat run scripts/deploy.js --network hardhat
```

Copy the contract address from output and update `.env`:
```env
CONTRACT_ADDRESS=0xYourDeployedContractAddress
PRIVATE_KEY=YourGanacheAccountPrivateKey
```

> **Without blockchain:** The system runs in **simulation mode** — all features work, but blockchain TX hashes are generated deterministically rather than recorded on-chain. This is clearly indicated in the UI.

---

### Step 5 — Start the Application

```bash
# Terminal 1: Backend
cd backend
npm run dev
# Server running on http://localhost:5000

# Terminal 2: Frontend
cd frontend
npm start
# React app running on http://localhost:3000
```

---

## 🌐 Application URLs

| URL | Description | Auth Required |
|-----|-------------|---------------|
| `http://localhost:3000/login` | Staff login | No |
| `http://localhost:3000/dashboard` | Operations dashboard | Yes |
| `http://localhost:3000/beneficiaries` | Beneficiary registry | Yes |
| `http://localhost:3000/beneficiaries/new` | Register beneficiary | Admin/Volunteer |
| `http://localhost:3000/scan` | QR code scanner | Admin/Volunteer |
| `http://localhost:3000/distributions` | Distribution records | Yes |
| `http://localhost:3000/public` | Public transparency dashboard | **No** |
| `http://localhost:3000/scan/:uniqueId` | Beneficiary public profile | **No** |

---

## 🧪 API Testing with Postman

1. Open Postman → Import → Upload `docs/ReliefChain_API.postman_collection.json`
2. Collection variables are pre-configured (`baseUrl`, `token`)
3. **Run in this order:**
   - `Auth → Login (Admin)` — auto-saves token
   - `Beneficiaries → Register Beneficiary` — auto-saves beneficiary ID
   - `Distributions → Record Distribution` — records aid event
   - `Distributions → Record Distribution (Duplicate Test)` — verifies fraud prevention (expect 409)
   - `Dashboard → Public Stats` — no auth needed

### Key API Endpoints

```http
POST   /api/auth/login                          ← Authenticate
GET    /api/auth/me                             ← Current user
POST   /api/beneficiaries                       ← Register + generate QR
GET    /api/beneficiaries?search=&area=         ← List beneficiaries
GET    /api/beneficiaries/scan/:uniqueId        ← QR scan lookup (public)
POST   /api/distributions                       ← Record distribution
GET    /api/distributions?status=flagged        ← List distributions
GET    /api/distributions/beneficiary/:uid      ← History for one person
GET    /api/dashboard/public                    ← Public transparency data
GET    /api/dashboard/stats                     ← Admin analytics
GET    /api/dashboard/timeline?days=7           ← Activity timeline
GET    /api/dashboard/area-wise                 ← Geographic breakdown
```

### Fraud Prevention Test
```bash
# First distribution - succeeds (201)
POST /api/distributions { beneficiaryUniqueId: "same-id", ... }

# Second distribution within 24h - BLOCKED (409)
POST /api/distributions { beneficiaryUniqueId: "same-id", ... }
# Response: { isDuplicate: true, nextEligibleTime: "...", message: "Already received aid" }
```

---

## 🏗️ Architecture Overview

```
┌─────────────────────────────────────────────────────┐
│                    React Frontend                    │
│   Dashboard │ Scanner │ Beneficiaries │ Public View  │
└──────────────────────┬──────────────────────────────┘
                       │ HTTPS (axios)
┌──────────────────────▼──────────────────────────────┐
│                  Express.js API                      │
│     JWT Auth │ RBAC │ Validation │ Error Handling    │
└──────┬──────────────────────┬───────────────────────┘
       │                      │
┌──────▼──────┐    ┌──────────▼─────────────────────┐
│  MongoDB    │    │    Blockchain Service           │
│             │    │    (ethers.js)                  │
│ Users       │    │                                 │
│ Beneficiary │    │  ┌─────────────────────────┐   │
│ Distribution│    │  │   Ethereum / Ganache     │   │
│             │    │  │   DisasterRelief.sol     │   │
└─────────────┘    │  │   - registerBeneficiary  │   │
                   │  │   - recordDistribution   │   │
                   │  │   - verifyDistribution   │   │
                   │  └─────────────────────────┘   │
                   └────────────────────────────────┘
```

### Data Flow: QR Scan → Distribution

```
1. Volunteer opens Scan page
2. Camera scans QR code → extracts uniqueId
3. GET /api/beneficiaries/scan/:uniqueId
   → Checks MongoDB for beneficiary
   → Checks 24-hour cooldown (fraud prevention)
   → Returns eligibility status
4. Volunteer selects items to distribute
5. POST /api/distributions
   → Validates items
   → Double-checks cooldown (server-side)
   → blockchainService.recordDistribution()
     → Calls smart contract recordDistribution()
     → Returns immutable TX hash
   → Saves to MongoDB with TX hash
   → Updates beneficiary distribution history
6. Success screen shows TX hash + blockchain block number
```

---

## 🔐 Security Features

| Feature | Implementation |
|---------|---------------|
| **JWT Authentication** | 7-day tokens, auto-refresh on request |
| **Role-Based Access** | Admin > Volunteer > Beneficiary tiers |
| **Fraud Prevention** | 24-hour cooldown per beneficiary (server-enforced) |
| **Input Validation** | express-validator on all POST endpoints |
| **Password Hashing** | bcrypt with salt rounds = 12 |
| **Blockchain Immutability** | Every distribution hashed to Ethereum |
| **Data Integrity** | keccak256 hash of beneficiary data stored on-chain |
| **CORS Protection** | Whitelist-only frontend origin |
| **QR Verification** | Server-side scan validation, not client-side |

---

## 📱 User Roles & Permissions

### Admin
- All volunteer permissions
- View all distributions (all volunteers)
- Flag/unflag distributions
- View fraud alerts
- Manage users

### Volunteer
- Register beneficiaries
- Scan QR codes
- Record distributions (own records visible)
- View beneficiary details

### Public (No Login)
- Transparency dashboard
- Area-wise distribution stats
- Total aid distributed
- Blockchain TX verification

---

## 🌍 Deployment Guide

### Backend → Render.com
1. Create new Web Service at render.com
2. Connect GitHub repo, set root directory to `backend/`
3. Build command: `npm install`
4. Start command: `npm start`
5. Add environment variables (copy from `.env`)
6. Use MongoDB Atlas for production database

### Frontend → Vercel
1. `cd frontend && npm run build`
2. Connect to Vercel, set root to `frontend/`
3. Set environment variable: `REACT_APP_API_URL=https://your-backend.onrender.com/api`
4. Deploy

### Blockchain → Sepolia Testnet
```bash
cd blockchain

# Install dependencies
npm install

# Add to hardhat.config.js:
sepolia: {
  url: `https://sepolia.infura.io/v3/${INFURA_KEY}`,
  accounts: [PRIVATE_KEY]
}

# Deploy
npx hardhat run scripts/deploy.js --network sepolia
```

---

## 🧪 Smart Contract Functions

```solidity
// Register a new beneficiary with data hash
registerBeneficiary(string beneficiaryId, bytes32 dataHash) → bool

// Record an aid distribution event
recordDistribution(string beneficiaryId, string txnId, string items, uint timestamp) → bool

// Check if beneficiary is registered and get hash
getBeneficiaryRecord(string beneficiaryId) → (bytes32, uint256, bool, uint256)

// Get distribution count (used for fraud analysis)
getDistributionCount(string beneficiaryId) → uint256

// Verify a distribution transaction exists on-chain
verifyDistribution(string transactionId) → (bool, string, uint256, address)

// Verify data hasn't been tampered with
verifyDataIntegrity(string beneficiaryId, bytes32 claimedHash) → bool
```

---

## 📊 UI Screenshots Description

### Login Page
- Dark blue gradient background
- ReliefChain logo with shield emoji
- Demo account buttons (click to auto-fill credentials)
- Link to public transparency dashboard

### Operations Dashboard
- Stat cards: Total Beneficiaries, Distributions, People Reached, Fraud Alerts
- Line chart: Activity over last 7 days
- Bar chart: Distributions by geographic area
- Quick action grid

### Register Beneficiary
- Multi-section form: Personal Info + Location
- Submit → instantly shows generated QR code
- QR download button
- Dark blockchain confirmation panel showing TX hash + data hash

### Scan QR
- Toggle between camera scan and manual ID entry
- Real-time webcam QR scanning (html5-qrcode)
- Eligibility check with green ✅ / red ⛔ indicator
- Shows beneficiary profile + special needs alert
- Blockchain verification panel
- "Proceed to Distribute" button (disabled if in cooldown)

### Distribute Aid
- Beneficiary summary card
- Grid of item type buttons with emoji (tap to select)
- Quantity + unit inputs for selected items
- Submit → blockchain recording → success screen with TX hash

### Public Transparency Dashboard
- No login required
- Live key metrics
- Simulated GPS map with colored dots by disaster type
- Bar chart by area + Doughnut chart by item type
- Recent 5 distributions with blockchain hashes
- Blockchain explanation section

---

## ⚠️ Troubleshooting

**MongoDB won't connect:**
```bash
# Check if MongoDB is running
ps aux | grep mongod

# Start manually
sudo systemctl start mongod   # Linux
brew services start mongodb-community  # macOS
```

**Blockchain not connecting (runs in simulation mode):**
- This is expected without Ganache. All features work with simulated hashes.
- To enable real blockchain: Install Ganache, deploy contract, update `.env`

**QR Camera not working:**
- Requires HTTPS in production (localhost works in development)
- Check browser camera permissions
- Use Manual Entry as fallback

**CORS error in browser:**
- Ensure `FRONTEND_URL=http://localhost:3000` in `.env`
- Backend must be running before frontend requests

---

## 📄 License
MIT License — Built for disaster relief transparency. Free to use, modify, and deploy.
