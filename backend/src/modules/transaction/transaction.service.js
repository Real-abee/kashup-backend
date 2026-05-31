const { v4: uuidv4 } = require("uuid");
const db = require("../../config/firestore");
const walletService = require("../wallet/wallet.service");
const admin = require("firebase-admin");

async function transfer({
  senderUserId,
  receiverAccountNumber,
  amount,
  description = "Wallet transfer",
  idempotencyKey
}) {
  if (!amount || amount <= 0) throw new Error("Amount must be positive");
  if (!receiverAccountNumber) throw new Error("Receiver account number required");
  if (!idempotencyKey) throw new Error("Idempotency key required");

  // Idempotency check
  const existingSnap = await db
    .collection("transactions")
    .where("idempotencyKey", "==", idempotencyKey)
    .limit(1)
    .get();

  if (!existingSnap.empty) return existingSnap.docs[0].data();

  // Get sender wallet
  const senderWallet = await walletService.getWallet(senderUserId);

  // Get receiver wallet by account number
  const receiverWallet = await walletService.getWalletByAccountNumber(receiverAccountNumber);

  if (senderWallet.accountNumber === receiverWallet.accountNumber)
    throw new Error("Cannot transfer to self");

  const transactionId = uuidv4();

  const feePercentage = 0.01;
  const fee = Math.ceil(amount * feePercentage);
  const totalDebit = Number(amount) + fee;

  const transactionRef = db.collection("transactions").doc(transactionId);

  const transaction = {
    id: transactionId,
    type: "INTERNAL_TRANSFER",
    senderUserId,
    senderAccountNumber: senderWallet.accountNumber,
    receiverUserId: receiverWallet.userId,
    receiverAccountNumber,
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
      `Transfer to ${receiverAccountNumber}`,
      transactionId
    );

    // Credit receiver
    await walletService.fundWallet(
      receiverWallet.userId,
      amount,
      `Received from ${senderWallet.accountNumber}`,
      transactionId
    );

    // Credit PLATFORM fee
    const PLATFORM_ID = await walletService.ensurePlatformWallet();

    await walletService.fundWallet(
      PLATFORM_ID,
      fee,
      `Fee from ${senderWallet.accountNumber}`,
      transactionId
    );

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

module.exports = { transfer };