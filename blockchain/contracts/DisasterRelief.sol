// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title DisasterRelief
 * @dev Transparent, immutable record-keeping for disaster relief distributions
 * @notice Stores beneficiary registration hashes and distribution events on-chain
 */
contract DisasterRelief {
    
    // ======================== STRUCTS ========================

    struct BeneficiaryRecord {
        bytes32 dataHash;           // Keccak256 hash of beneficiary data
        uint256 registrationTime;   // Block timestamp of registration
        bool isRegistered;          // Flag to check existence
        uint256 distributionCount;  // Total distributions received
    }

    struct DistributionRecord {
        string beneficiaryId;       // Off-chain unique ID
        string items;               // Comma-separated items distributed
        uint256 timestamp;          // When distribution occurred
        address recordedBy;         // Volunteer/admin who recorded it
        bool exists;                // Flag to check existence
    }

    // ======================== STATE VARIABLES ========================

    address public owner;
    string public disasterName;
    uint256 public totalBeneficiaries;
    uint256 public totalDistributions;

    // Mapping from beneficiary unique ID to their blockchain record
    mapping(string => BeneficiaryRecord) public beneficiaries;

    // Mapping from transaction ID to distribution record
    mapping(string => DistributionRecord) public distributions;

    // All beneficiary IDs (for enumeration)
    string[] public beneficiaryIds;

    // ======================== EVENTS ========================

    event BeneficiaryRegistered(
        string indexed beneficiaryId,
        bytes32 dataHash,
        uint256 timestamp
    );

    event DistributionRecorded(
        string indexed beneficiaryId,
        string transactionId,
        string items,
        uint256 timestamp,
        address recordedBy
    );

    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);

    // ======================== MODIFIERS ========================

    modifier onlyOwner() {
        require(msg.sender == owner, "DisasterRelief: caller is not the owner");
        _;
    }

    modifier beneficiaryMustExist(string memory beneficiaryId) {
        require(beneficiaries[beneficiaryId].isRegistered, "DisasterRelief: beneficiary not registered");
        _;
    }

    // ======================== CONSTRUCTOR ========================

    constructor(string memory _disasterName) {
        owner = msg.sender;
        disasterName = _disasterName;
        emit OwnershipTransferred(address(0), msg.sender);
    }

    // ======================== REGISTRATION ========================

    /**
     * @dev Register a new beneficiary on-chain
     * @param beneficiaryId Unique off-chain ID (UUID)
     * @param dataHash Keccak256 hash of beneficiary's personal data
     * @return success True if registration succeeded
     */
    function registerBeneficiary(
        string memory beneficiaryId,
        bytes32 dataHash
    ) public returns (bool success) {
        require(bytes(beneficiaryId).length > 0, "DisasterRelief: empty beneficiary ID");
        require(!beneficiaries[beneficiaryId].isRegistered, "DisasterRelief: beneficiary already registered");

        beneficiaries[beneficiaryId] = BeneficiaryRecord({
            dataHash: dataHash,
            registrationTime: block.timestamp,
            isRegistered: true,
            distributionCount: 0
        });

        beneficiaryIds.push(beneficiaryId);
        totalBeneficiaries++;

        emit BeneficiaryRegistered(beneficiaryId, dataHash, block.timestamp);
        return true;
    }

    // ======================== DISTRIBUTION ========================

    /**
     * @dev Record a relief distribution event
     * @param beneficiaryId The beneficiary's unique ID
     * @param transactionId Unique transaction identifier
     * @param items Comma-separated string of items distributed
     * @param timestamp Unix timestamp of distribution
     * @return success True if recording succeeded
     */
    function recordDistribution(
        string memory beneficiaryId,
        string memory transactionId,
        string memory items,
        uint256 timestamp
    ) public returns (bool success) {
        require(bytes(transactionId).length > 0, "DisasterRelief: empty transaction ID");
        require(!distributions[transactionId].exists, "DisasterRelief: duplicate transaction ID");

        // Note: We allow distribution even if beneficiary is not yet on-chain
        // (in case blockchain registration was delayed)

        distributions[transactionId] = DistributionRecord({
            beneficiaryId: beneficiaryId,
            items: items,
            timestamp: timestamp > 0 ? timestamp : block.timestamp,
            recordedBy: msg.sender,
            exists: true
        });

        // Update distribution count if beneficiary is registered
        if (beneficiaries[beneficiaryId].isRegistered) {
            beneficiaries[beneficiaryId].distributionCount++;
        }

        totalDistributions++;

        emit DistributionRecorded(beneficiaryId, transactionId, items, timestamp, msg.sender);
        return true;
    }

    // ======================== VIEW FUNCTIONS ========================

    /**
     * @dev Get beneficiary's blockchain record
     */
    function getBeneficiaryRecord(string memory beneficiaryId)
        public view returns (
            bytes32 dataHash,
            uint256 registrationTime,
            bool isRegistered,
            uint256 distributionCount
        )
    {
        BeneficiaryRecord storage record = beneficiaries[beneficiaryId];
        return (
            record.dataHash,
            record.registrationTime,
            record.isRegistered,
            record.distributionCount
        );
    }

    /**
     * @dev Get distribution count for a beneficiary
     */
    function getDistributionCount(string memory beneficiaryId)
        public view returns (uint256)
    {
        return beneficiaries[beneficiaryId].distributionCount;
    }

    /**
     * @dev Verify if a distribution transaction exists
     */
    function verifyDistribution(string memory transactionId)
        public view returns (
            bool exists,
            string memory beneficiaryId,
            uint256 timestamp,
            address recordedBy
        )
    {
        DistributionRecord storage record = distributions[transactionId];
        return (
            record.exists,
            record.beneficiaryId,
            record.timestamp,
            record.recordedBy
        );
    }

    /**
     * @dev Verify data integrity by comparing hash
     */
    function verifyDataIntegrity(string memory beneficiaryId, bytes32 claimedHash)
        public view returns (bool isValid)
    {
        return beneficiaries[beneficiaryId].dataHash == claimedHash;
    }

    /**
     * @dev Get total count of registered beneficiaries
     */
    function getBeneficiaryCount() public view returns (uint256) {
        return totalBeneficiaries;
    }

    /**
     * @dev Get contract summary
     */
    function getContractSummary()
        public view returns (
            string memory name,
            address contractOwner,
            uint256 beneficiaryCount,
            uint256 distributionCount
        )
    {
        return (disasterName, owner, totalBeneficiaries, totalDistributions);
    }

    // ======================== ADMIN ========================

    /**
     * @dev Transfer ownership
     */
    function transferOwnership(address newOwner) public onlyOwner {
        require(newOwner != address(0), "DisasterRelief: new owner is zero address");
        address old = owner;
        owner = newOwner;
        emit OwnershipTransferred(old, newOwner);
    }
}
