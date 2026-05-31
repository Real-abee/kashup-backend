const db = require("../../config/firestore");
const { v4: uuidv4 } = require("uuid");

/**
 * Create a ledger entry (CREDIT or DEBIT)
 */
async function createLedgerEntry({
  userId,
  walletId,
  type,
  amount,
  narration,
  reference,
}) {
  const ledgerId = uuidv4();

  const entry = {
    id: ledgerId,
    userId,
    walletId,
    type, // "CREDIT" or "DEBIT"
    amount,
    narration: narration || "No narration provided",
    reference: reference || uuidv4(),
    status: "SUCCESS",
    createdAt: new Date(),
  };

  await db.collection("ledger").doc(ledgerId).set(entry);
  return entry;
}

/**
 * Get all ledger entries for a wallet
 */
async function getLedgerByWallet(walletId) {
  const snap = await db
    .collection("ledger")
    .where("walletId", "==", walletId)
    .orderBy("createdAt", "desc")
    .get();

  return snap.docs.map((doc) => doc.data());
}

/**
 * Calculate wallet balance from ledger
 */
async function getWalletBalance(walletId) {
  const snap = await db
    .collection("ledger")
    .where("walletId", "==", walletId)
    .get();

  let balance = 0;
  snap.forEach((doc) => {
    const entry = doc.data();
    if (entry.type === "CREDIT") balance += entry.amount;
    if (entry.type === "DEBIT") balance -= entry.amount;
  });

  return balance;
}

async function getTransactions(userId, limit = 20) {
  const snapshot = await db
    .collection("ledger")
    .where("walletId", "==", userId)
    .orderBy("createdAt", "desc")
    .limit(limit)
    .get();

  return snapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data(),
  }));
}

module.exports = {
  createLedgerEntry,
  getLedgerByWallet,
  getWalletBalance,
  getTransactions
};
