const {
  createLedgerEntry,
  getLedgerByUser,

} = require("./ledger.service");
const ledgerService = require("./ledger.service");

const { validateLedgerInput } = require("./ledger.validation");

async function create(req, res) {
  try {
    const error = validateLedgerInput(req.body);
    if (error) {
      return res.status(400).json({ error });
    }

    const entry = await createLedgerEntry({
      userId: req.user.userId,
      walletId: req.body.walletId,
      type: req.body.type,
      amount: req.body.amount,
      narration: req.body.narration || "",
      reference: req.body.reference || "",
    });

    res.status(201).json({ entry });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function getMyLedger(req, res) {
  const entries = await getLedgerByUser(req.user.userId);
  res.json({ entries });
}


/**
 * Get transaction history for a wallet
 * Query params:
 * - walletId (required)
 * - type (optional: CREDIT | DEBIT)
 * - limit (optional)
 * - startAfter (optional)
 */
async function getTransactionHistory(req, res) {
  try {
    const { walletId, type, limit, startAfter } = req.query;

    if (!walletId) {
      return res.status(400).json({ error: "walletId is required" });
    }

    const transactions = await ledgerService.getTransactionHistory({
      walletId,
      type,
      limit: limit ? Number(limit) : 20,
      startAfter,
    });

    res.status(200).json({
      status: "success",
      data: transactions,
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
}




module.exports = {
  create,
  getMyLedger,
  getTransactionHistory
};
