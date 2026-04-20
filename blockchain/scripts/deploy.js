/**
 * Deploy script for DisasterRelief smart contract
 * Run: npx hardhat run scripts/deploy.js --network ganache
 */

const hre = require("hardhat");

async function main() {
  console.log("🚀 Deploying DisasterRelief contract...");

  const [deployer] = await hre.ethers.getSigners();
  console.log("📋 Deploying with account:", deployer.address);

  const balance = await deployer.getBalance();
  console.log("💰 Account balance:", hre.ethers.utils.formatEther(balance), "ETH");

  // Deploy the contract
  const DisasterRelief = await hre.ethers.getContractFactory("DisasterRelief");
  const contract = await DisasterRelief.deploy("Kerala Flood Relief 2024");

  await contract.deployed();

  console.log("\n✅ DisasterRelief deployed!");
  console.log("📍 Contract address:", contract.address);
  console.log("📦 Transaction hash:", contract.deployTransaction.hash);
  console.log("🔗 Network:", hre.network.name);

  console.log("\n📝 Update your .env file:");
  console.log(`CONTRACT_ADDRESS=${contract.address}`);
  console.log(`PRIVATE_KEY=<your-ganache-private-key>`);

  // Verify the deployment
  const summary = await contract.getContractSummary();
  console.log("\n📊 Contract Summary:");
  console.log("  Name:", summary.name);
  console.log("  Owner:", summary.contractOwner);
  console.log("  Beneficiaries:", summary.beneficiaryCount.toString());
  console.log("  Distributions:", summary.distributionCount.toString());

  return contract.address;
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Deployment failed:", error);
    process.exit(1);
  });
