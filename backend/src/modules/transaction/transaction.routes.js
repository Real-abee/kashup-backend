const express = require("express");
const router = express.Router();
const transactionController = require("./transaction.controller");
const authenticate = require("../../middlewares/auth.middleware"); // assumes you have auth middleware

// Wallet-to-wallet transfer
router.post("/transfer", authenticate, transactionController.createTransfer);

// Transaction history
router.get("/history", authenticate, transactionController.getHistory);

// Statement
router.get("/statement", authenticate, transactionController.getStatement);

// Receipt
router.get("/receipt/:transactionId", authenticate, transactionController.getReceipt);

module.exports = router;