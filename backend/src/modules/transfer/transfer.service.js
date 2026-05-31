const { v4: uuidv4 } = require("uuid");
const db = require("../../config/firestore");
const walletService = require("../wallet/wallet.service");
const admin = require("firebase-admin");

/**
 * Wallet-to-wallet transfer with PLATFORM fee history
 */
async function transfer({
  senderUserId,
  receiverUserId,
  amount,
  description = "Wallet transfer",
  idempotencyKey
}) {
  if (!amount || amount <= 0) throw new Error("Amount must be positive");
  if (senderUserId === receiverUserId) throw new Error("Cannot transfer to self");
  if (!idempotencyKey) throw new Error("Idempotency key required");

  // Idempotency check
  const existingSnap = await db
    .collection("transactions")
    .where("idempotencyKey", "==", idempotencyKey)
    .limit(1)
    .get();

  if (!existingSnap.empty) return existingSnap.docs[0].data();

  const transactionId = uuidv4();
  const transactionRef = db.collection("transactions").doc(transactionId);

  // Fee calculation
  const feePercentage = 0.01;
  const fee = Math.ceil(Number(amount) * feePercentage);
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
    description,
    status: "PENDING",
    idempotencyKey,
    createdAt: admin.firestore.Timestamp.now(),
  };

  await transactionRef.set(transaction);

  try {
    // Debit sender
    await walletService.debitWallet(
      senderUserId,
      totalDebit,
      `Transfer ₦${amount} + fee ₦${fee} to ${receiverUserId}`,
      transactionId
    );

    // Credit receiver
    await walletService.fundWallet(
      receiverUserId,
      Number(amount),
      `Received ₦${amount} from ${senderUserId}`,
      transactionId
    );

    // Ensure PLATFORM wallet exists
    const PLATFORM_ID = await walletService.ensurePlatformWallet();

    if (fee > 0) {
      // Credit PLATFORM wallet
      await walletService.fundWallet(
        PLATFORM_ID,
        fee,
        `Fee from ${senderUserId} transfer`,
        transactionId
      );

      // ✅ Scalable fee history (subcollection)
      const feeRef = db
        .collection("wallets")
        .doc(PLATFORM_ID)
        .collection("feeTransactions")
        .doc();

      await feeRef.set({
        id: feeRef.id,
        transactionId,
        senderUserId,
        receiverUserId,
        amount: fee,
        description,
        timestamp: admin.firestore.Timestamp.now(),
      });
    }

    await transactionRef.update({
      status: "COMPLETED",
      completedAt: admin.firestore.Timestamp.now(),
    });

    return { ...transaction, status: "COMPLETED" };

  } catch (err) {
    await transactionRef.update({
      status: "FAILED",
      reason: err.message,
      failedAt: admin.firestore.Timestamp.now(),
    });
    throw err;
  }
}

module.exports = {
  transfer,
};