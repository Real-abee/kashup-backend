// services/transaction/transfer.service.js
const walletService = require("../wallet/wallet.service");
const { getBankProvider } = require("../providers/provider.factory");
const { v4: uuidv4 } = require("uuid");
const admin = require("firebase-admin");
const db = require("../../config/firestore");

async function transferToBank({ senderUserId, receiverAccountNumber, receiverBankCode, amount, description = "Bank transfer" }) {
  if (!amount || amount <= 0) throw new Error("Amount must be positive");

  const transactionId = uuidv4();

  // Fee
  const feePercentage = 0.01;
  const fee = Math.ceil(amount * feePercentage);
  const totalDebit = amount + fee;

  // Debit sender
  await walletService.debitWallet(
    senderUserId,
    totalDebit,
    `Bank transfer ₦${amount} + fee ₦${fee}`,
    transactionId
  );

  // Credit PLATFORM with fee
  const PLATFORM_ID = await walletService.ensurePlatformWallet();
  await walletService.fundWallet(
    PLATFORM_ID,
    fee,
    `Fee from ${senderUserId} bank transfer`,
    transactionId
  );

  // Record fee history
  const platformRef = db.collection("wallets").doc(PLATFORM_ID);
  await platformRef.update({
    feeHistory: admin.firestore.FieldValue.arrayUnion({
      transactionId,
      senderUserId,
      amount: fee,
      description,
      timestamp: admin.firestore.Timestamp.now()
    })
  });

  // Call bank provider (mock)
  const bankProvider = getBankProvider();
  const result = await bankProvider.transfer({ senderUserId, receiverAccountNumber, receiverBankCode, amount });

  // Record transaction in Firestore
  const transactionRef = db.collection("transactions").doc(transactionId);
  await transactionRef.set({
    id: transactionId,
    type: "BANK_TRANSFER",
    senderUserId,
    receiverAccountNumber,
    receiverBankCode,
    amount,
    fee,
    totalDebit,
    description,
    status: result.status ? "COMPLETED" : "FAILED",
    providerResponse: result.data,
    createdAt: admin.firestore.Timestamp.now()
  });

  return { ...result.data, transactionId };
}

module.exports = { transferToBank };