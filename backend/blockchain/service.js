/**
 * Blockchain Service
 * Handles interactions with the Ethereum smart contract via ethers.js
 * Falls back gracefully if blockchain is not available (development mode)
 */

const { ethers } = require('ethers');

// ABI for the DisasterRelief smart contract
const CONTRACT_ABI = [
  "function registerBeneficiary(string memory beneficiaryId, bytes32 dataHash) public returns (bool)",
  "function recordDistribution(string memory beneficiaryId, string memory transactionId, string memory items, uint256 timestamp) public returns (bool)",
  "function getBeneficiaryRecord(string memory beneficiaryId) public view returns (bytes32 dataHash, uint256 registrationTime, bool isRegistered)",
  "function getDistributionCount(string memory beneficiaryId) public view returns (uint256)",
  "function verifyDistribution(string memory transactionId) public view returns (bool exists, string memory beneficiaryId, uint256 timestamp)",
  "event BeneficiaryRegistered(string indexed beneficiaryId, bytes32 dataHash, uint256 timestamp)",
  "event DistributionRecorded(string indexed beneficiaryId, string transactionId, string items, uint256 timestamp)"
];

class BlockchainService {
  constructor() {
    this.provider = null;
    this.signer = null;
    this.contract = null;
    this.isAvailable = false;
    this.init();
  }

  async init() {
    try {
      const rpcUrl = process.env.BLOCKCHAIN_RPC_URL || 'http://127.0.0.1:7545';
      const contractAddress = process.env.CONTRACT_ADDRESS;
      const privateKey = process.env.PRIVATE_KEY;

      if (!contractAddress || contractAddress === 'YOUR_DEPLOYED_CONTRACT_ADDRESS_HERE') {
        console.warn('⚠️  Blockchain: No contract address configured. Running in simulation mode.');
        return;
      }

      this.provider = new ethers.providers.JsonRpcProvider(rpcUrl);
      
      if (privateKey && privateKey !== 'YOUR_GANACHE_PRIVATE_KEY_HERE') {
        this.signer = new ethers.Wallet(privateKey, this.provider);
      } else {
        // Use first account from provider (Ganache)
        this.signer = this.provider.getSigner(0);
      }

      this.contract = new ethers.Contract(contractAddress, CONTRACT_ABI, this.signer);
      
      // Test connection
      await this.provider.getBlockNumber();
      this.isAvailable = true;
      console.log('✅ Blockchain: Connected to', rpcUrl);
    } catch (err) {
      console.warn('⚠️  Blockchain: Not available -', err.message);
      console.warn('   Running in simulation mode. Distribution will be recorded in DB only.');
    }
  }

  /**
   * Register a beneficiary on the blockchain
   * @param {string} beneficiaryId - Unique ID
   * @param {object} data - Beneficiary data to hash
   * @returns {object} Transaction details or simulation
   */
  async registerBeneficiary(beneficiaryId, data) {
    // Create a hash of the beneficiary data for immutability proof
    const dataString = JSON.stringify({
      id: beneficiaryId,
      name: data.name,
      familySize: data.familySize,
      area: data.location?.area,
      timestamp: Date.now()
    });
    const dataHash = ethers.utils.keccak256(ethers.utils.toUtf8Bytes(dataString));

    if (!this.isAvailable) {
      // Simulation mode: generate a fake tx hash
      return {
        txHash: `0x${this.generateSimHash(beneficiaryId)}`,
        dataHash,
        blockNumber: Math.floor(Math.random() * 1000000) + 5000000,
        simulated: true
      };
    }

    try {
      const tx = await this.contract.registerBeneficiary(beneficiaryId, dataHash, {
        gasLimit: 200000
      });
      const receipt = await tx.wait();
      console.log(`✅ Blockchain: Beneficiary ${beneficiaryId} registered. Block: ${receipt.blockNumber}`);
      return {
        txHash: receipt.transactionHash,
        dataHash,
        blockNumber: receipt.blockNumber,
        simulated: false
      };
    } catch (err) {
      console.error('Blockchain registration error:', err.message);
      // Fallback to simulation on error
      return {
        txHash: `0x${this.generateSimHash(beneficiaryId)}`,
        dataHash,
        blockNumber: null,
        simulated: true,
        error: err.message
      };
    }
  }

  /**
   * Record a distribution on the blockchain
   * @param {object} distribution - Distribution details
   * @returns {object} Transaction details or simulation
   */
  async recordDistribution(distribution) {
    const itemsString = distribution.items
      .map(i => `${i.quantity}${i.unit} ${i.name}`)
      .join(', ');

    if (!this.isAvailable) {
      return {
        txHash: `0x${this.generateSimHash(distribution.transactionId)}`,
        blockNumber: Math.floor(Math.random() * 1000000) + 5000000,
        simulated: true
      };
    }

    try {
      const tx = await this.contract.recordDistribution(
        distribution.beneficiaryUniqueId,
        distribution.transactionId,
        itemsString,
        Math.floor(Date.now() / 1000),
        { gasLimit: 300000 }
      );
      const receipt = await tx.wait();
      console.log(`✅ Blockchain: Distribution ${distribution.transactionId} recorded. Block: ${receipt.blockNumber}`);
      return {
        txHash: receipt.transactionHash,
        blockNumber: receipt.blockNumber,
        simulated: false
      };
    } catch (err) {
      console.error('Blockchain distribution error:', err.message);
      return {
        txHash: `0x${this.generateSimHash(distribution.transactionId)}`,
        blockNumber: null,
        simulated: true,
        error: err.message
      };
    }
  }

  /**
   * Get distribution count for a beneficiary (fraud check)
   */
  async getDistributionCount(beneficiaryId) {
    if (!this.isAvailable) return null;
    try {
      const count = await this.contract.getDistributionCount(beneficiaryId);
      return count.toNumber();
    } catch (err) {
      return null;
    }
  }

  /**
   * Generate a deterministic simulated hash for development
   */
  generateSimHash(seed) {
    const chars = '0123456789abcdef';
    let hash = '';
    const seedNum = seed.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
    for (let i = 0; i < 64; i++) {
      hash += chars[(seedNum * (i + 1) * 31337) % 16];
    }
    return hash;
  }
}

module.exports = new BlockchainService();
