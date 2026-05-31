// services/providers/provider.factory.js
const MockBankProvider = require("./mock-bank.provider");

function getBankProvider() {
  const mode = process.env.BANK_TRANSFER_MODE || "MOCK";
  if (mode === "MOCK") return new MockBankProvider();
  // else return real provider
}

module.exports = { getBankProvider };