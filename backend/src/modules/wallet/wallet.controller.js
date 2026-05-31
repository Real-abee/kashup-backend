const walletService = require("./wallet.service");

async function fund(req, res) {
  try {
    const { amount, description } = req.body;
    const wallet = await walletService.fundWallet(req.user.userId, amount, description);
    res.status(200).json({ status: "success", wallet });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
}

async function transfer(req, res) {
  try {
    const { receiverAccountNumber, amount, description } = req.body;
    const idempotencyKey = req.headers["idempotency-key"];
    const result = await walletService.transfer(req.user.userId, receiverAccountNumber, amount, description, idempotencyKey);
    res.status(200).json({ status: "success", data: result });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
}

async function transactionHistory(req, res) {
  try {
    const transactions = await walletService.getTransactions(req.user.userId);
    res.status(200).json({ status: "success", data: transactions });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
}

module.exports = { fund, transfer, transactionHistory };