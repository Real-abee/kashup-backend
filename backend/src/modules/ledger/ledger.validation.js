function validateLedgerInput(data) {
  const { type, amount } = data;

  if (!type || !["CREDIT", "DEBIT"].includes(type)) {
    return "Invalid ledger type";
  }

  if (!amount || amount <= 0) {
    return "Amount must be greater than zero";
  }

  return null;
}

module.exports = { validateLedgerInput };
