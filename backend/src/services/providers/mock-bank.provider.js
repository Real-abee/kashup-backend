// services/providers/mock-bank.provider.js
const { v4: uuidv4 } = require("uuid");

class MockBankProvider {
  async transfer({ senderUserId, receiverAccountNumber, receiverBankCode, amount }) {
    // Simulate delay and success response
    return {
      status: true,
      data: {
        reference: uuidv4(),
        senderUserId,
        receiverAccountNumber,
        receiverBankCode,
        amount,
        status: "success",
        message: "Mock transfer successful"
      }
    };
  }
}

module.exports = MockBankProvider;