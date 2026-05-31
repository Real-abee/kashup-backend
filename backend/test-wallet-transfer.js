const db = require("./src/config/firestore");
const walletService = require("./src/modules/wallet/wallet.service");
const { v4: uuidv4 } = require("uuid");

async function main() {
  try {
    // -------------------------
    // Step 1: Define users
    // -------------------------
    const senderId = "sender-001";
    const receiverId = "receiver-001";

    console.log("=== CREATING WALLETS ===");

    // Create sender wallet (ignore if exists)
    try {
      const senderWallet = await walletService.createWallet(senderId);
      console.log("Sender wallet created:", senderWallet);
    } catch (err) {
      console.log("Sender wallet exists, skipping creation");
    }

    // Create receiver wallet (ignore if exists)
    try {
      const receiverWallet = await walletService.createWallet(receiverId);
      console.log("Receiver wallet created:", receiverWallet);
    } catch (err) {
      console.log("Receiver wallet exists, skipping creation");
    }

    // -------------------------
    // Step 2: Fund sender wallet
    // -------------------------
    console.log("\n=== FUNDING SENDER WALLET ===");
    const fundedSender = await walletService.fundWallet(senderId, 1000, "Initial funding");
    console.log("Sender wallet after funding:", fundedSender);

    // -------------------------
    // Step 3: Perform transfer
    // -------------------------
    console.log("\n=== PERFORMING TRANSFER ===");
    const idempotencyKey = `test-${uuidv4()}`; // unique key
    const transferAmount = 300;

    const transferResult = await walletService.transfer(
      senderId,
      receiverId,
      transferAmount,
      "Test transfer",
      idempotencyKey
    );

    console.log("Transfer result:", transferResult);

    // -------------------------
    // Step 4: Verify ledger
    // -------------------------
    console.log("\n=== VERIFY LEDGER ENTRIES ===");
    const ledgerSnap = await db
      .collection("ledger")
      .where("walletId", "in", [senderId, receiverId])
      .get();

    ledgerSnap.forEach((doc) => {
      const entry = doc.data();
      console.log("Ledger entry:", entry.type, entry.amount, entry.walletId, entry.narration);
    });

    // -------------------------
    // Step 5: Check wallet balances
    // -------------------------
    console.log("\n=== FINAL WALLET BALANCES ===");
    const finalSender = await walletService.getWallet(senderId);
    const finalReceiver = await walletService.getWallet(receiverId);

    console.log("Sender balance:", finalSender.balance);
    console.log("Receiver balance:", finalReceiver.balance);

    console.log("\n=== TEST COMPLETE ===");
  } catch (err) {
    console.error("TEST ERROR:", err.message);
  }
}

main();
