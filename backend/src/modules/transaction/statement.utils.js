// transactions/statement.utils.js

function calculateOpeningBalance(entriesBeforePeriod) {
  return entriesBeforePeriod.reduce((balance, entry) => {
    if (entry.type === "credit") return balance + entry.amount;
    if (entry.type === "debit") return balance - entry.amount;
    return balance;
  }, 0);
}

function calculatePeriodSummary(periodEntries) {
  let totalCredits = 0;
  let totalDebits = 0;

  for (const entry of periodEntries) {
    if (entry.type === "credit") totalCredits += entry.amount;
    if (entry.type === "debit") totalDebits += entry.amount;
  }

  return {
    totalCredits,
    totalDebits,
    transactionCount: periodEntries.length,
  };
}

module.exports = {
  calculateOpeningBalance,
  calculatePeriodSummary,
};
