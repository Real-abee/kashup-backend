const db = require("../../config/firestore");
const { v4: uuidv4 } = require("uuid");
const admin = require("firebase-admin");

/**
 * Generate unique 10-digit account number
 */
async function generateUniqueAccountNumber() {
  let accountNumber;
  let exists = true;

  while (exists) {
    accountNumber = "";
    for (let i = 0; i < 10; i++) {
      accountNumber += Math.floor(Math.random() * 10);
    }

    const snap = await db
      .collection("wallets")
      .where("accountNumber", "==", accountNumber)
      .limit(1)
      .get();

    exists = !snap.empty;
  }

  return accountNumber;
}

/**
 * Ensure PLATFORM wallet exists
 */
async function ensurePlatformWallet() {
  const PLATFORM_ID = "PLATFORM";
  const walletRef = db.collection("wallets").doc(PLATFORM_ID);
  const snap = await walletRef.get();

  if (!snap.exists) {
    await walletRef.set({
      id: PLATFORM_ID,
      userId: PLATFORM_ID,
      balance: 0,
      currency: "NGN",
      status: "active",
      createdAt: admin.firestore.Timestamp.now(),
      feeHistory: [],
    });
  }

  return PLATFORM_ID;
}

/**
 * Create wallet for a user
 */
async function createWallet(userId, fullName) {
  const walletRef = db.collection("wallets").doc(userId);
  const snap = await walletRef.get();
  if (snap.exists) return snap.data(); // Idempotent

  const accountNumber = await generateUniqueAccountNumber();

  const walletData = {
    id: userId,
    userId,
    accountNumber,
    accountName: fullName,
    bankName: "Kashup",
    balance: 0,
    currency: "NGN",
    status: "active",
    createdAt: admin.firestore.Timestamp.now(),
  };

  await walletRef.set(walletData);
  return walletData;
}

/**
 * Get wallet balance (derived from ledger)
 */
async function getWallet(userId) {
  const ledgerSnap = await db
    .collection("ledger")
    .where("userId", "==", userId)
    .get();

  let balance = 0;

  ledgerSnap.forEach(doc => {
    const entry = doc.data();
    const amount = Number(entry.amount);
    const type = entry.type.toLowerCase();

    if (type === "credit") balance += amount;
    if (type === "debit") balance -= amount;
  });

  const walletRef = db.collection("wallets").doc(userId);
  await walletRef.set({ balance }, { merge: true });

  return (await walletRef.get()).data();
}

/**
 * Credit wallet
 */
async function fundWallet(userId, amount, narration) {
  if (!amount || amount <= 0) throw new Error("Invalid amount");

  const ledgerEntry = {
    id: uuidv4(),
    userId,
    type: "CREDIT",
    amount: Number(amount),
    narration: narration || `Funding wallet`,
    reference: uuidv4(),
    timestamp: admin.firestore.Timestamp.now(),
  };

  await db.collection("ledger").doc(ledgerEntry.id).set(ledgerEntry);
  return getWallet(userId);
}

/**
 * Debit wallet
 */
async function debitWallet(userId, amount, narration) {
  if (!amount || amount <= 0) throw new Error("Invalid amount");

  const wallet = await getWallet(userId);
  if (wallet.balance < amount) throw new Error("Insufficient funds");

  const ledgerEntry = {
    id: uuidv4(),
    userId,
    type: "DEBIT",
    amount: Number(amount),
    narration: narration || `Debit wallet`,
    reference: uuidv4(),
    timestamp: admin.firestore.Timestamp.now(),
  };

  await db.collection("ledger").doc(ledgerEntry.id).set(ledgerEntry);
  return getWallet(userId);
}

/**
 * Get wallet by account number
 */
async function getWalletByAccountNumber(accountNumber) {
  const snap = await db
    .collection("wallets")
    .where("accountNumber", "==", accountNumber)
    .limit(1)
    .get();

  if (snap.empty) throw new Error("Account not found");
  return snap.docs[0].data();
}

/**
 * Transfer between wallets
 */
async function transfer(senderUserId, receiverAccountNumber, amount, description, idempotencyKey) {
  if (!receiverAccountNumber) throw new Error("Receiver account number required");
  if (!amount || amount <= 0) throw new Error("Amount must be positive");
  if (!idempotencyKey) throw new Error("Idempotency key required");

  const receiverWallet = await getWalletByAccountNumber(receiverAccountNumber);
  const receiverUserId = receiverWallet.userId;

  if (senderUserId === receiverUserId) throw new Error("Cannot transfer to self");

  // Idempotency check
  const existingSnap = await db
    .collection("transactions")
    .where("idempotencyKey", "==", idempotencyKey)
    .limit(1)
    .get();
  if (!existingSnap.empty) return existingSnap.docs[0].data();

  const transactionId = uuidv4();
  const transactionRef = db.collection("transactions").doc(transactionId);

  const feePercentage = 0.01;
  const fee = Math.ceil(amount * feePercentage);
  const totalDebit = Number(amount) + fee;

  const transaction = {
    id: transactionId,
    type: "TRANSFER",
    senderUserId,
    receiverUserId,
    participants: [senderUserId, receiverUserId],
    amount: Number(amount),
    fee,
    totalDebit,
    description: description || "Wallet transfer",
    status: "PENDING",
    idempotencyKey,
    createdAt: admin.firestore.Timestamp.now(),
  };

  await transactionRef.set(transaction);

  try {
    // Debit sender
    await debitWallet(senderUserId, totalDebit, `Transfer ₦${amount} + fee ₦${fee} to ${receiverUserId}`);
    // Credit receiver
    await fundWallet(receiverUserId, amount, `Received ₦${amount} from ${senderUserId}`);

    // PLATFORM fee
    const PLATFORM_ID = await ensurePlatformWallet();
    if (fee > 0) {
      await fundWallet(PLATFORM_ID, fee, `Fee from ${senderUserId} transfer`);
      await db.collection("wallets").doc(PLATFORM_ID).update({
        feeHistory: admin.firestore.FieldValue.arrayUnion({
          transactionId,
          senderUserId,
          amount: fee,
          description: description || "Wallet transfer",
          timestamp: admin.firestore.Timestamp.now(),
        }),
      });
    }

    // Complete transaction
    await transactionRef.update({ status: "COMPLETED", completedAt: admin.firestore.Timestamp.now() });
    return { ...transaction, status: "COMPLETED" };
  } catch (err) {
    await transactionRef.update({ status: "FAILED", reason: err.message, failedAt: admin.firestore.Timestamp.now() });
    throw err;
  }
}

/**
 * Transaction history for a user
 */
async function getTransactions(userId, limit = 20) {
  const snap = await db
    .collection("transactions")
    .where("participants", "array-contains", userId)
    .orderBy("createdAt", "desc")
    .limit(limit)
    .get();

  return snap.docs.map(doc => doc.data());
}

/**
 * PLATFORM fee history
 */
async function getPlatformFeeHistory(limit = 20) {
  const snap = await db
    .collection("wallets")
    .doc("PLATFORM")
    .collection("feeTransactions")
    .orderBy("timestamp", "desc")
    .limit(limit)
    .get();

  return snap.docs.map(doc => doc.data());
}

module.exports = {
  createWallet,
  getWallet,
  getWalletByAccountNumber,
  fundWallet,
  debitWallet,
  transfer,
  getTransactions,
  ensurePlatformWallet,
  getPlatformFeeHistory,
};