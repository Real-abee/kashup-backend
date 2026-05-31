const transactionService = require("./transaction.service");

/**
 * Transfer
 */
const createTransfer = async (req, res) => {
  try {
    const { receiverUserId, amount, description } = req.body;
    const senderUserId = req.user.userId;
    const idempotencyKey = req.headers["idempotency-key"];

    if (!idempotencyKey) {
      return res.status(400).json({ status: "failed", error: "Idempotency key required" });
    }

    const result = await transactionService.transfer({
      senderUserId,
      receiverUserId,
      amount: Number(amount),
      description,
      idempotencyKey,
    });

    res.status(200).json({ status: "success", data: result });
  } catch (err) {
    res.status(400).json({ status: "failed", error: err.message });
  }
};

/**
 * History
 */
const getHistory = async (req, res) => {
  try {
    const userId = req.user.userId;
    const limit = Number(req.query.limit) || 20;

    const transactions = await transactionService.getTransactionHistory(userId, limit);

    res.status(200).json({ status: "success", data: transactions });
  } catch (err) {
    res.status(400).json({ status: "failed", error: err.message });
  }
};

/**
 * Statement
 */
const getStatement = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { startDate, endDate } = req.query;

    if (!startDate || !endDate) {
      return res.status(400).json({ status: "failed", error: "startDate and endDate required" });
    }

    const statement = await transactionService.getUserStatement({ userId, startDate, endDate });

    res.status(200).json({ status: "success", data: statement });
  } catch (err) {
    res.status(400).json({ status: "failed", error: err.message });
  }
};

/**
 * JSON Receipt
 */
const getReceipt = async (req, res) => {
  try {
    const { transactionId } = req.params;
    const userId = req.user.userId;

    const receipt = await transactionService.getTransactionReceipt(transactionId, userId);

    res.status(200).json({ status: "success", data: receipt });
  } catch (err) {
    res.status(400).json({ status: "failed", error: err.message });
  }
};

module.exports = {
  createTransfer,
  getHistory,
  getStatement,
  getReceipt,
};